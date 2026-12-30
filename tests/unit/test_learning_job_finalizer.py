"""Unit tests for learning/job_finalizer.py — pure-function helpers.

[JF-1]  resolved rooms gain estimate fields from the snapshot timeline, matched first by
        room_id then by slug; unmatched rooms pass through.
[JF-2]  missing/empty snapshot or timeline → completed_job untouched.
[JF-3]  past the floor (2 min cleaned), a run far under the learned estimate is flagged
        early_return_likely_cancelled.
[JF-4]  when the learning estimate raises, expected falls to 0 → a 1.0 min floor; a
        2-min run clears it → duration_not_short (not a cancel).
[JF-14] The per-phase and per-room shape guards SKIP a bad row and keep going.
[JF-15] The timings source is independent of the phase source.
[JF-16] _apply_snapshot_estimates_to_completed_job: the estimate join matches by room_id
        then by slug, enriches both copies of the room list, and PRESERVES every row it
        cannot enrich rather than dropping it.
[JF-17] ...and it declines without touching anything when the snapshot's estimate block
        or the job's resolved_rooms are the wrong shape.
[JF-18] the byte-identical name-lookup loops in _write_incomplete_run_log and
        _update_trouble_rooms_log both step over a torn resolved_rooms row, and a
        stored trouble-rooms log whose `rooms` is not a dict is rebuilt rather than
        indexed.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from unittest.mock import MagicMock

import pytest

from custom_components.eufy_vacuum.adapters.registry import register_adapter_config
from custom_components.eufy_vacuum.learning.utils import known_completed_room_ids
from tests._factories import spec_manager

from custom_components.eufy_vacuum.learning.job_finalizer import (
    LearningJobFinalizer,
    _apply_water_actuals,
    _commanded_break_phase_seconds,
    _compute_total_error_seconds,
    _duration_state_to_seconds,
    _parse_iso_to_utc,
)


@pytest.fixture
def finalizer(tmp_path):
    hass = MagicMock()
    hass.config.config_dir = str(tmp_path)
    return LearningJobFinalizer(hass)


# ---------------------------------------------------------------------------
# _parse_iso_to_utc
# ---------------------------------------------------------------------------

def test_parse_iso_utc_zulu():
    dt = _parse_iso_to_utc("2026-01-01T10:00:00Z")
    assert dt is not None
    assert dt.year == 2026
    assert dt.tzinfo is not None


def test_parse_iso_utc_offset():
    dt = _parse_iso_to_utc("2026-01-01T10:00:00+00:00")
    assert dt is not None
    assert dt.minute == 0


def test_parse_iso_utc_none_returns_none():
    assert _parse_iso_to_utc(None) is None


def test_parse_iso_utc_empty_string_returns_none():
    assert _parse_iso_to_utc("") is None


def test_parse_iso_utc_non_string_returns_none():
    assert _parse_iso_to_utc(12345) is None


def test_parse_iso_utc_garbage_returns_none():
    assert _parse_iso_to_utc("not-a-date") is None


# ---------------------------------------------------------------------------
# _duration_state_to_seconds
# ---------------------------------------------------------------------------

@pytest.mark.parametrize("raw,unit,expected", [
    ("300", "s", 300),
    ("6.15", "min", 369),
    ("0.1", "h", 360),
    ("1500", "ms", 2),
])
def test_duration_state_to_seconds(raw, unit, expected):
    assert _duration_state_to_seconds(raw, unit) == expected


def test_duration_state_to_seconds_bad_value_default():
    assert _duration_state_to_seconds("unavailable", "min", None) is None


# ---------------------------------------------------------------------------
# _compute_total_error_seconds
# ---------------------------------------------------------------------------

def test_error_seconds_no_latch():
    assert _compute_total_error_seconds(None, job_ended_at=None) == 0


def test_error_seconds_empty_errors():
    latch = {"errors": []}
    assert _compute_total_error_seconds(latch, job_ended_at=None) == 0


def test_error_seconds_single_resolved_interval():
    latch = {
        "errors": [
            {
                "captured_at": "2026-01-01T10:00:00Z",
                "recovered_at": "2026-01-01T10:00:30Z",
            }
        ]
    }
    result = _compute_total_error_seconds(latch, job_ended_at="2026-01-01T10:05:00Z")
    assert result == 30


def test_error_seconds_unresolved_bounded_by_job_end():
    latch = {
        "errors": [
            {"captured_at": "2026-01-01T10:00:00Z"}  # no recovered_at
        ]
    }
    result = _compute_total_error_seconds(latch, job_ended_at="2026-01-01T10:01:00Z")
    assert result == 60


def test_error_seconds_unresolved_bounded_by_next_entry():
    latch = {
        "errors": [
            {"captured_at": "2026-01-01T10:00:00Z"},             # no recovered_at
            {"captured_at": "2026-01-01T10:00:20Z", "recovered_at": "2026-01-01T10:00:40Z"},
        ]
    }
    # First entry ends at second entry's captured_at (T+20s), second entry is 20s
    result = _compute_total_error_seconds(latch, job_ended_at="2026-01-01T10:05:00Z")
    assert result == 40  # 20 + 20


def test_error_seconds_two_separate_intervals():
    latch = {
        "errors": [
            {"captured_at": "2026-01-01T10:00:00Z", "recovered_at": "2026-01-01T10:00:10Z"},
            {"captured_at": "2026-01-01T10:01:00Z", "recovered_at": "2026-01-01T10:01:20Z"},
        ]
    }
    result = _compute_total_error_seconds(latch, job_ended_at="2026-01-01T10:05:00Z")
    assert result == 30  # 10 + 20


def test_error_seconds_merges_overlapping_intervals():
    latch = {
        "errors": [
            {"captured_at": "2026-01-01T10:00:00Z", "recovered_at": "2026-01-01T10:00:30Z"},
            {"captured_at": "2026-01-01T10:00:20Z", "recovered_at": "2026-01-01T10:00:40Z"},
        ]
    }
    # Merged: 00:00 → 00:40 = 40s
    result = _compute_total_error_seconds(latch, job_ended_at="2026-01-01T10:05:00Z")
    assert result == 40


def test_error_seconds_zero_duration_interval_skipped():
    """end <= start intervals are dropped."""
    latch = {
        "errors": [
            {"captured_at": "2026-01-01T10:00:00Z", "recovered_at": "2026-01-01T10:00:00Z"},
        ]
    }
    assert _compute_total_error_seconds(latch, job_ended_at="2026-01-01T10:05:00Z") == 0


def test_error_seconds_non_dict_latch():
    assert _compute_total_error_seconds("not_a_dict", job_ended_at=None) == 0


def test_error_seconds_malformed_entry_skipped():
    latch = {
        "errors": [
            "not a dict",
            {"captured_at": "2026-01-01T10:00:00Z", "recovered_at": "2026-01-01T10:00:05Z"},
        ]
    }
    result = _compute_total_error_seconds(latch, job_ended_at="2026-01-01T10:05:00Z")
    assert result == 5


# ---------------------------------------------------------------------------
# _apply_water_actuals
# ---------------------------------------------------------------------------

def _job_with_water(**overrides) -> dict:
    water = {
        "station_clean_water_percent": 80.0,
        "actual_end_station_clean_water_percent": None,
        "dock_clean_tank_capacity_ml": 3000,
        "dock_wash_overhead_ml_per_cycle": 50.0,
        "wash_cycle_count": 2,
        "estimated_total_dock_clean_water_used_ml": 450.0,
    }
    water.update(overrides)
    return {"water": water}


def test_apply_water_actuals_computes_total():
    job = _job_with_water()
    # start=80%, end=65%, capacity=3000ml → used = (80-65)/100 * 3000 = 450ml
    _apply_water_actuals(completed_job=job, end_percent=65.0, observed_mop_wash_count=2)
    water = job["water"]
    assert water["actual_dock_water_used_ml"] == pytest.approx(450.0)
    assert water["actual_end_station_clean_water_percent"] == 65.0
    assert water["actual_mop_wash_count"] == 2


def test_apply_water_actuals_splits_wash_overhead():
    job = _job_with_water()
    # 2 washes * 50ml/wash = 100ml overhead → floor = 450 - 100 = 350ml
    _apply_water_actuals(completed_job=job, end_percent=65.0, observed_mop_wash_count=2)
    water = job["water"]
    assert water["actual_mop_wash_water_ml"] == pytest.approx(100.0)
    assert water["actual_floor_water_ml"] == pytest.approx(350.0)


def test_apply_water_actuals_none_end_percent_nulls_fields():
    job = _job_with_water()
    _apply_water_actuals(completed_job=job, end_percent=None, observed_mop_wash_count=0)
    water = job["water"]
    assert water["actual_dock_water_used_ml"] is None
    assert water["actual_floor_water_ml"] is None


def test_apply_water_actuals_unexpected_wash_cycles():
    job = _job_with_water()
    # wash_cycle_count=2 in water, but observed=3 → unexpected
    _apply_water_actuals(completed_job=job, end_percent=65.0, observed_mop_wash_count=3)
    assert job["water"]["unexpected_wash_cycles"] is True


def test_apply_water_actuals_expected_wash_cycles():
    job = _job_with_water()
    _apply_water_actuals(completed_job=job, end_percent=65.0, observed_mop_wash_count=2)
    assert job["water"]["unexpected_wash_cycles"] is False


def test_apply_water_actuals_no_water_section_noop():
    """No water key → function returns without error."""
    job = {"outcome": {"status": "completed"}}
    _apply_water_actuals(completed_job=job, end_percent=60.0, observed_mop_wash_count=0)
    # No water key added
    assert "water" not in job


def test_apply_water_actuals_delta_computed():
    """actual_vs_estimated_delta_ml = actual_total - estimated."""
    job = _job_with_water()  # estimated = 450ml
    _apply_water_actuals(completed_job=job, end_percent=65.0, observed_mop_wash_count=2)
    # actual=450ml, estimated=450ml → delta=0
    assert job["water"]["actual_vs_estimated_delta_ml"] == pytest.approx(0.0)


# ---------------------------------------------------------------------------
# _apply_snapshot_estimates_to_completed_job — start-of-run estimate enrichment
# ---------------------------------------------------------------------------

def test_apply_snapshot_estimates_matches_by_id_and_slug(finalizer):
    """[JF-1] resolved rooms gain estimate fields from the snapshot timeline,
    matched first by room_id then by slug; unmatched rooms pass through."""
    snapshot = {"planned_job_estimate": {"room_timeline": [
        {"room_id": 1, "minutes": 5.0, "battery": 8.0,
         "confidence_score": 0.9, "confidence_label": "high", "source": "learned"},
        {"slug": "bath", "minutes": 3.0, "battery": 4.0},
    ]}}
    completed_job = {"resolved_rooms": [
        {"room_id": 1, "name": "Kitchen"},          # matches by id
        {"room_id": 7, "slug": "bath"},             # id miss → slug match
        {"room_id": 9, "name": "Hall"},             # no match → passthrough
    ]}
    finalizer._apply_snapshot_estimates_to_completed_job(
        completed_job=completed_job, snapshot=snapshot)
    rooms = {r.get("room_id"): r for r in completed_job["resolved_rooms"]}
    assert rooms[1]["estimated_minutes"] == 5.0
    assert rooms[1]["estimate_confidence_label"] == "high"
    assert rooms[7]["estimated_minutes"] == 3.0
    assert "estimated_minutes" not in rooms[9]


def test_apply_snapshot_estimates_guards(finalizer):
    """[JF-2] missing/empty snapshot or timeline → completed_job untouched."""
    job = {"resolved_rooms": [{"room_id": 1}]}
    finalizer._apply_snapshot_estimates_to_completed_job(completed_job=job, snapshot=None)
    finalizer._apply_snapshot_estimates_to_completed_job(
        completed_job=job, snapshot={"planned_job_estimate": {"room_timeline": []}})
    assert "estimated_minutes" not in job["resolved_rooms"][0]


# ---------------------------------------------------------------------------
# _detect_cancel_likely_run — learning-estimate path (1195-1218)
# ---------------------------------------------------------------------------

_VAC = "vacuum.alfred"


def _cancel_state(returning_offset_min, paused_secs=0.0):
    start = datetime(2026, 1, 1, 10, 0, 0, tzinfo=timezone.utc)
    ret = start + timedelta(minutes=returning_offset_min)
    return {
        "resolved_rooms": [{"room_id": 1, "name": "Kitchen"}],
        "paused_duration_seconds": paused_secs,
        "state_transitions": [
            {"entity_id": "sensor.alfred_task_status",
             "from_state": "cleaning", "to_state": "returning",
             "changed_at": ret.isoformat()},
        ],
    }, start.isoformat(), ret.isoformat()


def test_detect_cancel_short_run_is_likely(finalizer):
    """[JF-3] past the floor (2 min cleaned), a run far under the learned estimate
    is flagged early_return_likely_cancelled."""
    register_adapter_config(_VAC, {
        "adapter_id": "t", "source": "t",
        "entities": {"task_status": "sensor.alfred_task_status"},
    })
    state, started, ended = _cancel_state(returning_offset_min=2)
    learning = MagicMock()
    learning.estimate_from_manager.return_value = {"room_timeline": [{"minutes": 10.0}]}
    manager = spec_manager()
    finalizer._estimate_fn = learning.estimate_from_manager

    out = finalizer._detect_cancel_likely_run(
        manager=manager, vacuum_entity_id=_VAC, map_id="6",
        battery_start=90, started_at=started, ended_at=ended,
        active_job_state=state)
    # 2 min actual >= 1.5 floor, but << 10 min estimate (short_threshold 4.0)
    assert out["cancel_likely"] is True
    assert out["reason"] == "early_return_likely_cancelled"


def _run_cancel(finalizer, vocab, from_state, to_state):
    """Run _detect_cancel_likely_run for one task_status transition under the
    given adapter vocabulary. Returns the verdict dict."""
    start = datetime(2026, 1, 1, 10, 0, 0, tzinfo=timezone.utc)
    ret = start + timedelta(minutes=2)
    register_adapter_config(_VAC, {
        "adapter_id": "t", "source": "t",
        "entities": {"task_status": "sensor.alfred_task_status"},
        "vocabulary": vocab,
    })
    state = {
        "resolved_rooms": [{"room_id": 1, "name": "Kitchen"}],
        "paused_duration_seconds": 0.0,
        "state_transitions": [
            {"entity_id": "sensor.alfred_task_status",
             "from_state": from_state, "to_state": to_state,
             "changed_at": ret.isoformat()},
        ],
    }
    learning = MagicMock()
    learning.estimate_from_manager.return_value = {"room_timeline": [{"minutes": 10.0}]}
    manager = spec_manager()
    finalizer._estimate_fn = learning.estimate_from_manager
    return finalizer._detect_cancel_likely_run(
        manager=manager, vacuum_entity_id=_VAC, map_id="6",
        battery_start=90, started_at=start.isoformat(), ended_at=ret.isoformat(),
        active_job_state=state)


def test_detect_cancel_active_list_and_returning_home(finalizer):
    """[JF-Roborock] `active` as a LIST + return state `returning_home`: a
    segment_cleaning -> returning_home short run is flagged (the per-room cancel
    case the single-string `active` would have missed)."""
    out = _run_cancel(
        finalizer,
        {"cancel_detection_states": {
            "active": ["cleaning", "segment_cleaning"],
            "returning": "returning_home", "paused": "paused"}},
        from_state="segment_cleaning", to_state="returning_home")
    assert out["cancel_likely"] is True
    assert out["reason"] == "early_return_likely_cancelled"


def test_detect_cancel_defaults_miss_returning_home(finalizer):
    """Regression guard: with the framework DEFAULTS (active='cleaning',
    returning='returning'), a Roborock-style segment_cleaning -> returning_home
    transition is NOT matched — which is exactly why the adapter must declare
    cancel_detection_states. Without it, a cancelled Roborock run silently
    pollutes learning estimates."""
    out = _run_cancel(
        finalizer, {},  # no cancel_detection_states -> framework defaults
        from_state="segment_cleaning", to_state="returning_home")
    assert out["cancel_likely"] is False
    assert out["reason"] == "no_cancel_like_transition"


def test_detect_cancel_estimate_error_then_long_enough(finalizer):
    """[JF-4] when the learning estimate raises, expected falls to 0 → a 1.0 min
    floor; a 2-min run clears it → duration_not_short (not a cancel)."""
    register_adapter_config(_VAC, {
        "adapter_id": "t", "source": "t",
        "entities": {"task_status": "sensor.alfred_task_status"},
    })
    state, started, ended = _cancel_state(returning_offset_min=2)
    learning = MagicMock()
    learning.estimate_from_manager.side_effect = RuntimeError("boom")
    manager = spec_manager()
    finalizer._estimate_fn = learning.estimate_from_manager

    out = finalizer._detect_cancel_likely_run(
        manager=manager, vacuum_entity_id=_VAC, map_id="6",
        battery_start=90, started_at=started, ended_at=ended,
        active_job_state=state)
    assert out["cancel_likely"] is False
    assert out["reason"] == "duration_not_short"


# ---------------------------------------------------------------------------
# _collect_finalization_inputs — outcome_status classification
# A mislabeled outcome silently poisons the learned ETA priors (a cancelled or
# interrupted run graduating into the baselines as a real, complete clean).
# ---------------------------------------------------------------------------

def _inputs_manager():
    """Minimal manager mock: the queue/payload/active-job reads return empty, so
    only the outcome classification path of _collect_finalization_inputs runs."""
    m = MagicMock()
    m.get_queue_state.return_value = {}
    m.get_payload_state.return_value = {}
    m.get_active_job.return_value = {}
    return m


def test_collect_inputs_interrupted_outcome(finalizer):
    """A forced 'interrupted' lifecycle classifies the run as outcome_status
    'interrupted' (the `elif was_interrupted` arm), not the default 'completed' —
    and skips the cancel-likely probe. Misclassifying it as completed would feed a
    truncated runtime into the timing learner."""
    inputs = finalizer._collect_finalization_inputs(
        manager=_inputs_manager(),
        vacuum_entity_id="vacuum.fin_test", map_id="1",
        battery_start=80,
        started_at="2026-01-01T00:00:00+00:00",
        ended_at="2026-01-01T00:20:00+00:00",
        forced_outcome_status=None,
        forced_lifecycle_state="interrupted",
        forced_lifecycle_message="stopped mid-run",
    )
    assert inputs["outcome_status"] == "interrupted"
    assert inputs["was_interrupted"] is True
    assert inputs["was_cancelled"] is False


def test_collect_inputs_job_id_falls_back_to_active_job_not_a_timestamp(finalizer):
    """[Wave 0] The record's job_id must come from the ACTIVE JOB when the live snapshot
    carries none — not from a synthesised timestamp.

    The fallback is f"job_{now():%Y-%m-%dT%H-%M-%S}", whose 1-second resolution can COLLIDE:
    two jobs finalized in the same second would share a record id. The record id is the only
    handle anything downstream has on a job, and exactly-once finalization will key on it,
    so a synthesised id must be a last resort rather than a second choice.
    """
    m = _inputs_manager()
    m.get_active_job.return_value = {"job_id": "job_from_active"}
    inputs = finalizer._collect_finalization_inputs(
        manager=m,
        vacuum_entity_id="vacuum.fin_test", map_id="1",
        battery_start=80,
        started_at="2026-01-01T00:00:00+00:00",
        ended_at="2026-01-01T00:20:00+00:00",
        forced_outcome_status=None,
        forced_lifecycle_state=None,
        forced_lifecycle_message=None,
    )
    assert inputs["job_id"] == "job_from_active"


def test_collect_inputs_job_id_synthesised_only_as_last_resort(finalizer):
    """[Wave 0] With neither a snapshot nor an active-job id, the timestamp fallback still
    applies (and logs a warning) — the behaviour is preserved, just demoted."""
    inputs = finalizer._collect_finalization_inputs(
        manager=_inputs_manager(),
        vacuum_entity_id="vacuum.fin_test", map_id="1",
        battery_start=80,
        started_at="2026-01-01T00:00:00+00:00",
        ended_at="2026-01-01T00:20:00+00:00",
        forced_outcome_status=None,
        forced_lifecycle_state=None,
        forced_lifecycle_message=None,
    )
    assert str(inputs["job_id"]).startswith("job_")


def test_collect_inputs_cancel_likely_marks_cancelled(finalizer, monkeypatch):
    """When the lifecycle says nothing special (would default to 'completed') but the
    cancel-likely detector fires, the run is reclassified 'cancelled' + lifecycle_name
    'cancel_likely' (the consumption arm). The detector itself is tested separately
    (the _detect_cancel_likely_run tests above); here it is stubbed so the test locks
    that its verdict actually FLIPS the outcome — otherwise a manually-cancelled early
    return would graduate into the learned baselines as a real, complete clean."""
    monkeypatch.setattr(
        finalizer, "_detect_cancel_likely_run",
        lambda **kw: {"cancel_likely": True, "message": "early return looks manual"},
    )
    inputs = finalizer._collect_finalization_inputs(
        manager=_inputs_manager(),
        vacuum_entity_id="vacuum.fin_test", map_id="1",
        battery_start=80,
        started_at="2026-01-01T00:00:00+00:00",
        ended_at="2026-01-01T00:02:00+00:00",
        forced_outcome_status=None,
        forced_lifecycle_state=None,
        forced_lifecycle_message=None,
    )
    assert inputs["outcome_status"] == "cancelled"
    assert inputs["was_cancelled"] is True
    assert inputs["lifecycle_name"] == "cancel_likely"
    assert inputs["cancel_detection"]["cancel_likely"] is True


# ---------------------------------------------------------------------------
# Commit-point ordering — cumulative side effects must not run before the
# durable record exists. Wave 2 of the exactly-once finalization work.
# ---------------------------------------------------------------------------

def _finalizer_with_sink(tmp_path, pushes, *, save_raises=False, calls=None, saved=None):
    """A finalizer wired to a recording battery sink, optionally with a failing store.

    ``calls`` (when given) collects the sink's full kwargs, and ``saved`` collects the
    kwargs handed to save_completed_job — both so a test can witness WHAT crossed the
    commit point, not merely that something did.
    """
    hass = MagicMock()
    hass.config.config_dir = str(tmp_path)

    def _sink(*, vacuum_entity_id, metrics, job_id):
        pushes.append(job_id)
        if calls is not None:
            calls.append(
                {"vacuum_entity_id": vacuum_entity_id, "metrics": metrics, "job_id": job_id}
            )

    fin = LearningJobFinalizer(hass, battery_sink=_sink)

    # The store is stubbed either way: this pair tests ORDERING around the commit point,
    # not serialization. (The hass MagicMock leaks into the payload, so a real save would
    # fail on JSON encoding for reasons unrelated to what is under test.)
    if save_raises:
        def _save(**kwargs):
            if saved is not None:
                saved.append(kwargs)
            raise OSError("disk full")
    else:
        def _save(**kwargs):
            if saved is not None:
                saved.append(kwargs)
            return "/tmp/job.json"
    fin.store.save_completed_job = _save
    return fin


def _battery_eligible_manager():
    """A manager whose active job actually EARNS a battery push.

    `_inputs_manager()` resolves to zero rooms, so build_completed_job_payload stamps
    learning_blockers ['invalid_room_count', 'missing_resolved_rooms'] and
    used_for_learning=False — which means `pending_battery_push` is never set and the
    push is skipped for a reason that has nothing to do with commit ordering. Under that
    manager a test asserting `pushes == []` measures nothing: it would stay green if the
    push were DELETED rather than deferred.

    Two rooms (not one) keeps the cancel-likely probe on its `not_single_room` early
    exit, so the outcome stays `completed` / used_for_learning=True.
    """
    m = _inputs_manager()
    m.get_active_job.return_value = {
        "job_id": "job_battery_push",
        "resolved_rooms": [
            {"room_id": 1, "name": "Kitchen", "slug": "kitchen",
             "clean_mode": "vacuum", "fan_speed": "max", "water_level": "medium"},
            {"room_id": 2, "name": "Hall", "slug": "hall",
             "clean_mode": "vacuum", "fan_speed": "max", "water_level": "medium"},
        ],
        "queue_room_ids": [1, 2],
        "last_cleaning_time_seconds": 1200,
    }
    return m


def _finalize(fin, manager):
    inputs = fin._collect_finalization_inputs(
        manager=manager,
        vacuum_entity_id="vacuum.fin_test", map_id="1",
        battery_start=90,
        started_at="2026-01-01T00:00:00+00:00",
        ended_at="2026-01-01T00:20:00+00:00",
        forced_outcome_status=None,
        forced_lifecycle_state=None,
        forced_lifecycle_message=None,
    )
    return fin.finalize_from_inputs(
        inputs=inputs,
        vacuum_entity_id="vacuum.fin_test", map_id="1",
        battery_start=90, battery_end=60,
        started_at="2026-01-01T00:00:00+00:00",
        ended_at="2026-01-01T00:20:00+00:00",
        rebuild_stats=False,
    )


def test_battery_push_happens_after_a_successful_save(tmp_path):
    """[JF-commit] The positive half of the ordering pair: on the happy path the push
    must actually FIRE, with the run's real metrics.

    Without this, "deferred past the commit point" is indistinguishable from "deleted" —
    the failed-save test below asserts an absence, and an absence is satisfied by a push
    that never happens at all.
    """
    pushes: list[str] = []
    calls: list[dict] = []
    saved: list[dict] = []
    fin = _finalizer_with_sink(tmp_path, pushes, calls=calls, saved=saved)

    out = _finalize(fin, _battery_eligible_manager())

    # Eligibility witness: the push is gated on a learning-eligible completed outcome.
    outcome = out["completed_job"]["outcome"]
    assert outcome["status"] == "completed"
    assert outcome["used_for_learning"] is True

    assert pushes == ["job_battery_push"], "the battery aggregate was never pushed"
    assert len(saved) == 1, "the push must follow exactly one durable save"
    pushed = calls[0]
    assert pushed["vacuum_entity_id"] == "vacuum.fin_test"
    # battery_start=90 → battery_end=60 across a 20-minute run.
    assert pushed["metrics"]["battery_used_pct"] == 30
    assert pushed["metrics"]["duration_min"] == pytest.approx(20.0)
    assert pushed["metrics"]["drain_per_min"] == pytest.approx(1.5)
    # The pushed block is the same one written onto the record — one computation,
    # two consumers; an aggregate disagreeing with its own record is unreconcilable.
    assert pushed["metrics"] is saved[0]["payload"]["job"]["battery_metrics"]


def test_battery_push_does_not_happen_when_the_record_fails_to_save(tmp_path):
    """[JF-commit] A failed save must leave NO cumulative side effect behind.

    Battery aggregates are an incremental store outside rebuild_all, so an aggregate
    counting a run whose record never landed is unrepairable — it cannot be reconciled
    against jobs/ because there is nothing there to reconcile against. The push therefore
    waits for save_completed_job to succeed.

    Runs on `_battery_eligible_manager()` deliberately: under the roomless manager the
    push is skipped for lack of eligibility, so `pushes == []` would hold even if the
    push had been DELETED rather than deferred. The eligibility witness below pins that
    open — if the fixture ever stops earning a push, this test fails loudly instead of
    quietly going vacuous again.
    """
    pushes: list[str] = []
    saved: list[dict] = []
    fin = _finalizer_with_sink(tmp_path, pushes, save_raises=True, saved=saved)

    with pytest.raises(OSError):
        _finalize(fin, _battery_eligible_manager())

    payload = saved[0]["payload"]
    assert payload["outcome"]["used_for_learning"] is True, (
        "fixture regression: this run no longer earns a battery push, so the "
        "assertion below would pass vacuously"
    )
    assert payload["job"]["battery_metrics"]["battery_used_pct"] == 30

    assert pushes == [], "a battery aggregate was recorded for a run with no record"


def test_error_latch_is_not_cleared_when_the_record_fails_to_save(tmp_path):
    """[JF-commit-2] Wave 2b. A failed save must leave the error latch INTACT.

    The old harvest read-and-cleared in one call, before the record was built. A save that
    raised afterwards destroyed the run's error history permanently — and the retry then
    recorded had_errors=False, because the latch was already gone. Peek/commit defers the
    clear past save_completed_job.
    """
    commits: list[str] = []
    peeked = {"first_seen_at": "t0", "error_count": 1, "errors": [{"captured_at": "t0"}]}

    hass = MagicMock()
    hass.config.config_dir = str(tmp_path)
    fin = LearningJobFinalizer(
        hass,
        error_source=lambda vac, jid: dict(peeked),
        error_commit=lambda vac, p: commits.append(vac) or True,
    )

    def _boom(**kwargs):
        raise OSError("disk full")
    fin.store.save_completed_job = _boom

    with pytest.raises(OSError):
        _finalize(fin, _inputs_manager())

    assert commits == [], "the error latch was cleared for a run with no record"


def test_error_latch_is_cleared_after_a_successful_save(tmp_path):
    """[JF-commit-2] The inverse: the commit must still happen on the happy path, or the
    latch would leak into the next run. Without this the test above would pass on a change
    that simply never committed."""
    commits: list[str] = []
    peeked = {"first_seen_at": "t0", "error_count": 1, "errors": [{"captured_at": "t0"}]}

    hass = MagicMock()
    hass.config.config_dir = str(tmp_path)
    fin = LearningJobFinalizer(
        hass,
        error_source=lambda vac, jid: dict(peeked),
        error_commit=lambda vac, p: commits.append(vac) or True,
    )
    fin.store.save_completed_job = lambda **kwargs: "/tmp/job.json"

    _finalize(fin, _inputs_manager())

    assert commits == ["vacuum.fin_test"], "the latch was never cleared after a good save"


# ---------------------------------------------------------------------------
# RP-013f — a stepped run's cleaning_time_seconds is the WHOLE run, not just
# its last dispatched phase (REC-A), and the wall-clock fallback subtracts
# commanded break-phase durations the same way it already subtracts paused
# and mid-job recharge seconds (REC-B).
# ---------------------------------------------------------------------------

def _room_timing(room_id: int, seconds: int) -> dict:
    return {"room_id": room_id, "cleaning_seconds": seconds, "area_m2": 1.0}


def test_commanded_break_phase_seconds_sums_only_break_phases():
    """_commanded_break_phase_seconds: a room phase contributes nothing even
    though it also carries _timing_end_t; only charge_wait/wait phases count,
    each phase's span bounded by the PREVIOUS phase's own end."""
    phases = [
        {"phase_type": "room_group", "_timing_end_t": "2026-01-01T00:05:00+00:00"},
        {"phase_type": "charge_wait", "_timing_end_t": "2026-01-01T00:15:00+00:00"},
        {"phase_type": "room_group", "_timing_end_t": "2026-01-01T00:20:00+00:00"},
    ]
    # break phase spans 00:05:00 -> 00:15:00 = 600s; the room phases contribute 0.
    assert _commanded_break_phase_seconds(phases, "2026-01-01T00:00:00+00:00") == 600


def test_commanded_break_phase_seconds_leading_break_uses_run_start():
    """A break phase with nothing before it spans from the run's own started_at,
    not from an absent previous phase."""
    phases = [{"phase_type": "wait", "_timing_end_t": "2026-01-01T00:10:00+00:00"}]
    assert _commanded_break_phase_seconds(phases, "2026-01-01T00:00:00+00:00") == 600


def test_commanded_break_phase_seconds_no_phases_is_zero():
    assert _commanded_break_phase_seconds(None, "2026-01-01T00:00:00+00:00") == 0
    assert _commanded_break_phase_seconds([], "2026-01-01T00:00:00+00:00") == 0


def test_collect_inputs_stepped_job_sums_room_and_zone_phases_not_break(finalizer):
    """REC-A: a stepped run's cleaning_time_seconds is the SUM of its phases'
    own captured contributions (room_timing cleaning_seconds + zone_timing
    wall_seconds) — never the device's last-seen counter, which only ever
    reflects the FINAL dispatched phase. Break phases contribute zero."""
    m = _inputs_manager()
    m.get_active_job.return_value = {
        "last_cleaning_time_seconds": 302,  # the clobbered device counter — must be ignored
        "phases": [
            {"phase_type": "room_group", "room_timing": [_room_timing(4, 255)]},
            {"phase_type": "charge_wait", "room_timing": []},
            {"phase_type": "room_group", "room_timing": [_room_timing(5, 302)]},
            {"phase_type": "zone", "room_timing": [], "zone_timing": {"wall_seconds": 90}},
        ],
    }
    inputs = finalizer._collect_finalization_inputs(
        manager=m,
        vacuum_entity_id="vacuum.fin_test", map_id="1",
        battery_start=90,
        started_at="2026-01-01T00:00:00+00:00",
        ended_at="2026-01-01T00:20:00+00:00",
        forced_outcome_status=None,
        forced_lifecycle_state=None,
        forced_lifecycle_message=None,
    )
    assert inputs["cleaning_time_seconds"] == 255 + 302 + 90


def test_collect_inputs_stepped_job_sums_room_areas_not_device_counter(finalizer):
    """REC-A companion for AREA: a stepped run's cleaning_area_m2 is the SUM of its
    phases' captured areas, never the device's last-seen cleaning_area counter — which,
    on a brand that RESETS the area counter per phase (Dreame, VERIFIED live 2026-08-30:
    entryway 0->1, reset, kitchen 0->5), only reflects the FINAL phase. The clobbered
    counter here is 5; the run cleaned 1 + 5 = 6, and that total is also the sanity bound
    (cleaning_area_sensor_m2), so a short read makes the per-room sum look over-attributed.
    BITE: read last_cleaning_area_m2 instead of summing and this returns 5.0 — the live
    card defect where 'Area Cleaned: 5 m²' disagreed with its own '1.0 + 5.0' breakdown."""
    m = _inputs_manager()
    m.get_active_job.return_value = {
        "last_cleaning_time_seconds": 240,
        "last_cleaning_area_m2": 5.0,  # the clobbered per-phase-reset counter — must be ignored
        "phases": [
            {"phase_type": "room_group", "room_timing": [
                {"room_id": 1, "cleaning_seconds": 120, "area_m2": 1.0}]},
            {"phase_type": "room_group", "room_timing": [
                {"room_id": 3, "cleaning_seconds": 240, "area_m2": 5.0}]},
        ],
    }
    inputs = finalizer._collect_finalization_inputs(
        manager=m,
        vacuum_entity_id="vacuum.fin_test", map_id="1",
        battery_start=90,
        started_at="2026-01-01T00:00:00+00:00",
        ended_at="2026-01-01T00:20:00+00:00",
        forced_outcome_status=None,
        forced_lifecycle_state=None,
        forced_lifecycle_message=None,
    )
    assert inputs["cleaning_area_m2"] == 6.0
    assert inputs["cleaning_time_seconds"] == 360


def test_collect_inputs_stepped_captured_time_but_no_area_falls_back_to_counter(finalizer):
    """The truthy guard: a stepped run that captured timing but ZERO area (a flat area
    sensor, no learned fallback) must NOT report 0 m² — it falls through to the device
    counter, the same 'use the best signal we have' stance the time path takes when a
    phase captured nothing. BITE: change the guard back to `is not None` and this run
    reports 0.0 instead of the counter's 7.0."""
    m = _inputs_manager()
    m.get_active_job.return_value = {
        "last_cleaning_area_m2": 7.0,  # the only area signal — must survive
        "phases": [
            {"phase_type": "room_group", "room_timing": [
                {"room_id": 1, "cleaning_seconds": 120, "area_m2": 0.0}]},
        ],
    }
    inputs = finalizer._collect_finalization_inputs(
        manager=m,
        vacuum_entity_id="vacuum.fin_test", map_id="1",
        battery_start=90,
        started_at="2026-01-01T00:00:00+00:00",
        ended_at="2026-01-01T00:20:00+00:00",
        forced_outcome_status=None,
        forced_lifecycle_state=None,
        forced_lifecycle_message=None,
    )
    assert inputs["cleaning_area_m2"] == 7.0


def test_collect_inputs_stepped_group_phase_multi_room_sums_all_entries(finalizer):
    """Compose-safe with RP-013b: a group phase's room_timing can carry more
    than one entry (one per member, after RP-013b's allocated split) — all of
    them must be summed, not just the first."""
    m = _inputs_manager()
    m.get_active_job.return_value = {
        "phases": [
            {"phase_type": "room_group", "room_timing": [
                _room_timing(4, 100), _room_timing(5, 100), _room_timing(6, 100),
            ]},
        ],
    }
    inputs = finalizer._collect_finalization_inputs(
        manager=m,
        vacuum_entity_id="vacuum.fin_test", map_id="1",
        battery_start=90,
        started_at="2026-01-01T00:00:00+00:00",
        ended_at="2026-01-01T00:20:00+00:00",
        forced_outcome_status=None,
        forced_lifecycle_state=None,
        forced_lifecycle_message=None,
    )
    assert inputs["cleaning_time_seconds"] == 300


def test_collect_inputs_atomic_job_keeps_device_counter_unchanged(finalizer):
    """An atomic job (no 'phases' key at all) is untouched by RP-013f — one
    phase, one counter read, nothing to sum."""
    m = _inputs_manager()
    m.get_active_job.return_value = {"last_cleaning_time_seconds": 480}
    inputs = finalizer._collect_finalization_inputs(
        manager=m,
        vacuum_entity_id="vacuum.fin_test", map_id="1",
        battery_start=90,
        started_at="2026-01-01T00:00:00+00:00",
        ended_at="2026-01-01T00:20:00+00:00",
        forced_outcome_status=None,
        forced_lifecycle_state=None,
        forced_lifecycle_message=None,
    )
    assert inputs["cleaning_time_seconds"] == 480


def test_wall_clock_fallback_subtracts_commanded_break_phases(finalizer):
    """REC-B: with the device sensor unavailable AND the phases carrying no
    captured room_timing/zone_timing at all (a stepped run that captured
    NOTHING — REC-A's phase-sum correctly declines to trust a fabricated 0
    here and falls through), the wall-clock fallback must exclude the
    commanded break phase's span the same way it already excludes
    paused_duration_seconds and recharge_seconds_accumulated — otherwise the
    hold counts as cleaning time and inflates the derived total."""
    finalizer.hass.states.get.return_value = None  # sensor unavailable -> forces the fallback
    m = _inputs_manager()
    m.get_active_job.return_value = {
        # no last_cleaning_time_seconds -> None -> sensor path -> still None
        # (mocked unavailable) -> wall-clock fallback.
        "started_at": "2026-01-01T00:00:00+00:00",
        "paused_duration_seconds": 0,
        "recharge_seconds_accumulated": 0,
        # phases present but none captured anything -> REC-A's phase-sum
        # yields None (not a fabricated 0), so this correctly falls through
        # to the cascade below rather than short-circuiting it.
        "phases": [
            {"phase_type": "room_group", "_timing_end_t": "2026-01-01T00:05:00+00:00"},
            {"phase_type": "charge_wait", "_timing_end_t": "2026-01-01T00:15:00+00:00"},
            {"phase_type": "room_group", "_timing_end_t": "2026-01-01T00:20:00+00:00"},
        ],
    }
    inputs = finalizer._collect_finalization_inputs(
        manager=m,
        vacuum_entity_id="vacuum.fin_test", map_id="1",
        battery_start=90,
        started_at="2026-01-01T00:00:00+00:00",
        ended_at="2026-01-01T00:20:00+00:00",
        forced_outcome_status=None,
        forced_lifecycle_state=None,
        forced_lifecycle_message=None,
    )
    # wall = 1200s (20 min); commanded break = 600s (00:05 -> 00:15) subtracted
    # the same way paused/recharge already are -> 600s left, not 1200.
    assert inputs["cleaning_time_seconds"] == 600


def test_wall_clock_fallback_atomic_job_subtracts_commanded_breaks(finalizer):
    """REC-B's real reachable case: an ATOMIC job (no phases) whose sensor is
    unavailable still falls back to wall-clock, and the fallback itself must
    never fabricate a break-phase subtraction it has no phases to compute —
    confirms the zero-phases path is a true no-op, matching the paused/
    recharge-only arithmetic it always had."""
    finalizer.hass.states.get.return_value = None
    m = _inputs_manager()
    m.get_active_job.return_value = {
        "started_at": "2026-01-01T00:00:00+00:00",
        "paused_duration_seconds": 60,
        "recharge_seconds_accumulated": 30,
        # no "phases" key -> atomic job
    }
    inputs = finalizer._collect_finalization_inputs(
        manager=m,
        vacuum_entity_id="vacuum.fin_test", map_id="1",
        battery_start=90,
        started_at="2026-01-01T00:00:00+00:00",
        ended_at="2026-01-01T00:20:00+00:00",
        forced_outcome_status=None,
        forced_lifecycle_state=None,
        forced_lifecycle_message=None,
    )
    # wall = 1200s; paused 60 + recharge 30 = 90; no phases -> no break subtraction.
    assert inputs["cleaning_time_seconds"] == 1200 - 90


# ---------------------------------------------------------------------------
# RP-013c — missed rooms, completed evidence, and the overlap-only clear
# ---------------------------------------------------------------------------

_VAC_13C = "vacuum.alfred"
_MAP_13C = "12"


def _cancelled(queued, timings=None):
    return {
        "job_id": "job_13c",
        "outcome": {"status": "cancelled"},
        "queue": {"queue_room_ids": list(queued)},
        "resolved_rooms": [{"room_id": r, "name": f"Room {r}"} for r in queued],
        "job": {"room_timings": list(timings or [])},
    }


def _write(fin, completed_job, active_job_state):
    return fin._write_incomplete_run_log(
        vacuum_entity_id=_VAC_13C, map_id=_MAP_13C,
        completed_job=completed_job, active_job_state=active_job_state,
        ended_at="2026-08-02T00:30:00Z",
    )


def test_missed_consumes_earlier_phase_evidence(finalizer):
    """[JF-13c] phase 1's rooms are not missed just because the advance reset the list.
    Derived from the phase index now, not from a stored accumulator."""
    written = _write(finalizer, _cancelled([1, 2, 3]),
                     {"phases": [{"resolved_rooms": [{"room_id": 1}]},
                                 {"resolved_rooms": [{"room_id": 2}]}],
                      "current_phase_index": 1, "completed_room_ids": []})
    assert sorted(written["missed_room_ids"]) == [2, 3]
    assert sorted(written["completed_room_ids"]) == [1]


def test_missed_unions_earlier_phases_and_current_phase(finalizer):
    """[JF-13c] the current phase's own progress still counts."""
    written = _write(finalizer, _cancelled([1, 2, 3]),
                     {"phases": [{"resolved_rooms": [{"room_id": 1}]},
                                 {"resolved_rooms": [{"room_id": 2}]}],
                      "current_phase_index": 1, "completed_room_ids": [2]})
    assert sorted(written["missed_room_ids"]) == [3]


def test_timing_evidence_counts_a_room_as_completed(finalizer):
    """[JF-13c] clause 3 — a finished phase's timing is completion evidence."""
    written = _write(
        finalizer,
        _cancelled([1, 2], timings=[{"room_id": 1, "cleaning_seconds": 120}]),
        {"completed_room_ids": []},
    )
    assert sorted(written["missed_room_ids"]) == [2]


def test_zero_second_timing_is_not_completion_evidence(finalizer):
    """[JF-13c] clause 3, the other direction — NO synthesis of completion."""
    written = _write(
        finalizer,
        _cancelled([1, 2], timings=[{"room_id": 1, "cleaning_seconds": 0}]),
        {"completed_room_ids": []},
    )
    assert sorted(written["missed_room_ids"]) == [1, 2]


def test_normal_completion_does_not_clear_a_nonoverlapping_log(finalizer):
    """[JF-13c] STATE-2 — a Kitchen run must not erase a Bedroom+Den strand."""
    _write(finalizer, _cancelled([5, 6]), {"completed_room_ids": []})
    _write(finalizer,
           {"job_id": "j2", "outcome": {"status": "completed"},
            "queue": {"queue_room_ids": [1]},
            "resolved_rooms": [{"room_id": 1, "name": "Kitchen"}]},
           {"completed_room_ids": [1]})
    log = finalizer.store.load_incomplete_run(vacuum_entity_id=_VAC_13C)
    assert sorted(log["missed_room_ids"]) == [5, 6]


def test_normal_completion_clears_an_overlapping_log(finalizer):
    """[JF-13c] STATE-2 — a run covering a logged room DOES clear it."""
    _write(finalizer, _cancelled([5, 6]), {"completed_room_ids": []})
    _write(finalizer,
           {"job_id": "j2", "outcome": {"status": "completed"},
            "queue": {"queue_room_ids": [5, 6]},
            "resolved_rooms": [{"room_id": 5}, {"room_id": 6}]},
           {"completed_room_ids": [5, 6]})
    assert finalizer.store.load_incomplete_run(vacuum_entity_id=_VAC_13C) is None


def test_overlapping_rooms_on_a_different_map_do_not_clear(finalizer):
    """[JF-13c] STATE-2 — same room id on another floor is a different room."""
    _write(finalizer, _cancelled([5, 6]), {"completed_room_ids": []})
    finalizer._write_incomplete_run_log(
        vacuum_entity_id=_VAC_13C, map_id="99",
        completed_job={"job_id": "j2", "outcome": {"status": "completed"},
                       "queue": {"queue_room_ids": [5]},
                       "resolved_rooms": [{"room_id": 5}]},
        active_job_state={"completed_room_ids": [5]},
        ended_at="2026-08-02T01:00:00Z",
    )
    log = finalizer.store.load_incomplete_run(vacuum_entity_id=_VAC_13C)
    assert sorted(log["missed_room_ids"]) == [5, 6]


def test_log_and_archive_agree_on_completed_rooms(finalizer):
    """[JF-13c] the incomplete-run log and the archived record must not disagree about
    the same job. They computed completed evidence separately once, and alfred
    job_2026-08-02T01-31-46 shipped with log=[5] and queue.completed_room_ids=[]."""
    from custom_components.eufy_vacuum.learning.utils import known_completed_room_ids

    timings = [{"room_id": 5, "cleaning_seconds": 60}]
    state = {"completed_room_ids": []}
    written = _write(finalizer, _cancelled([5, 8], timings=timings), state)

    assert sorted(written["completed_room_ids"]) == [5]
    assert known_completed_room_ids(state, timings) == [5]


# ---------------------------------------------------------------------------
# Trouble rooms — a day of cancel-testing flagged two healthy rooms as chronic
# (Entryway 5/9, Home Office 3/4, observed live 2026-08-02).
# ---------------------------------------------------------------------------


def _trouble(fin, completed_job, active_job_state):
    fin._update_trouble_rooms_log(
        vacuum_entity_id=_VAC_13C, completed_job=completed_job,
        active_job_state=active_job_state, ended_at="2026-08-02T00:30:00Z",
    )
    return fin.store.load_trouble_rooms(vacuum_entity_id=_VAC_13C) or {}


def test_a_user_cancel_does_not_mark_rooms_as_missed(finalizer):
    """The badge exists to surface a room the robot keeps failing to REACH. A run the
    user stopped says nothing about the rooms it had not got to — counting it inverted
    the badge's meaning and flagged healthy rooms as chronic trouble."""
    log = _trouble(finalizer, _cancelled([1, 2, 3]), {"completed_room_ids": [1]})
    assert log.get("rooms", {}) == {}, "a cancel moved the trouble counter"


def test_a_cancel_does_not_count_as_a_success_either(finalizer):
    """Not evidence in EITHER direction — it must not improve the ratio to hide a real
    problem, so the run is skipped rather than recorded as clean."""
    log = _trouble(finalizer, _cancelled([1, 2, 3]), {"completed_room_ids": [1, 2, 3]})
    assert log.get("rooms", {}) == {}


def test_trouble_uses_the_shared_completed_rooms_helper(finalizer):
    """This read active_job_state["completed_room_ids"] directly — the CURRENT phase's
    list, emptied by the advance — so on a phased run every room cleaned in an earlier
    phase counted as missed. The exact defect RP-013c fixed one consumer over; this
    sibling was never switched."""
    job = dict(_cancelled([1, 2, 3]), outcome={"status": "interrupted"})
    log = _trouble(finalizer, job, {
        "phases": [{"resolved_rooms": [{"room_id": 1}]},
                   {"resolved_rooms": [{"room_id": 2}]}],
        "current_phase_index": 1,
        "completed_room_ids": [2],
    })
    rooms = log.get("rooms", {})
    assert rooms.get("1", {}).get("miss_count") == 0, "an earlier phase's room read as missed"
    assert rooms.get("2", {}).get("miss_count") == 0
    assert rooms.get("3", {}).get("miss_count") == 1, "the genuinely unreached room"


# ---------------------------------------------------------------------------
# known_completed_room_ids' shape guards (learning/utils.py). These are NOT
# synthetic: history_store passes `c.get("queue")` taken from load_completed_job --
# persisted storage read back -- and job_finalizer passes active_job_state out of
# manager.data. A corrupt or older-schema row on disk reaches every guard below.
# ---------------------------------------------------------------------------

def test_jf14_a_junk_phase_or_room_is_skipped_without_abandoning_the_rest():
    """[JF-14] The per-phase and per-room shape guards SKIP a bad row and keep going.

    Three claims in one input, each needing the junk row to come FIRST:
      * a non-dict PHASE is skipped (`continue`, not `break`);
      * a non-dict ROOM inside a phase is skipped;
      * the id ladder reads `room_id`, falls back to `id`, rejects non-positive ids and
        refuses duplicates.

    POSITION IS LOAD-BEARING. `continue` and `break` are indistinguishable when the bad
    row is last, so the junk phase is element 0 and the junk room is element 0: a
    `break` in either place yields `[]` and the expected value is `[7, 9]`.

    THE EXPECTED VALUE IS NOT THE FALLBACK. An empty list is what this function returns
    for every malformed input, so `[7, 8, 9]` is the only kind of assertion that can
    tell "the guards skipped the junk and collected the rest" from "the guards
    swallowed everything". Each element earns its place: `{"room_id": 0}` proves
    `rid > 0` rejects non-positive ids, `{"id": 7}` proves the `id` FALLBACK key is
    read, the repeated `{"room_id": 8}` proves the duplicate check, and
    `{"room_id": 9}` proves collection continued past all of them.

    THE FALLBACK ROW CARRIES AN ID NO OTHER ROW SUPPLIES, which a first draft got wrong
    -- found by an adversarial audit and confirmed by ablation. It used `{"id": 7}`
    followed by `{"room_id": 7}`, so removing the fallback dropped the first row and the
    second supplied 7 anyway: the expected list was unchanged and the test stayed GREEN
    against the very behaviour it named. Each claim now needs its own id.

    `current_phase_index` is 2 so `phases[:2]` admits the junk phase and the real one
    and excludes the trailing `{}` -- with index 1 the real phase would fall outside
    the slice and the test would pass for the wrong reason.
    """
    state = {
        "phases": [
            "junk",
            {"resolved_rooms": [
                "junk",
                {"room_id": 0},
                {"id": 7},            # only this row can supply 7
                {"room_id": 8},
                {"room_id": 8},       # only a dedupe failure can repeat 8
                {"room_id": 9},
            ]},
            {},
        ],
        "current_phase_index": 2,
    }
    assert known_completed_room_ids(state, None) == [7, 8, 9]


def test_jf15_room_timings_still_contribute_when_the_job_state_is_not_a_dict():
    """[JF-15] The timings source is independent of the phase source.

    `known_completed_room_ids` reads two places: the active-job phases (only when the
    state is a dict) and `room_timings`. A non-dict state must not cost the caller the
    timings, because the two arrive from different stores -- the state from
    `manager.data["active_jobs"]`, the timings from a completed job's `job` block -- and
    either can be absent or malformed on its own.

    Two inputs, because `None` and a non-dict that is still truthy take different
    paths through `isinstance(active_job_state, dict)`, and a guard written as a
    truthiness test rather than an isinstance test would pass the first and raise on
    the second.

    The junk timing row is FIRST again, so a `break` would return `[]` rather than
    `[5]`. `cleaning_seconds` is 30.0 and not 0, because a zero-second row is dropped
    by the acceptance rule further down and the test would then pass whether the shape
    guard worked or not.
    """
    timings = ["junk", {"room_id": 5, "cleaning_seconds": 30.0}]
    assert known_completed_room_ids(None, timings) == [5]
    assert known_completed_room_ids(["not a dict"], timings) == [5]


# ---------------------------------------------------------------------------
# [JF-16] / [JF-17] the estimate-vs-actual join.
#
# `_apply_snapshot_estimates_to_completed_job` writes the dispatch-time estimate onto
# each finalized room, which is what lets `record_estimate_accuracy` compare prediction
# against outcome later (doc 29 §4). Every row it loses is a room whose estimate can
# never be scored.
# ---------------------------------------------------------------------------

def _snapshot(timeline):
    return {"planned_job_estimate": {"room_timeline": timeline}}


def test_jf16_the_estimate_join_matches_by_id_then_slug_and_loses_nothing(finalizer):
    """[JF-16] Four rooms, four different fates, one call.

    THE ROW COUNT IS ASSERTED FIRST and it is the claim the others hang off: this
    method REPLACES `resolved_rooms` wholesale with a list it rebuilds, so any row it
    fails to append is a room that silently stops existing in the archive -- and with
    it, the estimate that room was given at dispatch. A join that enriched two rooms
    correctly and dropped the other two would satisfy every per-room assertion below.

    THE FOUR FATES ARE DISTINGUISHABLE BY VALUE, not by presence:

      - matched by room_id      -> 5.0, the id-keyed entry's minutes
      - matched by SLUG         -> 9.0, and its room_id is absent from the timeline, so
                                  9.0 can only have come through the slug fallback
      - matched by neither      -> no estimate keys at all, preserved as-is
      - not a dict              -> preserved unchanged, at its position

    The slug-matched room is the one that proves the fallback runs rather than merely
    exists: give it an id the timeline also carries and the id lookup would answer
    first, and the assertion would pass with the fallback deleted.

    BOTH COPIES OF THE LIST ARE ASSERTED. The method writes the enriched list to
    `resolved_rooms` AND to `job_profile["rooms"]`; the archive readers use different
    ones, so enriching only one leaves half the consumers reading pre-estimate rows.
    """
    completed_job = {
        "resolved_rooms": [
            {"room_id": 1, "slug": "kitchen", "name": "Kitchen"},
            {"room_id": 7, "slug": "hallway", "name": "Hallway"},
            {"room_id": 3, "slug": "study", "name": "Study"},
            "torn-row",
        ],
        "job_profile": {"rooms": []},
    }
    snapshot = _snapshot([
        None,                                             # a torn timeline entry
        {"room_id": 1, "slug": "kitchen", "minutes": 5.0, "battery": 11.0,
         "confidence_score": 0.9125, "confidence_label": "high", "source": "learned"},
        {"slug": "hallway", "minutes": 9.0, "battery": 22.0,
         "confidence_score": 0.5, "confidence_label": "medium", "source": "default"},
    ])

    finalizer._apply_snapshot_estimates_to_completed_job(
        completed_job=completed_job, snapshot=snapshot
    )

    rooms = completed_job["resolved_rooms"]
    assert len(rooms) == 4, (
        "the join rebuilt the room list and lost rows: %r" % (rooms,)
    )
    assert rooms[3] == "torn-row", "a row it could not enrich was dropped or rewritten"

    by_id = rooms[0]
    assert by_id["estimated_minutes"] == 5.0
    assert by_id["estimated_battery"] == 11.0
    assert by_id["estimate_confidence_score"] == 0.9125
    assert by_id["estimate_confidence_label"] == "high"
    assert by_id["estimate_source"] == "learned"

    by_slug = rooms[1]
    assert by_slug["estimated_minutes"] == 9.0, (
        "the slug fallback did not run -- this room's id is not in the timeline"
    )
    assert by_slug["estimate_source"] == "default"

    unmatched = rooms[2]
    assert "estimated_minutes" not in unmatched and unmatched["name"] == "Study"

    assert completed_job["job_profile"]["rooms"] is rooms, (
        "job_profile kept a pre-estimate copy of the room list"
    )


def test_jf17_the_estimate_join_declines_on_a_shape_it_cannot_read(finalizer):
    """[JF-17] Two refusals, each asserted as "nothing changed" against a control.

    `resolved_rooms` IS THE OBSERVABLE AND IT IS COMPARED BY IDENTITY. This method's
    only effect is replacing that list, so the test of a refusal is that the ORIGINAL
    object is still in place -- not that it is equal to something, which a rebuilt copy
    of the same content would also satisfy.

    The two shapes fail at different doors: a `planned_job_estimate` that is not a dict
    returns before the timeline is read at all, and a `resolved_rooms` that is not a
    list returns after the timeline has been indexed but before anything is written.
    Reaching the second requires a VALID timeline, which is why it is supplied.
    """
    original = [{"room_id": 1, "slug": "kitchen"}]
    valid_timeline = [{"room_id": 1, "slug": "kitchen", "minutes": 5.0}]

    job = {"resolved_rooms": original, "job_profile": {"rooms": []}}
    finalizer._apply_snapshot_estimates_to_completed_job(
        completed_job=job, snapshot={"planned_job_estimate": "not-a-dict"}
    )
    assert job["resolved_rooms"] is original, "a torn estimate block was acted on"

    job2 = {"resolved_rooms": "not-a-list", "job_profile": {"rooms": []}}
    finalizer._apply_snapshot_estimates_to_completed_job(
        completed_job=job2, snapshot=_snapshot(valid_timeline)
    )
    assert job2["resolved_rooms"] == "not-a-list", (
        "a torn resolved_rooms was replaced with an enriched list"
    )

    # the control: the same valid timeline over a valid list DOES enrich
    job3 = {"resolved_rooms": [dict(original[0])], "job_profile": {"rooms": []}}
    finalizer._apply_snapshot_estimates_to_completed_job(
        completed_job=job3, snapshot=_snapshot(valid_timeline)
    )
    assert job3["resolved_rooms"][0]["estimated_minutes"] == 5.0


# ---------------------------------------------------------------------------
# [JF-18] the replica pair.
#
# `_write_incomplete_run_log` (:1824-1833) and `_update_trouble_rooms_log` (:1903-1912)
# each build `name_by_id` from `resolved_rooms` with a byte-identical loop. One corrupt
# row driven through BOTH is what bites the pair rather than one copy of it.
# ---------------------------------------------------------------------------

def test_jf18_both_name_lookups_step_over_a_torn_room_row(finalizer):
    """[JF-18] Two logs, one corrupt archive row, and a third guard beneath.

    `resolved_rooms` comes off a completed-job record, so a torn row is a real shape --
    and the statement after each guard reads `room.get(...)`, so losing the guard is an
    AttributeError inside a `try` that logs and swallows. The log would simply not be
    written, with no failure anywhere a user could see: a missed room would stop being
    reported as missed.

    THE TORN ROW COMES FIRST so a `break` in place of either `continue` would lose the
    real room behind it, and the expectations NAME the surviving room rather than
    counting: an empty log and a log naming the wrong room are both "one entry".

    THE THIRD GUARD IS THE STORED LOG'S OWN SHAPE. `_update_trouble_rooms_log` reads
    `existing["rooms"]` and indexes it; seeded as a list, the guard rebuilds it as a
    dict rather than raising. That is a different producer from the archive row -- the
    trouble-rooms log is a file this method itself wrote on a previous run -- so it is
    asserted in the same test but from its own seed.
    """
    vac = "vacuum.jf18"
    completed_job = {
        "outcome": {"status": "interrupted"},
        "resolved_rooms": [
            "torn-row",
            {"room_id": 4, "name": "Conservatory"},
        ],
        "queue": {"queue_room_ids": [4]},
        "job_profile": {"room_slugs": ["conservatory"]},
        "job": {"started_at": "2026-01-01T09:00:00+00:00"},
    }
    active = {"job_id": "jf18", "queue_room_ids": [4], "completed_room_ids": []}

    written = finalizer._write_incomplete_run_log(
        vacuum_entity_id=vac, map_id="6", completed_job=completed_job,
        active_job_state=active, ended_at="2026-01-01T09:30:00+00:00",
    )
    assert isinstance(written, dict), (
        "the incomplete-run log was not written at all -- the torn row raised into the "
        "swallowing try"
    )
    assert "Conservatory" in str(written), (
        "the log was written but the real room's name was lost: %r" % (written,)
    )

    # the trouble-rooms log, with its own stored shape corrupted as well. This is a
    # DIFFERENT producer from the archive row above: the file this method wrote on a
    # previous run, which it reads back and indexes.
    finalizer.store.save_trouble_rooms(
        vacuum_entity_id=vac, payload={"rooms": ["not-a-dict"]}
    )

    finalizer._update_trouble_rooms_log(
        vacuum_entity_id=vac, completed_job=completed_job,
        active_job_state=active, ended_at="2026-01-01T09:30:00+00:00",
    )

    log = finalizer.store.load_trouble_rooms(vacuum_entity_id=vac) or {}
    rooms = log.get("rooms")
    assert isinstance(rooms, dict), (
        "a stored log whose `rooms` was a list was indexed instead of rebuilt: %r"
        % (log,)
    )
    assert "4" in rooms and rooms["4"].get("name") == "Conservatory", (
        "the torn archive row cost the real room its trouble entry: %r" % (rooms,)
    )
