"""Phase 4 integration tests — rooms service handlers.

Coverage targets
----------------
[SR-1]  save_managed_rooms service persists room config.
[SR-2]  get_vacuum_maps service returns map list for a vacuum.
[SR-3]  update_room_fields service updates a field and returns ok.
[SR-4]  update_room_fields service returns error for unknown room.
[SR-5]  discover_rooms handler: success → discover + drift pass + save.
[SR-6]  handler exception wrapping: discover / save / update_room_fields.
[SR-7]  update_room_fields handler: not-updated → no save.
[SR-8]  reconcile_room handler: success delegates + saves; exception wrapped as HomeAssistantError.
[SR-9]  update_room_fields color validator: normalizes #rgb/#rrggbb, clears on empty, rejects garbage.
[SR-10] ROOMS-2: null is not a selection -- omit the key instead.

The discover_rooms handler + the error-wrapping branches run through the
module-level _handle_* coroutines with a mock manager (the real service path
can't easily force those failures).
"""

from __future__ import annotations

from unittest.mock import AsyncMock, MagicMock

import pytest
import voluptuous as vol

from homeassistant.exceptions import HomeAssistantError, ServiceValidationError

from tests._factories import spec_manager

from custom_components.eufy_vacuum.const import DATA_RUNTIME, DOMAIN
from custom_components.eufy_vacuum.rooms.reconciliation import (
    compute_plan_token,
    compute_reconciliation,
)
from custom_components.eufy_vacuum.services.rooms import (
    _SAVE_MANAGED_ROOMS_SCHEMA,
    _UPDATE_ROOM_FIELDS_SCHEMA,
    _handle_discover_rooms,
    _handle_reconcile_room,
    _handle_save_managed_rooms,
    _handle_update_room_fields,
    _hex_color_or_none,
)

from .conftest import seed_discovery, make_rooms, setup_map


_VAC = "vacuum.alfred"
_MAP = "1"


# ---------------------------------------------------------------------------
# [SR-1] save_managed_rooms
# ---------------------------------------------------------------------------

async def test_save_managed_rooms_service_persists_rooms(hass, manager_with_services):
    """[SR-1] save_managed_rooms service writes rooms into manager data."""
    rooms = make_rooms(_MAP, 3)
    seed_discovery(manager_with_services, _VAC, _MAP, rooms)
    manager_with_services.ensure_vacuum_record(vacuum_entity_id=_VAC)

    await hass.services.async_call(
        DOMAIN,
        "save_managed_rooms",
        {"vacuum_entity_id": _VAC, "map_id": _MAP},
        blocking=True,
    )

    assert _VAC in manager_with_services.data.get("maps", {})
    assert _MAP in manager_with_services.data["maps"][_VAC]
    assert len(manager_with_services.data["maps"][_VAC][_MAP]["rooms"]) == 3


async def test_save_managed_rooms_service_with_filter(hass, manager_with_services):
    """[SR-1] save_managed_rooms service respects enabled_room_ids filter."""
    rooms = make_rooms(_MAP, 4)
    seed_discovery(manager_with_services, _VAC, _MAP, rooms)
    manager_with_services.ensure_vacuum_record(vacuum_entity_id=_VAC)

    await hass.services.async_call(
        DOMAIN,
        "save_managed_rooms",
        {"vacuum_entity_id": _VAC, "map_id": _MAP, "enabled_room_ids": [1, 3]},
        blocking=True,
    )

    stored = manager_with_services.data["maps"][_VAC][_MAP]["rooms"]
    assert set(stored.keys()) == {"1", "3"}


# ---------------------------------------------------------------------------
# [SR-2] get_vacuum_maps
# ---------------------------------------------------------------------------

async def test_get_vacuum_maps_service_returns_dict(hass, manager_with_services):
    """[SR-2] get_vacuum_maps service returns a response dict."""
    manager_with_services.ensure_vacuum_record(vacuum_entity_id=_VAC)
    result = await hass.services.async_call(
        DOMAIN,
        "get_vacuum_maps",
        {"vacuum_entity_id": _VAC},
        blocking=True,
        return_response=True,
    )
    assert isinstance(result, dict)
    assert "vacuum_entity_id" in result


async def test_get_vacuum_maps_service_includes_saved_map(hass, manager_with_services):
    """[SR-2] get_vacuum_maps lists the map saved via save_managed_rooms."""
    setup_map(manager_with_services, _VAC, _MAP, count=2)
    result = await hass.services.async_call(
        DOMAIN,
        "get_vacuum_maps",
        {"vacuum_entity_id": _VAC},
        blocking=True,
        return_response=True,
    )
    map_ids = [m.get("map_id") for m in result.get("maps", [])]
    assert _MAP in map_ids


# ---------------------------------------------------------------------------
# [SR-3] — [SR-4] update_room_fields
# ---------------------------------------------------------------------------

async def test_update_room_fields_service_updates_fan_speed(hass, manager_with_services):
    """[SR-3] update_room_fields service writes fan_speed to room config."""
    setup_map(manager_with_services, _VAC, _MAP, count=2)
    result = await hass.services.async_call(
        DOMAIN,
        "update_room_fields",
        {
            "vacuum_entity_id": _VAC,
            "map_id": _MAP,
            "room_id": 1,
            "fan_speed": "quiet",
        },
        blocking=True,
        return_response=True,
    )
    assert result.get("ok") is not False
    assert manager_with_services.data["maps"][_VAC][_MAP]["rooms"]["1"]["fan_speed"] == "quiet"


async def test_sr_rot_1_update_room_fields_service_carries_floor_rotation(
    hass, manager_with_services
):
    """[SR-ROT-1] the floor_rotation field survives the SERVICE hop, not just the manager.

    [RM-ROT-1] drives `manager.update_room_fields` directly, so it is structurally blind
    to the one layer between a button and the store: the handler, which assembles kwargs
    by hand. A field can be declared in services.yaml, accepted by the voluptuous schema,
    and still be dropped on the floor there -- the call returns ok, the save looks like it
    worked, and the angle reverts on the next load. That is this file's job.

    BITE: delete `**rot_kwargs` from `_handle_update_room_fields` and this goes red while
    every manager-level test stays green.
    """
    setup_map(manager_with_services, _VAC, _MAP, count=2)
    rooms = manager_with_services.data["maps"][_VAC][_MAP]["rooms"]

    result = await hass.services.async_call(
        DOMAIN,
        "update_room_fields",
        {
            "vacuum_entity_id": _VAC,
            "map_id": _MAP,
            "room_id": 1,
            "floor_rotation": 45,
        },
        blocking=True,
        return_response=True,
    )
    assert result.get("ok") is not False
    assert rooms["1"]["floor_rotation"] == 45.0

    # ABSENT must not straighten it -- the whole point of the None-means-absent rule, and
    # the failure a caller that only pans would otherwise cause.
    await hass.services.async_call(
        DOMAIN,
        "update_room_fields",
        {"vacuum_entity_id": _VAC, "map_id": _MAP, "room_id": 1, "fan_speed": "quiet"},
        blocking=True,
        return_response=True,
    )
    assert rooms["1"]["floor_rotation"] == 45.0,         "a call that never mentioned the angle must not change it"

    # ZERO IS A VALUE. Under a falsy check this is the assertion that fails: the room
    # would be stuck at 45 and the turn button would do nothing at exactly one of its
    # eight positions.
    await hass.services.async_call(
        DOMAIN,
        "update_room_fields",
        {"vacuum_entity_id": _VAC, "map_id": _MAP, "room_id": 1, "floor_rotation": 0},
        blocking=True,
        return_response=True,
    )
    assert not rooms["1"].get("floor_rotation"), "0 must straighten the room"


async def test_update_room_fields_service_updates_clean_passes(hass, manager_with_services):
    """[SR-3] update_room_fields service writes clean_passes to room config."""
    setup_map(manager_with_services, _VAC, _MAP, count=2)
    result = await hass.services.async_call(
        DOMAIN,
        "update_room_fields",
        {
            "vacuum_entity_id": _VAC,
            "map_id": _MAP,
            "room_id": 2,
            "clean_passes": 2,
        },
        blocking=True,
        return_response=True,
    )
    assert result.get("ok") is not False
    assert manager_with_services.data["maps"][_VAC][_MAP]["rooms"]["2"]["clean_passes"] == 2


async def test_update_room_fields_service_toggles_enabled(hass, manager_with_services):
    """[SR-3] update_room_fields service can toggle enabled to False."""
    setup_map(manager_with_services, _VAC, _MAP, count=2)
    await hass.services.async_call(
        DOMAIN,
        "update_room_fields",
        {
            "vacuum_entity_id": _VAC,
            "map_id": _MAP,
            "room_id": 2,
            "enabled": False,
        },
        blocking=True,
        return_response=True,
    )
    assert manager_with_services.data["maps"][_VAC][_MAP]["rooms"]["2"]["enabled"] is False


async def test_update_room_fields_service_unknown_room_returns_error(hass, manager_with_services):
    """[SR-4] update_room_fields service returns error payload for unknown room."""
    setup_map(manager_with_services, _VAC, _MAP, count=2)
    result = await hass.services.async_call(
        DOMAIN,
        "update_room_fields",
        {
            "vacuum_entity_id": _VAC,
            "map_id": _MAP,
            "room_id": 99,
            "fan_speed": "max",
        },
        blocking=True,
        return_response=True,
    )
    assert result["ok"] is False
    assert result["error"] == "room_not_found"


# ---------------------------------------------------------------------------
# [SR-5] — [SR-7] handler-level: discover + error wrapping (mock manager)
# ---------------------------------------------------------------------------

class _Call:
    def __init__(self, data):
        self.data = data


@pytest.fixture
def rmock(hass):
    mgr = spec_manager()
    mgr.data = {}
    mgr.async_save = AsyncMock()
    hass.data.setdefault(DOMAIN, {})[DATA_RUNTIME] = mgr
    return hass, mgr


def _c(**extra):
    return _Call({"vacuum_entity_id": _VAC, "map_id": _MAP, **extra})


async def test_discover_handler_success(rmock):
    """[SR-5] discover delegates, runs the drift pass, and saves."""
    hass, mgr = rmock
    mgr.discover_rooms.return_value = {"room_count": 0}
    await _handle_discover_rooms(hass, _c())
    mgr.discover_rooms.assert_called_once()
    mgr.async_save.assert_awaited_once()


async def test_discover_handler_raises(rmock):
    """[SR-6]"""
    hass, mgr = rmock
    mgr.discover_rooms.side_effect = RuntimeError("boom")
    with pytest.raises(HomeAssistantError, match="Failed to discover rooms"):
        await _handle_discover_rooms(hass, _c())


async def test_save_handler_raises(rmock):
    """[SR-6]"""
    hass, mgr = rmock
    mgr.save_managed_rooms.side_effect = ValueError("bad")
    with pytest.raises(HomeAssistantError, match="Failed to save managed rooms"):
        await _handle_save_managed_rooms(hass, _c())


async def test_update_handler_raises_and_noop(rmock):
    """[SR-6] + [SR-7] error wrap, and no save when nothing updated."""
    hass, mgr = rmock
    mgr.update_room_fields.return_value = {"updated": False}
    await _handle_update_room_fields(hass, _c(room_id=1))
    mgr.async_save.assert_not_awaited()
    mgr.update_room_fields.side_effect = ValueError("bad")
    with pytest.raises(HomeAssistantError, match="Failed to update room fields"):
        await _handle_update_room_fields(hass, _c(room_id=1))


async def test_reconcile_handler_success(rmock):
    """[SR-8] reconcile_room delegates to the manager, returns its result, and saves."""
    hass, mgr = rmock
    mgr.reconcile_room.return_value = {"migrated": True, "id_remap": {1: 2}}
    result = await _handle_reconcile_room(hass, _c(action="migrate"))
    assert result == {"migrated": True, "id_remap": {1: 2}}
    mgr.reconcile_room.assert_called_once()
    mgr.async_save.assert_awaited_once()


async def test_reconcile_handler_raises(rmock):
    """[SR-8] a manager failure mid-reconcile is wrapped as HomeAssistantError — the
    service-layer error contract the HA UI surfaces."""
    hass, mgr = rmock
    mgr.reconcile_room.side_effect = ValueError("nope")
    with pytest.raises(HomeAssistantError, match="Failed to reconcile room"):
        await _handle_reconcile_room(hass, _c(action="migrate"))


async def test_reconcile_handler_converts_token_refusal(rmock):
    """[SR-8b] RP-019/REC-5: a structured plan_token refusal from the manager
    surfaces as ServiceValidationError (caller-error, Q9), not a bare pass-through
    and not the internal-failure HomeAssistantError SR-8 covers."""
    hass, mgr = rmock
    mgr.reconcile_room.return_value = {
        "vacuum_entity_id": "vacuum.alfred", "map_id": "6", "action": "migrate",
        "migrated_room_count": 0, "id_remap": {}, "dropped": [], "skipped": "plan_changed",
    }
    with pytest.raises(ServiceValidationError, match="plan_changed"):
        await _handle_reconcile_room(hass, _c(action="migrate", plan_token="stale"))
    mgr.async_save.assert_not_awaited()


# ---------------------------------------------------------------------------
# [SR-9] update_room_fields color validator (_hex_color_or_none)
#
# The manager-level color tests call update_room_fields(color=...) directly
# with already-canonical values, bypassing the service schema. These exercise
# the validator's real normalization/rejection paths — the ones a user hits
# when the update_room_fields service is called with raw frontend input.
# ---------------------------------------------------------------------------

@pytest.mark.parametrize(
    ("value", "expected"),
    [
        (None, None),             # explicit clear
        ("", None),               # empty string clears
        ("   ", None),            # whitespace-only clears
        ("#00e5ff", "#00e5ff"),   # canonical passthrough
        ("00e5ff", "#00e5ff"),    # missing hash is prepended
        ("#00E5FF", "#00e5ff"),   # uppercase is lowercased
        ("#0af", "#00aaff"),      # #rgb expanded to #rrggbb
        ("0af", "#00aaff"),       # #rgb without hash
        ("  #0AF  ", "#00aaff"),  # whitespace + case + expansion together
    ],
)
def test_hex_color_or_none_normalizes(value, expected):
    """[SR-9] The color validator canonicalizes to #rrggbb (or None to clear)."""
    assert _hex_color_or_none(value) == expected


@pytest.mark.parametrize(
    "value",
    ["red", "#gg0000", "#12", "12345", "#1234567", "0x00ff00"],
)
def test_hex_color_or_none_rejects_garbage(value):
    """[SR-9] Non-hex or wrong-length values are rejected at the boundary."""
    with pytest.raises(vol.Invalid):
        _hex_color_or_none(value)


def test_update_room_fields_schema_normalizes_color():
    """[SR-9] The validator is wired into the update_room_fields service schema,
    so a #rgb value reaches the handler already canonicalized to #rrggbb."""
    out = _UPDATE_ROOM_FIELDS_SCHEMA(
        {"vacuum_entity_id": _VAC, "room_id": 1, "color": "0af"}
    )
    assert out["color"] == "#00aaff"


def test_update_room_fields_schema_rejects_bad_color():
    """[SR-9] A malformed color is rejected by the service schema itself."""
    with pytest.raises(vol.Invalid):
        _UPDATE_ROOM_FIELDS_SCHEMA(
            {"vacuum_entity_id": _VAC, "room_id": 1, "color": "not-a-color"}
        )


# ---------------------------------------------------------------------------
# [SR-10] RP-005/RF-02: enabled_room_ids null/[] rejected; save refusal surfaces
# ---------------------------------------------------------------------------

def test_save_managed_rooms_schema_rejects_null_enabled_room_ids():
    """[SR-10] ROOMS-2: null is not a selection -- omit the key instead. Before
    this, cv.ensure_list(None) == [] silently coerced it into "delete every room"."""
    with pytest.raises(vol.Invalid):
        _SAVE_MANAGED_ROOMS_SCHEMA(
            {"vacuum_entity_id": _VAC, "map_id": _MAP, "enabled_room_ids": None}
        )


def test_save_managed_rooms_schema_rejects_empty_enabled_room_ids():
    """[SR-10] An explicit [] cannot delete every room -- a loud schema error,
    not a silent wipe."""
    with pytest.raises(vol.Invalid):
        _SAVE_MANAGED_ROOMS_SCHEMA(
            {"vacuum_entity_id": _VAC, "map_id": _MAP, "enabled_room_ids": []}
        )


def test_save_managed_rooms_schema_omitted_key_still_valid():
    """[SR-10] Compatibility: omitting the key entirely (keep current selection)
    is unaffected by the null/[] rejection."""
    out = _SAVE_MANAGED_ROOMS_SCHEMA({"vacuum_entity_id": _VAC, "map_id": _MAP})
    assert "enabled_room_ids" not in out


async def test_save_managed_rooms_service_refusal_leaves_rooms_untouched(
    hass, manager_with_services
):
    """[SR-10] A save that would wipe a non-empty stored room map is refused --
    the service does not support_response, so this drives the manager method
    directly through the handler and checks the store is untouched."""
    rooms = make_rooms(_MAP, 3)
    seed_discovery(manager_with_services, _VAC, _MAP, rooms)
    manager_with_services.ensure_vacuum_record(vacuum_entity_id=_VAC)
    manager_with_services.save_managed_rooms(vacuum_entity_id=_VAC, map_id=_MAP)
    stored_before = dict(manager_with_services.data["maps"][_VAC][_MAP]["rooms"])
    assert stored_before

    # A discovery glitch: the cached discovery for this map now reports zero rooms.
    seed_discovery(manager_with_services, _VAC, _MAP, [])

    await hass.services.async_call(
        DOMAIN, "save_managed_rooms",
        {"vacuum_entity_id": _VAC, "map_id": _MAP},
        blocking=True,
    )

    assert manager_with_services.data["maps"][_VAC][_MAP]["rooms"] == stored_before


async def test_reconcile_room_migrate_force_passthrough(hass, manager_with_services):
    """[SR-10] The reconcile_room service passes force through to the manager --
    without it a heavily-shrunk discovery is refused (partial_discovery_refused)."""
    stored = {
        str(i): {"room_id": i, "map_id": _MAP, "name": f"Room {i}", "slug": f"room-{i}"}
        for i in range(1, 5)
    }
    manager_with_services.data.setdefault("maps", {}).setdefault(_VAC, {})[_MAP] = {
        "rooms": stored
    }
    discovered = [{"room_id": 1, "map_id": _MAP, "name": "Room 1", "slug": "room-1"}]
    seed_discovery(manager_with_services, _VAC, _MAP, discovered)
    # RP-019/REC-5: reconcile_room requires a plan_token matching the current
    # discovery/existing rooms — a valid one here so this test still exercises the
    # force/partial-discovery passthrough, not the token gate (SR-8b covers that).
    token = compute_plan_token(
        reviews=compute_reconciliation(
            discovered_rooms=discovered, existing_rooms=stored,
        )["reviews"],
        discovered_rooms=discovered,
    )

    refused = await hass.services.async_call(
        DOMAIN, "reconcile_room",
        {"vacuum_entity_id": _VAC, "map_id": _MAP, "action": "migrate", "plan_token": token},
        blocking=True, return_response=True,
    )
    assert refused["skipped"] == "partial_discovery_refused"

    forced = await hass.services.async_call(
        DOMAIN, "reconcile_room",
        {"vacuum_entity_id": _VAC, "map_id": _MAP, "action": "migrate", "force": True,
         "plan_token": token},
        blocking=True, return_response=True,
    )
    assert forced.get("skipped") is None
    assert forced["migrated_room_count"] == 1
