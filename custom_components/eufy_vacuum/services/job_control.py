"""Job control services — start / pause / resume / cancel / clear / inspect.

Twelve services covering the active-job lifecycle:
- get_start_status: pre-start readiness
- start_selected_rooms: start the queued job
- start_run_profile: apply + start a saved profile
- start_zone_clean: ad-hoc free-form zone clean (fire-and-forget, no job tracking)
- pause_active_job / resume_active_job / cancel_active_job: lifecycle controls
- clear_active_job: clear local state without device interaction
- get_active_job / get_job_progress_snapshot / get_job_control_state /
  get_lifecycle_state: read-only inspection

cancel_active_job fires EVENT_JOB_FINISHED when the cancel actually
finalizes a job — plus EVENT_RUN_INCOMPLETE when that cancel stranded
rooms (so an automation's retry_missed_rooms trigger fires the same as on
the finalize_learning_job service path); the other lifecycle controls
don't fire those events themselves (the lifecycle listener / pause-timeout
listener / path-blocker listener own those firings).
"""

# System invariants that bind in this file. Declared and explained elsewhere
# (docs/dev/00b-invariants.md); `scripts/doc_anchor.py --show <TOKEN>` from here.
# The findings under each are the FAILURES THAT PRODUCED the rule -- history, with
# the packet that OWNS them. They are not a to-do list; see OPEN-FIX-CHECKLIST.
#
# A packet id here is the ledger's ATTRIBUTION, not a verification that the fix
# landed in THIS file. Measured 2026-08-18 (.claude/notes/_audit_closure_claims.py):
# 35 of 60 claims name a packet whose commits -- full git footprint, not just the
# ledger's list -- never touched the file the claim sits in. Two were then read and
# both were still LIVE: DQ-Q-7 (queue_engine) and A5-PP-RP-8 (this pattern, in both
# copies). These blocks were written 2026-08-17 by transcribing the ledger, so they
# inherited its mis-attributions into source -- where prose at the site reads as
# authority. Verify before citing one as closed.
#   IN76GE4W  `dispatch/manager.py#IN76GE4W`
#       A2-JOB-4 (closed RP-022): start_zone_clean clean_times has no upper bound; the schema comment claims a
#              dispatch-side per-brand ceiling that exists only on the Roborock branch
#   INGZFYXX  `profiles/manager.py#INGZFYXX`
#       A2-JOB-7 (closed RP-031): async_save() sits after the try/except in every job_control handler — a raise after
#              dispatch leaves a running job in memory only
#   INT62M7A  `themes/services.py#INT62M7A`
#       A2-JOB-1: start_selected_rooms discards every refusal — no supports_response, no exception,
#              DEBUG log only; docs promise a response it cannot return
#       A2-JOB-3: clear_active_job destroys a running job's record unconditionally and returns nothing
#              — no status precondition, no supports_response, immediate persist


from __future__ import annotations

import logging

import voluptuous as vol

from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import config_validation as cv

from ..const import (
    DOMAIN,
    EVENT_JOB_FINISHED,
    EVENT_RUN_INCOMPLETE,
    SERVICE_CANCEL_ACTIVE_JOB,
    SERVICE_CLEAR_ACTIVE_JOB,
    SERVICE_GET_ACTIVE_JOB,
    SERVICE_GET_JOB_CONTROL_STATE,
    SERVICE_GET_JOB_PROGRESS_SNAPSHOT,
    SERVICE_GET_LIFECYCLE_STATE,
    SERVICE_GET_START_STATUS,
    SERVICE_GOTO,
    SERVICE_PAUSE_ACTIVE_JOB,
    SERVICE_RESUME_ACTIVE_JOB,
    SERVICE_START_RUN_PROFILE,
    SERVICE_START_SELECTED_ROOMS,
    SERVICE_START_ZONE_CLEAN,
)
from ..debug_capture import debug_traceable
from ._common import (
    JOB_CONTROL_SCHEMA,
    VACUUM_MAP_SCHEMA,
    get_manager,
    job_finished_event_payload,
    resolved_call_data,
    run_incomplete_event_payload,
)

_LOGGER = logging.getLogger(__name__)


SERVICES = (
    SERVICE_GET_START_STATUS,
    SERVICE_START_SELECTED_ROOMS,
    SERVICE_START_ZONE_CLEAN,
    SERVICE_START_RUN_PROFILE,
    SERVICE_PAUSE_ACTIVE_JOB,
    SERVICE_RESUME_ACTIVE_JOB,
    SERVICE_CANCEL_ACTIVE_JOB,
    SERVICE_CLEAR_ACTIVE_JOB,
    SERVICE_GET_ACTIVE_JOB,
    SERVICE_GET_JOB_PROGRESS_SNAPSHOT,
    SERVICE_GET_JOB_CONTROL_STATE,
    SERVICE_GET_LIFECYCLE_STATE,
)


_START_SELECTED_ROOMS_SCHEMA = vol.Schema(
    {
        vol.Required("vacuum_entity_id"): cv.entity_id,
        vol.Optional("map_id"): cv.string,
        vol.Optional("confirm_reduced_run"): cv.boolean,
        vol.Optional("confirm_token"): cv.string,
        vol.Optional("path_block_action"): vol.In(
            ["event_only", "pause_and_event", "cancel_and_event"]
        ),
        vol.Optional("pause_timeout_minutes_override"): vol.All(
            vol.Coerce(int), vol.Range(min=0)
        ),
        # Opt-in strict room order (sequenced per-room dispatch) for brands that
        # otherwise path-optimize and ignore the order. No-op for order-honoring
        # brands.
        vol.Optional("strict_order"): cv.boolean,
        # anchor-sibling of start_run_profile's own copy below: a field added to one and not
        # the other is reachable from the direct service and silently dropped from a profile,
        # which is exactly what ISSUE #50 was.
        vol.Optional("global_settings"): vol.Schema({cv.string: cv.string}),
        # PER-PHASE overrides, keyed by phase index. A SIBLING of global_settings rather
        # than a replacement for it: the flat form shipped first and stays valid, a phase
        # with no entry inherits it, and no caller has to spell out a full set per phase.
        # Keys arrive as strings over the bus and are normalised to int once, in
        # dispatch/manager.py::remember_run_global_request.
        vol.Optional("global_settings_by_phase"): vol.Schema(
            {cv.string: vol.Schema({cv.string: cv.string})}
        ),
    }
)

_START_RUN_PROFILE_SCHEMA = vol.Schema(
    {
        vol.Required("vacuum_entity_id"): cv.entity_id,
        vol.Optional("map_id"): cv.string,
        vol.Required("profile_id"): cv.string,
        vol.Optional("confirm_reduced_run"): cv.boolean,
        vol.Optional("confirm_token"): cv.string,
        vol.Optional("path_block_action"): vol.In(
            ["event_only", "pause_and_event", "cancel_and_event"]
        ),
        vol.Optional("pause_timeout_minutes_override"): vol.All(
            vol.Coerce(int), vol.Range(min=0)
        ),
        # ISSUE #50: mirrors _START_SELECTED_ROOMS_SCHEMA above. Omitting it here made
        # strict order unreachable from a profile, so a saved profile's room order was
        # silently dropped on a path-optimizing brand. Absent -> the profile's own saved
        # flag decides; passing it explicitly overrides the profile either way.
        vol.Optional("strict_order"): cv.boolean,
        # Mirrors _START_SELECTED_ROOMS_SCHEMA (same reason as strict_order above).
        vol.Optional("global_settings"): vol.Schema({cv.string: cv.string}),
        vol.Optional("global_settings_by_phase"): vol.Schema(
            {cv.string: vol.Schema({cv.string: cv.string})}
        ),
    }
)

# A zone rectangle: exactly four floats [x0, y0, x1, y1], normalized (0-1) to the
# live-map image with a top-left origin. Values aren't hard-range-clamped here —
# a drag to the image edge can land slightly outside, and the provider clamps.
_ZONE_RECT_SCHEMA = vol.All([vol.Coerce(float)], vol.Length(min=4, max=4))

_GOTO_SCHEMA = vol.Schema(
    {
        vol.Required("vacuum_entity_id"): cv.entity_id,
        # Optional + auto-resolved; NOT forwarded (the provider cruises on its own map).
        vol.Optional("map_id"): cv.string,
        # Normalized [nx, ny], 0..1 of the live-map image (top-left origin) — the same
        # frame the card renders and the user taps. Converted to device-mm at dispatch.
        vol.Required("point"): vol.All(
            [vol.All(vol.Coerce(float), vol.Range(min=0.0, max=1.0))],
            vol.Length(min=2, max=2),
        ),
    }
)

_START_ZONE_CLEAN_SCHEMA = vol.Schema(
    {
        vol.Required("vacuum_entity_id"): cv.entity_id,
        # Optional + auto-resolved by resolved_call_data, but intentionally not
        # forwarded to the device (the provider uses its current map).
        vol.Optional("map_id"): cv.string,
        vol.Required("zones"): vol.All(
            cv.ensure_list, [_ZONE_RECT_SCHEMA], vol.Length(min=1)
        ),
        # anchor: RNGSVFKN  clean_times is deliberately UNBOUNDED in three schemas --
        # the replica set. If one ever gains a max, the others are wrong.
        # No fixed upper bound — the real per-brand ceiling is enforced against the
        # adapter's zone-repeat capability at dispatch (core.manager zone path),
        # since the schema can't see which vacuum/adapter the call targets. Matches
        # the other clean_times schemas (mapping_services uses Range(min=1)).
        vol.Optional("clean_times", default=1): vol.All(
            vol.Coerce(int), vol.Range(min=1)
        ),
        # Native per-clean settings (canonical token per key, e.g. {suction: strong,
        # water: moist}). The adapter's zone.params maps each to its device wire code;
        # brands/keys without a mapping are ignored at dispatch. Optional — omitted keys
        # keep the device's saved setting.
        vol.Optional("settings"): vol.Schema({cv.string: cv.string}),
    }
)


async def _handle_get_start_status(hass: HomeAssistant, call: ServiceCall) -> dict:
    """Check if start is allowed.

    Must NOT use async_add_executor_job — get_start_status calls
    hass.bus.async_fire internally (via _build_effective_start_plan →
    _maybe_roll_current_room_by_timing) and must stay on the event loop.
    """
    payload = get_manager(hass).get_start_status(**resolved_call_data(hass, call))
    _LOGGER.debug("get_start_status complete: %s", payload)
    return payload


async def _handle_start_selected_rooms(hass: HomeAssistant, call: ServiceCall) -> dict:
    """Start cleaning selected rooms.

    RP-031/CARD-1 (FE-ERR-1): the manager already returns a structured
    {started: False, reason, message, ...} payload on every blocked path (a
    TOCTOU refusal at the ACTUAL dispatch can differ from get_start_status's
    earlier pre-check) — this handler used to discard it and return None, so
    the service carried no supports_response and a refused start rendered
    identically to a started one to any caller, card or automation. Returning
    the payload (and registering supports_response=True below) makes that
    distinguishable; success continues to raise nothing, same as before.
    """
    try:
        payload = await get_manager(hass).start_selected_rooms(**resolved_call_data(hass, call))
    except Exception as err:
        raise HomeAssistantError(f"Failed to start cleaning: {err}") from err
    _LOGGER.debug("start_selected_rooms complete: %s", payload)
    await get_manager(hass).async_save()
    return payload


async def _handle_start_run_profile(hass: HomeAssistant, call: ServiceCall) -> dict:
    """Apply and start one saved run profile."""
    try:
        payload = await get_manager(hass).start_run_profile(**resolved_call_data(hass, call))
    except Exception as err:
        raise HomeAssistantError(f"Failed to start run profile: {err}") from err
    _LOGGER.debug("start_run_profile complete: %s", payload)
    await get_manager(hass).async_save()
    return payload


#: RP-010/RF-06 (IN5TNKMD) (JOB-2): a zone clean must not stack a second dispatch on a job
#: already in flight, but it must NOT newly acquire the room-queue readiness gates
#: (no_target_map, onboarding, all_selected_rooms_blocked) that its own zones-based
#: dispatch never depended on.
#:
#: This was a whitelist of get_start_status REASON STRINGS, and it did not work.
#: Those strings answer "may the user start a room clean?", and the very first
#: thing start_selected_rooms does after dispatching is CLEAR the room selection —
#: so during a run the reason is `no_rooms_selected`, not `active_job_running`, and
#: this guard let the second dispatch straight through to a moving robot. The
#: parametrized test could not see it: it MagicMocked get_start_status and fed the
#: four strings in from a hand-copied list, so fixture and implementation agreed
#: with each other and neither was ever checked against the real producer.
#:
#: The in-flight question now has its own answer:
#: `EufyVacuumManager.get_job_inflight_state`. Ask a question, don't parse a
#: sentence written for a human.


async def _handle_start_zone_clean(hass: HomeAssistant, call: ServiceCall) -> dict:
    """Dispatch an ad-hoc free-form zone clean (draw a box on the live map → clean).

    Fire-and-forget: it carries no room ids and does NOT touch the job/queue/
    learning store, so there is no async_save() — nothing was persisted.

    RP-010/RF-06: previously bypassed every lifecycle gate, so it could stack a
    second dispatch on top of a job already in flight. Consults
    get_start_status's blocker evaluation first and refuses (Q9-shaped
    structured response, not a raised exception — this is the
    operational/automation-common class) when a job is already running,
    paused, or being serviced. Otherwise the documented no-tracking,
    fire-and-forget semantics are unchanged.
    """
    resolved = resolved_call_data(hass, call)
    inflight = get_manager(hass).get_job_inflight_state(
        vacuum_entity_id=resolved.get("vacuum_entity_id"),
        map_id=resolved.get("map_id"),
    )
    if inflight.get("in_flight"):
        return {
            "success": False,
            "reason": "job_in_progress",
            "start_status_reason": inflight.get("reason"),
            "message": inflight.get("message"),
        }

    try:
        payload = await get_manager(hass).dispatch_zone_clean(**resolved)
    except Exception as err:
        raise HomeAssistantError(f"Failed to start zone clean: {err}") from err
    _LOGGER.debug("start_zone_clean complete: %s", payload)
    return payload


async def _handle_goto(hass: HomeAssistant, call: ServiceCall) -> dict:
    """Cruise the robot to one tapped point (normalized [nx, ny] on the live map).

    Navigation, NOT a clean: it carries no room ids and does not touch the job/queue/
    learning store (no async_save). Deliberately does NOT consult the in-flight gate the
    way start_zone_clean does — a go-to is a positioning command a user reasonably issues
    at any time (including to reposition mid-idle); the device arbitrates against its own
    state. dispatch_goto converts the normalized point to device-mm via the live map's
    affine and REFUSES if that can't be validated.
    """
    resolved = resolved_call_data(hass, call)
    try:
        payload = await get_manager(hass).dispatch_goto(**resolved)
    except Exception as err:
        raise HomeAssistantError(f"Failed to send go-to: {err}") from err
    _LOGGER.debug("goto complete: %s", payload)
    return payload


async def _handle_pause_active_job(hass: HomeAssistant, call: ServiceCall) -> dict:
    """Pause one tracked active job and the underlying vacuum."""
    try:
        payload = await get_manager(hass).async_pause_active_job(**resolved_call_data(hass, call))
    except Exception as err:
        raise HomeAssistantError(f"Failed to pause job: {err}") from err
    _LOGGER.debug("pause_active_job complete: %s", payload)
    await get_manager(hass).async_save()
    return payload


async def _handle_resume_active_job(hass: HomeAssistant, call: ServiceCall) -> dict:
    """Resume one tracked paused job and the underlying vacuum."""
    try:
        payload = await get_manager(hass).async_resume_active_job(**resolved_call_data(hass, call))
    except Exception as err:
        raise HomeAssistantError(f"Failed to resume job: {err}") from err
    _LOGGER.debug("resume_active_job complete: %s", payload)
    await get_manager(hass).async_save()
    return payload


async def _handle_cancel_active_job(hass: HomeAssistant, call: ServiceCall) -> dict:
    """Cancel one tracked job, return the vacuum to base, and finalize it."""
    resolved = resolved_call_data(hass, call)
    try:
        payload = await get_manager(hass).async_cancel_active_job(**resolved)
    except Exception as err:
        raise HomeAssistantError(f"Failed to cancel job: {err}") from err
    if payload.get("cancelled"):
        hass.bus.async_fire(
            EVENT_JOB_FINISHED,
            job_finished_event_payload(
                vacuum_entity_id=resolved.get("vacuum_entity_id"),
                map_id=resolved.get("map_id"),
                result=payload.get("finalize_result"),
            ),
        )
        # If the cancel stranded rooms, fire EVENT_RUN_INCOMPLETE too so an
        # automation's retry_missed_rooms trigger fires just as it does on the
        # finalize_learning_job service path.
        run_incomplete = run_incomplete_event_payload(
            vacuum_entity_id=resolved.get("vacuum_entity_id"),
            result=payload.get("finalize_result"),
        )
        if run_incomplete is not None:
            hass.bus.async_fire(EVENT_RUN_INCOMPLETE, run_incomplete)
    _LOGGER.debug("cancel_active_job complete: %s", payload)
    await get_manager(hass).async_save()
    return payload


async def _handle_clear_active_job(hass: HomeAssistant, call: ServiceCall) -> None:
    """Clear active job state."""
    try:
        payload = get_manager(hass).clear_active_job(**resolved_call_data(hass, call))
    except Exception as err:
        raise HomeAssistantError(f"Failed to clear active job: {err}") from err
    _LOGGER.debug("clear_active_job complete: %s", payload)
    await get_manager(hass).async_save()


async def _handle_get_active_job(hass: HomeAssistant, call: ServiceCall) -> dict:
    """Get current active job state."""
    payload = get_manager(hass).get_active_job(**resolved_call_data(hass, call))
    _LOGGER.debug("get_active_job complete: %s", payload)
    return payload


async def _handle_get_job_progress_snapshot(hass: HomeAssistant, call: ServiceCall) -> dict:
    """Return canonical room-job progress state for the card."""
    payload = get_manager(hass).get_job_progress_snapshot(**resolved_call_data(hass, call))
    _LOGGER.debug("get_job_progress_snapshot complete: %s", payload)
    return payload


async def _handle_get_job_control_state(hass: HomeAssistant, call: ServiceCall) -> dict:
    """Return card-facing action state for one vacuum/map.

    SNAP-2: get_job_control_state takes its progress snapshot as a caller-supplied
    argument (no more internal recompute) — this is the standalone-service caller, so it
    composes that snapshot itself, once, same as get_dashboard_snapshot does.
    """
    manager = get_manager(hass)
    data = resolved_call_data(hass, call)
    progress = manager.get_job_progress_snapshot(**data)
    payload = manager.get_job_control_state(**data, progress=progress)
    _LOGGER.debug("get_job_control_state complete: %s", payload)
    return payload


async def _handle_get_lifecycle_state(hass: HomeAssistant, call: ServiceCall) -> dict:
    """Get lifecycle state for vacuum."""
    payload = get_manager(hass).get_lifecycle_state(**resolved_call_data(hass, call))
    _LOGGER.debug("get_lifecycle_state complete: %s", payload)
    return payload


def register(hass: HomeAssistant) -> None:
    """Register job-control services."""

    async def get_start_status(call: ServiceCall) -> dict:
        return await _handle_get_start_status(hass, call)

    @debug_traceable(SERVICE_START_SELECTED_ROOMS)
    async def start_selected_rooms(call: ServiceCall) -> dict:
        return await _handle_start_selected_rooms(hass, call)

    async def start_run_profile(call: ServiceCall) -> dict:
        return await _handle_start_run_profile(hass, call)

    @debug_traceable(SERVICE_START_ZONE_CLEAN)
    async def start_zone_clean(call: ServiceCall) -> dict:
        return await _handle_start_zone_clean(hass, call)

    @debug_traceable(SERVICE_GOTO)
    async def goto(call: ServiceCall) -> dict:
        return await _handle_goto(hass, call)

    async def pause_active_job(call: ServiceCall) -> dict:
        return await _handle_pause_active_job(hass, call)

    async def resume_active_job(call: ServiceCall) -> dict:
        return await _handle_resume_active_job(hass, call)

    async def cancel_active_job(call: ServiceCall) -> dict:
        return await _handle_cancel_active_job(hass, call)

    async def clear_active_job(call: ServiceCall) -> None:
        await _handle_clear_active_job(hass, call)

    async def get_active_job(call: ServiceCall) -> dict:
        return await _handle_get_active_job(hass, call)

    async def get_job_progress_snapshot(call: ServiceCall) -> dict:
        return await _handle_get_job_progress_snapshot(hass, call)

    async def get_job_control_state(call: ServiceCall) -> dict:
        return await _handle_get_job_control_state(hass, call)

    async def get_lifecycle_state(call: ServiceCall) -> dict:
        return await _handle_get_lifecycle_state(hass, call)

    hass.services.async_register(
        DOMAIN, SERVICE_GET_START_STATUS, get_start_status,
        schema=VACUUM_MAP_SCHEMA, supports_response=True,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_START_SELECTED_ROOMS, start_selected_rooms,
        schema=_START_SELECTED_ROOMS_SCHEMA, supports_response=True,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_START_RUN_PROFILE, start_run_profile,
        schema=_START_RUN_PROFILE_SCHEMA, supports_response=True,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_START_ZONE_CLEAN, start_zone_clean,
        schema=_START_ZONE_CLEAN_SCHEMA, supports_response=True,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_GOTO, goto,
        schema=_GOTO_SCHEMA, supports_response=True,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_PAUSE_ACTIVE_JOB, pause_active_job,
        schema=JOB_CONTROL_SCHEMA, supports_response=True,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_RESUME_ACTIVE_JOB, resume_active_job,
        schema=JOB_CONTROL_SCHEMA, supports_response=True,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_CANCEL_ACTIVE_JOB, cancel_active_job,
        schema=JOB_CONTROL_SCHEMA, supports_response=True,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_CLEAR_ACTIVE_JOB, clear_active_job,
        schema=VACUUM_MAP_SCHEMA,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_GET_ACTIVE_JOB, get_active_job,
        schema=VACUUM_MAP_SCHEMA, supports_response=True,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_GET_JOB_PROGRESS_SNAPSHOT, get_job_progress_snapshot,
        schema=VACUUM_MAP_SCHEMA, supports_response=True,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_GET_JOB_CONTROL_STATE, get_job_control_state,
        schema=VACUUM_MAP_SCHEMA, supports_response=True,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_GET_LIFECYCLE_STATE, get_lifecycle_state,
        schema=VACUUM_MAP_SCHEMA, supports_response=True,
    )
