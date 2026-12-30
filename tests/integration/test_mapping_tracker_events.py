"""Integration tests for mapping/tracker.py — the job-lifecycle + position
event pipeline. Uses a real hass; the raw-position read
(which needs the full capability stack) is patched so the confidence and
room logic can be driven deterministically.

Coverage targets
----------------
[MTE-1]  register_vacuum populates listeners + confidence; idempotent; unregister clears.
[MTE-2]  unregister_all clears every vacuum.
[MTE-3]  start_job seeds active-job state and resets confidence.
[MTE-4]  pause_sampling / resume_sampling toggle the paused set.
[MTE-8]  a native-target room change past the confidence threshold fires eufy_vacuum_room_completed.
[MTE-9]  _get_raw_position reads capability/state; all None branches + numeric success.
[MTE-11] dock-drift log: docked+no-job readings logged with deltas; dup/non-docked skipped.
[MTE-12] TRK-6: a failed dock-drift write does not commit the new last-position, so
         the SAME position is retried as drift on the next call instead of being lost.
[MTE-13] TRK-4: end_job flushes the CURRENTLY-HELD room as room_completed if its
         confidence cleared the fire threshold -- _update_confidence only fires
         room_completed on a room SWITCH, so the room a job finishes IN would otherwise
         never get one.
[MTE-14] control: end_job does NOT fabricate a room_completed for a room whose
         confidence never cleared the fire threshold.
[MTE-15] THE SEAM: `_handle_position_update` with an ACTIVE JOB. Both sides were
         already tested and the join was not -- MTE-11 drives this function but never
         calls start_job, so only the dock-drift arm ran. One physical move must count
         ONCE however many of the x/y sensors fire for it.
[MTE-16] a paused tick (mid-job recharge) is dropped AND leaves no baseline behind.
[MTE-17] an unreadable position advances neither confidence nor the dock-drift log.
[MTE-18] _read_active_cleaning_target: the device's native current-room read -- all
         three arms (undeclared entity / declared-but-missing / present).
"""

from __future__ import annotations

from datetime import timedelta
from unittest.mock import MagicMock

import pytest

from custom_components.eufy_vacuum.mapping.tracker import (
    EVENT_ROOM_COMPLETED,
    MappingTracker,
)
from custom_components.eufy_vacuum.timestamp_utils import utc_now


_VAC = "vacuum.alfred"
_MAP = "6"
_ROOMS = {"3": {"is_transition": False, "slug": "kitchen", "name": "Kitchen"}}


@pytest.fixture
def tracker(hass) -> MappingTracker:
    return MappingTracker(hass)


def _register(tracker) -> None:
    tracker.register_vacuum(
        vacuum_entity_id=_VAC,
        position_x_entity_id="sensor.alfred_x",
        position_y_entity_id="sensor.alfred_y",
    )


# ---------------------------------------------------------------------------
# Registration
# ---------------------------------------------------------------------------

def test_register_unregister(tracker):
    """[MTE-1]"""
    _register(tracker)
    _register(tracker)  # idempotent
    assert _VAC in tracker._unsubs
    assert _VAC in tracker._confidence
    tracker.unregister_vacuum(_VAC)
    assert _VAC not in tracker._unsubs
    assert _VAC not in tracker._confidence


def test_unregister_all(tracker):
    """[MTE-2]"""
    _register(tracker)
    tracker.unregister_all()
    assert tracker._unsubs == {}


# ---------------------------------------------------------------------------
# Job lifecycle
# ---------------------------------------------------------------------------

def test_start_job(tracker):
    """[MTE-3]"""
    _register(tracker)
    tracker._confidence[_VAC].current_room_id = "9"  # stale state
    tracker.start_job(vacuum_entity_id=_VAC, map_id=_MAP, rooms=_ROOMS)
    assert tracker._active_job[_VAC]["map_id"] == _MAP
    assert tracker._confidence[_VAC].current_room_id is None


def test_pause_resume_sampling(tracker):
    """[MTE-4]"""
    tracker.pause_sampling(_VAC)
    assert _VAC in tracker._sampling_paused
    tracker.resume_sampling(_VAC)
    assert _VAC not in tracker._sampling_paused


async def test_dock_drift_log(tracker, hass):
    """[MTE-11] With NO active job and the vacuum docked, each distinct position
    reading is logged to the dock-drift JSONL (with a delta); an unchanged reading
    and a non-docked state are both skipped."""
    import asyncio
    import json

    _register(tracker)
    hass.states.async_set(_VAC, "docked")  # docked, and start_job NOT called -> no job

    # The HA test config_dir is shared/persistent across runs, so start from a clean
    # slate — otherwise a leftover drift log makes the count assertion non-deterministic.
    # Drain first: a dock-drift append still in flight from a PRIOR test runs on the
    # executor, and if it lands AFTER our unlink it inflates the count (this test
    # passes in isolation but flaked in-suite without this barrier).
    await hass.async_block_till_done()
    drift_path = tracker._dock_drift_path(_VAC)
    if drift_path.exists():
        drift_path.unlink()

    tracker._get_raw_position = lambda vacuum_entity_id: (15000.0, 4000.0)
    tracker._handle_position_update(_VAC)            # first reading -> logged
    await hass.async_block_till_done()               # finish this append before the next
    tracker._handle_position_update(_VAC)            # unchanged -> skipped
    tracker._get_raw_position = lambda vacuum_entity_id: (15000.0, 4237.0)
    tracker._handle_position_update(_VAC)            # drift -> logged with dy=+237
    await hass.async_block_till_done()               # ordered after the first append

    # not docked: a change here must NOT be logged
    hass.states.async_set(_VAC, "cleaning")
    tracker._get_raw_position = lambda vacuum_entity_id: (15010.0, 4250.0)
    tracker._handle_position_update(_VAC)

    # The dock-drift appends run FIRE-AND-FORGET on the executor
    # (async_add_executor_job, deliberately not awaited — file I/O must not block
    # position updates), so async_block_till_done() does not reliably drain them.
    # Reading the file once was the historical flake (the 2nd append sometimes
    # hadn't flushed -> len 1). Poll until both expected records land, then settle.
    path = tracker._dock_drift_path(_VAC)

    def _drift_recs():
        if not path.exists():
            return []
        return [
            json.loads(ln) for ln in path.read_text(encoding="utf-8").splitlines()
            if ln.strip() and '"_meta"' not in ln
        ]

    recs = _drift_recs()
    for _ in range(50):  # up to ~5s
        await hass.async_block_till_done()
        recs = _drift_recs()
        if len(recs) >= 2:
            break
        await asyncio.sleep(0.1)
    # Settle: give any (incorrectly logged) non-docked append a chance to surface,
    # so the len==2 "skipped" assertion below keeps its teeth.
    await asyncio.sleep(0.1)
    await hass.async_block_till_done()
    recs = _drift_recs()

    assert len(recs) == 2  # first + the drift; dup and the cleaning-state read skipped
    assert (recs[0]["vx"], recs[0]["vy"]) == (15000.0, 4000.0)
    assert "dx" not in recs[0]                 # no delta on the first reading
    assert recs[1]["dy"] == 237.0              # drift delta captured


async def test_dock_drift_failed_write_does_not_commit_position(tracker, hass):
    """[MTE-12] TRK-6: a FAILED append must not advance _last_dock_pos -- a commit on
    failure would silently lose the drift event (the next real position change would
    compute its delta from the wrong baseline). Not committing means the SAME new
    position is naturally re-detected as drift on the next call, instead of being
    skipped as "unchanged"."""
    _register(tracker)
    hass.states.async_set(_VAC, "docked")

    tracker._get_raw_position = lambda vacuum_entity_id: (15000.0, 4000.0)
    tracker._handle_position_update(_VAC)              # first reading -> baseline commits
    await hass.async_block_till_done()
    assert tracker._last_dock_pos[_VAC] == (15000.0, 4000.0)

    # Force the next append to fail (simulates a write error inside _append_dock_drift).
    tracker._append_dock_drift = lambda *a, **kw: False
    tracker._get_raw_position = lambda vacuum_entity_id: (15000.0, 4500.0)
    tracker._handle_position_update(_VAC)               # drift, but the write fails
    await hass.async_block_till_done()
    # NOT committed -- baseline stays at the OLD position.
    assert tracker._last_dock_pos[_VAC] == (15000.0, 4000.0)

    # A later call with the SAME new position is retried as drift again (re-detected
    # against the un-advanced baseline), instead of silently vanishing.
    calls = []

    def _ok(vacuum_entity_id, vx, vy, state, dx, dy):
        calls.append((vx, vy, dx, dy))
        return True
    tracker._append_dock_drift = _ok
    tracker._handle_position_update(_VAC)
    await hass.async_block_till_done()
    assert tracker._last_dock_pos[_VAC] == (15000.0, 4500.0)
    assert calls == [(15000.0, 4500.0, 0.0, 500.0)]


# ---------------------------------------------------------------------------
# Confidence + room_completed event
# ---------------------------------------------------------------------------

async def test_room_completed_event(hass, tracker, monkeypatch):
    """[MTE-8] room_completed fires when the device's native current-room target
    moves from one job room to another (bounds-free — driven by the target signal
    + the confidence/dwell debounce)."""
    _register(tracker)

    events: list = []
    hass.bus.async_listen(EVENT_ROOM_COMPLETED, lambda e: events.append(e.data))

    # The device's native current-room signal, controllable per tick.
    target = {"name": "Kitchen"}
    monkeypatch.setattr(tracker, "_read_active_cleaning_target", lambda vac: target["name"])

    rooms = {
        "3": {"is_transition": False, "slug": "kitchen", "name": "Kitchen"},
        "4": {"is_transition": False, "slug": "hallway", "name": "Hallway"},
    }
    job = {"map_id": _MAP, "rooms": rooms}
    # Enter room 3 (Kitchen).
    tracker._update_confidence(_VAC, 10.0, 10.0, job)
    # Force high confidence + a real entry time so the room change fires the event.
    conf = tracker._confidence[_VAC]
    conf.confidence = 0.95
    conf.entered_at = utc_now() - timedelta(seconds=45)
    # Target moves to room 4 (Hallway) → fires room_completed for room 3.
    target["name"] = "Hallway"
    tracker._update_confidence(_VAC, 12.0, 12.0, job)
    await hass.async_block_till_done()

    assert any(d["room_id"] == "3" and d["room_name"] == "Kitchen" for d in events)


# ---------------------------------------------------------------------------
# RP-012/RF-31: TRK-3 (hold freezes accrual) + TRK-4 (end_job flushes the
# currently-held room) + TRK-1 (mark_active_job_finalized releases the hold)
# ---------------------------------------------------------------------------

async def test_hold_freezes_confidence_accrual(hass, tracker, monkeypatch):
    """[MTE-12] TRK-3: a HOLD (blank/unmatched signal) must not accrue dwell
    time or confidence -- the robot's actual location during the hold is
    unknown, so crediting wall-clock time there would let a long hold alone
    push confidence to the fire threshold without any observed presence. The
    room id itself stays held (display continuity)."""
    _register(tracker)
    target = {"name": "Kitchen"}
    monkeypatch.setattr(tracker, "_read_active_cleaning_target", lambda vac: target["name"])
    job = {"map_id": _MAP, "rooms": _ROOMS}

    tracker._update_confidence(_VAC, 0.0, 0.0, job)  # enters room 3
    conf = tracker._confidence[_VAC]
    before_time = conf.time_in_room_seconds
    before_confidence = conf.confidence
    before_movement = conf.movement_count

    target["name"] = ""  # blank signal this tick -> HOLD
    tracker._update_confidence(_VAC, 500.0, 500.0, job)  # a large "move" during the hold

    assert conf.current_room_id == "3"  # room id held, not cleared
    assert conf.time_in_room_seconds == before_time
    assert conf.confidence == before_confidence
    assert conf.movement_count == before_movement


async def test_end_job_flushes_held_room_past_threshold(hass, tracker):
    """[MTE-13] TRK-4: end_job flushes the CURRENTLY-HELD room as room_completed
    if its confidence cleared the fire threshold -- _update_confidence only
    fires room_completed on a room SWITCH, so the room a job finishes IN would
    otherwise never get one."""
    _register(tracker)
    events: list = []
    hass.bus.async_listen(EVENT_ROOM_COMPLETED, lambda e: events.append(e.data))

    tracker.start_job(vacuum_entity_id=_VAC, map_id=_MAP, rooms={
        "3": {"is_transition": False, "slug": "kitchen", "name": "Kitchen"},
    })
    conf = tracker._confidence[_VAC]
    conf.current_room_id = "3"
    conf.confidence = 0.95
    conf.entered_at = utc_now() - timedelta(seconds=45)
    conf.time_in_room_seconds = 45.0

    tracker.end_job(vacuum_entity_id=_VAC)
    await hass.async_block_till_done()

    assert any(d["room_id"] == "3" and d["room_name"] == "Kitchen" for d in events)
    assert _VAC not in tracker._active_job  # job state still cleared as before


async def test_end_job_does_not_flush_below_threshold(hass, tracker):
    """[MTE-14] control: end_job does NOT fabricate a room_completed for a room
    whose confidence never cleared the fire threshold."""
    _register(tracker)
    events: list = []
    hass.bus.async_listen(EVENT_ROOM_COMPLETED, lambda e: events.append(e.data))

    tracker.start_job(vacuum_entity_id=_VAC, map_id=_MAP, rooms={
        "3": {"is_transition": False, "slug": "kitchen", "name": "Kitchen"},
    })
    conf = tracker._confidence[_VAC]
    conf.current_room_id = "3"
    conf.confidence = 0.10  # well below CONFIDENCE_THRESHOLD

    tracker.end_job(vacuum_entity_id=_VAC)
    await hass.async_block_till_done()

    assert events == []


def test_detect_current_room_resolution(tracker, monkeypatch):
    """[MTE-8b] _detect_current_room resolves the native target NAME to a
    non-transition job room by slug/name, and HOLDS (None) on blank / sentinel /
    unmatched / transition-only."""
    rooms = {
        "3": {"is_transition": False, "slug": "kitchen", "name": "Kitchen"},
        "4": {"is_transition": False, "slug": "living_room", "name": "Living Room"},
        "9": {"is_transition": True, "slug": "hall", "name": "Hall"},
    }

    def _detect(name):
        monkeypatch.setattr(tracker, "_read_active_cleaning_target", lambda vac: name)
        return tracker._detect_current_room(_VAC, rooms)

    assert _detect("Kitchen") == "3"           # name match
    assert _detect("living_room") == "4"       # slug match
    assert _detect("Living Room") == "4"       # name match, case/space-insensitive
    assert _detect("Hall") is None             # transition-only room -> HOLD
    assert _detect("Garage") is None           # unmatched -> HOLD
    for blank in ("", "unknown", "unavailable", None):
        assert _detect(blank) is None          # blank / sentinel -> HOLD


def test_detect_current_room_uses_slugify_not_coarser_fold(tracker, monkeypatch):
    """[MTE-8c] RP-015/A6-TRK-5: comparison uses slugify_room_name, which only
    maps space -> underscore — NOT the old _norm_room_name fold that also
    collapsed '-' to a space and merged two rooms admission keeps distinct
    (slugs 'foo-bar' and 'foo_bar') into the same comparison key."""
    rooms = {
        "22": {"is_transition": False, "slug": "foo-bar", "name": "Foo-Bar"},
        "11": {"is_transition": False, "slug": "foo_bar", "name": "Foo Bar"},
    }
    monkeypatch.setattr(tracker, "_read_active_cleaning_target", lambda vac: "Foo Bar")
    assert tracker._detect_current_room(_VAC, rooms) == "11"


# ---------------------------------------------------------------------------
# [MTE-9] _get_raw_position — capability/state read with all None branches
# ---------------------------------------------------------------------------

def _set_runtime(hass, caps, *, raises=False):
    rt = MagicMock()
    if raises:
        rt.get_vacuum_capabilities.side_effect = RuntimeError("boom")
    else:
        rt.get_vacuum_capabilities.return_value = caps
    hass.data.setdefault("eufy_vacuum", {})["runtime"] = rt
    return rt


_POS_CAPS = {"entities": {"robot_position_x": "sensor.alfred_x",
                          "robot_position_y": "sensor.alfred_y"}}


def test_get_raw_position_success(tracker, hass):
    """[MTE-9] numeric x/y states → (vx, vy)."""
    _set_runtime(hass, _POS_CAPS)
    hass.states.async_set("sensor.alfred_x", "1.5")
    hass.states.async_set("sensor.alfred_y", "2.5")
    assert tracker._get_raw_position(_VAC) == (1.5, 2.5)


def test_get_raw_position_no_runtime(tracker, hass):
    """[MTE-9] no runtime manager → None."""
    hass.data.setdefault("eufy_vacuum", {}).pop("runtime", None)
    assert tracker._get_raw_position(_VAC) is None


def test_get_raw_position_caps_raise(tracker, hass):
    """[MTE-9] get_vacuum_capabilities raising → None."""
    _set_runtime(hass, None, raises=True)
    assert tracker._get_raw_position(_VAC) is None


def test_get_raw_position_missing_entities(tracker, hass):
    """[MTE-9] caps without position entities → None."""
    _set_runtime(hass, {"entities": {}})
    assert tracker._get_raw_position(_VAC) is None


def test_get_raw_position_no_state(tracker, hass):
    """[MTE-9] declared entities but no states yet → None."""
    _set_runtime(hass, _POS_CAPS)
    assert tracker._get_raw_position(_VAC) is None


def test_get_raw_position_non_numeric(tracker, hass):
    """[MTE-9] non-numeric state → None."""
    _set_runtime(hass, _POS_CAPS)
    hass.states.async_set("sensor.alfred_x", "unknown")
    hass.states.async_set("sensor.alfred_y", "2.5")
    assert tracker._get_raw_position(_VAC) is None


# ---------------------------------------------------------------------------
# [MTE-15]..[MTE-17] -- `_handle_position_update` WITH AN ACTIVE JOB.
#
# THE SEAM, not the pieces. Both sides of this function were already tested and
# the join was not: [MTE-9] drives `_get_raw_position` directly, [MTE-8] drives
# `_update_confidence` directly, and [MTE-11] drives `_handle_position_update`
# itself -- but never calls `start_job`, so `job` is always falsy there and only
# the dock-drift `else` arm ran. The in-job branch, which is what executes on
# every position tick of every clean, had no test at all.
#
# WHAT IT GUARDS IS NOT COSMETIC. The X and Y position sensors fire as SEPARATE
# state-change events for one physical movement, so without the duplicate check
# the confidence movement count advances twice per move. MOVEMENT_THRESHOLD_COUNT
# is 10, so a 2x over-count fires `eufy_vacuum_room_completed` at roughly half the
# real movement -- the room is marked done while the robot is still in it, which
# ends per-room timing early and mis-attributes the remainder to the next room.
# ---------------------------------------------------------------------------


def test_in_job_duplicate_position_does_not_double_advance_movement(tracker):
    """[MTE-15] One physical move = ONE confidence tick, however many sensors fire.

    The duplicate reading models the Y sensor arriving after the X sensor for the
    same movement. SPIED ON `_update_confidence` RATHER THAN ON movement_count, and
    the first draft got that wrong: the counter only advances once a room is
    CURRENT, because `_update_confidence` returns early on a HOLD when
    `_detect_current_room` has no usable signal (TRK-3 -- a long hold must not push
    confidence to the fire threshold without observed presence). With no
    `active_cleaning_target` entity in this fixture that is every tick, so asserting
    on movement_count measured 0 == 0 and would have passed for nothing. The control
    assertion is what caught it.

    The call count is the honest instrument: the dedupe's whole job is to not call
    the confidence machine twice for one move, whatever that machine then decides.
    """
    _register(tracker)
    tracker.start_job(vacuum_entity_id=_VAC, map_id=_MAP, rooms=_ROOMS)

    ticks: list[tuple[float, float]] = []
    tracker._update_confidence = (
        lambda vacuum_entity_id, vx, vy, job: ticks.append((vx, vy))
    )

    tracker._get_raw_position = lambda vacuum_entity_id: (1000.0, 1000.0)
    tracker._handle_position_update(_VAC)                 # first reading
    assert ticks == [(1000.0, 1000.0)], "the first reading ticks once"
    assert tracker._last_recorded_pos[_VAC] == (1000.0, 1000.0)

    tracker._handle_position_update(_VAC)                 # SAME position, 2nd sensor
    assert ticks == [(1000.0, 1000.0)], (
        "a duplicate reading must not tick again -- at 2x, a room fires complete at "
        "half its real movement, ending its timing early"
    )

    tracker._get_raw_position = lambda vacuum_entity_id: (1100.0, 1000.0)
    tracker._handle_position_update(_VAC)                 # a genuine move
    assert ticks == [(1000.0, 1000.0), (1100.0, 1000.0)], "control: a real move ticks"

    tracker._handle_position_update(_VAC)                 # duplicate of the new spot
    assert len(ticks) == 2
    assert tracker._last_recorded_pos[_VAC] == (1100.0, 1000.0)


def test_in_job_sampling_paused_skips_the_tick_entirely(tracker):
    """[MTE-16] While sampling is paused the tick is dropped, not merely ignored.

    Pausing happens on a mid-job recharge: the robot is parked on the dock, so its
    reported position is dock noise, not cleaning movement. Counting it would
    advance confidence for a room the robot is not in.

    `_last_recorded_pos` is asserted too, and that is the sharper half: if the
    paused tick still recorded its position, the FIRST tick after resuming would be
    compared against a dock reading and could be swallowed as a duplicate, or
    produce a spurious large delta.
    """
    _register(tracker)
    tracker.start_job(vacuum_entity_id=_VAC, map_id=_MAP, rooms=_ROOMS)
    tracker.pause_sampling(_VAC)

    ticks: list = []
    tracker._update_confidence = (
        lambda vacuum_entity_id, vx, vy, job: ticks.append((vx, vy))
    )
    tracker._get_raw_position = lambda vacuum_entity_id: (1000.0, 1000.0)
    tracker._handle_position_update(_VAC)

    assert ticks == [], "a paused tick must not reach the confidence machine"
    assert _VAC not in tracker._last_recorded_pos, (
        "a paused tick must leave no baseline behind for the resumed one to "
        "compare against"
    )


def test_position_update_with_an_unreadable_position_does_nothing(tracker):
    """[MTE-17] An unreadable position returns before touching any state.

    `_get_raw_position` answers None on four distinct real conditions -- no runtime,
    no declared x/y entities, a missing state, a non-numeric state ([MTE-9] covers
    those). This is the join: whichever one it was, the tick is dropped, and neither
    the confidence machine nor the dock-drift log is advanced. Asserted on both so a
    future early-return that forgot one of them is visible.
    """
    _register(tracker)
    tracker.start_job(vacuum_entity_id=_VAC, map_id=_MAP, rooms=_ROOMS)

    ticks: list = []
    tracker._update_confidence = (
        lambda vacuum_entity_id, vx, vy, job: ticks.append((vx, vy))
    )
    tracker._get_raw_position = lambda vacuum_entity_id: None
    tracker._handle_position_update(_VAC)

    assert ticks == []
    assert _VAC not in tracker._last_recorded_pos
    assert _VAC not in tracker._last_dock_pos


@pytest.mark.covers("custom_components/eufy_vacuum/mapping/tracker.py::MappingTracker._read_active_cleaning_target")
def test_mte18_reading_the_native_current_room_target(tracker, hass):
    """[MTE-18] The device's own current-room signal, and its two None arms.

    This four-line read is what `_detect_current_room` is built on, so every
    confidence decision downstream rests on it -- and it had no test. The two None
    arms are not cosmetic: either one means a HOLD, and a HOLD deliberately accrues
    NO confidence (TRK-3). A read that wrongly returned a stale name instead of None
    would let a long hold push a room to the fire threshold with no observed
    presence; one that wrongly returned None would freeze confidence forever.
    """
    from custom_components.eufy_vacuum.adapters.registry import register_adapter_config

    # 1. the adapter declares no active_cleaning_target entity at all
    register_adapter_config(_VAC, {"adapter_id": "t", "source": "code", "entities": {}})
    assert tracker._read_active_cleaning_target(_VAC) is None

    # 2. declared, but the entity is not in the state machine
    register_adapter_config(_VAC, {
        "adapter_id": "t", "source": "code",
        "entities": {"active_cleaning_target": "sensor.alfred_target"},
    })
    assert tracker._read_active_cleaning_target(_VAC) is None, (
        "a declared-but-absent entity must read as no signal, not raise"
    )

    # 3. present -- the raw state string, handed back verbatim for the resolver
    hass.states.async_set("sensor.alfred_target", "Kitchen")
    assert tracker._read_active_cleaning_target(_VAC) == "Kitchen"
