"""Setup workflow for Vacuum Agent.

Two atomic operations callable from services (and therefore from the panel):

    add_vacuum(hass, vacuum_entity_id)      → ActionResult
    import_active_map(hass, vacuum_entity_id) → ActionResult

Every function returns an explicit ActionResult dict — it never raises,
never silently no-ops, and always tells the caller what to do next.

ActionResult schema:
    {
        "status":       "success" | "already_done" | "blocked" | "error",
        "message":      str,
        "data":         dict,           # operation-specific payload
        "next_actions": list[str],      # e.g. ["import_active_map"]
    }
"""

from __future__ import annotations

import logging
from typing import Any

from homeassistant.core import HomeAssistant

from ..const import DATA_RUNTIME, DOMAIN
from ..rooms.room_discovery import (
    discover_rooms_for_vacuum,
    get_active_map_id,
    refused_active_map_value,
)

_LOGGER = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# anchor: BN47ST30
# Internal helpers
# ---------------------------------------------------------------------------


def _result(
    status: str,
    message: str,
    *,
    data: dict[str, Any] | None = None,
    next_actions: list[str] | None = None,
) -> dict[str, Any]:
    """Build a canonical ActionResult dict."""
    return {
        "status": status,
        "message": message,
        "data": data or {},
        "next_actions": next_actions or [],
    }


def _get_manager(hass: HomeAssistant):
    """Return the runtime manager or None."""
    return hass.data.get(DOMAIN, {}).get(DATA_RUNTIME)


# ---------------------------------------------------------------------------
# anchor: BN3WR8AM
# add_vacuum
# ---------------------------------------------------------------------------


async def add_vacuum(
    hass: HomeAssistant,
    vacuum_entity_id: str,
) -> dict[str, Any]:
    """Add a vacuum to the integration.

    Idempotent — returns ``"already_done"`` if the vacuum is already managed.
    Returns ``"blocked"`` if the entity does not exist in the HA state machine.

    On success, also registers a per-vacuum sidebar panel so the user can
    immediately navigate to that vacuum's command-center view.
    """
    manager = _get_manager(hass)
    if manager is None:
        return _result("error", "Integration manager not available.")

    # The entity must be present in the HA state machine before it can be managed.
    if hass.states.get(vacuum_entity_id) is None:
        return _result(
            "blocked",
            (
                f"Vacuum entity '{vacuum_entity_id}' not found in Home Assistant. "
                "Ensure the vacuum integration is loaded and the device is online."
            ),
            data={"vacuum_entity_id": vacuum_entity_id},
        )

    if vacuum_entity_id in manager.data.get("vacuums", {}):
        return _result(
            "already_done",
            f"Vacuum '{vacuum_entity_id}' is already managed.",
            data={"vacuum_entity_id": vacuum_entity_id},
            next_actions=["import_active_map"],
        )

    record = manager.ensure_vacuum_record(vacuum_entity_id=vacuum_entity_id)
    await manager.async_save()

    # Register a per-vacuum sidebar panel so the user can reach the command center
    # immediately. Title = the vacuum's panel_title (or "Vacuum Agent" default).
    from ..panels import (
        append_to_panel_ledger,
        async_register_vacuum_panel,
        effective_panel_title,
    )

    panel_url = await async_register_vacuum_panel(
        hass,
        vacuum_entity_id,
        title=effective_panel_title(record),
    )
    # RP-039/RF-16 (INT79PB7): this is a singleton domain (one config entry manages every
    # vacuum), so the first (only) entry IS the owning entry — same lookup
    # services/setup.py's setup_add_vacuum already uses to find it for a reload.
    # Without this the panel registered above was untracked and never cleanly
    # removed on unload.
    _entries = hass.config_entries.async_entries(DOMAIN)
    if _entries:
        append_to_panel_ledger(hass, _entries[0].entry_id, panel_url)

    _LOGGER.debug("eufy_vacuum: added vacuum %s", vacuum_entity_id)
    return _result(
        "success",
        f"Vacuum '{vacuum_entity_id}' added.",
        data={"vacuum_entity_id": vacuum_entity_id},
        next_actions=["import_active_map"],
    )


# ---------------------------------------------------------------------------
# anchor: BNR06W9B
# import_active_map
# ---------------------------------------------------------------------------


def _no_map_message(
    hass: HomeAssistant, vacuum_entity_id: str, refresh: dict[str, Any] | None
) -> str:
    """Why the map could not be identified, in terms of THIS vacuum's brand.

    ISSUE #46: the old text was one string for every cause and every brand. It
    told a Roborock owner to go check the Eufy app, and said nothing about the
    real reason — HA 2026.7 not creating his map-selector entity. Chris's
    verdict on it ("sit and cry") was fair.

    The refresh result already distinguishes the causes (RP-007/SRC-1 gave it named
    exits — EIGHT as of issue #55); this just says which one happened, in the right
    vocabulary.

    ⚠ THE POINT OF THIS FUNCTION IS THAT ONE MESSAGE PER CAUSE IS NOT OPTIONAL.
    Issue #55 proved it a second time: `service_not_supported` was folded into
    `service_call_failed`, so a Roborock Q7 M5 owner — whose vacuum Home Assistant
    deliberately does not implement `get_maps` for — was told his map fetch "failed"
    and asked to "report it with diagnostics". He did. The bug was the message.

    Before adding a branch here, check the reason actually exists in
    `rooms/source_refresh.py`; an unreachable branch reads as coverage.
    """
    from ..adapters.registry import get_adapter_config
    from ..entity_helpers import is_blank_state

    config = get_adapter_config(vacuum_entity_id) or {}
    brand = str(config.get("brand") or config.get("adapter_id") or "").strip()
    app = f"{brand} app" if brand else "vacuum's app"
    reason = (refresh or {}).get("reason")

    if reason == "entity_unavailable":
        return (
            f"'{vacuum_entity_id}' did not respond, so its map could not be read. "
            "The vacuum is usually asleep or off its dock — wake it and try again."
        )
    if reason in ("no_maps_service", "not_declared"):
        return (
            f"This vacuum's adapter does not declare how to fetch its map list, "
            f"so '{vacuum_entity_id}' cannot be imported. This is an integration "
            "bug rather than anything wrong with your setup — please report it."
        )
    if reason == "service_not_supported":
        # ISSUE #55. Do NOT ask for a bug report here. Home Assistant has stated that
        # this device does not support the call, and it will state the same thing on
        # every retry — the vacuum is fine, the setup is fine, and there is nothing
        # for the user to fix or for us to receive.
        integration = f"Home Assistant's {brand} integration" if brand else (
            "the Home Assistant integration for this vacuum"
        )
        return (
            f"{integration} does not support reading maps from "
            f"'{vacuum_entity_id}', so its rooms cannot be imported. Some models "
            "speak a protocol whose map support has not been built upstream yet — "
            "the vacuum still maps normally in its own app, Home Assistant just has "
            "no way to ask it for that map. Nothing is wrong with your setup and "
            "there is no need to report this; room features will start working if "
            "and when Home Assistant adds map support for your model."
        )
    if reason == "service_call_failed":
        return (
            f"Asking '{vacuum_entity_id}' for its maps failed. If the vacuum is "
            "online and the problem persists, please report it with diagnostics."
        )

    # PRESENT BUT CARRYING NOTHING (issue #68) — the cause the tail below could not
    # name, and the one a reduced-transport device actually hits.
    #
    # A C20 owner with ONE map and every room named in the app was told to "complete a
    # mapping run" (he had) and that a multi-map vacuum needs its map-selector entity
    # (he has one map, and the entity exists). Neither sentence was about him. The
    # entity had resolved and was simply reporting `unavailable`, which the diagnostics
    # self-check already stated in plain words — we knew, and said something else at
    # the point of failure.
    #
    # Read through the SAME source `rooms/room_discovery.py::get_active_map_id` reads,
    # so the two cannot disagree about which entity this is: the resolved
    # `entities.active_map`, not the derived guess.
    _active_map_entity = (config.get("entities") or {}).get("active_map")
    _ams = hass.states.get(_active_map_entity) if _active_map_entity else None
    if _ams is not None and is_blank_state(_ams.state):
        return (
            f"'{vacuum_entity_id}' has an active-map entity ({_active_map_entity}) but "
            f"it is reporting '{_ams.state}', so there is no map id to import from. "
            "Nothing is wrong with your rooms or your map — the vacuum can be fully "
            "mapped in its own app and this will still happen, because it is the Home "
            "Assistant integration that is not delivering the map data. Some models "
            "never send it at all; others only send it over one of the transports "
            "that integration supports, and go quiet on the other. Please do NOT "
            "point this role at a map CAMERA: a camera's state is a timestamp, not a "
            "map id, and Vacuum Agent will refuse it. If other values from this "
            "vacuum (battery, dock status) are arriving normally, that is the "
            "signature — the scalar half works and the map half does not."
        )

    # REFUSED, NOT ABSENT ([MAP-ANCHOR-1] / ISSUE #60, reported via ISSUE #85). The
    # entity resolved and is reporting something, the maps enumerated, and the two do
    # not match — so the resolver refused the value rather than guess which map was
    # meant. It already logs precisely that, naming both sides; this screen did not,
    # and sent the user to the fall-through below instead: complete a mapping run
    # (they have) and you may need a map-selector entity (they have one). Those are
    # the same two wrong sentences ISSUE #55 and ISSUE #68 were each filed about, for
    # a third cause.
    #
    # Read through `refused_active_map_value`, which shares its comparison with the
    # resolver — a message derived from a different source than the decision it
    # describes can be wrong about its own cause.
    _refused = refused_active_map_value(hass, vacuum_entity_id, config)
    if _refused is not None:
        _bad_value, _known_ids = _refused
        return (
            f"'{vacuum_entity_id}' has a map entity ({_active_map_entity}) reporting "
            f"'{_bad_value}', which is not one of the maps this vacuum reports "
            f"({', '.join(sorted(_known_ids))}). Vacuum Agent will not guess which map "
            "was meant, so nothing was imported — your rooms and your map are fine. "
            "The usual cause is that this role points at the wrong entity: a map "
            "CAMERA reports a timestamp rather than a map id, and that is what this "
            "looks like. You can repoint the role in the System tab. If it already IS "
            "the map selector, then the names it offers and the names the vacuum "
            "reports for its maps have diverged — that is worth reporting with "
            "diagnostics attached, and this message is the useful half of the report."
        )

    # Refresh succeeded (or was a no-op) and we still have no anchor. Either the
    # device reports several maps with no selector to say which is active, or it
    # has not finished mapping yet.
    return (
        f"No map could be identified for '{vacuum_entity_id}'. Make sure it has "
        f"completed a mapping run with rooms set up in the {app}, then try again. "
        "If this vacuum reports more than one map, Vacuum Agent needs its "
        "map-selector entity to know which is active — some Home Assistant "
        "versions no longer create that entity, in which case please report this "
        "with diagnostics attached."
    )


async def import_active_map(
    hass: HomeAssistant,
    vacuum_entity_id: str,
) -> dict[str, Any]:
    """Import the currently active map for a managed vacuum.

    Upstream constraint: only the map that is currently active on the device
    can be imported.  This is a hard limitation of the upstream cloud API —
    there is no way to query historical or alternate maps.

    Idempotent — returns ``"already_done"`` if that exact map_id is already
    known and has rooms.  If the map exists but has no rooms (empty bucket),
    the import runs again so the user can recover from a partial state.
    """
    manager = _get_manager(hass)
    if manager is None:
        return _result("error", "Integration manager not available.")

    if vacuum_entity_id not in manager.data.get("vacuums", {}):
        return _result(
            "blocked",
            f"Vacuum '{vacuum_entity_id}' is not yet managed — add it first.",
            data={"vacuum_entity_id": vacuum_entity_id},
            next_actions=["add_vacuum"],
        )

    # ISSUE #46: FETCH THE ROOM LIST FIRST. This refresh used to sit BELOW the
    # map-id gate, so the cache that can identify the map was populated only
    # after the check that needs it. A Roborock on HA 2026.7 — where
    # core#173282 means the map-selector entity is never created — hit the gate
    # with an empty cache and was refused at "no map detected", even though its
    # rooms decoded perfectly. The single-map fallback inside
    # discover_rooms_for_vacuum could never help either: nothing reached it.
    #
    # Safe to hoist: it is a no-op for attribute brands (Eufy) by its own first
    # branch, and it does not depend on map_id.
    from ..rooms.source_refresh import async_refresh_room_source
    refresh = await async_refresh_room_source(hass, vacuum_entity_id)

    map_id = get_active_map_id(hass, vacuum_entity_id)
    if not map_id:
        return _result(
            "blocked",
            _no_map_message(hass, vacuum_entity_id, refresh),
            data={
                "vacuum_entity_id": vacuum_entity_id,
                # The reason the refresh gave, so a support capture says whether
                # the device was asleep, the adapter misdeclared, or the map is
                # genuinely ambiguous — instead of one message for all three.
                "room_source_refresh": refresh,
            },
        )

    existing_maps = manager.data.get("maps", {}).get(vacuum_entity_id, {})
    existing_rooms = existing_maps.get(str(map_id), {}).get("rooms", {})

    # ISSUE #70 — THIS GATE MADE "ADD ROOM" A NO-OP, and the bug was its POSITION.
    #
    # It used to return `already_done` for ANY map holding rooms, thirty lines above the
    # only `save_managed_rooms` call below. A map reports a NEWLY DISCOVERED room only
    # when it already holds configured rooms, by construction (`compute_room_drift`
    # subtracts the configured set), so in the one scenario adoption exists for, this
    # always fired. Pressing Add room produced "already imported (N rooms)" and the row
    # stayed. Confirmed on a live install.
    #
    # Discovery therefore has to run FIRST, so the question can be "is there anything
    # here I do not already manage" rather than "does this map have rooms".
    rooms = discover_rooms_for_vacuum(
        hass,
        vacuum_entity_id=vacuum_entity_id,
        map_id=map_id,
    )
    if not rooms:
        # ISSUE #70 follow-up, and the existing suite is what caught it. Moving discovery
        # above the gate put this refusal in front of an ALREADY-IMPORTED map for the
        # first time: a vacuum that is asleep, mid-restart or simply not reporting
        # segments right now would turn a settled map's "already imported" into "no rooms
        # detected — complete a mapping run", which is both alarming and false.
        #
        # An imported map answers from what it HOLDS when the device is saying nothing.
        # Only a map with nothing stored is genuinely blocked.
        if existing_rooms:
            return _result(
                "already_done",
                f"Map '{map_id}' is already imported ({len(existing_rooms)} rooms).",
                data={
                    "vacuum_entity_id": vacuum_entity_id,
                    "map_id": map_id,
                    "room_count": len(existing_rooms),
                },
                next_actions=["configure_rooms"],
            )
        return _result(
            "blocked",
            (
                f"No rooms detected for '{vacuum_entity_id}' on map '{map_id}'. "
                "Ensure the vacuum has completed a mapping run and room "
                "segmentation is configured in your vacuum app, then try again."
            ),
            data={"vacuum_entity_id": vacuum_entity_id, "map_id": map_id},
        )

    # Cache the raw discovery result so repair flows and services can reference it without re-querying.
    manager.data.setdefault("discovery", {})
    manager.data["discovery"].setdefault(vacuum_entity_id, {})[str(map_id)] = {
        "vacuum_entity_id": vacuum_entity_id,
        "active_map_id": map_id,
        "room_count": len(rooms),
        "rooms": rooms,
    }

    # ISSUE #70 — the relocated gate. `already_done` still means what it said: this map
    # is imported and the vacuum is reporting nothing we do not already hold.
    #
    # Rejected ids are subtracted, or a phantom the user dismissed would reopen the map
    # for adoption on every press and re-adopt the thing they rejected.
    from ..setup.drift import rejected_room_ids_for   # local: import cycle

    _managed_ids = {str(rid) for rid in existing_rooms}
    _rejected_ids = {
        str(rid) for rid in rejected_room_ids_for(
            manager, vacuum_entity_id, map_id=str(map_id), include_unscoped=False,
        )
    }
    _adopt_ids = {
        str(r["room_id"]) for r in rooms
        if str(r["room_id"]) not in _managed_ids
        and str(r["room_id"]) not in _rejected_ids
    }

    if existing_rooms and not _adopt_ids:
        room_count = len(existing_rooms)
        return _result(
            "already_done",
            f"Map '{map_id}' is already imported ({room_count} rooms).",
            data={
                "vacuum_entity_id": vacuum_entity_id,
                "map_id": map_id,
                "room_count": room_count,
            },
            next_actions=["configure_rooms"],
        )

    # Import every discovered room with hardwood defaults; the user sets per-room
    # floor type via the panel's room editor after import.
    #
    # `adopted_room_ids` carries the ids this call is approving. On a FIRST import it is
    # every room and the flag is redundant (is_first_import already approves them); on an
    # adoption it is the only way a new room arrives enabled AND configured, because a
    # re-sync approves nothing new by design (R14/C60) and would otherwise store the room
    # invisibly — no entities, and still listed as newly discovered.
    manager.save_managed_rooms(
        vacuum_entity_id=vacuum_entity_id,
        map_id=map_id,
        enabled_room_ids=None,
        floor_types={},
        adopted_room_ids=_adopt_ids or None,
    )

    await manager.async_save()

    room_count = len(rooms)
    _LOGGER.debug(
        "eufy_vacuum: imported map %s for %s — %d rooms",
        map_id,
        vacuum_entity_id,
        room_count,
    )

    return _result(
        "success",
        f"Map '{map_id}' imported with {room_count} rooms.",
        data={
            "vacuum_entity_id": vacuum_entity_id,
            "map_id": map_id,
            "room_count": room_count,
            "rooms": [
                {"room_id": r["room_id"], "name": r["name"]}
                for r in rooms
            ],
        },
        next_actions=["configure_rooms"],
    )
