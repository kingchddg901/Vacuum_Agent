"""Tests for the external-run review sub-methods on core/manager.py.

The 2496-2943 external-run capture/review orchestration block has two halves:
the capture/grace-finalize machinery (covered by EXT-1..EXT-5 in
``test_manager_lifecycle_status``) and the review-wizard helpers the card calls
once a run has been captured. This module covers the latter, one helper per
class, driven against the real ``manager`` fixture with real on-disk pending
records under the per-vacuum learning root.

Coverage targets
----------------
[DXR-1]  discard_external_run: deletes external_jobs/<id>.json and reports
         {'ok': True, 'pending_job_id': <id>}; a second discard of the now-absent
         id is still ok (missing_ok unlink), so a double-click never errors.
[EXT-FIN-1]  _finalize_external_run (driven via the grace timer): a captured
         external run with buffered samples is segmented, the pending record is
         written to external_jobs/job_<ts>.json with the return-overhead stamp,
         the EVENT_EXTERNAL_RUN_PENDING event fires carrying record_path +
         segment_count, and the capture slot is cleared. (No room_stats.json on
         disk → the missing-baselines except branch is exercised for free.)
[ERO-1]  _extract_return_overhead: unparseable / out-of-order timestamps
         short-circuit to the empty result before any recorder read
         (manager.py lines 2658-2659).
[ERO-2]  _extract_return_overhead: a cleaning→docked→cleaning state walk books
         the single docked span as overhead and surfaces one return-intervals
         row (the accumulation, lines 2660-2690). The bare-except defensive arm
         (2691-2693) is left unasserted by design — it has no observable
         behaviour distinct from [ERO-1] and faulting recorder internals to
         reach it would be a brittle white-box test.
[CXR-1]  confirm_external_run: a missing pending file → {'ok': False,
         'error': 'pending_not_found'} (manager 2801-2802).
[CXR-2]  confirm_external_run: an override assignment graduates the run — writes
         jobs/<id>.json, unlinks the pending file, and returns ok / job_id (ext-)
         / rooms_learned==1 / rebuilt is False (manager 2827-2860).
[CXR-3]  confirm_external_run: a no-override assignment whose segment area is far
         outside the room's mature learned band → build_graduated_job blocks:
         {'ok': False, 'blocked': [...]} and nothing is graduated (manager
         2824-2825).
[RXR-1]  resegment_external_run: a missing/corrupt pending file → {'ok': False,
         'error': 'pending_not_found'} (manager.py:2922-2923); no file made.
[RXR-2]  resegment_external_run: a v1 record (samples stripped) →
         {'ok': False, 'error': 'not_resegmentable', 'reason': 'no_samples'}
         (2924-2925); the file is left untouched.
[RXR-3]  resegment_external_run: a v2 record with NO room_stats.json on disk
         re-segments successfully — the baseline-read except falls back to
         baselines=[] (2929-2932) and the record is rewritten in place.
[RXR-4]  resegment_external_run: a selection that yields no kept segment →
         {'ok': False, 'error': 'empty_segmentation', **meta} (2942-2943) and
         the still-usable file is left UNCHANGED.
[GEP-1]  get_external_pending_runs: a pending job_*.json is listed (count >= 1,
         pending_job_id == file stem) and the result carries the registered
         adapter's brand label.
[GEP-2]  get_external_pending_runs: a vacuum with no external_jobs dir → count 0,
         pending [] and brand None (no crash, no adapter).
[PJI-1]  the UNTRUSTED pending_job_id is rejected by all three handlers that
         interpolate it into a path (confirm / discard / re-segment). Proven by a
         SENTINEL file surviving, not by the return value: a valid-but-missing id
         returns the same pending_not_found, so the dict alone cannot tell a guard
         refusal from an absent record.
[PJI-2]  the control -- a valid id still reaches the handler, so the guard is not
         refusing everything (without this, PJI-1 passes on a blanket reject).
[DXR-2]  discard: an unlink that raises OSError (a lock/permission error, not a
         missing file) surfaces {'ok': False, 'error': str(err)} rather than
         claiming success.
[CXR-5]  confirm: the job is ALREADY graduated when the pending unlink runs, so an
         OSError there must not fail the confirm -- ok stays True and the orphaned
         pending file is the only trace.
[CXR-6]  confirm: rebuild_stats=True with a rebuilder that RAISES still returns
         ok True / rebuilt False. CXR-2b covers the success half of that branch.
[RXR-5]  re-segment: a room_stats.json that IS present passes its room_baselines
         through to resegment_pending_record. RXR-3 covers the absent-file except.
[ERO-3]  return overhead: a non-cleaning span whose two timestamps are EQUAL is a
         zero-length interval and is skipped, not booked as a 0 s row.
[FIND-6] the error latch reaches the pending record, and is released only after.
[EXT-FIN-4]  _finalize_external_run: a room_stats.json that IS present passes its
         room_baselines through to build_pending_record. EXT-FIN-1 covers the
         absent-file except; this is the other half, and the only thing that
         executes the successful read at all.
[EXT-FIN-5]  _finalize_external_run: a DEGENERATE room_stats.json (a bare `null`,
         an empty object, a null room_baselines) still finalizes -- the `or {}`
         guard stands in for the missing dict instead of raising AttributeError
         out of the executor job.
[CXR-7]  confirm_external_run: the bands_by_slug map_id filter DROPS a band whose
         slug matches but whose map does not -- the one branch arm in this file's
         module that measurement still showed unexercised (600->599 never taken).
[CXR-8]  confirm_external_run: a null `room_baselines` is tolerated -- the trailing
         `or []` is what stops `for entry in None` raising TypeError out of a read
         path whose except names only OSError and ValueError.
[RXR-6]  resegment_external_run: a DEGENERATE but valid-JSON room_stats.json still
         re-segments. The SITE 3 twin of EXT-FIN-5, and it carries the same honest
         caveat: only the `or {}` half can bite here.
[RXR-7]  resegment_external_run: a MALFORMED room_stats.json re-segments anyway --
         the ValueError half of `except (OSError, ValueError)`, which until now had
         never run at ANY of the three read sites. RXR-3 covers the OSError half.
[EXT-FIN-6]  _finalize_external_run: a MALFORMED room_stats.json still finalizes --
         the ValueError half at SITE 1. The arm matters more here than at the other
         two, because this read runs inside an executor job.
[CXR-9]  confirm_external_run: a MALFORMED room_stats.json still graduates -- the
         ValueError half at SITE 2, the copy whose except body is a bare `pass`.
         Completes the predicate across all three of its copies.
[CXR-10]  confirm_external_run: a bare `null` / an empty object still graduates --
         SITE 2's `or {}` half, which CXR-8 (a null room_baselines) cannot reach.
         Completes the degenerate-payload matrix across all three read sites.
[RFP-1]  _room_footprints: a real room_pixels raster becomes {room id -> m2}. The
         whole loop was untested -- only the `if not map_data` early return had
         ever run.
[RFP-2]  _room_footprints: a room too small to round to a non-zero area is DROPPED
         while a larger sibling survives -- the `area > 0` conjunct, and the only
         way to take that guard's false arc.
[RFP-3]  _room_footprints: an exploding map accessor is swallowed to {} rather than
         costing the finalize its record.
[EXT-FIN-7]  the footprints actually REACH build_pending_record through the grace
         finalize -- RFP-1 proves the mapping, this proves the wiring.
[QRI-1]  _external_queued_room_ids: the adapter gate. A brand that does not declare
         external_run.queue_from_active_segments gets None and never reads a camera.
[QRI-2]  _external_queued_room_ids: the device's own tap ORDER is preserved, not
         sorted -- the whole reason this snapshot beats inferring from swept area.
[QRI-3]  _external_queued_room_ids: the attribute is DEVICE data, so every element
         is untrusted -- non-numerics skipped, non-positives dropped, duplicates
         deduped at first position, and an all-unusable list collapses to None.
[QRI-4]  _external_queued_room_ids: no resolvable live-map camera -> None.
"""

from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone
from pathlib import Path
from types import SimpleNamespace

import pytest

from pytest_homeassistant_custom_component.common import async_fire_time_changed

import homeassistant.components.recorder as _recorder
from homeassistant.components.recorder import history as _history
import homeassistant.util.dt as dt_util

from custom_components.eufy_vacuum.adapters.registry import (
    register_adapter_config,
    unregister_adapter_config,
)
from custom_components.eufy_vacuum.const import EVENT_EXTERNAL_RUN_PENDING
from custom_components.eufy_vacuum.learning.constants import EXTERNAL_FINALIZE_GRACE_S
from custom_components.eufy_vacuum.learning.external_ingest import build_pending_record
from custom_components.eufy_vacuum.learning.history_store import LearningHistoryStore
from custom_components.eufy_vacuum.mapping.map_source import mapdata_dict_from_obj

from .conftest import setup_map


_VAC = "vacuum.alfred"
_MAP = "6"

# The external-aware adapter config: an active_map + task_status entity and the
# mid-run station-cycle vocabulary (so a plain "Charging" task is NOT mid-run and
# the finalize proceeds rather than rescheduling).
_EXT_ADAPTER = {
    "adapter_id": "t",
    "source": "t",
    "entities": {
        "active_map": "sensor.alfred_active_map",
        "task_status": "sensor.alfred_task",
    },
    "external_mid_run_statuses": ["washing mop", "emptying dust"],
}

_BASE = datetime(2026, 6, 7, 3, 0, 0)


def _c(sec: int, ct: float, ca: float, batt: int = 100) -> dict:
    """One buffered counter sample (cleaning_time/cleaning_area at +sec)."""
    return {
        "t": (_BASE + timedelta(seconds=sec)).isoformat(),
        "cleaning_time": ct,
        "cleaning_area": ca,
        "battery": batt,
    }


def _ss(sec: int, settings: dict) -> dict:
    """One buffered settings sample (the selects snapshot at +sec)."""
    return {"t": (_BASE + timedelta(seconds=sec)).isoformat(), "settings": settings}


# A rising cleaning_area with a long wash plateau between two rooms — the
# confident-cut signature build_pending_record needs to yield 2 segments. Reused
# verbatim from the external-ingest unit suite's _pending_two_rooms fixture.
_COUNTER_SAMPLES = [
    _c(0, 0, 0),
    _c(60, 30, 1), _c(90, 60, 2), _c(120, 90, 3),
    _c(150, 120, 4), _c(180, 150, 5), _c(210, 180, 6),   # room A: area 0->6
    _c(540, 210, 6), _c(570, 240, 8),                     # room B after 330s wash: ->8
]
_SETTINGS_SAMPLES = [
    _ss(60, {"clean_mode": "vacuum_mop"}),
    _ss(540, {"clean_mode": "vacuum"}),
]


def _external_jobs_dir(manager, vacuum_entity_id: str):
    """Resolve the on-disk external_jobs dir for one vacuum (the dir
    discard_external_run unlinks from), creating it so a pending record can be
    seeded the same way the capture path writes it."""
    store = LearningHistoryStore(manager.hass)
    paths = store.get_paths(vacuum_entity_id=vacuum_entity_id)
    ext_dir = paths.root / "external_jobs"
    ext_dir.mkdir(parents=True, exist_ok=True)
    return ext_dir


def test_discard_external_run_deletes_then_idempotent(manager):
    """[DXR-1] discarding a pending record removes the file and is idempotent.

    Write a real pending external_jobs/job_X.json, discard it (file gone,
    {'ok': True, 'pending_job_id': 'job_X'}), then discard the same id again —
    still {'ok': True} because the unlink is missing_ok, so the user double-
    clicking "discard" never produces an error.
    """
    ext_dir = _external_jobs_dir(manager, _VAC)
    pending = ext_dir / "job_X.json"
    pending.write_text(
        json.dumps({"pending_job_id": "job_X", "record_type": "external_pending"}),
        encoding="utf-8",
    )
    assert pending.exists()  # precondition: the record is on disk

    first = manager.discard_external_run(_VAC, "job_X")
    assert first == {"ok": True, "pending_job_id": "job_X"}
    assert not pending.exists()  # the file was actually deleted

    # Discarding the now-absent id again is still ok (missing_ok unlink) —
    # the only observable difference is the file stays gone.
    second = manager.discard_external_run(_VAC, "job_X")
    assert second == {"ok": True, "pending_job_id": "job_X"}
    assert not pending.exists()


async def test_external_grace_finalize_writes_record_and_fires_event(manager, hass):
    """[EXT-FIN-1] the grace timer drives _finalize_external_run to completion.

    EXT-3 only asserts the slot clears; this exercises the *write* half of
    _finalize_external_run: segment the buffered samples into a pending record,
    stamp the return-overhead onto it, write external_jobs/job_<ts>.json, clear
    the slot, and fire EVENT_EXTERNAL_RUN_PENDING with record_path + segment_count.

    No room_stats.json is written, so the missing-baselines ``except (OSError,
    ValueError)`` branch runs (baselines -> []) for free. Time is virtual (the
    grace timer is fired via async_fire_time_changed); the only on-disk side
    effect is the pending record under the per-vacuum learning root.
    """
    manager.ensure_vacuum_record(vacuum_entity_id=_VAC)
    # A 2-room map whose rooms carry slug/floor_type/clean_mode (save_managed_rooms
    # defaults: slug="room_n", floor_type="hardwood", clean_mode="vacuum") — what
    # build_pending_record reads to build each segment's shortlist.
    setup_map(manager, _VAC, _MAP, count=2)
    register_adapter_config(_VAC, _EXT_ADAPTER)

    events: list[dict] = []
    unsub = hass.bus.async_listen(
        EVENT_EXTERNAL_RUN_PENDING, lambda ev: events.append(dict(ev.data))
    )

    try:
        # Open the external capture slot, then seed the buffered samples directly
        # onto it (the metrics listener does this at runtime; here we inject the
        # rising-area + wash-plateau trace so segmentation yields >=1 segment).
        manager.start_external_capture(vacuum_entity_id=_VAC, map_id=_MAP)
        slot = manager.data["active_jobs"][_VAC][_MAP]
        slot["counter_samples"] = [dict(s) for s in _COUNTER_SAMPLES]
        slot["settings_samples"] = [dict(s) for s in _SETTINGS_SAMPLES]
        slot["started_at"] = _BASE.isoformat()

        # Dock with a non-mid-run task ("Charging" is not in
        # external_mid_run_statuses) so the grace finalize closes the run.
        hass.states.async_set(_VAC, "docked")
        hass.states.async_set("sensor.alfred_task", "Charging")

        deferred = await manager.maybe_handle_external_run(vacuum_entity_id=_VAC)
        assert deferred is False
        assert (_VAC, _MAP) in manager._external_grace_timers()  # finalize pending

        # Advance virtual time past the grace window so the timer fires
        # _external_grace_finalize -> _finalize_external_run -> the write + event.
        async_fire_time_changed(
            hass, dt_util.utcnow() + timedelta(seconds=EXTERNAL_FINALIZE_GRACE_S + 1)
        )
        await hass.async_block_till_done()

        # 1) the slot was cleared (the finalize ran to its end). [line 2756]
        cleared = manager.get_active_job(vacuum_entity_id=_VAC, map_id=_MAP)
        assert cleared["status"] != "external"
        assert (_VAC, _MAP) not in manager._external_grace_timers()

        # 2) EVENT_EXTERNAL_RUN_PENDING fired carrying the write result. [2760-2769]
        assert len(events) == 1
        payload = events[0]
        assert payload["vacuum_entity_id"] == _VAC
        assert payload["map_id"] == _MAP
        assert payload["record_path"]  # the on-disk path of the written record
        assert payload["segment_count"] >= 1  # the wash plateau => >=1 segment

        # 3) the pending record exists on disk under external_jobs/. [line 2751-2752]
        store = LearningHistoryStore(hass)
        paths = store.get_paths(vacuum_entity_id=_VAC)
        ext_dir = paths.root / "external_jobs"
        written = [p for p in ext_dir.glob("job_*.json")
                   if str(p) == payload["record_path"]]
        assert len(written) == 1  # this run's record (external_jobs/ is shared across tests)
        assert str(written[0]) == payload["record_path"]

        # 4) the return-overhead stamp is present on the persisted record. [2746-2747]
        record = json.loads(written[0].read_text(encoding="utf-8"))
        assert "return_overhead_s" in record
        assert "return_intervals" in record
        assert isinstance(record["return_intervals"], list)
        # the record's own segment count matches what the event advertised.
        assert record["segment_count"] == payload["segment_count"]
    finally:
        unsub()
        for _cancel in list(manager._external_grace_timers().values()):
            _cancel()
        unregister_adapter_config(_VAC)


# W5c pose stream helpers — a cleaned room (zigzag anchors + rising cleaning_area) and a
# parked dock (jitter + flat area). The finalize resolves the attribution engine from the
# adapter; _EXT_ADAPTER declares no room_attribution block, so it falls back to the Eufy engine.
def _pose_clean(rid: int, start: int, n: int, area0: float, step: float) -> list[dict]:
    pts = [(0.0, 0.0), (0.1, 0.1)]
    return [
        {"t": (_BASE + timedelta(seconds=start + 2 * i)).strftime("%Y-%m-%dT%H:%M:%SZ"),
         "current_room": rid, "anchor": list(pts[i % 2]), "cleaning_area": area0 + i * step}
        for i in range(n)
    ]


def _pose_park(rid: int, start: int, n: int, area: float) -> list[dict]:
    pts = [(0.5, 0.5), (0.51, 0.51)]
    return [
        {"t": (_BASE + timedelta(seconds=start + 2 * i)).strftime("%Y-%m-%dT%H:%M:%SZ"),
         "current_room": rid, "anchor": list(pts[i % 2]), "cleaning_area": area}
        for i in range(n)
    ]


async def test_external_grace_finalize_pose_only_record(manager, hass):
    """[EXT-FIN-2] W5c: a run the counter segmenter can't split (NO counter samples) is no
    longer lost — the pose stream stands up a pose-attribution record, and the parked dock
    (room 2, flat area) is excluded while the cleaned room (room 1) is kept."""
    manager.ensure_vacuum_record(vacuum_entity_id=_VAC)
    setup_map(manager, _VAC, _MAP, count=2)
    register_adapter_config(_VAC, _EXT_ADAPTER)
    events: list[dict] = []
    unsub = hass.bus.async_listen(
        EVENT_EXTERNAL_RUN_PENDING, lambda ev: events.append(dict(ev.data))
    )
    try:
        manager.start_external_capture(vacuum_entity_id=_VAC, map_id=_MAP)
        slot = manager.data["active_jobs"][_VAC][_MAP]
        slot["counter_samples"] = []   # no plateaus to segment — pose is the only signal
        slot["settings_samples"] = []
        slot["pose_samples"] = _pose_clean(1, 0, 14, 0.0, 0.2) + _pose_park(2, 28, 20, 2.6)
        slot["started_at"] = _BASE.isoformat()

        hass.states.async_set(_VAC, "docked")
        hass.states.async_set("sensor.alfred_task", "Charging")
        await manager.maybe_handle_external_run(vacuum_entity_id=_VAC)
        async_fire_time_changed(
            hass, dt_util.utcnow() + timedelta(seconds=EXTERNAL_FINALIZE_GRACE_S + 1)
        )
        await hass.async_block_till_done()

        assert manager.get_active_job(vacuum_entity_id=_VAC, map_id=_MAP)["status"] != "external"
        assert len(events) == 1
        record = json.loads(Path(events[0]["record_path"]).read_text(encoding="utf-8"))
        assert record["source"] == "pose_attribution"
        assert record["attribution_mode"] == "robust"
        assert [s["pose_room_id"] for s in record["segments"]] == [1]  # dock (room 2) excluded
        assert record["segments"][0]["shortlist"][0]["room_id"] == 1   # wizard pre-answered
        assert "counter_samples" not in record  # not counter-resegmentable
    finally:
        unsub()
        for _cancel in list(manager._external_grace_timers().values()):
            _cancel()
        unregister_adapter_config(_VAC)


async def test_external_finalize_clears_slot_on_build_error(manager, hass, monkeypatch):
    """[EXT-FIN-3] P1 (review): if record-building raises, the slot is STILL cleared — no zombie
    status='external' slot that the pose sampler keeps writing into and that wedges this
    (vacuum, map)'s future grace handling — and no pending event fires."""
    import custom_components.eufy_vacuum.learning.external_ingest as ei

    manager.ensure_vacuum_record(vacuum_entity_id=_VAC)
    setup_map(manager, _VAC, _MAP, count=2)
    register_adapter_config(_VAC, _EXT_ADAPTER)

    def _boom(**kwargs):
        raise RuntimeError("build boom")

    monkeypatch.setattr(ei, "build_pending_record", _boom)  # _build_and_write imports it at call time
    events: list[dict] = []
    unsub = hass.bus.async_listen(
        EVENT_EXTERNAL_RUN_PENDING, lambda ev: events.append(dict(ev.data))
    )
    try:
        manager.start_external_capture(vacuum_entity_id=_VAC, map_id=_MAP)
        slot = manager.data["active_jobs"][_VAC][_MAP]
        slot["counter_samples"] = [dict(s) for s in _COUNTER_SAMPLES]
        slot["started_at"] = _BASE.isoformat()

        hass.states.async_set(_VAC, "docked")
        hass.states.async_set("sensor.alfred_task", "Charging")
        await manager.maybe_handle_external_run(vacuum_entity_id=_VAC)
        async_fire_time_changed(
            hass, dt_util.utcnow() + timedelta(seconds=EXTERNAL_FINALIZE_GRACE_S + 1)
        )
        await hass.async_block_till_done()

        # The slot cleared despite the build error (no zombie), and nothing was advertised.
        assert manager.get_active_job(vacuum_entity_id=_VAC, map_id=_MAP)["status"] != "external"
        assert (_VAC, _MAP) not in manager._external_grace_timers()
        assert events == []
    finally:
        unsub()
        for _cancel in list(manager._external_grace_timers().values()):
            _cancel()
        unregister_adapter_config(_VAC)


# ---------------------------------------------------------------------------
# _extract_return_overhead — the recorder walk in isolation. EXT-FIN-1 drives
# it indirectly through the finalize path (with no recorder, so it returns
# empty); these call it directly to pin both the bad-window guard and the
# state-walk accumulation. The recorder is never started — get_instance /
# history are monkeypatched so the production call wiring is preserved but runs
# inline against fixed synthetic rows (deterministic, no real time/network).
# ---------------------------------------------------------------------------


class _FakeState:
    """Minimal stand-in for a recorder State row: just .state + .last_changed.

    _extract_return_overhead reads only ``state`` and ``last_changed`` (falling
    back to ``last_updated``), so a tiny object matches what the walk consumes.
    """

    def __init__(self, state: str, last_changed: datetime) -> None:
        self.state = state
        self.last_changed = last_changed
        self.last_updated = last_changed


class _InlineRecorder:
    """get_instance(...) stand-in whose async_add_executor_job runs inline.

    The real path offloads history.state_changes_during_period to the recorder
    executor; running it inline keeps the test deterministic and recorder-free
    while still exercising the production call (func + args unchanged).
    """

    async def async_add_executor_job(self, func, *args):
        return func(*args)


@pytest.mark.parametrize("start_ts,end_ts", [
    ("not-a-timestamp", "also-bad"),                     # unparseable → empty
    ("2026-01-01T00:10:00Z", "2026-01-01T00:05:00Z"),    # end <= start → empty
])
async def test_return_overhead_empty_on_bad_window(manager, start_ts, end_ts):
    """[ERO-1] unparseable or out-of-order timestamps short-circuit to empty.

    This is the guard before any recorder read (lines 2658-2659): no executor
    job is dispatched, so the result is the canonical zero payload."""
    out = await manager._extract_return_overhead(_VAC, start_ts, end_ts)
    assert out == {"return_overhead_s": 0, "return_intervals": []}


async def test_return_overhead_books_mid_run_dock(manager, monkeypatch):
    """[ERO-2] a cleaning→docked→cleaning walk books the docked span as overhead.

    Three recorder rows 60s apart: only the middle (docked) interval is
    non-cleaning, so overhead == 60 and exactly one return-interval row is
    surfaced for it. The trailing cleaning row is the boundary that closes the
    docked interval, and is itself cleaning (not counted)."""
    t0 = datetime(2026, 1, 1, 0, 0, 0, tzinfo=timezone.utc)
    rows = [
        _FakeState("cleaning", t0),
        _FakeState("docked", t0 + timedelta(seconds=60)),
        _FakeState("cleaning", t0 + timedelta(seconds=120)),
    ]

    def _fake_state_changes(hass, start, end, entity_id):
        assert entity_id == _VAC  # the production call wiring is preserved
        return {_VAC: rows}

    # get_instance(...).async_add_executor_job runs the (real) history function
    # inline; history.state_changes_during_period is replaced with fixed rows.
    monkeypatch.setattr(_recorder, "get_instance", lambda hass: _InlineRecorder())
    monkeypatch.setattr(_history, "state_changes_during_period", _fake_state_changes)

    out = await manager._extract_return_overhead(
        _VAC,
        t0.isoformat(),
        (t0 + timedelta(seconds=120)).isoformat(),
    )

    assert out["return_overhead_s"] == 60
    assert len(out["return_intervals"]) == 1
    row = out["return_intervals"][0]
    assert row["state"] == "docked"
    assert row["seconds"] == 60
    assert row["start"] == (t0 + timedelta(seconds=60)).isoformat()


# ---------------------------------------------------------------------------
# confirm_external_run — graduate a pending record into a completed-job record.
# EXT-FIN-1 above writes the pending record; these pick it back up and confirm
# it. The pending record is the SAME 2-segment trace (order 0 area 6.0 m², order
# 1 area 2.0 m²) so the identity gate's pass/block is exact and deterministic.
# ---------------------------------------------------------------------------

# The map's room config the confirm loads on the loop (id -> room dict). The slug
# is the identity key both the learned-band lookup and the graduated profile use.
_CONFIRM_ROOMS = {
    "1": {
        "slug": "kitchen", "name": "Kitchen",
        "floor_type": "hardwood", "clean_mode": "vacuum_mop",
    }
}


def _write_pending(manager, vacuum_entity_id: str, pending_job_id: str) -> dict:
    """Build a real v2 pending record from the shared 2-segment trace and write it
    to external_jobs/<pending_job_id>.json (what confirm_external_run reads)."""
    rec = build_pending_record(
        detection_ts=_BASE.isoformat(), map_id=_MAP,
        counter_samples=[dict(s) for s in _COUNTER_SAMPLES],
        settings_samples=[dict(s) for s in _SETTINGS_SAMPLES],
        rooms={}, baselines=[],
    )
    assert rec is not None and rec["segment_count"] == 2
    ext_dir = _external_jobs_dir(manager, vacuum_entity_id)
    (ext_dir / f"{pending_job_id}.json").write_text(json.dumps(rec), encoding="utf-8")
    return rec


def _write_room_stats_text(manager, vacuum_entity_id: str, text: str) -> None:
    """Write RAW BYTES to the learned room_stats.json.

    The ONE place this suite resolves that path, so the three external-run read
    sites (_finalize_external_run, confirm_external_run, resegment_external_run)
    are all fed the same way.

    Raw text rather than a payload because the ValueError half of each site's
    `except (OSError, ValueError)` can only be reached by bytes that are not valid
    JSON -- json.dumps cannot produce them, so a payload-only helper leaves that
    arm unreachable by construction.

    The real writer is history_store.py::save_room_stats, which mkdirs via
    ensure_dirs; the three read sites call get_paths, which does NOT, so the mkdir
    here is load-bearing rather than belt-and-braces.
    """
    store = LearningHistoryStore(manager.hass)
    learned_dir = store.get_paths(vacuum_entity_id=vacuum_entity_id).learned_dir
    learned_dir.mkdir(parents=True, exist_ok=True)
    (learned_dir / "room_stats.json").write_text(text, encoding="utf-8")


def _write_room_stats(manager, vacuum_entity_id: str, payload) -> None:
    """Write ``payload`` to the learned room_stats.json, verbatim.

    Written as given -- including a bare ``None`` or a null ``room_baselines`` --
    because the degenerate-payload tests exist precisely to drive the `or {}` /
    `or []` guards those reads carry. All three stay VALID JSON, which is the point:
    `except (OSError, ValueError)` does not catch them, so the expression itself
    has to.
    """
    _write_room_stats_text(manager, vacuum_entity_id, json.dumps(payload))


def _band(*, slug: str, avg_area_m2: float, map_id: int | None = None) -> dict:
    """One room_baselines entry, carrying the five keys the external-run path reads.

    Key names and types come from the producer's sole construction site,
    learning/stats_rebuilder.py (the `output_baselines.append({...})` literal) --
    note `map_id` is an INT on disk, never a string, which is why the read sites
    coerce with str() on both sides before comparing.

    This is NOT the full on-disk shape: the producer emits ~35 keys per entry. It
    carries the ones this code path actually consumes -- map_id and room_slug for
    the lookup, and avg_area_m2 / area_sample_count / area_m2_stddev for
    gate_segment_identity -- with area_sample_count at 10 so the gate enforces the
    band instead of returning cold_start.
    """
    return {
        "map_id": int(_MAP) if map_id is None else map_id,
        "room_slug": slug,
        "avg_area_m2": avg_area_m2,
        "area_sample_count": 10,
        "area_m2_stddev": 1.0,
    }


def _write_room_band(manager, vacuum_entity_id: str, *, slug: str, avg_area_m2: float) -> None:
    """Seed a mature learned room_stats.json band for ``slug`` on map _MAP
    (>= 4 samples, tight stddev) so gate_segment_identity enforces it — used to
    drive the no-override block path (confirm reads bands by slug, 2804-2811)."""
    _write_room_stats(
        manager,
        vacuum_entity_id,
        {"room_baselines": [_band(slug=slug, avg_area_m2=avg_area_m2)]},
    )


def test_confirm_external_run_pending_not_found(manager):
    """[CXR-1] no external_jobs/<id>.json on disk → the open() raises OSError and
    confirm returns the pending_not_found sentinel without touching anything."""
    result = manager.confirm_external_run(
        _VAC, _MAP, "job_missing",
        room_assignments=[], rooms={}, rebuild_stats=False,
    )
    assert result == {
        "ok": False, "error": "pending_not_found", "pending_job_id": "job_missing",
    }


def test_confirm_external_run_graduates_with_override(manager):
    """[CXR-2] an override assignment bypasses the area gate, so the run graduates
    deterministically: a jobs/<id>.json is written, the pending file is removed,
    and the result reports ok / job_id (ext-) / rooms_learned / rebuilt."""
    pending_id = "job_cxr2_success"
    _write_pending(manager, _VAC, pending_id)

    store = LearningHistoryStore(manager.hass)
    paths = store.get_paths(vacuum_entity_id=_VAC)
    pending_path = paths.root / "external_jobs" / f"{pending_id}.json"
    assert pending_path.exists()  # precondition: the pending record is on disk

    result = manager.confirm_external_run(
        _VAC, _MAP, pending_id,
        room_assignments=[{"segment_orders": [0], "room_id": 1, "override": True}],
        rooms=_CONFIRM_ROOMS,
        rebuild_stats=False,
    )

    assert result["ok"] is True
    assert result["job_id"] == f"ext-{pending_id}"
    assert result["job_id"].startswith("ext-")
    assert result["rooms_learned"] == 1
    assert result["rebuilt"] is False  # rebuild_stats=False → no rebuild attempted

    # The pending external_jobs/ file was unlinked (manager 2831)...
    assert not pending_path.exists()
    # ...and the graduated completed-job record now exists under jobs/. [2827]
    job_path = paths.jobs_dir / f"{result['job_id']}.json"
    assert job_path.exists()
    assert result["job_path"] == str(job_path)
    saved = json.loads(job_path.read_text(encoding="utf-8"))
    assert saved["record_type"] == "completed_job"
    assert saved["origin"] == "external"
    assert [r["slug"] for r in saved["job_profile"]["rooms"]] == ["kitchen"]


def test_confirm_external_run_rebuilds_stats(manager):
    """[CXR-2b] the DEFAULT confirm path (rebuild_stats=True) rebuilds the learning
    aggregates after graduating the run, so the result reports rebuilt=True — this
    is the card's normal confirm (the service schema defaults rebuild_stats=True).
    CXR-2 covers the opted-out (rebuild_stats=False) variant; this drives the
    rebuild branch at manager.py 2835-2847."""
    pending_id = "job_cxr2b_rebuild"
    _write_pending(manager, _VAC, pending_id)

    result = manager.confirm_external_run(
        _VAC, _MAP, pending_id,
        room_assignments=[{"segment_orders": [0], "room_id": 1, "override": True}],
        rooms=_CONFIRM_ROOMS,
        rebuild_stats=True,
    )

    assert result["ok"] is True
    assert result["job_id"] == f"ext-{pending_id}"
    assert result["rebuilt"] is True  # the rebuild branch ran and succeeded


def test_confirm_external_run_blocked_without_override(manager):
    """[CXR-3] without override, an assignment whose segment area (6.0 m²) is far
    outside the room's mature learned band (avg 50 m²) fails the tier-1 identity
    gate, so build_graduated_job returns (None, blocked) and confirm returns
    {'ok': False, 'blocked': [...]} leaving the pending file intact."""
    pending_id = "job_cxr3_blocked"
    _write_pending(manager, _VAC, pending_id)
    # kitchen's learned area is ~50 m²; the assigned segment is 6.0 m² → mismatch.
    _write_room_band(manager, _VAC, slug="kitchen", avg_area_m2=50.0)

    store = LearningHistoryStore(manager.hass)
    paths = store.get_paths(vacuum_entity_id=_VAC)
    pending_path = paths.root / "external_jobs" / f"{pending_id}.json"

    result = manager.confirm_external_run(
        _VAC, _MAP, pending_id,
        room_assignments=[{"segment_orders": [0], "room_id": 1, "override": False}],
        rooms=_CONFIRM_ROOMS,
        rebuild_stats=False,
    )

    assert result["ok"] is False
    assert result["blocked"]  # at least one blocked assignment
    blocked = result["blocked"][0]
    assert blocked["room_id"] == 1
    assert blocked["reason"] == "area_mismatch"
    assert blocked["plausible"] is False
    assert result["pending_job_id"] == pending_id

    # A blocked confirm graduates nothing: the pending record stays put and no
    # completed-job record was written. [2824-2825]
    assert pending_path.exists()
    assert not (paths.jobs_dir / f"ext-{pending_id}.json").exists()


# ---------------------------------------------------------------------------
# resegment_external_run — the review wizard's server-side re-segment. The happy
# round trip is covered at the service level (test_learning_services
# .test_resegment_external_run_round_trip); these pin the three residual guard
# branches that route is too coarse to reach, driven directly against the real
# sync manager method with real on-disk pending records (reusing _write_pending /
# _external_jobs_dir from the confirm block — the SAME 2-segment v2 trace).
#
# [RXR-1]  missing/corrupt pending file -> {'ok': False, 'error':
#          'pending_not_found'} (the except at manager.py:2922-2923); no file made.
# [RXR-2]  a v1 record (samples stripped) -> {'ok': False, 'error':
#          'not_resegmentable', 'reason': 'no_samples'} (2924-2925); file untouched.
# [RXR-3]  a v2 record with NO room_stats.json on disk re-segments successfully ->
#          the baseline-read except falls back to baselines=[] (2929-2932) and the
#          record is rewritten in place with its samples preserved.
# [RXR-4]  a selection that yields no kept segment -> resegment_pending_record
#          returns (None, meta) -> {'ok': False, 'error': 'empty_segmentation',
#          **meta} (2942-2943) and the still-usable file is left UNCHANGED.
# ---------------------------------------------------------------------------


def _reseg_pending_path(manager, vacuum_entity_id: str, job_id: str):
    """The on-disk path resegment_external_run reads/writes for one record."""
    return _external_jobs_dir(manager, vacuum_entity_id) / f"{job_id}.json"


def test_resegment_missing_pending_returns_not_found(manager):
    """[RXR-1] no record on disk for the id -> the open() raises and the
    ``except (OSError, ValueError)`` (manager.py:2922-2923) returns
    pending_not_found WITHOUT creating any file."""
    _external_jobs_dir(manager, _VAC)  # dir exists; the record does not
    result = manager.resegment_external_run(
        _VAC, _MAP, "job_reseg_missing",
        expected_rooms=2, active_boundaries=None, rooms={},
    )
    assert result == {"ok": False, "error": "pending_not_found"}
    # the guard must not have written/created the file as a side effect.
    assert not _reseg_pending_path(manager, _VAC, "job_reseg_missing").exists()


def test_resegment_v1_record_not_resegmentable(manager):
    """[RXR-2] a legacy v1 record (samples stripped) is found but has no
    ``counter_samples`` -> not_resegmentable / no_samples (manager.py:2924-2925).
    The file is left intact (the guard returns before any write)."""
    pending_id = "job_reseg_v1"
    _write_pending(manager, _VAC, pending_id)
    path = _reseg_pending_path(manager, _VAC, pending_id)
    rec = json.loads(path.read_text(encoding="utf-8"))
    rec.pop("counter_samples", None)
    rec.pop("settings_samples", None)
    rec["schema_version"] = 1
    path.write_text(json.dumps(rec), encoding="utf-8")
    before = path.read_text(encoding="utf-8")

    result = manager.resegment_external_run(
        _VAC, _MAP, pending_id,
        expected_rooms=3, active_boundaries=None, rooms={},
    )
    assert result == {
        "ok": False, "error": "not_resegmentable", "reason": "no_samples",
    }
    # untouched: a v1 record stays exactly as written.
    assert path.read_text(encoding="utf-8") == before


def test_resegment_success_with_no_room_stats_on_disk(manager):
    """[RXR-3] a re-segment succeeds even though no ``room_stats.json`` exists ->
    the baseline read's ``except`` falls back to ``baselines = []``
    (manager.py:2929-2932) and the record is rewritten in place.

    Re-segmenting to the existing segment_count (2) is the minimal selection that
    still drives the full success path (segmenter + ``store.write_json``) without
    changing the segmentation, giving a stable structural assertion."""
    pending_id = "job_reseg_ok"
    rec = _write_pending(manager, _VAC, pending_id)
    path = _reseg_pending_path(manager, _VAC, pending_id)

    # The branch under test fires when the learned-bands file is absent.
    #
    # This block used to unlink room_stats.json first, on the stated grounds that
    # "the phac config_dir is SHARED across tests". MEASURED 2026-11-07: it is not.
    # tests/conftest.py overrides phac's `hass_config_dir` with a function-scoped
    # `str(tmp_path)`, and phac feeds that straight to the hass fixture
    # (plugins.py, `config_dir=hass_config_dir`), so every test gets its own
    # directory -- a probe confirmed two tests in one module see different
    # config_dirs and neither can see the other's files.
    #
    # So the unlink was a guaranteed no-op guarding an ordering hazard that does not
    # exist, and it is gone. The assertion stays, upgraded from a repair to a
    # PRECONDITION: absence is by construction, and if anyone ever does introduce
    # module- or session-scoped seeding, this goes red and says so instead of being
    # silently papered over.
    store = LearningHistoryStore(manager.hass)
    learned_dir = store.get_paths(vacuum_entity_id=_VAC).learned_dir
    assert not (learned_dir / "room_stats.json").exists()

    result = manager.resegment_external_run(
        _VAC, _MAP, pending_id,
        expected_rooms=rec["segment_count"], active_boundaries=None, rooms={},
    )
    assert result["ok"] is True
    assert result["segment_count"] == 2
    assert result["pending_job_id"] == pending_id
    # the response is sample-stripped (the card never needs the raw samples).
    assert "counter_samples" not in result
    # the on-disk record was rewritten and keeps its samples for the next pass.
    on_disk = json.loads(path.read_text(encoding="utf-8"))
    assert on_disk["segment_count"] == 2
    assert on_disk["counter_samples"]


def test_resegment_empty_segmentation_leaves_file_untouched(manager):
    """[RXR-4] a v2 record whose run never covered a full room (every segment is
    sub-``_MIN_ROOM_AREA_M2`` and is dropped) re-segments to nothing:
    ``resegment_pending_record`` returns ``(None, meta)`` so the manager returns
    ``{ok: False, error: 'empty_segmentation', **meta}`` (manager.py:2942-2943)
    and — critically — does NOT overwrite the still-usable file.

    The record is hand-built (a sub-room run can't come from build_pending_record,
    which drops it too) with truthy ``counter_samples`` so it clears the v1 guard
    and reaches the segmenter. ``active_boundaries=[]`` selects no cuts -> one
    merged segment whose ~0.3 m² area is below the room threshold -> dropped."""
    pending_id = "job_reseg_empty"
    sub_room = {
        "schema_version": 2,
        "status": "pending",
        "origin": "external",
        "detection_ts": _BASE.isoformat(),
        "map_id": _MAP,
        "segment_count": 1,
        "suggested_room_count": 1,
        "gap_transit_s": 60.0,
        "candidates": [],
        "active_boundaries": [],
        # truthy samples (passes the no_samples guard) but the whole run is < 0.5 m².
        "counter_samples": [_c(0, 0, 0), _c(30, 30, 0.1), _c(60, 60, 0.2), _c(90, 90, 0.3)],
        "settings_samples": [],
        "segments": [{"order": 0, "boundary_id": None, "area_m2": 0.3}],
    }
    path = _reseg_pending_path(manager, _VAC, pending_id)
    path.write_text(json.dumps(sub_room), encoding="utf-8")
    before = path.read_text(encoding="utf-8")

    result = manager.resegment_external_run(
        _VAC, _MAP, pending_id,
        expected_rooms=None, active_boundaries=[], rooms={},
    )
    assert result["ok"] is False
    assert result["error"] == "empty_segmentation"
    # the selection meta is spread into the result (explicit boundary mode).
    assert result["mode"] == "explicit"
    # fail-safe: the usable record on disk is left exactly as it was.
    assert path.read_text(encoding="utf-8") == before


# ---------------------------------------------------------------------------
# get_external_pending_runs — list pending external_jobs/ records for the card,
# tagged with the adapter's brand label. Real manager, real on-disk records
# under the per-vacuum learning root (same dir the capture path writes to).
#
# [GEP-1] a pending job_*.json is listed (count >= 1, pending_job_id == stem)
#         and the result carries the registered adapter's brand label.
# [GEP-2] a vacuum with no external_jobs dir → count 0, pending [] (no crash).
# ---------------------------------------------------------------------------

# Minimal config: only the brand label is under test here; no mapping block (so
# _validate_adapter passes clean) and no entities (this method never reads them).
_GEP_ADAPTER = {"adapter_id": "t", "source": "t", "brand": "Eufy"}


def test_get_external_pending_runs_lists_record_with_brand(manager):
    """[GEP-1] a pending record is listed and tagged with the adapter brand.

    Register an adapter carrying ``brand: "Eufy"``, write one real
    external_jobs/job_*.json, then call get_external_pending_runs. The card-
    facing contract is observable end to end: ``count`` counts the record,
    the ``pending`` list contains the record dict with ``pending_job_id`` set
    to the file stem (load_pending_runs derives it from the filename), and
    ``brand`` is the adapter's label (sourced from the registry, kept out of
    the card itself).
    """
    register_adapter_config(_VAC, _GEP_ADAPTER)
    try:
        ext_dir = _external_jobs_dir(manager, _VAC)
        pending = ext_dir / "job_GEP1.json"
        pending.write_text(
            json.dumps({"record_type": "external_pending", "map_id": "6"}),
            encoding="utf-8",
        )
        assert pending.exists()  # precondition: the record is on disk

        out = manager.get_external_pending_runs(_VAC)

        # the result is the card's data envelope, keyed on this vacuum.
        assert out["vacuum_entity_id"] == _VAC
        assert out["count"] >= 1
        # the count must agree with the listed records (no off-by-one).
        assert out["count"] == len(out["pending"])
        # our record is present, identified by the filename stem.
        ids = {rec.get("pending_job_id") for rec in out["pending"]}
        assert "job_GEP1" in ids
        # and the embedded record payload survived the load.
        rec = next(r for r in out["pending"] if r.get("pending_job_id") == "job_GEP1")
        assert rec["record_type"] == "external_pending"
        # brand label comes from the registered adapter, not the card.
        assert out["brand"] == "Eufy"
    finally:
        for _cancel in list(manager._external_grace_timers().values()):
            _cancel()
        unregister_adapter_config(_VAC)


def test_get_external_pending_runs_empty_when_no_dir(manager):
    """[GEP-2] no external_jobs dir → an empty envelope, not an error.

    Without any registered adapter and without an external_jobs directory,
    load_pending_runs returns [] (the OSError-on-listdir path), so the card
    gets ``count == 0``, ``pending == []`` and ``brand is None`` (no adapter
    registered → the card falls back to generic phrasing). A different vacuum
    id keeps this isolated from any record the prior test seeded.
    """
    other = "vacuum.no_external"
    out = manager.get_external_pending_runs(other)

    assert out["vacuum_entity_id"] == other
    assert out["count"] == 0
    assert out["pending"] == []
    assert out["brand"] is None


async def test_external_finalize_carries_the_error_latch_and_commits_it(manager, hass):
    """[FIND-6] the error latch reaches the pending record, and is released only after.

    The write half of the FIND-6 chain. The tracker now latches for app-started runs, so
    _finalize_external_run peeks the latch onto the record before clearing the slot, and
    commits (clears) it only once the file is on disk — the same peek/commit discipline the
    dispatched finalizer uses, so a failed write leaves the history recoverable.

    Peek ordering matters here: `clear_active_job` runs in the finalize's `finally`, so the
    peek must happen while the capture is still in flight.
    """
    from custom_components.eufy_vacuum.const import DATA_ERROR_TRACKER, DOMAIN
    from custom_components.eufy_vacuum.core.error_tracker import ErrorTracker

    manager.ensure_vacuum_record(vacuum_entity_id=_VAC)
    setup_map(manager, _VAC, _MAP, count=2)
    register_adapter_config(_VAC, _EXT_ADAPTER)

    tracker = ErrorTracker(hass, runtime_manager=manager)
    tracker._vacuum_entities[_VAC] = {"error_message": "sensor.alfred_err",
                                      "task_status": "sensor.alfred_task"}
    hass.data.setdefault(DOMAIN, {})[DATA_ERROR_TRACKER] = tracker

    events: list[dict] = []
    unsub = hass.bus.async_listen(
        EVENT_EXTERNAL_RUN_PENDING, lambda ev: events.append(dict(ev.data))
    )

    try:
        manager.start_external_capture(vacuum_entity_id=_VAC, map_id=_MAP)
        slot = manager.data["active_jobs"][_VAC][_MAP]
        slot["counter_samples"] = [dict(s) for s in _COUNTER_SAMPLES]
        slot["settings_samples"] = [dict(s) for s in _SETTINGS_SAMPLES]
        # AWARE, because that is what start_external_capture writes (_iso_now). The other
        # tests here use a naive _BASE and never notice, since they don't run the tracker.
        slot["started_at"] = _BASE.replace(tzinfo=timezone.utc).isoformat()

        # The robot gets stuck mid-run and then recovers — the ordinary shape.
        tracker._record_rising_edge(_VAC, message="Brush stuck", code=70,
                                    attribute_code=None)
        tracker._record_falling_edge(_VAC)
        await hass.async_block_till_done()
        assert tracker.get_record(_VAC)["active_run_error"] is not None, (
            "precondition: the external run must latch at all"
        )

        hass.states.async_set(_VAC, "docked")
        hass.states.async_set("sensor.alfred_task", "Charging")
        assert await manager.maybe_handle_external_run(vacuum_entity_id=_VAC) is False

        async_fire_time_changed(
            hass, dt_util.utcnow() + timedelta(seconds=EXTERNAL_FINALIZE_GRACE_S + 1)
        )
        await hass.async_block_till_done()

        assert len(events) == 1
        record = json.loads(Path(events[0]["record_path"]).read_text(encoding="utf-8"))

        run_errors = record.get("run_errors")
        assert run_errors is not None, "the pending record carries no error evidence"
        assert run_errors["error_count"] == 1
        assert run_errors["errors"][0]["message"] == "Brush stuck"
        assert run_errors["errors"][0]["recovered_at"] is not None
        # No job id to attach — external captures get theirs at graduate time.
        assert run_errors["active_job_id"] is None

        # Committed: the record is durable, so the latch is released for the next run.
        assert tracker.get_record(_VAC)["active_run_error"] is None
        # The device-level buffer is untouched by a commit — it clears on acknowledge only.
        assert tracker.get_record(_VAC)["last_device_error"]["message"] == "Brush stuck"
    finally:
        unsub()
        hass.data.get(DOMAIN, {}).pop(DATA_ERROR_TRACKER, None)
        unregister_adapter_config(_VAC)


# ---------------------------------------------------------------------------
# Gaps closed from the 2026-11-07 coverage classification. Its own reasoning named
# the priority: "the traversal guard and the active_segments coercion are real
# behaviours that currently have no regression test." The guard is a delete/write
# primitive over arbitrary .json paths, so it goes first.
# ---------------------------------------------------------------------------

_MALFORMED_PENDING_IDS = [
    "../victim",         # the traversal itself: <root>/external_jobs/../victim.json
    "job_../victim",     # right prefix, but a separator still escapes
    "job_x/../victim",   # separator mid-id
    "",                  # empty
    "job_",              # prefix with nothing after it
    "notjob_1",          # plausible shape, wrong prefix
]


def _sentinel(manager, vacuum_entity_id: str):
    """A file one level ABOVE external_jobs/, exactly where "../victim" lands.

    `pathlib` does not normalise "..", so `root / "external_jobs" / "../victim.json"`
    is `root/victim.json` once the OS resolves it. If the guard is gone, discard
    unlinks this file and confirm/re-segment read it.

    ⚠ `external_jobs/` MUST EXIST for that to be true, and this helper creates it for
    exactly that reason. The OS resolves path components left to right, so with the
    directory absent the open/unlink fails on ENOENT at the missing component before
    ".." can cancel it — the traversal is unreachable and the sentinel can never be
    touched. Measured: without the mkdir, deleting re-segment's guard reddened
    NOTHING, because its assertion was riding on a path that could not resolve.
    """
    store = LearningHistoryStore(manager.hass)
    root = store.get_paths(vacuum_entity_id=vacuum_entity_id).root
    _external_jobs_dir(manager, vacuum_entity_id)  # the traversal's first component
    victim = root / "victim.json"
    victim.write_text(json.dumps({"keep": "me"}), encoding="utf-8")
    return victim


@pytest.mark.parametrize("bad_id", _MALFORMED_PENDING_IDS, ids=[
    "traversal", "prefixed_traversal", "mid_id_separator", "empty", "bare_prefix", "wrong_prefix",
])
def test_malformed_pending_job_id_refused_by_all_three_handlers(manager, bad_id):
    """[PJI-1] the id the card echoes back is untrusted on all three paths.

    THE RETURN VALUE IS NOT SUFFICIENT PROOF and that is why the sentinel is here.
    A valid-but-missing id already returns {'ok': False, 'error': 'pending_not_found'}
    from re-segment's own except arm, byte-identical to the guard's refusal — so a
    test asserting only the dict would stay green with the guard deleted. The
    surviving file is the assertion that actually distinguishes them.

    confirm is the one case the dict DOES discriminate: the guard returns two keys,
    while the file-missing path adds `pending_job_id`. Both are asserted.
    """
    victim = _sentinel(manager, _VAC)

    confirmed = manager.confirm_external_run(
        _VAC, _MAP, bad_id, room_assignments=[], rooms={}, rebuild_stats=False,
    )
    assert confirmed == {"ok": False, "error": "pending_not_found"}, (
        "the guard refuses with exactly two keys; the file-missing path at the open() "
        "below it adds pending_job_id, so this dict says the guard fired"
    )

    discarded = manager.discard_external_run(_VAC, bad_id)
    assert discarded == {"ok": False, "error": "pending_not_found"}

    resegmented = manager.resegment_external_run(
        _VAC, _MAP, bad_id, expected_rooms=2, active_boundaries=None, rooms={},
    )
    assert resegmented == {"ok": False, "error": "pending_not_found"}

    assert victim.exists(), (
        f"pending_job_id {bad_id!r} reached the filesystem - the guard is the only "
        "thing standing between an authenticated caller and an unlink/rewrite of an "
        "arbitrary .json path"
    )
    assert json.loads(victim.read_text(encoding="utf-8")) == {"keep": "me"}


def test_a_valid_pending_job_id_still_reaches_the_handler(manager):
    """[PJI-2] the control, and the reason PJI-1 means anything.

    A guard that refused every id would pass all six cases above. This asserts the
    accepting half: a well-formed id with a real record on disk is processed.
    """
    ext_dir = _external_jobs_dir(manager, _VAC)
    pending = ext_dir / "job_pji2.json"
    pending.write_text(json.dumps({"pending_job_id": "job_pji2"}), encoding="utf-8")

    result = manager.discard_external_run(_VAC, "job_pji2")

    assert result == {"ok": True, "pending_job_id": "job_pji2"}
    assert not pending.exists()


def test_discard_surfaces_an_unlink_oserror(manager, monkeypatch):
    """[DXR-2] a failed delete must not report success.

    DXR-1 covers the missing_ok case (a double-click is fine). This is the other
    error class: the file is there and cannot be removed — a lock or a permission
    problem — where claiming ok would leave the card showing a record the user
    believes they discarded.
    """
    ext_dir = _external_jobs_dir(manager, _VAC)
    pending = ext_dir / "job_dxr2.json"
    pending.write_text(json.dumps({"pending_job_id": "job_dxr2"}), encoding="utf-8")

    real_unlink = Path.unlink

    def _refuse(self, *args, **kwargs):
        if self.name == "job_dxr2.json":
            raise PermissionError("locked by another process")
        return real_unlink(self, *args, **kwargs)

    monkeypatch.setattr(Path, "unlink", _refuse)

    result = manager.discard_external_run(_VAC, "job_dxr2")

    assert result["ok"] is False
    assert "locked by another process" in result["error"]
    assert pending.exists(), "the record is still there, which is what the error reports"


def test_confirm_tolerates_a_failed_pending_unlink(manager, monkeypatch):
    """[CXR-5] the graduation already happened; the cleanup must not undo it.

    save_completed_job runs BEFORE the pending unlink, so by the time the unlink can
    fail the job is written and learning has it. Failing the confirm here would tell
    the user the run was not graduated when it was, and a retry would be refused for
    a job that already exists.
    """
    pending_id = "job_cxr5_unlink_fails"
    _write_pending(manager, _VAC, pending_id)
    store = LearningHistoryStore(manager.hass)
    paths = store.get_paths(vacuum_entity_id=_VAC)
    pending_path = paths.root / "external_jobs" / f"{pending_id}.json"

    real_unlink = Path.unlink

    def _refuse(self, *args, **kwargs):
        if self.name == f"{pending_id}.json":
            raise PermissionError("pending file is locked")
        return real_unlink(self, *args, **kwargs)

    monkeypatch.setattr(Path, "unlink", _refuse)

    result = manager.confirm_external_run(
        _VAC, _MAP, pending_id,
        room_assignments=[{"segment_orders": [0], "room_id": 1, "override": True}],
        rooms=_CONFIRM_ROOMS,
        rebuild_stats=False,
    )

    assert result["ok"] is True, "a cleanup failure must not fail an already-graduated run"
    assert result["job_id"] == f"ext-{pending_id}"
    job_path = paths.jobs_dir / f"{result['job_id']}.json"
    assert job_path.exists(), "the graduated record is on disk"
    assert pending_path.exists(), "the orphaned pending file is the only trace of the failure"


def test_confirm_survives_a_raising_stats_rebuild(manager, monkeypatch):
    """[CXR-6] the rebuild is best-effort, and the code says so.

    CXR-2b drives the success half of this branch. Here rebuild_all raises: the job
    is already graduated and the pending file already removed, so the confirm reports
    ok with rebuilt False and the user is told to rerun the rebuild service rather
    than being told the confirm failed.
    """
    import custom_components.eufy_vacuum.learning.stats_rebuilder as _sr

    pending_id = "job_cxr6_rebuild_raises"
    _write_pending(manager, _VAC, pending_id)

    def _boom(self, **kwargs):
        raise RuntimeError("aggregate rebuild blew up")

    monkeypatch.setattr(_sr.LearningStatsRebuilder, "rebuild_all", _boom)

    result = manager.confirm_external_run(
        _VAC, _MAP, pending_id,
        room_assignments=[{"segment_orders": [0], "room_id": 1, "override": True}],
        rooms=_CONFIRM_ROOMS,
        rebuild_stats=True,
    )

    assert result["ok"] is True, "the graduation stands even though the rebuild failed"
    assert result["rebuilt"] is False
    assert result["job_id"] == f"ext-{pending_id}"


def test_resegment_passes_through_present_room_baselines(manager, monkeypatch):
    """[RXR-5] the half of the baseline read RXR-3 cannot reach.

    RXR-3 deletes room_stats.json so the except arm fires and baselines fall back to
    []. This seeds the file instead and spies on the real
    resegment_pending_record to assert the bands actually arrive — hardcoding
    baselines=[] would leave RXR-3 green and only this red.
    """
    import custom_components.eufy_vacuum.learning.external_ingest as _ingest

    pending_id = "job_rxr5_baselines"
    rec = _write_pending(manager, _VAC, pending_id)
    _write_room_band(manager, _VAC, slug="kitchen", avg_area_m2=12.5)

    seen = {}
    real = _ingest.resegment_pending_record

    def _spy(**kwargs):
        seen["baselines"] = kwargs.get("baselines")
        return real(**kwargs)

    monkeypatch.setattr(_ingest, "resegment_pending_record", _spy)

    result = manager.resegment_external_run(
        _VAC, _MAP, pending_id,
        expected_rooms=rec["segment_count"], active_boundaries=None, rooms={},
    )

    assert result["ok"] is True
    assert seen["baselines"], "the present room_stats.json must reach the re-segmenter"
    assert [b["room_slug"] for b in seen["baselines"]] == ["kitchen"]
    assert seen["baselines"][0]["avg_area_m2"] == 12.5


async def test_return_overhead_skips_a_zero_length_span(manager, monkeypatch):
    """[ERO-3] a non-cleaning span with equal endpoints is not an interval.

    Recorder rows can share a `last_changed` — two state writes inside the same
    instant. ERO-2 books a real 60 s dock; this asserts the degenerate case is
    dropped rather than surfaced as a 0 s return-interval row, which would show the
    user a return trip that never happened and add a zero divisor downstream.
    """
    t0 = datetime(2026, 1, 1, 0, 0, 0, tzinfo=timezone.utc)
    rows = [
        _FakeState("cleaning", t0),
        _FakeState("docked", t0 + timedelta(seconds=60)),
        _FakeState("cleaning", t0 + timedelta(seconds=60)),   # same instant → zero length
    ]

    def _fake_state_changes(hass, start, end, entity_id):
        assert entity_id == _VAC
        return {_VAC: rows}

    monkeypatch.setattr(_recorder, "get_instance", lambda hass: _InlineRecorder())
    monkeypatch.setattr(_history, "state_changes_during_period", _fake_state_changes)

    out = await manager._extract_return_overhead(
        _VAC, t0.isoformat(), (t0 + timedelta(seconds=60)).isoformat(),
    )

    assert out == {"return_overhead_s": 0, "return_intervals": []}, (
        "a zero-length docked span is not a return trip"
    )


# ---------------------------------------------------------------------------
# [EXT-FIN-4/5] + [CXR-7/8] -- the learned-BASELINE read, from the 2026-11-07
# coverage pass. Three sites read learned/room_stats.json -> room_baselines:
#
#   SITE 1  _finalize_external_run   -> build_pending_record(baselines=...)
#   SITE 2  confirm_external_run     -> build_graduated_job(bands_by_slug=...)
#   SITE 3  resegment_external_run   -> resegment_pending_record(baselines=...)
#
# Measured before this batch: SITE 1's successful read had NEVER run. No test had a
# room_stats.json on disk while a finalize went through -- EXT-FIN-1's own index
# entry says so out loud ("the missing-baselines except branch is exercised for
# free"). SITE 3 already had both halves (RXR-3 absent, RXR-5 present); SITE 2 had
# the present-file arm via CXR-3 but never the map_id filter's other arm.
#
# THE DIVERGENCE BETWEEN THE SITES IS DELIBERATE, recorded here because it reads
# exactly like the shorter-copy bug and is not one. SITES 1 and 3 hand the RAW LIST
# plus a map_id to the callee, which scopes it itself: both route through
# external_ingest.py::_baseline_area_by_slug, whose
# `if str(entry.get("map_id")) != str(map_id): continue` drops every foreign-map
# entry. SITE 2 hands over a dict ALREADY COLLAPSED to slug keys
# (`bands_by_slug: dict[str, dict]`), so the map dimension must be filtered BEFORE
# the call or it is unrecoverable -- last-entry-wins across maps. Hence the filter
# lives at the call site for SITE 2 only. No leak; [CXR-7] pins it.
#
# map_id IS AN INT ON DISK -- the producer, learning/stats_rebuilder.py, emits it
# through _safe_int -- while the live map_id is the string "6". That is why every
# comparison coerces both sides with str(). _band() keeps the int deliberately, so
# a fixture cannot quietly agree with a reader that dropped the coercion.
# ---------------------------------------------------------------------------


async def _drive_grace_finalize(manager, hass, adapter: dict | None = None) -> list[dict]:
    """Run a capture through the grace timer into _finalize_external_run.

    The EXT-FIN-1 recipe, factored out so the baseline tests differ from it in
    nothing but what is on disk. Returns the EVENT_EXTERNAL_RUN_PENDING payloads --
    an empty list means the finalize did not complete, which is how the
    degenerate-payload cases tell "fell back to no baselines" apart from "raised
    inside the executor job".
    """
    manager.ensure_vacuum_record(vacuum_entity_id=_VAC)
    setup_map(manager, _VAC, _MAP, count=2)
    register_adapter_config(_VAC, adapter or _EXT_ADAPTER)

    events: list[dict] = []
    unsub = hass.bus.async_listen(
        EVENT_EXTERNAL_RUN_PENDING, lambda ev: events.append(dict(ev.data))
    )
    try:
        manager.start_external_capture(vacuum_entity_id=_VAC, map_id=_MAP)
        slot = manager.data["active_jobs"][_VAC][_MAP]
        slot["counter_samples"] = [dict(x) for x in _COUNTER_SAMPLES]
        slot["settings_samples"] = [dict(x) for x in _SETTINGS_SAMPLES]
        slot["started_at"] = _BASE.isoformat()

        hass.states.async_set(_VAC, "docked")
        hass.states.async_set("sensor.alfred_task", "Charging")

        assert await manager.maybe_handle_external_run(vacuum_entity_id=_VAC) is False
        async_fire_time_changed(
            hass, dt_util.utcnow() + timedelta(seconds=EXTERNAL_FINALIZE_GRACE_S + 1)
        )
        await hass.async_block_till_done()
    finally:
        unsub()
        # The adapter registry is MODULE-level (register_adapter_config routes to a
        # global coordinator), unlike config_dir which is per-test -- so without this
        # the registration outlives the test and leaks into whatever runs next. Every
        # other registering test in this file already unregisters in a finally.
        unregister_adapter_config(_VAC)
    return events


async def test_finalize_passes_present_room_baselines_to_the_segmenter(
    manager, hass, monkeypatch
):
    """[EXT-FIN-4] the half of SITE 1's baseline read that nothing had executed.

    EXT-FIN-1 runs the same finalize with NO room_stats.json, so it takes the
    `except (OSError, ValueError)` arm and never evaluates the read itself. Seeding
    the file is what makes the successful read run; the spy on the real
    build_pending_record is what proves the bands ARRIVE rather than merely that a
    file was opened. Replacing the read with a hardcoded `baselines=[]` leaves
    EXT-FIN-1 green and only this red.

    The slug is `room_1` because setup_map names its rooms that way -- a band for a
    slug no room carries would be dropped downstream and prove nothing.
    """
    import custom_components.eufy_vacuum.learning.external_ingest as _ingest

    manager.ensure_vacuum_record(vacuum_entity_id=_VAC)
    _write_room_band(manager, _VAC, slug="room_1", avg_area_m2=9.5)

    seen = {}
    real = _ingest.build_pending_record

    def _spy(**kwargs):
        seen["baselines"] = kwargs.get("baselines")
        return real(**kwargs)

    monkeypatch.setattr(_ingest, "build_pending_record", _spy)

    events = await _drive_grace_finalize(manager, hass)

    assert len(events) == 1, "the finalize must still run to completion"
    assert seen.get("baselines"), (
        "the room_stats.json on disk must reach build_pending_record"
    )
    assert [b["room_slug"] for b in seen["baselines"]] == ["room_1"]
    assert seen["baselines"][0]["avg_area_m2"] == 9.5
    assert seen["baselines"][0]["map_id"] == int(_MAP), (
        "the int map_id must arrive unconverted -- the reader coerces, the file does not"
    )


@pytest.mark.parametrize(
    "payload, label",
    [
        (None, "a bare JSON null"),
        ({}, "an empty object"),
        ({"room_baselines": None}, "a null room_baselines"),
    ],
    # Explicit, space-free ids: the default would interpolate the label and give a
    # node id like `[None-a bare JSON null]`, which no `pytest path::id` invocation
    # can be pasted from and which a whitespace-splitting log parser truncates.
    ids=["json_null", "empty_object", "null_room_baselines"],
)
async def test_finalize_survives_a_degenerate_room_stats_payload(
    manager, hass, payload, label
):
    """[EXT-FIN-5] a readable but degenerate room_stats.json must not break finalize.

    All three payloads are valid JSON, so `except (OSError, ValueError)` does NOT
    catch them -- they have to be handled by the expression itself,
    `(json.load(handle) or {}).get("room_baselines", []) or []`. A bare `null`
    without the `or {}` is `None.get(...)`: an AttributeError raised inside the
    executor job, and the pending record never written. An app-started run lost to
    a one-line file.

    HONEST SCOPE -- only the `or {}` half bites at this site. The trailing `or []`
    is redundant here, because the callee's own _baseline_area_by_slug opens with
    `for entry in baselines or []` and tolerates a None itself. That makes
    `{"room_baselines": None}` a coverage case rather than a guard proof for SITE 1.
    [CXR-8] is where that same guard is load-bearing, because SITE 2 iterates the
    value directly instead of passing it on.
    """
    manager.ensure_vacuum_record(vacuum_entity_id=_VAC)
    _write_room_stats(manager, _VAC, payload)

    events = await _drive_grace_finalize(manager, hass)

    assert len(events) == 1, f"{label} must degrade to no baselines, not break finalize"
    assert events[0]["record_path"], "the pending record must still be written"


def test_confirm_drops_a_band_from_another_map(manager):
    """[CXR-7] the bands_by_slug map_id filter -- the arm never taken.

    Two bands share the slug `kitchen`. The map-6 band matches the assignment's
    6.0 m2 segment, so the identity gate passes and the run graduates. The map-7
    band is CXR-3's blocking band (50 m2) and is written SECOND on purpose:
    bands_by_slug is built by plain assignment, so without the
    `if str(entry.get("map_id")) == str(map_id)` filter the later entry wins and the
    gate blocks on a band belonging to a different map.

    The verdict is therefore its own discriminator -- ok True with the filter,
    blocked without it -- so no spy is needed. That also makes this a test of the
    real user-visible consequence: another map's learned area refusing a correct
    confirm on this one.
    """
    pending_id = "job_cxr7_foreign_map"
    _write_pending(manager, _VAC, pending_id)
    _write_room_stats(manager, _VAC, {"room_baselines": [
        _band(slug="kitchen", avg_area_m2=6.0),             # map 6 -- matches
        _band(slug="kitchen", avg_area_m2=50.0, map_id=7),  # map 7 -- would block
    ]})

    store = LearningHistoryStore(manager.hass)
    paths = store.get_paths(vacuum_entity_id=_VAC)

    result = manager.confirm_external_run(
        _VAC, _MAP, pending_id,
        room_assignments=[{"segment_orders": [0], "room_id": 1, "override": False}],
        rooms=_CONFIRM_ROOMS,
        rebuild_stats=False,
    )

    assert result["ok"] is True, (
        f"the map-7 band must not be consulted for map {_MAP}; got {result!r}"
    )
    assert not result.get("blocked")
    assert (paths.jobs_dir / f"ext-{pending_id}.json").exists(), (
        "a passing identity gate must graduate the run"
    )


def test_confirm_tolerates_a_null_room_baselines(manager):
    """[CXR-8] the trailing `or []` at SITE 2 is load-bearing, unlike at SITE 1.

    SITE 2 iterates the value directly -- `for entry in (...).get("room_baselines",
    []) or []` -- so a null reaches the `for` itself. Without the `or []` that is
    `for entry in None`, a TypeError, and the read's `except (OSError, ValueError)`
    does not name TypeError: it escapes confirm_external_run entirely, and the
    user's review wizard fails on a file it only wanted to read.

    With the guard the bands are simply empty, no band is found for `kitchen`, the
    identity gate returns cold_start instead of blocking, and the run graduates.
    """
    pending_id = "job_cxr8_null_bands"
    _write_pending(manager, _VAC, pending_id)
    _write_room_stats(manager, _VAC, {"room_baselines": None})

    store = LearningHistoryStore(manager.hass)
    paths = store.get_paths(vacuum_entity_id=_VAC)

    result = manager.confirm_external_run(
        _VAC, _MAP, pending_id,
        room_assignments=[{"segment_orders": [0], "room_id": 1, "override": False}],
        rooms=_CONFIRM_ROOMS,
        rebuild_stats=False,
    )

    assert result["ok"] is True, (
        f"a null room_baselines must read as no bands; got {result!r}"
    )
    assert (paths.jobs_dir / f"ext-{pending_id}.json").exists()


# ---------------------------------------------------------------------------
# [RXR-6/7] -- SITE 3's remaining baseline arms, named as open when EXT-FIN-4/5 and
# CXR-7/8 landed. RXR-3 covers the absent file (OSError) and RXR-5 the present one;
# these two are what is left:
#
#   RXR-6  valid JSON that is DEGENERATE   -> the `or {}` / `or []` expression guards
#   RXR-7  bytes that are not JSON at all  -> the ValueError half of the except
#
# RXR-7 is the more interesting of the pair: the ValueError half had never executed
# at ANY of the three sites, because the suite's only room_stats.json writer went
# through json.dumps and so could not produce bytes that fail to parse. That is a
# fixture shape foreclosing a code path, not a gap in intent -- hence
# _write_room_stats_text, with the payload helper now delegating to it.
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    "payload, label",
    [
        (None, "a bare JSON null"),
        ({}, "an empty object"),
        ({"room_baselines": None}, "a null room_baselines"),
    ],
    ids=["json_null", "empty_object", "null_room_baselines"],
)
def test_resegment_survives_a_degenerate_room_stats_payload(manager, payload, label):
    """[RXR-6] the SITE 3 twin of [EXT-FIN-5].

    All three payloads are valid JSON, so `except (OSError, ValueError)` does not
    catch them -- the expression
    `(json.load(handle) or {}).get("room_baselines", []) or []` has to. A bare
    `null` without the `or {}` is `None.get(...)`, an AttributeError that the except
    does not name, so it escapes resegment_external_run and the review wizard fails
    on a file it only wanted to read.

    HONEST SCOPE, the same asymmetry [EXT-FIN-5] records: only the `or {}` half
    bites at this site. The trailing `or []` is redundant here because the callee,
    external_ingest.py::resegment_pending_record, reaches
    _baseline_area_by_slug, which opens with `for entry in baselines or []` and
    tolerates a None itself. Measured: removing SITE 3's trailing `or []` reddens
    NOTHING. [CXR-8] is the site where that guard is load-bearing, because confirm
    iterates the value instead of passing it on.
    """
    pending_id = "job_rxr6_degenerate"
    rec = _write_pending(manager, _VAC, pending_id)
    _write_room_stats(manager, _VAC, payload)

    result = manager.resegment_external_run(
        _VAC, _MAP, pending_id,
        expected_rooms=rec["segment_count"], active_boundaries=None, rooms={},
    )

    assert result["ok"] is True, (
        f"{label} must degrade to no baselines, not break the re-segment; got {result!r}"
    )


def test_resegment_survives_a_malformed_room_stats_file(manager):
    """[RXR-7] the ValueError half of the except -- unexercised at all three sites.

    RXR-3 drives the OSError half by deleting the file. This drives the other half
    with bytes that are present and readable but not parseable: `json.load` raises
    JSONDecodeError, a ValueError subclass, which is why naming ValueError in the
    except is what keeps a corrupt learned-stats file from breaking re-segmentation.

    Why it had never run: the suite's only room_stats.json writer serialised through
    json.dumps, so it could not emit invalid JSON. The fixture shape, not the test
    intent, was what made this arm unreachable -- which is the reason
    _write_room_stats_text exists.

    A truncated file is the realistic corruption, not a contrived one. The real
    writer (history_store.py::write_json) writes to a temp file and os.replace()s it
    precisely so a half-written file is never observed; this is what that atomicity
    protects against, and the except is the belt for when something outside the
    integration truncates it anyway.
    """
    pending_id = "job_rxr7_malformed"
    rec = _write_pending(manager, _VAC, pending_id)
    _write_room_stats_text(manager, _VAC, '{"room_baselines": [{"map_id": 6,')

    result = manager.resegment_external_run(
        _VAC, _MAP, pending_id,
        expected_rooms=rec["segment_count"], active_boundaries=None, rooms={},
    )

    assert result["ok"] is True, (
        f"a corrupt room_stats.json must read as no baselines; got {result!r}"
    )


# ---------------------------------------------------------------------------
# [EXT-FIN-6] + [CXR-9] -- the ValueError half at the other two read sites.
#
# [RXR-7] established the arm at SITE 3 and recorded WHY it had never run anywhere:
# the suite's only room_stats.json writer serialised through json.dumps, so bytes
# that fail to parse were unreachable by construction. With _write_room_stats_text
# in place the same input now reaches all three.
#
# The three excepts are the SAME predicate with THREE DIFFERENT BODIES, which is why
# finishing the set is worth two more tests rather than being left at one proven
# copy:
#   SITE 1  `except (OSError, ValueError): baselines = []`   (inside an executor job)
#   SITE 2  `except (OSError, ValueError): pass`             (bare swallow)
#   SITE 3  `except (OSError, ValueError): baselines = []`   -- [RXR-7]
# A body that differs is a consequence that differs: SITE 2's `pass` leaves
# bands_by_slug at {}, so confirm degrades to cold_start rather than to "no learned
# area", and SITE 1's raise would escape through async_add_executor_job.
# ---------------------------------------------------------------------------

# A truncated object: present, readable, and not parseable. json.load raises
# JSONDecodeError, a ValueError subclass -- which is the only reason naming
# ValueError in the except tuple keeps a corrupt learned-stats file from breaking
# the path that reads it.
_MALFORMED_ROOM_STATS = '{"room_baselines": [{"map_id": 6, "room_slug": "kitchen"'


async def test_finalize_survives_a_malformed_room_stats_file(manager, hass):
    """[EXT-FIN-6] SITE 1's ValueError half, which runs inside an executor job.

    The read lives in `_build_and_write`, handed to
    `hass.async_add_executor_job`. An uncaught JSONDecodeError there does not just
    lose the baselines -- it escapes the executor job, so the pending record is
    never written and EVENT_EXTERNAL_RUN_PENDING never fires. The whole app-started
    run is lost, and the user's only clue is a corrupt file they never knowingly
    touched.

    Asserting the EVENT rather than the baselines is deliberate: with the guard the
    bands are empty, which is indistinguishable from EXT-FIN-1's absent-file case on
    the baselines alone. The event is what separates "degraded" from "raised".
    """
    manager.ensure_vacuum_record(vacuum_entity_id=_VAC)
    _write_room_stats_text(manager, _VAC, _MALFORMED_ROOM_STATS)

    events = await _drive_grace_finalize(manager, hass)

    assert len(events) == 1, (
        "a corrupt room_stats.json must not cost the run its pending record"
    )
    assert events[0]["record_path"]
    assert events[0]["segment_count"] >= 1


def test_confirm_survives_a_malformed_room_stats_file(manager):
    """[CXR-9] SITE 2's ValueError half -- the copy whose body is a bare `pass`.

    Same input, different consequence. Here the swallow leaves `bands_by_slug` at
    {}, so no band is found for `kitchen`, gate_segment_identity returns cold_start
    instead of blocking, and the run graduates. Without ValueError in the tuple the
    JSONDecodeError escapes confirm_external_run outright and the review wizard
    fails on a file it only wanted to read.

    With [RXR-7] and [EXT-FIN-6] this closes the predicate at all three of its
    copies -- worth doing explicitly because the bodies differ, so proving one copy
    does not establish the others' behaviour, only that the exception is named.
    """
    pending_id = "job_cxr9_malformed"
    _write_pending(manager, _VAC, pending_id)
    _write_room_stats_text(manager, _VAC, _MALFORMED_ROOM_STATS)

    store = LearningHistoryStore(manager.hass)
    paths = store.get_paths(vacuum_entity_id=_VAC)

    result = manager.confirm_external_run(
        _VAC, _MAP, pending_id,
        room_assignments=[{"segment_orders": [0], "room_id": 1, "override": False}],
        rooms=_CONFIRM_ROOMS,
        rebuild_stats=False,
    )

    assert result["ok"] is True, (
        f"a corrupt room_stats.json must read as no bands; got {result!r}"
    )
    assert not result.get("blocked"), (
        "no band means cold_start, not a block -- an unreadable file must not look "
        "like a learned area the segment disagrees with"
    )
    assert (paths.jobs_dir / f"ext-{pending_id}.json").exists()


# ---------------------------------------------------------------------------
# [CXR-10] -- the last cell of the degenerate-payload matrix.
#
#                        null      {}        {"room_baselines": null}
#   SITE 1  finalize     EXT-FIN-5 EXT-FIN-5 EXT-FIN-5
#   SITE 2  confirm      CXR-10    CXR-10    CXR-8
#   SITE 3  re-segment   RXR-6     RXR-6     RXR-6
#
# CXR-8 drives the TRAILING `or []` at confirm, because confirm is the one site that
# iterates the value directly. It cannot reach the `or {}` half: its payload parses
# to a dict, so `(json.load(handle) or {})` is never exercised. These two inputs are
# what reach it.
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    "payload, label",
    [
        (None, "a bare JSON null"),
        ({}, "an empty object"),
    ],
    ids=["json_null", "empty_object"],
)
def test_confirm_survives_a_degenerate_room_stats_payload(manager, payload, label):
    """[CXR-10] SITE 2's `or {}` half.

    Both payloads are valid JSON, so `except (OSError, ValueError)` does not catch
    them. A bare `null` without the `or {}` is `None.get(...)` -- an AttributeError
    the except does not name, so it escapes confirm_external_run and the review
    wizard fails on a file it only wanted to read.

    HONEST SCOPE, as with [EXT-FIN-5] and [RXR-6]: only the `null` case can bite.
    The empty object reaches `.get("room_baselines", [])`, whose default already
    covers it, so `empty_object` is a coverage case rather than a guard proof -- it
    is here because a `room_stats.json` of `{}` is a real shape (a rebuild that
    found nothing to learn) and the matrix above should have no blank cells.

    Unlike [CXR-7], no band is found for `kitchen` here, so the identity gate returns
    cold_start and the run graduates rather than blocking.
    """
    pending_id = "job_cxr10_degenerate"
    _write_pending(manager, _VAC, pending_id)
    _write_room_stats(manager, _VAC, payload)

    store = LearningHistoryStore(manager.hass)
    paths = store.get_paths(vacuum_entity_id=_VAC)

    result = manager.confirm_external_run(
        _VAC, _MAP, pending_id,
        room_assignments=[{"segment_orders": [0], "room_id": 1, "override": False}],
        rooms=_CONFIRM_ROOMS,
        rebuild_stats=False,
    )

    assert result["ok"] is True, (
        f"{label} must read as no bands, not break the confirm; got {result!r}"
    )
    assert not result.get("blocked")
    assert (paths.jobs_dir / f"ext-{pending_id}.json").exists()


# ---------------------------------------------------------------------------
# [RFP-1..3] + [EXT-FIN-7] -- _room_footprints, which had NO tests at all. A grep
# for it across tests/ returned nothing; measurement agreed, with only the
# `if not map_data: return {}` early return covered and lines 420-434 missed.
#
# The footprints are the cold-start size fingerprint for the external-run shortlist
# ranker: before any room has a learned area, how big a segment is, is what
# discriminates which room it was. So an empty footprint map is not a cosmetic loss
# -- it is the ranker falling back to nothing on exactly the runs it exists for.
#
# WHY THE FIXTURE GOES THROUGH THE PRODUCTION ENCODER. `mapdata_dict_from_obj` is
# what the live memory path runs (map_source_coordinator -> eufy_mapdata_from_
# candidates -> mapdata_dict_from_obj), so building the map_data with it means the
# key set and the base64 come from production code and agree with the live dict by
# construction. A hand-written dict would encode my assumption instead.
#
# AND WHY NOT COPY THE EXISTING RASTER FIXTURE. test_map_source.py's MS-1 map_data
# has two 3x3 rooms. Nine cells at resolution 5 is 9 * 0.0025 = 0.0225 m2, which
# `_area_m2` rounds to 1dp -> 0.0, so BOTH rooms fail the consumer's `area > 0` and
# _room_footprints returns {}. The loop would execute, the test would pass, and the
# only output it ever proved is the same empty dict the old coverage already had.
# Measured through the real producer: at resolution 5 a room needs 20 cells to be
# visible at all (19 -> 0.0, 20 -> 0.1).
#
# TWO GUARDS HERE ARE DEAD, and the docstrings say so rather than pretending:
#   * `rid > 0` (the other half of the same `and`) cannot be false. The producer
#     admits a room only through `if not (0 < rid < _CATCH_ALL_RID): continue`
#     (mapping/map_source.py), and emits that same rid as `number`. Pinned on the
#     producer side by [MS-21] so widening that gate reddens something.
#   * the inner `except (TypeError, ValueError): continue` cannot fire, for two
#     independent reasons: `number` is always an int and `area_m2` always a float
#     from round(), AND the producer call sits OUTSIDE that try, so even a producer
#     raise lands in the outer except instead. Reaching it needs the producer
#     replaced, not a map_data fixture -- so no fixture here is shaped to look as
#     though it covers that arm.
# ---------------------------------------------------------------------------

_FP_W, _FP_H, _FP_RES = 20, 10, 5


def _fp_raster(blocks, w: int = _FP_W, h: int = _FP_H) -> bytes:
    """Byte-per-cell room raster. `blocks` are (rid, x0, x1, y0, y1), inclusive.

    The producer reads `rid = room_px[idx] >> 2`, so a cell belonging to room `rid`
    is the byte `rid << 2`. Same encoding as tests/unit/test_map_source.py::_raster,
    kept as bytes here because mapdata_dict_from_obj does the base64 itself.
    """
    buf = bytearray(w * h)
    for rid, x0, x1, y0, y1 in blocks:
        for yy in range(y0, y1 + 1):
            for xx in range(x0, x1 + 1):
                buf[yy * w + xx] = rid << 2
    return bytes(buf)


def _fp_map_data(blocks, names: dict | None = None) -> dict:
    """A map_data dict built BY THE PRODUCTION ENCODER from a raster."""
    md = mapdata_dict_from_obj(SimpleNamespace(
        room_pixels=_fp_raster(blocks),
        width=_FP_W, height=_FP_H, resolution=_FP_RES,
        origin_x=0, origin_y=0,
        room_outline_width=_FP_W, room_outline_height=_FP_H,
        room_outline_origin_x=0, room_outline_origin_y=0,
        room_names=names or {},
    ))
    assert md is not None, (
        "the encoder refused this object -- fix the fixture, do not feed None"
    )
    return md


def _stub_map_data(manager, monkeypatch, md):
    """Replace the awaited map accessor. MUST be async.

    A plain lambda raises TypeError on the `await`, which the method's own bare
    `except Exception` swallows into {} -- so the test would still pass while
    proving nothing. Same shape as test_dispatch_zone_clean.py::_stub_map_dims.
    """
    async def _md(**_kw):
        return md
    monkeypatch.setattr(manager, "async_get_map_data_dict", _md, raising=False)


async def test_room_footprints_maps_the_raster_to_areas(manager, monkeypatch):
    """[RFP-1] the loop nothing had executed.

    Two rooms of 40 and 80 cells at resolution 5 -> 0.1 and 0.2 m2. The values are
    chosen so the room id and its area are NUMERICALLY DISTINCT (1 vs 0.1, 2 vs
    0.2): with a one-cell-per-id fixture, `out[rid] = area` and `out[area] = rid`
    would produce the same dict, and the assertion could not tell them apart.

    The third block is rid 32, `_CATCH_ALL_RID`. It is in the raster and must NOT
    appear in the result -- the producer filters it, so this also shows the consumer
    receives a pre-filtered list rather than doing that work itself.
    """
    md = _fp_map_data(
        [
            (1, 0, 3, 0, 9),      # 4 x 10 = 40 cells -> 0.1 m2
            (2, 5, 12, 0, 9),     # 8 x 10 = 80 cells -> 0.2 m2
            (32, 15, 19, 0, 9),   # the catch-all rid, filtered by the producer
        ],
        {"1": "Kitchen", "2": "Office"},
    )
    _stub_map_data(manager, monkeypatch, md)

    out = await manager.external_run._room_footprints(_VAC)

    assert out == {1: 0.1, 2: 0.2}, (
        f"the raster must map to device-room-id -> m2; got {out!r}"
    )
    assert all(isinstance(k, int) for k in out), "keys are device room ids, not slugs"
    assert 32 not in out, "the catch-all rid must not reach the footprint map"


async def test_room_footprints_drops_a_room_too_small_to_measure(manager, monkeypatch):
    """[RFP-2] the `area > 0` conjunct -- the only reachable half of that guard.

    `_area_m2` rounds to one decimal place, so at resolution 5 (0.0025 m2 per cell)
    a room under 20 cells comes out as exactly 0.0. The producer still emits it --
    it applies no minimum-pixel filter -- so the consumer's `area > 0` is what keeps
    a one-cell speckle out of the footprint fingerprint, where it would claim a real
    room is 0 m2 and poison the ranker.

    The surviving sibling is the point: asserting `{}` alone would also pass if the
    loop were skipped entirely, so this asserts the GOOD room is still there and the
    sliver is the only thing missing.

    The other half of the same `and`, `rid > 0`, cannot be falsified -- see the note
    above and [MS-21].
    """
    md = _fp_map_data([
        (1, 0, 3, 0, 9),    # 40 cells -> 0.1 m2, survives
        (3, 19, 19, 9, 9),  # 1 cell   -> 0.0025 -> rounds to 0.0, dropped
    ])
    _stub_map_data(manager, monkeypatch, md)

    out = await manager.external_run._room_footprints(_VAC)

    assert out == {1: 0.1}, (
        f"a sub-threshold room must be dropped, not recorded as 0 m2; got {out!r}"
    )
    assert 3 not in out


async def test_room_footprints_swallows_a_failing_map_read(manager, monkeypatch):
    """[RFP-3] the footprint hiccup must never cost the run its record.

    This pins a SWALLOW, not a reachable behaviour, and that is worth stating: the
    layer below (`async_get_map_data_dict`) wraps its own body and documents that it
    never raises, so production cannot reach this arm. The test patches away the very
    boundary whose contract makes the except unnecessary.

    It is still worth having. The comment on the except says "never let a footprint
    hiccup break finalize", and that is a promise about the WHOLE finalize: footprints
    are fetched before the pending record is built, so an escape here loses the record
    and the event entirely. Without the except this test errors instead of returning
    {} -- so the promise is checkable rather than merely asserted in a comment.
    """
    async def _boom(**_kw):
        raise RuntimeError("map read exploded")

    monkeypatch.setattr(manager, "async_get_map_data_dict", _boom, raising=False)

    out = await manager.external_run._room_footprints(_VAC)

    assert out == {}, f"a raising accessor must degrade to no footprints; got {out!r}"


async def test_finalize_passes_footprints_to_the_segmenter(manager, hass, monkeypatch):
    """[EXT-FIN-7] the WIRING, which [RFP-1] does not prove.

    RFP-1 calls _room_footprints directly, so it establishes the mapping but not
    that the result reaches anything. This drives the real grace finalize and spies
    on build_pending_record, so a footprints call whose result were dropped on the
    floor -- or passed under the wrong keyword -- goes red here while RFP-1 stays
    green. The same split the session's other spy tests use: the piece, then the path.
    """
    import custom_components.eufy_vacuum.learning.external_ingest as _ingest

    manager.ensure_vacuum_record(vacuum_entity_id=_VAC)
    _stub_map_data(manager, monkeypatch, _fp_map_data([(1, 0, 3, 0, 9)]))

    seen = {}
    real = _ingest.build_pending_record

    def _spy(**kwargs):
        seen["footprint_by_id"] = kwargs.get("footprint_by_id")
        return real(**kwargs)

    monkeypatch.setattr(_ingest, "build_pending_record", _spy)

    events = await _drive_grace_finalize(manager, hass)

    assert len(events) == 1, "the finalize must still complete"
    assert seen.get("footprint_by_id") == {1: 0.1}, (
        f"the footprints must reach build_pending_record; got {seen!r}"
    )


# ---------------------------------------------------------------------------
# [QRI-1..4] -- _external_queued_room_ids, the last untested block in this module.
# Measured before this batch: lines 204-222 missed entirely, with only the adapter
# gate's `return None` arm ever executed.
#
# What it reads is the live-map camera's `active_segments` attribute: the DEVICE's
# own record of which rooms were selected and IN WHAT ORDER. That is ground truth
# for an app-started run, where the alternative is inferring the cleaned set from
# swept area. It drives `not_reached` on the external record.
#
# WHY EVERY GUARD IN HERE IS LIVE, unlike _room_footprints' above. The footprints
# loop consumes a list built by our own producer, which is why two of its guards are
# dead. This one consumes an ATTRIBUTE off a camera entity -- arbitrary data from
# another integration, which may be absent, a dict, a list of strings, or carry
# duplicates and zeroes. Nothing upstream normalises it, so `int()` really can raise,
# `rid > 0` really can be false, and `rid not in ids` really can fire.
#
# Every test here goes through the REAL `_resolve_live_map_image_entity` via the
# documented per-vacuum override (`data["vacuums"][vid]["live_map_image_entity"]`,
# core/manager.py), which is existence-checked -- so the camera state must exist.
# No monkeypatch of the resolver, which means these cover the wiring as well as the
# parsing and there is no piece-vs-path split to make.
# ---------------------------------------------------------------------------

_QRI_CAM = "camera.alfred_map"

# Sentinel for "set no attribute at all", distinct from every real attribute value
# including None. Defined before the helper and the parametrize list that use it.
_UNSET = object()

# _EXT_ADAPTER plus the one flag that opens this path. Dreame is the shipped brand
# that declares it; the fixture keeps the rest of _EXT_ADAPTER so the only variable
# is the flag itself.
_QRI_ADAPTER = {
    **_EXT_ADAPTER,
    "external_run": {"queue_from_active_segments": True},
}


def _arm_active_segments(manager, hass, value, *, cam: str = _QRI_CAM) -> None:
    """Point the vacuum's live-map override at `cam` and give it `active_segments`.

    The override is existence-checked by the resolver, so the state has to be set
    before it will resolve -- an absent entity resolves to None and the method
    returns before reading any attribute.
    """
    manager.ensure_vacuum_record(vacuum_entity_id=_VAC)
    manager.data["vacuums"][_VAC]["live_map_image_entity"] = cam
    attrs = {} if value is _UNSET else {"active_segments": value}
    hass.states.async_set(cam, "idle", attrs)


async def test_queued_room_ids_is_gated_on_the_adapter_declaring_it(manager, hass):
    """[QRI-1] the gate, and the control for everything below.

    A brand with no `external_run.queue_from_active_segments` must get None without
    reading a camera at all -- the pose-only path stays as it was. This is the arm
    the old coverage already had; it is here as the control, because without it a
    blanket `return None` would satisfy [QRI-3] and [QRI-4] too.
    """
    _arm_active_segments(manager, hass, [1, 2, 3])
    register_adapter_config(_VAC, _EXT_ADAPTER)  # no external_run block
    try:
        assert manager.external_run._external_queued_room_ids(_VAC, _MAP) is None
    finally:
        unregister_adapter_config(_VAC)


async def test_queued_room_ids_preserves_the_device_tap_order(manager, hass):
    """[QRI-2] ORDER, which is the entire point of reading this attribute.

    The ids are deliberately NOT ascending: [3, 1, 2]. A sorted() anywhere in the
    path, or a set-based dedupe, returns [1, 2, 3] and this is the only test that
    can tell. Inferring the cleaned set from swept area gives you membership but
    never the order the user tapped -- that is what this snapshot adds, so order is
    the assertion, not a detail of it.
    """
    _arm_active_segments(manager, hass, [3, 1, 2])
    register_adapter_config(_VAC, _QRI_ADAPTER)
    try:
        out = manager.external_run._external_queued_room_ids(_VAC, _MAP)
    finally:
        unregister_adapter_config(_VAC)

    assert out == [3, 1, 2], f"the device's tap order must survive verbatim; got {out!r}"


@pytest.mark.parametrize(
    "attribute, expected, why",
    [
        ([1, "2", 3.0], [1, 2, 3], "numeric strings and floats coerce via int()"),
        ([1, "kitchen", None, 2], [1, 2], "a non-numeric element is skipped, not fatal"),
        ([0, -2, 3], [3], "zero and negative room ids are dropped"),
        ([2, 1, 2, 3, 1], [2, 1, 3], "duplicates dedupe at FIRST occurrence"),
        (["kitchen", None, 0], None, "an all-unusable list collapses to None"),
        ([], None, "an empty list is None, not []"),
        ({"1": True}, None, "a non-list attribute is refused outright"),
        ("1,2,3", None, "a string is not a list -- and must not be iterated as one"),
        (_UNSET, None, "no active_segments attribute at all"),
    ],
    ids=[
        "coercible", "non_numeric_skipped", "non_positive_dropped",
        "dedupe_first_position", "all_unusable", "empty_list",
        "dict_attribute", "string_attribute", "attribute_absent",
    ],
)
async def test_queued_room_ids_sanitises_untrusted_device_data(
    manager, hass, attribute, expected, why
):
    """[QRI-3] every element of the attribute is untrusted device data.

    `active_segments` comes off another integration's camera entity. Nothing between
    it and this method normalises it, so each row here is a shape the device or that
    integration can actually hand over.

    Two rows are worth naming. `"1,2,3"` is a string: a string IS iterable, so
    without the `isinstance(seg, list)` check it would iterate CHARACTERS and the
    commas would be silently skipped by the int() guard, yielding [1, 2, 3] from
    something that was never a list. And `[]` must come back as None rather than
    [], because the caller distinguishes "no snapshot available" from "a snapshot
    that selected nothing" -- the trailing `or None` is what makes that so.

    `dedupe_first_position` is ALSO an order assertion, which the ablation made
    explicit rather than my reading it off the table: [2, 1, 2, 3, 1] dedupes to
    [2, 1, 3], so sorting the output reddens this row as well as [QRI-2]. Two rows
    guard the tap order, not one.
    """
    _arm_active_segments(manager, hass, attribute)
    register_adapter_config(_VAC, _QRI_ADAPTER)
    try:
        out = manager.external_run._external_queued_room_ids(_VAC, _MAP)
    finally:
        unregister_adapter_config(_VAC)

    assert out == expected, f"{why}: expected {expected!r}, got {out!r}"


async def test_queued_room_ids_returns_none_without_a_live_map_camera(manager, hass):
    """[QRI-4] no resolvable camera -> None, before any attribute read.

    The override points at an entity that does not exist, so the resolver's own
    existence check returns None and `state_obj` is never fetched. This is the
    ordinary case for a brand that declares the flag on an install where the live
    map has not been set up -- it must be quiet, not an exception.

    MEASURED, and not what I expected: the None this asserts flows through the SAME
    `isinstance(seg, list)` refusal that [QRI-3]'s attribute_absent row does, by a
    different route. `cam` None leaves `seg` None, and the element loop sits OUTSIDE
    the try, so deleting that refusal makes this test RAISE rather than return None.
    So this is not purely a resolver test -- it shares a guard with the table above,
    which is why the ablation of that guard is declared to redden both.
    """
    manager.ensure_vacuum_record(vacuum_entity_id=_VAC)
    manager.data["vacuums"][_VAC]["live_map_image_entity"] = "camera.does_not_exist"
    register_adapter_config(_VAC, _QRI_ADAPTER)
    try:
        assert manager.external_run._external_queued_room_ids(_VAC, _MAP) is None
    finally:
        unregister_adapter_config(_VAC)
