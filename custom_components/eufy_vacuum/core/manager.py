"""Central orchestrator for the eufy_vacuum integration, managing vacuum state, room configuration, job control, queue building, map management, and all service handlers."""

# ---------------------------------------------------------------------------
# System invariants that bind in this file. Each is DECLARED and explained
# elsewhere (docs/dev/00b-invariants.md indexes them); these are references, so
# `python scripts/doc_anchor.py --show <TOKEN>` reaches the rule from here.
#
#   IN40W49E  `profiles/room_profiles.py#IN40W49E`  core holds no brand's
#             vocabulary. The startup backfill and setup_progress migration
#             hard-code Eufy words; the capability projection in
#             get_dashboard_snapshot still defaults five adapter-config reads to
#             Eufy's answers (passes_max 2, zone_max 10, supports_* True).
#   IN76GE4W  `dispatch/manager.py#IN76GE4W`  a declared limit is enforced by
#             declaration, not by branch — zone_max/zone_bounds are surfaced here
#             and enforced at dispatch; the card is not a gate.
#   IN2QDNB3  `learning/history_store.py#IN2QDNB3`  read is tri-state. The
#             room-history preload must not write {} when its rebuild throws, and
#             must not replace the subtree across an executor await.
#   INFJXSM4  `listeners/path_blockers.py#INFJXSM4`  an unreadable signal is
#             indeterminate — mop_active must not collapse "tank unreadable" to a
#             definite False in the snapshot.
#   IN5BRA39  `learning/manager.py#IN5BRA39`  a refusal is not a success — the
#             snapshot reads the exactly-once finalize claim rather than inferring
#             from status across the finalize await.
#   INGZFYXX  `profiles/manager.py#INGZFYXX`  resolve and authorize before
#             mutating — start_selected_rooms' global pre-calls run after live id
#             resolution, and are still not transactional (see DQ-ACT-6 below).
#   INYA5T84  `adapters/config_schema.py#INYA5T84`  a config is validated by the
#             same walk the tests use — refresh_vacuum_capabilities must reproduce
#             startup's detection inputs, not a narrower set.
#   IN11T0FS  `profiles/room_profiles.py#IN11T0FS`
#       A5-FACADE-4: save_user_room_profile facade silently overwrites the existing 'user_1' profile when
#              profile_name is omitted, while its sibling mints a unique id
#   IN1FX8EH  `themes/preloaded.py#IN1FX8EH`
#       A1-INIT-3: Startup re-seed of the bundled theme library resurrects themes the user deleted, and
#              re-points default_theme_id
#   INJW5J2A  `learning/history_store.py#INJW5J2A`
#       A3-SNAP-2: get_dashboard_snapshot composes get_job_progress_snapshot TWICE, so job_progress and
#              job_control in the same payload can describe different rooms — and every side effect
#              in the progress composer fires twice per card poll
# ---------------------------------------------------------------------------

from __future__ import annotations
from ..profiles.room_profiles import (
    default_setting_values,
    may_wet_floor,
    resolve_axis,
)

import asyncio
from datetime import datetime
import functools
import hashlib
import logging
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er

from ..adapters.entity_resolve import sweep_siblings, tokens_owned_elsewhere
from .capabilities import FROM_DERIVED
from ..adapters.registry import (
    adapter_honors_clean_order,
    get_adapter_config as _get_adapter_config,
)
from .charging import (
    get_battery_level as _get_battery_level_impl,
    is_charging as _is_charging_impl,
    is_low_battery_return_state as _is_low_battery_return_state_impl,
)
from ..const import (
    DATA_ERROR_TRACKER,
    DATA_LEARNING,
    DOMAIN,
    EVENT_ROOM_FINISHED,
    EVENT_ROOM_STARTED,
    EVENT_STALL_DETECTED,
    HA_ACTIVE_VACUUM_STATES,
)
from ..jobs import stuck_watch
from ..learning.utils import read_cleaning_area_m2
from .run_state import is_non_cleaning_vacuum_state
from ..entity_helpers import get_floor_type_label, is_blank_state, normalize_map_id
from ..jobs.job_monitor import (
    build_job_metadata_from_payload,
    build_start_blocker_from_lifecycle,
    evaluate_job_lifecycle,
)
from ..maps.map_manager import (
    ensure_map_bucket,
    get_map_bucket,
    get_vacuum_maps_summary,
    rebuild_map_bucket,
)
from ..models.models import VacuumRuntimeState
from ..queue.queue_engine import (
    build_active_job_state,
    build_queue_from_managed_rooms,
    build_room_clean_payload,
    phased_job_id_for,
)
from ..queue.dispatch_engines import get_dispatch_engine
from ..rooms.access_graph import structural_issue_key
from ..rooms.room_discovery import discover_rooms_payload
from ..rooms.room_manager import (
    _as_fit,
    _as_rotation,
    build_managed_rooms,
    build_room_selection_summary,
)
from ..timestamp_utils import parse_timestamp, utc_now_iso
from .capabilities import detect_capabilities
from .storage import EufyVacuumStorage
from ..step_types import NON_CLEANING_PHASE_TYPES, step_requires_stepped_execution


_LOGGER = logging.getLogger(__name__)

# Sentinel for optional update params where None is a MEANINGFUL value (e.g. clearing a per-room
# color override) and so can't double as "argument not provided". `is _UNSET` distinguishes the two.
_UNSET: Any = object()

# anchor: CN3AX4QG  the _PHASE_* phase-timing DEFAULTS block — brand-overridable via dispatch.phase_timing
# Sequenced (strict-order) phase re-dispatch tuning. A path-optimizing device
# (Roborock S6) finishes one room, returns to the dock + starts charging, then
# IGNORES an app_segment_clean sent at that instant — so the next room is
# dispatched from a background task that settles, then verifies the robot actually
# started and re-dispatches if not. VERIFY is the NO-PROGRESS budget: an attempt
# only gives up (and re-dispatches) after this many seconds with NO observed
# cleaning of the target room — so a slow cross-room transit just delays the start
# of confirmation instead of falsely failing the attempt, while a device that
# never reaches the room still retries promptly. It must exceed the brand's
# local-poll interval (~30s) so the signal has updated before we decide to retry
# (else we'd double-dispatch). MAX_ATTEMPTS is also the per-phase watchdog: after
# that many tries with no start, the run is left stalled (the user can Cancel Run)
# rather than silently hung. Tunable from on-device validation. These are in-core
# DEFAULTS only — a strict-order brand whose post-dock ignore-transient or per-room
# timing differs overrides any subset via its adapter's `dispatch.phase_timing`
# block (read by manager._phase_timing), so the timing stays BRAND-OWNED, not
# assumed by core. Read live (per call) so a brand that omits the block — and the
# tests — still pick up these module values.
_PHASE_SETTLE_SECONDS = 10
# A target room that IS the room the dock sits in is the worst case: the robot is
# physically parked + charging on it, and its post-dock "ignore app_segment_clean"
# transient is the longest — the flat settle above lands inside it, so the first
# dispatch is ignored and only a much-later retry catches it. Wait longer before
# the first dispatch for a dock-room phase so the transient has passed and the
# segment-clean takes on attempt 1 (the normal retry stays as the backstop if this
# is still too short). Tunable from on-device validation.
_PHASE_DOCK_SETTLE_SECONDS = 45
_PHASE_VERIFY_SECONDS = 90
_PHASE_MAX_ATTEMPTS = 3
# How long the device must be observed ACTUALLY cleaning the phase's target room
# before we release the dispatch-pending guard. A single position+cleaning sample
# can catch a flicker (the live current-room signal dips in and out, and a target
# room that IS the dock reads as "current" whenever parked) — so we require this
# many CUMULATIVE seconds of cleaning-the-target (tolerating brief dips: a dip just
# doesn't add to the tally) before trusting the phase genuinely started. Must stay
# comfortably below the shortest real per-room clean time — a room that finishes in
# under this would never accumulate enough and would stall the phase. The verify
# window above must exceed this plus cross-room transit so the tally can complete
# before a retry fires. Tunable from on-device validation.
_PHASE_CONFIRM_SECONDS = 45
# How often, inside each verify window, to re-check whether the dispatched room
# actually started — polling sees success as soon as the device reaches the room,
# not only at the window's end (covers cross-room transit lag).
_PHASE_POLL_SECONDS = 5

#: The two halves of "a job is already happening here" — see
#: ``EufyVacuumManager.get_job_inflight_state``. A TRACKED run is in flight by its
#: own status regardless of the robot's posture; an UNTRACKED (app-started) run has
#: no record, so the vacuum's lifecycle is the only thing that sees it.
#:
#: ``dock_drying`` is deliberately absent: drying is not a job, and treating it as
#: one would refuse for hours after a run. ``ready`` and ``map_mismatch`` are not
#: in-flight conditions at all.
_INFLIGHT_ACTIVE_JOB_STATUSES: frozenset[str] = frozenset({"started", "paused"})
_INFLIGHT_LIFECYCLE_STATES: frozenset[str] = frozenset({
    "active_job_running",
    "mid_job_service",
    "vacuum_busy",
})
# anchor: RNRVXK51  the path-block ACTION vocabulary and its normalizer -- the replica
# set. Both the frozenset and _normalize_path_block_action below are duplicated
# byte-for-byte in jobs/active_job.py, and NOTHING discharges it: no shared import,
# no generator. Add a policy here only and active_job silently maps it to
# "event_only" -- a MUTATION-class divergence (it decides what the system DOES on a
# path block), so the copies produce different behaviour with no test failing.
# Found 2026-08-18 by _relation_hunt.py shape; see 00c-replicas.md.
_PATH_BLOCK_ACTIONS = frozenset(
    {"event_only", "pause_and_event", "cancel_and_event"}
)


def _iso_now() -> str:
    """Return current UTC timestamp in stable format."""
    return utc_now_iso()


def _safe_int(value: Any, default: int = 0) -> int:
    """Return int value safely."""
    try:
        if value in (None, "", "unknown", "unavailable"):
            return default
        return int(float(value))
    except (TypeError, ValueError):
        return default


def _safe_float(value: Any, default: float = 0.0) -> float:
    """Return float value safely."""
    try:
        if value in (None, "", "unknown", "unavailable"):
            return default
        return float(value)
    except (TypeError, ValueError):
        return default


def _normalize_path_block_action(value: Any) -> str:
    """Return a supported path-block reaction policy."""
    normalized = str(value or "").strip().lower()
    if normalized in _PATH_BLOCK_ACTIONS:
        return normalized
    return "event_only"


#: Minutes a run may sit paused before the reaper cancels it and sends the robot
#: home. 0 disables the timeout entirely.
#:
#: The default was 0 — i.e. OFF — and nothing declared otherwise, so every vacuum on
#: every install shipped with no pause safety net. That is how a paused run can sit
#: open indefinitely: the pause reaper owns it, and the pause reaper was disabled.
#: 15 matches the lowest value the UI offers.
DEFAULT_PAUSE_TIMEOUT_MINUTES = 15


def _normalize_pause_timeout_minutes(value: Any, *, fallback: int = 0) -> int:
    """Return a safe non-negative paused-job timeout in minutes.

    ``fallback`` applies only when the value is ABSENT or unparseable. An explicit
    0 is a real setting — the timeout turned off — and survives unchanged.
    """
    return max(_safe_int(value, fallback), 0)


def _display_label(value: Any) -> str | None:
    """Return a friendly title-cased label for enum-like values."""
    text = str(value or "").strip()
    if not text:
        return None
    normalized = " ".join(text.replace("_", " ").replace("-", " ").split())
    if not normalized:
        return None
    explicit = {
        "vacuum mop": "Vacuum + Mop",
        "vacuum and mop": "Vacuum + Mop",
        "by room": "By Room",
        "by time": "By Time",
        "replace soon": "Replace Soon",
        "replace now": "Replace Now",
    }
    lowered = normalized.lower()
    if lowered in explicit:
        return explicit[lowered]
    return " ".join(part.capitalize() for part in normalized.split())


# REPLICA RNJ9YQF7 -- the twin lives at planning/run_plan.py, which carries the
# reasoning. Seven functions here are byte-identical to it; a fix applied to one
# copy and not the other passes a green suite, because each copy is only ever
# self-consistent (see 00c-replicas.md, and RNF2RCXP for the 4381-test precedent).
def _profile_name_label(value: Any) -> str | None:
    """Return a friendly label for known preset names."""
    text = str(value or "").strip()
    if not text:
        return None
    normalized = text.lower()
    explicit = {
        "vacuum_quick": "Vacuum Quick",
        "vacuum_deep": "Vacuum Deep",
        "vacuum_mop_quick": "Vacuum + Mop Quick",
        "vacuum_mop_deep": "Vacuum + Mop Deep",
        "custom": "Custom",
        "user_1": "Custom",
    }
    return explicit.get(normalized) or _display_label(normalized)


def _settings_profile_display(
    *,
    room_name: Any = None,
    selected_profile_name: Any = None,
    resolved_profile_name: Any = None,
    clean_mode: Any = None,
    clean_intensity: Any = None,
    fan_speed: Any = None,
    water_level: Any = None,
    path_type: Any = None,
    clean_passes: Any = None,
    edge_mopping: Any = None,
) -> dict[str, Any]:
    """Return human-facing labels for one room/settings bundle."""
    room_label = _display_label(room_name)
    selected_profile_label = _profile_name_label(selected_profile_name)
    resolved_profile_label = _profile_name_label(resolved_profile_name)
    mode_label = _display_label(clean_mode)
    intensity_label = _display_label(clean_intensity)
    fan_label = _display_label(fan_speed)
    water_label = _display_label(water_level)
    path_label = _display_label(path_type)
    passes = max(_safe_int(clean_passes, 1), 1)
    edge_enabled = bool(edge_mopping)

    selected_normalized = str(selected_profile_name or "").strip().lower()
    resolved_normalized = str(resolved_profile_name or "").strip().lower()
    is_custom = selected_normalized in {"", "custom", "user_1"} or (
        selected_normalized != resolved_normalized
        and selected_normalized not in {"vacuum_quick", "vacuum_deep", "vacuum_mop_quick", "vacuum_mop_deep"}
    )

    if not is_custom and selected_profile_label:
        profile_label = f"{room_label} {selected_profile_label}".strip() if room_label else selected_profile_label
    else:
        profile_parts = [room_label, "Custom", mode_label]
        if passes > 1:
            profile_parts.append(f"{passes} Pass")
        profile_label = " ".join(part for part in profile_parts if part).strip() or "Custom Profile"

    subtitle_bits: list[str] = []
    for bit in (intensity_label, fan_label):
        if bit:
            subtitle_bits.append(bit)
    if water_label and str(water_label).lower() != "off":
        subtitle_bits.append(water_label)
    if path_label:
        subtitle_bits.append(path_label)
    if passes > 1:
        subtitle_bits.append(f"{passes} Passes")
    if edge_enabled:
        subtitle_bits.append("Edge Mopping")

    return {
        "profile_label": profile_label,
        "profile_subtitle": " • ".join(subtitle_bits) if subtitle_bits else None,
        "selected_profile_label": selected_profile_label,
        "resolved_profile_label": resolved_profile_label,
        "clean_mode_label": mode_label,
        "clean_intensity_label": intensity_label,
        "fan_speed_label": fan_label,
        "water_level_label": water_label,
        "path_type_label": path_label,
        "clean_passes_label": f"{passes} Pass" if passes == 1 else f"{passes} Passes",
        "edge_mopping_label": "Edge Mopping" if edge_enabled else "Edge Mopping Off",
        "is_custom_profile": is_custom,
    }


def _hours_text(value: Any) -> str | None:
    """Return a simple human-readable hours label."""
    number = _safe_float(value, -1.0)
    if number < 0:
        return None
    rounded = round(number, 1)
    if abs(rounded - round(rounded)) < 0.05:
        integer = int(round(rounded))
        return f"{integer} hour" if integer == 1 else f"{integer} hours"
    return f"{rounded:g} hours"


def _room_surface_labels(
    *,
    floor_type: Any = None,
) -> dict[str, Any]:
    """Return the room floor surface fields: the stable CODE and its label.

    INF-9. This used to emit ``floor_type_label`` ALONE — an English string built
    by ``get_floor_type_label`` ("Marble / Natural Stone") with no machine value
    beside it. On the start-plan payload that is the only floor information a
    consumer gets (``run_plan.py``'s ``room_entry`` carries no ``floor_type``),
    so an automation had to string-match English prose to branch on a floor, and
    no locale could translate it because the code it would key on never arrived.

    The label STAYS: it is the documented response-service surface, and it is the
    fallback for any consumer that meets a value this release has not keyed —
    the same contract ``message`` holds for access-graph issues (A6-AGX-4) and
    start refusals (A5-AG-2). What changes is that the code now travels with it.
    """
    floor_value = str(floor_type or "").strip().lower() or None
    return {
        "floor_type": floor_value,
        "floor_type_label": get_floor_type_label(floor_value) if floor_value else None,
    }



def _move_learning_tree(config_dir: str, old_entity_id: str, new_entity_id: str) -> bool:
    """Rename a vacuum's learning directory. Executor-only — this touches the disk.

    Returns whether anything moved. Raises on a genuine collision so the caller can
    abort the whole migration with nothing half-done.

    The directory name is the entity's OBJECT ID, matching
    ``learning/history_store.py::_vacuum_slug``. That derivation is duplicated here
    rather than imported because importing the learning store into core's init path
    to rename a directory is a heavier coupling than one lowercase split — but it IS
    a duplicate, and the two must agree.
    """
    import os

    def _slug(entity_id: str) -> str:
        return (entity_id.split(".", 1)[1] if "." in entity_id else entity_id).strip().lower()

    root = os.path.join(config_dir, "eufy_vacuum", "learning")
    old_dir = os.path.join(root, _slug(old_entity_id))
    new_dir = os.path.join(root, _slug(new_entity_id))

    if not os.path.isdir(old_dir):
        return False                      # nothing was ever learned under the old name
    if os.path.exists(new_dir):
        raise FileExistsError(
            f"{new_dir} already exists — refusing to merge two vacuums' learning trees"
        )
    os.rename(old_dir, new_dir)
    return True


class EufyVacuumManager:
    """Singleton runtime manager that owns all persistent integration state and exposes the full service API."""

    def __init__(self, hass: HomeAssistant) -> None:
        """Initialize the manager with a reference to the HA instance."""
        self.hass = hass
        self.storage = EufyVacuumStorage(hass)
        self.data: dict[str, Any] = {}
        # R2-BUG-6: False until async_initialize has actually READ the store. `data` above
        # is only a seed, and async_shutdown must never flush a seed over real on-disk
        # data — see the guard there for the failure it prevents.
        self._loaded = False
        self.runtime: dict[str, VacuumRuntimeState] = {}
        self._room_history_cache_ready: set[str] = set()
        # map_state_source cache (Wave 1): the normalized, VA-owned read of the
        # provider's OWN segmentation, keyed by vacuum_entity_id. Populated by the
        # async pre-warm (async_refresh_map_state_source) so the on-loop sync
        # snapshot never does the blocking .storage read itself. Value shape:
        # {"mtime": float|None, "map_id": str, "result": <map_source result dict>}.
        # Written by the MapSourceCoordinator pre-warm and READ on-loop by the dashboard
        # snapshot composer + the map-overlays sensor — kept here (not on the coordinator) so
        # those readers don't reach across a subsystem. The coordinator-internal caches
        # (per-room scan, live-pose geometry) live on the coordinator itself.
        self._map_state_source_cache: dict[str, dict[str, Any]] = {}
        # RP-003/INIT-1: a reloaded entry's previous manager must neither run nor
        # write. _closed gates async_save (belt-and-braces); _background_tasks /
        # _timers are generic reserved ledgers for future RF-16 packets' spawn
        # sites (see the inventory in that packet's completion report) — the two
        # spawn sites THIS packet covers (phase_runner's dock pollers, external_run's
        # grace timers) are ledgered on their own owning subsystem instead, per the
        # bundled-subsystem pattern, and exposed via cancel_all()/cancel_timers().
        self._closed = False
        self._background_tasks: set[asyncio.Task] = set()
        self._timers: set = set()

    # anchor: INT79PB7  everything spawned joins a ledger; teardown is DERIVED, not parallel
    async def async_shutdown(self) -> dict[str, int]:
        """Tear down loop-lifetime work on unload so a reloaded entry's previous
        manager can neither run nor write. Idempotent — a second call is a no-op.
        """
        if self._closed:
            return {"timers_cancelled": 0, "tasks_cancelled": 0}
        # DRAFT-5: async_save_delayed() may have a debounced write still pending on
        # HA's Store — Store's own final-write listener only guards a FULL HASS
        # shutdown (EVENT_HOMEASSISTANT_FINAL_WRITE), not an integration unload/reload.
        # Flush directly via storage (not self.async_save(), which is gated on
        # _closed) so an in-flight debounce window is never silently dropped here.
        #
        # R2-BUG-6: NEVER flush a store we never read. __init__ seeds self.data = {}
        # (:312) and async_initialize only replaces it with the real store at :405, while
        # __init__.py registers this via entry.async_on_unload BEFORE awaiting
        # async_initialize — deliberately, so a mid-setup failure still tears down.
        #
        # So if async_load() (or anything before it) raises, HA runs this callback with
        # self.data still the empty seed, and an unguarded flush writes {} over the user's
        # ENTIRE store: every managed room, map, learned profile and theme. Silent, total,
        # and triggered by an unrelated setup failure.
        #
        # The guard is _loaded, not `data is truthy` — a genuinely empty store on a fresh
        # install is a legitimate thing to flush, and hasattr() is no guard at all here
        # because the attribute always exists.
        if self._loaded:
            await self.storage.async_save(self.data)
        self._closed = True

        cancelled_tasks: list[asyncio.Task] = []
        if hasattr(self, "phase_runner"):
            cancelled_tasks.extend(self.phase_runner.cancel_all())
        timers_cancelled = 0
        if hasattr(self, "external_run"):
            timers_cancelled += self.external_run.cancel_timers()

        for task in list(self._background_tasks):
            task.cancel()
            cancelled_tasks.append(task)
        self._background_tasks.clear()

        for cancel in list(self._timers):
            try:
                cancel()
            except Exception:  # pragma: no cover - defensive
                _LOGGER.debug("async_shutdown: a timer cancel raised", exc_info=True)
        timers_cancelled += len(self._timers)
        self._timers.clear()

        if cancelled_tasks:
            await asyncio.gather(*cancelled_tasks, return_exceptions=True)
        residue = [t for t in cancelled_tasks if not t.done()]
        if residue:  # pragma: no cover - defensive
            _LOGGER.debug(
                "async_shutdown: %d task(s) still not done after cancel+gather",
                len(residue),
            )
        self._cancelled_count = len(cancelled_tasks) + timers_cancelled
        _LOGGER.debug(
            "async_shutdown: cancelled %d task(s), %d timer(s)",
            len(cancelled_tasks), timers_cancelled,
        )
        return {
            "timers_cancelled": timers_cancelled,
            "tasks_cancelled": len(cancelled_tasks),
        }

    async def _apply_pending_entity_renames(self) -> int:
        """Move a renamed vacuum's data from its old entity id to its new one (D4).

        A vacuum's entity id is a STORAGE ADDRESS: seventeen store sections are keyed by
        it, and the learning tree's directory is derived from its object id. Renaming the
        entity strands all of it and ``ensure_vacuum_record`` then creates a fresh empty
        record, so the vacuum returns looking brand new. ``listeners/entity_rename.py``
        records the pair at the one moment it is observable; this applies it.

        RUNS EARLY, BEFORE ANY RECORD IS CREATED. ``ensure_vacuum_record`` is called from
        ``async_setup_entry``, after this. That ordering is what makes the collision test
        below meaningful — at this point the destination key exists only if a DIFFERENT
        vacuum genuinely owns it.

        SECTIONS ARE DISCOVERED, NOT LISTED. Every top-level dict holding the old id as a
        key is moved. A hardcoded list of seventeen would silently miss the eighteenth,
        which is precisely how this class of bug spreads — a new subsystem adds a
        per-vacuum section and nobody remembers this function exists.

        TREE FIRST, THEN THE STORE. The filesystem move is the half that can fail; the
        dict moves cannot. Doing the fallible half first means a failure leaves NOTHING
        moved and the record unapplied, so the next start retries — rather than a store
        pointing at a tree that is still under the old name.

        REFUSES A COLLISION outright. Two vacuums are involved and merging their rooms,
        profiles and history is a data decision this layer is not entitled to make.
        """
        pending = self.data.get("pending_entity_renames")
        if not isinstance(pending, list) or not pending:
            return 0

        applied = 0
        for record in pending:
            if not isinstance(record, dict) or record.get("applied"):
                continue
            old_id = str(record.get("old_entity_id") or "")
            new_id = str(record.get("new_entity_id") or "")
            if not old_id or not new_id or old_id == new_id:
                record["applied"] = True          # nothing this could ever mean
                continue

            sections = [
                key for key, value in self.data.items()
                if isinstance(value, dict) and old_id in value
            ]
            collisions = [k for k in sections if new_id in self.data[k]]
            if collisions and not record.get("overwrite_destination"):
                # The AUTOMATIC path should never see this: it runs before anything can
                # create a record for the new id. The MANUAL repair does, because a
                # rename that happened before detection existed left the new id holding
                # an auto-created shell. That caller opts in explicitly and is told what
                # it is discarding first — see services/setup.py.
                record["blocked_on"] = sorted(collisions)
                _LOGGER.error(
                    "eufy_vacuum: refusing to migrate %s -> %s — %s already holds data "
                    "under the new id (%s). Two vacuums are involved and merging them is "
                    "not something this can decide. Left unapplied.",
                    old_id, new_id, new_id, ", ".join(sorted(collisions)),
                )
                continue

            # The fallible half first — see the docstring.
            try:
                moved_tree = await self.hass.async_add_executor_job(
                    _move_learning_tree, self.hass.config.config_dir, old_id, new_id
                )
            except Exception:
                _LOGGER.exception(
                    "eufy_vacuum: could not move the learning tree for %s -> %s; "
                    "nothing migrated, will retry on the next start.", old_id, new_id,
                )
                continue

            for key in sections:
                self.data[key][new_id] = self.data[key].pop(old_id)

            record.pop("blocked_on", None)
            if collisions:
                record["overwrote"] = sorted(collisions)
            record["applied"] = True
            record["applied_at"] = _iso_now()
            record["sections_moved"] = sorted(sections)
            record["tree_moved"] = moved_tree
            applied += 1
            _LOGGER.warning(
                "eufy_vacuum: migrated %s -> %s — %d store section(s) moved%s.",
                old_id, new_id, len(sections),
                " and the learning tree" if moved_tree else " (no learning tree to move)",
            )

        if applied:
            await self._async_save_logged()
        return applied

    async def async_initialize(self) -> None:
        """Load persistent storage and bring all data structures up to the current schema.

        Seeds required top-level keys, backfills new room fields on stored rooms,
        collapses legacy flat discovery payloads into per-map-id dicts, and seeds
        the preloaded theme library exactly once so the per-call read path stays fast.
        """
        self.data = await self.storage.async_load()
        # From here the in-memory dict REPRESENTS the store, so flushing it on unload is
        # safe (and required — the schema seeding just below is real state). R2-BUG-6.
        self._loaded = True
        self.data.setdefault("vacuums", {})
        self.data.setdefault("capabilities", {})
        self.data.setdefault("room_history", {})
        self.data.setdefault("room_rule_status", {})
        # Box-level learning-processing toggle + per-vacuum pending-run counter (see
        # learning_processing_enabled). Default enabled = today's behavior.
        self.data.setdefault("learning_processing_enabled", True)
        self.data.setdefault("learning_pending_runs", {})

        # D4: apply any recorded entity rename BEFORE a record can be created for the
        # new id. ensure_vacuum_record runs from async_setup_entry, after this.
        await self._apply_pending_entity_renames()

        # A reload/restart leaves no live strict-order watchdog, so any persisted
        # _phase_dispatch_pending guard on a loaded job would suppress the completion
        # gate forever. Release stale guards on load; a ROOM-group run then advances via
        # the normal completion path (or Cancel Run). No-op for atomic jobs (flag never set).
        # A charge_wait / wait phase is different — its ONLY driver is an in-memory poller
        # task the restart also lost, so clearing the guard alone would wedge it in 'started'.
        # Those phases are RE-ARMED after the subsystems are constructed (phase_runner exists),
        # which re-spawns the poller AND re-asserts the guard. See the re-arm loop at the end
        # of this method.
        for _vac_jobs in self.data.get("active_jobs", {}).values():
            if isinstance(_vac_jobs, dict):
                for _job in _vac_jobs.values():
                    if isinstance(_job, dict) and _job.get("_phase_dispatch_pending"):
                        _job["_phase_dispatch_pending"] = False

        # Drop the deprecated "icons" storage block. The icon-selects platform
        # was removed (the card no longer surfaces those entities); leaving the
        # block intact just bloats the storage file on existing installs.
        if "icons" in self.data:
            self.data.pop("icons", None)

        # Construct ThemeManager after data is loaded - it seeds and owns
        # the data["theme"] sub-tree and holds the update-callback list.
        from ..themes import ThemeManager
        self.themes = ThemeManager(self.data)

        # Construct MaintenanceManager - owns upkeep metadata, replacement discovery,
        # maintenance reset snapshots, remaining-hours logic, and upkeep snapshot.
        from ..maintenance import MaintenanceManager
        self.maintenance = MaintenanceManager(manager=self)

        # Construct DockManager - owns dock action dispatch, status gating,
        # and dock event recording.
        from ..dock import DockManager
        self.dock = DockManager(manager=self)

        # Construct OnboardingManager - owns data["onboarding"] + room-discovery state.
        from ..onboarding import OnboardingManager
        self.onboarding = OnboardingManager(data=self.data, hass=self.hass)

        # Construct ProfileManager - owns room profile + run profile CRUD.
        from ..profiles import ProfileManager
        self.profiles = ProfileManager(manager=self)

        from ..rooms import AccessGraphManager
        self.access_graph = AccessGraphManager(data=self.data, hass=self.hass)

        from ..jobs import ActiveJobTracker
        self.active_job = ActiveJobTracker(manager=self)

        # Construct PhaseRunner - owns strict-order (sequenced) phase execution: the
        # per-phase watchdog (settle/dispatch/verify/retry) + per-phase timing capture.
        # Constructed after ActiveJobTracker (the watchdog reads manager.active_job).
        from ..jobs import PhaseRunner
        self.phase_runner = PhaseRunner(manager=self)

        from ..planning import RunPlanManager
        self.run_plan = RunPlanManager(manager=self)

        from ..rooms import RoomMapManager
        self.room_map = RoomMapManager(manager=self)

        # Construct LiveRoomRefreshManager (Lever B) - owns the contiguous-run live
        # current-room refresh: adapter-config resolution, the per-vacuum rate-limit +
        # sticky-disable state, the local-connection probe, and the fire-and-forget pulse.
        from ..live_refresh import LiveRoomRefreshManager
        self.live_room_refresh = LiveRoomRefreshManager(manager=self)

        # Construct CleanOrderManager - owns the DEVICE-side clean order (the order the
        # robot will clean rooms in, which on a path-optimising brand overrides its own
        # optimisation). Adapter-declared under `device_clean_order`; a brand that omits
        # the block is a no-op and gains no sensor. Owns the read + the in-memory cache
        # the clean-order sensor reads.
        from ..clean_order import CleanOrderManager
        self.clean_order = CleanOrderManager(manager=self)

        # Construct MapSourceCoordinator - owns the map_state_source backend dispatch
        # (the provider's own segmentation + live-pose reads). Writes the normalized
        # result to self._map_state_source_cache (read on-loop by the snapshot composer
        # + the map-overlays sensor); shares self._resolve_live_map_image_entity.
        from ..mapping.map_source_coordinator import MapSourceCoordinator
        self.map_source = MapSourceCoordinator(manager=self)

        # Construct DispatchManager - owns send-side wire dispatch: turning a resolved
        # clean payload into the adapter's on-wire service envelope and pushing it to the
        # vacuum (room clean, ad-hoc zone clean, live-id re-resolution, global fan/mop
        # pre-calls). The manager keeps thin delegators for the callers/tests.
        from ..dispatch import DispatchManager
        self.dispatch = DispatchManager(manager=self)

        # Construct ExternalRunManager - owns the external (app-started) run lifecycle:
        # detect + capture into a status="external" slot, grace-finalize once docked into a
        # pending review record (external_jobs/), and the review-wizard server side (list /
        # re-segment / discard / confirm-graduate). The manager keeps thin delegators for the
        # service layer, the lifecycle listener, and the tests. Reads manager active-job / map
        # / save helpers via self._manager; the SHARED _ingest_* + resolve_active_map_id +
        # start_external_capture helpers stay in core.
        from ..learning import ExternalRunManager
        self.external_run = ExternalRunManager(manager=self)

        # Backfill fields added after initial release; rooms that already have
        # the key are untouched by setdefault.
        for _vac_maps in self.data.get("maps", {}).values():
            for _map_bucket in _vac_maps.values():
                if not isinstance(_map_bucket, dict):
                    continue
                for _room in _map_bucket.get("rooms", {}).values():
                    if not isinstance(_room, dict):
                        continue
                    # NOTE: `_room.setdefault("path_type", None)` used to head this
                    # list, from eae291f (the initial release) until it was removed. It
                    # is a per-brand PROFILE axis and this loop consults no adapter, so
                    # it stamped `None` — which stringifies to the literal "None"
                    # downstream — onto every room of every brand, including brands that
                    # never declared the axis. That is why the fossil appeared on units
                    # whose adapter has no dispatch path for it at all.
                    #
                    # Profile axes arrive via the declared catalog and are stripped by
                    # _finalize_room_update when undeclared. The keys below are
                    # framework-owned room METADATA, not brand vocabulary, which is why
                    # they are safe to default without asking the adapter — that is the
                    # line this loop must not cross again.
                    _room.setdefault("is_dock_room", False)
                    _room.setdefault("is_transition", False)
                    _room.setdefault("grants_access_to", [])
                    _room.setdefault("rules", [])
                    _room.setdefault("floor_type", "hardwood")
                    _room.setdefault("profile_name", "vacuum_quick")
                    # Compact floor_type="carpet" + carpet_type sub-field into the
                    # canonical "carpet_low_pile" / "carpet_high_pile" single value.
                    if _room.get("floor_type") == "carpet":
                        _ct = _room.pop("carpet_type", "low_pile") or "low_pile"
                        _room["floor_type"] = f"carpet_{_ct}"
                    else:
                        _room.pop("carpet_type", None)
                    # `carpet` is fully derived from floor_type at read time.
                    _room.pop("carpet", None)

        # Flatten discovery entries that use the old top-level "rooms" key into
        # the current per-map-id dict shape.
        for _vac_id, _disc in list(self.data.get("discovery", {}).items()):
            if isinstance(_disc, dict) and "rooms" in _disc:
                _old_map_id = str(_disc.get("active_map_id") or "unknown")
                self.data["discovery"][_vac_id] = {_old_map_id: _disc}

        # One-time migration: back-fill setup_progress for existing installs
        # whose data predates the explicit setup state machine. Detects
        # vacuums that already have managed rooms and stamps their setup as
        # complete so the new framework code doesn't prompt for onboarding
        # that was already done. Idempotent — re-running is a no-op.
        self._migrate_setup_progress()

        self._room_update_callbacks: list = []
        self._run_profile_update_callbacks: list = []
        self._room_history_update_callbacks: list = []
        self._room_rule_status_update_callbacks: list = []
        # SN-1: fires the first time ensure_vacuum_record creates a NEW managed-
        # vacuum record, so the sensor platform can build that vacuum's sensors
        # immediately (add_vacuum / discover_rooms / config-entry setup all route
        # through ensure_vacuum_record) instead of waiting for a reload.
        self._vacuum_added_callbacks: list = []
        self._room_history_cache_loading: set[str] = set()

        # Per-vacuum post-map-switch coordinate-frame gate. After a map_load the frame
        # is un-grounded until the robot moves + re-localizes (docked = stays stale); the
        # dashboard snapshot surfaces this so the card pauses zone drawing + map-tap room
        # select in that window. See _compute_map_frame_gate / acknowledge_map_frame.
        self._map_frame_gate: dict[str, dict[str, Any]] = {}

        # Re-arm any charge_wait / wait phase whose in-memory poller the restart lost.
        # The guard-clear loop above already released the stale _phase_dispatch_pending;
        # for a dock phase that is not enough (the poller IS the only driver), so re-spawn
        # it here now that self.phase_runner exists. rearm_dock_phase_if_needed re-asserts
        # the guard, recomputes the wait deadline from the persisted start, and is double-
        # spawn guarded. No-op for atomic / room-group / finalized jobs.
        for _vac_id, _vac_jobs in self.data.get("active_jobs", {}).items():
            if not isinstance(_vac_jobs, dict):
                continue
            for _map_id, _job in _vac_jobs.items():
                if isinstance(_job, dict) and _job.get("status") == "started":
                    self.phase_runner.rearm_dock_phase_if_needed(
                        vacuum_entity_id=_vac_id, map_id=str(_map_id)
                    )

        self._clear_orphaned_finalize_claims()
        # R2-BUG-7: the reap is blocking filesystem work — two mkdir via get_paths, a
        # directory glob, a JSON read per parent, and an atomic temp-write + os.replace
        # per close — and this method runs in the event loop, so HA flags it and asks
        # the user to file a bug report. Only the READ was reported; wrapping just that
        # would have left the write (the slowest of them) in the loop and kept the
        # warning. Snapshot self.data here, in the loop that owns it, and hand the whole
        # sync method to the executor. See _phased_reap_snapshot for why the split is
        # required rather than merely tidy.
        await self.hass.async_add_executor_job(
            self._reap_stranded_phased_jobs, *self._phased_reap_snapshot()
        )

    def _phased_reap_snapshot(self) -> tuple[set[tuple[str, str]], list[str]]:
        """Take the in-memory state the reaper needs, on the EVENT LOOP.

        ``self.data`` belongs to the loop. ``rearm_dock_phase_if_needed`` re-spawns dock
        pollers a few lines before the reap is scheduled, and those can mutate
        ``active_jobs``; walking that dict from a worker thread is a "dictionary changed
        size during iteration" race. Its only symptom would be the reaper's own blanket
        ``except`` swallowing the error into a SILENT no-reap — parents accumulating
        forever, which is the exact failure the reaper exists to prevent. So the loop
        copies what the thread needs, and the thread touches only the filesystem.
        """
        active = self.data.get("active_jobs") or {}
        live = {
            (str(v), str(j.get("phased_job_id") or ""))
            for v, jobs in active.items()
            if isinstance(jobs, dict)
            for j in jobs.values()
            if isinstance(j, dict) and not j.get("finalized")
        }
        return live, [str(v) for v in active]

    def _reap_stranded_phased_jobs(
        self,
        live: set[tuple[str, str]],
        vac_ids: list[str],
    ) -> int:
        """Close Phased Job parents left "running" by a crash, restart or power loss.

        Runs in an executor thread (R2-BUG-7) — every call in here is blocking I/O.
        ``live``/``vac_ids`` are REQUIRED and come from :meth:`_phased_reap_snapshot`,
        taken on the event loop. They are not optional-with-a-fallback on purpose: a
        default that reads ``self.data`` from this thread would reintroduce exactly the
        race the split exists to remove, and would be reachable only by a caller that
        forgot to snapshot.

        This is what makes writing the parent at RUN START safe. That choice was made so
        an abnormal end leaves a REAPABLE parent instead of children pointing at a parent
        that never existed — but a reaper that does not exist reaps nothing, and the
        parents would simply accumulate forever. A hostile probe caught the claim being
        made with no implementation behind it.

        Only parents with no live active job are touched: a run that survived the restart
        keeps going and closes itself normally. Sealed as ``interrupted`` so the phases
        that never ran read as torn down rather than merely unreported.
        """
        reaped = 0
        try:
            from ..learning.history_store import LearningHistoryStore

            store = LearningHistoryStore(self.hass)
            for vac_id in vac_ids:
                paths = store.get_paths(vacuum_entity_id=str(vac_id))
                if not paths.phased_jobs_dir.exists():
                    continue
                for path in paths.phased_jobs_dir.glob("*.json"):
                    parent = store.read_json(path)
                    if not isinstance(parent, dict) or parent.get("status") != "running":
                        continue
                    pj_id = str(parent.get("phased_job_id") or "")
                    if (str(vac_id), pj_id) in live:
                        continue  # still running — leave it alone
                    store.close_phased_job(
                        vacuum_entity_id=str(vac_id),
                        phased_job_id=pj_id,
                        ended_at=str(parent.get("started_at") or utc_now_iso()),
                        battery_end=None,
                        ended_reason="interrupted",
                    )
                    reaped += 1
            if reaped:
                _LOGGER.info(
                    "reaped %d stranded phased-job parent(s) left running by a restart",
                    reaped,
                )
        except Exception:  # noqa: BLE001 - startup housekeeping must never block setup
            _LOGGER.exception("could not reap stranded phased-job parents")
        return reaped

    def _clear_orphaned_finalize_claims(self) -> int:
        """Drop any exactly-once finalize claim left behind by a crash or restart.

        A ``finalize_claimed_at`` cannot legitimately survive a restart: if this process is
        starting, no finalize is in flight. But ``active_jobs`` IS persisted, so a claim
        orphaned mid-finalize would come back on the next boot and block that job from EVER
        finalizing — strictly worse than the duplicate finalize the claim exists to prevent.

        Clearing unconditionally at startup is therefore both safe and sufficient; no age
        heuristic and no reaper integration are needed. Returns the number cleared.
        """
        cleared = 0
        for vac_id, vac_jobs in self.data.get("active_jobs", {}).items():
            if not isinstance(vac_jobs, dict):
                continue
            for map_id, job in vac_jobs.items():
                if isinstance(job, dict) and job.pop("finalize_claimed_at", None):
                    cleared += 1
                    _LOGGER.debug(
                        "eufy_vacuum: cleared an orphaned finalize claim for %s/%s "
                        "(interrupted during finalize)",
                        vac_id,
                        map_id,
                    )
        return cleared

    def _migrate_setup_progress(self) -> None:
        """One-time back-fill of setup_progress for pre-state-machine installs.

        Before the explicit setup state machine landed, "setup complete"
        was inferred from data shape ("rooms exist == map imported ==
        setup done"). This migration converts that implicit state to
        the explicit setup_progress record.

        Rules:
          - Vacuums already in setup_progress are skipped (idempotent).
          - Vacuums with no managed rooms are skipped (they genuinely
            haven't completed setup; let the normal flow handle them).
          - Vacuums with managed rooms get all three legacy Eufy steps
            stamped complete: add_vacuum, import_active_map, save_rooms.
          - Every room without an is_configured field gets stamped True
            with the current timestamp.

        Invisible to users in the success path. The only signal is the
        absence of an onboarding prompt that would otherwise appear.
        """
        from ..learning.utils import _iso_now

        self.data.setdefault("setup_progress", {})
        now = _iso_now()

        for vacuum_entity_id, vac_record in (
            self.data.get("vacuums", {}) or {}
        ).items():
            if not isinstance(vac_record, dict):
                continue
            if vacuum_entity_id in self.data["setup_progress"]:
                continue  # already migrated

            vac_maps = self.data.get("maps", {}).get(vacuum_entity_id, {}) or {}
            has_rooms = any(
                isinstance(bucket, dict) and bucket.get("rooms")
                for bucket in vac_maps.values()
            )
            if not has_rooms:
                continue  # never completed setup; normal flow applies

            self.data["setup_progress"][vacuum_entity_id] = {
                "completed_steps": [
                    "add_vacuum",
                    "import_active_map",
                    "save_rooms",
                ],
                "last_advanced_at": now,
                "migrated_at": now,
                # rejected_rooms is the LEGACY flat (per-vacuum) list; new
                # rejections land in rejected_rooms_by_map (A4-SETUP-6). A record
                # created here has no rejections at all, so both start empty.
                "rejected_rooms": [],
                "rejected_rooms_by_map": {},
                # Flat history is the LEGACY bucket, read but never appended to;
                # per-map is where every pass writes (DR-MAPHIST). A record minted
                # here has no history at all, so both start empty.
                "room_drift_history": {},
                "room_drift_history_by_map": {},
            }

            for bucket in vac_maps.values():
                if not isinstance(bucket, dict):
                    continue
                for room in (bucket.get("rooms") or {}).values():
                    if not isinstance(room, dict):
                        continue
                    if "is_configured" not in room:
                        room["is_configured"] = True
                        room.setdefault("configured_at", now)

    # ------------------------------------------------------------------
    # anchor: BN9Y5WHJ
    # Callback registration / notification
    # ------------------------------------------------------------------

    def register_room_update_callback(self, callback) -> None:
        """Register a callback to fire when rooms are updated."""
        if callback not in self._room_update_callbacks:
            self._room_update_callbacks.append(callback)

    def unregister_room_update_callback(self, callback) -> None:
        """Unregister a room update callback."""
        if callback in self._room_update_callbacks:
            self._room_update_callbacks.remove(callback)

    def register_run_profile_update_callback(self, callback) -> None:
        """Register a callback to fire when saved run profiles are updated."""
        if callback not in self._run_profile_update_callbacks:
            self._run_profile_update_callbacks.append(callback)

    def unregister_run_profile_update_callback(self, callback) -> None:
        """Unregister a saved run profile update callback."""
        if callback in self._run_profile_update_callbacks:
            self._run_profile_update_callbacks.remove(callback)

    def register_room_history_update_callback(self, callback) -> None:
        """Register a callback to fire when per-room cleaning history updates."""
        if callback not in self._room_history_update_callbacks:
            self._room_history_update_callbacks.append(callback)

    def unregister_room_history_update_callback(self, callback) -> None:
        """Unregister a room history update callback."""
        if callback in self._room_history_update_callbacks:
            self._room_history_update_callbacks.remove(callback)

    def register_room_rule_status_update_callback(self, callback) -> None:
        """Register a callback to fire when per-room rule status updates."""
        if callback not in self._room_rule_status_update_callbacks:
            self._room_rule_status_update_callbacks.append(callback)

    def unregister_room_rule_status_update_callback(self, callback) -> None:
        """Unregister a room rule status update callback."""
        if callback in self._room_rule_status_update_callbacks:
            self._room_rule_status_update_callbacks.remove(callback)

    def register_theme_update_callback(self, callback) -> None:
        """Register a theme update callback - delegates to ThemeManager."""
        self.themes.register_update_callback(callback)

    def unregister_theme_update_callback(self, callback) -> None:
        """Unregister a theme update callback - delegates to ThemeManager."""
        self.themes.unregister_update_callback(callback)

    def register_clean_order_update_callback(self, callback) -> None:
        """Register a clean-order update callback - delegates to CleanOrderManager."""
        self.clean_order.register_update_callback(callback)

    def unregister_clean_order_update_callback(self, callback) -> None:
        """Unregister a clean-order update callback - delegates to CleanOrderManager."""
        self.clean_order.unregister_update_callback(callback)

    def register_vacuum_added_callback(self, callback) -> None:
        """Register a callback to fire when a NEW managed vacuum is created."""
        if callback not in self._vacuum_added_callbacks:
            self._vacuum_added_callbacks.append(callback)

    def unregister_vacuum_added_callback(self, callback) -> None:
        """Unregister a vacuum-added callback."""
        if callback in self._vacuum_added_callbacks:
            self._vacuum_added_callbacks.remove(callback)

    def _notify_vacuum_added(self, *, vacuum_entity_id: str) -> None:
        """Fire all registered vacuum-added callbacks."""
        for cb in list(self._vacuum_added_callbacks):
            try:
                cb(vacuum_entity_id=vacuum_entity_id)
            except Exception:
                import logging
                logging.getLogger(__name__).exception(
                    "Vacuum added callback failed for %s", vacuum_entity_id,
                )

    def _notify_rooms_updated(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
    ) -> None:
        """Fire all registered room update callbacks."""
        for cb in list(self._room_update_callbacks):
            try:
                cb(vacuum_entity_id=vacuum_entity_id, map_id=map_id)
            except Exception:
                import logging
                logging.getLogger(__name__).exception(
                    "Room update callback failed for %s map %s",
                    vacuum_entity_id, map_id,
                )

    def _notify_run_profiles_updated(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
    ) -> None:
        """Fire all registered saved-run-profile update callbacks."""
        for cb in list(self._run_profile_update_callbacks):
            try:
                cb(vacuum_entity_id=vacuum_entity_id, map_id=map_id)
            except Exception:
                import logging
                logging.getLogger(__name__).exception(
                    "Run profile update callback failed for %s map %s",
                    vacuum_entity_id, map_id,
                )

    def _notify_room_history_updated(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
    ) -> None:
        """Fire all registered room-history update callbacks."""
        for cb in list(self._room_history_update_callbacks):
            try:
                cb(vacuum_entity_id=vacuum_entity_id, map_id=map_id)
            except Exception:
                logging.getLogger(__name__).exception(
                    "Room history update callback failed for %s map %s",
                    vacuum_entity_id,
                    map_id,
                )

    def _notify_room_rule_status_updated(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
    ) -> None:
        """Fire all registered room-rule-status update callbacks."""
        for cb in list(self._room_rule_status_update_callbacks):
            try:
                cb(vacuum_entity_id=vacuum_entity_id, map_id=map_id)
            except Exception:
                logging.getLogger(__name__).exception(
                    "Room rule status update callback failed for %s map %s",
                    vacuum_entity_id,
                    map_id,
                )

    def _refresh_room_derived_state(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
    ) -> None:
        """Refresh queue and payload snapshots after room configuration changes."""
        try:
            self.build_queue(
                vacuum_entity_id=vacuum_entity_id,
                map_id=str(map_id),
            )
            self.build_room_payload(
                vacuum_entity_id=vacuum_entity_id,
                map_id=str(map_id),
            )
        except Exception:  # pragma: no cover - best-effort refresh, logs and swallows
            _LOGGER.exception(
                "Failed refreshing derived room state for %s map %s",
                vacuum_entity_id,
                map_id,
            )

    # ------------------------------------------------------------------
    # anchor: BNHF6TXT
    # Vacuum / capability management
    # ------------------------------------------------------------------

    def get_pause_timeout_settings(self, *, vacuum_entity_id: str) -> dict[str, Any]:
        """Return persisted paused-job timeout settings for one vacuum."""
        # A READ MUST NOT WRITE — and until 2026-08-18 this line still did. The
        # earlier fix removed the persisted FALLBACK but left the two setdefaults,
        # so reading an unset vacuum stopped stamping a value and went on minting
        # the BUCKET. The comment below described the half that was fixed, which is
        # exactly why the other half survived a 463-finding campaign: a guard that
        # exists reads as complete.
        #
        # RF-15 (A5-RUNPROF-8), and this is the site the whole family turns on.
        # `data["vacuums"]` is what get_managed_vacuums() reads to answer "is this
        # vacuum managed", and get_pause_timeout_settings is a REGISTERED READ
        # service (services.yaml:755, snapshots.py). So one read call carrying a
        # typo'd entity id MINTED A MANAGED VACUUM — which would have silently
        # defeated require_managed_vacuum(), the guard built on that same dict.
        # An authority a read can write into cannot gate anything.
        #
        # Unchanged for a real vacuum: the fallback was already computed rather
        # than recorded, so an existing bucket resolves identically.
        vacuum_bucket = (self.data.get("vacuums") or {}).get(vacuum_entity_id) or {}
        # Absence stays absence; the fallback is computed, not recorded.
        default_minutes = _normalize_pause_timeout_minutes(
            vacuum_bucket.get("pause_timeout_minutes_default"),
            fallback=DEFAULT_PAUSE_TIMEOUT_MINUTES,
        )
        return {
            "vacuum_entity_id": vacuum_entity_id,
            "pause_timeout_minutes_default": default_minutes,
        }

    #: Capabilities a USER may answer for, because WE cannot. One entry today, and the
    #: allowlist is the point: a capability belongs here only when "we don't know" is
    #: the honest state, not when detection is merely inconvenient.
    USER_ANSWERABLE_CAPABILITIES: tuple[str, ...] = ("supports_cleaning_path",)

    def set_vacuum_capability(
        self,
        *,
        vacuum_entity_id: str,
        capability: str,
        supported: bool | None,
    ) -> dict[str, Any]:
        """Record the USER's answer about what their vacuum can do.

        THE FLAG MOVES TO THE PERSON WHO ACTUALLY KNOWS. Every brand here declares
        ``supports_cleaning_path`` from something it can see — Roborock from whether the
        mop-route select carries a usable value, which is knowledge; Eufy from a model
        family list, which is a GUESS standing in for knowledge nobody gathered. Those
        are not the same statement and must not be stored as the same value. A guess
        that reads as False is how a capability gets denied to hardware that has it.

        ``supported=None`` CLEARS the answer and hands the question back to detection,
        so a user who answers wrongly is never stuck with it.

        Lives in the per-vacuum record beside ``pause_timeout_minutes_default`` — a
        durable store. Deliberately NOT the stored adapter config, which would be the
        obvious home and is documented as a flip-flop: a saved config wins until the
        next restart, when startup ordering hands the vacuum back to the code adapter
        (``adapters/config_loader.py``). An answer that silently expires on reboot is
        worse than no answer, because the user believes they have set it.
        """
        if capability not in self.USER_ANSWERABLE_CAPABILITIES:
            raise ValueError(
                f"{capability!r} is not user-answerable; allowed: "
                + ", ".join(self.USER_ANSWERABLE_CAPABILITIES)
            )
        bucket = self.data.setdefault("vacuums", {}).setdefault(vacuum_entity_id, {})
        answers = bucket.setdefault("user_capabilities", {})
        if supported is None:
            answers.pop(capability, None)
        else:
            answers[capability] = bool(supported)
        return {
            "vacuum_entity_id": vacuum_entity_id,
            "capability": capability,
            "supported": answers.get(capability),
            "answered": capability in answers,
        }

    def resolve_vacuum_capability(
        self, *, vacuum_entity_id: str, capability: str
    ) -> bool | None:
        """``True``/``False`` when somebody knows, ``None`` when nobody does.

        PRECEDENCE: the user's answer, then what the adapter DERIVED. ``None`` is a
        real third state and callers must treat it as such — it means "not established",
        and a consumer that collapses it to False denies a capability on no evidence,
        which is the defect this resolver exists to stop.
        """
        bucket = (self.data.get("vacuums") or {}).get(vacuum_entity_id) or {}
        answers = bucket.get("user_capabilities") or {}
        if capability in answers:
            return bool(answers[capability])
        declared = (
            (_get_adapter_config(vacuum_entity_id) or {}).get("capabilities") or {}
        ).get(capability)
        return None if declared is None else bool(declared)

    def set_pause_timeout_settings(
        self,
        *,
        vacuum_entity_id: str,
        pause_timeout_minutes_default: int,
    ) -> dict[str, Any]:
        """Persist the default paused-job timeout for one vacuum."""
        vacuum_bucket = self.data.setdefault("vacuums", {}).setdefault(
            vacuum_entity_id, {}
        )
        default_minutes = _normalize_pause_timeout_minutes(
            pause_timeout_minutes_default
        )
        vacuum_bucket["pause_timeout_minutes_default"] = default_minutes
        return {
            "vacuum_entity_id": vacuum_entity_id,
            "updated": True,
            "pause_timeout_minutes_default": default_minutes,
        }

    def _clear_room_selections_after_start(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
    ) -> None:
        """Turn all rooms off AND drop interleaved breaks after a successful start so
        the next run begins empty. The whole live queue — enabled rooms PLUS its
        zone/wait/charge breaks — is consumed into this run's phases at launch, so both
        backings must reset together; clearing only rooms leaves a trailing zone/wait as
        an orphan chip in the composer once the run ends (map_bucket["queue_breaks"] is
        derived-not-consumed by the dispatch, so nothing else drains it)."""
        map_bucket = ensure_map_bucket(
            data=self.data,
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
        )

        # Breaks drain unconditionally — a trailing zone can ride a 1-room queue, so a
        # break may outlive the room drain's "did any enabled room change?" test.
        changed = bool(map_bucket.get("queue_breaks"))
        map_bucket["queue_breaks"] = []

        rooms = map_bucket.get("rooms", {})
        if isinstance(rooms, dict) and rooms:
            for room_key, room_data in list(rooms.items()):
                if not isinstance(room_data, dict):
                    continue
                if not bool(room_data.get("enabled", False)):
                    continue
                rooms[room_key] = {
                    **room_data,
                    "enabled": False,
                }
                changed = True
            map_bucket["rooms"] = rooms

        if not changed:
            return

        map_bucket["summary"] = build_room_selection_summary(
            managed_rooms=map_bucket.get("rooms", {})
        )
        self._refresh_room_derived_state(
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
        )
        self._notify_rooms_updated(
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
        )

    async def async_save(self) -> None:
        """Save persistent data. No-op after async_shutdown (RP-003/INIT-1) —
        belt-and-braces against a stale, unloaded manager clobbering the store a
        newer manager (from a reload) already owns."""
        if self._closed:
            _LOGGER.warning("async_save: save after shutdown suppressed")
            return
        await self.storage.async_save(self.data)

    def async_save_delayed(self) -> None:
        """DRAFT-5: schedule a coalesced write (~2s) instead of writing immediately —
        for high-frequency, low-stakes updates (theme draft edits) where losing the
        last couple of seconds of in-flight edits on a crash is an acceptable trade
        for not doing one full-integration-data disk write per edit. A callback, not a
        coroutine (mirrors HA's own Store.async_delay_save). No-op after async_shutdown,
        same guard as async_save — async_shutdown itself flushes any already-pending
        delayed write before it closes, so a debounce window is never silently dropped
        by a reload."""
        if self._closed:
            _LOGGER.warning("async_save_delayed: save after shutdown suppressed")
            return
        self.storage.async_save_delayed(lambda: self.data)

    async def _async_save_logged(self) -> None:
        """Save persistent data, logging any storage failure."""
        try:
            await self.async_save()
        except Exception:  # pragma: no cover - best-effort save, logs and swallows
            _LOGGER.exception("Failed to auto-save integration data")

    def _get_learning_manager(self):
        """Return learning manager if loaded."""
        return self.hass.data.get(DOMAIN, {}).get(DATA_LEARNING)

    def _get_battery_level(self, vacuum_entity_id: str) -> int | None:
        """Return current battery level from sensor first, then vacuum entity.

        None when unreadable (RP-042/RF-36) -- callers must decide explicitly,
        never treat it as 0.
        """
        return _get_battery_level_impl(self.hass, vacuum_entity_id)

    # ------------------------------------------------------------------
    # anchor: BN52YB62
    # Water model helpers + estimation -- delegates to RunPlanManager
    # ------------------------------------------------------------------

    def _normalize_water_level_key(self, value, *, aliases=None):
        """Delegate to RunPlanManager."""
        return self.run_plan._normalize_water_level_key(value, aliases=aliases)

    def _water_rate_ml_per_minute(self, water_level, *, aliases=None):
        """Delegate to RunPlanManager."""
        return self.run_plan._water_rate_ml_per_minute(water_level, aliases=aliases)

    def get_station_clean_water_percent(self, *, vacuum_entity_id, capabilities=None):
        """Delegate to RunPlanManager."""
        return self.run_plan._get_station_clean_water_percent(
            vacuum_entity_id=vacuum_entity_id, capabilities=capabilities
        )

    def _get_water_model_config(self, *, vacuum_entity_id):
        """Delegate to RunPlanManager."""
        return self.run_plan._get_water_model_config(vacuum_entity_id=vacuum_entity_id)

    def _derive_wash_frequency_config(self, *, vacuum_entity_id):
        """Delegate to RunPlanManager."""
        return self.run_plan._derive_wash_frequency_config(vacuum_entity_id=vacuum_entity_id)

    def estimate_job_water_usage(self, **kwargs):
        """Delegate to RunPlanManager."""
        return self.run_plan.estimate_job_water_usage(**kwargs)

    # ------------------------------------------------------------------
    # anchor: BNAQ6QDN
    # Active job tracking — delegates to ActiveJobTracker
    # ------------------------------------------------------------------

    def _parse_job_timestamp(self, value):
        """Delegate to ActiveJobTracker."""
        return self.active_job._parse_job_timestamp(value)

    def _default_active_job_state(self, *, vacuum_entity_id: str, map_id: str):
        """Delegate to ActiveJobTracker."""
        return self.active_job._default_active_job_state(vacuum_entity_id=vacuum_entity_id, map_id=map_id)

    def _derive_active_job_current_room_id(self, active_job):
        """Delegate to ActiveJobTracker."""
        return self.active_job._derive_active_job_current_room_id(active_job)

    def _normalize_active_job(self, active_job):
        """Delegate to ActiveJobTracker."""
        return self.active_job._normalize_active_job(active_job)

    def _compute_current_room_elapsed_minutes(self, *, active_job, now=None):
        """Delegate to ActiveJobTracker."""
        return self.active_job._compute_current_room_elapsed_minutes(active_job=active_job, now=now)

    def _is_charging(self, vacuum_entity_id: str):
        """Delegate to ActiveJobTracker."""
        return self.active_job._is_charging(vacuum_entity_id)

    # ------------------------------------------------------------------
    # anchor: CNCCC0CJ
    # UNCALLED DELEGATORS -- excluded from coverage, audited 2026-11-07
    #
    # The thin-delegator facade this class keeps for every method moved out to a
    # sub-manager is DELIBERATE (see the notes at the extraction sites below, and
    # docs/dev/design/shipped/eufy-native-transition.md, which names
    # _finalize_external_run as a thin delegator by design). But fourteen members
    # of it have no caller at all, audited three ways:
    #
    #   * no static call on a MANAGER receiver anywhere in custom_components,
    #     tests or scripts -- every real caller goes through the sub-manager
    #     (manager_local.active_job.pause_active_job, mnt.get_maintenance_state,
    #     ob.check_for_new_rooms, ...);
    #   * no dynamic route -- getattr/hasattr on a manager only ever reaches
    #     hass, clean_order, _map_state_source_cache and resolve_active_map_id;
    #   * no service-layer route.
    #
    # THE ONES THAT LOOK REACHABLE AND ARE NOT: pause_active_job and
    # resume_active_job. services/job_control.py:310 really does call a method
    # with that stem -- `async_pause_active_job` -- but that is a DIFFERENT, live
    # method (async_ siblings, defined further down this file). Grepping the stem
    # alone reads as "the service calls it" and gives the wrong answer.
    #
    # Excluded rather than DELETED, because the facade is documented design and
    # an external pyscript/AppDaemon caller could hold one; and rather than
    # TESTED, because a one-line pass-through has no behaviour to assert and 14
    # such tests are padding. Each pragma carries this anchor: delete it the
    # moment that delegator acquires a real caller.
    # ------------------------------------------------------------------

    def _is_low_battery_return_state(self, *, vacuum_entity_id, current_battery, vacuum_state, task_status):
        """Delegate to ActiveJobTracker."""
        return self.active_job._is_low_battery_return_state(  # pragma: no cover - uncalled delegator, anchor CNCCC0CJ
            vacuum_entity_id=vacuum_entity_id,
            current_battery=current_battery,
            vacuum_state=vacuum_state,
            task_status=task_status,
        )

    def update_active_job_recharge_observation(self, **kwargs):
        """Record a recharge observation — delegates to ActiveJobTracker."""
        return self.active_job.update_active_job_recharge_observation(**kwargs)

    def resolve_mid_job_recharge_resumed(self, **kwargs):
        """Close out a mid-job recharge once charging ended — delegates to ActiveJobTracker."""
        return self.active_job.resolve_mid_job_recharge_resumed(**kwargs)

    def update_active_job_mop_wash_observation(self, **kwargs):
        """Record a mop-wash observation — delegates to ActiveJobTracker."""
        return self.active_job.update_active_job_mop_wash_observation(**kwargs)

    def record_active_job_transition(self, **kwargs):
        """Append one state transition to the active job — delegates to ActiveJobTracker."""
        return self.active_job.record_active_job_transition(**kwargs)

    def _room_name_from_active_job(self, active_job, room_id):
        """Delegate to ActiveJobTracker."""
        return self.active_job._room_name_from_active_job(active_job, room_id)

    def _timing_completion_threshold_minutes(self, room):
        """Delegate to ActiveJobTracker."""
        return self.active_job._timing_completion_threshold_minutes(room)

    def _maybe_roll_current_room_by_timing(self, **kwargs):
        """Delegate to ActiveJobTracker."""
        return self.active_job._maybe_roll_current_room_by_timing(**kwargs)

    def _get_robot_position(self, vacuum_entity_id: str):
        """Delegate to ActiveJobTracker."""
        return self.active_job._get_robot_position(vacuum_entity_id)  # pragma: no cover - uncalled delegator, anchor CNCCC0CJ

    def _access_graph_path(self, managed_rooms, from_room_id: int, to_room_id: int):
        """Delegate to ActiveJobTracker."""
        return self.active_job._access_graph_path(managed_rooms, from_room_id, to_room_id)  # pragma: no cover - uncalled delegator, anchor CNCCC0CJ

    def _job_status_summary(self, *, active_job, lifecycle_state=None, progress_snapshot=None):
        """Delegate to ActiveJobTracker."""
        return self.active_job._job_status_summary(
            active_job=active_job,
            lifecycle_state=lifecycle_state,
            progress_snapshot=progress_snapshot,
        )



    def _find_button_entity_by_tokens(
        self,
        *,
        object_id: str,
        required_tokens: list[str],
        rival_token_sets: "list[list[str]] | tuple[tuple[str, ...], ...]" = (),
    ) -> str | None:
        """Find a button entity for one vacuum by required tokens.

        THE FIFTH COPY of the naming assumption, and the one that looked immune.
        This is the FALLBACK for when the derived-suffix path misses — and it used
        to scope itself with ``startswith(f"button.{object_id}_")``, i.e. it
        carried the exact assumption it exists to rescue. Both paths therefore
        failed together on any install whose companions are not named after the
        vacuum, which is issue #49's dock actions reading unavailable while MQTT
        plainly exposes them, and the maintenance RESET buttons with them.

        It now asks the two-scope sibling question FIRST (the vacuum's own device,
        then its config entry — the same scopes every other rescue uses), and
        falls back to the original prefix scan. Additive, not a replacement: the
        sibling scopes are the better question but they are not a superset, and an
        install whose button is correctly named yet attached to neither scope
        works today. Verified against the maintainer's live registry before
        shipping — every reset button on both vacuums resolves identically.

        The sibling path also cannot make the mistake the prefix scan can: Vacuum
        Agent's own reset buttons sit on ITS service device and config entry, so
        neither scope reaches them. That is what the maintenance caller's
        ``"maintenance" not in entity_id`` substring filter is compensating for —
        a hack that exists because the registry-wide scan can see our own buttons
        and bind one as if it were upstream.

        ``rival_token_sets`` carries the token sets declared by the caller's OTHER
        actions, and arms the ownership guard (issue #49): a button already
        explained by a strictly more specific declaration is not a candidate here.
        Callers that pass nothing keep the old behaviour exactly.
        """
        registry = er.async_get(self.hass)

        # 1. SIBLINGS FIRST — the rescue, and it is PURELY ADDITIVE.
        #
        # Exactly-one or nothing: token matching is loose ("all tokens appear
        # anywhere in the id"), so a widened scope without an abstention rule
        # would make a wrong bind MORE likely, not less. Two matches means we
        # cannot tell, and a confident wrong answer here presses the wrong button.
        #
        # OWNERSHIP FIRST, abstention second (issue #49). The abstention above was
        # doing its job and still cost a user a working button: `dry_mop` matched
        # both `_dry_mop` and `_stop_dry_mop`, so it correctly refused to guess.
        # Dropping siblings that a more specific declaration already owns leaves
        # exactly one, and the abstention rule is untouched.
        try:
            entry = registry.async_get(f"vacuum.{object_id}")
            if entry is not None:
                siblings, _ = sweep_siblings(registry, entry)
                matches = [
                    sibling
                    for sibling in siblings
                    if sibling.lower().startswith("button.")
                    and all(token in sibling.lower() for token in required_tokens)
                    and not tokens_owned_elsewhere(
                        sibling, required_tokens, rival_token_sets
                    )
                ]
                if len(matches) == 1:
                    return matches[0]
        except Exception:  # pragma: no cover - defensive
            # Failing to ADD a fallback must never remove one.
            pass

        # 2. THE ORIGINAL PREFIX SCAN, unchanged.
        #
        # Kept deliberately rather than replaced. The sibling scopes are the
        # better question, but they are not a superset: an integration that
        # registers a correctly-named button without attaching it to the vacuum's
        # device OR config entry is found by name here and by nothing above. That
        # install works today, and a scope change alone would silently break it.
        #
        # The ownership guard matters MORE here than above, not less: this scan has
        # no abstention at all — it returns the FIRST registry hit. Without the
        # guard, a `dry_mop` lookup on a correctly-named install can return
        # `_stop_dry_mop` outright, and which one wins depends on registry
        # insertion order. Live installs are spared only because the exact-suffix
        # lookup in the caller resolves first and this path never runs.
        prefix = f"button.{object_id}_".lower()
        for entry_ in registry.entities.values():
            entity_id = str(entry_.entity_id).lower()
            if not entity_id.startswith(prefix):
                continue
            if not all(token in entity_id for token in required_tokens):
                continue
            if tokens_owned_elsewhere(entity_id, required_tokens, rival_token_sets):
                continue
            return entry_.entity_id
        return None

    def _get_registry_model_code(
        self,
        *,
        vacuum_entity_id: str,
    ) -> str | None:
        """Return the upstream device-registry model code for one vacuum."""
        entity_entry = er.async_get(self.hass).async_get(vacuum_entity_id)
        if entity_entry is None or not entity_entry.device_id:
            return None

        device_entry = dr.async_get(self.hass).async_get(entity_entry.device_id)
        if device_entry is None:
            return None

        model = str(device_entry.model or "").strip()
        return model or None

    def _get_upkeep_model_meta(self, **kwargs):
        """Delegate to MaintenanceManager."""
        return self.maintenance._get_upkeep_model_meta(**kwargs)

    def _get_upkeep_item_guide(self, **kwargs):
        """Delegate to MaintenanceManager."""
        return self.maintenance._get_upkeep_item_guide(**kwargs)  # pragma: no cover - uncalled delegator, anchor CNCCC0CJ

    def _get_replacement_reset_entity(self, **kwargs):
        """Delegate to MaintenanceManager."""
        return self.maintenance._get_replacement_reset_entity(**kwargs)  # pragma: no cover - uncalled delegator, anchor CNCCC0CJ

    # ------------------------------------------------------------------
    # anchor: BNNH89X5
    # Dock actions — delegates to DockManager
    # ------------------------------------------------------------------

    def get_dock_action_status(self, **kwargs) -> dict[str, Any]:
        """Return gated dock-action state — delegates to DockManager."""
        return self.dock.get_dock_action_status(**kwargs)

    def get_dock_action_entities(self, **kwargs) -> dict[str, Any]:
        """Return resolved dock-action button entities — delegates to DockManager."""
        return self.dock.get_dock_action_entities(**kwargs)

    async def async_wash_mop(self, **kwargs) -> dict[str, Any]:
        """Run gated wash-mop action — delegates to DockManager."""
        return await self.dock.async_wash_mop(**kwargs)

    async def async_dry_mop(self, **kwargs) -> dict[str, Any]:
        """Run gated dry-mop action — delegates to DockManager."""
        return await self.dock.async_dry_mop(**kwargs)

    async def async_empty_dust(self, **kwargs) -> dict[str, Any]:
        """Run gated empty-dust action — delegates to DockManager."""
        return await self.dock.async_empty_dust(**kwargs)

    async def async_stop_dry_mop(self, **kwargs) -> dict[str, Any]:
        """Run gated stop-dry-mop action — delegates to DockManager."""
        return await self.dock.async_stop_dry_mop(**kwargs)

    def _generate_job_id(self) -> str:
        """Delegate to ActiveJobTracker."""
        return self.active_job._generate_job_id()

    def ensure_vacuum_record(
        self,
        *,
        vacuum_entity_id: str,
        detected_model: str | None = None,
    ) -> dict[str, Any]:
        """Ensure managed vacuum record exists."""
        self.data.setdefault("vacuums", {})
        registry_model = self._get_registry_model_code(vacuum_entity_id=vacuum_entity_id)
        effective_model = detected_model or registry_model
        _is_new = vacuum_entity_id not in self.data["vacuums"]
        record = self.data["vacuums"].setdefault(
            vacuum_entity_id,
            {
                "vacuum_entity_id": vacuum_entity_id,
                "detected_model": effective_model,
                "is_managed": True,
            },
        )

        if detected_model:
            record["detected_model"] = detected_model
        elif not record.get("detected_model") and registry_model:
            record["detected_model"] = registry_model

        if _is_new:
            # SN-1: the single choke point every "a vacuum now exists" caller
            # (add_vacuum, discover_rooms, config-entry setup, capability
            # refresh) routes through -- so the sensor platform's creation
            # hook fires regardless of which of those triggered it.
            self._notify_vacuum_added(vacuum_entity_id=vacuum_entity_id)

        return record

    def remove_vacuum_record(self, *, vacuum_entity_id: str) -> dict[str, Any]:
        """Remove ALL persisted ``self.data`` for one managed vacuum — the
        inverse of ``ensure_vacuum_record`` plus every per-vacuum sub-data writer.

        Pops the vacuum's entry from every TOP-LEVEL storage bucket keyed by
        ``vacuum_entity_id`` (``vacuums``, ``maps``, ``active_jobs``, ``queue``,
        ``payloads``, ``discovery``, ``room_history``, ``room_rule_status``,
        ``run_profiles``, ``capabilities``, ``maintenance``, ``error_tracker``,
        ``setup_progress``, …) — the scan means a new top-level bucket can never
        be silently missed — PLUS the two NESTED per-vacuum buckets
        ``data["theme"]["vacuums"]`` and ``data["battery"]["vacuums"]`` (the only
        two that live one level down rather than at the top).

        STORAGE-ONLY, and only over ``self.data``. The CALLER owns the in-memory
        per-vacuum teardown (sidebar panel, mapping/battery/error trackers,
        adapter registry) and MUST ``await async_save()`` afterwards so the change
        survives a restart. Two deliberate NON-goals: (1) the global listeners
        self-correct on the next reload/restart — a subscription to a
        now-deleted entity is inert; (2) per-vacuum FILESYSTEM data — learning
        history under the vacuum slug and map images under
        ``eufy_vacuum/maps/<slug>/`` — is RETAINED by design, so re-adding the
        same vacuum recovers its history/maps (delete those dirs by hand for a
        clean wipe).

        CB-4: fires every registered room/run-profile/room-history/room-rule-
        status/theme update callback for each map this vacuum had, so live
        entities (switch.py, number.py, sensor/__init__.py) drop their
        cached references to the removed vacuum immediately rather than
        only self-correcting on the next reload -- mirroring the
        notification obligation ``remove_map``'s callers already honour.

        Returns ``{"vacuum_entity_id", "removed_buckets"}``.
        """
        removed: list[str] = []
        map_ids = list(self.data.get("maps", {}).get(vacuum_entity_id, {}) or {})
        for key, bucket in list(self.data.items()):
            if isinstance(bucket, dict) and vacuum_entity_id in bucket:
                bucket.pop(vacuum_entity_id, None)
                removed.append(key)
        # The two NESTED per-vacuum buckets live one level down, so the
        # top-level scan can't reach them: data["theme"]["vacuums"] and
        # data["battery"]["vacuums"].
        for parent_key in ("theme", "battery"):
            parent = self.data.get(parent_key)
            if isinstance(parent, dict):
                nested = parent.get("vacuums")
                if (
                    isinstance(nested, dict)
                    and nested.pop(vacuum_entity_id, None) is not None
                ):
                    removed.append(f"{parent_key}.vacuums")

        for map_id in map_ids:
            self._notify_rooms_updated(vacuum_entity_id=vacuum_entity_id, map_id=map_id)
            self._notify_run_profiles_updated(vacuum_entity_id=vacuum_entity_id, map_id=map_id)
            self._notify_room_history_updated(vacuum_entity_id=vacuum_entity_id, map_id=map_id)
            self._notify_room_rule_status_updated(vacuum_entity_id=vacuum_entity_id, map_id=map_id)
        self.themes._notify_updated(vacuum_entity_id=vacuum_entity_id)

        return {"vacuum_entity_id": vacuum_entity_id, "removed_buckets": removed}

    def clear_vacuum_runtime_caches(self, *, vacuum_entity_id: str) -> None:
        """Drop every IN-MEMORY per-vacuum cache remove_vacuum_record doesn't touch.

        RP-039/RF-16: remove_vacuum_record is deliberately STORAGE-ONLY (see its own
        docstring — "the CALLER owns the in-memory per-vacuum teardown"); this is
        that in-memory half, called from __init__._teardown_vacuum alongside the
        mapping/battery/error-tracker unregisters. Without it, a vacuum REMOVED
        then RE-ADDED with the same entity_id would short-circuit on a stale-true
        _room_history_cache_ready flag (see _ensure_room_history_cache) and never
        reload its room-history cache from the fresh storage bucket.
        """
        self.runtime.pop(vacuum_entity_id, None)
        self._room_history_cache_ready.discard(vacuum_entity_id)
        self._room_history_cache_loading.discard(vacuum_entity_id)
        self._map_state_source_cache.pop(vacuum_entity_id, None)

    def get_managed_vacuums(self) -> dict[str, Any]:
        """Return summary of managed vacuums."""
        self.data.setdefault("vacuums", {})

        items: list[dict[str, Any]] = []
        for vacuum_entity_id, record in sorted(self.data["vacuums"].items()):
            # VAC-5: get_vacuum_capabilities(refresh=False) guarantees a
            # snapshot exists (detecting on a cold read) instead of trusting
            # the raw dict, which reports None for every supports_* field on
            # a vacuum that exists but has no capability detection yet.
            capabilities = self.get_vacuum_capabilities(
                vacuum_entity_id=vacuum_entity_id,
                refresh=False,
            )
            items.append(
                {
                    "vacuum_entity_id": vacuum_entity_id,
                    "detected_model": record.get("detected_model"),
                    "is_managed": bool(record.get("is_managed", True)),
                    "supports_rooms": capabilities.get("supports_rooms"),
                    "supports_mop_features": capabilities.get("supports_mop_features"),
                    "supports_active_map": capabilities.get("supports_active_map"),
                    "supports_robot_position": capabilities.get("supports_robot_position"),
                }
            )

        return {
            "vacuum_count": len(items),
            "vacuums": items,
        }

    def refresh_vacuum_capabilities(
        self,
        *,
        vacuum_entity_id: str,
        detected_model: str | None = None,
    ) -> dict[str, Any]:
        """Detect and store capabilities for one vacuum."""
        record = self.ensure_vacuum_record(
            vacuum_entity_id=vacuum_entity_id,
            detected_model=detected_model,
        )
        self.data.setdefault("capabilities", {})

        registry_model = self._get_registry_model_code(vacuum_entity_id=vacuum_entity_id)
        effective_model = detected_model or record.get("detected_model") or registry_model

        # Build detect_capabilities inputs from the adapter registry so the
        # refresh uses the same entity candidates and model hints as startup.
        # Falls back gracefully (empty candidates, no hints) if the adapter
        # is not registered — detect_capabilities returns a minimal result.
        #
        # RP-033/VAC-3: prefer the adapter's own stashed `_entity_candidates`
        # (the FULL dict it built at registration — multiple id guesses per key,
        # including probe-only keys that never make it into `entities` at all,
        # e.g. Eufy's wash_mop_button/dry_mop_button/empty_dust_button). Only a
        # CODE adapter stashes this (adapters/eufy/adapter.py,
        # adapters/roborock/adapter.py); a stored/config adapter has no such
        # internal key, so this falls back to the reduced one-candidate-per-
        # persisted-entity dict for that case, same as before.
        _adapter_cfg = _get_adapter_config(vacuum_entity_id) or {}
        _full_candidates = _adapter_cfg.get("_entity_candidates")
        if isinstance(_full_candidates, dict) and _full_candidates:
            _entity_candidates: dict[str, list[str]] = {
                k: (list(v) if isinstance(v, list) else [v])
                for k, v in _full_candidates.items() if v
            }
        else:
            _adapter_entities = _adapter_cfg.get("entities", {})
            _entity_candidates = {
                k: [v] for k, v in _adapter_entities.items() if v
            }
        # Prefer the adapter's stored model_family + original capability_hints so a
        # refresh reproduces the SAME detect_capabilities inputs as startup. Without
        # this, a refresh reverts model_family to "generic" (detect_capabilities'
        # default) and drops INPUT-ONLY hints like has_attribute_rooms (which gates
        # attribute-mode / scalar room support). Adapters that publish no
        # capability_hints fall back to deriving boolean hints from stored flags.
        _model_family = _adapter_cfg.get("model_family")
        _stored_hints = _adapter_cfg.get("capability_hints")
        if isinstance(_stored_hints, dict) and _stored_hints:
            _capability_hints: dict[str, bool] = {
                k: bool(v) for k, v in _stored_hints.items() if isinstance(v, bool)
            }
        else:
            _capability_hints = {
                k: bool(v)
                for k, v in _adapter_cfg.get("capabilities", {}).items()
                if isinstance(v, bool)
            }
        _maintenance_components = _adapter_cfg.get("maintenance_components") or None
        # Read back from the adapter config rather than re-derived here. The user's
        # overrides are merged from two surfaces with a precedence rule ("entry
        # options win", __init__.py) and the suffix vocabulary is the brand's own —
        # deriving either in core would be a second copy of a brand's or a flow's
        # decision, which is exactly the shape that keeps producing these bugs.
        _entity_overrides = _adapter_cfg.get("_entity_overrides") or None
        _reserved_suffixes = _adapter_cfg.get("_reserved_suffixes") or None

        payload = detect_capabilities(
            self.hass,
            vacuum_entity_id=vacuum_entity_id,
            detected_model=effective_model,
            entity_candidates=_entity_candidates or None,
            model_family=_model_family,
            capability_hints=_capability_hints or None,
            maintenance_components=_maintenance_components,
            entity_overrides=_entity_overrides,
            reserved_suffixes=_reserved_suffixes,
        )

        if effective_model:
            payload["detected_model"] = effective_model
            record["detected_model"] = effective_model

        self.data["capabilities"][vacuum_entity_id] = payload
        return payload

    def get_vacuum_capabilities(
        self,
        *,
        vacuum_entity_id: str,
        detected_model: str | None = None,
        refresh: bool = True,
    ) -> dict[str, Any]:
        """Return stored or freshly detected capabilities for one vacuum.

        When no stored snapshot exists yet, detection runs even if
        ``refresh=False`` so the capability snapshot is always available
        after restart without requiring a manual refresh.
        """
        record = self.ensure_vacuum_record(
            vacuum_entity_id=vacuum_entity_id,
            detected_model=detected_model,
        )
        self.data.setdefault("capabilities", {})

        stored = self.data["capabilities"].get(vacuum_entity_id)
        registry_model = self._get_registry_model_code(vacuum_entity_id=vacuum_entity_id)
        effective_model = detected_model or record.get("detected_model") or registry_model

        if refresh or stored is None:
            return self.refresh_vacuum_capabilities(
                vacuum_entity_id=vacuum_entity_id,
                detected_model=effective_model,
            )

        if effective_model and not stored.get("detected_model"):
            return self.refresh_vacuum_capabilities(
                vacuum_entity_id=vacuum_entity_id,
                detected_model=effective_model,
            )

        # Self-heal stale persisted caps after a code update. The adapter config is
        # recomputed fresh each boot; if its model_family no longer matches the
        # persisted snapshot (e.g. a detection fix now resolves "x10" where stored
        # caps say "generic"), re-detect so the snapshot — and everything derived
        # from it, like supports_rooms in attribute mode — picks up the fix without
        # a manual refresh. Fires only on a real mismatch (adapter declares a family
        # AND it differs), so steady state never re-detects and adapters that
        # publish no model_family are unaffected. Idempotent: the refresh writes the
        # adapter's family back, so the next call matches.
        _adapter_family = (_get_adapter_config(vacuum_entity_id) or {}).get("model_family")
        if _adapter_family and stored.get("model_family") != _adapter_family:
            return self.refresh_vacuum_capabilities(
                vacuum_entity_id=vacuum_entity_id,
                detected_model=effective_model,
            )

        return stored

    # anchor: INTCWVFM  observability is INERT - no detection, no write, no lost evidence
    def get_vacuum_capabilities_snapshot(self, *, vacuum_entity_id: str) -> dict[str, Any]:
        """Return the STORED capabilities snapshot for one vacuum — genuinely
        read-only, never triggers detection or a write.

        RP-039/RF-33: diagnostics.py used to call
        get_vacuum_capabilities(refresh=False), but that method still calls
        refresh_vacuum_capabilities (full detection + a WRITE to self.data) in
        three cases despite refresh=False: no stored snapshot yet, a stored
        snapshot missing detected_model, or an adapter model-family self-heal
        mismatch — exactly the scenario where a user pulls diagnostics WHILE
        something is wrong. This accessor reads whatever is in
        self.data["capabilities"] as-is (``{}`` if nothing has been detected
        yet) and never calls refresh_vacuum_capabilities, so a diagnostics
        download is actually inert as its own module docstring claims.
        """
        return dict(self.data.get("capabilities", {}).get(vacuum_entity_id) or {})

    def ensure_runtime(self, vacuum_entity_id: str) -> VacuumRuntimeState:
        """Ensure runtime state exists for one vacuum."""
        if vacuum_entity_id not in self.runtime:
            self.runtime[vacuum_entity_id] = VacuumRuntimeState(
                vacuum_entity_id=vacuum_entity_id,
            )
        return self.runtime[vacuum_entity_id]

    # ------------------------------------------------------------------
    # anchor: BNTXYKSY
    # Room profiles — delegates to ProfileManager
    # ------------------------------------------------------------------

    def get_room_profiles(self, *, vacuum_entity_id: str | None = None) -> dict[str, Any]:
        """Return available room profiles — delegates to ProfileManager."""
        return self.profiles.get_room_profiles(vacuum_entity_id=vacuum_entity_id)

    def get_effective_room_details(self, **kwargs):
        """Return resolved room settings — delegates to ProfileManager."""
        return self.profiles.get_effective_room_details(**kwargs)

    def save_user_room_profile(self, **kwargs) -> dict[str, Any]:
        """Save one custom room profile — delegates to ProfileManager."""
        return self.profiles.save_user_room_profile(**kwargs)

    def overwrite_room_profile(self, **kwargs) -> dict[str, Any]:
        """Overwrite one custom room profile — delegates to ProfileManager."""
        return self.profiles.overwrite_room_profile(**kwargs)

    def save_room_profile_from_room(self, **kwargs) -> dict[str, Any]:
        """Save profile from room settings — delegates to ProfileManager."""
        return self.profiles.save_room_profile_from_room(**kwargs)

    def overwrite_room_profile_from_room(self, **kwargs) -> dict[str, Any]:
        """Overwrite profile from room settings — delegates to ProfileManager."""
        return self.profiles.overwrite_room_profile_from_room(**kwargs)

    def rename_room_profile(self, **kwargs) -> dict[str, Any]:
        """Rename one custom room profile — delegates to ProfileManager."""
        return self.profiles.rename_room_profile(**kwargs)

    def delete_room_profile(self, **kwargs) -> dict[str, Any]:
        """Delete one custom room profile — delegates to ProfileManager."""
        return self.profiles.delete_room_profile(**kwargs)

    def apply_room_profile(self, **kwargs) -> dict[str, Any]:
        """Apply a room profile to rooms — delegates to ProfileManager."""
        return self.profiles.apply_room_profile(**kwargs)

    # Private shims: used by update_room_fields and run-planning methods.
    def protected_room_config(self, room: dict, *, vacuum_entity_id: str) -> dict:
        return self.profiles._protected_room_config(
            room, vacuum_entity_id=vacuum_entity_id
        )

    def _match_profile_from_fields(self, room: dict, *, vacuum_entity_id: str) -> str | None:
        return self.profiles._match_profile_from_fields(
            room, vacuum_entity_id=vacuum_entity_id
        )

    def _finalize_room_update(self, room: dict, *, vacuum_entity_id: str) -> dict:
        return self.profiles._finalize_room_update(
            room, vacuum_entity_id=vacuum_entity_id
        )

    def update_room_fields(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        room_id: int,
        enabled: bool | None = None,
        clean_mode: str | None = None,
        fan_speed: str | None = None,
        water_level: str | None = None,
        clean_intensity: str | None = None,
        clean_passes: int | None = None,
        edge_mopping: bool | None = None,
        color: str | None | Any = _UNSET,
        floor_fit: dict | None | Any = _UNSET,
        floor_rotation: float | None = None,
        is_dock_room: bool | None = None,
        is_transition: bool | None = None,
        grants_access_to: list[int] | list[str] | None = None,
        rules: list[dict[str, Any]] | None = None,
    ) -> dict[str, Any]:
        """Apply per-room field overrides and persist the result.

        Protection rules enforce carpet/mop invariants before the room is saved.
        Returns an error payload (``ok=False``) if the access-graph changes are
        structurally illegal; completeness issues (no dock room, unreachable rooms)
        are only enforced at queue-build time.
        """
        map_bucket = ensure_map_bucket(
            data=self.data,
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
        )

        rooms = map_bucket.get("rooms", {})
        room_key = str(int(room_id))
        room = rooms.get(room_key)

        if room is None:
            return {
                "ok": False,
                "vacuum_entity_id": vacuum_entity_id,
                "map_id": str(map_id),
                "room_id": int(room_id),
                "updated": False,
                "error": "room_not_found",
                "reason": "room_not_found",
                "reason_detail": "The selected room was not found on this map.",
            }

        updates: dict[str, Any] = {}

        if enabled is not None:
            updates["enabled"] = bool(enabled)

        if clean_mode is not None:
            updates["clean_mode"] = str(clean_mode)

        if fan_speed is not None:
            updates["fan_speed"] = str(fan_speed)

        if water_level is not None:
            updates["water_level"] = str(water_level)

        if clean_intensity is not None:
            # THE CARD SPEAKS THE CANONICAL NAME; THE BRAND'S OWN FIELD IS WHAT IS
            # STORED. Eufy and Dreame call this axis `clean_intensity`; Roborock kept
            # `path_type`. Writing the canonical key on a Roborock would be silently
            # DELETED by `_finalize_room_update` on the very same save — it strips any
            # VOCABULARY_FIELD the brand's profiles do not declare — so the picker would
            # save and lose the value with no error. Resolving here is what makes one
            # service parameter serve brands that spell the axis differently, and it is
            # why the card needed no new parameter: `path_type` could not have travelled
            # anyway, because the service schema is PREVENT_EXTRA and would reject the
            # whole call.
            _ci_field, _ = resolve_axis(
                (_get_adapter_config(vacuum_entity_id) or {}).get("vocabulary"),
                "clean_intensity",
            )
            updates[_ci_field] = str(clean_intensity)

        if clean_passes is not None:
            updates["clean_passes"] = int(clean_passes)

        if edge_mopping is not None:
            updates["edge_mopping"] = bool(edge_mopping)

        # color: _UNSET => leave untouched; None/"" => clear the override; else store the (already
        # schema-canonicalized) hex. Empty string coalesces to None so a cleared field isn't stored
        # as "". The render paths defensively re-validate, so a stray direct value can't crash them.
        if color is not _UNSET:
            updates["color"] = color if color else None

        # floor_fit takes the SENTINEL for the same reason `color` above does, and it is
        # the reason this service exists for it at all: an absent key means "leave the
        # placement alone", while a present `{}` means "back to centred, exact cover".
        # Falsiness cannot tell those apart, and the one that would be lost is the clear.
        #
        # THIS is the service a placement control should use, not save_managed_rooms --
        # that one rewrites a map's whole room configuration from the caller's payload
        # and is the most destructive in the area. A dial being dragged on a map must not
        # be able to take the room list with it.
        if floor_fit is not _UNSET:
            existing_fit = room.get("floor_fit")
            updates["floor_fit"] = _as_fit(
                floor_fit, existing_fit if isinstance(existing_fit, dict) else {},
            )

        # floor_rotation takes None-means-absent rather than the _UNSET sentinel, and the
        # difference is not an inconsistency with `floor_fit` above: a rotation has no
        # "clear" distinct from a value. 0.0 IS the cleared state and is expressible, so
        # None is free to mean "leave it alone". `floor_fit` cannot do that because `{}`
        # (clear) and absent are both falsy and it must tell them apart.
        #
        # `_as_rotation` deliberately does NOT wrap into a range -- the store holds what
        # the user chose and the card wraps at the point of use -- so a junk payload keeps
        # the stored angle instead of silently straightening a room the user had turned.
        if floor_rotation is not None:
            prev = room.get("floor_rotation")
            updates["floor_rotation"] = _as_rotation(
                floor_rotation, float(prev) if isinstance(prev, (int, float)) else 0.0,
            )

        if is_dock_room is not None:
            updates["is_dock_room"] = bool(is_dock_room)

        if is_transition is not None:
            updates["is_transition"] = bool(is_transition)

        if grants_access_to is not None:
            updates["grants_access_to"] = self._normalize_grants_access_to(
                grants_access_to,
                room_id=int(room_id),
            )

        if rules is not None:
            updates["rules"] = self._normalize_room_rules(rules)

        updated_room = self._finalize_room_update(
            {**room, **updates}, vacuum_entity_id=vacuum_entity_id
        )

        previous_room = dict(room)

        # A6-AGX-2 (INSJM6KC): reject what this edit BREAKS, not what the graph already
        # carried. The check below validates the whole post-edit graph and used to
        # refuse on any structural issue at all, so a violation that was already
        # stored blocked edits with nothing to do with it — a fan-speed change, an
        # enable toggle, a colour. Such a violation can genuinely pre-exist:
        # reconciliation rewrites grants through an id remap and de-dupes only
        # WITHIN one room's list, never re-checking the cross-room single-inbound
        # constraint.
        #
        # Baseline is captured BEFORE the mutation, from the same validator, so the
        # two sides are directly comparable.
        baseline_keys = {
            structural_issue_key(issue)
            for issue in self._structural_access_graph_issues(
                self._validate_room_access_graph(managed_rooms=rooms)
            )
        }

        rooms[room_key] = updated_room

        validation = self._validate_room_access_graph(managed_rooms=rooms)

        structural_issues = self._structural_access_graph_issues(validation)
        # Only violations this edit INTRODUCED. A genuinely new one has a fresh
        # key, so the gate still catches it — including "made an existing one
        # worse", because source_room_ids/rooms are part of the key.
        new_structural_issues = [
            issue for issue in structural_issues
            if structural_issue_key(issue) not in baseline_keys
        ]

        # A5-DOCK-1: links without a root are meaningless — every room trips
        # missing_dependency and the map refuses every run. Nothing stopped that
        # being saved: `missing_dock_room` has been absent from the structural
        # set since v0.9.0, while its mirror image `multiple_dock_rooms` IS in it
        # (too many docks refused, zero docks allowed). Chris believed this gate
        # existed; it never did.
        #
        # NOT delta-scoped like the rules above, because "no dock yet" is a
        # BASELINE condition by definition — delta scoping would let every edit
        # through on exactly the maps that need the gate. Two escape hatches
        # instead, both load-bearing:
        #   1. a save that SETS the dock passes, or a fresh map could never get
        #      its first edge (the ordinary path is dock + first children in one
        #      save);
        #   2. a save that changes no LINKS passes, so releasing the dock — and
        #      therefore clearing the graph — stays possible.
        # Only access edits are gated; a colour or fan-speed change on a rootless
        # map is not this rule's business (A6-AGX-2).
        if grants_access_to is not None:
            _has_dock_after = any(
                isinstance(item, dict) and bool(item.get("is_dock_room", False))
                for item in rooms.values()
            )
            _links_changed = [
                str(value) for value in (previous_room.get("grants_access_to") or [])
            ] != [str(value) for value in (updated_room.get("grants_access_to") or [])]
            if _links_changed and not _has_dock_after:
                rooms[room_key] = previous_room
                return {
                    "ok": False,
                    "vacuum_entity_id": vacuum_entity_id,
                    "map_id": str(map_id),
                    "room_id": int(room_id),
                    "updated": False,
                    "error": "no_dock_room",
                    "reason": "no_dock_room",
                    "reason_detail": (
                        "Set a dock room before linking rooms. The dock room is "
                        "the origin of the access tree."
                    ),
                }

        if new_structural_issues:
            # The rollback stays: a rejected edit must still restore previous_room.
            rooms[room_key] = previous_room
            room_names = {
                _safe_int(item.get("room_id", key), -1): str(item.get("name", f"Room {_safe_int(item.get('room_id', key), -1)}")).strip() or f"Room {_safe_int(item.get('room_id', key), -1)}"
                for key, item in rooms.items()
                if isinstance(item, dict) and _safe_int(item.get("room_id", key), -1) > 0
            }
            return {
                "ok": False,
                "vacuum_entity_id": vacuum_entity_id,
                "map_id": str(map_id),
                "room_id": int(room_id),
                "updated": False,
                "error": "invalid_access_graph",
                "reason": "invalid_access_graph",
                "reason_detail": "The requested access links would make the graph invalid.",
                "issues": [
                    self._format_access_graph_issue(issue=issue, room_names=room_names)
                    for issue in new_structural_issues
                ],
            }

        map_bucket["rooms"] = rooms
        map_bucket["summary"] = build_room_selection_summary(managed_rooms=rooms)
        self._refresh_room_derived_state(
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
        )

        self._notify_rooms_updated(
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
        )

        return {
            "ok": True,
            "vacuum_entity_id": vacuum_entity_id,
            "map_id": str(map_id),
            "room_id": int(room_id),
            "updated": True,
            "profile_name": updated_room["profile_name"],
                "room": rooms[room_key],
        }

    def set_room_access_graph(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        dock_room_id: int | str | None = None,
        edges: list[dict[str, Any]] | None = None,
    ) -> dict[str, Any]:
        """Replace the whole access graph for one map, atomically.

        REPLACE-ALL, deliberately. The access graph is all-or-nothing by design
        (Chris, 2026-08-04) -- blank or complete, with no half-configured state --
        and N per-room ``update_room_fields`` calls cannot honour that: the map
        is observably half-built between them, and a browser closed midway
        leaves it that way. One write, one validation, one notify.

        This is also the CLEAR operation. Called with no dock room and no edges
        it blanks the graph, which is the second exit the start refusal names
        ("clear all access settings to allow basic runs") and which previously
        had no service and no button at all (live:AGX-CLEAR-1). Build, rebuild
        and clear being one call is why there is no separate clear service.

        Touches ONLY ``is_dock_room`` and ``grants_access_to``. Rules, enabled,
        order, colours, profiles and ``is_transition`` are left alone --
        ``is_transition`` in particular is never read by
        ``_validate_room_access_graph`` and so is not a graph field at all.

        Refuses STRUCTURAL illegality (self-reference, multiple inbound, cycles,
        unknown targets) without writing anything. Does NOT refuse an incomplete
        graph: completeness is enforced at queue-build time, and refusing it here
        would make a graph unbuildable in stages. An incomplete submission is
        reported instead -- see ``block_code_after``.

        Args:
            vacuum_entity_id: owning vacuum.
            map_id: the map whose graph is being replaced.
            dock_room_id: the room containing the dock, or None to clear it.
            edges: ``[{"from": room_id, "to": room_id}, ...]``. Pairs rather than
                a parent->children mapping because that is what the builder
                produces -- one tap is one edge -- and because pairs are
                order-independent and trivially validatable.

        Returns:
            ``{ok, ...}``; on success also ``block_code_before`` /
            ``block_code_after``, so a caller can tell whether the write actually
            unlocked anything.
        """
        map_bucket = ensure_map_bucket(
            data=self.data,
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
        )
        rooms = map_bucket.get("rooms", {})

        def _refusal(reason: str, detail: str, **extra: Any) -> dict[str, Any]:
            return {
                "ok": False,
                "vacuum_entity_id": vacuum_entity_id,
                "map_id": str(map_id),
                "updated": False,
                "error": reason,
                "reason": reason,
                "reason_detail": detail,
                **extra,
            }

        known_ids = {
            _safe_int(room.get("room_id", key), -1)
            for key, room in rooms.items()
            if isinstance(room, dict)
        }
        known_ids.discard(-1)

        # Baseline BEFORE anything is touched, so "did this unlock me?" is
        # answered against what the user actually had.
        before_validation = self._validate_room_access_graph(managed_rooms=rooms)
        block_code_before = self.access_graph_block_code(rooms, before_validation)

        resolved_dock = _safe_int(dock_room_id, -1) if dock_room_id is not None else -1
        if dock_room_id is not None and resolved_dock not in known_ids:
            return _refusal(
                "room_not_found",
                "The requested dock room is not on this map.",
                block_code_before=block_code_before,
            )

        grants: dict[int, list[int]] = {room_id: [] for room_id in known_ids}
        for edge in edges or []:
            if not isinstance(edge, dict):
                return _refusal(
                    "invalid_edge",
                    "Each edge must be a mapping with 'from' and 'to'.",
                    block_code_before=block_code_before,
                )
            source = _safe_int(edge.get("from"), -1)
            target = _safe_int(edge.get("to"), -1)
            if source not in known_ids or target not in known_ids:
                return _refusal(
                    "room_not_found",
                    f"Edge {source} -> {target} references a room that is not on this map.",
                    block_code_before=block_code_before,
                )
            if target not in grants[source]:
                grants[source].append(target)

        # Build the candidate WITHOUT committing, so a structural refusal leaves
        # the stored graph exactly as it was.
        candidate = {
            key: (
                {
                    **room,
                    "is_dock_room": _safe_int(room.get("room_id", key), -1) == resolved_dock,
                    "grants_access_to": [
                        str(target)
                        for target in grants.get(_safe_int(room.get("room_id", key), -1), [])
                    ],
                }
                if isinstance(room, dict)
                else room
            )
            for key, room in rooms.items()
        }

        validation = self._validate_room_access_graph(managed_rooms=candidate)
        structural_issues = self._structural_access_graph_issues(validation)

        # Hoisted out of the refusal branch so BOTH exits format their issues the same
        # way. This used to return two different shapes under one key: the refusal path
        # formatted (`{code, message, params, room_ids}`), the success path handing back
        # `_validate_room_access_graph`'s RAW internal issues (`{type, room_id, …}`). A
        # consumer written against one broke on the other and the field name gave no
        # warning. Formatted is the convention every other public reader already
        # follows — `_room_access_context`, `get_room_access_editor` and
        # `get_access_graph_health` all emit it; the raw shape is internal to
        # validation, and this was the one place it leaked out.
        room_names = {
            _safe_int(item.get("room_id", key), -1): str(
                item.get("name", f"Room {_safe_int(item.get('room_id', key), -1)}")
            ).strip()
            or f"Room {_safe_int(item.get('room_id', key), -1)}"
            for key, item in candidate.items()
            if isinstance(item, dict) and _safe_int(item.get("room_id", key), -1) > 0
        }

        if structural_issues:
            return _refusal(
                "invalid_access_graph",
                "The requested access graph is structurally invalid and was not saved.",
                block_code_before=block_code_before,
                issues=[
                    self._format_access_graph_issue(issue=issue, room_names=room_names)
                    for issue in structural_issues
                ],
            )

        # Commit by MUTATING the stored dict rather than rebinding it. The
        # candidate was built as a fresh mapping so a structural refusal could
        # leave storage untouched, but rebinding map_bucket["rooms"] to it would
        # strand every reference already held to the original dict — which is
        # how update_room_fields does it, and the difference is invisible until
        # something reads through a stale handle.
        for room_key, room_value in candidate.items():
            rooms[room_key] = room_value

        map_bucket["rooms"] = rooms
        map_bucket["summary"] = build_room_selection_summary(managed_rooms=rooms)
        self._refresh_room_derived_state(
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
        )
        self._notify_rooms_updated(
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
        )

        block_code_after = self.access_graph_block_code(rooms, validation)
        return {
            "ok": True,
            "vacuum_entity_id": vacuum_entity_id,
            "map_id": str(map_id),
            "updated": True,
            "dock_room_id": str(resolved_dock) if resolved_dock > 0 else None,
            "rooms_updated": len(known_ids),
            "edge_count": sum(len(targets) for targets in grants.values()),
            # A6-AGX-1's lesson applied to the WRITE side: clearing the graph on a
            # map that has blocker rules moves the user from
            # incomplete_access_graph to access_graph_required_for_rules -- STILL
            # blocked, with a different message. A "clear to unlock" action that
            # silently fails to unlock is the same remediation trap, and this pair
            # is where a caller catches it.
            "block_code_before": block_code_before,
            "block_code_after": block_code_after,
            "blocked_before": block_code_before is not None,
            "blocked_after": block_code_after is not None,
            "blocking_rooms": self.access_graph_block_rooms(rooms, validation),
            # Formatted, like the refusal path above and every other public reader.
            # These are the NON-structural leftovers — an incomplete graph is reported
            # rather than refused — so the list is routinely non-empty on success, which
            # is exactly why its shape has to be the one a consumer already handles.
            "issues": [
                self._format_access_graph_issue(issue=issue, room_names=room_names)
                for issue in validation.get("issues", [])
                if isinstance(issue, dict)
            ],
        }

    # ------------------------------------------------------------------
    # Room / map management
    #
    # INC63FDF enforced at `rooms/room_crud.py#INC63FDF` — reference, not a second home.
    # discover_rooms / save_managed_rooms / rebuild_map replace a stored room map
    # wholesale, and the no-empty-replacement guard lives BEHIND these facades on
    # purpose (RP-005). Do NOT add a second copy here: a guard written twice is how
    # this rule fails, and these delegators cannot see the stored map to compare.
    # ------------------------------------------------------------------

    def discover_rooms(self, **kwargs) -> dict:
        """Delegate to RoomMapManager."""
        return self.room_map.discover_rooms(**kwargs)

    def reconcile_room(self, **kwargs) -> dict:
        """Delegate to RoomMapManager."""
        return self.room_map.reconcile_room(**kwargs)

    def save_managed_rooms(self, **kwargs) -> dict:
        """Delegate to RoomMapManager."""
        return self.room_map.save_managed_rooms(**kwargs)

    def get_managed_rooms(self, **kwargs) -> dict:
        """Delegate to RoomMapManager."""
        return self.room_map.get_managed_rooms(**kwargs)

    def remove_map(self, **kwargs) -> dict:
        """Delegate to RoomMapManager."""
        return self.room_map.remove_map(**kwargs)

    def get_vacuum_maps(self, **kwargs) -> dict:
        """Delegate to RoomMapManager."""
        return self.room_map.get_vacuum_maps(**kwargs)

    def rebuild_map(self, **kwargs) -> dict:
        """Delegate to RoomMapManager."""
        return self.room_map.rebuild_map(**kwargs)

    # ------------------------------------------------------------------
    # anchor: BN13R22S
    # Queue / payload building
    # ------------------------------------------------------------------

    def build_queue(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
    ) -> dict[str, Any]:
        """Build queue from enabled rooms in one map."""
        map_bucket = get_map_bucket(
            data=self.data,
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
        )

        managed_rooms = map_bucket.get("rooms", {})

        payload = build_queue_from_managed_rooms(
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
            managed_rooms=managed_rooms,
        )

        self.data.setdefault("queue", {})
        self.data["queue"].setdefault(vacuum_entity_id, {})
        self.data["queue"][vacuum_entity_id][str(map_id)] = payload

        runtime = self.ensure_runtime(vacuum_entity_id)
        runtime.selected_map_id = str(map_id)
        runtime.queue_room_ids = payload.get("queue_room_ids", [])

        return payload

    def set_rooms_enabled_subset(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        room_ids: list[int] | list[str],
    ) -> dict[str, Any]:
        """Enable only the specified rooms and disable all others on the map.

        Does not change any other room settings.  Rebuilds the queue summary
        and fires the rooms-updated notification.  Returns a summary dict with
        ``enabled_count`` and ``total_count``.
        """
        map_bucket = ensure_map_bucket(
            data=self.data,
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
        )
        rooms = map_bucket.get("rooms", {})
        if not isinstance(rooms, dict):
            rooms = {}

        wanted: set[str] = {str(int(rid)) for rid in room_ids if str(rid).strip()}

        for room_key, room_data in list(rooms.items()):
            if not isinstance(room_data, dict):
                continue
            rooms[room_key] = {**room_data, "enabled": room_key in wanted}

        map_bucket["rooms"] = rooms
        map_bucket["summary"] = build_room_selection_summary(managed_rooms=rooms)

        self._refresh_room_derived_state(
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
        )
        self._notify_rooms_updated(
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
        )

        enabled_count = sum(
            1 for r in rooms.values() if isinstance(r, dict) and r.get("enabled")
        )
        return {
            "vacuum_entity_id": vacuum_entity_id,
            "map_id": str(map_id),
            "enabled_count": enabled_count,
            "total_count": len(rooms),
            "wanted_room_ids": sorted(wanted),
        }

    def get_queue_state(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
    ) -> dict[str, Any]:
        """Return queue state for one vacuum/map."""
        return (
            self.data.get("queue", {})
            .get(vacuum_entity_id, {})
            .get(
                str(map_id),
                {
                    "vacuum_entity_id": vacuum_entity_id,
                    "map_id": str(map_id),
                    "room_count": 0,
                    "queue_room_ids": [],
                    "queue_rooms": [],
                },
            )
        )

    def clear_queue(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
    ) -> dict[str, Any]:
        """Clear queue state for one vacuum/map — rooms AND their breaks.

        RP-021c / #8:A4-PP-RP-4. The live queue has TWO backings: the enabled
        rooms, and the charge/wait/zone breaks interleaved between them
        (``map_bucket["queue_breaks"]``). This method used to empty only the
        first, so "Clear queue" on the card left the breaks behind with no rooms
        to sit between — and the next composition inherited them, landing a
        charge break after an arbitrary room of a run that never asked for one.

        The rule is not new here; ``_clear_selection_after_start`` already states
        it for the post-run path: "both backings must reset together; clearing
        only rooms leaves a trailing zone/wait as an orphan chip in the composer".
        That predicate simply had a shorter copy at this seam. The shorter copy
        was the bug.
        """
        self.data.setdefault("queue", {})
        self.data["queue"].setdefault(vacuum_entity_id, {})
        self.data["queue"][vacuum_entity_id][str(map_id)] = {
            "vacuum_entity_id": vacuum_entity_id,
            "map_id": str(map_id),
            "room_count": 0,
            "queue_room_ids": [],
            "queue_rooms": [],
        }

        map_bucket = ensure_map_bucket(
            data=self.data, vacuum_entity_id=vacuum_entity_id, map_id=str(map_id)
        )
        _had_breaks = bool(map_bucket.get("queue_breaks"))
        map_bucket["queue_breaks"] = []
        # Drop the applied-profile provenance too: with the queue emptied there is
        # no longer a profile this queue "came from", and a stale tag would claim
        # otherwise to the card and to diagnostics.
        map_bucket.pop("queue_source", None)

        runtime = self.ensure_runtime(vacuum_entity_id)
        runtime.queue_room_ids = []

        if _had_breaks:
            # Only when something actually went: the composer renders breaks, so a
            # cleared break that never announces itself leaves a stale chip on the
            # card until some unrelated refresh happens to redraw it.
            self._notify_rooms_updated(
                vacuum_entity_id=vacuum_entity_id, map_id=str(map_id)
            )

        return self.get_queue_state(
            vacuum_entity_id=vacuum_entity_id,
            map_id=map_id,
        )

    # ------------------------------------------------------------------
    # Live-queue break steps — ad-hoc stepped composition
    #
    # The live queue can carry charge/wait BREAKS interleaved with rooms,
    # stored per-map in ``map_bucket["queue_breaks"]`` as an ordered list of
    # ``{after_index, step}`` entries. A break sits AFTER the ``after_index``-th
    # enabled room IN ORDER, so it survives room reordering. ``get_queue_steps``
    # derives the queue as a run-profile-shaped ``steps`` list (room_groups
    # between breaks) via the SAME ``normalize_run_profile_steps`` — so dispatch
    # (planning/run_plan), the stepped preview, and save-as-profile all consume
    # identical input. A break must sit between two rooms, so ``after_index`` is
    # clamped to an interior slot [1, room_count-1] at add time.
    # ------------------------------------------------------------------

    def _map_queue_breaks(self, map_bucket: dict[str, Any]) -> list[dict[str, Any]]:
        """Ordered, validated ``{after_index, step}`` breaks stored on one map."""
        raw = map_bucket.get("queue_breaks")
        out: list[dict[str, Any]] = []
        for entry in raw if isinstance(raw, list) else []:
            if not isinstance(entry, dict):
                continue
            after = _safe_int(entry.get("after_index"), 0)
            normalized = self.profiles.normalize_run_profile_steps([entry.get("step")])
            if after >= 1 and normalized:
                out.append({"after_index": after, "step": normalized[0]})
        out.sort(key=lambda e: e["after_index"])
        return out

    def _enabled_rooms_in_order(
        self, map_bucket: dict[str, Any], vacuum_entity_id: str, map_id: str
    ) -> list[dict[str, Any]]:
        """Enabled rooms for one map, in queue order, WITH their metadata.

        live:QUEUE-READ-1. ``build_queue_from_managed_rooms`` already resolves
        name / slug / order / profile_name for every enabled room; the id-only
        sibling below threw all of that away, which is why ``get_queue_steps``
        could describe the queue's STRUCTURE but not name a single room in it,
        and ``get_queue_state`` had to exist alongside it to supply the names.
        Two services each half-answering "what is queued" is the wrong rung of
        the de-dup ladder; keeping the metadata here is what makes the steps
        response complete enough for the other to retire.
        """
        payload = build_queue_from_managed_rooms(
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
            managed_rooms=map_bucket.get("rooms", {}),
        )
        return [
            room
            for room in (payload.get("queue_rooms", []) or [])
            if _safe_int(room.get("room_id"), -1) > 0
        ]

    def _enabled_room_ids_in_order(
        self, map_bucket: dict[str, Any], vacuum_entity_id: str, map_id: str
    ) -> list[int]:
        """Enabled room ids for one map, in queue order. Derived from the
        metadata-carrying sibling so the two can never disagree about ORDER."""
        return [
            _safe_int(room.get("room_id"), -1)
            for room in self._enabled_rooms_in_order(map_bucket, vacuum_entity_id, map_id)
        ]

    # anchor: RNC6DK2S  the queue-steps INTERLEAVE (a break with after_index K sits
    # after the K-th room) -- the replica set. Rederived card-side in
    # src/state/steps-queue-order.js so the editor can preview without a round trip.
    def get_queue_steps(
        self, *, vacuum_entity_id: str, map_id: str
    ) -> dict[str, Any]:
        """Derive the live queue as an ordered STEPS list (room_groups + breaks),
        byte-identical in shape to a run-profile steps list."""
        map_bucket = get_map_bucket(
            data=self.data, vacuum_entity_id=vacuum_entity_id, map_id=str(map_id)
        )
        ordered_rooms = self._enabled_rooms_in_order(
            map_bucket, vacuum_entity_id, map_id
        )
        breaks = self._map_queue_breaks(map_bucket)

        steps: list[dict[str, Any]] = []
        group: list[dict[str, Any]] = []
        bi = 0
        for i, room in enumerate(ordered_rooms):
            while bi < len(breaks) and breaks[bi]["after_index"] == i:
                if group:
                    steps.append({"type": "room_group", "rooms": group})
                    group = []
                steps.append(dict(breaks[bi]["step"]))
                bi += 1
            # live:QUEUE-READ-1 — carry the room's IDENTITY, not just its id. This
            # was `{"room_id": rid}`, which left a caller able to see that the plan
            # is "clean, wait 2 min, clean two more" but unable to say WHICH rooms,
            # so rendering the live plan needed a second service. room_id stays
            # FIRST and unchanged, so every existing consumer is unaffected.
            group.append(
                {
                    "room_id": _safe_int(room.get("room_id"), -1),
                    "name": room.get("name"),
                    "slug": room.get("slug"),
                    "order": _safe_int(room.get("order"), 999),
                    "profile_name": room.get("profile_name"),
                }
            )
        if group:
            steps.append({"type": "room_group", "rooms": group})
        # Trailing inserted steps (after_index == room count) — a zone cleaned AFTER the last
        # room. The room loop never reaches their index, so drain them here in order. (Only
        # zones can trail; charge/wait are capped to an interior slot.)
        while bi < len(breaks):
            steps.append(dict(breaks[bi]["step"]))
            bi += 1

        try:
            steps = self.profiles.normalize_run_profile_steps(steps)
        except ServiceValidationError:
            # after_index is clamped to an interior slot whenever a break is added, so
            # this should be unreachable — but a room disabled AFTER a break was placed
            # can strand it at the edge. Self-heal rather than let a read crash: the
            # derived queue is recomputed from stored rooms/breaks on every call, so
            # dropping the stranded break here does not lose anything the next add/set
            # can't recreate the same way this queue does today.
            while steps and str(steps[0].get("type", "")).lower() in ("charge_wait", "wait"):
                _LOGGER.info(
                    "get_queue_steps: dropping stranded leading break for %s map %s: %r",
                    vacuum_entity_id, map_id, steps.pop(0),
                )
            while steps and str(steps[-1].get("type", "")).lower() in ("charge_wait", "wait"):
                _LOGGER.info(
                    "get_queue_steps: dropping stranded trailing break for %s map %s: %r",
                    vacuum_entity_id, map_id, steps.pop(),
                )
            steps = self.profiles.normalize_run_profile_steps(steps)
        return {
            "vacuum_entity_id": vacuum_entity_id,
            "map_id": str(map_id),
            "steps": steps,
            # Raw ordered breaks ({after_index, step}) so the card can reconstruct the
            # combined rooms+breaks reorder list without re-deriving from the grouped steps.
            "breaks": breaks,
            # "has_breaks" == "the queue is stepped / non-flat" (kept the name for the card's
            # queueHasBreaks gate). A zone is an inserted step too, so it counts.
            "has_breaks": any(
                step_requires_stepped_execution(s) for s in steps
            ),
        }

    def add_queue_break(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        break_type: str,
        after_index: int,
        target_battery_percent: int | None = None,
        wait_minutes: int | None = None,
    ) -> dict[str, Any]:
        """Insert a charge/wait break after the ``after_index``-th enabled room."""
        map_bucket = ensure_map_bucket(
            data=self.data, vacuum_entity_id=vacuum_entity_id, map_id=str(map_id)
        )
        if str(break_type).strip().lower() == "charge_wait":
            spec = {"type": "charge_wait", "target_battery_percent": target_battery_percent}
        else:
            spec = {"type": "wait", "wait_minutes": wait_minutes}
        normalized = self.profiles.normalize_run_profile_steps([spec])
        if not normalized:
            return {"added": False, "reason": "invalid_break"}

        room_count = len(
            self._enabled_room_ids_in_order(map_bucket, vacuum_entity_id, map_id)
        )
        if room_count < 2:
            return {"added": False, "reason": "needs_two_rooms"}
        after = max(1, min(_safe_int(after_index, 1), room_count - 1))

        breaks = list(map_bucket.get("queue_breaks") or [])
        breaks.append({"after_index": after, "step": normalized[0]})
        map_bucket["queue_breaks"] = breaks

        self._notify_rooms_updated(vacuum_entity_id=vacuum_entity_id, map_id=str(map_id))
        return {
            "added": True,
            **self.get_queue_steps(vacuum_entity_id=vacuum_entity_id, map_id=str(map_id)),
        }

    def add_queue_zone(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        after_index: int,
        zone_ids: list[str],
    ) -> dict[str, Any]:
        """Insert a zone step — clean the named saved zones together in one phase —
        after the ``after_index``-th enabled room. Stored in the same inserted-steps
        (``queue_breaks``) store as a break, so it reorders/removes through the same
        path; a zone is a clean ACTION rather than a pause, which only matters at
        dispatch. Existence + brand caps on zone_ids are enforced at dispatch."""
        map_bucket = ensure_map_bucket(
            data=self.data, vacuum_entity_id=vacuum_entity_id, map_id=str(map_id)
        )
        normalized = self.profiles.normalize_run_profile_steps(
            [{"type": "zone", "zone_ids": zone_ids}]
        )
        if not normalized:
            return {"added": False, "reason": "invalid_zone"}

        room_count = len(
            self._enabled_room_ids_in_order(map_bucket, vacuum_entity_id, map_id)
        )
        if room_count < 2:
            return {"added": False, "reason": "needs_two_rooms"}
        # A zone is a real clean, so it may sit between rooms OR TRAIL (after_index ==
        # room_count, cleaned after the last room). It does not lead — the run opens with a
        # room (pre-clean charge/delays are an automation on start, not a leading step).
        after = max(1, min(_safe_int(after_index, 1), room_count))

        breaks = list(map_bucket.get("queue_breaks") or [])
        breaks.append({"after_index": after, "step": normalized[0]})
        map_bucket["queue_breaks"] = breaks

        self._notify_rooms_updated(vacuum_entity_id=vacuum_entity_id, map_id=str(map_id))
        return {
            "added": True,
            **self.get_queue_steps(vacuum_entity_id=vacuum_entity_id, map_id=str(map_id)),
        }

    def remove_queue_break(
        self, *, vacuum_entity_id: str, map_id: str, index: int
    ) -> dict[str, Any]:
        """Remove the break at ``index`` in the ordered break list."""
        map_bucket = ensure_map_bucket(
            data=self.data, vacuum_entity_id=vacuum_entity_id, map_id=str(map_id)
        )
        breaks = self._map_queue_breaks(map_bucket)
        idx = _safe_int(index, -1)
        if not (0 <= idx < len(breaks)):
            return {"removed": False, "reason": "index_out_of_range"}
        del breaks[idx]
        map_bucket["queue_breaks"] = breaks
        self._notify_rooms_updated(vacuum_entity_id=vacuum_entity_id, map_id=str(map_id))
        return {
            "removed": True,
            **self.get_queue_steps(vacuum_entity_id=vacuum_entity_id, map_id=str(map_id)),
        }

    def clear_queue_breaks(
        self, *, vacuum_entity_id: str, map_id: str
    ) -> dict[str, Any]:
        """Remove all breaks — the queue drops back to a flat clean."""
        map_bucket = ensure_map_bucket(
            data=self.data, vacuum_entity_id=vacuum_entity_id, map_id=str(map_id)
        )
        map_bucket["queue_breaks"] = []
        self._notify_rooms_updated(vacuum_entity_id=vacuum_entity_id, map_id=str(map_id))
        return self.get_queue_steps(vacuum_entity_id=vacuum_entity_id, map_id=str(map_id))

    def set_queue_breaks(
        self, *, vacuum_entity_id: str, map_id: str, breaks: list[dict[str, Any]]
    ) -> dict[str, Any]:
        """Replace ALL queue breaks wholesale — the single primitive behind reorder and
        param-edit (mirrors ``set_run_profile_steps``: the card sends the full desired list,
        so there is no per-break index-shift to reason about).

        Each entry: ``{after_index, break_type|type, target_battery_percent?, wait_minutes?}``.
        after_index is clamped to ``[1, room_count-1]``; entries that fail normalize are dropped;
        ties on after_index keep input order (stable sort) so two breaks between the same rooms
        preserve the caller's sequence. With fewer than two rooms, breaks are meaningless -> clear.
        """
        map_bucket = ensure_map_bucket(
            data=self.data, vacuum_entity_id=vacuum_entity_id, map_id=str(map_id)
        )
        room_count = len(
            self._enabled_room_ids_in_order(map_bucket, vacuum_entity_id, map_id)
        )
        if room_count < 2:
            map_bucket["queue_breaks"] = []
            self._notify_rooms_updated(
                vacuum_entity_id=vacuum_entity_id, map_id=str(map_id)
            )
            return {
                "set": False,
                "reason": "needs_two_rooms",
                **self.get_queue_steps(
                    vacuum_entity_id=vacuum_entity_id, map_id=str(map_id)
                ),
            }

        out: list[dict[str, Any]] = []
        for entry in breaks if isinstance(breaks, list) else []:
            if not isinstance(entry, dict):
                continue
            btype = str(entry.get("break_type") or entry.get("type") or "").strip().lower()
            if btype == "charge_wait":
                spec = {
                    "type": "charge_wait",
                    "target_battery_percent": entry.get("target_battery_percent"),
                }
            elif btype == "wait":
                spec = {"type": "wait", "wait_minutes": entry.get("wait_minutes")}
            elif btype == "zone":
                spec = {"type": "zone", "zone_ids": entry.get("zone_ids")}
            else:
                continue
            normalized = self.profiles.normalize_run_profile_steps([spec])
            if not normalized:
                continue
            # A zone may trail (after_index == room_count); a charge/wait is capped to an
            # interior slot (void at the tail). Neither leads.
            max_after = room_count if btype == "zone" else room_count - 1
            after = max(1, min(_safe_int(entry.get("after_index"), 1), max_after))
            out.append({"after_index": after, "step": normalized[0]})

        out.sort(key=lambda e: e["after_index"])
        map_bucket["queue_breaks"] = out
        self._notify_rooms_updated(vacuum_entity_id=vacuum_entity_id, map_id=str(map_id))
        return {
            "set": True,
            **self.get_queue_steps(vacuum_entity_id=vacuum_entity_id, map_id=str(map_id)),
        }

    def _resolve_saved_zone_rects(
        self, *, vacuum_entity_id: str, map_id: str, zone_ids: list[str]
    ) -> list[list[float]]:
        """Resolve saved-zone ids to normalized bbox rects ``[x0,y0,x1,y1]`` from the
        map's ``saved_zones`` store, for a zone STEP's dispatch.

        Mirrors mapping_services._handle_clean_saved_zones' resolution (a zone's
        geometry point list -> its bounding rect). Missing / degenerate zones are
        silently skipped (the step keeps whatever resolves); brand zone COUNT + SIZE
        caps (Eufy 10 / S6 5) are enforced downstream in dispatch_zone_clean."""
        map_bucket = get_map_bucket(
            data=self.data, vacuum_entity_id=vacuum_entity_id, map_id=str(map_id)
        )
        zones_store = (map_bucket or {}).get("saved_zones") or {}
        rects: list[list[float]] = []
        for zid in zone_ids or []:
            zone = zones_store.get(str(zid))
            if not isinstance(zone, dict):
                continue
            pts = [
                p for p in (zone.get("geometry") or [])
                if isinstance(p, (list, tuple)) and len(p) == 2
            ]
            if len(pts) < 3:
                continue
            xs = [float(p[0]) for p in pts]
            ys = [float(p[1]) for p in pts]
            rects.append([min(xs), min(ys), max(xs), max(ys)])
        return rects

    # ------------------------------------------------------------------
    # anchor: BNXJC33C
    # Run profiles — delegates to ProfileManager
    # ------------------------------------------------------------------

    def get_saved_run_profiles(self, **kwargs) -> dict[str, Any]:
        """Return saved run profiles — delegates to ProfileManager."""
        return self.profiles.get_saved_run_profiles(**kwargs)

    def save_run_profile(self, **kwargs) -> dict[str, Any]:
        """Save current room selection as run profile — delegates to ProfileManager."""
        return self.profiles.save_run_profile(**kwargs)

    def set_run_profile_steps(self, **kwargs) -> dict[str, Any]:
        """Replace a saved profile's ordered steps — delegates to ProfileManager."""
        return self.profiles.set_run_profile_steps(**kwargs)

    def overwrite_run_profile(self, **kwargs) -> dict[str, Any]:
        """Overwrite one saved run profile — delegates to ProfileManager."""
        return self.profiles.overwrite_run_profile(**kwargs)

    def rename_run_profile(self, **kwargs) -> dict[str, Any]:
        """Rename one saved run profile — delegates to ProfileManager."""
        return self.profiles.rename_run_profile(**kwargs)

    def delete_run_profile(self, **kwargs) -> dict[str, Any]:
        """Delete one saved run profile — delegates to ProfileManager."""
        return self.profiles.delete_run_profile(**kwargs)

    def apply_run_profile(self, **kwargs) -> dict[str, Any]:
        """Apply a saved run profile to room settings — delegates to ProfileManager."""
        return self.profiles.apply_run_profile(**kwargs)

    # ------------------------------------------------------------------
    # anchor: BNKAQANF
    # Access graph — delegates to AccessGraphManager
    # ------------------------------------------------------------------

    def _normalize_grants_access_to(self, raw_value, *, room_id: int):
        """Delegate to AccessGraphManager."""
        return self.access_graph._normalize_grants_access_to(raw_value, room_id=room_id)

    def _normalize_room_rules(self, raw_rules):
        """Delegate to AccessGraphManager."""
        return self.access_graph._normalize_room_rules(raw_rules)

    def _validate_room_access_graph(self, *, managed_rooms):
        """Delegate to AccessGraphManager."""
        return self.access_graph._validate_room_access_graph(managed_rooms=managed_rooms)

    def _structural_access_graph_issues(self, validation):
        """Delegate to AccessGraphManager."""
        return self.access_graph._structural_access_graph_issues(validation)

    def _format_access_graph_issue(self, *, issue, room_names):
        """Delegate to AccessGraphManager."""
        return self.access_graph._format_access_graph_issue(issue=issue, room_names=room_names)

    def _normalized_managed_rooms_with_automation(self, *, vacuum_entity_id: str, map_id: str):
        """Delegate to AccessGraphManager."""
        return self.access_graph._normalized_managed_rooms_with_automation(
            vacuum_entity_id=vacuum_entity_id,
            map_id=map_id,
        )

    def _build_room_access_views(self, *, managed_rooms):
        """Delegate to AccessGraphManager."""
        return self.access_graph._build_room_access_views(managed_rooms=managed_rooms)

    def _access_graph_state(self, managed_rooms=None, validation=None, **kwargs):
        """Delegate to AccessGraphManager."""
        _rooms = managed_rooms if managed_rooms is not None else kwargs.get("managed_rooms")
        return self.access_graph._access_graph_state(_rooms, validation)

    def _any_rooms_have_rules(self, managed_rooms=None, **kwargs):
        """Delegate to AccessGraphManager."""
        _rooms = managed_rooms if managed_rooms is not None else kwargs.get("managed_rooms")
        return self.access_graph._any_rooms_have_rules(_rooms)

    def access_graph_block_code(self, managed_rooms=None, validation=None, **kwargs):
        """Delegate to AccessGraphManager. A6-AGX-1 — the ONE owner of 'do runs
        block on the access graph?', shared by the start gate and the health
        diagnostic so the two cannot answer differently."""
        _rooms = managed_rooms if managed_rooms is not None else kwargs.get("managed_rooms")
        return self.access_graph.access_graph_block_code(_rooms, validation)

    def access_graph_block_rooms(self, managed_rooms=None, validation=None, **kwargs):
        """Delegate to AccessGraphManager. A5-AG-2 — the companion to
        access_graph_block_code: which rooms the refusal is about, so the start
        path can name them instead of refusing an eleven-room map anonymously."""
        _rooms = managed_rooms if managed_rooms is not None else kwargs.get("managed_rooms")
        return self.access_graph.access_graph_block_rooms(_rooms, validation)

    def _room_rule_matches(self, rule):
        """Delegate to AccessGraphManager."""
        return self.access_graph._room_rule_matches(rule)

    def get_room_access_editor(self, **kwargs):
        """Return access editor payload — delegates to AccessGraphManager."""
        return self.access_graph.get_room_access_editor(**kwargs)

    def get_access_graph_health(self, **kwargs):
        """Return access graph health — delegates to AccessGraphManager."""
        return self.access_graph.get_access_graph_health(**kwargs)


    # ------------------------------------------------------------------
    # anchor: BN078651
    # Run planning -- delegates to RunPlanManager
    # ------------------------------------------------------------------

    def _room_estimate_minutes_map(self, *, vacuum_entity_id, map_id):
        """Delegate to RunPlanManager."""
        return self.run_plan._room_estimate_minutes_map(
            vacuum_entity_id=vacuum_entity_id, map_id=map_id
        )

    def _build_blocked_room_entry(self, **kwargs):
        """Delegate to RunPlanManager."""
        return self.run_plan._build_blocked_room_entry(**kwargs)

    def get_runtime_path_block_report(self, **kwargs):
        """Delegate to RunPlanManager."""
        return self.run_plan.get_runtime_path_block_report(**kwargs)

    def _build_modified_room_entry(self, **kwargs):
        """Delegate to RunPlanManager."""
        return self.run_plan._build_modified_room_entry(**kwargs)

    def _confirmation_token_for_preflight(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        selected_room_ids,
        included_room_ids,
        blocked_room_ids,
    ):
        """Delegate to RunPlanManager."""
        return self.run_plan._confirmation_token_for_preflight(  # pragma: no cover - uncalled delegator, anchor CNCCC0CJ
            vacuum_entity_id=vacuum_entity_id,
            map_id=map_id,
            selected_room_ids=selected_room_ids,
            included_room_ids=included_room_ids,
            blocked_room_ids=blocked_room_ids,
        )

    def _update_room_rule_status_snapshot(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        managed_rooms: dict[str, dict[str, Any]],
        selected_room_ids: list[int],
        included_room_ids: list[int],
        blocked_rooms: list[dict[str, Any]],
        modified_rooms: list[dict[str, Any]],
        preflight: dict[str, Any],
    ) -> None:
        """Store a per-room rule/preflight evaluation snapshot and fire the update callback."""
        selected_set = {int(room_id) for room_id in selected_room_ids}
        included_set = {int(room_id) for room_id in included_room_ids}
        blocked_by_room_id: dict[int, dict[str, Any]] = {
            _safe_int(item.get("room_id"), -1): item
            for item in blocked_rooms
            if isinstance(item, dict) and _safe_int(item.get("room_id"), -1) > 0
        }
        modified_by_room_id: dict[int, dict[str, Any]] = {
            _safe_int(item.get("room_id"), -1): item
            for item in modified_rooms
            if isinstance(item, dict) and _safe_int(item.get("room_id"), -1) > 0
        }

        evaluation_at = _iso_now()
        status_root = self.data.setdefault("room_rule_status", {})
        vacuum_status = status_root.setdefault(vacuum_entity_id, {})
        map_status = vacuum_status.setdefault(str(map_id), {})

        changed = False
        for room_key, room in managed_rooms.items():
            if not isinstance(room, dict):
                continue
            room_id = _safe_int(room.get("room_id", room_key), -1)
            if room_id <= 0:
                continue

            blocked = blocked_by_room_id.get(room_id)
            modified = modified_by_room_id.get(room_id)
            selected = room_id in selected_set
            included = room_id in included_set

            if not selected:
                result = "not_selected"
            elif blocked and modified:
                result = "blocked_and_modified"
            elif blocked:
                result = "blocked"
            elif modified:
                result = "modified"
            else:
                result = "allowed"

            prior = map_status.get(str(room_id), {})
            next_entry: dict[str, Any] = {
                "room_id": room_id,
                "map_id": str(map_id),
                "room_name": str(room.get("name", f"Room {room_id}")).strip() or f"Room {room_id}",
                "last_evaluated_at": evaluation_at,
                "last_result": result,
                "last_selected": selected,
                "last_included": included,
                "last_block_reason": blocked.get("reason") if blocked else None,
                "last_block_source": blocked.get("source") if blocked else None,
                "last_blocked_by_room_id": (
                    str(blocked.get("blocked_by_room_id"))
                    if blocked and blocked.get("blocked_by_room_id") not in (None, "")
                    else None
                ),
                "last_blocked_by_room_name": blocked.get("blocked_by_room_name") if blocked else None,
                "last_triggered_rule_ids": sorted(
                    {
                        str(v)
                        for v in (
                            ([blocked.get("triggered_rule_id")] if blocked and blocked.get("triggered_rule_id") else [])
                            + (list(modified.get("triggered_rule_ids", [])) if modified else [])
                        )
                        if str(v).strip()
                    }
                ),
                "last_modifier_changes": dict(modified.get("changes", {})) if modified else {},
                "last_requires_confirmation": bool(preflight.get("requires_confirmation", False)),
                "last_preflight_reason": str(preflight.get("reason", "ready")).strip() or "ready",
                "last_warning_codes": (
                    list(preflight.get("warnings", []))
                    if isinstance(preflight.get("warnings"), list)
                    else []
                ),
                "last_evaluation_scope": "start_preflight",
            }

            if next_entry != prior:
                map_status[str(room_id)] = next_entry
                changed = True

        if changed:
            self._notify_room_rule_status_updated(
                vacuum_entity_id=vacuum_entity_id,
                map_id=str(map_id),
            )

    def get_room_rule_status(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        room_id: int | str,
    ) -> dict[str, Any]:
        """Return the latest stored rule/preflight evaluation status for one room."""
        map_id_str = str(map_id)
        room_id_int = _safe_int(room_id, -1)
        room = (
            self.data.get("maps", {})
            .get(vacuum_entity_id, {})
            .get(map_id_str, {})
            .get("rooms", {})
            .get(str(room_id_int), {})
        )
        room_name = str(room.get("name", f"Room {room_id_int}")).strip() or f"Room {room_id_int}"

        entry = (
            self.data.get("room_rule_status", {})
            .get(vacuum_entity_id, {})
            .get(map_id_str, {})
            .get(str(room_id_int), {})
        )
        if not isinstance(entry, dict):
            entry = {}

        return {
            "vacuum_entity_id": vacuum_entity_id,
            "map_id": map_id_str,
            "room_id": str(room_id_int),
            "room_name": room_name,
            "last_evaluated_at": entry.get("last_evaluated_at"),
            "last_result": entry.get("last_result", "never"),
            "last_selected": bool(entry.get("last_selected", False)),
            "last_included": bool(entry.get("last_included", False)),
            "last_block_reason": entry.get("last_block_reason"),
            "last_block_source": entry.get("last_block_source"),
            "last_blocked_by_room_id": entry.get("last_blocked_by_room_id"),
            "last_blocked_by_room_name": entry.get("last_blocked_by_room_name"),
            "last_triggered_rule_ids": (
                list(entry.get("last_triggered_rule_ids", []))
                if isinstance(entry.get("last_triggered_rule_ids"), list)
                else []
            ),
            "last_modifier_changes": (
                dict(entry.get("last_modifier_changes", {}))
                if isinstance(entry.get("last_modifier_changes"), dict)
                else {}
            ),
            "last_requires_confirmation": bool(entry.get("last_requires_confirmation", False)),
            "last_preflight_reason": entry.get("last_preflight_reason"),
            "last_warning_codes": (
                list(entry.get("last_warning_codes", []))
                if isinstance(entry.get("last_warning_codes"), list)
                else []
            ),
            "last_evaluation_scope": entry.get("last_evaluation_scope"),
        }

    # ------------------------------------------------------------------
    # anchor: BNASDHS6
    # Room history cache and accessors
    # ------------------------------------------------------------------

    @staticmethod
    def _room_mode_uses_vacuum(clean_mode: Any) -> bool:
        """Return whether one room clean mode includes vacuuming."""
        mode = str(clean_mode or "").strip().lower()
        return mode in {"vacuum", "vacuum_mop"} or "vacuum" in mode

    @staticmethod
    def _room_mode_uses_mop(clean_mode: Any) -> bool:
        """Return whether one room clean mode includes mopping.

        The exact-set arm this used to carry — ``mode in {"mop", "vacuum_mop"}`` —
        was DEAD: the substring test beside it subsumed every value the set could
        match. It was also, character for character, the expression that lost Edge
        Mopping on the read path in issue #48. A future tidy-up deleting the
        "redundant" substring half would have reintroduced that bug exactly.
        """
        return may_wet_floor(clean_mode)

    def _ensure_room_history_cache(self, *, vacuum_entity_id: str) -> None:
        """Schedule a room-history cache preload if one is not already in progress."""
        vacuum_key = str(vacuum_entity_id)
        if vacuum_key in self._room_history_cache_ready:
            return
        if vacuum_key in self._room_history_cache_loading:
            return
        self.hass.async_create_task(
            self.async_preload_room_history_cache(vacuum_entity_id=vacuum_key)
        )

    def _load_room_history_cache_sync(self, vacuum_entity_id: str) -> dict[str, Any] | None:
        """Build and return room-history data from the learning store (executor thread).

        All state is local until the caller writes the result back to self.data
        on the event loop.
        """
        vacuum_key = str(vacuum_entity_id)
        temp_root: dict[str, Any] = {vacuum_key: {}}
        try:
            from ..learning.history_store import LearningHistoryStore

            store = LearningHistoryStore(self.hass)
            index_payload = store.load_jobs_index(vacuum_entity_id=vacuum_key)
            entries = (
                index_payload.get("jobs", [])
                if isinstance(index_payload, dict)
                else []
            )
            _is_old_index_format = (
                isinstance(entries, list)
                and bool(entries)
                and isinstance(entries[0], dict)
                and "rooms" in entries[0]
                and "status" not in entries[0]
            )
            loaded_from_index = False

            if _is_old_index_format:
                for entry in entries:
                    self._ingest_jobs_index_entry_into_room_history(
                        vacuum_entity_id=vacuum_key,
                        index_entry=entry,
                        _history_root=temp_root,
                    )
                loaded_from_index = True

            if not loaded_from_index:
                completed_jobs = store.load_all_completed_jobs(
                    vacuum_entity_id=vacuum_key,
                )
                for completed_job in completed_jobs:
                    self._ingest_completed_job_into_room_history(
                        vacuum_entity_id=vacuum_key,
                        completed_job=completed_job,
                        _history_root=temp_root,
                    )
        except Exception:
            _LOGGER.exception(  # pragma: no cover
                "Failed rebuilding room history cache for %s", vacuum_key
            )
            # RP-006 (INIT-2): failure must be DISTINGUISHABLE from "no history".
            # Returning the partial dict here let the caller replace the persisted
            # cache with whatever survived the crash — and mark it ready.
            return None
        return temp_root.get(vacuum_key, {})

    async def async_preload_room_history_cache(
        self,
        *,
        vacuum_entity_id: str,
    ) -> None:
        """Load one vacuum's room-history cache without blocking the event loop."""
        vacuum_key = str(vacuum_entity_id)
        if vacuum_key in self._room_history_cache_ready:
            return
        if vacuum_key in self._room_history_cache_loading:
            return
        self._room_history_cache_loading.add(vacuum_key)
        try:
            vacuum_history = await self.hass.async_add_executor_job(
                self._load_room_history_cache_sync,
                vacuum_key,
            )
            if vacuum_history is None:
                # RP-006 (INIT-2): the rebuild FAILED. Keep the persisted cache
                # exactly as it is and do NOT mark ready — the next trigger
                # retries. Assigning the partial result here used to replace real
                # history with whatever survived the crash.
                _LOGGER.warning(
                    "room-history rebuild failed for %s; keeping the persisted "
                    "cache and retrying on the next trigger",
                    vacuum_key,
                )
                return
            # RP-006 (CB-2): finalizes that landed DURING the executor await have
            # already ingested into the live dict; a plain assignment would lose
            # them. Merge the rebuilt history in with the same newer-wins rule the
            # ingest path uses, so neither side's newer timestamps are lost.
            live_history = self.data.setdefault("room_history", {}).setdefault(
                vacuum_key, {}
            )
            for map_id, rebuilt_rooms in vacuum_history.items():
                if not isinstance(rebuilt_rooms, dict):
                    continue
                live_map = live_history.setdefault(map_id, {})
                for room_key, rebuilt_entry in rebuilt_rooms.items():
                    if not isinstance(rebuilt_entry, dict):
                        continue
                    current = dict(live_map.get(room_key, {}))
                    merged = dict(current)
                    merged.update(
                        {k: rebuilt_entry[k] for k in ("room_id", "map_id", "room_name")
                         if k in rebuilt_entry}
                    )
                    for field in ("last_cleaned_at", "last_vacuumed_at", "last_mopped_at"):
                        rebuilt_dt = parse_timestamp(rebuilt_entry.get(field))
                        current_dt = parse_timestamp(current.get(field))
                        if rebuilt_dt is not None and (
                            current_dt is None or rebuilt_dt >= current_dt
                        ):
                            merged[field] = rebuilt_entry[field]
                            if field == "last_cleaned_at" and "last_job_mode" in rebuilt_entry:
                                merged["last_job_mode"] = rebuilt_entry["last_job_mode"]
                    if merged != current:
                        live_map[room_key] = merged
            self._room_history_cache_ready.add(vacuum_key)
            map_ids = list(
                self.data.get("room_history", {}).get(vacuum_key, {}).keys()
            ) or ["unknown"]
            for map_id in map_ids:
                self._notify_room_history_updated(
                    vacuum_entity_id=vacuum_key,
                    map_id=str(map_id),
                )
        finally:
            self._room_history_cache_loading.discard(vacuum_key)

    def _ingest_jobs_index_entry_into_room_history(
        self,
        *,
        vacuum_entity_id: str,
        index_entry: dict[str, Any],
        _history_root: dict[str, Any] | None = None,
    ) -> bool:
        """Merge one jobs-index entry into the room-history cache."""
        if not isinstance(index_entry, dict):
            return False
        ended_at = str(index_entry.get("ended_at") or "").strip()
        ended_dt = parse_timestamp(ended_at)
        if ended_dt is None:
            return False
        map_id = str(index_entry.get("map_id") or "unknown")
        rooms = index_entry.get("rooms", [])
        if not isinstance(rooms, list):
            return False
        history_root = (
            _history_root if _history_root is not None
            else self.data.setdefault("room_history", {})
        )
        vacuum_history = history_root.setdefault(str(vacuum_entity_id), {})
        map_history = vacuum_history.setdefault(map_id, {})
        updated = False
        for room in rooms:
            if not isinstance(room, dict):
                continue
            room_id = _safe_int(room.get("room_id", room.get("id")), -1)
            if room_id <= 0:
                continue
            room_key = str(room_id)
            current = dict(map_history.get(room_key, {}))
            room_name = (
                str(room.get("room_name", room.get("name", current.get("room_name", f"Room {room_id}")))).strip()
                or f"Room {room_id}"
            )

            def _is_newer_idx(field_name: str) -> bool:
                existing_dt = parse_timestamp(current.get(field_name))
                return existing_dt is None or ended_dt >= existing_dt

            next_entry = dict(current)
            next_entry["room_id"] = room_id
            next_entry["map_id"] = map_id
            next_entry["room_name"] = room_name
            if room.get("last_cleaned_at") and _is_newer_idx("last_cleaned_at"):
                next_entry["last_cleaned_at"] = room["last_cleaned_at"]
                next_entry["last_job_mode"] = room.get("clean_mode")
            if room.get("last_vacuumed_at") and _is_newer_idx("last_vacuumed_at"):
                next_entry["last_vacuumed_at"] = room["last_vacuumed_at"]
            if room.get("last_mopped_at") and _is_newer_idx("last_mopped_at"):
                next_entry["last_mopped_at"] = room["last_mopped_at"]
            if next_entry != current:
                map_history[room_key] = next_entry
                updated = True
        return updated

    def _ingest_completed_job_into_room_history(
        self,
        *,
        vacuum_entity_id: str,
        completed_job: dict[str, Any],
        _history_root: dict[str, Any] | None = None,
    ) -> bool:
        """Merge one successful completed job into the room-history cache."""
        if not isinstance(completed_job, dict):
            return False
        if str(completed_job.get("record_type", "")).strip().lower() != "completed_job":
            return False
        outcome = completed_job.get("outcome", {})
        if not isinstance(outcome, dict):
            return False
        if str(outcome.get("status", "")).strip().lower() != "completed":
            return False
        job_info = completed_job.get("job", {})
        if not isinstance(job_info, dict):
            job_info = {}
        ended_at = str(
            job_info.get("ended_at") or completed_job.get("finalized_at") or ""
        ).strip()
        ended_dt = parse_timestamp(ended_at)
        if ended_dt is None:
            return False
        map_id = str(
            completed_job.get("job_profile", {}).get("map_id")
            or completed_job.get("queue", {}).get("map_id")
            or "unknown"
        )
        resolved_rooms = completed_job.get("resolved_rooms", [])
        if not isinstance(resolved_rooms, list):
            return False
        history_root = (
            _history_root if _history_root is not None
            else self.data.setdefault("room_history", {})
        )
        vacuum_history = history_root.setdefault(str(vacuum_entity_id), {})
        map_history = vacuum_history.setdefault(map_id, {})
        updated = False
        for room in resolved_rooms:
            if not isinstance(room, dict):
                continue
            room_id = _safe_int(room.get("room_id", room.get("id")), -1)
            if room_id <= 0:
                continue
            room_key = str(room_id)
            current = dict(map_history.get(room_key, {}))
            room_name = (
                str(room.get("name", current.get("room_name", f"Room {room_id}"))).strip()
                or f"Room {room_id}"
            )
            clean_mode = str(room.get("clean_mode", "")).strip().lower() or None

            def _is_newer_job(field_name: str) -> bool:
                existing_dt = parse_timestamp(current.get(field_name))
                return existing_dt is None or ended_dt >= existing_dt

            next_entry = dict(current)
            next_entry["room_id"] = room_id
            next_entry["map_id"] = map_id
            next_entry["room_name"] = room_name
            if _is_newer_job("last_cleaned_at"):
                next_entry["last_cleaned_at"] = ended_at
                next_entry["last_job_mode"] = clean_mode
            if clean_mode and self._room_mode_uses_vacuum(clean_mode) and _is_newer_job("last_vacuumed_at"):
                next_entry["last_vacuumed_at"] = ended_at
            if clean_mode and self._room_mode_uses_mop(clean_mode) and _is_newer_job("last_mopped_at"):
                next_entry["last_mopped_at"] = ended_at
            if next_entry != current:
                map_history[room_key] = next_entry
                updated = True
        return updated

    def get_room_cleaning_history(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        room_id: int | str,
    ) -> dict[str, Any]:
        """Return the current cleaning-history summary for one room."""
        self._ensure_room_history_cache(vacuum_entity_id=vacuum_entity_id)
        map_id_str = str(map_id)
        room_id_int = _safe_int(room_id, -1)
        room = (
            self.data.get("maps", {})
            .get(vacuum_entity_id, {})
            .get(map_id_str, {})
            .get("rooms", {})
            .get(str(room_id_int), {})
        )
        room_name = str(room.get("name", f"Room {room_id_int}")).strip() or f"Room {room_id_int}"
        entry = (
            self.data.get("room_history", {})
            .get(vacuum_entity_id, {})
            .get(map_id_str, {})
            .get(str(room_id_int), {})
        )
        if not isinstance(entry, dict):
            entry = {}
        now_dt = parse_timestamp(_iso_now())

        def _hours_since(timestamp_value: Any) -> float | None:
            if now_dt is None:
                return None
            value_dt = parse_timestamp(timestamp_value)
            if value_dt is None:
                return None
            return round(max((now_dt - value_dt).total_seconds() / 3600.0, 0.0), 2)

        return {
            "vacuum_entity_id": vacuum_entity_id,
            "map_id": map_id_str,
            "room_id": str(room_id_int),
            "room_name": room_name,
            "last_cleaned_at": entry.get("last_cleaned_at"),
            "last_vacuumed_at": entry.get("last_vacuumed_at"),
            "last_mopped_at": entry.get("last_mopped_at"),
            "hours_since_last_vacuum": _hours_since(entry.get("last_vacuumed_at")),
            "hours_since_last_mop": _hours_since(entry.get("last_mopped_at")),
            "last_job_mode": entry.get("last_job_mode"),
        }

    def _build_effective_start_plan(
        self, *, vacuum_entity_id, map_id, strict_order=False, consume_pending_steps=False,
        global_settings=None,
    ):
        """Delegate to RunPlanManager.

        ⚠ EVERY PARAMETER MUST BE SPELLED HERE TWICE. This wrapper names its arguments
        explicitly rather than taking ``**kwargs``, so a parameter added to the real method
        in `planning/run_plan.py` and not added here is a TypeError at the only call site
        that matters — `start_selected_rooms` — while the plan tests, which hold a
        `RunPlanManager` directly and never cross this wrapper, stay green. That is how
        `global_settings` first shipped: 39 green plan tests over 14 red start tests.
        """
        return self.run_plan._build_effective_start_plan(
            vacuum_entity_id=vacuum_entity_id, map_id=map_id, strict_order=strict_order,
            consume_pending_steps=consume_pending_steps,
            global_settings=global_settings,
        )

    # ------------------------------------------------------------------
    # anchor: BNPN12E3
    # Lifecycle / start status
    # ------------------------------------------------------------------

    def build_room_payload(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
    ) -> dict[str, Any]:
        """Build room_clean payload from one map's queue."""
        map_bucket = get_map_bucket(
            data=self.data,
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
        )

        # Enforce carpet/mop invariants on every room before passing to the payload builder.
        managed_rooms = {
            room_id: self.protected_room_config(
                room_data, vacuum_entity_id=vacuum_entity_id)
            for room_id, room_data in map_bucket.get("rooms", {}).items()
        }

        queue_state = self.get_queue_state(
            vacuum_entity_id=vacuum_entity_id,
            map_id=map_id,
        )

        queue_room_ids = queue_state.get("queue_room_ids", [])
        stored_profiles = self.data.get("profiles", {}).get("room_profiles", {})
        capabilities = self.get_vacuum_capabilities(
            vacuum_entity_id=vacuum_entity_id,
            refresh=False,
        )

        _dispatch_cfg = (_get_adapter_config(vacuum_entity_id) or {}).get("dispatch", {})
        payload = get_dispatch_engine(_dispatch_cfg.get("template")).build_payload(
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
            managed_rooms=managed_rooms,
            queue_room_ids=queue_room_ids,
            stored_profiles=stored_profiles,
            capabilities=capabilities,
            dispatch=_dispatch_cfg,
        )

        self.data.setdefault("payloads", {})
        self.data["payloads"].setdefault(vacuum_entity_id, {})
        self.data["payloads"][vacuum_entity_id][str(map_id)] = payload

        return payload

    def get_payload_state(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
    ) -> dict[str, Any]:
        """Return payload state for one vacuum/map."""
        payload_state = dict(
            self.data.get("payloads", {})
            .get(vacuum_entity_id, {})
            .get(
                str(map_id),
                {
                    "vacuum_entity_id": vacuum_entity_id,
                    "map_id": str(map_id),
                    "payload": {"map_id": str(map_id), "rooms": []},
                    "resolved_rooms": [],
                    "room_count": 0,
                },
        )
        )

        resolved_rooms = payload_state.get("resolved_rooms", [])
        if isinstance(resolved_rooms, list):
            enriched_rooms: list[dict[str, Any]] = []
            for room in resolved_rooms:
                if not isinstance(room, dict):
                    continue
                enriched = dict(room)
                enriched.update(
                    _settings_profile_display(
                        room_name=enriched.get("name") or enriched.get("slug"),
                        selected_profile_name=enriched.get("selected_profile_name"),
                        resolved_profile_name=enriched.get("resolved_profile_name"),
                        clean_mode=enriched.get("clean_mode"),
                        clean_intensity=enriched.get("clean_intensity"),
                        fan_speed=enriched.get("fan_speed"),
                        water_level=enriched.get("water_level"),
                        path_type=enriched.get("path_type"),
                        clean_passes=enriched.get("clean_passes", enriched.get("clean_times", 1)),
                        edge_mopping=enriched.get("edge_mopping"),
                    )
                )
                enriched.update(
                    _room_surface_labels(
                        floor_type=enriched.get("floor_type"),
                    )
                )
                enriched_rooms.append(enriched)
            payload_state["resolved_rooms"] = enriched_rooms

        return payload_state

    def get_lifecycle_state(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        hard_service_states: frozenset[str] | None = None,
        drying_states: frozenset[str] | None = None,
        active_run_task_states: frozenset[str] | None = None,
        active_vacuum_states: frozenset[str] | None = None,
    ) -> dict[str, Any]:
        """Return normalized lifecycle state for one vacuum/map."""
        # Read vocabulary from adapter registry when not supplied by caller.
        # Callers that pass explicit sets (e.g. __init__.py lifecycle listener)
        # bypass this lookup — their values take precedence.
        if any(v is None for v in (hard_service_states, drying_states, active_run_task_states)):
            _vocab = (_get_adapter_config(vacuum_entity_id) or {}).get("vocabulary", {})

            def _vocab_frozenset(key: str, fallback: frozenset[str]) -> frozenset[str]:
                raw = _vocab.get(key)
                if raw:
                    return frozenset(str(s).strip().lower() for s in raw)
                return fallback

            if hard_service_states is None:
                hard_service_states = _vocab_frozenset("hard_service_states", frozenset())
            if drying_states is None:
                drying_states = _vocab_frozenset("drying_states", frozenset())
            if active_run_task_states is None:
                active_run_task_states = _vocab_frozenset("active_run_task_states", frozenset())
        if active_vacuum_states is None:
            active_vacuum_states = HA_ACTIVE_VACUUM_STATES

        _lifecycle_entities = (_get_adapter_config(vacuum_entity_id) or {}).get("entities", {})
        vacuum_state = self.hass.states.get(vacuum_entity_id)
        _ts = _lifecycle_entities.get("task_status")
        task_status_state = self.hass.states.get(_ts) if _ts else None
        _ds = _lifecycle_entities.get("dock_status")
        dock_status_state = self.hass.states.get(_ds) if _ds else None
        _am = _lifecycle_entities.get("active_map")
        active_map_state = self.hass.states.get(_am) if _am else None
        _at = _lifecycle_entities.get("active_cleaning_target")
        active_target_state = self.hass.states.get(_at) if _at else None

        active_job = self.get_active_job(
            vacuum_entity_id=vacuum_entity_id,
            map_id=map_id,
        )
        payload_state = self.get_payload_state(
            vacuum_entity_id=vacuum_entity_id,
            map_id=map_id,
        )

        # Fall back to the active job's room list when the payload has been
        # cleared after job start, so lifecycle metadata reflects the running job.
        if not payload_state.get("resolved_rooms") and active_job.get("resolved_rooms"):
            payload_state = dict(payload_state)
            payload_state["resolved_rooms"] = active_job["resolved_rooms"]
            if not payload_state.get("payload") and active_job.get("payload"):
                payload_state["payload"] = active_job["payload"]

        job_metadata = build_job_metadata_from_payload(payload_state)

        lifecycle = evaluate_job_lifecycle(
            active_job_exists=active_job.get("status") in {"started", "paused"},
            active_cleaning_target=active_target_state.state if active_target_state else None,
            vacuum_state=vacuum_state.state if vacuum_state else None,
            task_status=task_status_state.state if task_status_state else None,
            dock_status=dock_status_state.state if dock_status_state else None,
            active_map_id=active_map_state.state if active_map_state else None,
            selected_map_id=str(map_id),
            job_metadata=job_metadata,
            hard_service_states=hard_service_states,
            drying_states=drying_states,
            active_run_task_states=active_run_task_states,
            active_vacuum_states=active_vacuum_states,
        )

        # Surface active-run error context. ErrorTracker holds the latch
        # in memory (and in storage) — read directly without coupling to
        # robovac_mqtt or duplicating the substring logic. None of the
        # fields below are populated when no active job is in flight or
        # when the run hasn't seen any errors yet.
        from ..const import DATA_ERROR_TRACKER as _DATA_ERROR_TRACKER

        error_tracker = self.hass.data.get(DOMAIN, {}).get(
            _DATA_ERROR_TRACKER
        )
        active_run_latch: dict[str, Any] | None = None
        if error_tracker is not None:
            try:
                active_run_latch = error_tracker.get_active_run_latch(
                    vacuum_entity_id
                )
            except Exception:  # pragma: no cover - defensive
                _LOGGER.debug(
                    "get_lifecycle_state: error_tracker read failed",
                    exc_info=True,
                )

        # Override the generic vacuum_busy / similar lifecycle message
        # with the actual error string when an error is observed mid-run.
        # Recovered-sticky mode uses a "had errors, last: …" framing so the
        # UI can communicate that the vacuum kept going after the fault.
        lifecycle_message = lifecycle["message"]
        if isinstance(active_run_latch, dict):
            error_count = int(active_run_latch.get("error_count") or 0)
            if error_count > 0:
                current_msg = active_run_latch.get("current_message") or ""
                if current_msg:
                    lifecycle_message = current_msg
                else:
                    # Derive from latest entry when current is blank
                    # (recovered mid-run).
                    entries = active_run_latch.get("errors") or []
                    last_msg = (
                        entries[-1].get("message")
                        if entries and isinstance(entries[-1], dict)
                        else None
                    )
                    if last_msg:
                        lifecycle_message = (
                            f"Run had {error_count} error(s); last: {last_msg}"
                        )

        has_error = bool(
            isinstance(active_run_latch, dict)
            and (active_run_latch.get("error_count") or 0) > 0
        )

        return {
            "vacuum_entity_id": vacuum_entity_id,
            "map_id": str(map_id),
            "active_map_id": active_map_state.state if active_map_state else None,
            "active_cleaning_target": active_target_state.state if active_target_state else None,
            "vacuum_state": vacuum_state.state if vacuum_state else None,
            "vacuum_state_label": _display_label(vacuum_state.state if vacuum_state else None),
            "task_status": task_status_state.state if task_status_state else None,
            "task_status_label": _display_label(task_status_state.state if task_status_state else None),
            "dock_status": dock_status_state.state if dock_status_state else None,
            "dock_status_label": _display_label(dock_status_state.state if dock_status_state else None),
            "active_job_exists": active_job.get("status") in {"started", "paused"},
            "lifecycle_state": lifecycle["lifecycle_state"],
            "lifecycle_state_label": _display_label(lifecycle["lifecycle_state"]),
            "message": lifecycle_message,
            "blocking": lifecycle["blocking"],
            "job_metadata": lifecycle["job_metadata"],
            "warning": lifecycle.get("warning", False),
            # Error tracking — None when no active-run latch exists.
            "error_message": (
                active_run_latch.get("current_message")
                if isinstance(active_run_latch, dict)
                else None
            ) or None,
            "has_error": has_error,
            "error_count": (
                int(active_run_latch.get("error_count") or 0)
                if isinstance(active_run_latch, dict)
                else 0
            ),
            "recovered": (
                bool(active_run_latch.get("recovered"))
                if isinstance(active_run_latch, dict)
                else False
            ),
        }

    def get_job_inflight_state(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
    ) -> dict[str, Any]:
        """Is a job ALREADY HAPPENING on this vacuum? A control signal, not a message.

        Separate from ``get_start_status`` on purpose. That answers "may the user
        start a room clean from here?", which is mostly QUEUE READINESS — is a map
        selected, are rooms enabled, is the payload sane — and it answers with a
        string written for a human to read.

        Reusing that string as an in-flight test was wrong, and wrong in the
        dangerous direction. ``start_selected_rooms`` clears the room selection
        after dispatching (``_clear_room_selections_after_start``), and
        ``get_start_status`` re-derives the queue from live ``enabled`` flags on
        every call — so the moment a run begins, the queue is EMPTY and the ladder
        in ``build_start_blocker_from_lifecycle`` returns ``no_rooms_selected``
        from above every lifecycle branch. A caller matching on
        ``active_job_running`` therefore saw the one reason that a running job can
        almost never produce, and let a second dispatch through to a moving robot.

        Reordering that ladder is NOT the fix: during a mid-run ``dock_drying``
        the reordered version returns ``blocked: False``, i.e. start would read as
        ALLOWED mid-run. The refusal ladder and the in-flight question want
        different answers, so they get different functions.

        A TRACKED run counts by its own status, whatever posture the robot is in —
        a mid-run recharge or inter-phase dock reads ``ready`` through
        ``evaluate_job_lifecycle`` while the job is very much still in flight.
        An UNTRACKED run (started from the vendor app) has no record, so the
        vacuum's own lifecycle is what sees it.

        ``dock_drying`` is deliberately NOT in flight: drying is not a job, and
        blocking on it would refuse a zone clean for up to a few hours after a run.
        """
        active_job = self.get_active_job(
            vacuum_entity_id=vacuum_entity_id,
            map_id=map_id,
        )
        status = str(active_job.get("status") or "").strip().lower()
        if status in _INFLIGHT_ACTIVE_JOB_STATUSES:
            return {
                "in_flight": True,
                "reason": "job_paused" if status == "paused" else "active_job_running",
                "message": (
                    "A room-clean job is paused on this vacuum."
                    if status == "paused"
                    else "A room-clean job is currently active on this vacuum."
                ),
            }

        lifecycle = self.get_lifecycle_state(
            vacuum_entity_id=vacuum_entity_id,
            map_id=map_id,
        )
        state = str(lifecycle.get("lifecycle_state") or "").strip().lower()
        if state in _INFLIGHT_LIFECYCLE_STATES:
            return {
                "in_flight": True,
                "reason": state,
                "message": str(lifecycle.get("message") or ""),
            }

        return {"in_flight": False, "reason": "", "message": ""}

    def get_start_status(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
    ) -> dict[str, Any]:
        """Build start protection status for one vacuum/map."""
        runtime = self.ensure_runtime(vacuum_entity_id)

        _active_map_entity = (
            (_get_adapter_config(vacuum_entity_id) or {}).get("entities", {}).get("active_map")
        )
        active_map_state = self.hass.states.get(_active_map_entity) if _active_map_entity else None

        start_plan = self._build_effective_start_plan(
            vacuum_entity_id=vacuum_entity_id,
            map_id=map_id,
        )
        queue_state = start_plan.get("queue_state", {})
        payload_state = start_plan.get("payload_state", {})
        preflight = start_plan.get("preflight", {})
        lifecycle_state = self.get_lifecycle_state(
            vacuum_entity_id=vacuum_entity_id,
            map_id=map_id,
        )

        onboarding = self.get_onboarding_state(
            vacuum_entity_id=vacuum_entity_id,
            map_id=map_id,
        )
        active_job = self.get_active_job(
            vacuum_entity_id=vacuum_entity_id,
            map_id=map_id,
        )
        if active_job.get("status") == "paused":
            runtime.start_block_reason = "job_paused"
            return {
                "vacuum_entity_id": vacuum_entity_id,
                "map_id": str(map_id),
                "selected_map_id": str(map_id),
                "active_map_id": active_map_state.state if active_map_state else None,
                "queue_room_ids": queue_state.get("queue_room_ids", []),
                "payload_room_count": int(payload_state.get("room_count", 0)),
                "lifecycle_state": lifecycle_state["lifecycle_state"],
                "lifecycle_state_label": _display_label(lifecycle_state["lifecycle_state"]),
                "lifecycle_message": lifecycle_state["message"],
                "reason": "job_paused",
                "reason_label": _display_label("job_paused"),
                "reason_params": {},
                "message": "A tracked job is currently paused. Resume or cancel it before starting a new one.",
                "blocked": True,
                "warning": False,
                "onboarding_status": onboarding,
                "preflight": preflight,
            }
        if not onboarding["floor_types_complete"]:
            rooms_needing = onboarding["enabled_rooms_needing_floor_type"]
            runtime.start_block_reason = "onboarding_required"
            return {
                "vacuum_entity_id": vacuum_entity_id,
                "map_id": str(map_id),
                "selected_map_id": str(map_id),
                "active_map_id": active_map_state.state if active_map_state else None,
                "queue_room_ids": queue_state.get("queue_room_ids", []),
                "payload_room_count": int(payload_state.get("room_count", 0)),
                "lifecycle_state": lifecycle_state["lifecycle_state"],
                "lifecycle_state_label": _display_label(lifecycle_state["lifecycle_state"]),
                "lifecycle_message": lifecycle_state["message"],
                "reason": "onboarding_required",
                "reason_label": _display_label("onboarding_required"),
                "message": (
                    f"{len(rooms_needing)} enabled room(s) need floor type confirmed "
                    "before cleaning can start."
                ),
                "blocked": True,
                "warning": False,
                "onboarding_status": onboarding,
                "preflight": preflight,
            }

        selected_room_count = int(preflight.get("selected_room_count", 0) or 0)
        included_room_count = int(preflight.get("included_room_count", 0) or 0)
        blocked_room_count = int(preflight.get("blocked_room_count", 0) or 0)

        if selected_room_count > 0 and included_room_count == 0 and blocked_room_count > 0:
            runtime.start_block_reason = "all_selected_rooms_blocked"
            return {
                "vacuum_entity_id": vacuum_entity_id,
                "map_id": str(map_id),
                "selected_map_id": str(map_id),
                "active_map_id": active_map_state.state if active_map_state else None,
                "queue_room_ids": queue_state.get("queue_room_ids", []),
                "payload_room_count": int(payload_state.get("room_count", 0)),
                "lifecycle_state": lifecycle_state["lifecycle_state"],
                "lifecycle_state_label": _display_label(lifecycle_state["lifecycle_state"]),
                "lifecycle_message": lifecycle_state["message"],
                "reason": "all_selected_rooms_blocked",
                "reason_label": "All Selected Rooms Blocked",
                "message": preflight.get("message") or "All selected rooms are currently blocked.",
                "blocked": True,
                "warning": bool(preflight.get("warnings")),
                "onboarding_status": onboarding,
                "preflight": preflight,
                "requires_confirmation": bool(preflight.get("requires_confirmation", False)),
                "confirm_token": preflight.get("confirm_token"),
            }

        # A5-PP-RP-2: count the phases that actually CLEAN across the whole plan —
        # a room_group with rooms, or a zone. Breaks (charge_wait / wait) clean
        # nothing and must not keep a plan alive on their own.
        _plan_phases = start_plan.get("phases") or []
        if not _plan_phases and isinstance(payload_state, dict):
            _plan_phases = [payload_state]
        _clean_phase_count = sum(
            1
            for _phase in _plan_phases
            if isinstance(_phase, dict)
            and (
                int(_phase.get("room_count", 0) or 0) > 0
                or (_phase.get("phase_type") == "zone" and _phase.get("zones"))
            )
        )

        result = build_start_blocker_from_lifecycle(
            lifecycle_state=lifecycle_state["lifecycle_state"],
            lifecycle_message=lifecycle_state["message"],
            selected_map_id=str(map_id),
            active_map_id=active_map_state.state if active_map_state else None,
            queue_room_ids=queue_state.get("queue_room_ids", []),
            payload_room_count=int(payload_state.get("room_count", 0)),
            clean_phase_count=_clean_phase_count,
        )

        if result["blocked"]:
            runtime.start_block_reason = result["reason"]
            return {
                "vacuum_entity_id": vacuum_entity_id,
                "map_id": str(map_id),
                "selected_map_id": str(map_id),
                "active_map_id": active_map_state.state if active_map_state else None,
                "queue_room_ids": queue_state.get("queue_room_ids", []),
                "payload_room_count": int(payload_state.get("room_count", 0)),
                "lifecycle_state": lifecycle_state["lifecycle_state"],
                "lifecycle_state_label": _display_label(lifecycle_state["lifecycle_state"]),
                "lifecycle_message": lifecycle_state["message"],
                "reason": result["reason"],
                "reason_label": _display_label(result["reason"]),
                # A5-AG-2: params travel WITH the code they belong to. This
                # branch's reason comes from the lifecycle result, which names no
                # room, so an empty dict is the honest answer — taking the
                # preflight's params here would pair a room list with an
                # unrelated code.
                "reason_params": {},
                "message": result["message"],
                "blocked": True,
                "warning": bool(result.get("warning", False)),
                "onboarding_status": onboarding,
                "preflight": preflight,
                "requires_confirmation": bool(preflight.get("requires_confirmation", False)),
                "confirm_token": preflight.get("confirm_token"),
            }

        if bool(preflight.get("blocked", False)):
            runtime.start_block_reason = str(preflight.get("reason", "blocked"))
            return {
                "vacuum_entity_id": vacuum_entity_id,
                "map_id": str(map_id),
                "selected_map_id": str(map_id),
                "active_map_id": active_map_state.state if active_map_state else None,
                "queue_room_ids": queue_state.get("queue_room_ids", []),
                "payload_room_count": int(payload_state.get("room_count", 0)),
                "lifecycle_state": lifecycle_state["lifecycle_state"],
                "lifecycle_state_label": _display_label(lifecycle_state["lifecycle_state"]),
                "lifecycle_message": lifecycle_state["message"],
                "reason": preflight.get("reason", "blocked"),
                "reason_label": _display_label(preflight.get("reason", "blocked")),
                # A5-AG-2: the access-graph refusal reaches the card HERE. Without
                # its params the card can only render the English `message`, so
                # the block was untranslatable and named no room.
                "reason_params": preflight.get("reason_params", {}) or {},
                "message": preflight.get("message", "Start is blocked."),
                "blocked": True,
                "warning": bool(preflight.get("warnings")),
                "onboarding_status": onboarding,
                "preflight": preflight,
                "requires_confirmation": bool(preflight.get("requires_confirmation", False)),
                "confirm_token": preflight.get("confirm_token"),
            }

        # START-3: preflight's own "ready" sentinel (nothing wrong at the
        # room-selection level) must not shadow a genuine non-blocking
        # lifecycle warning carried in `result` (e.g. dock_drying) -- only a
        # preflight reason/message OTHER than "ready" should take priority
        # over the lifecycle blocker's own text.
        _preflight_reason = preflight.get("reason")
        _preflight_message = preflight.get("message")
        _preflight_params = preflight.get("reason_params", {}) or {}
        if _preflight_reason == "ready":
            _preflight_reason = None
            _preflight_message = None
            _preflight_params = {}

        runtime.start_block_reason = str(_preflight_reason or result["reason"])
        water_estimate = self.get_planned_job_estimate(
            vacuum_entity_id=vacuum_entity_id,
            map_id=map_id,
        ).get("water_estimate", {})
        water_warning = bool(
            isinstance(water_estimate, dict)
            and (water_estimate.get("not_enough_clean_water") or water_estimate.get("low_clean_water_margin"))
        )
        water_reason = None
        water_message = None
        if water_warning:
            if water_estimate.get("not_enough_clean_water"):
                water_reason = "not_enough_clean_water"
                water_message = "Not enough clean water is estimated to complete the selected job."
            else:
                water_reason = "low_clean_water_margin"
                water_message = "This job is estimated to leave very little clean water remaining."

        return {
            "vacuum_entity_id": vacuum_entity_id,
            "map_id": str(map_id),
            "selected_map_id": str(map_id),
            "active_map_id": active_map_state.state if active_map_state else None,
            "queue_room_ids": queue_state.get("queue_room_ids", []),
            "payload_room_count": int(payload_state.get("room_count", 0)),
            "lifecycle_state": lifecycle_state["lifecycle_state"],
            "lifecycle_state_label": _display_label(lifecycle_state["lifecycle_state"]),
            "lifecycle_message": lifecycle_state["message"],
            "reason": water_reason or _preflight_reason or result["reason"],
            "reason_label": _display_label(water_reason or _preflight_reason or result["reason"]),
            # A5-AG-2: bound to whichever reason won above — the water reasons and
            # the lifecycle result carry none, so params only survive when the
            # PREFLIGHT reason is the one being reported.
            "reason_params": (
                {} if water_reason else (_preflight_params if _preflight_reason else {})
            ),
            "message": water_message or _preflight_message or result["message"],
            "blocked": False,
            "warning": bool(result.get("warning", False) or water_warning or preflight.get("warnings") or preflight.get("requires_confirmation", False)),
            "water_warning": water_warning,
            "water_warning_reason": water_reason,
            "water_warning_reason_label": _display_label(water_reason),
            "water_warning_message": water_message,
            "water_estimate": water_estimate if isinstance(water_estimate, dict) else None,
            "onboarding_status": onboarding,
            "preflight": preflight,
            "requires_confirmation": bool(preflight.get("requires_confirmation", False)),
            "confirm_token": preflight.get("confirm_token"),
        }

    # ------------------------------------------------------------------
    # anchor: BNA9T0JJ
    # Singleton-ownership helpers
    # ------------------------------------------------------------------

    def get_known_vacuum_ids(self) -> list[str]:
        """Return all vacuum entity IDs known to this manager.

        Aggregates across the vacuums, maps, and active_jobs buckets.
        """
        vacuum_ids: set[str] = set(self.data.get("vacuums", {}).keys())
        vacuum_ids.update(self.data.get("maps", {}).keys())
        vacuum_ids.update(self.data.get("active_jobs", {}).keys())
        return sorted(vacuum_ids)

    def get_known_map_ids(self, vacuum_entity_id: str) -> list[str]:
        """Return all map IDs known for one vacuum.

        Aggregates across the maps and active_jobs buckets plus the runtime state.
        """
        map_ids: set[str] = set()

        for map_id in self.data.get("maps", {}).get(vacuum_entity_id, {}):
            map_ids.add(str(map_id))

        for map_id in self.data.get("active_jobs", {}).get(vacuum_entity_id, {}):
            map_ids.add(str(map_id))

        runtime = self.runtime.get(vacuum_entity_id)
        if runtime is not None:
            if getattr(runtime, "selected_map_id", None):
                map_ids.add(str(runtime.selected_map_id))
            if getattr(runtime, "active_map_id", None):
                map_ids.add(str(runtime.active_map_id))

        if not map_ids:
            map_ids.add("unknown")

        return sorted(map_ids)


    # Active job CRUD — delegates to ActiveJobTracker

    def record_active_lifecycle_observed(self, **kwargs) -> None:
        """Delegate to ActiveJobTracker."""
        return self.active_job.record_active_lifecycle_observed(**kwargs)

    def get_active_job(self, **kwargs) -> dict:
        """Return active job state — delegates to ActiveJobTracker."""
        return self.active_job.get_active_job(**kwargs)

    def record_active_job_sensor_value(self, **kwargs) -> bool:
        """Write a sensor value to in-flight jobs — delegates to ActiveJobTracker."""
        return self.active_job.record_active_job_sensor_value(**kwargs)

    def record_counter_sample(self, **kwargs) -> bool:
        """Append a counter sample to in-flight jobs — delegates to ActiveJobTracker."""
        return self.active_job.record_counter_sample(**kwargs)

    def record_pose_sample(self, **kwargs) -> bool:
        """Append a pose sample to an external run (W5b) — delegates to ActiveJobTracker."""
        return self.active_job.record_pose_sample(**kwargs)

    def clear_active_job(self, **kwargs) -> dict:
        """Clear active job state — delegates to ActiveJobTracker."""
        return self.active_job.clear_active_job(**kwargs)

    def start_external_capture(self, **kwargs) -> dict:
        """Open an external (app-started) capture slot — delegates to ActiveJobTracker."""
        return self.active_job.start_external_capture(**kwargs)

    def resolve_active_map_id(self, vacuum_entity_id: str) -> str | None:
        """Current active map id — the adapter's active_map entity, or (for an
        attribute-mode device with no such entity, e.g. scalar/Tuya Eufy) the
        adapter's implicit single map id.

        Delegates to the brand-agnostic resolver so the import path and the
        runtime path (external-run capture, dispatch) agree on the same id.
        """
        from ..rooms.room_discovery import get_active_map_id

        return get_active_map_id(self.hass, vacuum_entity_id)

    async def maybe_handle_external_run(self, *, vacuum_entity_id: str) -> bool:
        """Detect + capture an app-started (external) run — delegates to ExternalRunManager."""
        return await self.external_run.maybe_handle_external_run(
            vacuum_entity_id=vacuum_entity_id
        )

    async def flush_pending_external_capture(self, *, vacuum_entity_id: str) -> str | None:
        """Close an open external capture before a dispatch takes its slot — delegates."""
        return await self.external_run.flush_pending_capture(vacuum_entity_id=vacuum_entity_id)

    def _external_grace_timers(self) -> dict[tuple[str, str], Any]:
        """Pending grace-window finalize cancels — delegates to ExternalRunManager."""
        return self.external_run._external_grace_timers()

    def _external_grace_checks(self) -> dict[tuple[str, str], int]:
        """Per-(vacuum, map) grace re-check counts — delegates to ExternalRunManager."""
        return self.external_run._external_grace_checks()

    def _external_status_is_mid_run(self, vacuum_entity_id: str) -> bool:
        """Whether task_status reports a mid-run station cycle — delegates to ExternalRunManager."""
        return self.external_run._external_status_is_mid_run(vacuum_entity_id)

    def _external_grace_cb(self, vacuum_entity_id: str, map_id: str):
        """Grace-timer fire callback — delegates to ExternalRunManager."""
        return self.external_run._external_grace_cb(vacuum_entity_id, map_id)  # pragma: no cover - uncalled delegator, anchor CNCCC0CJ

    async def _external_grace_finalize(self, vacuum_entity_id: str, map_id: str) -> None:
        """Finalize an external run after the grace window — delegates to ExternalRunManager."""
        await self.external_run._external_grace_finalize(vacuum_entity_id, map_id)

    async def _extract_return_overhead(
        self, vacuum_entity_id: str, start_ts: Any, end_ts: Any
    ) -> dict[str, Any]:
        """Sum mid-run return/dock overhead from the recorder — delegates to ExternalRunManager."""
        return await self.external_run._extract_return_overhead(
            vacuum_entity_id, start_ts, end_ts
        )

    async def _finalize_external_run(
        self, *, vacuum_entity_id: str, map_id: str, slot: dict[str, Any]
    ) -> None:
        """Segment a finished external capture into a pending record — delegates to ExternalRunManager."""
        await self.external_run._finalize_external_run(  # pragma: no cover - uncalled delegator, anchor CNCCC0CJ
            vacuum_entity_id=vacuum_entity_id, map_id=map_id, slot=slot
        )

    def confirm_external_run(
        self,
        vacuum_entity_id: str,
        map_id: str,
        pending_job_id: str,
        room_assignments: list[dict[str, Any]],
        rooms: dict[str, Any],
        rebuild_stats: bool = True,
    ) -> dict[str, Any]:
        """Graduate a confirmed external pending record — delegates to ExternalRunManager."""
        return self.external_run.confirm_external_run(
            vacuum_entity_id,
            map_id,
            pending_job_id,
            room_assignments,
            rooms,
            rebuild_stats,
        )

    def get_external_pending_runs(self, vacuum_entity_id: str) -> dict[str, Any]:
        """List pending external review records — delegates to ExternalRunManager."""
        return self.external_run.get_external_pending_runs(vacuum_entity_id)

    def discard_external_run(self, vacuum_entity_id: str, pending_job_id: str) -> dict[str, Any]:
        """Delete a pending external review record — delegates to ExternalRunManager."""
        return self.external_run.discard_external_run(vacuum_entity_id, pending_job_id)

    def resegment_external_run(
        self,
        vacuum_entity_id: str,
        map_id: str,
        pending_job_id: str,
        expected_rooms: int | None,
        active_boundaries: list[int] | None,
        rooms: dict[str, Any],
    ) -> dict[str, Any]:
        """Re-segment a pending external record server-side — delegates to ExternalRunManager."""
        return self.external_run.resegment_external_run(
            vacuum_entity_id,
            map_id,
            pending_job_id,
            expected_rooms,
            active_boundaries,
            rooms,
        )

    def pause_active_job(self, **kwargs) -> dict:
        """Mark job paused — delegates to ActiveJobTracker."""
        return self.active_job.pause_active_job(**kwargs)  # pragma: no cover - uncalled delegator, anchor CNCCC0CJ

    def resume_active_job(self, **kwargs) -> dict:
        """Resume paused job — delegates to ActiveJobTracker."""
        return self.active_job.resume_active_job(**kwargs)  # pragma: no cover - uncalled delegator, anchor CNCCC0CJ

    def record_completed_room(self, **kwargs) -> dict:
        """Record one room completed — delegates to ActiveJobTracker."""
        return self.active_job.record_completed_room(**kwargs)  # pragma: no cover - uncalled delegator, anchor CNCCC0CJ


    # ------------------------------------------------------------------
    # anchor: BN990V7G
    # Job progress / control
    # ------------------------------------------------------------------

    def get_job_progress_snapshot(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        apply_side_effects: bool = False,
    ) -> dict[str, Any]:
        """Return a canonical room-job progress snapshot for the card.

        SNAP-2: a card poll (and get_dashboard_snapshot / get_job_control_state, which
        compose this once and share it) must be a PURE read — by default this neither
        rolls the current room nor persists/fires the anomaly dedup state, so calling it
        any number of times returns identical output. ``apply_side_effects=True`` is the
        one path that actually advances state; only ``apply_job_progress_tick`` (below),
        called from listeners/job_progress.py's 5s ticker, passes it. The anomaly FIELDS
        (stall_detected/running_long/skipped_room_ids) are computed fresh either way so
        the card can still display them — only the one-shot event + dedup bookkeeping is
        gated.
        """
        active_job = self._normalize_active_job(
            self.get_active_job(vacuum_entity_id=vacuum_entity_id, map_id=map_id)
        )
        lifecycle = self.get_lifecycle_state(vacuum_entity_id=vacuum_entity_id, map_id=map_id)
        current_battery = self._get_battery_level(vacuum_entity_id)
        learning = self._get_learning_manager()

        completed_room_ids = [
            _safe_int(room_id, -1)
            for room_id in active_job.get("completed_room_ids", [])
            if _safe_int(room_id, -1) >= 0
        ]
        completed_rooms = [
            dict(entry)
            for entry in active_job.get("completed_rooms", [])
            if isinstance(entry, dict)
        ]

        timeline_source = "none"
        timeline_payload: dict[str, Any] = {}
        active_job_resolved_rooms = active_job.get("resolved_rooms") or None
        if learning is not None and active_job_resolved_rooms:
            # RP-042/RF-36: current_battery can now be None (genuinely unreadable,
            # not a fabricated 0). This estimate call also produces raw_timeline,
            # which the skip/stall detection below depends on regardless of
            # battery readability -- gating the whole block on a battery reading
            # would silently disable anomaly detection too. Narrow fallback here
            # instead: 0.0 feeds only this internal timing estimate, and (unlike
            # the old get_battery_level bug) never reaches the user as a claimed
            # battery reading -- it's purely an ETA input. A real decoupling of
            # room-timeline from the battery-constrained estimate is a
            # learning/estimate_from_manager change, out of RP-042's scope.
            _estimate_battery = float(current_battery) if current_battery is not None else 0.0
            timeline_payload = learning.estimate_from_manager(
                self,
                vacuum_entity_id,
                str(map_id),
                _estimate_battery,
                1.0,
                5.0,
                active_job.get("started_at"),
                resolved_rooms=active_job_resolved_rooms,
            )
            timeline_source = "estimate"
            if completed_rooms:
                timeline_payload = learning.reanchor_timeline(
                    original_estimate=timeline_payload,
                    completed_rooms=completed_rooms,
                    reanchor_at=active_job.get("current_room_started_at") or _iso_now(),
                    current_battery=_estimate_battery,
                    charge_percent_per_minute=1.0,
                    reserve_battery_percent=5.0,
                    # RP-036/ACC-4: detect_run_anomalies (below) computes
                    # skipped_room_ids fresh every snapshot from THIS call's
                    # own raw_timeline/current_room_id, so it can only run
                    # after this reanchor call — feed in the ALREADY-COMPUTED
                    # value it persisted on active_job (the notified-skip
                    # dedup set) from the previous poll instead, so a room
                    # detected skipped on an earlier poll stops reading as
                    # perpetually "remaining" here.
                    skipped_room_ids=list(active_job.get("_skipped_notified_room_ids") or []),
                )
                timeline_source = "reanchored"

        raw_timeline = list(timeline_payload.get("room_timeline", []))
        unresolved_room_ids = [
            _safe_int(room.get("room_id", -1), -1)
            for room in raw_timeline
            if _safe_int(room.get("room_id", -1), -1) not in completed_room_ids
        ]
        current_room_id = active_job.get("current_room_id")
        current_room_id = _safe_int(current_room_id, -1)
        if current_room_id < 0 or current_room_id not in unresolved_room_ids:
            current_room_id = unresolved_room_ids[0] if unresolved_room_ids else None

        current_room_elapsed_minutes = self._compute_current_room_elapsed_minutes(active_job=active_job)
        pre_roll_room_id = current_room_id
        # SNAP-2: the rollover MUTATES + PERSISTS active_job (advances current_room_id,
        # fires EVENT_ROOM_FINISHED) — a card-poll read must not trigger that as a side
        # effect of being called. Only the explicit tick (apply_side_effects=True) performs
        # it; a plain read reflects whatever the last tick already persisted.
        if apply_side_effects:
            active_job = self._maybe_roll_current_room_by_timing(
                vacuum_entity_id=vacuum_entity_id,
                map_id=str(map_id),
                active_job=active_job,
                raw_timeline=raw_timeline,
                current_room_id=current_room_id,
                current_room_elapsed_minutes=current_room_elapsed_minutes,
                completed_room_ids=completed_room_ids,
            )
            if active_job is not None:
                completed_room_ids = [
                    _safe_int(room_id, -1)
                    for room_id in active_job.get("completed_room_ids", [])
                    if _safe_int(room_id, -1) >= 0
                ]
                completed_rooms = [
                    dict(entry)
                    for entry in active_job.get("completed_rooms", [])
                    if isinstance(entry, dict)
                ]
                unresolved_room_ids = [
                    _safe_int(room.get("room_id", -1), -1)
                    for room in raw_timeline
                    if _safe_int(room.get("room_id", -1), -1) not in completed_room_ids
                ]
                current_room_id = _safe_int(active_job.get("current_room_id"), -1)
                if current_room_id < 0 or current_room_id not in unresolved_room_ids:
                    current_room_id = unresolved_room_ids[0] if unresolved_room_ids else None
                current_room_elapsed_minutes = self._compute_current_room_elapsed_minutes(active_job=active_job)

        # ------------------------------------------------------------------
        # anchor: BN5W62XG
        # Bounds-exit polling signal
        # ------------------------------------------------------------------
        # When timing says a room should be done but the robot is still
        # inside its bounds, the rollover is blocked.  Signal this to the
        # card so it can start a short-interval poll (~5 s) instead of
        # waiting for the next room event — which won't come until the
        # robot actually leaves.
        # RP-047: what the CURRENT phase actually covers. A single-room phase yields one
        # id (identical to current_room_id, so nothing changes for it); a group yields
        # every room in the dispatch. Derived from the phase's own resolved_rooms — the
        # same source advance_active_job_phase uses — and NEVER from a synthesized
        # boundary: the split was never observed, which is precisely what a timing row's
        # `allocated: true` records. If a brand ever emits a real per-room signal inside a
        # group, THAT signal earns the advance.
        _cur_phases = active_job.get("phases")
        _cur_idx = _safe_int(active_job.get("current_phase_index"), -1)
        _cur_phase = (
            _cur_phases[_cur_idx]
            if isinstance(_cur_phases, list)
            and 0 <= _cur_idx < len(_cur_phases)
            and isinstance(_cur_phases[_cur_idx], dict)
            else None
        )
        current_room_ids: list[int] = []
        if _cur_phase is not None:
            for _room in _cur_phase.get("resolved_rooms") or []:
                if not isinstance(_room, dict):
                    continue
                _rid = _safe_int(_room.get("room_id", _room.get("id", -1)), -1)
                if _rid > 0 and _rid not in current_room_ids:
                    current_room_ids.append(_rid)
        if not current_room_ids:
            # Atomic run, or a phase with no resolved rooms (a break). Fall back to the
            # anchor so a consumer can always read this list rather than special-casing.
            _anchor = _safe_int(current_room_id, -1)
            current_room_ids = [_anchor] if _anchor > 0 else []
        current_phase_block = (
            {
                "index": _cur_idx,
                "phase_type": str(_cur_phase.get("phase_type") or ""),
                "room_ids": list(current_room_ids),
                "is_group": len(current_room_ids) > 1,
            }
            if _cur_phase is not None else None
        )

        # NAMED FOR WHAT IT IS. This was `awaiting_bounds_exit`, a fossil of the
        # retired bounds system — back when it meant "the robot has not yet left this
        # room's bounding box". That subsystem is gone (VIEWS.MAPPING_ARCHIVE is not
        # in VIEW_ORDER, the renderer stack was deleted, the services retired) and NO
        # GEOMETRY IS READ ANYWHERE in the derivation below. What survived is a pure
        # timing signal: the room did not roll this tick AND elapsed has passed the
        # summed threshold. Renamed before the stuck-detection work builds on it, so
        # the new code does not inherit a name that describes a subsystem that no
        # longer exists.
        current_room_overdue = False
        if (
            active_job.get("status") == "started"
            and pre_roll_room_id is not None
            and current_room_id == pre_roll_room_id   # room did not roll
        ):
            current_room_entry = next(
                (
                    r for r in raw_timeline
                    if _safe_int(r.get("room_id", -1), -1) == current_room_id
                ),
                None,
            )
            if current_room_entry is not None:
                # RP-047 clause 5, same reasoning as the stall bar: on a group phase the
                # room never rolls BY DESIGN, so a single-room threshold engages this gate
                # almost immediately and holds it for the rest of the phase. Scope it to
                # the whole dispatch.
                _bounds_ids = [r for r in current_room_ids if _safe_int(r, -1) > 0] or [
                    current_room_id
                ]
                threshold = 0.0
                for _bid in _bounds_ids:
                    _b_entry = next(
                        (
                            r for r in raw_timeline
                            if _safe_int(r.get("room_id", -1), -1) == _safe_int(_bid, -1)
                        ),
                        None,
                    )
                    if _b_entry is not None:
                        threshold += self._timing_completion_threshold_minutes(_b_entry)
                if threshold > 0 and current_room_elapsed_minutes >= threshold:
                    current_room_overdue = True
        # The `honors_clean_order` hard-zero that used to sit here is GONE. It set
        # current_room_overdue = False for any brand whose robot path-optimises, which
        # zeroed the input the stall detector requires — so on Roborock the detector
        # could never fire no matter what the detector itself said. Two gates, one
        # visible and one not; fixing only the visible one ships a change that reads
        # correctly and does nothing on the brand it was written for.
        #
        # Whether a robot honours the dispatched ROOM ORDER has nothing to do with
        # whether it is stuck. The skipped-room branch still gates on it, correctly:
        # that one is queue-order arithmetic and would strike rooms out of the card on
        # a path-optimising brand.

        # ------------------------------------------------------------------
        # anchor: BNR8RZFQ
        # Run anomalies: stall (hard) + running_long (soft) + skipped
        # ------------------------------------------------------------------
        # Detection + one-shot event emission (EVENT_STALL_DETECTED /
        # EVENT_ROOM_SKIPPED, deduped per room per job) live in ActiveJobTracker,
        # which owns the active-job dict + the dedup state. The composer hands it the
        # already-resolved locals and reads the anomaly fields back for the snapshot.
        _anomalies = self.active_job.detect_run_anomalies(
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
            active_job=active_job,
            raw_timeline=raw_timeline,
            current_room_id=current_room_id,
            current_room_elapsed_minutes=current_room_elapsed_minutes,
            completed_room_ids=completed_room_ids,
            current_room_overdue=current_room_overdue,
            current_room_ids=current_room_ids,
            emit=apply_side_effects,
        )
        stall_detected = _anomalies["stall_detected"]
        stall_elapsed_minutes = _anomalies["stall_elapsed_minutes"]
        stall_expected_minutes = _anomalies["stall_expected_minutes"]
        stall_ratio = _anomalies["stall_ratio"]
        running_long = _anomalies["running_long"]
        running_long_ratio = _anomalies["running_long_ratio"]
        running_long_room_id = _anomalies["running_long_room_id"]
        skipped_room_ids = _anomalies["skipped_room_ids"]

        timeline: list[dict[str, Any]] = []
        current_progress_percent = 0
        current_remaining_minutes = 0.0

        for room in raw_timeline:
            room_id = _safe_int(room.get("room_id", -1), -1)
            room_entry = dict(room)
            is_completed = room_id in completed_room_ids
            is_current = (
                room_id >= 0
                and room_id == current_room_id
                and active_job.get("status") in {"started", "paused"}
                and not is_completed
            )
            estimated_minutes = max(float(room.get("minutes", 0.0) or 0.0), 1.0)
            elapsed_minutes = 0.0
            progress_percent = 100 if is_completed else 0
            remaining_minutes = 0.0 if is_completed else round(estimated_minutes, 2)

            if is_current:
                elapsed_minutes = min(current_room_elapsed_minutes, estimated_minutes)
                progress_percent = max(min(int((elapsed_minutes / estimated_minutes) * 100), 99), 0)
                remaining_minutes = round(max(estimated_minutes - elapsed_minutes, 0.0), 2)
                current_progress_percent = progress_percent
                current_remaining_minutes = remaining_minutes

            room_entry["completed"] = is_completed
            room_entry["current"] = is_current
            room_entry["skipped"] = room_id in skipped_room_ids
            room_entry["remaining"] = not is_completed and not is_current and room_id not in skipped_room_ids
            room_entry["running_long"] = bool(running_long and is_current)
            room_entry["progress_percent"] = progress_percent
            room_entry["elapsed_minutes"] = round(elapsed_minutes, 2)
            room_entry["remaining_minutes"] = remaining_minutes
            timeline.append(room_entry)

        # WHY: invert the check — terminal means "not actively running" so the
        # card's _dashboardJobIsActive doesn't latch on `idle`/cleared jobs.
        # Anything outside the active set ({started, paused}) is terminal.
        terminal_status = str(active_job.get("status", "idle")).strip().lower() not in {
            "started",
            "paused",
        }

        # Charge-wait phase: surface the target + ETA so the card shows an intentional
        # "Charging to X% — ~N min" state, not a hung job. ETA comes from the learned
        # charge rate; None on a cold-start install -> the card shows a live wall-clock
        # instead of a fabricated number (the rate baseline fills in from every dock).
        charge_phase_active = False
        charge_target_percent = None
        charge_eta_minutes = None
        charge_eta_source = None
        charge_from_battery = None
        charge_started_at = None
        # A phase is only "active" while the JOB is. charge/wait/zone were derived purely
        # from current_phase_index + phase_type, so a run cancelled during a wait left the
        # index pointing at that wait forever and the card kept counting down a hold that
        # had already been torn down. Same shape as the advance-after-cancel defect: phase
        # structure read without asking whether the run still exists.
        _phase_state_live = (
            str(active_job.get("status") or "") == "started"
            and not active_job.get("finalized")
        )
        _cw_phases = active_job.get("phases") if _phase_state_live else None
        if isinstance(_cw_phases, list):
            _cw_idx = _safe_int(active_job.get("current_phase_index"), -1)
            if (
                0 <= _cw_idx < len(_cw_phases)
                and isinstance(_cw_phases[_cw_idx], dict)
                and str(_cw_phases[_cw_idx].get("phase_type") or "") == "charge_wait"
            ):
                charge_phase_active = True
                charge_target_percent = _safe_int(
                    _cw_phases[_cw_idx].get("target_battery_percent"), 100
                )
                charge_from_battery = _cw_phases[_cw_idx].get("charge_from_battery")
                charge_started_at = _cw_phases[_cw_idx].get("charge_started_at")
                _bm = self.hass.data.get(DOMAIN, {}).get("battery")  # DATA_BATTERY
                if _bm is not None:
                    _eta = _bm.compute_time_to_target_pct(
                        vacuum_entity_id=vacuum_entity_id,
                        current_pct=_safe_int(current_battery, 0),
                        target_pct=charge_target_percent,
                    )
                    charge_eta_minutes = _eta.get("minutes")
                    charge_eta_source = _eta.get("source")

        wait_phase_active = False
        wait_minutes = None
        wait_started_at = None
        if isinstance(_cw_phases, list):
            _w_idx = _safe_int(active_job.get("current_phase_index"), -1)
            if (
                0 <= _w_idx < len(_cw_phases)
                and isinstance(_cw_phases[_w_idx], dict)
                and str(_cw_phases[_w_idx].get("phase_type") or "") == "wait"
            ):
                wait_phase_active = True
                wait_minutes = _safe_int(_cw_phases[_w_idx].get("wait_minutes"), 5)
                wait_started_at = _cw_phases[_w_idx].get("wait_started_at")

        # Zone phase: the room timeline has no entry for a zone, so without this the live view
        # goes blank mid-zone ("tracking dropped"). Surface the active zone + its learned/area
        # ETA so the card shows "Cleaning zone: <names> — ~N min", mirroring the charge/wait states.
        zone_phase_active = False
        zone_phase_ids: list[str] = []
        zone_phase_names: list[str] = []
        zone_phase_started_at = None
        zone_phase_eta_minutes = None
        if isinstance(_cw_phases, list):
            _z_idx = _safe_int(active_job.get("current_phase_index"), -1)
            if (
                0 <= _z_idx < len(_cw_phases)
                and isinstance(_cw_phases[_z_idx], dict)
                and str(_cw_phases[_z_idx].get("phase_type") or "") == "zone"
                and self._zone_is_actively_cleaning(vacuum_entity_id)
            ):
                zone_phase_active = True
                zone_phase_ids = [str(z) for z in (_cw_phases[_z_idx].get("zone_ids") or [])]
                zone_phase_started_at = active_job.get("current_room_started_at")
                _zmb = get_map_bucket(
                    data=self.data, vacuum_entity_id=vacuum_entity_id, map_id=str(map_id)
                )
                _zsaved = (_zmb or {}).get("saved_zones") or {}
                zone_phase_names = [
                    str(self._saved_zone_name(_zsaved.get(z), z)) for z in zone_phase_ids
                ]
                _zmode = "mop" if bool(
                    (active_job.get("job_metadata") or {}).get("has_mop_mode")
                ) else "vacuum"
                _zsecs = self._zone_ids_estimate_seconds(
                    vacuum_entity_id=vacuum_entity_id, map_id=str(map_id),
                    zone_ids=zone_phase_ids, clean_mode=_zmode,
                )
                zone_phase_eta_minutes = round(_zsecs / 60.0, 2) if _zsecs > 0 else None

        # Total live queue: the running job's whole phase sequence as ONE ordered chip list (the
        # monitor twin of the composer), built from the active_job clone — re-queuing mid-run can't
        # touch it. Rooms carry live %, the current break carries its ETA; done/current/upcoming per
        # chip. Empty when idle (no active job).
        _name_by_rid: dict[int, Any] = {}
        for _r in raw_timeline:
            _rid = _safe_int(_r.get("room_id"), -1)
            if _rid > 0 and _rid not in _name_by_rid:
                _name_by_rid[_rid] = _r.get("name")
        _lq_bucket = get_map_bucket(
            data=self.data, vacuum_entity_id=vacuum_entity_id, map_id=str(map_id)
        )
        _lq_saved_zones = (_lq_bucket or {}).get("saved_zones") or {}
        live_queue = {
            "active": bool(active_job.get("status") in {"started", "paused"}),
            "steps": self._build_live_queue_steps(
                active_job=active_job,
                current_room_id=current_room_id,
                completed_room_ids=completed_room_ids,
                progress_percent=current_progress_percent,
                name_by_rid=_name_by_rid,
                charge_eta_minutes=charge_eta_minutes,
                zone_eta_minutes=zone_phase_eta_minutes,
                saved_zones=_lq_saved_zones if isinstance(_lq_saved_zones, dict) else {},
            ),
        }

        return {
            "vacuum_entity_id": vacuum_entity_id,
            "map_id": str(map_id),
            "job_id": active_job.get("job_id"),
            "status": active_job.get("status", "idle"),
            "terminal": terminal_status,
            "live_queue": live_queue,
            "lifecycle_state": lifecycle.get("lifecycle_state"),
            "lifecycle_message": lifecycle.get("message"),
            "started_at": active_job.get("started_at"),
            "current_room_id": current_room_id,
            # RP-047. A room_group phase is ONE dispatch: the group is a single command,
            # so no per-room rollover exists to observe and record_completed_room never
            # fires inside it. current_room_id therefore pins to the group's first room
            # for the phase's whole duration and the card looks frozen — Entryway sat for
            # 13m40s of an [entryway + hallway] phase and never named Hallway.
            #
            # The snapshot already knows current_phase_index; this exposes what it knows
            # instead of collapsing a group to room[0]. current_room_id is UNCHANGED and
            # stays the map's anchor — the fix is that the card stops treating it as the
            # whole answer, not that it starts lying differently.
            "current_room_ids": current_room_ids,
            "current_phase": current_phase_block,
            "current_room_overdue": current_room_overdue,
            "current_room_started_at": active_job.get("current_room_started_at"),
            "completed_room_ids": completed_room_ids,
            "remaining_room_ids": [
                room_id for room_id in unresolved_room_ids
                if room_id != current_room_id and room_id not in skipped_room_ids
            ],
            "skipped_room_ids": skipped_room_ids,
            "running_long": running_long,
            "running_long_room_id": running_long_room_id,
            "running_long_ratio": running_long_ratio,
            "progress_percent": current_progress_percent,
            "elapsed_minutes": round(current_room_elapsed_minutes, 2),
            "remaining_minutes": round(current_remaining_minutes, 2),
            "current_battery": current_battery,
            "charge_phase_active": charge_phase_active,
            "charge_target_percent": charge_target_percent,
            "charge_eta_minutes": charge_eta_minutes,
            "charge_eta_source": charge_eta_source,
            "charge_from_battery": charge_from_battery,
            "charge_started_at": charge_started_at,
            "wait_phase_active": wait_phase_active,
            "wait_minutes": wait_minutes,
            "wait_started_at": wait_started_at,
            "zone_phase_active": zone_phase_active,
            "zone_phase_ids": zone_phase_ids,
            "zone_phase_names": zone_phase_names,
            "zone_phase_started_at": zone_phase_started_at,
            "zone_phase_eta_minutes": zone_phase_eta_minutes,
            "timeline_source": timeline_source,
            "timeline": timeline,
            "room_timeline": timeline,
            "completed_rooms": completed_rooms,
            "mid_job_recharge_observed": bool(active_job.get("observed_mid_job_recharge", False)),
            "mid_job_recharge_started_at": active_job.get("observed_mid_job_recharge_started_at"),
            "mid_job_recharge_count": _safe_int(active_job.get("observed_mid_job_recharge_count"), 0),
            "recharge_seconds_accumulated": max(_safe_int(active_job.get("recharge_seconds_accumulated"), 0), 0),
            "pending_mid_job_recharge_return": bool(active_job.get("pending_mid_job_recharge_return", False)),
            "pending_mid_job_recharge_return_at": active_job.get("pending_mid_job_recharge_return_at"),
            "mid_job_recharge_risk": bool(timeline_payload.get("mid_job_recharge_risk", False)),
            "mid_job_recharge_needed_battery": timeline_payload.get("mid_job_recharge_needed_battery", 0.0),
            "mid_job_recharge_estimated_charge_minutes": timeline_payload.get(
                "mid_job_recharge_estimated_charge_minutes",
                0.0,
            ),
            "mapping_available": False,
            "mapping_used": False,
            "status_summary": self._job_status_summary(
                active_job=active_job,
                lifecycle_state=lifecycle,
                progress_snapshot={
                    "current_room_id": current_room_id,
                },
            ),
            "stall_detected": stall_detected,
            "stall_elapsed_minutes": stall_elapsed_minutes,
            "stall_expected_minutes": stall_expected_minutes,
            "stall_ratio": stall_ratio,
            "updated_at": _iso_now(),
        }

    def apply_job_progress_tick(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
    ) -> dict[str, Any]:
        """SNAP-2: the explicit per-tick compose that actually advances state.

        get_job_progress_snapshot is a pure read by default (see its docstring); this is
        the ONE call that passes apply_side_effects=True, so the room-rollover mutation and
        the anomaly one-shot event + dedup bookkeeping actually happen here. The only
        production caller is listeners/job_progress.py's 5s ticker — its own independent
        cadence, not however often a card happens to be polling. Returns the same snapshot
        shape as get_job_progress_snapshot (the ticker discards it; the return value exists
        for callers/tests that want to see the state right after it changed).
        """
        return self.get_job_progress_snapshot(
            vacuum_entity_id=vacuum_entity_id,
            map_id=map_id,
            apply_side_effects=True,
        )

    def apply_stuck_watch_tick(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
    ) -> dict[str, Any]:
        """Both stuck triggers, once per 5-second tick. Synchronous throughout.

        Being synchronous is load-bearing, not stylistic. The active-job dict is a
        shallow copy handed out and written back by whole-slot replacement, and the
        stranded reaper can finalize a job at any await point — so a trigger that
        awaited between reading the signals and writing its dedup state could
        resurrect a finalized job and silently drop its finalize summary. No awaits
        here means the event loop cannot interleave, so that class is unreachable
        rather than merely avoided.
        """
        active_job = self.active_job.get_active_job(
            vacuum_entity_id=vacuum_entity_id, map_id=map_id
        )
        if not active_job:
            return {"fired": None, "reason": "no_job"}

        # ISSUE #51: this read `get_adapter_config` -- the BARE name -- while line 62
        # imports it `as _get_adapter_config`. Every other of the twelve call sites in
        # this module uses the alias; this was the one that did not, so the tick raised
        # NameError on EVERY 5-second poll for any vacuum with an active job. Shipped
        # 2026-08-09, reported by a user 10 days later, and no test executed this line.
        adapter_cfg = _get_adapter_config(vacuum_entity_id) or {}
        limits = stuck_watch.tunables(adapter_cfg)
        now_iso = utc_now_iso()

        # ---- the ERROR EDGE ------------------------------------------------
        # Polled, not subscribed, for the no-await reason above.
        latch = None
        tracker = self.hass.data.get(DOMAIN, {}).get(DATA_ERROR_TRACKER)
        if tracker is not None:
            try:
                latch = tracker.get_active_run_latch(vacuum_entity_id)
            except Exception:  # pragma: no cover - a diagnostic must not break the tick
                latch = None
        _silence = frozenset(
            str(c).strip().lower()
            for c in ((adapter_cfg.get("error_tracking") or {}).get("stuck_silence_codes") or ())
        )
        err_open = stuck_watch.error_episode_is_open(latch, _silence)
        fired = None

        if err_open and not active_job.get("_stuck_err_open"):
            active_job["_stuck_err_open"] = True
            fired = "error"
            self._fire_stuck_event(
                vacuum_entity_id=vacuum_entity_id,
                map_id=map_id,
                active_job=active_job,
                trigger="error",
                detail={
                    "error_code": (latch or {}).get("current_code"),
                    "error_message": (latch or {}).get("current_message"),
                },
            )
        elif not err_open:
            active_job["_stuck_err_open"] = False

        # ---- the AREA GATE -------------------------------------------------
        excluded = self._stuck_watch_excluded(
            vacuum_entity_id=vacuum_entity_id, active_job=active_job, err_open=err_open
        )
        area_m2 = read_cleaning_area_m2(self.hass, adapter_cfg)
        phase_index = active_job.get("current_phase_index")
        window = active_job.get("_stuck_area_window")

        elapsed = 0.0
        if isinstance(window, dict):
            started = self.active_job._parse_job_timestamp(window.get("started_at", ""))
            now_dt = self.active_job._parse_job_timestamp(now_iso)
            if started is not None and now_dt is not None:
                elapsed = max((now_dt - started).total_seconds() / 60.0, 0.0)

        result = stuck_watch.evaluate_area_window(
            window=window,
            area_m2=area_m2,
            elapsed_minutes=elapsed,
            phase_index=phase_index,
            excluded=excluded,
            now_iso=now_iso,
            limits=limits,
        )
        active_job["_stuck_area_window"] = result["window"]

        if result["action"] == "fire":
            fired = fired or "area"
            self._fire_stuck_event(
                vacuum_entity_id=vacuum_entity_id,
                map_id=map_id,
                active_job=active_job,
                trigger="area",
                detail={
                    "window_minutes": limits["window_minutes"],
                    "progress_m2": round(float(result["progress_m2"]), 2),
                    "min_progress_m2": limits["min_progress_m2"],
                },
            )
            active_job["_stuck_area_window"] = stuck_watch.new_window(
                now_iso=now_iso, area_m2=area_m2, phase_index=phase_index
            )

        self.data.setdefault("active_jobs", {}).setdefault(
            vacuum_entity_id, {}
        )[str(map_id)] = active_job

        # Persist only on a window boundary, never per tick. The save that normally
        # carries this is driven by counter samples — which by construction stop
        # arriving during exactly the minutes being measured, so without this an HA
        # restart mid-stall would silently restart the clock.
        if result["action"] in ("reset", "fire"):
            self.hass.async_create_task(self.async_save())

        return {"fired": fired, "area": result["reason"], "excluded": excluded}

    def _stuck_watch_excluded(
        self, *, vacuum_entity_id: str, active_job: dict[str, Any], err_open: bool
    ) -> bool:
        """Is the robot legitimately not covering floor right now?

        Every branch RESETS the window rather than suppressing it — see
        stuck_watch.evaluate_area_window for why a suppress-only mute fires on the
        first unmuted tick after every mid-run recharge.

        SANITY CHECK, and it is the whole point: hardware Case 1 — the robot wedged in
        a corner, still moving — passes every one of these. She was `cleaning`, in an
        active task state, not charging, not docked or returning, no phases, not
        paused, no error. A critique that only adds mutes is how you ship a detector
        that never fires.

        The exclusion refused by name: anything requiring the pose to be still. She
        was moving the whole time.
        """
        if str(active_job.get("status") or "").strip().lower() not in stuck_watch.WATCHED_STATUSES:
            return True
        if not active_job.get("has_observed_active_lifecycle"):
            # The never-started reaper owns a run that never moved; racing it would
            # produce two answers for one situation.
            return True
        if err_open:
            # The error trigger owns this run. Also what stops one physical stall
            # producing two notifications — a rule, not an accident of two timeouts.
            return True

        vac = self.hass.states.get(vacuum_entity_id)
        vac_state = str(getattr(vac, "state", "") or "").strip().lower()
        if vac_state == "paused":
            # Covers the up-to-60s lag before the pause reaper reconciles an app-side
            # or physical-button pause onto the job record.
            return True
        if is_non_cleaning_vacuum_state(vac_state):
            return True
        if _is_charging_impl(self.hass, vacuum_entity_id):
            # A measured deep recharge ran 88 minutes. Nothing about it is a stall.
            return True

        phases = active_job.get("phases") or []
        idx = active_job.get("current_phase_index")
        if isinstance(idx, int) and 0 <= idx < len(phases):
            # C36: this read `"type"` until 2026-08-21 and was therefore INERT for the
            # whole life of the guard. planning/run_plan.py stamps `phase_type` on every
            # phase it builds (:887 setdefault, :961 charge_wait, :968 wait, :986 zone)
            # and queue_engine.py:512 hands those dicts to the active job verbatim. A
            # bare `type` key is stamped on a PHASE nowhere in the tree — the only
            # `"type":` phase-shaped literals are STEPS (manager.py:2528/2547) and the
            # history record, which converts `phase_type` -> `type` on the way to disk
            # (learning/history_store.py:805/856). So ptype was always "", never a member
            # of the set below, and a small zone phase under the counter's ~1 m² floor
            # was flagged stalled every time.
            ptype = str((phases[idx] or {}).get("phase_type") or "").strip().lower()
            # NON_CLEANING_PHASE_TYPES is exactly the set wanted, for DIFFERENT reasons
            # than it exists for: charge_wait allows up to 180 minutes with a flat
            # counter BY DESIGN, and a zone is often smaller than the counter's ~1 m²
            # floor. If someone later adds a type to that set for the dock-polling
            # reason, this inherits it silently — check before assuming.
            if ptype in NON_CLEANING_PHASE_TYPES:
                return True

        return False

    def _fire_stuck_event(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        active_job: dict[str, Any],
        trigger: str,
        detail: dict[str, Any],
    ) -> None:
        """Fire EVENT_STALL_DETECTED, carrying which trigger noticed.

        One event for all triggers so stall capture stays a single consumer, with
        `trigger` telling apart "the robot reported it" from "it stopped covering
        floor" — those deserve different words in the notification.
        """
        room_id = active_job.get("current_room_id")
        room_name = (
            self.active_job._room_name_from_active_job(active_job, room_id)
            or (f"Room {room_id}" if room_id is not None else None)
        )
        payload = {
            "vacuum_entity_id": vacuum_entity_id,
            "map_id": str(map_id),
            "room_id": room_id,
            "room_name": room_name,
            "trigger": trigger,
        }
        payload.update(detail)
        self.hass.bus.async_fire(EVENT_STALL_DETECTED, payload)

    def _zone_is_actively_cleaning(self, vacuum_entity_id: str) -> bool:
        """True while a zone phase is REALLY being cleaned — gates the live "Cleaning zone" banner.

        A zone is the trailing phase, so the active job lingers on it through the return → dock →
        dry window before finalize clears it; without this the banner reads "Cleaning zone · ~N min"
        while the robot is docked + drying (the observed bug). The device's ``active_cleaning_target``
        stays ``"N zone"`` for the WHOLE zone — mop-prep dock bounces included — and clears at
        dock-done, so it's the flicker-free signal. When a brand exposes no such entity, fall back
        to "the vacuum isn't docked/returning/idle"."""
        _entities = (_get_adapter_config(vacuum_entity_id) or {}).get("entities", {})
        _at = _entities.get("active_cleaning_target")
        _at_state = self.hass.states.get(_at) if _at else None
        _target = str(_at_state.state).strip().lower() if _at_state is not None else ""
        # "unknown"/"unavailable" are transient/unreliable sentinels, NOT a real target — fall
        # through to the vacuum state rather than wrongly hiding the banner mid-zone on a blip. A
        # genuinely cleared target ("none") DOES mean the zone is done, so it correctly returns
        # False here ("zone" not in "none").
        if _target and _target not in ("unknown", "unavailable"):
            return "zone" in _target
        _vac = self.hass.states.get(vacuum_entity_id)
        _vac_state = str(_vac.state).strip().lower() if _vac is not None else ""
        return _vac_state not in (
            "docked", "returning", "idle", "paused", "unknown", "unavailable", "",
        )

    @staticmethod
    def _saved_zone_name(zone: Any, fallback: Any) -> str:
        """A saved zone's display name, id as fallback. Guards a truthy NON-dict store entry
        (corrupt .storage) that would otherwise crash the whole progress snapshot on `.get()`."""
        if isinstance(zone, dict):
            name = zone.get("name")
            if name:
                return str(name)
        return str(fallback)

    def _build_live_queue_steps(
        self,
        *,
        active_job: dict[str, Any],
        current_room_id: int | None,
        completed_room_ids: list[int],
        progress_percent: int,
        name_by_rid: dict[int, Any],
        charge_eta_minutes: float | None,
        zone_eta_minutes: float | None,
        saved_zones: dict[str, Any],
    ) -> list[dict[str, Any]]:
        """Flatten a RUNNING job's phase sequence into an ordered live-queue chip list — the
        MONITOR twin of the composer. Reads the active_job CLONE (its ``phases``, frozen at launch,
        survive advance), NEVER the live queue, so re-queuing mid-run can't disturb it. Each entry:
        ``{seq, kind: room|charge|wait|zone, state: done|current|upcoming, + live detail on the
        current one}``. An atomic job (no ``phases``) flattens its resolved_rooms as one group."""
        phases = active_job.get("phases")
        has_phases = isinstance(phases, list) and bool(phases)
        phase_list = phases if has_phases else [
            {"phase_type": "room_group", "resolved_rooms": active_job.get("resolved_rooms") or []}
        ]
        cur_idx = _safe_int(active_job.get("current_phase_index"), 0)
        completed = set(completed_room_ids or [])

        def _phase_state(pidx: int) -> str:
            if not has_phases:
                return "current"
            if pidx < cur_idx:
                return "done"
            return "current" if pidx == cur_idx else "upcoming"

        steps: list[dict[str, Any]] = []
        seq = 0
        for pidx, phase in enumerate(phase_list):
            if not isinstance(phase, dict):
                continue
            ptype = str(phase.get("phase_type") or "room_group")
            pstate = _phase_state(pidx)
            if ptype == "charge_wait":
                seq += 1
                steps.append({
                    "seq": seq, "kind": "charge", "state": pstate,
                    "target_battery_percent": _safe_int(phase.get("target_battery_percent"), 100),
                    "eta_minutes": charge_eta_minutes if pstate == "current" else None,
                })
            elif ptype == "wait":
                seq += 1
                steps.append({
                    "seq": seq, "kind": "wait", "state": pstate,
                    "wait_minutes": _safe_int(phase.get("wait_minutes"), 5),
                })
            elif ptype == "zone":
                seq += 1
                steps.append({
                    "seq": seq, "kind": "zone", "state": pstate,
                    "zone_names": [
                        str(self._saved_zone_name(saved_zones.get(str(z)), z))
                        for z in (phase.get("zone_ids") or [])
                    ],
                    "eta_minutes": zone_eta_minutes if pstate == "current" else None,
                })
            else:  # room_group — one chip per room, sub-stated within the current phase
                for room in phase.get("resolved_rooms") or []:
                    if not isinstance(room, dict):
                        continue
                    rid = _safe_int(room.get("room_id"), -1)
                    if pstate == "done":
                        rstate = "done"
                    elif pstate == "upcoming":
                        rstate = "upcoming"
                    elif rid in completed:
                        rstate = "done"
                    elif rid == current_room_id:
                        rstate = "current"
                    else:
                        rstate = "upcoming"
                    seq += 1
                    steps.append({
                        "seq": seq, "kind": "room", "state": rstate,
                        "room_id": rid,
                        "name": room.get("name") or name_by_rid.get(rid),
                        "progress_percent": progress_percent if rstate == "current" else None,
                    })
        return steps

    def _zone_ids_estimate_seconds(
        self, *, vacuum_entity_id: str, map_id: str, zone_ids: list, clean_mode: str
    ) -> int:
        """Summed wall-clock estimate over saved-zone ids for a mode (learned avg else area
        fallback). Shared by the live zone-phase ETA and any caller that just needs a total."""
        from ..learning.zone_learning import estimate_zone_seconds

        map_bucket = get_map_bucket(
            data=self.data, vacuum_entity_id=vacuum_entity_id, map_id=str(map_id)
        )
        saved = (map_bucket or {}).get("saved_zones") or {}
        learned = (map_bucket or {}).get("learned_zones") or {}
        total = 0
        for zid in zone_ids or []:
            zid = str(zid)
            zone = saved.get(zid) if isinstance(saved, dict) else None
            area = None
            if isinstance(zone, dict):
                try:
                    area = float(zone["area_m2"]) if zone.get("area_m2") is not None else None
                except (TypeError, ValueError):
                    area = None
            est = estimate_zone_seconds(learned, zone_id=zid, clean_mode=clean_mode, area_m2=area)
            total += int(est.get("seconds") or 0)
        return total

    def _estimate_queued_zones(
        self, *, vacuum_entity_id: str, map_id: str, resolved_rooms: list
    ) -> dict[str, Any]:
        """Estimate the wall-clock the queued ZONE steps add to a run (rooms are estimated
        separately by the room model). Each zone's time is its learned average for the run's
        mode (Wave 1), else area x a per-mode rate (Wave 0 area); a multi-zone step sums its
        zones — consistent with learning single zones and estimating their sum. Returns a
        per-zone breakdown + totals; ``has_zone`` False when the queue carries no zone step.

        Mode: a rooms+zone run inherits the rooms' mop/vacuum mode (the device is global); a
        zone-only queue has no room to read, so prefer whichever mode the zone actually has a
        sample for, else vacuum (the cheaper fallback)."""
        from ..learning.zone_learning import estimate_zone_seconds

        steps = self.get_queue_steps(
            vacuum_entity_id=vacuum_entity_id, map_id=str(map_id)
        ).get("steps", [])
        zone_steps = [s for s in steps if isinstance(s, dict) and s.get("type") == "zone"]
        if not zone_steps:
            return {"has_zone": False, "seconds": 0, "minutes": 0.0, "zones": []}

        map_bucket = get_map_bucket(
            data=self.data, vacuum_entity_id=vacuum_entity_id, map_id=str(map_id)
        )
        saved = (map_bucket or {}).get("saved_zones") or {}
        learned = (map_bucket or {}).get("learned_zones") or {}
        rooms_mop = any(
            self._room_mode_uses_mop(r.get("clean_mode")) for r in (resolved_rooms or [])
        )

        zones_out: list[dict[str, Any]] = []
        total_seconds = 0
        for step in zone_steps:
            for zid in step.get("zone_ids") or []:
                zid = str(zid)
                zone = saved.get(zid) if isinstance(saved, dict) else None
                name, area = zid, None
                if isinstance(zone, dict):
                    name = zone.get("name") or zid
                    try:
                        area = float(zone["area_m2"]) if zone.get("area_m2") is not None else None
                    except (TypeError, ValueError):
                        area = None
                mode = self._zone_estimate_mode(resolved_rooms, learned, zid, rooms_mop)
                est = estimate_zone_seconds(
                    learned, zone_id=zid, clean_mode=mode, area_m2=area
                )
                secs = int(est.get("seconds") or 0)
                total_seconds += secs
                zones_out.append({
                    "zone_id": zid,
                    "name": name,
                    "clean_mode": mode,
                    "seconds": secs,
                    "minutes": round(secs / 60.0, 2),
                    "source": est.get("source"),
                    "sample_count": int(est.get("sample_count") or 0),
                    "area_m2": area,
                })
        return {
            "has_zone": True,
            "seconds": total_seconds,
            "minutes": round(total_seconds / 60.0, 2),
            "zones": zones_out,
        }

    @staticmethod
    def _zone_estimate_mode(
        resolved_rooms: list, learned: dict, zone_id: str, rooms_mop: bool
    ) -> str:
        """The mop/vacuum bucket to estimate a zone against: the rooms' mode when a run has
        rooms; else the mode the zone already has a learned sample for; else vacuum."""
        if resolved_rooms:
            return "mop" if rooms_mop else "vacuum"
        buckets = learned.get(str(zone_id)) if isinstance(learned, dict) else None
        if isinstance(buckets, dict):
            for mode in ("mop", "vacuum"):
                bucket = buckets.get(mode)
                if isinstance(bucket, dict) and int(bucket.get("sample_count") or 0) > 0:
                    return mode
        return "vacuum"

    def _open_phased_job_parent(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        phased_job_id: str,
        started_at: str,
        battery_start: int | None,
        phases: list,
        resolved_rooms: list,
    ) -> None:
        """Phased Jobs wave 1: write the parent at RUN START (never at close -- see
        ``open_phased_job``; a parent written at close orphans its children on any
        abnormal end).

        Deliberately best-effort. The parent is an aggregate for review, not part of
        dispatch: a failure to write it must never stop the vacuum from cleaning.
        """
        try:
            from ..learning.history_store import LearningHistoryStore

            estimate = self.get_planned_job_estimate(
                vacuum_entity_id=vacuum_entity_id,
                map_id=map_id,
                resolved_rooms=resolved_rooms,
            )
            LearningHistoryStore(self.hass).open_phased_job(
                vacuum_entity_id=vacuum_entity_id,
                phased_job_id=phased_job_id,
                map_id=map_id,
                started_at=started_at,
                battery_start=battery_start,
                planned_phases=phases,
                planned_estimate=estimate,
                planned_rooms=resolved_rooms,
            )
        except Exception:  # noqa: BLE001 - telemetry must not break a run start
            _LOGGER.exception("could not open phased-job parent %s", phased_job_id)

    def get_planned_job_estimate(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        resolved_rooms: list | None = None,
    ) -> dict[str, Any]:
        """Return the current prestart planned estimate from queue/payload state.

        Pass resolved_rooms to bypass the payload state lookup — needed when
        the payload has already been cleared after job start but active_job
        still holds the room list.

        Folds in any queued ZONE steps: the room model above only covers rooms, so a
        rooms+zone total would under-count and a zone-only queue would read "unavailable".
        """
        payload_state = self.get_payload_state(vacuum_entity_id=vacuum_entity_id, map_id=map_id)
        queue_state = self.get_queue_state(vacuum_entity_id=vacuum_entity_id, map_id=map_id)
        current_battery = self._get_battery_level(vacuum_entity_id)
        learning = self._get_learning_manager()

        effective_rooms: list = (
            resolved_rooms
            if resolved_rooms is not None
            else list(payload_state.get("resolved_rooms", []))
        )

        if learning is None:
            return {
                "vacuum_entity_id": vacuum_entity_id,
                "map_id": str(map_id),
                "available": False,
                "reason": "learning_unavailable",
                "message": "Learning system is unavailable.",
                "queue_room_ids": list(queue_state.get("queue_room_ids", [])),
                "payload_room_count": int(payload_state.get("room_count", 0)),
            }
        if current_battery is None:
            # RP-042/RF-36: an unreadable battery can no longer masquerade as 0
            # -- estimating from a 0% reading would report a wildly pessimistic
            # (or nonsensical) runway, so refuse the estimate the same way an
            # unavailable learning system does rather than guess.
            return {
                "vacuum_entity_id": vacuum_entity_id,
                "map_id": str(map_id),
                "available": False,
                "reason": "battery_unavailable",
                "message": "Battery level is unavailable.",
                "queue_room_ids": list(queue_state.get("queue_room_ids", [])),
                "payload_room_count": int(payload_state.get("room_count", 0)),
            }

        estimate = learning.estimate_from_manager(
            self,
            vacuum_entity_id,
            str(map_id),
            float(current_battery),
            1.0,
            5.0,
            None,
            resolved_rooms=effective_rooms,
        )
        can_run_now = bool(estimate.get("can_run_now", False))
        water_estimate = self.estimate_job_water_usage(
            vacuum_entity_id=vacuum_entity_id,
            resolved_rooms=effective_rooms,
            room_timeline=list(estimate.get("room_timeline", [])),
        )

        # Fold queued zone steps into the totals — the room model above covers only rooms.
        # A rooms+zone run adds the zone's learned time; a zone-only queue (rooms estimate
        # errors with no_payload) becomes available purely on its zone time.
        zone_estimate = self._estimate_queued_zones(
            vacuum_entity_id=vacuum_entity_id, map_id=str(map_id), resolved_rooms=effective_rooms
        )
        zone_minutes = float(zone_estimate.get("minutes") or 0.0)
        has_zone_time = bool(zone_estimate.get("has_zone") and (zone_estimate.get("seconds") or 0) > 0)
        merged_total = round(float(estimate.get("total_minutes") or 0.0) + zone_minutes, 2)
        available = can_run_now or has_zone_time

        return {
            **estimate,
            "available": available,
            "reason": "ready" if available else str(estimate.get("reason", "estimate_unavailable")),
            "message": str(estimate.get("message", "")).strip() or (
                "Planned estimate ready." if available else "Planned estimate unavailable."
            ),
            "total_minutes": merged_total,
            "job_eta_minutes": merged_total,
            "zone_estimate": zone_estimate,
            "queue_room_ids": list(queue_state.get("queue_room_ids", [])),
            "payload_room_count": int(payload_state.get("room_count", 0)),
            "current_battery": current_battery,
            "water_estimate": water_estimate,
        }

    #: Job states during which the estimate panel shows the plan FROZEN at dispatch
    #: rather than a live recompute. Deliberately excludes the terminal states —
    #: once a run ends the panel is planning the NEXT one again.
    _FROZEN_ESTIMATE_STATUSES = frozenset({"started", "paused"})

    def _planned_estimate_for_dashboard(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
    ) -> dict[str, Any]:
        """The estimate the dashboard should show: PLANNING live, RUNNING frozen.

        While a job is in flight the panel must answer "what was planned for this
        run", not "what would I plan right now". Those are different questions and
        only the first one is answerable: job start CLEARS the payload state that
        ``get_planned_job_estimate`` computes from, so a live recompute mid-run
        finds no rooms and returns ``available: False`` — which is exactly why the
        panel emptied itself the moment a run started.

        The frozen answer is written at dispatch into the live job snapshot, so
        this is a source swap, not a second computation — there is no way for the
        two to disagree.

        Falls through to the live estimate whenever the frozen one is missing
        (an older run predating the snapshot, a job whose id does not match the
        snapshot's, learning unavailable). A degraded panel is the pre-existing
        behaviour; showing the PREVIOUS run's plan as this one's would be new and
        worse, which is why the job id is matched rather than assumed.
        """
        live = self.get_planned_job_estimate(
            vacuum_entity_id=vacuum_entity_id,
            map_id=map_id,
        )

        active_job = self.get_active_job(vacuum_entity_id=vacuum_entity_id, map_id=map_id)
        if str(active_job.get("status") or "") not in self._FROZEN_ESTIMATE_STATUSES:
            return live

        learning = self._get_learning_manager()
        if learning is None:
            return live
        try:
            frozen = learning.get_dispatch_planned_estimate(
                vacuum_entity_id=vacuum_entity_id,
                job_id=active_job.get("job_id"),
            )
        except Exception:  # pragma: no cover - a snapshot read must not break the card
            _LOGGER.exception(
                "Frozen planned estimate lookup failed for %s", vacuum_entity_id
            )
            return live
        if not isinstance(frozen, dict) or not frozen:
            return live

        # Marked so the card can label it — "planned at dispatch" is a different
        # claim from "planned right now", and an unlabelled frozen number would be
        # indistinguishable from a live one that simply stopped moving.
        out = dict(frozen)
        out["source"] = "dispatch_snapshot"
        out["frozen_at_dispatch"] = True
        return out

    def get_job_control_state(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        progress: dict[str, Any],
    ) -> dict[str, Any]:
        """Return card-facing action state for one job.

        SNAP-2: ``progress`` is the caller's OWN get_job_progress_snapshot() result —
        composing it again here doubled the compose (and, before the anomaly-emission
        hoist, doubled the bus-fire side effects) on every get_dashboard_snapshot() call,
        since that method calls both this and get_job_progress_snapshot directly. Callers
        compute it once and pass it in; the two production callers are
        get_dashboard_snapshot (below) and the get_job_control_state service handler
        (services/job_control.py), which composes its own progress snapshot first.
        """
        active_job = self.get_active_job(vacuum_entity_id=vacuum_entity_id, map_id=map_id)
        start_status = self.get_start_status(vacuum_entity_id=vacuum_entity_id, map_id=map_id)
        lifecycle = self.get_lifecycle_state(vacuum_entity_id=vacuum_entity_id, map_id=map_id)
        status = str(active_job.get("status", "idle")).strip().lower()
        finalized = bool(active_job.get("finalized"))

        can_pause = status == "started"
        can_resume = status == "paused"
        can_cancel = status in {"started", "paused"}
        can_clear = status in {"completed", "cancelled", "failed", "interrupted"} or finalized
        can_start = bool(not start_status.get("blocked", False))

        reason_detail = (
            str(active_job.get("finalize_summary", {}).get("status", "")).strip()
            or str(start_status.get("reason", "")).strip()
            or str(lifecycle.get("lifecycle_state", "")).strip()
        )
        pause_timeout_settings = self.get_pause_timeout_settings(
            vacuum_entity_id=vacuum_entity_id
        )
        pause_timeout_minutes_default = _normalize_pause_timeout_minutes(
            pause_timeout_settings.get("pause_timeout_minutes_default")
        )
        pause_timeout_minutes_effective = _normalize_pause_timeout_minutes(
            active_job.get("pause_timeout_minutes")
            if status in {"started", "paused"}
            else pause_timeout_minutes_default
        )

        return {
            "vacuum_entity_id": vacuum_entity_id,
            "map_id": str(map_id),
            "status": status,
            "status_label": _display_label(status),
            "terminal": status in {"completed", "cancelled", "failed", "interrupted"},
            "can_start": can_start,
            "can_pause": can_pause,
            "can_resume": can_resume,
            "can_cancel": can_cancel,
            "can_clear": can_clear,
            "reason": start_status.get("reason"),
            "reason_label": _display_label(start_status.get("reason")),
            "reason_detail": reason_detail,
            "message": start_status.get("message") or lifecycle.get("message"),
            "pause_timeout_minutes_default": pause_timeout_minutes_default,
            "pause_timeout_minutes_effective": pause_timeout_minutes_effective,
            "warning": bool(start_status.get("warning", False) or lifecycle.get("warning", False)),
            "status_summary": progress.get("status_summary") or self._job_status_summary(
                active_job=active_job,
                lifecycle_state=lifecycle,
                progress_snapshot=progress,
            ),
            "job_id": active_job.get("job_id"),
            "current_room_id": progress.get("current_room_id"),
        }

    # ------------------------------------------------------------------
    # anchor: BNT7JDBC
    # Upkeep / maintenance
    # ------------------------------------------------------------------

    def get_upkeep_snapshot(self, **kwargs) -> dict:
        """Delegate to MaintenanceManager."""
        return self.maintenance.get_upkeep_snapshot(**kwargs)

    def get_maintenance_source_candidates(self, **kwargs) -> list:
        """Delegate to MaintenanceManager."""
        return self.maintenance.get_maintenance_source_candidates(**kwargs)

    def _entity_bindings(self, vacuum_entity_id: str) -> list[dict[str, Any]]:
        """One row per role: what we read, and HOW we chose it (live:ENT-11).

        Assembled server-side so the card stays a display layer — the adapter
        owns the truth, per the Setup tab's existing contract.

        This is the data behind the "System" sub-tab, whose DEFAULT view is the
        full table rather than a filtered one. Every other surface renders only
        roles that FAILED, and a failures-only view is structurally blind to the
        defect that motivated all of this: a collision resolves SUCCESSFULLY, to
        a real enabled entity, just the wrong one by ~4000x. That screen looks
        healthy.

        Best-effort throughout: this decorates a dashboard that must render
        whether or not capability detection is happy.
        """
        config = _get_adapter_config(vacuum_entity_id) or {}
        entities = config.get("entities") or {}
        overrides_applied: dict[str, Any] = {}

        reasons: dict[str, Any] = {}
        decisions: dict[str, Any] = {}
        sources: dict[str, Any] = {}
        remaps = config.get("_entity_remaps") or {}
        try:
            caps = self.get_vacuum_capabilities_snapshot(
                vacuum_entity_id=vacuum_entity_id
            )
            if isinstance(caps, dict):
                reasons = caps.get("entity_resolution_reasons") or {}
                # COPIES: the block below augments both, and these are live
                # references into the stored capabilities snapshot — mutating them
                # would write a presentation detail back into persisted state.
                sources = dict(caps.get("entity_sources") or {})
                augmentation = caps.get("entity_augmentation") or {}
                decisions = augmentation.get("decisions") or {}
                overrides_applied = dict(augmentation.get("overrides_applied") or {})
                # A role the adapter probes rather than declares still belongs in
                # the table — otherwise task_status, the role that tells the card
                # what the vacuum is DOING, would be missing from the one screen
                # built to show what we read.
                #
                # ⚠ BUT ONLY IF IT RESOLVED. `detect_capabilities` returns a FIXED
                # dict and emits EVERY key unconditionally, `None` where the probe
                # found nothing — and that vocabulary is EUFY'S: work_mode,
                # dock_status, water_level, robot_position_x/y. Merging it whole
                # put five Eufy roles in the System table of every Roborock, each
                # with a 54-option picker, for concepts that brand does not have.
                # `diagnostics.py` already gates exactly this (live:ENT-BRAND-1) and
                # this copy did not.
                #
                # It is not cosmetic: a user filled one in. Offered a `work_mode`
                # picker on a Saros 20, he chose the sensible-looking
                # `..._status`, and VA then told him his chosen entity was missing
                # while displaying its value — because an override is only honoured
                # for a role that HAS a candidate list, and this one never did.
                # Reported 2026-10-05.
                #
                # A role that resolved is real whoever probed it; a role that is
                # None and undeclared is another brand's word.
                for role, entity_id in (caps.get("entities") or {}).items():
                    if entity_id or role in entities:
                        entities.setdefault(role, entity_id)
        except Exception:  # pragma: no cover - defensive
            _LOGGER.debug(
                "entity bindings: capabilities unavailable for %s",
                vacuum_entity_id, exc_info=True,
            )

        # `overrides_applied` above only ever mentions CANDIDATE roles, because it
        # is written by the candidate-augmentation pass. A declared-only role —
        # battery, the totals, dock_firmware_version, scene_select, and every role
        # on a brand that probes few — is overridden in `entities` and absent from
        # that report. Reading only the report therefore produced a row showing the
        # user's entity while labelling it "Name match" and leaving the picker on
        # "Automatic": the binding right, the explanation wrong, on the one screen
        # built to be trusted about exactly this.
        #
        # The adapter's stored map is the authority on what the user asked for; the
        # equality check keeps the label honest when a stale override did NOT win.
        for _role, _chosen in (config.get("_entity_overrides") or {}).items():
            if isinstance(_chosen, str) and entities.get(_role) == _chosen:
                overrides_applied.setdefault(_role, _chosen)
                sources.setdefault(_role, "override")

        # live:ENT-13 — the picker's options: everything on the vacuum's CONFIG
        # ENTRY, narrowed to the role's domain.
        #
        # CONFIG ENTRY, NOT DEVICE, and the difference is not theoretical.
        # Roborock gives the dock its OWN device: on the maintainer's install
        # `vacuum.ivy` sits on device "Ivy" while
        # `binary_sensor.ivy_dock_mop_drying` sits on "Ivy Dock" — a different
        # device, the same config entry. Device-scoped options would hide every
        # dock entity from the picker on that brand.
        #
        # It costs almost nothing: measured across three vacuums, config-entry
        # scope adds +1 entity for Ivy, +3 for Robin and +0 for Alfred over device
        # scope. Domain filtering is what keeps the list readable (15/25/39
        # sensors respectively) — a role needing a sensor can never want a select.
        #
        # Cross-vacuum contamination is not a risk here for the same reason it is
        # not in ENT-5: each vacuum on this install has its own config entry. Where
        # that is NOT true the list would include a second machine's entities, and
        # the user is choosing explicitly, so a wrong pick is visible and revocable.
        pickable: list[str] = []
        try:
            from .capabilities import _sweep_siblings

            registry = er.async_get(self.hass)
            entry = registry.async_get(vacuum_entity_id)
            if entry is not None:
                pickable, _device_count = _sweep_siblings(registry, entry)
        except Exception:  # pragma: no cover - defensive
            _LOGGER.debug(
                "entity bindings: could not list pickable entities for %s",
                vacuum_entity_id, exc_info=True,
            )

        rows: list[dict[str, Any]] = []
        for role in sorted(entities):
            entity_id = entities.get(role)
            decision = decisions.get(role) or {}
            rows.append({
                "role": role,
                "entity_id": entity_id if isinstance(entity_id, str) else None,
                # live:ENT-2 — resolved / disabled / registered_no_state / absent
                # / override_unresolved. "Absent" and "switched off" need
                # opposite fixes and used to render identically.
                "reason": reasons.get(role),
                # live:ENT-9 — WHICH rung decided, when the role was contested.
                # None means it was never contested, NOT that nothing decided it.
                # live:ENT-12. Precedence: the ladder rung that settled a CONTEST,
                # else where the winning candidate came from, else the declared-map
                # rescue, else plain derivation. Reporting "name match" for an entity
                # the sibling search rescued is a visible falsehood on the one screen
                # built to be trusted.
                "chosen_by": (
                    decision.get("by")
                    or sources.get(role)
                    or ("declared_rescue" if role in remaps else None)
                    # live:ENT-13 — the LAST rung, and the one that was missing.
                    #
                    # `entity_sources` only ever records a PROBE-resolved role, so a
                    # role that came from the adapter's declared map carried no
                    # provenance at all. The card then fell back to "Name match"
                    # regardless — a positive claim that a rung fired, on rows where
                    # nothing had been recorded. Measured on a live install: 21 of 21
                    # rows on one vacuum, 12 of 17 on the other.
                    #
                    # `resolve_declared_entities` already answers this exactly: it
                    # reports every id it had to REPAIR, so a declared role absent
                    # from that report is one whose derived name resolved on its own.
                    # That IS a name match — the original wording was right, it was
                    # simply being asserted without evidence. Annotation only: this
                    # reads `entities`, which resolution has already finished with,
                    # and changes no binding.
                    or (
                        FROM_DERIVED
                        if isinstance(entity_id, str)
                        and entity_id
                        and self.hass.states.get(entity_id) is not None
                        else None
                    )
                ),
                # The alternatives and why each lost. Only the rungs actually
                # RUN appear: the ladder short-circuits, so anything below the
                # deciding rung was never evaluated and must never be rendered
                # as agreeing.
                "rejected": decision.get("rejected") or {},
                "options": sorted(
                    item for item in pickable
                    if not entity_id
                    or item.partition(".")[0] == str(entity_id).partition(".")[0]
                ),
                "overridden": role in overrides_applied,
            })
        return rows

    def get_dashboard_snapshot(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
    ) -> dict[str, Any]:
        """Return one card-friendly dashboard snapshot."""
        lifecycle = self.get_lifecycle_state(vacuum_entity_id=vacuum_entity_id, map_id=map_id)
        start_status = self.get_start_status(vacuum_entity_id=vacuum_entity_id, map_id=map_id)
        # SNAP-2: compose the progress payload ONCE and hand the SAME dict to
        # get_job_control_state — it used to recompute its own copy, doubling the compose
        # (and, before the anomaly-emission hoist, doubling the bus-fire side effects) on
        # every get_dashboard_snapshot() call.
        job_progress = self.get_job_progress_snapshot(vacuum_entity_id=vacuum_entity_id, map_id=map_id)
        job_control = self.get_job_control_state(
            vacuum_entity_id=vacuum_entity_id, map_id=map_id, progress=job_progress,
        )
        upkeep = self.get_upkeep_snapshot(vacuum_entity_id=vacuum_entity_id)
        planned_job_estimate = self._planned_estimate_for_dashboard(
            vacuum_entity_id=vacuum_entity_id,
            map_id=map_id,
        )

        # Adapter vocabulary is the card's source for user-facing
        # dropdown option lists (clean_mode_options, fan_speed_options,
        # water_level_options, clean_intensity_options) plus the alias
        # maps. Static per adapter — the card uses whatever the adapter
        # declares rather than probing upstream select entities, which
        # only exist on some brands.
        _adapter_cfg = _get_adapter_config(vacuum_entity_id) or {}
        adapter_vocabulary = dict(_adapter_cfg.get("vocabulary", {}) or {})
        # RESOLVE THE PASS-DENSITY AXIS INTO THE SNAPSHOT'S COPY (issue #71).
        #
        # The snapshot ships the adapter's vocabulary WHOLESALE, and the card asks for
        # it by canonical name — `state/learning.js::adapterOptionsFor` does
        # `vocab[`${role}_options`]`. Wholesale is therefore exactly why it does NOT
        # resolve: Roborock declares `path_type_options`, so asking for
        # `clean_intensity_options` returned undefined and FOUR snapshot-reading
        # surfaces rendered nothing — the room-editor modal, the rule editor, the
        # review matcher and the external-jobs wizard. The two cards that read the room
        # SWITCH attributes were fine, which is what made this look already-solved.
        #
        # A COPY, and the adapter's own config is left untouched: two shipped tests
        # assert `clean_intensity_options` is absent from Roborock's declared block
        # (test_adapter.py [:343], [:556]), and that remains true — the brand still
        # declares its own word. This resolves for the card only.
        # ⚠ ORDER IS LOAD-BEARING, AND THE OBVIOUS ORDER IS WRONG.
        #
        # Derive the defaults from the BRAND'S OWN vocabulary first, BEFORE resolving
        # the canonical key into the copy. `default_setting_values` folds the brand's
        # pass-density field onto the canonical name by asking `resolve_axis` which
        # field this brand uses — so if the canonical key has already been inserted,
        # the resolver finds the key we just wrote, answers "clean_intensity", and the
        # fold never runs. The result shipped `path_type` (which nothing reads) and NO
        # `clean_intensity`, so the card could not tell a Roborock room was at its
        # default and the path chip rendered on every room — the opposite of this
        # change's whole purpose, on the one brand it was written for.
        _setting_defaults = default_setting_values(
            _adapter_cfg.get("room_profiles"), _adapter_cfg.get("vocabulary")
        )
        _, _ci_options = resolve_axis(adapter_vocabulary, "clean_intensity")
        if _ci_options:
            adapter_vocabulary.setdefault("clean_intensity_options", _ci_options)
        # THE BRAND'S OWN DEFAULT FOR EACH AXIS, so the card can ask whether a room is
        # at its default instead of hardcoding brand words to guess. `rooms.js` decided
        # that with `["off","normal"]` for suction — words no shipped brand has, so the
        # test never fired — and `"standard"` for the path, right for two brands by luck
        # and wrong for Eufy, where `standard` is a RETIRED value. Core owns the KEY,
        # never the brand's word (f/eufy_is_not_the_default).

        # Per-room editor capability hints surfaced to the card:
        # - max_clean_passes: upper bound for the passes chips (the dispatch
        #   clamp). Default 2 keeps the historical Eufy editor unchanged;
        #   Roborock declares passes_max=3.
        # - mop_active: brands whose mop is driven by a physical tank sensor
        #   (Roborock binary_sensor.{id}_water_box_attached, declared as
        #   entities.mop_active) report whether the tank is attached, so the
        #   editor surfaces mop state + the water-level field from reality rather
        #   than a per-room clean_mode the device doesn't expose. None when the
        #   adapter declares no tank sensor (Eufy → card uses clean_mode instead).
        _dispatch_cfg = _adapter_cfg.get("dispatch", {}) or {}
        max_clean_passes = int(_dispatch_cfg.get("passes_max", 2) or 2)
        # - passes_is_global: brands whose passes is one batch scalar for the whole
        #   run (Roborock repeat) rather than per-room. The editor keeps per-room
        #   passes chips but notes the strongest setting applies to the whole run.
        passes_is_global = bool(_dispatch_cfg.get("passes_is_global", False))
        _mop_active_entity = (_adapter_cfg.get("entities", {}) or {}).get("mop_active")
        mop_active: bool | None = None
        if _mop_active_entity:
            _mop_state = self.hass.states.get(_mop_active_entity)
            mop_active = bool(
                _mop_state is not None
                and str(_mop_state.state).strip().lower() == "on"
            )

        # - supports_room_profiles: reusable per-room profile presets bundle
        #   several per-room fields. Brands that expose only one editable per-room
        #   field (Roborock: fan; everything else global/unsettable) declare this
        #   False so the editor hides the degenerate profiles section. Default True
        #   keeps the Eufy editor unchanged.
        _caps_cfg = _adapter_cfg.get("capabilities", {}) or {}
        supports_room_profiles = bool(_caps_cfg.get("supports_room_profiles", True))

        # Per-room setting capabilities the CARD needs in order to hide controls the brand
        # cannot honour. The dispatch gate already strips these fields before they reach the
        # wire, so nothing was mis-dispatched — but the card was never told, so it kept
        # OFFERING (and saving) an Edge Mopping toggle and a water-level picker to a brand
        # that declares them unsupported. The user set a value that silently did nothing.
        #
        # Read from `_caps_cfg` — the adapter's DECLARED capabilities — matching every
        # sibling flag in this builder. Note there is a second, runtime-DETECTED capability
        # dict (core/capabilities.detect_capabilities) which the dispatch gate reads, and
        # the two share key names; they agree for both shipped brands only because each
        # declares in both places. Reconciling those two dictionaries is a separate open
        # finding (adapter audit CAP-3) — until it lands, a brand that declares here but
        # not as a capability_hint would show the control and have it stripped at dispatch.
        supports_water_control = bool(_caps_cfg.get("supports_water_control", True))
        supports_edge_mopping = bool(_caps_cfg.get("supports_edge_mopping", True))

        # Capability hints surfaced in the dashboard snapshot:
        # - supports_base_station: the vacuum has a dock/Base Station — True when
        #   the adapter declares an enabled dock_events block OR any station/wash/
        #   dry/empty capability. Eufy (X10 dock) True; Roborock S6 (no dock) False.
        #   The card hides the Base Station nav tab when this is False.
        # - supports_map_bounds: whether the brand does CV map segmentation — gated
        #   on the STATIC segmenter engine declaration (a real non-noop engine,
        #   Eufy "cv_image_v1", vs "noop_fallback" = native segments / no CV,
        #   Roborock). Deliberately NOT gated on the runtime-detected
        #   supports_robot_position so a detection blip can't flip it for Eufy.
        #   NOTE: the Map Bounds review tab this once gated was removed with the
        #   mapping split — the value is still derived (and tested) as a brand
        #   capability, but no card surface consumes it today.
        # Both default to True when the key is absent (Eufy + older-backend safe).
        _dock_events_cfg = _adapter_cfg.get("dock_events", {}) or {}
        # anchor: CN585YGW  supports_base_station derivation
        supports_base_station = bool(_dock_events_cfg.get("enabled")) or any(
            bool(_caps_cfg.get(_k))
            for _k in (
                "supports_mop_wash",
                "supports_mop_dry",
                "supports_empty_dust",
                "supports_station_water",
            )
        )
        _mapping_cfg = _adapter_cfg.get("mapping", {}) or {}
        _segmenter_engine = _mapping_cfg.get("segmenter_engine")
        # anchor: CN5APNA9  supports_map_bounds derivation — CV segmentation gated on a real segmenter_engine
        supports_map_bounds = bool(
            _segmenter_engine and _segmenter_engine != "noop_fallback"
        )
        # anchor: RNQ433CB  card-facing capability copy: adapter `capabilities` config
        # block ↔ this snapshot — the replica set
        # This snapshot is an EXPLICIT key list, NOT a spread of `_caps_cfg`. So every
        # capability flag the card reads is written twice: once in the adapter's
        # `capabilities` config block (the source) and once HERE (extract + emit below).
        # Add a flag to a config block but not here and it never reaches the card — silent,
        # all tests green (each side self-consistent). That is exactly how `supports_goto`
        # shipped invisible on 2026-08-30. When you add a card-facing capability, touch BOTH
        # sites; see docs/dev/00c-replicas.md.
        #
        # Ad-hoc free-form zone cleaning (draw a box on the live map → clean it).
        # Brand capability flag (adapter dispatch.zone_command provides the verb).
        # The card ADDITIONALLY requires a resolved live-map image before exposing
        # the zone-draw control — you draw the box on that image, and the live map
        # only exists on the fork that also accepts zone_clean.
        supports_zone_clean = bool(_caps_cfg.get("supports_zone_clean", False))
        # Cruise-to-point ("tap the map → send the robot there"). Brand capability flag
        # (adapter dispatch.goto provides the verb); the card additionally requires a
        # co-registered live-map/VA backdrop before exposing the tap control.
        supports_goto = bool(_caps_cfg.get("supports_goto", False))
        # Native per-clean zone settings the card renders as selects (Dreame suction/water),
        # derived from the adapter's zone.params: {key,label,options[{value,label}],default}.
        # The card sends the chosen canonical tokens back in start_zone_clean.settings, and
        # dispatch maps each to its device wire code. Empty for brands whose zone takes no
        # per-call settings (Roborock/Eufy) — the card then falls back to its own controls.
        zone_settings = [
            {"key": _p.get("key"), "label": _p.get("label") or _p.get("key"),
             "options": _p.get("options") or [], "default": _p.get("default")}
            for _p in (((_adapter_cfg.get("zone") or {}).get("global_precall") or {}).get("settings") or [])
            if _p.get("key") and _p.get("options")
        ]
        # THE DEVICE'S GLOBAL SETTING AXES + WHICH MODE IT IS IN, for a brand whose
        # per-room and global settings are mutually exclusive MODES rather than layers
        # (Dreame). Same projection as zone_settings above, from dispatch.global_settings —
        # one declared spec serves both, because the axes belong to the device.
        #
        # THE MODE IS READ FROM THE SWITCH ITSELF, not from anything the card holds. That
        # is the whole design: with the gate OFF the device never reads its saved per-room
        # store, so every per-room value the card shows is inert and the globals are what
        # the next run uses. The card needs the mode to render the surface that actually
        # controls that run. None = unknown, or a brand with no such mode.
        _gs_cfg = ((_adapter_cfg.get("dispatch") or {}).get("global_settings")) or {}
        # `current` IS WHAT THE DEVICE HOLDS RIGHT NOW, and the card seeds each picker from
        # it rather than from `default`. Chris's ruling: a draft must not send defaults
        # blindly, and showing what will be sent is what makes it not blind.
        #
        # Seeded from `default`, the panel showed "Standard" while the owner's robot was on
        # Turbo, and starting the run moved it -- consistent with what was SENT, but not with
        # what they had. Seeded from `current`, an untouched axis sends the value already
        # there (a no-op push whose restore is the identity), so nothing changes that the
        # owner did not see and choose. `default` stays as the last resort for an axis whose
        # entity is unreadable.
        #
        # Reverse-mapped through the declared value_map, because the entity reports the WIRE
        # word ("sweeping") and every other field here speaks canonical tokens ("vacuum"). A
        # raw wire word would match no option and the picker would fall back silently.
        _obj = vacuum_entity_id.split(".", 1)[-1]
        global_settings = []
        for _p in (_gs_cfg.get("settings") or []):
            if not (_p.get("key") and _p.get("options")):
                continue
            _cur = None
            _suffix = _p.get("entity_suffix")
            if _suffix:
                _st = self.hass.states.get(f"{_p.get('domain', 'select')}.{_obj}_{_suffix}")
                _raw = _st.state if _st is not None else None
                if _raw not in (None, "", "unknown", "unavailable"):
                    _vmap = _p.get("value_map") or {}
                    _back = {str(v): k for k, v in _vmap.items()}
                    _cur = _back.get(str(_raw), str(_raw))
                    if _cur not in {o.get("value") for o in (_p.get("options") or [])}:
                        _cur = None  # a word this axis does not declare is not a pick
            global_settings.append({
                "key": _p.get("key"), "label": _p.get("label") or _p.get("key"),
                "options": _p.get("options") or [], "default": _p.get("default"),
                "current": _cur,
            })
        # THE PHASE OUTLINE, BOTH SHAPES. The snapshot cannot see the card's unsaved
        # strict-order toggle, and on a path-optimising brand that toggle is exactly what
        # turns one batch phase into one per room -- so projecting a single shape would show
        # the owner two stages for a run that will have five, and an override would land on
        # the wrong one. Both are projected and the CARD picks by its own toggle: one
        # derivation owner, no phase logic card-side. Identical lists on a brand or a
        # stepped queue where the flag changes nothing, which costs only this comment.
        global_settings_phases: list[dict[str, Any]] = []
        global_settings_phases_strict: list[dict[str, Any]] = []
        if _gs_cfg:
            try:
                global_settings_phases = self.run_plan.project_run_phases(
                    vacuum_entity_id=vacuum_entity_id, map_id=str(map_id), strict_order=False,
                )
                global_settings_phases_strict = self.run_plan.project_run_phases(
                    vacuum_entity_id=vacuum_entity_id, map_id=str(map_id), strict_order=True,
                )
            except Exception:  # noqa: BLE001
                # An outline is a nicety; the snapshot is not. A brand whose queue cannot
                # be projected renders the base block only, which is the pre-per-stage
                # behaviour, rather than failing the whole card.
                _LOGGER.debug(
                    "global settings: phase outline unavailable for %s",
                    vacuum_entity_id, exc_info=True,
                )
        global_settings_mode = None
        if _gs_cfg.get("gate_switch_suffix"):
            _gate_state = self.hass.states.get(
                f"switch.{vacuum_entity_id.split('.', 1)[-1]}"
                f"_{_gs_cfg['gate_switch_suffix']}"
            )
            if _gate_state is not None and _gate_state.state in ("on", "off"):
                global_settings_mode = _gate_state.state

        # Per-clean zone cap surfaced to the card so the draw stops at the brand limit
        # (Eufy 10, Roborock S6 5). Per-zone SIZE limits are enforced server-side at dispatch.
        zone_max = int(_caps_cfg.get("zone_max", 10) or 10)
        # Per-zone SIZE bounds. These ARE enforced server-side at dispatch, but the card
        # was never told them — so the only way a user discovered an out-of-bounds box was
        # to draw it and have the clean silently refuse. Surfacing them lets the draw stop
        # at the limit instead. The two brands express the limit in DIFFERENT units (Eufy:
        # side length in metres; Roborock: area in m2), so both shapes are sent and the
        # card uses whichever its brand declares. None means "this brand declares no limit".
        _zone_bounds = {
            "min_side_m": _caps_cfg.get("zone_min_side_m"),
            "max_side_m": _caps_cfg.get("zone_max_side_m"),
            "min_area_m2": _caps_cfg.get("zone_min_area_m2"),
            "max_area_m2": _caps_cfg.get("zone_max_area_m2"),
        }
        zone_bounds = {
            _k: float(_v)
            for _k, _v in _zone_bounds.items()
            if isinstance(_v, (int, float))
        }
        # Whether the brand cleans rooms in the DISPATCHED order (Eufy) or path-optimizes
        # and ignores it (Roborock -> False). Surfaced so the dashboard card offers the
        # strict-order toggle only where it matters (it's a no-op on order-honoring brands).
        # Read through the shared predicate: this line used to be the ONE divergent copy
        # (`bool(_caps_cfg.get(..., True))`, which folds None to False), so the value the
        # card saw could disagree with every gate the backend applied. The card's own test
        # is `honors_clean_order !== false`, matching the predicate.
        honors_clean_order = adapter_honors_clean_order(vacuum_entity_id)
        # The vacuum's provider setting entities (suction / mode / intensity / water
        # level selects), resolved + existence-checked from the adapter's
        # `settings_selects` (the same block the external-run capture uses). Surfaced
        # so the card's zone-clean panel can render them as LIVE controls — a zone
        # clean runs off the device's current settings, so the panel edits these real
        # entities (select.select_option) rather than holding a parallel store.
        _settings_selects = _adapter_cfg.get("settings_selects", {}) or {}
        setting_entities: dict[str, str] = {}
        for _skey, _scfg in _settings_selects.items():
            _seid = (_scfg or {}).get("entity_id")
            if _seid and self.hass.states.get(_seid) is not None:
                setting_entities[_skey] = _seid
        # Vendor-app scenes select (Eufy `select.<object_id>_scene`), declared in
        # the adapter `entities` block. Its options are the app's saved scenes;
        # selecting one RUNS it — so the dashboard card only reads the options to
        # build the "App scenes" run-launcher and fires select_option on Start.
        # Existence-checked; absent (Roborock, or an eufy-clean build without
        # scenes) -> None -> the card hides the scenes group.
        _scene_select_id = (_adapter_cfg.get("entities", {}) or {}).get("scene_select")
        scene_select = (
            _scene_select_id
            if _scene_select_id and self.hass.states.get(_scene_select_id) is not None
            else None
        )
        # Optional CV libraries (numpy / Pillow / scipy) power Auto (CV) map
        # segmentation but are NOT a hard dependency (manifest requirements = []).
        # Surface RUNTIME availability so the card can hide/disable Auto (CV) and
        # explain, instead of silently dead-ending, when they're absent (e.g. HA
        # Container/Core without the science stack). supports_map_bounds stays the
        # STATIC per-brand signal; cv_available is the runtime-library signal.
        from ..mapping.segment_primitives import image_runtime_capabilities
        _cv_caps = image_runtime_capabilities()
        cv_available = bool(_cv_caps.get("pipeline_ready"))
        cv_missing = [
            _name
            for _name in ("numpy", "pillow", "scipy", "scipy_ndimage")
            if not (_cv_caps.get(_name) or {}).get("available")
        ]

        # Live map-image backdrop. Two sources, OVERRIDE-FIRST:
        #   1) An explicit user-chosen entity-id stored per VACUUM
        #      (data["vacuums"][vid]["live_map_image_entity"]), set from the Setup tab.
        #      Needed because some brands' live-map entity is DEVICE-named and won't
        #      match the adapter's {object_id} pattern (e.g. the eufy-clean fork's
        #      camera.<device>_map when the vacuum entity was renamed). Stored per
        #      vacuum, not per map, because the device exposes one live camera
        #      regardless of the active map.
        #   2) Else the ADAPTER's live_map_image_entity_pattern (brand-owned domain +
        #      naming, e.g. Roborock's "image.{object_id}_{map_slug}"). Core only fills
        #      the generic placeholders ({object_id} = the vacuum's object_id,
        #      {map_slug} = the slugified map id).
        # Either source is existence-checked; absent -> no live backdrop (byte-identical
        # to before for brands that declare no pattern and have no override).
        live_map_image_entity = self._resolve_live_map_image_entity(
            vacuum_entity_id=vacuum_entity_id, map_id=map_id, adapter_cfg=_adapter_cfg
        )
        # User's chosen live-map display rotation (0/90/180/270), stored per map so
        # it follows them across devices. Surfaced even at 0 so the card has a value.
        _live_map_bucket = (
            self.data.get("maps", {}).get(vacuum_entity_id, {}).get(str(map_id), {}) or {}
        )
        try:
            live_map_rotation = int(_live_map_bucket.get("live_map_rotation", 0) or 0) % 360
        except (TypeError, ValueError):
            live_map_rotation = 0
        # Per-map overlay-layer visibility (Wave 3b): the user's stored deltas merged
        # over the defaults, so the card knows which map_state_source layers to draw.
        # Independent of map_state_source presence (prefs exist even when no map data).
        from ..mapping.map_source import (
            resolve_furnished_render,
            resolve_overlay_visibility,
        )
        # A5-FURNIS-4: one derivation, shared with get_map_segments, so the
        # dashboard snapshot and the editor cannot answer differently.
        from ..mapping.mapping_services import (
            resolve_area_label_anchors as _derive_area_label_anchors,
        )
        map_overlay_visibility = resolve_overlay_visibility(
            _live_map_bucket.get("overlay_visibility")
        )
        # Adapter declares a `map_render` block iff it can supply the raster for the
        # card's OWN map render → the card offers the "VA-rendered map" backdrop source.
        # Static per brand (Eufy yes, Roborock no — its HA image is already frame-matched).
        supports_va_render = isinstance(_adapter_cfg.get("map_render"), dict)

        return {
            "vacuum_entity_id": vacuum_entity_id,
            "map_id": str(map_id),
            # The user's OWN name for this vacuum, or None. The card header rendered the
            # upstream `friendly_name` and nothing else, so a title set through
            # `setup_set_panel_title` renamed the sidebar and left the card saying whatever the
            # vendor integration called the entity — a setting that could be written and never
            # read back.
            #
            # RAW, NOT `effective_panel_title`. That helper answers the SIDEBAR's question and
            # falls back to "Vacuum Agent", which is right for a sidebar entry and wrong here:
            # it would replace a perfectly good friendly_name with a generic label on every
            # vacuum nobody renamed. None means "the user did not choose one", and the card
            # falls through to friendly_name.
            "panel_title": (
                str(
                    (self.data.get("vacuums", {}).get(vacuum_entity_id) or {}).get("panel_title")
                    or ""
                ).strip()
                or None
            ),
            "status_summary": job_control.get("status_summary") or job_progress.get("status_summary"),
            "attention_summary": upkeep.get("attention_summary"),
            "planned_job_estimate": planned_job_estimate,
            # The live queue as an ordered steps list (room groups + charge/wait
            # breaks). Lets the card render + edit the stepped queue off its normal
            # dashboard refresh. has_breaks False -> a plain flat clean.
            "queue_steps": self.get_queue_steps(
                vacuum_entity_id=vacuum_entity_id, map_id=str(map_id)
            ),
            # Learning-processing toggle state for the card: the box-level flag, this
            # vacuum's collected-but-unprocessed run count, and whether a last estimate
            # exists (so the card shows "N pending" vs "‹last estimate› · N new pending").
            "learning_processing": {
                "enabled": self.learning_processing_enabled,
                "pending_runs": self.get_learning_pending_runs(vacuum_entity_id),
                "has_last_estimate": self._learning_has_last_estimate(vacuum_entity_id),
            },
            "job_progress": job_progress,
            "job_control": job_control,
            "start_status": start_status,
            "lifecycle": lifecycle,
            "upkeep": upkeep,
            "adapter_vocabulary": adapter_vocabulary,
            # Per-axis defaults under CANONICAL names, for "is this room at its
            # default?" — see `_setting_defaults` above.
            "room_setting_defaults": _setting_defaults,
            # The brand id, so the card's vocab() can try a brand-scoped label
            # (vocab.<adapter_id>.<field>.<value>) BEFORE the shared catalog — a brand
            # owns its value's word and must not be overridden by another's (RN6F7RW6).
            "adapter_id": _adapter_cfg.get("adapter_id"),
            "max_clean_passes": max_clean_passes,
            "mop_active": mop_active,
            # live:ENT-10 — the RESOLVED role -> entity_id map, for the card.
            #
            # The frontend derived its own ids (`sensor.${objectId}_battery`,
            # `binary_sensor.${objectId}_charging`), carrying the same naming
            # assumption ENT-1/ENT-5 repaired on the Python side — a FIFTH copy,
            # in a language none of those fixes reach. On issue #49 the battery
            # sensor resolves perfectly in the backend and reads 100, while the
            # card derives an id that does not exist and draws nothing.
            #
            # Publishing what we actually resolved is also the seam the "System"
            # sub-tab renders (§4.5.1): the card should never re-derive something
            # the resolver has already decided.
            "resolved_entities": {
                role: entity_id
                for role, entity_id in (_adapter_cfg.get("entities", {}) or {}).items()
                if isinstance(entity_id, str) and entity_id
            },
            # live:ENT-11 — the "System" sub-tab's binding table.
            "entity_bindings": self._entity_bindings(vacuum_entity_id),
            "supports_room_profiles": supports_room_profiles,
            "passes_is_global": passes_is_global,
            "supports_base_station": supports_base_station,
            "supports_map_bounds": supports_map_bounds,
            "supports_zone_clean": supports_zone_clean,
            "supports_goto": supports_goto,
            "zone_settings": zone_settings,
            "global_settings": global_settings,
            "global_settings_mode": global_settings_mode,
            "global_settings_phases": global_settings_phases,
            "global_settings_phases_strict": global_settings_phases_strict,
            "zone_max": zone_max,
            "zone_bounds": zone_bounds,
            "supports_water_control": supports_water_control,
            "supports_edge_mopping": supports_edge_mopping,
            # Can this vacuum vary its cleaning path at all? True/False when somebody
            # knows — the USER's answer first, then what the brand DERIVED — and None
            # when nobody has established it. The card shows the control unless this is
            # an explicit False, because denying it on no evidence is the defect.
            # NOT `supports_path_control`, which dispatch reads as GO-TO.
            "supports_cleaning_path": self.resolve_vacuum_capability(
                vacuum_entity_id=vacuum_entity_id, capability="supports_cleaning_path",
            ),
            "honors_clean_order": honors_clean_order,
            "setting_entities": setting_entities,
            "scene_select": scene_select,
            "cv_available": cv_available,
            "cv_missing": cv_missing,
            "live_map_image_entity": live_map_image_entity,
            # The per-vacuum map-switching select (None → the card hides the switcher).
            # Backend-fed so the entity-registry lookup stays server-side. Resolved from
            # the declared `active_map` role when that is a select (Roborock, Dreame),
            # else from the eufy-clean fork's `_map_select` sibling of the live-map camera
            # (Eufy, whose active_map is a read-only sensor). See _resolve_map_switcher.
            "map_switcher": self._resolve_map_switcher(
                vacuum_entity_id=vacuum_entity_id,
                live_map_image_entity=live_map_image_entity,
            ),
            "live_map_rotation": live_map_rotation,
            # Whether stall capture is armed for THIS vacuum. Surfaced even when absent
            # (as False) so the card can render the control's real state instead of
            # guessing — a toggle that cannot read its own value is the one that ends up
            # showing the opposite of the truth. Per-vacuum, not per-map: the setting
            # lives on the vacuum record, and the map here only scopes the rest of the
            # snapshot.
            "stall_capture_enabled": bool(
                (self.data.get("vacuums", {}).get(vacuum_entity_id) or {}).get(
                    "stall_capture_enabled"
                )
            ),
            "map_overlay_visibility": map_overlay_visibility,
            # Map-level display data the DASHBOARD map needs (the live map renders the m²
            # chips + noise masks outside the editor, where get_map_segments isn't fetched).
            # Surfaced here from the same bucket as map_overlay_visibility so a dragged label
            # position + a drawn mask PERSIST on the plain dashboard, not only in the editor.
            # A5-FURNIS-4: anchors live ON the room record now, so they survive a
            # re-import via reconciliation's slug matching. Derived through the
            # mapping helper (which still serves legacy side-table entries) so
            # this snapshot and get_map_segments cannot answer differently — a
            # second hand-rolled copy here is how they would drift.
            "area_label_anchors": _derive_area_label_anchors(_live_map_bucket),
            "hidden_regions": (
                list(_live_map_bucket.get("hidden_regions") or [])
                if isinstance(_live_map_bucket.get("hidden_regions"), list) else []
            ),
            # Furnished custom render (Wave 0): the active custom layout's furnished-art
            # placements + per-room viewports, resolved to browser_urls, so a later
            # frontend wave can composite user art over the plain dashboard live map.
            # None unless custom mode + an active layout carrying furnished data.
            "furnished_render": resolve_furnished_render(_live_map_bucket),
            "supports_va_render": supports_va_render,
            # VA-owned read of the provider's OWN segmentation (map_state_source,
            # Wave 1: per-room bbox+name + dock/robot anchors, normalized to the
            # rendered image). Read from the cache the async pre-warm populates — the
            # on-loop snapshot never does the blocking .storage read. Absent marker
            # when not configured / not yet warmed / source not present. No consumer
            # wiring yet (Wave 1 = expose + verify); see docs/dev/map-state-source.md.
            "map_state_source": (
                (self._map_state_source_cache.get(vacuum_entity_id) or {}).get("result")
                or {"present": False, "reason": "not_loaded"}
            ),
            "updated_at": _iso_now(),
        }

    def _resolve_map_switcher(
        self, *, vacuum_entity_id: str, live_map_image_entity: str | None
    ) -> dict[str, Any] | None:
        """Resolve the per-vacuum map-switching ``select`` for the card's map switcher.

        Returns ``{entity_id, current, options, available, frame_ungrounded,
        frame_ungrounded_reason}`` or ``None`` (control hidden). Wrapped defensively —
        any registry/state hiccup → ``None``, never a broken snapshot.

        TWO RUNGS, and the first one is the fix for issue #61:

        1. the DECLARED ``entities.active_map`` role, when it is a ``select``. Roborock
           and Dreame both declare one (``select.{id}_selected_map`` / ``_active_map``),
           and it has already been resolved — including through the localized-id rescue
           ladder, which is how a Spanish install's ``select.s7_mapa_seleccionado`` binds.
        2. the eufy-clean fork's ``_map_select`` unique_id, as a device-sibling of the
           live-map camera. Eufy's ``active_map`` is a read-only SENSOR, so rung 1 cannot
           answer there and this is the only path — it is not legacy, it is Eufy's.

        ⚠ RUNG 1 DID NOT EXIST UNTIL ISSUE #61, and rung 2 was the whole function. That
        made a FORK NAMING CONVENTION the sole definition of "can this vacuum switch
        maps", so a Roborock user who had configured ``active_map`` correctly — VA read
        it, compared it, and warned him his selection did not match it — was shown no
        control to do anything about it, permanently stuck on his first imported map.
        Core must own the KEY and never a brand's WORD
        [[feedback_eufy_is_not_the_default]]; the question "which entity switches the
        map" already had an answer and this re-derived it with a brand-locked filter
        instead of reading it [[feedback_centralize_question_not_vocabulary]].

        Rung 1 needs no camera — switching the VA view does not depend on a backdrop — so
        the ``live_map_image_entity`` gate now sits on rung 2, which genuinely needs the
        camera's device to sweep siblings from. The change is additive: everything that
        resolved before still resolves the same way.

        ``frame_ungrounded`` tells the card to pause zone drawing + map-tap room select
        after a switch until the robot re-localizes (see _compute_map_frame_gate)."""
        try:
            from homeassistant.helpers import entity_registry as er

            select_entity_id: str | None = None
            # Which rung bound the select — load-bearing for `current_map_id` below,
            # NOT cosmetic. Rung 1's select IS the map identity on its brands; rung 2's
            # is a display control that happens to switch maps.
            from_declared_role = False

            # RUNG 1 — the declared role. `select.` is load-bearing, not a tidy-up: the
            # card fires `select.select_option` on whatever comes back, and Eufy's
            # active_map is a sensor, so binding it here would render a control that
            # throws on every pick.
            _declared_active_map = (
                (_get_adapter_config(vacuum_entity_id) or {}).get("entities", {}) or {}
            ).get("active_map")
            if (
                isinstance(_declared_active_map, str)
                and _declared_active_map.startswith("select.")
                and self.hass.states.get(_declared_active_map) is not None
            ):
                select_entity_id = _declared_active_map
                from_declared_role = True

            # RUNG 2 — the fork's convention, for the brand whose role is a sensor.
            if select_entity_id is None:
                if not live_map_image_entity:
                    return None
                registry = er.async_get(self.hass)
                cam_entry = registry.async_get(live_map_image_entity)
                if cam_entry is None or cam_entry.device_id is None:
                    return None
                for entry in er.async_entries_for_device(registry, cam_entry.device_id):
                    if entry.domain == "select" and str(entry.unique_id or "").endswith("_map_select"):
                        select_entity_id = entry.entity_id
                        break
            if not select_entity_id:
                return None
            state = self.hass.states.get(select_entity_id)
            if state is None:
                return None
            available = state.state not in ("unknown", "unavailable", None, "")
            # Post-switch frame gate — isolated so a gate hiccup never hides the switcher.
            try:
                ungrounded, reason = self._compute_map_frame_gate(
                    vacuum_entity_id=vacuum_entity_id
                )
            except Exception:  # pragma: no cover - defensive
                ungrounded, reason = False, None
            return {
                "entity_id": select_entity_id,
                # RAW, deliberately: the card pairs this with `options` to mark the
                # selected <option>, and those option strings are sent straight back to
                # `select.select_option`, which matches them exactly. Normalising here
                # would stop a whitespace-named map showing as selected and could make
                # the pick fail.
                "current": state.state if available else None,
                # CANONICAL, for anything using this as a MAP IDENTITY rather than as
                # display text. Added in pre-release review: the card's `activeMapId()`
                # had started reading `current` and comparing it with === against stored
                # map keys, which are stripped (`rooms/source_refresh.py`). On the exact
                # install the whitespace fix exists for, that returned an EMPTY room list
                # and refused to start a clean -- one fix undoing the other. Two fields
                # because they answer two questions; one field could only be wrong for
                # one of them.
                # RUNG 2's SELECT IS NOT AN IDENTITY SOURCE. Publishing its state here
                # shipped a DISPLAY LABEL under a field this comment calls canonical, and
                # the card's `activeMapId()` reads exactly this one field. On Eufy the
                # fork's switcher reads "Home (ID: 12)" while the map's id is "12", so
                # every room filtered out (`String(attrs.map_id) !== String(mapId)`) and
                # the Rooms tab rendered its first-run empty state on a configured vacuum.
                # `get_map_segments` then took the same string and minted a durable
                # nine-key bucket for it, so the label became a persisted map key.
                #
                # Rung 1 is UNCHANGED and must stay that way: on Roborock and Dreame the
                # select's state IS the storage key (`vacuum.ivy`'s keys are literally
                # "Main floor" and "Junk map"), and normalize_map_id's whitespace strip is
                # the #62 fix. Only rung 2 was ever wrong — the divergence is deliberate.
                #
                # Rung 2 defers to the canonical resolver instead, which reads the DECLARED
                # role and validates it against the enumerable map ids ([MAP-ANCHOR-1],
                # issue #60). It DECLINES rather than substitutes, so a boot window yields
                # None and the card falls to its own rung 2 — the sensor — which its
                # comment notes has always resolved Eufy correctly.
                "current_map_id": (
                    (
                        normalize_map_id(state.state)
                        if from_declared_role
                        else self.resolve_active_map_id(vacuum_entity_id)
                    )
                    if available
                    else None
                ),
                "options": list(state.attributes.get("options") or []),
                "available": available,
                "frame_ungrounded": ungrounded,
                "frame_ungrounded_reason": reason,
            }
        except Exception:  # never let map-switcher resolution break the snapshot
            return None

    # Raw-position delta (device units) beyond which we treat the robot as having
    # moved -> re-localized onto the new map. The docked pose is ZUPT-clamped (no
    # jitter), so any genuine move clears this comfortably while a docked robot stays
    # gated. Small on purpose.
    _POSE_MOVE_THRESHOLD_RAW = 5.0

    def _raw_robot_position(self, obj: str) -> tuple[float, float] | None:
        """Live robot position from the fork's raw coordinate sensors, or None.

        Mirrors the card's ``rawRobotPosition`` (sensor.<obj>_robot_position_{x,y}_raw)
        so backend + frontend agree on the pose signal.

        ⚠ THIS IS THE THIRD HARDCODED COPY OF THESE IDS AND THE ONLY ONE CORE READS.
        The Eufy adapter declares them as the ``robot_position_x`` /
        ``robot_position_y`` roles; this rebuilds them from the object id instead, so
        it bypasses the declared role, the entity rescue, and any user entity
        override. On an install where the rescue is what made the entity resolve, the
        declared role resolves and this returns None.

        Resolving through the role needs a vacuum entity id, not the bare object id
        this takes — so the fix is a signature change rather than a one-liner, and it
        is deliberately not being made in a prose pass. See
        ``adapters/eufy/entities.py`` for all three copies."""
        xs = self.hass.states.get(f"sensor.{obj}_robot_position_x_raw")
        ys = self.hass.states.get(f"sensor.{obj}_robot_position_y_raw")
        if xs is None or ys is None:
            return None
        try:
            return (float(xs.state), float(ys.state))
        except (TypeError, ValueError):
            return None

    def _compute_map_frame_gate(
        self, *, vacuum_entity_id: str
    ) -> tuple[bool, str | None]:
        """Track whether the coordinate frame is un-grounded after a map switch.

        After a ``map_load`` the raster + room list update immediately, but the robot's
        coordinate frame stays on the OLD map until it MOVES and re-localizes (docked =
        stays stale indefinitely; can't be forced on demand). Any screen→device
        coordinate op — zone drawing, map-tap room select — lands wrong in that window.

        Detection: watch the DECLARED ``entities.active_map`` role for a change = a switch
        happened (from the card, the brand's own entity, OR the vendor app).

        ⚠ THIS READ WAS HARDCODED TO ``sensor.{object_id}_active_map`` UNTIL ISSUE #61,
        which is Eufy's shape and only Eufy's. Roborock and Dreame declare a ``select``,
        so the gate never armed for them — and the same issue gave both of those brands
        the map switcher, which would have handed them the control without the pause that
        makes it safe. Reading the role instead also picks up the localized-id rescue and
        any user entity override, neither of which a derived id can see (the same flaw
        ``_raw_robot_position`` documents one method along). Eufy is unaffected: its
        declared role resolves to exactly the id that was hardcoded here.

        One behavioural difference worth stating: Eufy's token is a numeric map id, so it
        is rename-proof. Roborock and Dreame report a map NAME, so RENAMING the active map
        reads as a switch and arms the gate. That is a false arm, and it errs toward
        pausing zone drawing when nothing moved — the safe direction, and it clears on the
        robot's next move like any other arm.
        Clear once the robot's raw position moves past ``_POSE_MOVE_THRESHOLD_RAW`` OR it
        enters a cleaning/returning state (== it moved == re-localized). The
        ``acknowledge_map_frame`` override force-clears until the NEXT switch. On cold
        start / HA restart there is no prior map to compare, so we assume grounded — a
        rare mid-window restart self-heals on the next move.

        Returns ``(ungrounded, reason)``; ``reason`` is ``"map_switched"`` while gated,
        else ``None``.
        """
        obj = vacuum_entity_id.split(".", 1)[-1]
        gate = self._map_frame_gate.setdefault(vacuum_entity_id, {})

        _active_entity = (
            (_get_adapter_config(vacuum_entity_id) or {}).get("entities", {}) or {}
        ).get("active_map") or f"sensor.{obj}_active_map"
        active_state = self.hass.states.get(_active_entity)
        active_token = active_state.state if active_state is not None else None
        # No usable active-map signal → can't track a switch; treat as grounded.
        # `is_blank_state` rather than a re-listed tuple: it is THE question ("did we get a
        # value?"), and a caller that re-lists the members drifts from it. The tuple here
        # was already one member short of the shared set.
        if is_blank_state(active_token):
            return False, None

        last_token = gate.get("last_active_map")
        if last_token is not None and active_token != last_token:
            # A switch just happened — arm the gate and snapshot the pre-move pose.
            gate["ungrounded"] = True
            gate["user_ack"] = False
            gate["pose_at_switch"] = self._raw_robot_position(obj)
        gate["last_active_map"] = active_token

        if not gate.get("ungrounded"):
            return False, None

        # Power-user override wins until the next switch re-arms the gate.
        if gate.get("user_ack"):
            gate["ungrounded"] = False
            return False, None

        # Clear once the robot has re-localized: actively moving, or its pose has
        # shifted past the threshold since the switch.
        vac_state = self.hass.states.get(vacuum_entity_id)
        if vac_state is not None and vac_state.state in ("cleaning", "returning"):
            gate["ungrounded"] = False
            return False, None
        pose_now = self._raw_robot_position(obj)
        pose0 = gate.get("pose_at_switch")
        if pose_now is not None and pose0 is not None:
            dx = pose_now[0] - pose0[0]
            dy = pose_now[1] - pose0[1]
            if (dx * dx + dy * dy) ** 0.5 > self._POSE_MOVE_THRESHOLD_RAW:
                gate["ungrounded"] = False
                return False, None

        return True, "map_switched"

    def acknowledge_map_frame(self, *, vacuum_entity_id: str) -> dict[str, Any]:
        """Power-user override: force-clear the post-switch frame gate for one vacuum.

        The gate re-arms automatically on the NEXT map switch. Backs the card's "Enable
        drawing anyway" control for when the user knows the robot is grounded (or accepts
        the risk on their own box)."""
        gate = self._map_frame_gate.setdefault(vacuum_entity_id, {})
        gate["user_ack"] = True
        gate["ungrounded"] = False
        return {"acknowledged": True, "vacuum_entity_id": vacuum_entity_id}

    def _resolve_live_map_image_entity(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        adapter_cfg: dict[str, Any] | None = None,
    ) -> str | None:
        """Resolve the live map-image backdrop entity for a vacuum/map, or None.

        Two sources, OVERRIDE-FIRST (see get_dashboard_snapshot for the full why):
          1) the per-VACUUM user override (data["vacuums"][vid]["live_map_image_entity"]),
          2) else the ADAPTER's live_map_image_entity_pattern ({object_id}/{map_slug}).
        Either is existence-checked; absent → None. Shared by the snapshot and the
        map_state_source presence gate so both agree on "is the live map present?".
        """
        adapter_cfg = adapter_cfg if adapter_cfg is not None else (
            _get_adapter_config(vacuum_entity_id) or {}
        )
        mapping_cfg = adapter_cfg.get("mapping", {}) or {}
        vac_record = self.data.get("vacuums", {}).get(vacuum_entity_id, {}) or {}

        # PER-MAP FIRST. This method TAKES a map_id and the override ignored it: a single
        # per-vacuum value was checked first and unconditionally, so one pinned camera
        # served every map. On a multi-map vacuum that is not a preference, it is a
        # wrong backdrop — and the user who found it had been re-pointing this override
        # by hand before each import, which is the bug's shape reflected back at him.
        #
        # ADDITIVE: the per-vacuum value keeps its exact meaning as the fallback for maps
        # with no entry of their own, so no existing install changes and nothing migrates.
        # It is also the honest fallback — it is what the user last chose, and for a
        # single-map vacuum it is still simply right.
        _by_map = vac_record.get("live_map_image_entity_by_map") or {}
        if isinstance(_by_map, dict) and map_id is not None:
            _for_this_map = _by_map.get(normalize_map_id(map_id))
            if _for_this_map and self.hass.states.get(_for_this_map) is not None:
                return _for_this_map

        override = vac_record.get("live_map_image_entity")
        if override and self.hass.states.get(override) is not None:
            return override
        pattern = mapping_cfg.get("live_map_image_entity_pattern")
        if not pattern:
            return None
        from homeassistant.util import slugify as _slugify
        try:
            candidate = str(pattern).format(
                object_id=vacuum_entity_id.split(".", 1)[-1],
                map_slug=_slugify(str(map_id)),
            )
        except (KeyError, IndexError, ValueError):
            return None
        if candidate and self.hass.states.get(candidate) is not None:
            return candidate
        # live:ENT-2 — the derived id does not exist, so try the DEVICE.
        #
        # ENT-1 hardened detect_capabilities' entity_candidates path with exactly this
        # fallback, but the live-map camera does not go through entity_candidates at
        # all: it is resolved from the adapter's live_map_image_entity_pattern, and the
        # pattern path never saw that augmentation. Forgotten-override sibling — one
        # resolution path hardened, the other left as it was, and on the maintainer's
        # install the UNHARDENED one is the only role actually broken
        # (camera.alfred_map does not exist; camera.dining_room_alfred_map does).
        #
        # It went unnoticed because there is a manual escape hatch and he had already
        # used it — the per-vacuum override above is checked FIRST, so the live map
        # works on the install that would otherwise have exposed this. A new user has
        # no such repair.
        #
        # Purely additive and ordered the same way: derivation still wins whenever it
        # resolves, so an install where the pattern already works is untouched.
        if candidate:
            from .capabilities import augment_candidates_from_device

            for sibling in augment_candidates_from_device(
                self.hass, vacuum_entity_id, {"live_map_image": [candidate]}
            ).get("live_map_image", []):
                if sibling != candidate and self.hass.states.get(sibling) is not None:
                    return sibling
        # Last: a brand-declared resolver, for providers whose image entity id does not
        # follow the map's current name (Roborock keeps `image.<vac>_map_<flag>` after a
        # map is named or renamed). Named in the adapter's mapping block, looked up in
        # mapping/live_map_image.py; core never learns the brand.
        resolver_name = mapping_cfg.get("live_map_image_entity_resolver")
        if resolver_name:
            from ..mapping.live_map_image import resolve_declared_live_map_image

            return resolve_declared_live_map_image(
                self.hass, resolver_name, vacuum_entity_id, map_id
            )
        return None

    async def async_refresh_map_state_source(
        self, *, vacuum_entity_id: str, map_id: str
    ) -> dict[str, Any]:
        """Pre-warm the map_state_source cache — delegate to MapSourceCoordinator.
        Called by the dashboard-snapshot service handler before the sync snapshot.
        See mapping/map_source_coordinator.py."""
        return await self.map_source.async_refresh_map_state_source(
            vacuum_entity_id=vacuum_entity_id, map_id=map_id
        )

    async def async_get_map_live_pose(self, *, vacuum_entity_id: str) -> dict[str, Any]:
        """Lightweight live-pose poll — delegate to MapSourceCoordinator."""
        return await self.map_source.async_get_map_live_pose(
            vacuum_entity_id=vacuum_entity_id
        )

    async def async_compare_map_sources(self, *, vacuum_entity_id: str) -> dict[str, Any]:
        """In-memory-vs-storage verify probe — delegate to MapSourceCoordinator."""
        return await self.map_source.async_compare_map_sources(
            vacuum_entity_id=vacuum_entity_id
        )

    async def async_get_map_render_data(self, *, vacuum_entity_id: str) -> dict[str, Any]:
        """Card own-render raster fetch — delegate to MapSourceCoordinator."""
        return await self.map_source.async_get_map_render_data(
            vacuum_entity_id=vacuum_entity_id
        )

    async def async_get_map_data_dict(
        self, *, vacuum_entity_id: str
    ) -> dict[str, Any] | None:
        """Raw Eufy map_data dict (room_pixels + geometry) — delegate to MapSourceCoordinator."""
        return await self.map_source.async_get_map_data_dict(
            vacuum_entity_id=vacuum_entity_id
        )


    # Job finalization — delegates to ActiveJobTracker

    def mark_active_job_finalized(self, **kwargs) -> dict:
        """Mark job finalized — delegates to ActiveJobTracker."""
        return self.active_job.mark_active_job_finalized(**kwargs)

    async def async_pause_active_job(self, **kwargs) -> dict:
        """Pause vacuum + job — delegates to ActiveJobTracker."""
        return await self.active_job.async_pause_active_job(**kwargs)

    async def async_resume_active_job(self, **kwargs) -> dict:
        """Resume vacuum + job — delegates to ActiveJobTracker."""
        return await self.active_job.async_resume_active_job(**kwargs)

    async def async_cancel_active_job(self, **kwargs) -> dict:
        """Cancel job — delegates to ActiveJobTracker."""
        return await self.active_job.async_cancel_active_job(**kwargs)

    def get_paused_job_timeout_report(self, **kwargs):
        """Return paused-job timeout report — delegates to ActiveJobTracker."""
        return self.active_job.get_paused_job_timeout_report(**kwargs)

    def poll_stranded_started_job(self, **kwargs):
        """Track/report a stranded started run — delegates to ActiveJobTracker."""
        return self.active_job.poll_stranded_started_job(**kwargs)

    async def async_finalize_stranded_job(self, **kwargs) -> dict:
        """Finalize a stranded started run as interrupted — delegates to ActiveJobTracker."""
        return await self.active_job.async_finalize_stranded_job(**kwargs)


    def save_learning_snapshot_for_active_job(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        started_at: str,
        battery_start: int,
        job_id: str,
    ) -> dict[str, Any] | None:
        """Save learning snapshot for a newly started active job."""
        learning = self._get_learning_manager()
        if learning is None:
            return None

        return learning.save_live_snapshot_from_manager(
            manager=self,
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
            started_at=started_at,
            battery_start=battery_start,
            job_id=job_id,
        )

    @property
    def learning_processing_enabled(self) -> bool:
        """Box-level toggle. When False, completed runs are still COLLECTED (saved to
        history) but the heavy stats REBUILD is skipped and the run is counted pending;
        a catch-up (rebuild_all) reprocesses the whole backlog when re-enabled or via the
        'process pending runs' service. Default True (rebuild on every completed run)."""
        return bool(self.data.get("learning_processing_enabled", True))

    def _bump_learning_pending(self, vacuum_entity_id: str) -> None:
        pending = self.data.setdefault("learning_pending_runs", {})
        pending[vacuum_entity_id] = int(pending.get(vacuum_entity_id, 0) or 0) + 1

    def _reset_learning_pending(self, vacuum_entity_id: str) -> None:
        self.data.setdefault("learning_pending_runs", {})[vacuum_entity_id] = 0

    def get_learning_pending_runs(self, vacuum_entity_id: str) -> int:
        """Runs collected-but-not-yet-processed for a vacuum (0 when caught up)."""
        return int(self.data.get("learning_pending_runs", {}).get(vacuum_entity_id, 0) or 0)

    def _learning_has_last_estimate(self, vacuum_entity_id: str) -> bool:
        """True if the vacuum has computed learning stats — a last estimate to show even
        while processing is off (persisted stats survive; only the cache is invalidated).
        False when nothing's been processed yet -> the card shows 'not computed yet'."""
        learning = self._get_learning_manager()
        if learning is None:
            return False
        try:
            return bool(learning.store.load_job_stats(vacuum_entity_id=vacuum_entity_id))
        except Exception:  # pragma: no cover - defensive
            return False

    async def async_rebuild_learning_accumulators(
        self,
        *,
        vacuum_entity_id: str,
    ) -> dict[str, Any]:
        """Recompute the incremental accumulators that ``rebuild_all`` does not write.

        ``rebuild_all`` rebuilds room_stats / job_stats / jobs_index from ``jobs/`` and is
        genuinely idempotent. Several sinks were added later OUTSIDE that model as
        incremental read-modify-write stores, so a bad sample used to be permanent — not
        repairable by a rebuild and not undone by ``exclude_learning_job``.

        This is the seam that makes "run a rebuild" actually clean them. It lives on the
        core manager because it is the only place that can reach BOTH the learning archive
        and the battery subsystem; neither reaches into the other.

        Best-effort per accumulator: one failing must not abort the rest, and none of this
        may break the stats rebuild it follows.

        NOT included: ``trouble_rooms``. It is a RATE over an always-incrementing
        denominator (``is_trouble`` is recomputed on every finalize from
        ``miss_count / run_count``), so a bad sample decays on its own within a few runs. A
        rebuilder for it would be dead weight. Only AVERAGES feeding predictions need repair.
        """
        out: dict[str, Any] = {"vacuum_entity_id": vacuum_entity_id}
        learning = self._get_learning_manager()
        if learning is None:
            out["reason"] = "learning_unavailable"
            return out

        try:
            out["learned_zones"] = await self.hass.async_add_executor_job(
                lambda: learning.rebuild_learned_zones(self, vacuum_entity_id=vacuum_entity_id)
            )
        except Exception:  # pragma: no cover - one accumulator must not block the rest
            _LOGGER.exception(
                "rebuild_accumulators: learned_zones failed for %s", vacuum_entity_id
            )

        try:
            out["accuracy_stats"] = await self.hass.async_add_executor_job(
                lambda: learning.rebuild_accuracy_stats(vacuum_entity_id=vacuum_entity_id)
            )
        except Exception:  # pragma: no cover - one accumulator must not block the rest
            _LOGGER.exception(
                "rebuild_accumulators: accuracy_stats failed for %s", vacuum_entity_id
            )

        try:
            from ..const import DATA_BATTERY

            battery = (self.hass.data.get(DOMAIN, {}) or {}).get(DATA_BATTERY)
            if battery is not None:
                metrics = await self.hass.async_add_executor_job(
                    lambda: learning.collect_archived_battery_metrics(
                        vacuum_entity_id=vacuum_entity_id
                    )
                )
                out["battery_aggregates"] = battery.rebuild_job_aggregates(
                    vacuum_entity_id=vacuum_entity_id, metrics_list=metrics
                )
        except Exception:  # pragma: no cover - one accumulator must not block the rest
            _LOGGER.exception(
                "rebuild_accumulators: battery aggregates failed for %s", vacuum_entity_id
            )

        return out

    async def async_process_pending_learning(self) -> dict[str, Any]:
        """Catch-up: rebuild learned stats for every managed vacuum from FULL history
        (so everything collected while processing was off is reprocessed) and clear the
        pending counters. Heavy — the rebuild runs on the executor. Shared by the
        'process pending runs' service and by turning processing back on."""
        learning = self._get_learning_manager()
        if learning is None:
            return {"processed": [], "count": 0, "reason": "learning_unavailable"}
        processed: list[str] = []
        for vacuum_entity_id in sorted(self.data.get("vacuums", {})):
            try:
                await self.hass.async_add_executor_job(
                    learning.rebuild_learning, vacuum_entity_id, False
                )
                # The incremental accumulators rebuild_all does not write — otherwise a
                # catch-up would leave exactly the stores this campaign found unrepairable.
                await self.async_rebuild_learning_accumulators(
                    vacuum_entity_id=vacuum_entity_id
                )
                learning._invalidate_learning_stats_cache(vacuum_entity_id=vacuum_entity_id)
                learning.async_preload_learning_stats(vacuum_entity_id=vacuum_entity_id)
                self._reset_learning_pending(vacuum_entity_id)
                processed.append(vacuum_entity_id)
            except Exception:  # pragma: no cover - one vacuum must not block the rest
                _LOGGER.exception(
                    "process_pending_learning: rebuild failed for %s", vacuum_entity_id
                )
        await self.async_save()
        return {"processed": processed, "count": len(processed)}

    async def async_set_learning_processing(self, *, enabled: bool) -> dict[str, Any]:
        """Set the box-level learning-processing toggle (flips all vacuums). Turning it
        ON from OFF runs the catch-up so the backlog processes and the estimator lights up
        immediately; turning OFF just stops per-run rebuilds (collection continues)."""
        was = self.learning_processing_enabled
        self.data["learning_processing_enabled"] = bool(enabled)
        await self.async_save()
        caught_up: dict[str, Any] | None = None
        if enabled and not was:
            caught_up = await self.async_process_pending_learning()
        return {"enabled": bool(enabled), "was": was, "caught_up": caught_up}

    async def finalize_learning_for_active_job(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        battery_end: int | None = None,
        ended_at: str | None = None,
        rebuild_stats: bool = True,
        rebuild_csv: bool = False,
        forced_outcome_status: str | None = None,
        forced_lifecycle_state: str | None = None,
        forced_lifecycle_message: str | None = None,
    ) -> dict[str, Any] | None:
        """Finalize learning for the current active job on a map."""
        learning = self._get_learning_manager()
        if learning is None:
            return None

        active_job = self.get_active_job(
            vacuum_entity_id=vacuum_entity_id,
            map_id=map_id,
        )

        started_at = str(active_job.get("started_at", "")).strip()
        battery_start = _safe_int(active_job.get("battery_start"), 0)

        if not started_at:
            return {
                "vacuum_entity_id": vacuum_entity_id,
                "map_id": str(map_id),
                "finalized": False,
                "reason": "missing_started_at",
            }

        # NOTE: the EXACTLY-ONCE CLAIM used to live here. It was MOVED DOWN to
        # LearningManager.async_finalize_completed_job — the chokepoint — because this
        # wrapper is only one of two entry points: the `finalize_learning_job` service
        # calls that method directly and walked straight past a guard placed here, then
        # harvested an already-nulled error latch and overwrote the record with
        # had_errors=False. Guarding the chokepoint makes both paths safe, and any future
        # entry point safe by construction. Do not re-add a claim here — it would
        # double-claim and the inner gate would refuse the outer call.
        if battery_end is None:
            battery_end = self._get_battery_level(vacuum_entity_id)

        # Box-level toggle gates the stats REBUILD; collection (the save) always happens.
        effective_rebuild = rebuild_stats and self.learning_processing_enabled
        result = await learning.async_finalize_completed_job(
            manager=self,
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
            battery_start=battery_start,
            battery_end=_safe_int(battery_end, 0),
            started_at=started_at,
            ended_at=ended_at or _iso_now(),
            used_for_learning=True,
            rebuild_stats=effective_rebuild,
            rebuild_csv=rebuild_csv,
            forced_outcome_status=forced_outcome_status,
            forced_lifecycle_state=forced_lifecycle_state,
            forced_lifecycle_message=forced_lifecycle_message,
        )
        completed_job = result.get("completed_job", {}) if isinstance(result, dict) else {}
        if rebuild_stats and not effective_rebuild:
            # Collected but not processed (toggle off) — mark it pending for the card.
            self._bump_learning_pending(vacuum_entity_id)

        if self._ingest_completed_job_into_room_history(
            vacuum_entity_id=vacuum_entity_id,
            completed_job=completed_job,
        ):
            self._notify_room_history_updated(
                vacuum_entity_id=vacuum_entity_id,
                map_id=str(map_id),
            )
        return result

    def get_maintenance_state(self, **kwargs):
        """Return maintenance reset snapshots -- delegates to MaintenanceManager."""
        return self.maintenance.get_maintenance_state(**kwargs)  # pragma: no cover - uncalled delegator, anchor CNCCC0CJ

    def reset_maintenance(self, **kwargs):
        """Reset maintenance counter -- delegates to MaintenanceManager."""
        return self.maintenance.reset_maintenance(**kwargs)

    # ------------------------------------------------------------------
    # anchor: BNCRE9Z8
    # Onboarding — delegates to OnboardingManager
    # ------------------------------------------------------------------

    def get_onboarding_state(self, **kwargs) -> dict[str, Any]:
        """Return full onboarding status — delegates to OnboardingManager."""
        return self.onboarding.get_onboarding_state(**kwargs)

    def mark_rooms_discovered(self, **kwargs) -> None:
        """Mark rooms as discovered — delegates to OnboardingManager."""
        return self.onboarding.mark_rooms_discovered(**kwargs)

    def confirm_floor_type(self, **kwargs) -> None:
        """Mark a room's floor type as confirmed — delegates to OnboardingManager."""
        return self.onboarding.confirm_floor_type(**kwargs)

    def check_for_new_rooms(self, **kwargs) -> bool:
        """Return True if room count has grown — delegates to OnboardingManager."""
        return self.onboarding.check_for_new_rooms(**kwargs)  # pragma: no cover - uncalled delegator, anchor CNCCC0CJ

    def get_rooms_onboarding_summary(self, **kwargs) -> dict[str, Any]:
        """Return onboarding status across all maps — delegates to OnboardingManager."""
        return self.onboarding.get_rooms_onboarding_summary(**kwargs)

    def reset_onboarding(self, **kwargs) -> dict[str, Any]:
        """Clear onboarding state for one map — delegates to OnboardingManager."""
        return self.onboarding.reset_onboarding(**kwargs)  # pragma: no cover - uncalled delegator, anchor CNCCC0CJ

    # ------------------------------------------------------------------
    # anchor: BN9KGAAA
    # Theme management - delegated to self.themes (ThemeManager)
    # ------------------------------------------------------------------

    def get_theme_library(self) -> dict:
        """Return the full theme library - delegates to ThemeManager."""
        return self.themes.get_theme_library()

    def save_theme_as_new(self, **kwargs):
        """Save vacuum's working draft as new theme - delegates to ThemeManager."""
        return self.themes.save_theme_as_new(**kwargs)

    def overwrite_theme(self, **kwargs):
        """Overwrite theme with working draft - delegates to ThemeManager."""
        return self.themes.overwrite_theme(**kwargs)

    def rename_theme(self, **kwargs):
        """Rename a theme - delegates to ThemeManager."""
        return self.themes.rename_theme(**kwargs)

    def set_theme_tags(self, **kwargs):
        """Set a theme's free-text tags - delegates to ThemeManager."""
        return self.themes.set_theme_tags(**kwargs)

    def delete_theme(self, **kwargs):
        """Delete a theme - delegates to ThemeManager."""
        return self.themes.delete_theme(**kwargs)

    def set_active_theme(self, **kwargs):
        """Set active theme - delegates to ThemeManager."""
        return self.themes.set_active_theme(**kwargs)

    def update_working_draft(self, **kwargs):
        """Update working draft - delegates to ThemeManager."""
        return self.themes.update_working_draft(**kwargs)

    def revert_draft(self, **kwargs):
        """Revert draft - delegates to ThemeManager."""
        return self.themes.revert_draft(**kwargs)

    def export_theme(self, **kwargs):
        """Export theme - delegates to ThemeManager."""
        return self.themes.export_theme(**kwargs)

    def import_theme(self, **kwargs):
        """Import theme - delegates to ThemeManager."""
        return self.themes.import_theme(**kwargs)

    # ------------------------------------------------------------------
    # anchor: BN40D32F
    # Dock events — delegates to DockManager
    # ------------------------------------------------------------------

    def record_dock_event(self, **kwargs) -> None:
        """Record a dock event timestamp — delegates to DockManager."""
        return self.dock.record_dock_event(**kwargs)

    def set_dock_event_count(self, **kwargs) -> dict[str, Any]:
        """Overwrite a dock event counter — delegates to DockManager."""
        return self.dock.set_dock_event_count(**kwargs)

    def get_dock_events(self, **kwargs) -> dict[str, Any]:
        """Return stored dock event timestamps — delegates to DockManager."""
        return self.dock.get_dock_events(**kwargs)

    def get_maintenance_remaining(self, **kwargs):
        """Return remaining maintenance hours -- delegates to MaintenanceManager."""
        return self.maintenance.get_maintenance_remaining(**kwargs)

    # ------------------------------------------------------------------
    # anchor: BN8XKZWY
    # Job start / run-profile start
    # ------------------------------------------------------------------

    async def _dispatch_clean_payload(
        self,
        *,
        vacuum_entity_id: str,
        payload: dict[str, Any] | list[Any],
        command_override: str | None = None,
        params_as_list_override: bool | None = None,
    ) -> None:
        """Send one clean payload to the vacuum service — delegates to DispatchManager.
        Kept on the manager because start_selected_rooms, jobs/phase_runner.py, and the
        dispatch tests reference manager._dispatch_clean_payload. See dispatch/manager.py."""
        return await self.dispatch._dispatch_clean_payload(
            vacuum_entity_id=vacuum_entity_id,
            payload=payload,
            command_override=command_override,
            params_as_list_override=params_as_list_override,
        )

    async def dispatch_zone_clean(
        self,
        *,
        vacuum_entity_id: str,
        zones: list[list[float]],
        clean_times: int = 1,
        map_id: str | None = None,
        settings: dict[str, str] | None = None,
    ) -> dict[str, Any]:
        """Dispatch an ad-hoc free-form zone clean — delegates to DispatchManager.
        Kept on the manager because mapping/mapping_services.py, services/job_control.py,
        and the zone-clean tests reference manager.dispatch_zone_clean. See
        dispatch/manager.py."""
        return await self.dispatch.dispatch_zone_clean(
            vacuum_entity_id=vacuum_entity_id,
            zones=zones,
            clean_times=clean_times,
            map_id=map_id,
            settings=settings,
        )

    async def dispatch_goto(
        self,
        *,
        vacuum_entity_id: str,
        point: list[float],
        map_id: str | None = None,
    ) -> dict[str, Any]:
        """Send the robot to a single tapped point (normalized [nx, ny]) — delegates to
        DispatchManager. Kept on the manager because the goto service handler references
        manager.dispatch_goto. See dispatch/manager.py::dispatch_goto."""
        return await self.dispatch.dispatch_goto(
            vacuum_entity_id=vacuum_entity_id,
            point=point,
            map_id=map_id,
        )

    async def _resolve_live_dispatch_payload(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        payload: dict[str, Any],
        resolved_rooms: list[dict[str, Any]],
    ) -> dict[str, Any]:
        """Re-resolve segment ids to LIVE ids by slug — delegates to DispatchManager.
        Kept on the manager because start_selected_rooms, jobs/phase_runner.py, and the
        dispatch tests reference manager._resolve_live_dispatch_payload. See
        dispatch/manager.py."""
        return await self.dispatch._resolve_live_dispatch_payload(
            vacuum_entity_id=vacuum_entity_id,
            map_id=map_id,
            payload=payload,
            resolved_rooms=resolved_rooms,
        )

    async def _run_global_pre_calls(
        self,
        *,
        vacuum_entity_id: str,
        resolved_rooms: list[dict[str, Any]],
        reuse_pushed_values: bool = False,
    ) -> None:
        """Push global device settings (fan/mop) before dispatch — delegates to
        DispatchManager. Kept on the manager because start_selected_rooms,
        jobs/phase_runner.py, and the dispatch tests reference
        manager._run_global_pre_calls. See dispatch/manager.py.

        ``reuse_pushed_values`` is forwarded unchanged: False (the default) forgets
        what this vacuum pushed before, so the first push of a job is unconditional;
        the phase runner passes True to suppress ITS OWN identical re-sends mid-job."""
        return await self.dispatch._run_global_pre_calls(
            vacuum_entity_id=vacuum_entity_id,
            resolved_rooms=resolved_rooms,
            reuse_pushed_values=reuse_pushed_values,
        )

    async def _run_settings_write(
        self,
        *,
        vacuum_entity_id: str,
        resolved_rooms: list[dict[str, Any]],
    ) -> None:
        """Bulk-write the device's saved per-room store before dispatch (Dreame's
        vacuum_set_custom_cleaning) — delegates to DispatchManager. Kept on the manager
        for the same reason as _run_global_pre_calls: the start path and the dispatch
        tests reference it. No-op for brands without dispatch.settings_write. See
        dispatch/manager.py::_run_settings_write."""
        return await self.dispatch._run_settings_write(
            vacuum_entity_id=vacuum_entity_id,
            resolved_rooms=resolved_rooms,
        )

    async def _apply_run_global_settings(
        self,
        *,
        vacuum_entity_id: str,
        settings: dict[str, Any] | None,
        label: str = "run",
    ) -> bool:
        """Apply a run's chosen GLOBAL settings when the device is in global mode —
        delegates to DispatchManager. Kept on the manager for the same reason as
        _run_settings_write: the start path, jobs/phase_runner.py and the dispatch tests
        reference it. FOLLOWS the customized-cleaning gate rather than flipping it, so it
        is a no-op (False) while the gate is ON — there the per-room store owns the run.
        See dispatch/manager.py::_apply_run_global_settings."""
        return await self.dispatch._apply_run_global_settings(
            vacuum_entity_id=vacuum_entity_id,
            settings=settings,
            label=label,
        )

    async def _restore_run_global_settings(
        self,
        *,
        vacuum_entity_id: str,
        label: str = "run",
    ) -> None:
        """Put the owner's globals back at JOB end — delegates to DispatchManager. No-op
        when nothing was applied. JOB-scoped, never per phase: the robot docks between
        phases, so a per-phase restore would thrash. See
        dispatch/manager.py::_restore_run_global_settings."""
        return await self.dispatch._restore_run_global_settings(
            vacuum_entity_id=vacuum_entity_id,
            label=label,
        )

    async def maybe_advance_phase(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
    ) -> bool:
        """Strict-order phase advance (the completion hook's entry point) — delegate to
        the PhaseRunner subsystem. Kept on the manager because production
        (listeners/lifecycle) and the listener tests reference manager.maybe_advance_phase.
        See jobs/phase_runner.py."""
        return await self.phase_runner.maybe_advance_phase(
            vacuum_entity_id=vacuum_entity_id, map_id=map_id
        )

    def _phase_timing(self, vacuum_entity_id: str) -> dict[str, int]:
        """Resolve the strict-order phase watchdog timing for this vacuum: the
        adapter's ``dispatch.phase_timing`` overrides merged over the in-core
        defaults (the _PHASE_* module constants). Keeps brand-tuned timing in the
        adapter — a brand whose post-dock transient differs declares its own,
        anything it omits falls back to the defaults (byte-identical). Defaults are
        read live so the tests' module-constant monkeypatching still applies."""
        pt = {
            "settle_seconds": _PHASE_SETTLE_SECONDS,
            "dock_settle_seconds": _PHASE_DOCK_SETTLE_SECONDS,
            "verify_seconds": _PHASE_VERIFY_SECONDS,
            "confirm_seconds": _PHASE_CONFIRM_SECONDS,
            "poll_seconds": _PHASE_POLL_SECONDS,
            "max_attempts": _PHASE_MAX_ATTEMPTS,
        }
        declared = (
            (_get_adapter_config(vacuum_entity_id) or {}).get("dispatch", {}) or {}
        ).get("phase_timing", {}) or {}
        for key in pt:
            if key in declared:
                try:
                    pt[key] = type(pt[key])(declared[key])
                except (TypeError, ValueError):
                    pass

        # RP-011/RF-07 (WD-5): an adapter-declared override that resolves to a
        # nonsensical value (a 0 poll interval busy-loops; 0 max_attempts means
        # the watchdog never even tries) must not silently wedge every dispatch
        # on that brand. Clamp with a WARNING naming the offending key so a bad
        # adapter config is diagnosable, not just silently different.
        _minimums = {
            "settle_seconds": 0,
            "dock_settle_seconds": 0,
            "verify_seconds": 0,
            "confirm_seconds": 0,
            "poll_seconds": 1,
            "max_attempts": 1,
        }
        for key, minimum in _minimums.items():
            if pt[key] < minimum:
                _LOGGER.warning(
                    "_phase_timing: %s declared %s=%s (below the minimum %s) — clamped",
                    vacuum_entity_id, key, pt[key], minimum,
                )
                pt[key] = minimum
        return pt

    def maybe_pulse_live_room_refresh(self, vacuum_entity_id: str) -> None:
        """Lever B trigger — delegate to the live_refresh subsystem. Called from the
        job-progress ticker for CONTIGUOUS runs (the caller excludes strict-order phased
        runs). See live_refresh/manager.py for the full contract."""
        self.live_room_refresh.maybe_pulse(vacuum_entity_id)

    async def start_selected_rooms(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        confirm_reduced_run: bool = False,
        confirm_token: str | None = None,
        path_block_action: str | None = None,
        pause_timeout_minutes_override: int | None = None,
        strict_order: bool = False,
        global_settings: dict[str, Any] | None = None,
        global_settings_by_phase: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """Start selected rooms using the current queue/payload for one map.

        ``strict_order`` (opt-in) makes a path-optimizing brand clean rooms in the
        queue order by dispatching one room per phase (sequenced job model) instead
        of one batch the device re-routes. No-op for order-honoring brands.
        """
        start_status = self.get_start_status(
            vacuum_entity_id=vacuum_entity_id,
            map_id=map_id,
        )

        if start_status["blocked"]:
            return {
                "vacuum_entity_id": vacuum_entity_id,
                "map_id": str(map_id),
                "started": False,
                "reason": start_status["reason"],
                "message": start_status["message"],
                "warning": start_status.get("warning", False),
            }

        if start_status.get("requires_confirmation") and not (
            bool(confirm_reduced_run)
            or (
                str(confirm_token or "").strip()
                and str(confirm_token).strip() == str(start_status.get("confirm_token") or "").strip()
            )
        ):
            return {
                "vacuum_entity_id": vacuum_entity_id,
                "map_id": str(map_id),
                "started": False,
                "reason": "confirmation_required",
                "message": str(start_status.get("message", "Confirmation required before starting this reduced run.")),
                "warning": True,
                "preflight": start_status.get("preflight"),
                "confirm_token": start_status.get("confirm_token"),
            }

        # The start is going ahead, so the active-job slot is about to be rewritten.
        # If an app-started capture is sitting in it inside its grace window — docked,
        # timer pending, which is exactly the state the gate above admits — finalize it
        # first. Placed AFTER the refusals so a blocked start never destroys a capture,
        # and BEFORE the slot is built so there is still something to finalize.
        _flushed_external_map = await self.flush_pending_external_capture(
            vacuum_entity_id=vacuum_entity_id
        )

        start_plan = self._build_effective_start_plan(
            vacuum_entity_id=vacuum_entity_id,
            map_id=map_id,
            strict_order=strict_order,
            consume_pending_steps=True,   # only the REAL dispatch pops the stashed steps
            # The chosen globals decide whether carpet rooms need their own vacuum leg,
            # so the plan cannot be built without them. The PROJECTION path passes none.
            global_settings=global_settings,
        )
        queue_state = start_plan.get("queue_state", {})
        payload_state = start_plan.get("payload_state", {})
        self.data.setdefault("queue", {})
        self.data["queue"].setdefault(vacuum_entity_id, {})
        self.data["queue"][vacuum_entity_id][str(map_id)] = queue_state
        self.data.setdefault("payloads", {})
        self.data["payloads"].setdefault(vacuum_entity_id, {})
        self.data["payloads"][vacuum_entity_id][str(map_id)] = payload_state

        payload = payload_state.get("payload", {})
        vacuum_entity = self.hass.states.get(vacuum_entity_id)
        if vacuum_entity is None:
            return {
                "vacuum_entity_id": vacuum_entity_id,
                "map_id": str(map_id),
                "started": False,
                "reason": "vacuum_missing",
                "message": "Vacuum entity is unavailable.",
            }

        started_at = _iso_now()
        battery_start = self._get_battery_level(vacuum_entity_id)
        job_id = self._generate_job_id()

        # Resolve slug -> LIVE segment id for brands whose ids renumber on
        # re-segment (Roborock), so the right room is cleaned regardless of any
        # un-confirmed identity review. Wire-only: the active_job below keeps the
        # stored (slug-tagged) ids — rollover matches by name, completion by the
        # job-active binary, neither needs the live id.
        wire_payload = await self._resolve_live_dispatch_payload(
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
            payload=payload,
            resolved_rooms=list(payload_state.get("resolved_rooms", [])),
        )

        # DQ-ACT-6: pre-calls run AFTER resolution, immediately before dispatch.
        #
        # They push global device settings (fan/mop) for brands that expose them
        # only globally (Roborock: per-room fan/water cannot ride
        # app_segment_clean), derived max-wins from the selected rooms. No-op when
        # no adapter declares dispatch.global_pre_calls — Eufy carries fan/water
        # per room, so this whole block is dead for it.
        #
        # They used to run BEFORE _resolve_live_dispatch_payload, which is a real
        # failure path, not a theoretical one: it raises when the map has been
        # re-segmented and the stored slugs no longer resolve
        # (dispatch/manager.py, "been re-segmented; re-import rooms"). The start
        # then aborted with the robot's GLOBAL mop intensity already rewritten and
        # nothing to put it back — so a failed start silently reconfigured the
        # device, and the next clean the user ran from the vendor app inherited
        # it. A settings change that outlives the job it was made for.
        #
        # Reordering closes the window that had a known trigger. It does NOT make
        # this transactional: a failure inside _dispatch_clean_payload itself
        # still leaves the pre-call applied. Restoring the previous value would
        # need a read-back per pre-call and a policy for the user changing it
        # concurrently — a bigger design, and worth doing only with an S6 to
        # verify against, since every pre-call here is Roborock-only and marked
        # UNVERIFIED on-device in adapters/roborock/adapter.py.
        # Bulk-write the saved per-room store FIRST, while the robot is still parked —
        # this is the real per-room control surface for brands whose settings are
        # persistent device state (Dreame: vacuum_set_custom_cleaning; the segment
        # payload's own params are decorative). No-op for every other brand. Ordered
        # before the global pre-calls and the dispatch so the settings land before the
        # run starts; the device refuses store edits once `started`.
        await self._run_settings_write(
            vacuum_entity_id=vacuum_entity_id,
            resolved_rooms=list(payload_state.get("resolved_rooms", [])),
        )

        await self._run_global_pre_calls(
            vacuum_entity_id=vacuum_entity_id,
            resolved_rooms=list(payload_state.get("resolved_rooms", [])),
            # EXPLICIT, not defaulted: this is a NEW job, so whatever a previous job
            # pushed is no evidence about what the device holds now — the vendor app
            # may have moved it in between. The first push of every job goes out
            # unconditionally (#78/#79).
            reuse_pushed_values=False,
        )

        # GLOBAL-MODE SETTINGS. FOLLOWS the customized-cleaning gate rather than flipping
        # it: a no-op while the gate is ON (the per-room store written just above owns the
        # run), and the caller's chosen globals while it is OFF — which is the mode where
        # that store is silently inert, because the device never reads it.
        #
        # ATOMIC RUNS ONLY, deliberately, until the phase runner carries this. A sequenced
        # run DOCKS between phases, so "back at the dock" is not "job over" and the restore
        # cannot be armed on it; applying without a sound restore would leave the job's
        # settings on the device for the next clean the owner starts from the vendor app —
        # exactly the failure recorded above. A phased caller is told, not silently served.
        # GLOBAL-MODE SETTINGS, phase 0. The request is REMEMBERED for the whole job
        # because a sequenced run dispatches its later phases from jobs/phase_runner.py,
        # long after this call has returned.
        #
        # No longer atomic-only: the restore is armed on EVENT_JOB_FINISHED, which every
        # exit fires, so a phased run can apply per phase and still be put back exactly
        # once at the end. The dock-based arming this used to do could not tell a
        # between-phase dock from the end of the job.
        self.dispatch.remember_run_global_request(
            vacuum_entity_id=vacuum_entity_id,
            base=global_settings,
            by_phase=global_settings_by_phase,
        )
        _applied_globals = await self._apply_run_global_settings(
            vacuum_entity_id=vacuum_entity_id,
            settings=self.dispatch.resolve_run_global_settings(
                vacuum_entity_id=vacuum_entity_id,
                phase_index=0,
                resolved_rooms=list(payload_state.get("resolved_rooms", [])),
            ),
        )

        try:
            await self._dispatch_clean_payload(
                vacuum_entity_id=vacuum_entity_id, payload=wire_payload
            )
        except Exception:
            # The dispatch is the abort-prone step, and a half-started job must not keep
            # the owner's device on this run's settings.
            if _applied_globals:
                await self._restore_run_global_settings(vacuum_entity_id=vacuum_entity_id)
            raise

        if _applied_globals:
            self.dispatch._arm_job_finished_restore(vacuum_entity_id=vacuum_entity_id)

        # Attach the phase sequence only for a genuine sequenced job (>1 phase).
        # An ATOMIC job leaves the phase keys absent, keeping the active-job snapshot
        # byte-identical to pre-sequencing.
        #
        # "every adapter today" until 2026-08-23 — and that has not been true since
        # strict order shipped. Roborock declares `roborock_segment_clean` ->
        # GenericRoomIdsEngine, whose build_phases emits one phase PER ROOM under
        # `strict_order`, a user-facing option present in all locale packs and worded
        # "rooms will be cleaned one at a time". Atomic is the EUFY shape, not the
        # universal one, and read as written this made phase_runner.py and the
        # `_phase_dispatch_pending` guard look like unreachable scaffolding.
        _phases = start_plan.get("phases") or []
        active_job = build_active_job_state(
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
            queue_state=queue_state,
            payload_state=payload_state,
            phases=_phases if len(_phases) > 1 else None,
        )
        active_job["job_metadata"] = build_job_metadata_from_payload(payload_state)
        active_job["job_id"] = job_id
        # Phased Jobs wave 0: the DTG anchor, stamped ONLY on a phased run.
        # See synthesis/DESIGN-phased-jobs.md. R2-STALE-2: this used to add that the
        # finalized child "does NOT carry a phase key yet — a phased run still produces
        # ONE merged record". Wave 1 landed; phase_runner._finalize_phase_as_child mints
        # per-phase children keyed f"{phased_job_id}.phase{idx}". The reasoning it was
        # defending still holds and is why the key is minted per phase rather than
        # stamped on a merged record: a field that claims to be phase N when it is all
        # of them is the defect class this design repairs.
        if active_job.get("phases"):
            active_job["phased_job_id"] = phased_job_id_for(job_id)
            self._open_phased_job_parent(
                vacuum_entity_id=vacuum_entity_id,
                map_id=str(map_id),
                phased_job_id=active_job["phased_job_id"],
                started_at=started_at,
                battery_start=battery_start,
                phases=_phases,
                resolved_rooms=list(payload_state.get("resolved_rooms", [])),
            )
        active_job["started_at"] = started_at
        active_job["battery_start"] = battery_start
        active_job["current_room_started_at"] = started_at
        # The robot is on the dock right now: open room one's non-cleaning
        # interval here so undock + transit is subtracted rather than charged to
        # it. Closes on the first cleaning transition.
        self.active_job.reopen_current_room_noncleaning(
            vacuum_entity_id=vacuum_entity_id,
            active_job=active_job,
            started_at=started_at,
        )
        # live:PHASE-ATTR-1 (first-phase half). Counter samples only land when a
        # counter CHANGES, so without this the opening phase has no floor and its
        # first increment is credited to nothing — a measured 90 s / 1 m² against a
        # true 120 s / 2 m², every run. Same site and same reason as the call above:
        # this is where the live sensors are readable.
        self.active_job.seed_counter_baseline(
            vacuum_entity_id=vacuum_entity_id,
            active_job=active_job,
            observed_at=started_at,
        )
        active_job["path_block_action"] = _normalize_path_block_action(
            path_block_action
        )
        pause_timeout_minutes_default = _normalize_pause_timeout_minutes(
            self.get_pause_timeout_settings(
                vacuum_entity_id=vacuum_entity_id
            ).get("pause_timeout_minutes_default")
        )
        active_job["pause_timeout_minutes"] = _normalize_pause_timeout_minutes(
            pause_timeout_minutes_default
            if pause_timeout_minutes_override is None
            else pause_timeout_minutes_override
        )
        active_job["water_estimate"] = self.get_planned_job_estimate(
            vacuum_entity_id=vacuum_entity_id,
            map_id=map_id,
            resolved_rooms=list(active_job.get("resolved_rooms", [])) or None,
        ).get("water_estimate")

        self.data.setdefault("active_jobs", {})
        self.data["active_jobs"].setdefault(vacuum_entity_id, {})
        self.data["active_jobs"][vacuum_entity_id][str(map_id)] = active_job
        # Sequenced (strict-order) job: guard + confirm the FIRST phase exactly like
        # an advanced one. Until the watchdog confirms the device is ACTUALLY
        # cleaning room 0, the completion gate must not finalize on the device's
        # parked/charging state at start (it sits on the dock, whose room can itself
        # be a target). initial=True -> verify-only (phase 0 was just dispatched
        # above), no settle, re-dispatch only if the device ignored it. Atomic jobs
        # have no phases -> no flag, no watchdog (Eufy unchanged). This branch IS
        # reached in shipped configurations — see the note at the phase-attach above.
        if active_job.get("phases"):
            active_job["_phase_dispatch_pending"] = True
            self.hass.async_create_task(
                self.phase_runner._run_advanced_phase(
                    vacuum_entity_id=vacuum_entity_id,
                    map_id=str(map_id),
                    phase_index=0,
                    initial=True,
                )
            )
        if active_job.get("current_room_id") not in (None, ""):
            self.hass.bus.async_fire(
                EVENT_ROOM_STARTED,
                {
                    "vacuum_entity_id": vacuum_entity_id,
                    "map_id": str(map_id),
                    "job_id": job_id,
                    "room_id": str(active_job.get("current_room_id")),
                    "room_name": self._room_name_from_active_job(
                        active_job,
                        _safe_int(active_job.get("current_room_id"), -1),
                    ),
                    "started_at": started_at,
                    "source": "job_start",
                    "completed_room_ids": active_job.get("completed_room_ids", []),
                },
            )

        # Set the first room's live per-room device settings (e.g. Roborock fan)
        # at dispatch — a best-guess initial for the pre-signal window; the native
        # current_room rollover corrects it to the device's actual first room once
        # it reports. No-op for brands with no per_room_live_settings.
        self.active_job.apply_per_room_live_settings(
            vacuum_entity_id,
            list(active_job.get("resolved_rooms", [])),
            active_job.get("current_room_id"),
        )

        runtime = self.ensure_runtime(vacuum_entity_id)
        runtime.selected_map_id = str(map_id)
        runtime.active_job_room_ids = list(queue_state.get("queue_room_ids", []))

        self._clear_room_selections_after_start(
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
        )

        learning_snapshot = None
        try:
            # Snapshot save writes JSON to disk; this runs on the event loop
            # (start_selected_rooms service), so offload the I/O to the executor.
            learning_snapshot = await self.hass.async_add_executor_job(
                functools.partial(
                    self.save_learning_snapshot_for_active_job,
                    vacuum_entity_id=vacuum_entity_id,
                    map_id=str(map_id),
                    started_at=started_at,
                    battery_start=battery_start,
                    job_id=job_id,
                )
            )
        except Exception:
            _LOGGER.exception("Failed to save learning snapshot for %s map %s", vacuum_entity_id, map_id)
            learning_snapshot = {
                "saved": False,
                "reason": "snapshot_error",
            }
        return {
            "vacuum_entity_id": vacuum_entity_id,
            "map_id": str(map_id),
            "started": True,
            "reason": "started",
            "message": "Room cleaning started.",
            "warning": start_status.get("warning", False),
            "warning_message": (
                start_status["message"] if start_status.get("warning", False) else None
            ),
            "active_job": active_job,
            "learning_snapshot": learning_snapshot,
        }

    async def start_run_profile(self, **kwargs) -> dict[str, Any]:
        """Delegator — run-profile start orchestration lives in profiles/ProfileManager.
        The service handler (services/job_control.py) + the exposed profile button
        (button.py) call ``manager.start_run_profile``, so the delegator stays here."""
        return await self.profiles.start_run_profile(**kwargs)
