"""Exactly-once finalization — the claim that makes finalize_learning_for_active_job safe.

Background: `mark_active_job_finalized` is the sole writer of status="completed" and it runs
AFTER an await whose real suspension is a disk-I/O executor hop. The only entry gate used to
be `if not started_at`, and `started_at` is never cleared — so it stayed truthy forever after
a run and every later caller passed. Two authorities could both enter, both suspend, and both
finalize the same job. `core/water_amendment.py` already documented the symptom ("can fire
multiple times for the same finalized job"), and NO test covered it, which is why it shipped.

[XO-1] a finalized job refuses re-entry ("already_finalized") and does not re-run the work.
[XO-2] re-entry DURING the await is refused ("finalize_in_flight") — this is the real race:
       the nested call happens while the first is suspended, exactly as two authorities would.
[XO-3] a FAILED finalize releases the claim, so a later legitimate finalize still succeeds.
[XO-4] a normal single finalize is unaffected (the happy path must stay untouched).
[XO-5] a claim orphaned by a crash/restart is cleared at startup — otherwise that job
       could never finalize again, which is worse than the duplicate it prevents.
[XO-6] The point of XO-5: after the claim is cleared, finalize must actually work.
[XO-7] ED-1 REGRESSION. The claim must live at the CHOKEPOINT, not on the core-manager
       wrapper.
[XO-8] RP-001 / HW-FINAL-1. The permanent gate must be written INSIDE the claimed
       window, before release -- not left for the caller's mark_active_job_finalized
       (which runs after an await).
[XO-9] A dict result WITHOUT `completed_job` (e.g.
[XO-10] GATE4 Q1. A finalize call against a vacuum/map with NO stored active-job record
       must refuse -- no claim-less fallback, no body run.
[XO-11] RP-002/RF-01 (REVIEW D1).
[XO-12] RP-002/RF-01 (REVIEW D1).
[XO-13] The happy path -- a stranded job that actually finalizes -- stays untouched by
       the refusal branches.
"""

from __future__ import annotations

from types import SimpleNamespace

import pytest

_VAC, _MAP = "vacuum.alfred", "6"


def _seed_active_job(manager, **extra):
    job = {"started_at": "2026-01-01T10:00:00+00:00", "battery_start": 90}
    job.update(extra)
    manager.data["active_jobs"] = {_VAC: {_MAP: job}}
    return job


def _install_fake_learning(manager, monkeypatch, finalize):
    """Install a REAL LearningManager with only its finalize BODY stubbed.

    The exactly-once claim lives on LearningManager.async_finalize_completed_job (the
    chokepoint -- it was moved there because the finalize_learning_job service reached that
    method directly and walked past a guard placed on the core-manager wrapper). So these
    tests must exercise the real method and stub only `_finalize_claimed`; replacing the
    whole learning manager would replace the claim itself and prove nothing.
    """
    from custom_components.eufy_vacuum.learning.manager import LearningManager

    lm = LearningManager(manager.hass)
    monkeypatch.setattr(lm, "_finalize_claimed", finalize)
    monkeypatch.setattr(manager, "_get_learning_manager", lambda: lm)
    return lm


async def test_finalized_job_refuses_re_entry(manager, monkeypatch):
    """[XO-1] Once `finalized` is set, a second finalize must not re-run the work."""
    calls: list[int] = []

    async def _fake(**kwargs):
        calls.append(1)
        return {"completed_job": {}}

    _install_fake_learning(manager, monkeypatch, _fake)
    _seed_active_job(manager, finalized=True)

    result = await manager.finalize_learning_for_active_job(
        vacuum_entity_id=_VAC, map_id=_MAP, battery_end=50
    )

    assert result["finalized"] is False
    assert result["reason"] == "already_finalized"
    assert calls == [], "the finalize body ran for an already-finalized job"


async def test_re_entry_during_the_await_is_refused(manager, monkeypatch):
    """[XO-2] THE RACE. A second authority entering while the first is suspended must be
    refused. Re-entering from inside the awaited call reproduces exactly that interleaving:
    the claim is already set, the first call has not yet reached mark_active_job_finalized."""
    inner: dict = {}
    calls: list[int] = []

    async def _fake(**kwargs):
        calls.append(1)
        # We are now "suspended" inside the first finalize — a second authority fires.
        inner["result"] = await manager.finalize_learning_for_active_job(
            vacuum_entity_id=_VAC, map_id=_MAP, battery_end=50
        )
        return {"completed_job": {}}

    _install_fake_learning(manager, monkeypatch, _fake)
    _seed_active_job(manager)

    outer = await manager.finalize_learning_for_active_job(
        vacuum_entity_id=_VAC, map_id=_MAP, battery_end=50
    )

    assert inner["result"]["finalized"] is False
    assert inner["result"]["reason"] == "finalize_in_flight"
    assert calls == [1], "the nested call re-ran the finalize body"
    assert outer == {"completed_job": {}}, "the first finalize must still complete normally"


async def test_failed_finalize_releases_the_claim(manager, monkeypatch):
    """[XO-3] Chris's call: RELEASE on failure so a transient error is retryable. A kept
    claim would strand the job until the reaper cleared it."""
    attempts: list[int] = []

    async def _boom(**kwargs):
        attempts.append(1)
        raise RuntimeError("disk went away")

    _install_fake_learning(manager, monkeypatch, _boom)
    job = _seed_active_job(manager)

    with pytest.raises(RuntimeError):
        await manager.finalize_learning_for_active_job(
            vacuum_entity_id=_VAC, map_id=_MAP, battery_end=50
        )

    assert "finalize_claimed_at" not in job, "a failed finalize left the claim behind"

    # The retry must be allowed through.
    async def _ok(**kwargs):
        attempts.append(2)
        return {"completed_job": {}}

    _install_fake_learning(manager, monkeypatch, _ok)
    result = await manager.finalize_learning_for_active_job(
        vacuum_entity_id=_VAC, map_id=_MAP, battery_end=50
    )
    assert result == {"completed_job": {}}
    assert attempts == [1, 2]


async def test_single_finalize_is_unaffected(manager, monkeypatch):
    """[XO-4] The happy path must be untouched — the claim is set and then cleared, leaving
    no residue that a later legitimate finalize would trip over."""
    async def _fake(**kwargs):
        return {"completed_job": {}}

    _install_fake_learning(manager, monkeypatch, _fake)
    job = _seed_active_job(manager)

    result = await manager.finalize_learning_for_active_job(
        vacuum_entity_id=_VAC, map_id=_MAP, battery_end=50
    )
    assert result == {"completed_job": {}}
    assert "finalize_claimed_at" not in job


async def test_restart_clears_an_orphaned_claim(manager):
    """[XO-5] SHIPPING SAFETY. active_jobs is persisted, so a claim orphaned by a crash or
    a restart mid-finalize would come back on the next boot — and block that job from EVER
    finalizing, which is strictly worse than the duplicate finalize the claim prevents.

    A claim cannot legitimately survive a restart: if the process is starting, no finalize
    is in flight. async_initialize therefore calls this unconditionally at boot.
    """
    manager.data["active_jobs"] = {
        _VAC: {
            _MAP: {
                "started_at": "2026-01-01T10:00:00+00:00",
                "battery_start": 90,
                "finalize_claimed_at": "2026-01-01T10:05:00+00:00",  # orphaned by a crash
            },
            "7": {"started_at": "2026-01-01T09:00:00+00:00"},  # no claim -> untouched
        }
    }

    cleared = manager._clear_orphaned_finalize_claims()

    assert cleared == 1
    job = manager.data["active_jobs"][_VAC][_MAP]
    assert "finalize_claimed_at" not in job, (
        "an orphaned claim survived a restart — this job could never finalize again"
    )
    # The job itself, and its claim-free sibling, must be left otherwise intact.
    assert job["started_at"] == "2026-01-01T10:00:00+00:00"
    assert manager.data["active_jobs"][_VAC]["7"]["started_at"] == "2026-01-01T09:00:00+00:00"


async def test_a_cleared_claim_lets_the_job_finalize_again(manager, monkeypatch):
    """[XO-6] The point of XO-5: after the claim is cleared, finalize must actually work.
    Without the clear this job was permanently unfinalizable."""
    async def _fake(**kwargs):
        return {"completed_job": {}}

    _install_fake_learning(manager, monkeypatch, _fake)
    _seed_active_job(manager, finalize_claimed_at="2026-01-01T10:05:00+00:00")

    blocked = await manager.finalize_learning_for_active_job(
        vacuum_entity_id=_VAC, map_id=_MAP, battery_end=50
    )
    assert blocked["reason"] == "finalize_in_flight"

    manager._clear_orphaned_finalize_claims()

    ok = await manager.finalize_learning_for_active_job(
        vacuum_entity_id=_VAC, map_id=_MAP, battery_end=50
    )
    assert ok == {"completed_job": {}}


async def test_the_service_entry_point_also_inherits_the_claim(manager, monkeypatch):
    """[XO-7] ED-1 REGRESSION. The claim must live at the CHOKEPOINT, not on the
    core-manager wrapper.

    `finalize_learning_job` (the documented manual retry) calls
    LearningManager.async_finalize_completed_job DIRECTLY. With the guard on the wrapper it
    walked straight past, re-derived the same job_id, harvested an already-nulled error
    latch and os.replace'd the record with had_errors=False -- destroying the run's error
    history unrepairably, since rebuild_all rebuilds FROM those files.

    This drives the learning manager directly, exactly as the service does.
    """
    from custom_components.eufy_vacuum.learning.manager import LearningManager

    bodies: list[int] = []

    async def _body(**kwargs):
        bodies.append(1)
        return {"completed_job": {}}

    lm = LearningManager(manager.hass)
    monkeypatch.setattr(lm, "_finalize_claimed", _body)
    _seed_active_job(manager, finalized=True)

    # The service path — no core-manager wrapper involved.
    result = await lm.async_finalize_completed_job(
        manager=manager,
        vacuum_entity_id=_VAC, map_id=_MAP,
        battery_start=90, battery_end=50,
        started_at="2026-01-01T10:00:00+00:00",
    )

    assert result["reason"] == "already_finalized"
    assert bodies == [], "the service path re-ran finalize on an already-finalized job"


async def test_finalized_is_set_before_the_claim_releases(manager, monkeypatch):
    """[XO-8] RP-001 / HW-FINAL-1. The permanent gate must be written INSIDE the claimed
    window, before release -- not left for the caller's mark_active_job_finalized (which
    runs after an await). A second entrant arriving after the first call has FULLY
    RETURNED must see finalized=True and refuse, never re-running the body. This is the
    hardware-proven double-finalize race (ivy-run-BEFORE.log)."""
    calls: list[int] = []

    async def _fake(**kwargs):
        calls.append(1)
        return {"completed_job": {}}

    _install_fake_learning(manager, monkeypatch, _fake)
    job = _seed_active_job(manager)

    first = await manager.finalize_learning_for_active_job(
        vacuum_entity_id=_VAC, map_id=_MAP, battery_end=50
    )
    assert first == {"completed_job": {}}
    assert job.get("finalized") is True, "finalized was not written before the claim released"

    second = await manager.finalize_learning_for_active_job(
        vacuum_entity_id=_VAC, map_id=_MAP, battery_end=50
    )
    assert second["finalized"] is False
    assert second["reason"] == "already_finalized"
    assert calls == [1], "the body ran again for an already-finalized job"


async def test_a_non_success_result_does_not_set_finalized(manager, monkeypatch):
    """[XO-9] A dict result WITHOUT `completed_job` (e.g. missing_started_at surfacing
    from a nested path) is not a success -- it must release the claim without setting
    `finalized`, so the job stays retryable."""
    async def _fake(**kwargs):
        return {"finalized": False, "reason": "missing_started_at"}

    _install_fake_learning(manager, monkeypatch, _fake)
    job = _seed_active_job(manager)

    result = await manager.finalize_learning_for_active_job(
        vacuum_entity_id=_VAC, map_id=_MAP, battery_end=50
    )
    assert result["reason"] == "missing_started_at"
    assert job.get("finalized") is not True, "a non-success result set the permanent gate"
    assert "finalize_claimed_at" not in job


async def test_no_active_job_record_refuses_without_running_the_body(manager, monkeypatch):
    """[XO-10] GATE4 Q1. A finalize call against a vacuum/map with NO stored active-job
    record must refuse -- no claim-less fallback, no body run. (The wrapper already
    refuses earlier via `missing_started_at` for its own callers; this covers a direct
    chokepoint entry, as the `finalize_learning_job` service does -- XO-7's pattern.)"""
    calls: list[int] = []

    async def _fake(**kwargs):
        calls.append(1)
        return {"completed_job": {}}

    from custom_components.eufy_vacuum.learning.manager import LearningManager

    lm = LearningManager(manager.hass)
    monkeypatch.setattr(lm, "_finalize_claimed", _fake)
    manager.data["active_jobs"] = {}

    result = await lm.async_finalize_completed_job(
        manager=manager,
        vacuum_entity_id=_VAC, map_id=_MAP,
        battery_start=90, battery_end=50,
        started_at="2026-01-01T10:00:00+00:00",
    )

    assert result["finalized"] is False
    assert result["reason"] == "no_active_job_record"
    assert calls == [], "the body ran with no active job record to finalize against"


async def test_stranded_finalize_in_flight_leaves_slot_reapable(manager, monkeypatch):
    """[XO-11] RP-002/RF-01 (REVIEW D1). A stranded-job finalize that hits
    finalize_in_flight must NOT mark the slot finalized -- leave it reapable so the
    next reaper tick can retry. Before this, a refusal was treated as a completed
    finalize and the reaper would re-reap + re-refuse the SAME slot every tick,
    forever."""
    calls: list[int] = []

    async def _fake(**kwargs):
        calls.append(1)
        return {"completed_job": {}}

    _install_fake_learning(manager, monkeypatch, _fake)
    job = _seed_active_job(
        manager, status="started",
        finalize_claimed_at="2026-01-01T10:05:00+00:00",
    )

    result = await manager.async_finalize_stranded_job(
        vacuum_entity_id=_VAC, map_id=_MAP,
    )

    assert result["finalized"] is False
    assert result["reason"] == "finalize_in_flight"
    assert calls == [], "the finalize body ran despite an in-flight claim"
    assert job["status"] == "started", "the slot was marked despite the refusal"


async def test_stranded_already_finalized_marks_the_slot(manager, monkeypatch):
    """[XO-12] RP-002/RF-01 (REVIEW D1). The learning record exists but the slot was
    never marked completed (the RP-001 crash window between the chokepoint write and
    the caller's mark) -- the stranded reaper must mark it WITHOUT fabricating a
    finalize_summary (mark_active_job_finalized(finalize_result=None))."""
    calls: list[int] = []

    async def _fake(**kwargs):
        calls.append(1)
        return {"completed_job": {}}

    _install_fake_learning(manager, monkeypatch, _fake)
    job = _seed_active_job(manager, status="started", finalized=True)

    result = await manager.async_finalize_stranded_job(
        vacuum_entity_id=_VAC, map_id=_MAP,
    )

    assert result == {
        "vacuum_entity_id": _VAC, "map_id": _MAP,
        "finalized": True, "reason": "already_finalized_slot_marked",
    }
    assert calls == [], "the finalize body ran for an already-finalized job"
    assert job["status"] == "completed"
    assert job["finalized"] is True
    assert "finalize_summary" not in job, "a refusal fabricated a finalize_summary"


async def test_stranded_finalize_success_is_unaffected(manager, monkeypatch):
    """[XO-13] The happy path -- a stranded job that actually finalizes -- stays
    untouched by the refusal branches."""
    async def _fake(**kwargs):
        return {"completed_job": {"resolved_rooms": []}}

    _install_fake_learning(manager, monkeypatch, _fake)
    job = _seed_active_job(manager, status="started")

    result = await manager.async_finalize_stranded_job(
        vacuum_entity_id=_VAC, map_id=_MAP,
    )

    assert result["finalized"] is True
    assert result["reason"] == "stranded_no_completion"
    assert job["status"] == "completed"
