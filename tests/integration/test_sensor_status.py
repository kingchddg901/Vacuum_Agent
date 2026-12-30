"""Tests for sensor/error.py, sensor/lifecycle.py, sensor/maintenance.py —
entity property getters over mock tracker/manager sources.

Coverage targets
----------------
[ER-1]  ActiveRunError native: none / active / recovered enum.
[ER-2]  ActiveRunError attributes surface the error message.
[ER-3]  LastDeviceError native + attributes.
[ER-4]  error sensor add/remove listener + vacuum-filtered update callback.
[LC-1]  ActiveJob native: started / paused / finalized / cancelled / none / external.
[LC-2]  ActiveJob attributes carry the job snapshot.
[LC-3]  ActiveJob update callbacks write on a matching vacuum/map, skip otherwise.
[LC-3c] the other three filter arms: _on_room_started's MAP check and both of
        _on_job_finished's. [LC-3] only ever reaches the vacuum check of the first.
[MN-1]  MaintenanceRemaining native: remaining hours, None when unavailable.
[MN-2]  MaintenanceRemaining interval from storage, else default.
[MN-3]  MaintenanceRemaining attributes from the cached result.
[MN-4]  _refresh_cache flips availability from source_available.
[MN-5]  `async_update` is how Home Assistant drives this sensor, and it had no test.
[MN-6]  The interval is persisted, so its shape is whatever any past version wrote.
"""

from __future__ import annotations

from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest

from custom_components.eufy_vacuum.sensor.error import (
    EufyVacuumActiveRunErrorSensor,
    EufyVacuumLastDeviceErrorSensor,
)
from custom_components.eufy_vacuum.sensor.lifecycle import EufyVacuumActiveJobSensor
from custom_components.eufy_vacuum.sensor.maintenance import (
    EufyVacuumMaintenanceRemainingSensor,
)


_VAC = "vacuum.alfred"
_MAP = "6"


# ---------------------------------------------------------------------------
# error sensors
# ---------------------------------------------------------------------------

def _active_err(latch):
    # W2: SANCTIONED. Drives the error SENSOR entity against a partial tracker
    # stub (04-patterns: buttons/switches/numbers/sensors). The entity is the
    # subject; the stub is scenery.
    t = MagicMock()
    t.get_active_run_latch.return_value = latch
    t.add_update_listener.return_value = lambda: None
    return EufyVacuumActiveRunErrorSensor(tracker=t, vacuum_entity_id=_VAC)


@pytest.mark.parametrize("latch,expected", [
    (None, "none"),
    ({}, "none"),
    ({"current_message": "Stuck"}, "active"),
    ({"errors": [{"message": "Cliff"}]}, "recovered"),
    ({"errors": []}, "none"),
])
def test_active_run_error_native(latch, expected):
    """[ER-1]"""
    assert _active_err(latch).native_value == expected


def test_active_run_error_attrs():
    """[ER-2]"""
    s = _active_err({"current_message": "Stuck", "code": 5})
    assert s.extra_state_attributes["message"] == "Stuck"
    # recovered: message pulled from the last error entry
    s2 = _active_err({"errors": [{"message": "A"}, {"message": "B"}]})
    assert s2.extra_state_attributes["message"] == "B"
    assert _active_err(None).extra_state_attributes == {}


def test_last_device_error():
    """[ER-3]"""
    t = MagicMock()
    t.get_last_device_latch.return_value = {"message": "E70", "code": 70}
    t.add_update_listener.return_value = lambda: None
    s = EufyVacuumLastDeviceErrorSensor(tracker=t, vacuum_entity_id=_VAC)
    assert s.native_value == "E70"
    assert s.extra_state_attributes["code"] == 70
    t.get_last_device_latch.return_value = None
    assert s.native_value == "none"
    assert s.extra_state_attributes == {}


async def test_error_sensor_listener_and_callback():
    """[ER-4] add/remove listener + the vacuum-filtered threadsafe write."""
    unsub = MagicMock()
    t = MagicMock()
    t.get_active_run_latch.return_value = {}
    t.add_update_listener.return_value = unsub
    s = EufyVacuumActiveRunErrorSensor(tracker=t, vacuum_entity_id=_VAC)

    await s.async_added_to_hass()
    t.add_update_listener.assert_called_once()

    s.hass = MagicMock()
    s._on_tracker_update(_VAC)                 # matching vacuum → schedules write
    assert s.hass.loop.call_soon_threadsafe.called
    s.hass.loop.call_soon_threadsafe.reset_mock()
    s._on_tracker_update("vacuum.other")        # wrong vacuum → skipped
    assert not s.hass.loop.call_soon_threadsafe.called

    await s.async_will_remove_from_hass()
    unsub.assert_called_once()


# ---------------------------------------------------------------------------
# lifecycle sensor
# ---------------------------------------------------------------------------

def _job_sensor(job):
    # W2: SANCTIONED, same reason as _active_err above.
    m = MagicMock()
    m.get_active_job.return_value = job
    return EufyVacuumActiveJobSensor(manager=m, vacuum_entity_id=_VAC, map_id=_MAP)


@pytest.mark.parametrize("job,expected", [
    ({"status": "started"}, "started"),
    ({"status": "paused"}, "paused"),
    ({"status": "completed"}, "finalized"),
    ({"status": "completed", "finalize_summary": {"status": "cancelled"}}, "cancelled"),
    ({"status": "idle"}, "none"),
    # RP-014 / #12:DR-SENS-1 — an app-started run the integration IS tracking.
    # The enum had no arm for it, so the recorder, history and any automation
    # saw "none" (idle) while a tracked run was in flight.
    ({"status": "external"}, "external"),
])
def test_active_job_native(job, expected):
    """[LC-1]"""
    assert _job_sensor(job).native_value == expected


def test_active_job_attrs():
    """[LC-2]"""
    s = _job_sensor({
        "status": "started", "job_id": "j1", "map_id": _MAP, "room_count": 3,
        "finalize_summary": {"status": "completed", "used_for_learning": True},
    })
    attrs = s.extra_state_attributes
    assert attrs["job_id"] == "j1"
    assert attrs["room_count"] == 3
    assert attrs["finalize_status"] == "completed"
    assert attrs["used_for_learning"] is True


def test_active_job_callbacks():
    """[LC-3]"""
    s = _job_sensor({"status": "started"})
    s.async_write_ha_state = MagicMock()
    s.hass = MagicMock()

    ev_match = MagicMock(data={"vacuum_entity_id": _VAC, "map_id": _MAP})
    ev_other = MagicMock(data={"vacuum_entity_id": "vacuum.other", "map_id": _MAP})

    s._on_room_started(ev_match)
    s._on_job_finished(ev_match)
    s._on_safety_net_tick(None)
    assert s.async_write_ha_state.call_count == 3

    s.async_write_ha_state.reset_mock()
    s._on_room_started(ev_other)      # wrong vacuum → skipped
    assert s.async_write_ha_state.call_count == 0

    # the threadsafe update routes through hass.loop.call_soon_threadsafe
    s._on_active_job_update(_VAC, _MAP)
    assert s.hass.loop.call_soon_threadsafe.called
    s.hass.loop.call_soon_threadsafe.reset_mock()
    s._on_active_job_update("vacuum.other", _MAP)  # wrong vacuum → skipped
    assert not s.hass.loop.call_soon_threadsafe.called


async def test_active_job_update_real_dispatch(hass):
    """[LC-3b] with a real hass, _on_active_job_update actually schedules and runs
    the _write closure (the threadsafe state-write body).

    [LC-3] pins the SCHEDULING against a MagicMock hass. This one is here for the
    other half — that what gets scheduled actually writes state. A `_write` body
    that did nothing (it swallows every exception, so nothing else would notice)
    passes a did-not-raise test identically.
    """
    s = _job_sensor({"status": "idle"})
    # A counter, not a MagicMock. Only call_count is needed here, and the file is
    # on the shrink-only mock allowlist at 11 — a twelfth bare mock for something a
    # two-line closure does exactly as well is debt bought for nothing.
    writes: list[int] = []
    s.async_write_ha_state = lambda: writes.append(1)
    s.hass = hass
    s._on_active_job_update(_VAC, _MAP)  # matching → schedules real _write
    # Not yet: call_soon_threadsafe only queues it on the loop.
    assert writes == []
    await hass.async_block_till_done()
    assert writes == [1]

    # ...and the vacuum/map filter still holds on the real loop, not just the stub.
    writes.clear()
    s._on_active_job_update("vacuum.other", _MAP)
    s._on_active_job_update(_VAC, "999")
    await hass.async_block_till_done()
    assert writes == []


# ---------------------------------------------------------------------------
# maintenance sensor
# ---------------------------------------------------------------------------

def _maint(*, remaining=42.0, source_available=True, interval=None):
    m = MagicMock()
    if interval is not None:
        m.data = {"maintenance": {_VAC: {"main_brush": {"interval_hours": interval}}}}
    else:
        m.data = {"maintenance": {}}
    m.get_maintenance_remaining.return_value = {
        "remaining_hours": remaining, "source_available": source_available,
        "used_since_reset_hours": 10, "interval_hours": interval or 150,
        "current_usage_hours": 110, "reset_at_usage_hours": 100,
        "reset_at": "2026-01-01", "source_entity": "sensor.x",
    }
    return EufyVacuumMaintenanceRemainingSensor(
        manager=m, vacuum_entity_id=_VAC, component="main_brush",
        label="Main Brush", icon="mdi:brush", default_interval=150.0)


def test_maintenance_native():
    """[MN-1]"""
    s = _maint(remaining=42.0, source_available=True)
    s._refresh_cache()
    assert s.native_value == pytest.approx(42.0)
    s2 = _maint(source_available=False)
    s2._refresh_cache()
    assert s2.native_value is None


def test_maintenance_interval():
    """[MN-2]"""
    assert _maint(interval=300)._get_interval() == pytest.approx(300.0)
    assert _maint()._get_interval() == pytest.approx(150.0)  # default


def test_maintenance_attrs():
    """[MN-3]"""
    s = _maint()
    s._refresh_cache()
    attrs = s.extra_state_attributes
    assert attrs["component"] == "main_brush"
    assert attrs["interval_hours"] == 150
    assert attrs["source_entity"] == "sensor.x"


def test_maintenance_availability_flip():
    """[MN-4]"""
    s = _maint(source_available=True)
    s._refresh_cache()
    assert s._attr_available is True
    s._manager.get_maintenance_remaining.return_value = {
        "remaining_hours": None, "source_available": False}
    s._refresh_cache()
    assert s._attr_available is False


def test_maintenance_no_warning_on_startup_unavailable(caplog):
    """[MN-4b] A source unavailable at startup (cross-integration load race)
    must NOT log a warning — the sensor starts unavailable and only warns on a
    genuine available→unavailable transition."""
    import logging

    with caplog.at_level(logging.WARNING):
        s = _maint(source_available=False)
        s._refresh_cache()
    assert s._attr_available is False
    assert "source entity unavailable" not in caplog.text

    caplog.clear()
    s2 = _maint(source_available=True)
    s2._refresh_cache()
    s2._manager.get_maintenance_remaining.return_value = {
        "remaining_hours": None, "source_available": False}
    with caplog.at_level(logging.WARNING):
        s2._refresh_cache()
    assert "source entity unavailable" in caplog.text


def test_active_job_callbacks_reject_the_other_three_mismatches():
    """[LC-3c] The three event filters [LC-3] does not reach.

    [LC-3] sends its mismatching event to `_on_room_started` ONLY, and that event
    carries the right MAP with the wrong vacuum. So one of the four filter arms was
    exercised and the other three were asserted by absence: `_on_room_started`'s MAP
    check, and both of `_on_job_finished`'s.

    EACH EVENT VARIES EXACTLY ONE FIELD, which is what makes a deleted arm attributable.
    An event with both fields wrong would be rejected by whichever check still existed,
    so removing either would leave the test green.

    THE SECOND HALF IS THE POINT. Zero writes is also what a sensor that never writes
    produces, so the matching event is sent to both callbacks afterwards and must
    produce exactly two writes. Without it the first assertion would pass against
    callbacks that had been emptied entirely.

    NO MOCKS, AND THE MOCK RATCHET IS WHY. A first draft used five `MagicMock`s and
    pushed this file from 11 bare mocks to 16, which [MR-2] refused -- the allowlist is
    shrink-only. The conversion made the test better rather than merely compliant: the
    only thing either callback reads off an event is `.data`, so a `SimpleNamespace`
    states that contract exactly, where a MagicMock would have answered any attribute
    these callbacks grew in future and hidden the change.
    """
    s = _job_sensor({"status": "started"})
    writes: list[int] = []
    s.async_write_ha_state = lambda: writes.append(1)

    def _event(vacuum_entity_id: str, map_id: str) -> SimpleNamespace:
        """The only thing either callback reads off an event is `.data`."""
        return SimpleNamespace(
            data={"vacuum_entity_id": vacuum_entity_id, "map_id": map_id}
        )

    s._on_room_started(_event(_VAC, "999"))            # right vacuum, wrong map
    s._on_job_finished(_event("vacuum.other", _MAP))   # wrong vacuum, right map
    s._on_job_finished(_event(_VAC, "999"))            # right vacuum, wrong map
    assert writes == []

    s._on_room_started(_event(_VAC, _MAP))
    s._on_job_finished(_event(_VAC, _MAP))
    assert len(writes) == 2, (
        "the filters reject everything, so the zero above says nothing about them"
    )


async def test_mn5_async_update_is_the_poll_path_and_refreshes_the_cache():
    """[MN-5] `async_update` is how Home Assistant drives this sensor, and it had no test.

    Every other test here calls `_refresh_cache()` directly. HA never does: it
    calls `async_update()` on the platform's poll interval, and that is the only
    route by which a running install's value ever changes. A sensor whose
    `async_update` stopped refreshing would freeze at its first reading and look
    perfectly healthy -- the state is present, it is just never updated again.

    THE VALUE MUST MOVE, which is the assertion. Asserting that the call returns
    passes against an `async_update` whose body was deleted.
    """
    s = _maint(remaining=42.0, source_available=True)
    assert s.native_value is None, "the cache should be cold before the first poll"

    await s.async_update()
    assert s.native_value == pytest.approx(42.0), (
        "the poll did not prime the cache; a real install's sensor would never "
        "produce a value at all"
    )

    # the manager now answers differently -- a later poll must pick that up
    s._manager.get_maintenance_remaining.return_value = {
        "remaining_hours": 7.5, "source_available": True,
        "used_since_reset_hours": 20, "interval_hours": 150,
        "current_usage_hours": 120, "reset_at_usage_hours": 100,
        "reset_at": "2026-01-01", "source_entity": "sensor.x",
    }
    await s.async_update()
    assert s.native_value == pytest.approx(7.5), (
        "a second poll kept the first reading; the sensor freezes at whatever it "
        "saw first and nothing about its state says so"
    )


@pytest.mark.parametrize("bad", ["abc", [], {}, object()])
def test_mn6_an_unreadable_stored_interval_falls_back_to_the_default(bad):
    """[MN-6] The interval is persisted, so its shape is whatever any past version wrote.

    `interval_hours` is a user setting carried in `.storage`. A value that will
    not convert -- a string from an older schema, a dict from a half-written
    migration -- must degrade to the component's declared default rather than
    raise out of a property that Home Assistant calls while rendering state.

    THE DEFAULT IS ASSERTED BY VALUE, not merely as "not an error": falling back
    to 0 would make `interval - used` negative and show every component as
    overdue the moment one stored value went bad.
    """
    s = _maint()
    s._manager.data = {"maintenance": {_VAC: {"main_brush": {"interval_hours": bad}}}}

    assert s._get_interval() == pytest.approx(150.0), (
        "an unreadable stored interval %r did not fall back to the declared "
        "default" % (bad,)
    )
