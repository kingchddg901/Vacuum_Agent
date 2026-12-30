"""Phase 4 integration tests — run-profile service handlers.

Coverage targets
----------------
[SRN-1]  get_saved_run_profiles returns empty profile list initially.
[SRN-2]  save_run_profile snapshots the current enabled rooms as a profile.
[SRN-3]  save_run_profile fails gracefully when no rooms are selected.
[SRN-4]  apply_run_profile restores room selections from a saved profile.
[SRN-5]  apply_run_profile raises ServiceValidationError for unknown profile_id.
[SRN-5b] RP-031/RF-05a: a profile whose rooms no longer exist refuses without
         wiping the map's pre-existing room selection (was: unconditional wipe).
[SRN-6]  rename_run_profile updates the profile name.
[SRN-7]  rename_run_profile raises ServiceValidationError for unknown profile_id.
[SRN-8]  overwrite_run_profile raises ServiceValidationError for unknown profile_id.
[SRN-8b] overwrite_run_profile happy-path persists and returns the overwritten payload.
[SRN-9]  delete_run_profile removes the profile from the library.
[SRN-10] delete_run_profile raises ServiceValidationError for unknown profile_id.
[SRN-11] a manager-layer failure surfaces to the caller as HomeAssistantError.
[SRN-12] set_run_profile_steps stores a room->charge->room sequence via the service.
[SRN-13] C40. A profile whose FIRST step is a zone must not save.
"""

from __future__ import annotations

from unittest.mock import AsyncMock

import pytest
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError

from custom_components.eufy_vacuum.const import DOMAIN

from .conftest import setup_map


_VAC = "vacuum.alfred"
_MAP = "1"


@pytest.mark.parametrize("service,method,data", [
    ("save_run_profile", "save_run_profile", {"name": "x"}),
    ("apply_run_profile", "apply_run_profile", {"profile_id": "p"}),
    ("rename_run_profile", "rename_run_profile", {"profile_id": "p", "name": "x"}),
    ("overwrite_run_profile", "overwrite_run_profile", {"profile_id": "p"}),
    ("delete_run_profile", "delete_run_profile", {"profile_id": "p"}),
    ("set_run_profile_steps", "set_run_profile_steps", {"profile_id": "p", "steps": []}),
])
async def test_run_profile_handler_wraps_manager_error(
    hass, manager_with_services, monkeypatch, service, method, data
):
    """[SRN-11] a manager-layer failure surfaces to the caller as HomeAssistantError
    (the HA Silver action-exception contract), not a raw traceback."""
    def _boom(**kwargs):
        raise RuntimeError("boom")

    monkeypatch.setattr(manager_with_services, method, _boom)
    with pytest.raises(HomeAssistantError):
        await hass.services.async_call(
            DOMAIN, service,
            {"vacuum_entity_id": _VAC, "map_id": _MAP, **data},
            blocking=True, return_response=True)


async def test_overwrite_run_profile_not_found_raises(hass, manager_with_services, monkeypatch):
    """[SRN-11b] overwrite_run_profile returning profile_not_found surfaces to the
    caller as a ServiceValidationError (not a silent no-op)."""
    monkeypatch.setattr(
        manager_with_services, "overwrite_run_profile",
        lambda **kw: {"overwritten": False, "reason": "profile_not_found"})
    with pytest.raises(ServiceValidationError):
        await hass.services.async_call(
            DOMAIN, "overwrite_run_profile",
            {"vacuum_entity_id": _VAC, "map_id": _MAP, "profile_id": "ghost"},
            blocking=True, return_response=True)


# ---------------------------------------------------------------------------
# Helper — save one profile and return its profile_id
# ---------------------------------------------------------------------------

async def _save_profile(hass, manager_with_services, name: str = "My Profile") -> str:
    """Set up a map, build a queue, save a run profile, and return profile_id."""
    setup_map(manager_with_services, _VAC, _MAP, count=3)
    manager_with_services.build_queue(vacuum_entity_id=_VAC, map_id=_MAP)
    result = await hass.services.async_call(
        DOMAIN,
        "save_run_profile",
        {"vacuum_entity_id": _VAC, "map_id": _MAP, "name": name},
        blocking=True,
        return_response=True,
    )
    assert result.get("saved") is True
    return result["profile_id"]


async def test_set_run_profile_steps_service(hass, manager_with_services):
    """[SRN-12] set_run_profile_steps stores a room->charge->room sequence via the service."""
    profile_id = await _save_profile(hass, manager_with_services, "Charge Run")
    result = await hass.services.async_call(
        DOMAIN, "set_run_profile_steps",
        {"vacuum_entity_id": _VAC, "map_id": _MAP, "profile_id": profile_id, "steps": [
            {"type": "room_group", "rooms": [{"room_id": 1}]},
            {"type": "charge_wait", "target_battery_percent": 95},
            {"type": "room_group", "rooms": [{"room_id": 2}]},
        ]},
        blocking=True, return_response=True,
    )
    assert result["saved"] is True
    assert result["profile"]["has_charge_steps"] is True


# ---------------------------------------------------------------------------
# [SRN-1] get_saved_run_profiles
# ---------------------------------------------------------------------------

async def test_get_saved_run_profiles_empty_initially(hass, manager_with_services):
    """[SRN-1] get_saved_run_profiles returns an empty profile list initially."""
    manager_with_services.ensure_vacuum_record(vacuum_entity_id=_VAC)
    result = await hass.services.async_call(
        DOMAIN,
        "get_saved_run_profiles",
        {"vacuum_entity_id": _VAC, "map_id": _MAP},
        blocking=True,
        return_response=True,
    )
    assert result["profile_count"] == 0
    assert result["profiles"] == []


async def test_get_saved_run_profiles_returns_correct_keys(hass, manager_with_services):
    """[SRN-1] Response includes vacuum_entity_id and map_id."""
    manager_with_services.ensure_vacuum_record(vacuum_entity_id=_VAC)
    result = await hass.services.async_call(
        DOMAIN,
        "get_saved_run_profiles",
        {"vacuum_entity_id": _VAC, "map_id": _MAP},
        blocking=True,
        return_response=True,
    )
    assert result["vacuum_entity_id"] == _VAC
    assert result["map_id"] == _MAP


# ---------------------------------------------------------------------------
# [SRN-2] — [SRN-3] save_run_profile
# ---------------------------------------------------------------------------

async def test_save_run_profile_service_creates_profile(hass, manager_with_services):
    """[SRN-2] save_run_profile returns saved=True and a profile_id."""
    profile_id = await _save_profile(hass, manager_with_services, "Evening Run")
    assert isinstance(profile_id, str)
    assert len(profile_id) > 0


async def test_save_run_profile_service_appears_in_library(hass, manager_with_services):
    """[SRN-2] Saved profile is returned by get_saved_run_profiles."""
    await _save_profile(hass, manager_with_services, "Evening Run")
    result = await hass.services.async_call(
        DOMAIN,
        "get_saved_run_profiles",
        {"vacuum_entity_id": _VAC, "map_id": _MAP},
        blocking=True,
        return_response=True,
    )
    assert result["profile_count"] == 1
    assert result["profiles"][0]["name"] == "Evening Run"


async def test_save_run_profile_no_rooms_returns_not_saved(hass, manager_with_services):
    """[SRN-3] save_run_profile returns saved=False when no rooms are enabled."""
    manager_with_services.ensure_vacuum_record(vacuum_entity_id=_VAC)
    result = await hass.services.async_call(
        DOMAIN,
        "save_run_profile",
        {"vacuum_entity_id": _VAC, "map_id": _MAP, "name": "Empty Run"},
        blocking=True,
        return_response=True,
    )
    assert result["saved"] is False
    assert result["reason"] in ("no_rooms_selected", "missing_name", "no_rooms")


# ---------------------------------------------------------------------------
# [SRN-4] — [SRN-5] apply_run_profile
# ---------------------------------------------------------------------------

async def test_apply_run_profile_service_succeeds(hass, manager_with_services):
    """[SRN-4] apply_run_profile restores room selections from a saved profile."""
    profile_id = await _save_profile(hass, manager_with_services, "Restore Test")
    result = await hass.services.async_call(
        DOMAIN,
        "apply_run_profile",
        {"vacuum_entity_id": _VAC, "map_id": _MAP, "profile_id": profile_id},
        blocking=True,
        return_response=True,
    )
    assert result.get("applied") is True


async def test_apply_run_profile_service_unknown_raises(hass, manager_with_services):
    """[SRN-5] apply_run_profile raises ServiceValidationError for unknown profile_id."""
    manager_with_services.ensure_vacuum_record(vacuum_entity_id=_VAC)
    with pytest.raises(ServiceValidationError):
        await hass.services.async_call(
            DOMAIN,
            "apply_run_profile",
            {"vacuum_entity_id": _VAC, "map_id": _MAP, "profile_id": "nonexistent"},
            blocking=True,
            return_response=True,
        )


async def test_apply_run_profile_no_matching_rooms_preserves_selection(
    hass, manager_with_services
):
    """[SRN-5b] RP-031/RF-05a: a saved profile whose every referenced room has
    since been deleted/renumbered (a re-segment) refuses with
    applied:False/reason:no_matching_rooms via the SAME structured-response
    path as other operational refusals (no exception -- this is a data-state
    mismatch, not a caller error), and the map's PRE-EXISTING room selection
    is left exactly as it was -- not wiped as a side effect of a call that
    changed nothing. Was: the wipe ran unconditionally before room
    resolution, so a fully-failed apply still destroyed the prior selection."""
    profile_id = await _save_profile(hass, manager_with_services, "Stale Profile")

    # Re-segment: replace rooms 1/2/3 with entirely different ids, so none of
    # the saved profile's referenced rooms exist on the map any more. Room 10
    # is left enabled with a distinctive setting to prove it survives untouched.
    bucket = manager_with_services.data["maps"][_VAC][_MAP]
    bucket["rooms"] = {
        "10": {"room_id": 10, "name": "New Room", "enabled": True, "clean_mode": "vacuum_mop"},
    }

    result = await hass.services.async_call(
        DOMAIN,
        "apply_run_profile",
        {"vacuum_entity_id": _VAC, "map_id": _MAP, "profile_id": profile_id},
        blocking=True,
        return_response=True,
    )
    assert result["applied"] is False
    assert result["reason"] == "no_matching_rooms"
    assert result["applied_room_ids"] == []

    room_after = manager_with_services.data["maps"][_VAC][_MAP]["rooms"]["10"]
    assert room_after["enabled"] is True
    assert room_after["clean_mode"] == "vacuum_mop"


# ---------------------------------------------------------------------------
# [SRN-6] — [SRN-7] rename_run_profile
# ---------------------------------------------------------------------------

async def test_rename_run_profile_service_updates_name(hass, manager_with_services):
    """[SRN-6] rename_run_profile returns renamed=True."""
    profile_id = await _save_profile(hass, manager_with_services, "Old Name")
    result = await hass.services.async_call(
        DOMAIN,
        "rename_run_profile",
        {"vacuum_entity_id": _VAC, "map_id": _MAP, "profile_id": profile_id, "name": "New Name"},
        blocking=True,
        return_response=True,
    )
    assert result.get("renamed") is True


async def test_rename_run_profile_service_unknown_raises(hass, manager_with_services):
    """[SRN-7] rename_run_profile raises ServiceValidationError for unknown profile_id."""
    manager_with_services.ensure_vacuum_record(vacuum_entity_id=_VAC)
    with pytest.raises(ServiceValidationError):
        await hass.services.async_call(
            DOMAIN,
            "rename_run_profile",
            {"vacuum_entity_id": _VAC, "map_id": _MAP, "profile_id": "ghost", "name": "X"},
            blocking=True,
            return_response=True,
        )


# ---------------------------------------------------------------------------
# [SRN-8] overwrite_run_profile
# ---------------------------------------------------------------------------

async def test_overwrite_run_profile_service_unknown_raises(hass, manager_with_services):
    """[SRN-8] overwrite_run_profile raises ServiceValidationError for unknown profile_id."""
    manager_with_services.ensure_vacuum_record(vacuum_entity_id=_VAC)
    with pytest.raises(ServiceValidationError):
        await hass.services.async_call(
            DOMAIN,
            "overwrite_run_profile",
            {"vacuum_entity_id": _VAC, "map_id": _MAP, "profile_id": "ghost"},
            blocking=True,
            return_response=True,
        )


async def test_overwrite_run_profile_service_succeeds(hass, manager_with_services, monkeypatch):
    """[SRN-8b] overwrite_run_profile happy-path: an existing profile is overwritten
    from the current enabled-room snapshot -> returns overwritten=True and persists
    via async_save (the success path that neither failure-path test exercises)."""
    # A profile saved by _save_profile carries enabled rooms, so the manager's
    # current-snapshot is non-empty -> overwrite succeeds (not no_rooms_selected).
    profile_id = await _save_profile(hass, manager_with_services, "Original")

    # Mirror the DK-11/MR-5 persistence-assertion pattern: swap async_save for an
    # AsyncMock so we can observe that the handler fired persistence on success.
    saver = AsyncMock()
    monkeypatch.setattr(manager_with_services, "async_save", saver)

    result = await hass.services.async_call(
        DOMAIN,
        "overwrite_run_profile",
        {"vacuum_entity_id": _VAC, "map_id": _MAP, "profile_id": profile_id},
        blocking=True,
        return_response=True,
    )

    assert result.get("overwritten") is True
    assert result.get("profile_id") == profile_id
    saver.assert_awaited_once()


# ---------------------------------------------------------------------------
# [SRN-9] — [SRN-10] delete_run_profile
# ---------------------------------------------------------------------------

async def test_delete_run_profile_service_removes_profile(hass, manager_with_services):
    """[SRN-9] delete_run_profile removes the profile from the library."""
    profile_id = await _save_profile(hass, manager_with_services, "To Delete")
    result = await hass.services.async_call(
        DOMAIN,
        "delete_run_profile",
        {"vacuum_entity_id": _VAC, "map_id": _MAP, "profile_id": profile_id},
        blocking=True,
        return_response=True,
    )
    assert result.get("deleted") is True

    library = await hass.services.async_call(
        DOMAIN,
        "get_saved_run_profiles",
        {"vacuum_entity_id": _VAC, "map_id": _MAP},
        blocking=True,
        return_response=True,
    )
    assert library["profile_count"] == 0


async def test_delete_run_profile_service_unknown_raises(hass, manager_with_services):
    """[SRN-10] delete_run_profile raises ServiceValidationError for unknown profile_id."""
    manager_with_services.ensure_vacuum_record(vacuum_entity_id=_VAC)
    with pytest.raises(ServiceValidationError):
        await hass.services.async_call(
            DOMAIN,
            "delete_run_profile",
            {"vacuum_entity_id": _VAC, "map_id": _MAP, "profile_id": "ghost"},
            blocking=True,
            return_response=True,
        )

async def test_a_leading_zone_is_refused_on_save(hass, manager_with_services):
    """[SRN-13] C40. A profile whose FIRST step is a zone must not save.

    apply_run_profile anchors each derived break by the rooms emitted before it and only
    emits one once at least one room has gone out. A leading zone has emitted none, so it
    is skipped: the profile saved, the card listed the zone as step 1, `applied: True`
    came back, and the zone never ran. Exactly the case apply_run_profile's own comment
    says it exists to serve — an automation that applies a profile then starts cleaning.

    The service converts a `saved: False` payload into ServiceValidationError
    (services/run_profiles.py:258), so the refusal is observed as a RAISE carrying the
    reason, not as a returned dict.
    """
    profile_id = await _save_profile(hass, manager_with_services, "C40 leading")
    with pytest.raises(ServiceValidationError, match="leading_zone_unsupported"):
        await hass.services.async_call(
            DOMAIN, "set_run_profile_steps",
            {"vacuum_entity_id": _VAC, "map_id": _MAP, "profile_id": profile_id, "steps": [
                {"type": "zone", "zone_ids": ["stove"]},
                {"type": "room_group", "rooms": [{"room_id": 1}, {"room_id": 2}]},
            ]},
            blocking=True, return_response=True,
        )


async def test_a_zone_after_a_room_group_still_saves(hass, manager_with_services):
    """[SRN-13b] C40, the other half — the refusal must not eat legal profiles.

    Without this, a check that rejected ANY profile containing a zone would pass
    [SRN-13]. A zone following a room group is anchorable and is the supported shape.
    """
    profile_id = await _save_profile(hass, manager_with_services, "C40 legal")
    result = await hass.services.async_call(
        DOMAIN, "set_run_profile_steps",
        {"vacuum_entity_id": _VAC, "map_id": _MAP, "profile_id": profile_id, "steps": [
            {"type": "room_group", "rooms": [{"room_id": 1}]},
            {"type": "zone", "zone_ids": ["stove"]},
            {"type": "room_group", "rooms": [{"room_id": 2}]},
        ]},
        blocking=True, return_response=True,
    )
    assert result["saved"] is True, (
        f"a legal mid-sequence zone was refused: {result.get('reason')!r}"
    )


async def test_a_lone_zone_is_refused_for_the_OTHER_reason(hass, manager_with_services):
    """[SRN-13c] C40. A single-step profile is not "leading" in this sense.

    A zone-only profile was ALREADY illegal before C40 — `no_room_group` (manager.py:1385)
    refuses it, and rightly. What this pins is that the new check does not ALSO claim it:
    the leading-zone refusal carries a `len(normalized) > 1` guard mirroring
    _reject_unbracketed_break's own, because with one entry there is no sequence to be
    first in, and every queue_breaks call site normalizes one already-positioned step in
    isolation.

    Asserting WHICH refusal fires is the point. Both reject; only one is correct, and a
    test that accepted either would not notice the guard being dropped.
    """
    profile_id = await _save_profile(hass, manager_with_services, "C40 lone")
    with pytest.raises(ServiceValidationError, match="no_room_group"):
        await hass.services.async_call(
            DOMAIN, "set_run_profile_steps",
            {"vacuum_entity_id": _VAC, "map_id": _MAP, "profile_id": profile_id, "steps": [
                {"type": "zone", "zone_ids": ["stove"]},
            ]},
            blocking=True, return_response=True,
        )
