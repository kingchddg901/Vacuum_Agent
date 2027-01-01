"""Run planning and water estimation subsystem.

Owns:
- Water model helpers (_normalize_water_level_key, _water_rate_ml_per_minute,
  _get_station_clean_water_percent, _get_water_model_config,
  _derive_wash_frequency_config)
- Water usage estimation (estimate_job_water_usage)
- Effective start plan construction (_build_effective_start_plan and helpers)
- Room rule status snapshot (_update_room_rule_status_snapshot)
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
#   IN40W49E  `profiles/room_profiles.py#IN40W49E`
#       A5-PP-RP-7 (closed RP-025): _settings_profile_display hardcodes the Eufy-era built-in profile-name set and takes
#              no vacuum_entity_id, so a brand with its own profile keys renders every room as
#       A5-PP-RP-8 (closed RP-025): The water-off suppression in _settings_profile_display compares against the literal
#              "off" instead of the brand's no-water value
#   IN11T0FS  `profiles/room_profiles.py#IN11T0FS`
#       A5-PP-RP-2: Any plan whose FIRST surviving phase is a zone is refused with "Room-clean payload
#              is missing or invalid" — and a live blocker rule can push a plan into that state
#       A6-PP-EST-DSP-1: A room stamped profile_name="custom" is re-labelled as the brand's DEFAULT preset
#              ("Vacuum Quick") with is_custom_profile=False — proven for any mop room on hardwood
#       A6-PP-EST-DSP-2: _settings_profile_display's "selected != resolved" custom-detection arm is dead for
#              every name the resolver can rewrite — a carpet-downgraded mop room is still labelled
#              "Vacuum + Mop Quick"
#   INSJM6KC  `rooms/access_graph.py#INSJM6KC`
#       A5-AG-1: Mid-run reachability is queue-scoped while preflight is graph-scoped — a run that
#              omits the dock room reports EVERY remaining room as access_blocked and can cancel
#              the job
#       A6-PP-EST-BLK-1: Mid-job path-block report walks reachability over the QUEUE only, so any queued room
#              whose access parent is not in the queue is reported blocked — and can cancel the job


from __future__ import annotations
from ..profiles.room_profiles import may_wet_floor

import hashlib
import logging
from typing import TYPE_CHECKING, Any

from ..adapters.registry import (
    adapter_honors_clean_order,
    get_adapter_config as _get_adapter_config,
)
from ..step_types import (
    CLEANING_PHASE_TYPE,
    CLEANING_PHASE_TYPES,
    DOCK_POLLED_PHASE_TYPES,
    plan_is_sequenced,
)
from ..entity_helpers import get_floor_type_label
from ..queue.queue_engine import build_queue_from_managed_rooms
from ..queue.dispatch_engines import get_dispatch_engine
from ..timestamp_utils import utc_now_iso

if TYPE_CHECKING:
    from ..core.manager import EufyVacuumManager

_LOGGER = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# anchor: BN3WEMRE
# Module-level pure helpers (duplicated from core/manager.py where also used)
# ---------------------------------------------------------------------------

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


# anchor: RNJ9YQF7  the run-plan display helpers -- the replica set. SEVEN functions
# are byte-identical here and in core/manager.py: _display_label, _iso_now,
# _profile_name_label, _safe_float, _safe_int, _settings_profile_display and
# _room_surface_labels. Verified identical 2026-08-18 (whitespace-normalised).
# CHANGE ONE, CHANGE BOTH -- and this set has ALREADY failed that way: A5-PP-RP-8
# (the water-off suppression comparing the literal "off" instead of the brand's
# no-water value) is live in BOTH copies, and the ledger recorded it closed.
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


# ---------------------------------------------------------------------------
# anchor: BN31DWVA
# RunPlanManager
# ---------------------------------------------------------------------------

class RunPlanManager:
    """Owns water estimation and effective start-plan construction."""

    def __init__(self, manager: EufyVacuumManager) -> None:
        """Initialise with a back-reference to the owning manager."""
        self._manager = manager

    # ------------------------------------------------------------------
    # anchor: BNFFVWNW
    # Water model helpers
    # ------------------------------------------------------------------

    def _normalize_water_level_key(
        self,
        value: Any,
        *,
        aliases: dict[str, str] | None = None,
    ) -> str:
        """Normalize room water level into stable estimator keys.

        aliases — brand-specific display string → canonical key map, sourced
        from adapter_config.vocabulary.water_level_aliases. Callers with
        vacuum_entity_id in scope should read and pass it; pass None (or
        omit) when aliases are unavailable.
        """
        text = str(value or "").strip().lower().replace("-", " ").replace("_", " ")
        compact = " ".join(text.split())
        # Empty input — no water level configured.
        if not compact:
            return "off"
        # Canonical keys pass through unchanged.
        if compact in {"off", "low", "medium", "high"}:
            return compact
        # Adapter alias lookup.
        if aliases:
            mapped = aliases.get(compact)
            if mapped is not None:
                return mapped
        # Unknown values pass through as-is.
        return compact

    def _water_rate_ml_per_minute(
        self,
        water_level: Any,
        *,
        aliases: dict[str, str] | None = None,
        rate_override: dict[str, Any] | None = None,
    ) -> float:
        """Return first-pass floor application water rate (ml/min) by water level.

        ``rate_override`` (adapter ``water_model_configs[...]["water_rates"]``, keyed by
        canonical level) carries the brand's measured flow rates — Eufy declares the X10
        table in its adapter (see adapters/eufy/water_config.py). Core keeps NO brand-measured
        table: with no override it applies ``off`` = 0 (no water, a universal) and a single
        generic ~4 ml/min to other levels, rather than imposing one brand's numbers on another."""
        normalized = self._normalize_water_level_key(water_level, aliases=aliases)
        # EST-H2O-2: overlay the declared rates ONTO the off=0 base rather than
        # replacing it wholesale -- an adapter that declares measured rates but
        # omits "off" must still bill water-off rooms at 0, not fall through to
        # the generic 4.0 ml/min, which is what the module comment above claims
        # ("off=0, a universal") but a wholesale replace did not actually honour.
        table = {"off": 0.0}
        if isinstance(rate_override, dict) and rate_override:
            table = {**table, **rate_override}
        return _safe_float(table.get(normalized, 4.0), 4.0)

    def _get_station_clean_water_percent(
        self,
        *,
        vacuum_entity_id: str,
        capabilities: dict[str, Any] | None = None,
    ) -> float | None:
        """Return current dock clean-water percent when exposed as a numeric state."""
        caps = capabilities or self._manager.get_vacuum_capabilities(vacuum_entity_id=vacuum_entity_id, refresh=False)
        station_water_entity = caps.get("entities", {}).get("water_level") or caps.get("entities", {}).get("station_water")
        state = self._manager.hass.states.get(station_water_entity) if station_water_entity else None
        if state is None:
            return None

        percent = _safe_float(state.state, -1.0)
        if percent < 0:
            return None
        return max(min(percent, 100.0), 0.0)

    def _get_water_model_config(
        self,
        *,
        vacuum_entity_id: str,
    ) -> dict[str, Any]:
        """Return model-based water configuration if known."""
        _water_model_configs = (_get_adapter_config(vacuum_entity_id) or {}).get("water_model_configs", {})
        model_meta = self._manager._get_upkeep_model_meta(vacuum_entity_id=vacuum_entity_id)
        model_code = model_meta.get("code")
        config = dict(_water_model_configs.get(model_code or "", {}))
        # Capture availability before injecting meta keys — otherwise the
        # model_code/model_name entries below make ``config`` truthy
        # unconditionally and the model_unsupported guard becomes dead code.
        available = bool(config)
        config["model_code"] = model_code
        config["model_name"] = model_meta.get("name")
        config["available"] = available
        return config

    def _derive_wash_frequency_config(
        self,
        *,
        vacuum_entity_id: str,
    ) -> dict[str, Any]:
        """Return current mop-wash cadence configuration from helper entities."""
        _wf_entities = (_get_adapter_config(vacuum_entity_id) or {}).get("entities", {})
        mode_entity_id = _wf_entities.get("wash_frequency_mode")
        interval_entity_id = _wf_entities.get("wash_frequency_value_time")
        mode_state = self._manager.hass.states.get(mode_entity_id) if mode_entity_id else None
        interval_state = self._manager.hass.states.get(interval_entity_id) if interval_entity_id else None

        _wf_vocab = (_get_adapter_config(vacuum_entity_id) or {}).get("vocabulary", {})
        _wash_freq_aliases: dict[str, str] = _wf_vocab.get("wash_frequency_mode_aliases") or {}
        raw_mode = str(mode_state.state if mode_state is not None else "").strip().lower().replace("-", " ").replace("_", " ")
        compact_mode = " ".join(raw_mode.split())
        mode_key = _wash_freq_aliases.get(compact_mode, "unknown")

        # Wash-cadence interval bounds (minutes) are BRAND-owned via ``wash_frequency_bounds``
        # — the Eufy X10 firmware range (15-25, default 20) lives in the Eufy adapter. Core
        # falls back to a generic, effectively non-clamping range so an undeclared brand is
        # not forced into another brand's firmware limits.
        _wf_bounds = (_get_adapter_config(vacuum_entity_id) or {}).get("wash_frequency_bounds", {})
        _wf_default = _safe_float(_wf_bounds.get("default"), 20.0)
        _wf_min = _safe_float(_wf_bounds.get("min"), 1.0)
        _wf_max = _safe_float(_wf_bounds.get("max"), 1440.0)
        interval_minutes = _safe_float(interval_state.state if interval_state is not None else None, _wf_default)
        if interval_minutes <= 0:
            interval_minutes = _wf_default
        interval_minutes = max(_wf_min, min(_wf_max, interval_minutes))

        return {
            "mode": mode_key,
            "mode_label": mode_state.state if mode_state is not None else None,
            "mode_entity_id": mode_entity_id,
            "interval_entity_id": interval_entity_id,
            "interval_minutes": round(interval_minutes, 2),
            "mode_available": mode_state is not None,
            "interval_available": interval_state is not None,
        }

    # ------------------------------------------------------------------
    # anchor: BNS19G4Z
    # Water usage estimation
    # ------------------------------------------------------------------

    def estimate_job_water_usage(
        self,
        *,
        vacuum_entity_id: str,
        resolved_rooms: list[dict[str, Any]],
        room_timeline: list[dict[str, Any]] | None = None,
    ) -> dict[str, Any]:
        """Estimate clean-water usage for the current job plan.

        EST-GUESS-1: each room's ``estimated_minutes`` comes from
        ``room_timeline``, which carries a ``source``/``sample_count`` per
        entry (measured vs. default-guess), but this function reads only
        ``minutes`` and drops that provenance. On a fresh map, or any room
        whose settings combination has never run, the whole water figure is
        therefore a constant guess presented identically to one backed by
        real samples.
        """
        model_config = self._get_water_model_config(vacuum_entity_id=vacuum_entity_id)
        if not model_config.get("available"):
            return {
                "available": False,
                "reason": "model_unsupported",
                "message": "No water model is available for this vacuum.",
            }

        _water_vocab = (_get_adapter_config(vacuum_entity_id) or {}).get("vocabulary", {})
        _water_level_aliases: dict[str, str] = _water_vocab.get("water_level_aliases") or {}
        capabilities = self._manager.get_vacuum_capabilities(vacuum_entity_id=vacuum_entity_id, refresh=False)
        station_water_percent = self._get_station_clean_water_percent(
            vacuum_entity_id=vacuum_entity_id,
            capabilities=capabilities,
        )
        wash_config = self._derive_wash_frequency_config(vacuum_entity_id=vacuum_entity_id)

        timeline_by_room_id: dict[int, dict[str, Any]] = {}
        timeline_by_slug: dict[str, dict[str, Any]] = {}
        for entry in room_timeline or []:
            room_id = _safe_int(entry.get("room_id", -1), -1)
            slug = str(entry.get("slug", "")).strip().lower()
            if room_id >= 0:
                timeline_by_room_id[room_id] = entry
            if slug:
                timeline_by_slug[slug] = entry

        robot_water_used_ml = 0.0
        projected_mop_minutes = 0.0
        mopping_room_count = 0
        rooms: list[dict[str, Any]] = []

        for room in resolved_rooms or []:
            if not isinstance(room, dict):
                continue
            room_id = _safe_int(room.get("room_id", room.get("id", -1)), -1)
            slug = str(room.get("slug", "")).strip().lower()
            clean_mode = str(room.get("clean_mode", "")).strip().lower()
            water_level = room.get("water_level")
            clean_intensity = str(room.get("clean_intensity", "") or "").strip() or None
            # ``or ""`` before str(): a stored None here is a room whose brand has no
            # path axis, and str(None) would show the plan a literal "None" — a value
            # that survives the `or None` guard and reaches the run-plan label.
            path_type = str(room.get("path_type", "") or "").strip() or None
            clean_passes = _safe_int(room.get("clean_passes"), 1)
            edge_mopping = bool(room.get("edge_mopping", False))
            selected_profile_name = str(room.get("selected_profile_name", "")).strip() or None
            resolved_profile_name = str(room.get("resolved_profile_name", "")).strip() or None
            timeline_entry = timeline_by_room_id.get(room_id) if room_id >= 0 else None
            if timeline_entry is None and slug:
                timeline_entry = timeline_by_slug.get(slug)
            estimated_minutes = _safe_float(
                timeline_entry.get("minutes") if isinstance(timeline_entry, dict) else None,
                0.0,
            )
            # Gate on the user's clean_mode choice, not on water_level. If the
            # user picked vacuum_mop or mop, the dock will still wash the pad
            # after the run regardless of water flow during cleaning — and
            # _water_rate_ml_per_minute already returns 0 ml/min for
            # water_level=off, so robot-water accounting stays self-correcting.
            # Water level is a knob within mop mode, not a gate on whether
            # mop mode is active.
            is_mop = may_wet_floor(clean_mode)
            room_robot_water_ml = 0.0
            if is_mop:
                mopping_room_count += 1
                if estimated_minutes > 0:
                    projected_mop_minutes += estimated_minutes
                    room_robot_water_ml = estimated_minutes * self._water_rate_ml_per_minute(
                        water_level, aliases=_water_level_aliases, rate_override=model_config.get("water_rates")
                    )
                    robot_water_used_ml += room_robot_water_ml

            room_entry = {
                "room_id": room_id if room_id >= 0 else None,
                "name": str(room.get("name", "")).strip() or None,
                "slug": slug or None,
                "clean_mode": clean_mode,
                "water_level": water_level,
                "clean_intensity": clean_intensity,
                "path_type": path_type,
                "clean_passes": clean_passes,
                "edge_mopping": edge_mopping,
                "selected_profile_name": selected_profile_name,
                "resolved_profile_name": resolved_profile_name,
                "effective_clean_mode": clean_mode,
                "effective_water_level": water_level,
                "effective_clean_intensity": clean_intensity,
                "effective_path_type": path_type,
                "effective_clean_passes": clean_passes,
                "effective_edge_mopping": edge_mopping,
                "estimated_minutes": round(estimated_minutes, 2),
                "estimated_robot_water_used_ml": round(room_robot_water_ml, 2),
                "mop_active": is_mop,
            }
            room_entry.update(
                _settings_profile_display(
                    room_name=room_entry.get("name") or room_entry.get("slug"),
                    selected_profile_name=selected_profile_name,
                    resolved_profile_name=resolved_profile_name,
                    clean_mode=clean_mode,
                    clean_intensity=clean_intensity,
                    fan_speed=room.get("fan_speed"),
                    water_level=water_level,
                    path_type=path_type,
                    clean_passes=clean_passes,
                    edge_mopping=edge_mopping,
                )
            )
            room_entry.update(
                _room_surface_labels(
                    floor_type=room.get("floor_type"),
                )
            )
            rooms.append(room_entry)

        if wash_config["mode"] == "by_room":
            wash_cycle_count = mopping_room_count
        elif wash_config["mode"] == "by_time" and projected_mop_minutes > 0:
            wash_cycle_count = int(projected_mop_minutes // max(wash_config["interval_minutes"], 1.0))
        else:
            wash_cycle_count = 0

        # Pre-wash + post-wash always happen when any mopping is on the plan,
        # regardless of frequency mode. Floor at 2 so a single short mopped
        # room (by_room=1) or a sub-interval mop run (by_time=0) still
        # accounts for both bookend washes.
        if mopping_room_count > 0:
            wash_cycle_count = max(wash_cycle_count, 2)

        # EST-CLAMP-1: schema-required (every adapter's water model must measure
        # this on real hardware) but reported-only below -- no calculation here
        # consults it. Left as-is rather than invented; folding it into the
        # estimate is a design question (per-refill capping? overhead timing?)
        # for a dedicated follow-up, not a one-line fix.
        robot_internal_tank_ml = _safe_float(model_config.get("robot_internal_tank_ml"), 0.0)
        dock_clean_tank_capacity_ml = _safe_float(model_config.get("dock_clean_tank_capacity_ml"), 0.0)
        dock_wash_overhead_ml_per_cycle = _safe_float(model_config.get("dock_wash_overhead_ml_per_cycle"), 0.0)

        estimated_dock_refill_water_used_ml = robot_water_used_ml
        estimated_dock_wash_water_used_ml = wash_cycle_count * dock_wash_overhead_ml_per_cycle
        estimated_total_dock_clean_water_used_ml = (
            estimated_dock_refill_water_used_ml + estimated_dock_wash_water_used_ml
        )

        available_clean_tank_ml = None
        estimated_clean_tank_remaining_ml = None
        estimated_clean_tank_remaining_percent = None
        clean_water_shortfall_ml = None
        low_clean_water_margin = False
        not_enough_clean_water = False

        if station_water_percent is not None and dock_clean_tank_capacity_ml > 0:
            available_clean_tank_ml = round((station_water_percent / 100.0) * dock_clean_tank_capacity_ml, 2)
            # EST-CLAMP-1: floor at 0 like estimated_clean_tank_remaining_percent
            # already is below -- an unclamped negative here rendered as a
            # self-contradictory "-450 ml (0%)". clean_water_shortfall_ml
            # (below) is the field that carries "how far short", so no
            # information is lost by clamping this one.
            estimated_clean_tank_remaining_ml = round(
                max(available_clean_tank_ml - estimated_total_dock_clean_water_used_ml, 0.0),
                2,
            )
            estimated_clean_tank_remaining_percent = round(
                max(min((estimated_clean_tank_remaining_ml / dock_clean_tank_capacity_ml) * 100.0, 100.0), 0.0),
                2,
            )
            clean_water_shortfall_ml = round(
                max(estimated_total_dock_clean_water_used_ml - available_clean_tank_ml, 0.0),
                2,
            )
            not_enough_clean_water = clean_water_shortfall_ml > 0
            # Low-margin warning threshold defaults to 300 ml (Eufy dock tuning);
            # adapters override via water_model_configs[...]["low_clean_water_margin_ml"].
            _low_margin_ml = _safe_float(model_config.get("low_clean_water_margin_ml"), 300.0)
            low_clean_water_margin = (
                not not_enough_clean_water
                and estimated_clean_tank_remaining_ml is not None
                and estimated_clean_tank_remaining_ml <= _low_margin_ml
            )

        return {
            "available": True,
            "reason": "ready",
            "message": "Water usage estimate ready.",
            "model_code": model_config.get("model_code"),
            "model_name": model_config.get("model_name"),
            "robot_internal_tank_ml": round(robot_internal_tank_ml, 2),
            "dock_clean_tank_capacity_ml": round(dock_clean_tank_capacity_ml, 2),
            "station_clean_water_percent": station_water_percent,
            "available_clean_tank_ml": available_clean_tank_ml,
            "wash_frequency_mode": wash_config.get("mode"),
            "wash_frequency_mode_label": wash_config.get("mode_label"),
            "wash_interval_minutes": wash_config.get("interval_minutes"),
            "wash_cycle_count": wash_cycle_count,
            "dock_wash_overhead_ml_per_cycle": round(dock_wash_overhead_ml_per_cycle, 2),
            "mopping_room_count": mopping_room_count,
            "projected_mop_minutes": round(projected_mop_minutes, 2),
            "estimated_robot_water_used_ml": round(robot_water_used_ml, 2),
            "estimated_dock_refill_water_used_ml": round(estimated_dock_refill_water_used_ml, 2),
            "estimated_dock_wash_water_used_ml": round(estimated_dock_wash_water_used_ml, 2),
            "estimated_total_dock_clean_water_used_ml": round(estimated_total_dock_clean_water_used_ml, 2),
            "estimated_clean_tank_remaining_ml": estimated_clean_tank_remaining_ml,
            "estimated_clean_tank_remaining_percent": estimated_clean_tank_remaining_percent,
            "clean_water_shortfall_ml": clean_water_shortfall_ml,
            "not_enough_clean_water": not_enough_clean_water,
            "low_clean_water_margin": low_clean_water_margin,
            "rooms": rooms,
        }

    # ------------------------------------------------------------------
    # anchor: BN6EGRMT
    # Run planning helpers
    # ------------------------------------------------------------------

    def _room_estimate_minutes_map(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
    ) -> dict[int, float]:
        """Return estimated minutes per room for the current map."""
        learning = self._manager._get_learning_manager()
        if learning is None:
            return {}
        try:
            # RP-042/RF-36. `_get_battery_level` returns None when the level cannot be
            # read from EITHER source, and its contract is explicit that "every caller
            # must decide explicitly what an unreadable battery means for it rather than
            # receiving a fabricated 0". This caller did not decide -- it called float()
            # on the None and threw, the `except` below swallowed the TypeError, and
            # EVERY room estimate came back empty (issue #61: a localized Roborock whose
            # battery role never resolved, 10 throws in 3 seconds).
            #
            # The decision here is to PASS IT THROUGH, not to refuse: this callee
            # declares `current_battery: float | None = None` and documents it as
            # "informational only, no blocking", so the estimates are still correct
            # without it. The sibling at `core/manager.py` refuses instead -- correctly,
            # because ITS callee takes the battery positionally and estimates runway
            # from it. Same contract, two callees, two right answers.
            _battery = self._manager._get_battery_level(vacuum_entity_id)
            estimate = learning.get_room_learning_estimates(
                self._manager,
                vacuum_entity_id,
                str(map_id),
                current_battery=float(_battery) if _battery is not None else None,
            )
        except Exception:
            _LOGGER.exception("Failed to get learning estimates for %s map %s", vacuum_entity_id, map_id)
            return {}

        rooms = estimate.get("rooms", []) if isinstance(estimate, dict) else []
        minutes_map: dict[int, float] = {}
        for room in rooms:
            if not isinstance(room, dict):
                continue
            room_id = _safe_int(room.get("room_id"), -1)
            if room_id <= 0:
                continue
            minutes = room.get("minutes")
            if minutes is None:
                continue
            minutes_map[room_id] = _safe_float(minutes, 0.0)
        return minutes_map

    @staticmethod
    def _build_blocked_room_entry(
        *,
        room_id: int,
        name: str | None,
        source: str,
        reason: str,
        triggered_rule_id: str | None = None,
        trigger_entity_id: str | None = None,
        blocked_by_room_id: int | None = None,
        blocked_by_room_name: str | None = None,
    ) -> dict[str, Any]:
        """Return a canonical blocked-room record.

        Used by both ``_build_effective_start_plan`` (preflight) and
        ``get_runtime_path_block_report`` (mid-job path-block check).
        ``trigger_entity_id`` is populated only by the mid-job path.
        """
        return {
            "room_id": room_id,
            "name": name,
            "source": source,
            "reason": reason,
            "triggered_rule_id": triggered_rule_id,
            "trigger_entity_id": trigger_entity_id,
            "blocked_by_room_id": blocked_by_room_id,
            "blocked_by_room_name": blocked_by_room_name,
        }

    @staticmethod
    def _build_modified_room_entry(
        *,
        room_id: int,
        name: str | None,
        derived: bool = False,
        source_room_id: int | None = None,
        source_room_name: str | None = None,
        source_rule_id: str | None = None,
        source_rule_name: str | None = None,
    ) -> dict[str, Any]:
        """Return an initial modified-room record.

        ``changes`` and ``triggered_rule_ids`` are populated incrementally
        as matching modifier rules are accumulated after construction.

        Fan-out fields (``derived``, ``source_*``) are populated only when
        the entry is created purely by a rule fan-out expansion (a rule
        whose ``fan_out_room_ids`` includes this room, with no direct
        rule on this room). When a direct rule later contributes to the
        same entry, ``derived`` flips to False — direct rules win the
        attribution at the entry level. Per-field provenance is out of
        scope for now; ``triggered_rule_ids`` still lists every
        contributing rule for traceability.
        """
        return {
            "room_id": room_id,
            "name": name,
            "changes": {},
            "triggered_rule_ids": [],
            "derived": derived,
            "source_room_id": source_room_id,
            "source_room_name": source_room_name,
            "source_rule_id": source_rule_id,
            "source_rule_name": source_rule_name,
        }

    def _confirmation_token_for_preflight(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        selected_room_ids: list[int],
        included_room_ids: list[int],
        blocked_room_ids: list[int],
    ) -> str:
        """Return deterministic confirmation token for a reduced run."""
        digest = hashlib.sha1(
            "|".join(
                [
                    vacuum_entity_id,
                    str(map_id),
                    ",".join(str(item) for item in selected_room_ids),
                    ",".join(str(item) for item in included_room_ids),
                    ",".join(str(item) for item in blocked_room_ids),
                ]
            ).encode("utf-8")
        ).hexdigest()
        return digest[:12]

    def _mop_carpet_warning(
        self,
        *,
        vacuum_entity_id: str,
        effective_rooms: dict[str, Any],
        included_room_ids: list[int],
    ) -> str | None:
        """Return a caution string when a tank-driven mop will run over carpet.

        Tank-based mops with no auto-lift (Roborock S6) wet-drag their pad over
        every surface they cross, so an attached water tank + an included carpet
        room means the run WILL mop that carpet whatever the room's vacuum-only
        software setting says. Returns None for brands that declare no tank sensor
        (``entities.mop_active``), when the tank isn't attached, or when no
        included room is carpet.
        """
        mop_active_entity = (
            (_get_adapter_config(vacuum_entity_id) or {}).get("entities", {}) or {}
        ).get("mop_active")
        if not mop_active_entity:
            return None
        tank_state = self._manager.hass.states.get(mop_active_entity)
        if tank_state is None or str(tank_state.state).strip().lower() != "on":
            return None

        carpet_names: list[str] = []
        for room_id in included_room_ids:
            room = effective_rooms.get(str(room_id))
            if not isinstance(room, dict):
                continue
            if str(room.get("floor_type", "")).strip().lower().startswith("carpet"):
                carpet_names.append(str(room.get("name") or f"Room {room_id}"))
        if not carpet_names:
            return None

        rooms_label = ", ".join(carpet_names)
        plural = "rooms" if len(carpet_names) > 1 else "room"
        return (
            f"The water tank is attached, so the mop will wet the carpet "
            f"{plural}: {rooms_label}. Remove the tank to vacuum only."
        )

    def _order_advisory(
        self,
        *,
        vacuum_entity_id: str,
        included_room_ids: list[int],
    ) -> str | None:
        """Return a note when this brand doesn't honor the card's room order.

        Some brands path-optimize and ignore the dispatched order (Roborock
        ``app_segment_clean``) unless an order is saved in the vacuum's own app —
        so the card's queue order is advisory. Surfaced at run start (non-blocking)
        for those brands when 2+ rooms will run. Returns None for brands that
        honor order (``capabilities.honors_clean_order`` defaults True — Eufy) or
        a single-room run (order is moot).
        """
        honors = adapter_honors_clean_order(vacuum_entity_id)
        if honors or len(included_room_ids) < 2:
            return None
        return (
            "Cleaning order shown here is advisory: this vacuum cleans rooms in "
            "the order saved in its own app (set a cleaning Sequence there to "
            "enforce it) or optimizes the path itself."
        )

    def _update_room_rule_status_snapshot(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        managed_rooms: dict[str, Any],
        selected_room_ids: list[int],
        included_room_ids: list[int],
        blocked_rooms: list[dict[str, Any]],
        modified_rooms: list[dict[str, Any]],
        preflight: dict[str, Any],
    ) -> None:
        """Persist per-room rule status snapshot — delegates to manager."""
        self._manager._update_room_rule_status_snapshot(
            vacuum_entity_id=vacuum_entity_id,
            map_id=map_id,
            managed_rooms=managed_rooms,
            selected_room_ids=selected_room_ids,
            included_room_ids=included_room_ids,
            blocked_rooms=blocked_rooms,
            modified_rooms=modified_rooms,
            preflight=preflight,
        )

    def _build_dispatch_phases(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        managed_rooms: dict[str, Any],
        queue_room_ids: list[int],
        strict_order: bool = False,
    ) -> list[dict[str, Any]]:
        """Resolve the brand's dispatch engine and return its phase list.

        For atomic engines — Eufy's `room_clean` and Dreame's, NOT every adapter:
        a brand on GenericRoomIdsEngine (Roborock) returns one phase per room when
        `strict_order` is set — this is a single phase whose
        ``[0]`` element is byte-identical to ``build_room_clean_payload`` — so
        ``phases[0]`` is a drop-in for the old ``payload_state``.

        ``strict_order`` (opt-in, only meaningful for path-optimizing brands that
        ignore the dispatched order) asks the engine for one phase PER ROOM so the
        sequenced job model cleans them strictly in queue order. Atomic engines
        ignore it. Gated on ``capabilities.honors_clean_order`` being False so it
        never alters an order-honoring brand (Eufy), even if requested.
        """
        dispatch_cfg = (_get_adapter_config(vacuum_entity_id) or {}).get("dispatch", {})
        honors_order = adapter_honors_clean_order(vacuum_entity_id)
        effective_strict = bool(strict_order) and not honors_order
        engine = get_dispatch_engine(dispatch_cfg.get("template"))
        # STAMP THE PHASE TYPE. Break and zone steps declare their own type below, but a
        # dispatch phase never did — every engine's build_payload returns an envelope
        # without one, so `phase_type` was ABSENT on every cleaning phase (live-verified
        # on the active job and on every child's phase_key, which read "").
        #
        # That is not cosmetic: phase_capture_is_valid asks is_cleaning_phase_type(), an
        # absent type is not in CLEANING_PHASE_TYPES, so a cleaning phase was classified
        # NON-cleaning and its EMPTY room_timing judged valid-empty. A segmenter that
        # found nothing for a phase that definitely cleaned something passed the capture
        # gate silently, and transit_capture_valid stayed True.
        #
        # Stamped here rather than in each engine: this is the one wrapper every dispatch
        # phase passes through, so a new brand engine cannot forget it.
        phases = engine.build_phases(
            strict_order=effective_strict,
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
            managed_rooms=managed_rooms,
            queue_room_ids=queue_room_ids,
            stored_profiles=self._manager.data.get("profiles", {}).get("room_profiles", {}),
            capabilities=self._manager.get_vacuum_capabilities(
                vacuum_entity_id=vacuum_entity_id,
                refresh=False,
            ),
            dispatch=dispatch_cfg,
        )
        for _ph in phases:
            if isinstance(_ph, dict):
                _ph.setdefault("phase_type", CLEANING_PHASE_TYPE)
        return phases

    def _split_carpet_into_its_own_leg(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        phases: list[dict[str, Any]],
        effective_rooms: dict[str, Any],
        global_settings: dict[str, str] | None,
        strict_order: bool,
    ) -> list[dict[str, Any]]:
        """In GLOBAL mode, move carpet rooms out of a mopping phase into a vacuum leg.

        THE HOLE THIS CLOSES. `_protected_room_config` downgrades a carpet room away from
        every mop mode and clears its water — measured, all three spellings. But with the
        per-room gate OFF the device ignores its saved per-room store entirely and cleans
        the whole run from the global selects, so those downgraded values are never read.
        The only remaining guard is the water floor in
        ``dispatch.resolve_run_global_settings``, and it keys on "does ANY room in this
        phase mop": one hardwood mop room licenses wet water for every room in the phase,
        carpet included. Measured on the real Dreame declaration — carpet alone floors to
        the dry rung, carpet + one mop room stays ``water=wet, mode=mop``.
        Nothing warns either: ``_mop_carpet_warning`` is gated on ``entities.mop_active``,
        which only Roborock declares.

        THE FIX IS COMPOSITION, NOT A NEW GUARD. Once the carpet rooms are alone in a
        phase, their resolved ``clean_mode`` is already ``vacuum`` (protection ran), so
        ``any(is_mop_clean_mode(...))`` is False for that phase and the EXISTING water floor
        drops it to the dry mode by itself. No new marker rides the phase and no second
        predicate decides dryness — the split just makes the guard that is already tested
        sufficient. The phase it came out of keeps wet water, correctly, because every room
        left in it genuinely mops.

        This is the global-mode sibling of the stepped-path fix in `_build_steps_phases`,
        whose own comment records the same harm on the per-room axis: *"dispatched
        clean_mode=mop and dragged a wet plate across the carpet."*

        TWO CONDITIONS BOUND THE EXPOSURE AND ONLY ONE IS THE ENGINE. Under strict order a
        path-optimising brand already emits one phase per ROOM, so a carpet room is its own
        phase and the floor already protects it. The other condition is the DECLARATION:
        `dispatch.global_settings` is declared by DREAME ALONE, so
        `global_settings_gate_is_off` answers False for every other brand and this returns
        `phases` untouched for them. Do not read "atomic engines" as naming the exposed set
        — Eufy is atomic too and is NOT exposed, having no global mode to be in. Dreame is
        also one of the brands with no tank sensor to warn from, which is why nothing else
        stood in front of this.

        ORDER: the carpet leg is APPENDED, so it runs LAST. Two reasons, and they agree.
        Indices: overrides in ``global_settings_by_phase`` are keyed by the index the card
        showed, so every existing stage must keep its own; an appended leg takes a new index
        no override targets, and inherits the base — which is right, since its mode is
        forced dry regardless. Order of work: finishing the mopping first means the robot is
        not carrying a freshly wetted pad when it drives onto the carpet, which carpet-first
        would guarantee.

        ⚠ DO NOT UPGRADE THAT INTO A STATION CLAIM. An earlier version of this sentence said a
        station-equipped machine "washes and dries the pad" before the carpet leg, and it
        reached the release notes and the invariants doc before anyone checked it. It is FALSE
        for drying and unestablished for washing: the inter-phase wait is
        `_PHASE_SETTLE_SECONDS = 10` (45 only when the next room IS the dock room), nothing in
        `jobs/phase_runner.py` waits on `self_wash_base_status`, and a real drying cycle runs
        for hours. The ordering argument above stands on its own and needs no device
        behaviour behind it.

        NO-OP, returning ``phases`` unchanged, whenever the premise does not hold: no
        settings were chosen (the projection path passes none, so the card's outline is the
        unsplit plan), the chosen mode is not a mop mode, or the gate is not off.
        """
        if not global_settings:
            return phases
        if not may_wet_floor(str(global_settings.get("mode", ""))):
            return phases
        if not self._manager.dispatch.global_settings_gate_is_off(
                vacuum_entity_id=vacuum_entity_id):
            return phases

        def _is_carpet(room_id: Any) -> bool:
            room = effective_rooms.get(str(room_id))
            return isinstance(room, dict) and str(
                room.get("floor_type", "")).strip().lower().startswith("carpet")

        out: list[dict[str, Any]] = []
        carpet_ids: list[int] = []
        for ph in phases:
            if not isinstance(ph, dict) or str(
                    ph.get("phase_type") or CLEANING_PHASE_TYPE) not in CLEANING_PHASE_TYPES:
                out.append(ph)
                continue
            # THE ROOM SET IS resolved_rooms, NOT queue_room_ids. An engine-built phase
            # carries map_id / payload / phase_type / resolved_rooms / room_count /
            # vacuum_entity_id and NO queue_room_ids -- that key is an INPUT to
            # _build_dispatch_phases, not part of the envelope it returns. Reading it here
            # yielded an empty list, so the split silently declined on every phase while
            # every guard above it answered correctly, and the three "does not split" tests
            # passed for the wrong reason. resolved_rooms is also what
            # resolve_run_global_settings reads, so both halves now judge the same set.
            ids = [_safe_int(r.get("room_id"), -1)
                   for r in (ph.get("resolved_rooms") or []) if isinstance(r, dict)]
            ids = [r for r in ids if r > 0]
            carpet = [r for r in ids if _is_carpet(r)]
            hard = [r for r in ids if not _is_carpet(r)]
            # All-carpet or all-hard: nothing to separate. An all-carpet phase is already
            # safe — every room in it resolves to vacuum, so the floor fires on it.
            if not carpet or not hard:
                out.append(ph)
                continue
            # LATENT, AND UNREACHABLE TODAY: the stepped builder forces strict_order=True for
            # its own groups, while this rebuild passes the RUN's flag, so a rebuilt phase
            # could lose a non-order-honouring brand's forced intra-group ordering. Nothing
            # can reach it -- the only non-honouring brand is Roborock, which declares no
            # `dispatch.global_settings`, so this function returns early for it. Left as the
            # run's flag rather than hardcoded True, because hardcoding would be a guess about
            # a combination that cannot occur; if a non-honouring brand ever declares a global
            # mode, this is the line to revisit, and it needs a test then.
            rebuilt = self._build_dispatch_phases(
                vacuum_entity_id=vacuum_entity_id, map_id=str(map_id),
                managed_rooms=effective_rooms, queue_room_ids=hard,
                strict_order=strict_order,
            )
            # INDEX SAFETY. One phase in, one phase out, or every later stage slides and
            # lands its override on the wrong leg. An engine that fans a reduced room set
            # into several phases keeps its phase intact instead: under strict order the
            # floor already covers those rooms, so declining the split loses nothing.
            if len(rebuilt) != 1:
                _LOGGER.debug(
                    "carpet split declined for %s: %d rooms rebuilt into %d phases",
                    vacuum_entity_id, len(hard), len(rebuilt),
                )
                out.append(ph)
                continue
            out.append(rebuilt[0])
            carpet_ids.extend(carpet)

        if not carpet_ids:
            return phases

        leg = self._build_dispatch_phases(
            vacuum_entity_id=vacuum_entity_id, map_id=str(map_id),
            managed_rooms=effective_rooms, queue_room_ids=carpet_ids,
            strict_order=strict_order,
        )
        if not leg:
            return phases
        for _ph in leg:
            # DIAGNOSTICS ONLY, AND DELIBERATELY UNREAD BY CODE. Nothing branches on this:
            # grep gives one writer and no reader. It earns its place because phases are
            # persisted onto the active job (`active_job["phases"]`), and a job record is what
            # a user's diagnostics download carries -- so when a report says "it cleaned the
            # rooms in a funny order", this field answers whether the split fired. Its
            # presence is pinned by [RPS-29]. If a future reader ever branches on it, that
            # reader needs its own test: this marker is not a contract today.
            _ph["carpet_leg"] = True
        _LOGGER.debug(
            "carpet split for %s: %d carpet room(s) moved to their own vacuum leg",
            vacuum_entity_id, len(carpet_ids),
        )
        return out + leg

    def project_run_phases(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        strict_order: bool = False,
    ) -> list[dict[str, Any]]:
        """The phases this run WOULD have, as an outline for the card: ``[{index, label}]``.

        THE CARD CANNOT DERIVE THIS. Phases are engine- and option-dependent -- a
        path-optimising brand emits one per ROOM under strict order while an atomic engine
        emits exactly one and ignores the flag, and a stepped queue's breaks make their own
        -- so a card-side derivation would disagree with the dispatch and an override would
        land on the wrong phase.

        DELEGATES TO THE REAL PLAN, and that is the whole point of this being three lines.
        ``_build_effective_start_plan`` defaults to ``consume_pending_steps=False``: that IS
        the preflight contract (``get_start_status`` and the path-block report both use it,
        "so a preflight can't eat the stash before the dispatch builds its plan"). So the
        outline is the dispatch's own answer, not a prediction of it.

        ⚠ IT REPLACED A REPLICA, and the replica was wrong in a way its own docstring denied.
        The first version re-spelled the steps-vs-dispatch branch and read ``managed_rooms``,
        claiming the phase COUNT was exact and only a label could drift. It is not:
        ``effective_rooms`` DISABLES blocked rooms (``{**room_data, "enabled": False}``) and
        then renumbers ``order`` densely over the selection, so a blocked room changes the
        count and the index->room mapping both -- and overrides are keyed by index. Do not
        reintroduce a hand-spelled branch here; the only correct source is the plan.

        Returns [] when the plan yields no phases (nothing queued).
        """
        plan = self._build_effective_start_plan(
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
            strict_order=bool(strict_order),
        )
        out: list[dict[str, Any]] = []
        for i, ph in enumerate(plan.get("phases") or []):
            if not isinstance(ph, dict):
                continue
            names = [
                str(r.get("name") or r.get("room_id"))
                for r in (ph.get("resolved_rooms") or [])
                if isinstance(r, dict)
            ]
            out.append({
                "index": i,
                "label": ", ".join(n for n in names if n),
                # CARRIED SO THE CARD CAN SKIP WHAT IT CANNOT CONFIGURE, without renumbering.
                # A charge_wait / wait / zone phase never reaches _dispatch_active_phase (it
                # goes through _run_charge_wait_phase), so global settings are meaningless
                # there -- but the job's current_phase_index COUNTS it, so the outline must
                # keep it and keep its index. Dropping it here would slide every later stage
                # one place left and land every override on the wrong phase.
                "phase_type": str(ph.get("phase_type") or CLEANING_PHASE_TYPE),
                "configurable": str(ph.get("phase_type") or CLEANING_PHASE_TYPE)
                in CLEANING_PHASE_TYPES,
            })
        return out

    def _build_steps_phases(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        effective_rooms: dict[str, Any],
        included_room_ids: set,
        run_steps: list[dict[str, Any]],
        strict_order: bool = False,
    ) -> list[dict[str, Any]]:
        """Materialize a run profile's ordered steps into a phase list.

        Each room_group step -> its brand dispatch phase(s), scoped to the group's
        INCLUDED (enabled + not-blocked) room ids; each charge_wait step -> a
        charge_wait phase. Leading/trailing/duplicate charge phases (nothing to
        bracket) are dropped so phase 0 is always a real clean the initial dispatch
        can send. If no charge phase survives, falls back to one atomic clean.
        """
        phases: list[dict[str, Any]] = []
        for step in run_steps:
            if not isinstance(step, dict):
                continue
            if step.get("type") == "room_group":
                # Coerce each room_id defensively (safe-int, drop non-positive) so a
                # malformed value never reaches int() and crashes the dispatch — the
                # same discipline build_room_clean_payload uses. Carry the parsed id
                # alongside the raw entry so the membership test, queue ids, and the
                # group_managed key all reuse ONE validated int.
                group_rooms = [
                    (rid, r)
                    for r in step.get("rooms", [])
                    if isinstance(r, dict)
                    for rid in (_safe_int(r.get("room_id"), -1),)
                    if rid > 0 and rid in included_room_ids
                ]
                group_ids = [rid for rid, _ in group_rooms]
                if not group_ids:
                    continue  # whole group blocked / not enabled -> skip
                # Per-group settings: overlay each group room's OWN settings over the
                # global effective-room view, so the SAME room can run a different
                # mode/fan in different phases (e.g. vacuum this group, mop the next).
                # The group's fields win; queue_room_ids stays authoritative for order.
                # RP-021b / #8:A4-PP-RP-6: the overlay must be RE-PROTECTED.
                # protected_room_config already ran over effective_rooms at
                # :1380 — but that was BEFORE this function, and the loop below
                # then re-injects the step's own raw clean_mode / water_level /
                # fan_speed on top, AFTER protection, straight into
                # engine.build_phases. This was the one dispatch path that
                # skipped the carpet/mop downgrade: capture a group while a room
                # is hardwood and set to mop, later mark that room carpet (a rug
                # moved in), and every other path refuses to mop it and the card
                # shows Vacuum — while the stepped run still dispatched
                # clean_mode=mop and dragged a wet plate across the carpet.
                # Same call the start-plan path makes; it is idempotent, so
                # re-running it over an already-protected room is a no-op.
                group_managed = dict(effective_rooms)
                for rid, r in group_rooms:
                    key = str(rid)
                    merged = dict(effective_rooms.get(key, {}))
                    for field, value in r.items():
                        if field != "room_id":
                            merged[field] = value
                    group_managed[key] = self._manager.protected_room_config(
                        merged, vacuum_entity_id=vacuum_entity_id)
                phases.extend(self._build_dispatch_phases(
                    vacuum_entity_id=vacuum_entity_id, map_id=str(map_id),
                    managed_rooms=group_managed, queue_room_ids=group_ids,
                    strict_order=strict_order,
                ))
            elif step.get("type") == "charge_wait":
                phases.append({
                    "phase_type": "charge_wait",
                    "target_battery_percent": int(step.get("target_battery_percent", 100)),
                    "resolved_rooms": [], "queue_room_ids": [], "queue_rooms": [],
                    "payload": {}, "room_count": 0,
                })
            elif step.get("type") == "wait":
                phases.append({
                    "phase_type": "wait",
                    "wait_minutes": int(step.get("wait_minutes", 5)),
                    "resolved_rooms": [], "queue_room_ids": [], "queue_rooms": [],
                    "payload": {}, "room_count": 0,
                })
            elif step.get("type") == "zone":
                # A zone is a CLEAN action (not a pause): resolve its saved-zone ids to
                # dispatch rects now and carry them on the phase. Skipped if nothing
                # resolves (like an empty room_group). Brand count/size caps ride
                # dispatch_zone_clean at dispatch time.
                zone_ids = step.get("zone_ids") or []
                rects = self._manager._resolve_saved_zone_rects(
                    vacuum_entity_id=vacuum_entity_id, map_id=str(map_id),
                    zone_ids=list(zone_ids),
                )
                if not rects:
                    continue
                phases.append({
                    "phase_type": "zone",
                    "zone_ids": [str(z) for z in zone_ids],
                    "zones": rects,
                    "resolved_rooms": [], "queue_room_ids": [], "queue_rooms": [],
                    "payload": {}, "room_count": 0,
                })
        # charge_wait + wait are "break" phases (dock + hold). A break with no clean to
        # bracket is pointless -> drop leading/trailing breaks; collapse consecutive SAME-type
        # breaks (two charges -> last target; two waits -> last duration); mixed breaks kept.
        # RP-013a/INF-8: imported from step_types, not a local hand-copied tuple —
        # this vocabulary drifted (a missing "zone" was found and fixed twice in one
        # day on opposite sides of the stack; see that module's docstring).
        _BREAKS = DOCK_POLLED_PHASE_TYPES
        dropped: list[str] = []
        while phases and phases[0].get("phase_type") in _BREAKS:
            dropped.append(phases.pop(0).get("phase_type"))
        while phases and phases[-1].get("phase_type") in _BREAKS:
            dropped.append(phases.pop().get("phase_type"))
        if dropped:
            # Q17 (RP-021a clause 1): a break with nothing to bracket cannot be saved
            # today (normalize_run_profile_steps' validation arm refuses it), so
            # reaching this drop means a profile stored BEFORE that check existed —
            # normalize it loudly rather than silently, so the plan records what the
            # card showed but will never run.
            _LOGGER.info(
                "_build_steps_phases: normalized away %d leading/trailing break "
                "phase(s) with nothing to bracket: %s", len(dropped), dropped,
            )
        collapsed: list[dict[str, Any]] = []
        for p in phases:
            pt = p.get("phase_type")
            if pt in _BREAKS and collapsed and collapsed[-1].get("phase_type") == pt:
                collapsed[-1] = p  # consecutive same-type breaks -> keep the last
            else:
                collapsed.append(p)
        # A zone is a real clean phase, so a rooms+zone run (no charge/wait) must STAY
        # multi-phase — only collapse to one atomic clean when there is nothing but
        # room_group dispatch phases (no breaks AND no zones).
        # ISSUE #72 — AND MORE THAN ONE ROOM GROUP MUST SURVIVE THE COLLAPSE.
        #
        # Past both gates above, N room_group phases were still rebuilt into ONE atomic
        # dispatch whenever there was no break and no zone — which DISCARDS each group's
        # per-room settings overlay. That is the third and last place the sequence died,
        # and the one a patch that opens only the two gates would miss: it would look
        # right, pass, and still run flat.
        _room_group_phases = [
            p for p in collapsed if p.get("phase_type") not in _BREAKS
            and p.get("phase_type") != "zone"
        ]
        _no_breaks = not any(
            p.get("phase_type") in _BREAKS or p.get("phase_type") == "zone"
            for p in collapsed
        )
        if _room_group_phases and len(_room_group_phases) <= 1 and _no_breaks:
            # ONE SURVIVING GROUP IS KEPT, NOT REBUILT.
            #
            # Rebuilding passed `managed_rooms=effective_rooms` — the GLOBAL view —
            # which throws away the per-group overlay the loop above just merged and
            # re-protected. That is the same defect as #72 at N=1, and it is reachable:
            # a plan of one room group plus a zone that resolves to nothing drops the
            # zone and lands exactly here, silently losing that group's own settings.
            # The phase is already correct; there is nothing to rebuild it from that is
            # better than itself.
            result = _room_group_phases
        elif _no_breaks and not _room_group_phases:
            # NOTHING survived — every group was blocked or empty. Fall back to the
            # included rooms so the run is not silently empty.
            result = self._build_dispatch_phases(
                vacuum_entity_id=vacuum_entity_id, map_id=str(map_id),
                managed_rooms=effective_rooms,
                queue_room_ids=sorted(included_room_ids),
                strict_order=strict_order,
            )
        else:
            result = collapsed
        # Carry the drop note onto whichever result shape wins — the atomic-collapse
        # branch above rebuilds fresh phase dicts that would otherwise lose it.
        if dropped and result:
            result[0]["normalized_steps"] = dropped
        return result

    def _build_effective_start_plan(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        strict_order: bool = False,
        consume_pending_steps: bool = False,
        global_settings: dict[str, str] | None = None,
    ) -> dict[str, Any]:
        """Return the effective queue, payload, and preflight plan for a job start.

        This is the authoritative rule evaluation point for job start.  Blocker
        and modifier rules are evaluated here against live HA entity states
        immediately before the user confirms or the job fires.  Rules are not
        evaluated earlier because their conditions can change at any moment.

        The only other rule evaluation site is ``get_runtime_path_block_report``,
        which re-evaluates blocker rules mid-job as entity states change.
        """
        managed_rooms = self._manager._normalized_managed_rooms_with_automation(
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
        )
        selected_rooms = sorted(
            [
                room
                for room in managed_rooms.values()
                if isinstance(room, dict) and bool(room.get("enabled", False))
            ],
            key=lambda room: (int(room.get("order", 999)), str(room.get("name", ""))),
        )
        selected_room_ids = [int(room.get("room_id")) for room in selected_rooms]

        validation = self._manager._validate_room_access_graph(managed_rooms=managed_rooms)
        grants_map, requires_map = self._manager._build_room_access_views(managed_rooms=managed_rooms)

        preflight: dict[str, Any] = {
            "available": True,
            "blocked": False,
            "requires_confirmation": False,
            "confirm_token": None,
            "reason": "ready",
            "message": "Ready to start cleaning.",
            # A5-AG-2: declared on the base shape so every consumer sees the same
            # keys whether or not a refusal fired — an absent key and an empty one
            # read identically to a template but not to code.
            "reason_params": {},
            "blocking_rooms": [],
            "selected_room_ids": list(selected_room_ids),
            "included_room_ids": list(selected_room_ids),
            "blocked_room_ids": [],
            "selected_room_count": len(selected_room_ids),
            "included_room_count": len(selected_room_ids),
            "blocked_room_count": 0,
            "selected_expected_minutes": 0.0,
            "included_expected_minutes": 0.0,
            "blocked_expected_minutes": 0.0,
            "blocked_ratio_rooms": 0.0,
            "blocked_ratio_time": 0.0,
            "blocked_rooms": [],
            "modified_rooms": [],
            "warnings": [],
            "graph": {
                "valid": bool(validation.get("valid", True)),
                "issues": validation.get("issues", []),
                "grants_access_to": grants_map,
                "requires_access_from": requires_map,
            },
        }

        # A6-AGX-1: the DECISION lives in one place now
        # (AccessGraphManager.access_graph_block_code), so the documented
        # get_access_graph_health diagnostic can answer the same question this
        # gate answers. It could not before — a blank graph and a partial one
        # produce byte-identical health payloads while one allows every run and
        # the other refuses every run. Only the decision moved; the
        # reason -> message copy stays here, where the user-facing wording for
        # the start path belongs.
        _graph_block_reason = self._manager.access_graph_block_code(
            managed_rooms, validation
        )
        _graph_block_message: str | None = None

        # A5-AG-2: which rooms the refusal is ABOUT. The old sentence named none,
        # so on a map where a rebuild discovered one new room every Start was
        # refused with nothing to act on. `rooms` rides in reason_params as a
        # LIST (never pre-joined) so the card picks its own separator — same
        # contract as the access-graph issue params (A6-AGX-4).
        _graph_block_rooms = self._manager.access_graph_block_rooms(
            managed_rooms, validation
        )
        _graph_block_names = [room["name"] for room in _graph_block_rooms]

        if _graph_block_reason == "incomplete_access_graph":
            _graph_block_message = (
                "Room access is incomplete for "
                f"{', '.join(_graph_block_names)}. "
                "Complete their access links, or clear all access settings to "
                "allow basic runs."
                if _graph_block_names
                else (
                    "Room access graph is partially configured. "
                    "Complete it or clear all access settings to allow basic runs."
                )
            )
        elif _graph_block_reason == "access_graph_required_for_rules":
            _graph_block_message = (
                "Room rules require a complete access graph. "
                "Configure the dock room and room connections before using rules."
            )

        if _graph_block_reason:
            preflight.update(
                {
                    "blocked": True,
                    # PRE-3: the access graph itself is structurally invalid here —
                    # nothing is includable regardless of what got selected.
                    "available": False,
                    "reason": _graph_block_reason,
                    # A5-AG-2: `message` stays as the documented English response
                    # surface and as the card's last-resort fallback; the CARD
                    # renders reason + reason_params, so the refusal is finally
                    # translatable in the 18 shipped locales.
                    "reason_params": {
                        "rooms": _graph_block_names,
                        "room_ids": [room["room_id"] for room in _graph_block_rooms],
                    },
                    "blocking_rooms": _graph_block_rooms,
                    "message": _graph_block_message,
                    "warnings": [_graph_block_reason],
                }
            )
            self._update_room_rule_status_snapshot(
                vacuum_entity_id=vacuum_entity_id,
                map_id=str(map_id),
                managed_rooms=managed_rooms,
                selected_room_ids=selected_room_ids,
                included_room_ids=list(selected_room_ids),
                blocked_rooms=[],
                modified_rooms=[],
                preflight=preflight,
            )
            return {
                "managed_rooms": managed_rooms,
                "queue_state": build_queue_from_managed_rooms(
                    vacuum_entity_id=vacuum_entity_id,
                    map_id=str(map_id),
                    managed_rooms=managed_rooms,
                ),
                "payload_state": self._build_dispatch_phases(
                    vacuum_entity_id=vacuum_entity_id,
                    map_id=str(map_id),
                    managed_rooms=managed_rooms,
                    queue_room_ids=selected_room_ids,
                )[0],
                "preflight": preflight,
            }

        selected_room_id_set = set(selected_room_ids)
        all_rooms = [
            room
            for room in managed_rooms.values()
            if isinstance(room, dict)
        ]
        all_rooms_by_id = {
            int(room.get("room_id")): room
            for room in all_rooms
            if room.get("room_id") is not None
        }
        direct_blocked: dict[int, dict[str, Any]] = {}
        modifier_matches: dict[int, dict[str, Any]] = {}
        selected_rooms_by_id = {
            int(room.get("room_id")): room
            for room in selected_rooms
        }

        has_blocker_rules = any(
            rule.get("kind") == "blocker"
            for room in all_rooms
            for rule in room.get("rules", [])
            if isinstance(rule, dict)
        )
        has_access_graph = any(
            isinstance(room.get("grants_access_to"), list) and room.get("grants_access_to")
            for room in managed_rooms.values()
            if isinstance(room, dict)
        )
        if has_blocker_rules and not has_access_graph:
            preflight.update(
                {
                    "blocked": True,
                    # PRE-3: blocker rules exist with no access graph to evaluate
                    # them against — nothing is includable, same as the graph-
                    # block branch above.
                    "available": False,
                    "reason": "access_graph_required",
                    # A5-AG-2: sibling of the branch above — it names no room
                    # because none is at fault (the graph does not exist at all),
                    # but it carries the same SHAPE so the card has one contract
                    # to render rather than a special case per reason.
                    "reason_params": {"rooms": [], "room_ids": []},
                    "blocking_rooms": [],
                    "message": "Room blockers require a manual room access graph before they can be used.",
                    "warnings": ["access_graph_required"],
                }
            )
            self._update_room_rule_status_snapshot(
                vacuum_entity_id=vacuum_entity_id,
                map_id=str(map_id),
                managed_rooms=managed_rooms,
                selected_room_ids=selected_room_ids,
                included_room_ids=list(selected_room_ids),
                blocked_rooms=[],
                modified_rooms=[],
                preflight=preflight,
            )
            return {
                "managed_rooms": managed_rooms,
                "queue_state": build_queue_from_managed_rooms(
                    vacuum_entity_id=vacuum_entity_id,
                    map_id=str(map_id),
                    managed_rooms=managed_rooms,
                ),
                "payload_state": self._build_dispatch_phases(
                    vacuum_entity_id=vacuum_entity_id,
                    map_id=str(map_id),
                    managed_rooms=managed_rooms,
                    queue_room_ids=selected_room_ids,
                )[0],
                "preflight": preflight,
            }

        for room in all_rooms:
            room_id = int(room.get("room_id"))
            for rule in room.get("rules", []):
                if not isinstance(rule, dict) or not bool(rule.get("enabled", True)):
                    continue
                entity_id = str(rule.get("entity_id", "")).strip()
                if not entity_id:
                    continue
                if not self._manager._room_rule_matches(rule):
                    continue

                effect = rule.get("effect", {}) if isinstance(rule.get("effect"), dict) else {}
                if rule.get("kind") == "blocker":
                    direct_blocked.setdefault(
                        room_id,
                        self._build_blocked_room_entry(
                            room_id=room_id,
                            name=room.get("name"),
                            source="direct_rule",
                            reason=str(effect.get("reason") or rule.get("label") or entity_id).strip() or "rule_blocked",
                            triggered_rule_id=rule.get("id"),
                        ),
                    )
                    continue

                if room_id not in selected_room_id_set or rule.get("kind") != "modifier":
                    continue

                change_set = effect.get("changes", {}) if isinstance(effect.get("changes"), dict) else {}
                if room_id not in modifier_matches:
                    modifier_matches[room_id] = self._build_modified_room_entry(
                        room_id=room_id,
                        name=room.get("name"),
                    )
                modifier_matches[room_id]["changes"].update(change_set)
                modifier_matches[room_id]["triggered_rule_ids"].append(str(rule.get("id")))

        accessible_room_ids = {
            room_id
            for room_id in all_rooms_by_id
            if not requires_map.get(room_id)
        }
        accessible_room_ids -= set(direct_blocked)

        changed = True
        while changed:
            changed = False
            for room_id in all_rooms_by_id:
                if room_id in accessible_room_ids or room_id in direct_blocked:
                    continue
                parent_ids = list(requires_map.get(room_id, []))
                if parent_ids and any(parent_id in accessible_room_ids for parent_id in parent_ids):
                    accessible_room_ids.add(room_id)
                    changed = True

        blocked_rooms: list[dict[str, Any]] = []
        blocked_room_ids: list[int] = []

        for room_id in selected_room_ids:
            if room_id in direct_blocked:
                blocked_rooms.append(direct_blocked[room_id])
                blocked_room_ids.append(room_id)
                continue
            if room_id in accessible_room_ids:
                continue

            parent_ids = list(requires_map.get(room_id, []))
            blocked_by_room_id = next(
                (
                    parent_id
                    for parent_id in parent_ids
                    if parent_id not in accessible_room_ids or parent_id in direct_blocked
                ),
                parent_ids[0] if parent_ids else None,
            )
            blocked_rooms.append(
                self._build_blocked_room_entry(
                    room_id=room_id,
                    name=selected_rooms_by_id.get(room_id, {}).get("name"),
                    source="access_dependency",
                    reason="access_blocked",
                    blocked_by_room_id=blocked_by_room_id,
                    blocked_by_room_name=selected_rooms_by_id.get(blocked_by_room_id, {}).get("name")
                    if blocked_by_room_id is not None
                    else None,
                )
            )
            blocked_room_ids.append(room_id)

        included_room_ids = [room_id for room_id in selected_room_ids if room_id not in set(blocked_room_ids)]

        # ------------------------------------------------------------------
        # Pass 2 — rule fan-out expansion.
        #
        # A modifier rule may declare ``fan_out_room_ids: [..]`` to apply
        # its effect to additional rooms beyond the rule's owning room.
        # The spec (rule fan-out, locked 2026-05-28) defines:
        #
        #   - The rule's trigger condition is evaluated independently of
        #     whether the owning room is in the selection. If the user's
        #     "quiet mode" toggle is on, fan-out targets get quiet
        #     settings even if the source bedroom is excluded from this
        #     run.
        #   - Direct rules win per field. We merge with ``setdefault`` so
        #     a target room's own direct-rule fields are preserved; only
        #     fields the direct rules did NOT set get filled in by
        #     fan-out.
        #   - Among multiple fan-out sources hitting the same target,
        #     iterate source rules in ascending source-room-id order
        #     (deterministic; first-wins per field).
        #   - Targets not in the current selection are skipped (no point
        #     modifying a room that won't be cleaned).
        #   - Targets in ``blocked_room_ids`` are skipped (same — direct
        #     modifiers also skip blocked rooms).
        #   - Self-fan-out is silently ignored; user-facing UI prevents
        #     it from being authored, this is defense in depth.
        #
        # Reporting: when an entry is created purely by fan-out (no
        # direct rule contributed first), the entry is flagged
        # ``derived: True`` with ``source_*`` fields naming the rule and
        # source room. When a direct rule already populated the entry
        # before fan-out merges in, ``derived`` stays False — direct
        # wins the entry-level attribution.
        # ------------------------------------------------------------------
        selected_set = set(selected_room_ids)
        blocked_set = set(blocked_room_ids)

        for source_room_id in sorted(all_rooms_by_id.keys()):
            source_room = all_rooms_by_id[source_room_id]
            for rule in source_room.get("rules", []):
                if not isinstance(rule, dict) or not bool(rule.get("enabled", True)):
                    continue
                if rule.get("kind") != "modifier":
                    continue
                fan_out_raw = rule.get("fan_out_room_ids")
                if not isinstance(fan_out_raw, list) or not fan_out_raw:
                    continue
                entity_id = str(rule.get("entity_id", "")).strip()
                if not entity_id:
                    continue
                if not self._manager._room_rule_matches(rule):
                    continue

                effect = rule.get("effect", {}) if isinstance(rule.get("effect"), dict) else {}
                change_set = effect.get("changes", {}) if isinstance(effect.get("changes"), dict) else {}
                if not change_set:
                    continue

                rule_id = str(rule.get("id"))
                rule_name = rule.get("label") or entity_id
                source_name = source_room.get("name")

                for raw_target_id in fan_out_raw:
                    # Runtime filter — unknown / non-numeric IDs are
                    # silently dropped so stale references from before a
                    # room delete don't error out the planning pass.
                    try:
                        target_id = int(raw_target_id)
                    except (TypeError, ValueError):
                        continue
                    if target_id not in all_rooms_by_id:
                        continue
                    if target_id == source_room_id:
                        continue
                    if target_id not in selected_set:
                        continue
                    if target_id in blocked_set:
                        continue

                    target_room = all_rooms_by_id[target_id]
                    if target_id not in modifier_matches:
                        modifier_matches[target_id] = self._build_modified_room_entry(
                            room_id=target_id,
                            name=target_room.get("name"),
                            derived=True,
                            source_room_id=source_room_id,
                            source_room_name=source_name,
                            source_rule_id=rule_id,
                            source_rule_name=rule_name,
                        )

                    existing_changes = modifier_matches[target_id]["changes"]
                    for field_name, field_value in change_set.items():
                        existing_changes.setdefault(field_name, field_value)

                    triggered = modifier_matches[target_id]["triggered_rule_ids"]
                    if rule_id not in triggered:
                        triggered.append(rule_id)

        effective_rooms = {
            room_key: dict(room_data)
            for room_key, room_data in managed_rooms.items()
            if isinstance(room_data, dict)
        }

        next_order = 1
        modified_rooms: list[dict[str, Any]] = []
        for room_id in selected_room_ids:
            room_key = str(room_id)
            room_data = effective_rooms.get(room_key)
            if not isinstance(room_data, dict):
                continue
            if room_id in blocked_room_ids:
                effective_rooms[room_key] = {**room_data, "enabled": False}
                continue

            updates = {
                "enabled": True,
                "order": next_order,
            }
            next_order += 1
            modifier = modifier_matches.get(room_id)
            if modifier:
                updates.update(modifier.get("changes", {}))
            updated_room = self._manager.protected_room_config(
                {**room_data, **updates}, vacuum_entity_id=vacuum_entity_id)
            matched_profile = self._manager._match_profile_from_fields(
                updated_room, vacuum_entity_id=vacuum_entity_id
            )
            updated_room["profile_name"] = matched_profile if matched_profile else "custom"
            effective_rooms[room_key] = updated_room
            if modifier:
                modified_rooms.append(modifier)

        capabilities = self._manager.get_vacuum_capabilities(
            vacuum_entity_id=vacuum_entity_id,
            refresh=False,
        )
        queue_state = build_queue_from_managed_rooms(
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
            managed_rooms=effective_rooms,
        )
        # A run profile with a charge step stashes its ordered steps (start_run_profile);
        # materialize a multi-phase [clean, charge_wait, clean] job. Absent (normal room
        # dispatch) -> the single atomic phase as before. We only POP (consume) the stash
        # on the REAL dispatch; preflight callers (get_start_status, path-block report) PEEK,
        # so a preflight can't eat the stash before the dispatch builds its plan.
        _pending_map = (
            self._manager.data.get("_pending_run_steps", {})
            .get(vacuum_entity_id, {})
        )
        _run_steps = (
            _pending_map.pop(str(map_id), None)
            if consume_pending_steps
            else _pending_map.get(str(map_id))
        )
        # No applied-profile stash -> fall back to the LIVE QUEUE's own breaks (the
        # ad-hoc stepped queue). get_queue_steps is derived, not consumed, so a
        # preflight PEEK and the real dispatch agree. An explicit start_run_profile
        # stash takes precedence; the queue breaks only drive a plain Start.
        if not _run_steps:
            _queue_steps = self._manager.get_queue_steps(
                vacuum_entity_id=vacuum_entity_id, map_id=str(map_id)
            ).get("steps")
            # ISSUE #72 — and these were the two hand-spelled copies the vocabulary
            # module's own comment names. Both asked only about step TYPE, so a plan
            # that is "these rooms, then those rooms" never reached the stepped path.
            if _queue_steps and plan_is_sequenced(_queue_steps):
                _run_steps = _queue_steps
        if _run_steps and plan_is_sequenced(_run_steps):
            # A stepped run WITH STOPS is a deliberate sequence, so force strict order:
            # a path-optimizing brand (Roborock, honors_clean_order False) must then run
            # each group's rooms in the exact order shown instead of silently re-ordering
            # them inside one app_segment_clean. No-op for an order-honoring brand (Eufy):
            # _build_dispatch_phases folds effective_strict to False when honors_clean_order
            # is True, so Eufy stays byte-identical. Group boundaries (the stops) are already
            # enforced by the phase structure regardless; this only pins INTRA-group order.
            phases = self._build_steps_phases(
                vacuum_entity_id=vacuum_entity_id,
                map_id=str(map_id),
                effective_rooms=effective_rooms,
                included_room_ids=set(queue_state.get("queue_room_ids", []) or []),
                run_steps=_run_steps,
                strict_order=True,
            )
        else:
            phases = self._build_dispatch_phases(
                vacuum_entity_id=vacuum_entity_id,
                map_id=str(map_id),
                managed_rooms=effective_rooms,
                queue_room_ids=queue_state.get("queue_room_ids", []),
                strict_order=strict_order,
            )
        # In GLOBAL mode the per-room carpet downgrade is inert — see the method's own
        # docstring. Applied to BOTH builders above, so a plain run, a saved profile and
        # the vacuum-then-mop chip all get it from one place.
        phases = self._split_carpet_into_its_own_leg(
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
            phases=phases,
            effective_rooms=effective_rooms,
            global_settings=global_settings,
            strict_order=strict_order,
        )
        payload_state = phases[0]

        room_minutes_map = self._room_estimate_minutes_map(
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
        )
        selected_expected_minutes = round(
            sum(room_minutes_map.get(room_id, 0.0) for room_id in selected_room_ids),
            2,
        )
        blocked_expected_minutes = round(
            sum(room_minutes_map.get(room_id, 0.0) for room_id in blocked_room_ids),
            2,
        )
        included_expected_minutes = round(
            max(selected_expected_minutes - blocked_expected_minutes, 0.0),
            2,
        )

        blocked_ratio_rooms = (
            round(len(blocked_room_ids) / len(selected_room_ids), 4)
            if selected_room_ids
            else 0.0
        )
        blocked_ratio_time = (
            round(blocked_expected_minutes / selected_expected_minutes, 4)
            if selected_expected_minutes > 0
            else 0.0
        )

        requires_confirmation = bool(
            blocked_room_ids
            and (
                blocked_ratio_time >= 0.20
                or blocked_ratio_rooms >= 0.40
            )
        )
        confirm_token = (
            self._confirmation_token_for_preflight(
                vacuum_entity_id=vacuum_entity_id,
                map_id=str(map_id),
                selected_room_ids=selected_room_ids,
                included_room_ids=included_room_ids,
                blocked_room_ids=blocked_room_ids,
            )
            if requires_confirmation
            else None
        )

        message = "Ready to start cleaning."
        warnings: list[str] = []
        if blocked_room_ids:
            warnings.append("rooms_blocked")
            message = (
                f"{len(blocked_room_ids)} room(s) are blocked and will be skipped."
            )
        if requires_confirmation:
            message = (
                f"Start confirmation required: {round(blocked_ratio_time * 100)}% of expected job time "
                "will be removed by blockers."
            )

        # Carpet + water-tank caution: a tank-driven mop (Roborock S6) with no
        # auto-lift wet-drags its pad across whatever it drives over. If the tank
        # is physically attached AND an included room is carpet, the run will mop
        # that carpet regardless of the room's vacuum-only software setting.
        # Non-blocking advisory; only for brands that declare a tank sensor.
        mop_carpet_warning = self._mop_carpet_warning(
            vacuum_entity_id=vacuum_entity_id,
            effective_rooms=effective_rooms,
            included_room_ids=included_room_ids,
        )

        # Clean-order advisory: some brands don't honor the queue order — the
        # device path-optimizes (Roborock app_segment_clean) unless an order is
        # set in the vacuum's own app. For those, the card's order is advisory, so
        # surface that at run start. Non-blocking; only when 2+ rooms will run.
        # Suppressed when strict_order is active — order is then ENFORCED (the
        # sequenced per-room dispatch), so the advisory would contradict.
        order_advisory = (
            None if strict_order
            else self._order_advisory(
                vacuum_entity_id=vacuum_entity_id,
                included_room_ids=included_room_ids,
            )
        )

        # PRE-3: available=False when the plan is genuinely blocked with zero
        # includable rooms — some rooms were selected, every one of them ended
        # up blocked, and nothing is left to run. Selecting zero rooms in the
        # first place is a different ("nothing to do") state, not a block.
        _genuinely_blocked_empty = bool(blocked_room_ids) and not included_room_ids
        preflight.update(
            {
                "available": not _genuinely_blocked_empty,
                "requires_confirmation": requires_confirmation,
                "confirm_token": confirm_token,
                "reason": "confirmation_required" if requires_confirmation else ("rooms_blocked" if blocked_room_ids else "ready"),
                "message": message,
                "selected_room_ids": selected_room_ids,
                "included_room_ids": included_room_ids,
                "blocked_room_ids": blocked_room_ids,
                "selected_room_count": len(selected_room_ids),
                "included_room_count": len(included_room_ids),
                "blocked_room_count": len(blocked_room_ids),
                "selected_expected_minutes": selected_expected_minutes,
                "included_expected_minutes": included_expected_minutes,
                "blocked_expected_minutes": blocked_expected_minutes,
                "blocked_ratio_rooms": blocked_ratio_rooms,
                "blocked_ratio_time": blocked_ratio_time,
                "blocked_rooms": blocked_rooms,
                "modified_rooms": modified_rooms,
                "warnings": warnings,
                "mop_carpet_warning": mop_carpet_warning,
                "order_advisory": order_advisory,
            }
        )
        self._update_room_rule_status_snapshot(
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
            managed_rooms=managed_rooms,
            selected_room_ids=selected_room_ids,
            included_room_ids=included_room_ids,
            blocked_rooms=blocked_rooms,
            modified_rooms=modified_rooms,
            preflight=preflight,
        )

        return {
            "managed_rooms": managed_rooms,
            "effective_rooms": effective_rooms,
            "queue_state": queue_state,
            "payload_state": payload_state,
            "phases": phases,
            "preflight": preflight,
        }

    def get_runtime_path_block_report(
        self,
        *,
        vacuum_entity_id: str,
        map_id: str,
        trigger_entity_id: str | None = None,
        trigger_entity_state: Any = None,
    ) -> dict[str, Any] | None:
        """Return a runtime path-block report for one active job, if relevant.

        Re-evaluates blocker rules mid-job as entity states change. This is the
        sibling rule-evaluation site to ``_build_effective_start_plan`` (which
        runs at job start). Returns None when nothing actionable changed
        (deduped by a per-job signature) so the caller only fires events on a
        genuine new block.
        """
        active_job = self._manager._normalize_active_job(
            self._manager.get_active_job(vacuum_entity_id=vacuum_entity_id, map_id=map_id)
        )
        if active_job.get("status") not in {"started", "paused"}:
            return None

        managed_rooms = self._manager._normalized_managed_rooms_with_automation(
            vacuum_entity_id=vacuum_entity_id,
            map_id=str(map_id),
        )
        validation = self._manager._validate_room_access_graph(managed_rooms=managed_rooms)
        if self._manager._structural_access_graph_issues(validation):
            return None

        queue_room_ids = [
            _safe_int(room_id, -1)
            for room_id in active_job.get("queue_room_ids", [])
            if _safe_int(room_id, -1) > 0
        ]
        if not queue_room_ids:
            return None

        completed_room_ids = {
            _safe_int(room_id, -1)
            for room_id in active_job.get("completed_room_ids", [])
            if _safe_int(room_id, -1) > 0
        }
        remaining_room_ids = [
            room_id for room_id in queue_room_ids if room_id not in completed_room_ids
        ]
        if not remaining_room_ids:
            active_job.pop("last_path_block_signature", None)
            return None

        grants_map, requires_map = self._manager._build_room_access_views(
            managed_rooms=managed_rooms
        )
        # A6-PP-EST-BLK-1 / A5-AG-1. Reachability is a property of the ACCESS
        # GRAPH, not of the queue. This report used to evaluate rules, seed and
        # walk over `queue_room_ids` only — three places where "the queue" stood
        # in for "the graph" — so any queued room whose access parent was not
        # ALSO queued had its parent list filtered to empty, never became
        # reachable, and was reported access_blocked. A normal partial run (clean
        # the bedroom, not the entryway the dock sits in) therefore turned the
        # first blocker-entity state change into a spurious block on EVERY
        # remaining room, which the caller can escalate to a cancel.
        #
        # The robot drives THROUGH rooms it is not cleaning, so a non-queued room
        # both grants access and can itself be blocked. `_build_effective_start_plan`
        # already walks it this way and is the reference; only MODIFIERS are
        # selection-scoped there (:1199), never blockers. Reporting stays scoped
        # to remaining queue rooms — it is the walk that widens, not the output.
        all_room_ids = [
            rid for rid in (_safe_int(key, -1) for key in managed_rooms)
            if rid > 0
        ]

        direct_blocked: dict[int, dict[str, Any]] = {}
        room_names: dict[int, str] = {}
        triggered_rule_ids: list[str] = []
        blocker_rules_present = False
        indeterminate_rules: list[dict[str, Any]] = []   # RP-008 diagnostics

        for room_id in all_room_ids:
            room = managed_rooms.get(str(room_id), {})
            if not isinstance(room, dict):
                continue
            room_names[room_id] = (
                str(room.get("name", f"Room {room_id}")).strip() or f"Room {room_id}"
            )
            for rule in room.get("rules", []):
                if not isinstance(rule, dict) or not bool(rule.get("enabled", True)):
                    continue
                if str(rule.get("kind", "")).strip().lower() != "blocker":
                    continue
                blocker_rules_present = True
                entity_id = str(rule.get("entity_id", "")).strip()
                if not entity_id:
                    continue
                # RP-008 step 2: INDETERMINATE (sensor dropout / entity absent) is
                # HOLD-PREVIOUS — this evaluation neither blocks nor clears on it.
                # A currently-blocked run stays blocked (the pause already taken
                # persists; nothing here auto-resumes), a clear room stays clear
                # (no new entry -> no new pause/cancel). Rationale pinned:
                # treat-as-unmatched would UNPAUSE a genuinely-blocked run on
                # dropout; treat-as-matched is GUARD-1's bug inverted.
                _matched, _known = self._manager.access_graph._room_rule_matches_known(rule)
                if not _known:
                    indeterminate_rules.append({
                        "rule_id": str(rule.get("id", "")).strip() or None,
                        "entity_id": entity_id,
                        "room_id": room_id,
                    })
                    continue
                if not _matched:
                    continue

                effect = (
                    rule.get("effect", {})
                    if isinstance(rule.get("effect"), dict)
                    else {}
                )
                direct_blocked.setdefault(
                    room_id,
                    self._build_blocked_room_entry(
                        room_id=room_id,
                        name=room_names[room_id],
                        source="direct_rule",
                        reason=str(
                            effect.get("reason") or rule.get("label") or entity_id
                        ).strip() or "rule_blocked",
                        triggered_rule_id=str(rule.get("id", "")).strip() or None,
                        trigger_entity_id=entity_id,
                    ),
                )
                if str(rule.get("id", "")).strip():
                    triggered_rule_ids.append(str(rule.get("id")).strip())

        if blocker_rules_present and not any(
            isinstance(room.get("grants_access_to"), list) and room.get("grants_access_to")
            for room in managed_rooms.values()
            if isinstance(room, dict)
        ):
            return None

        accessible_room_ids = {
            room_id
            for room_id in all_room_ids
            if not requires_map.get(room_id)
        }
        accessible_room_ids -= set(direct_blocked)

        changed = True
        while changed:
            changed = False
            for room_id in all_room_ids:
                if room_id in accessible_room_ids or room_id in direct_blocked:
                    continue
                parent_ids = list(requires_map.get(room_id, []))
                if parent_ids and any(
                    parent_id in accessible_room_ids for parent_id in parent_ids
                ):
                    accessible_room_ids.add(room_id)
                    changed = True

        affected_remaining_rooms: list[dict[str, Any]] = []
        directly_blocked_remaining_room_ids: list[int] = []
        indirectly_blocked_remaining_room_ids: list[int] = []
        for room_id in remaining_room_ids:
            if room_id in direct_blocked:
                affected_remaining_rooms.append(dict(direct_blocked[room_id]))
                directly_blocked_remaining_room_ids.append(room_id)
                continue
            if room_id in accessible_room_ids:
                continue

            # Mirrors preflight (:1240-1248): name the parent that is ACTUALLY
            # unreachable where there is one, falling back to the first. Naming a
            # merely-unqueued parent as the blocker is what made the old report
            # read as "the entryway is blocking you" for a run that simply did
            # not include the entryway.
            #
            # NOTE this list holds 0 or 1 entries in practice: two inbound edges
            # raise `multiple_inbound`, which _structural_access_graph_issues
            # treats as illegal, and this method returns None above on any
            # structural issue. The any()/next() shapes are DEFENSIVE, not a
            # multi-parent model — do not read them as one.
            parent_ids = list(requires_map.get(room_id, []))
            blocked_by_room_id = next(
                (
                    parent_id
                    for parent_id in parent_ids
                    if parent_id not in accessible_room_ids
                    or parent_id in direct_blocked
                ),
                parent_ids[0] if parent_ids else None,
            )
            affected_remaining_rooms.append(
                {
                    "room_id": room_id,
                    "name": room_names.get(room_id, f"Room {room_id}"),
                    "source": "access_dependency",
                    "reason": "access_blocked",
                    "triggered_rule_id": None,
                    "trigger_entity_id": trigger_entity_id,
                    "blocked_by_room_id": blocked_by_room_id,
                    "blocked_by_room_name": (
                        room_names.get(blocked_by_room_id, f"Room {blocked_by_room_id}")
                        if blocked_by_room_id is not None
                        else None
                    ),
                }
            )
            indirectly_blocked_remaining_room_ids.append(room_id)

        if not affected_remaining_rooms:
            active_job.pop("last_path_block_signature", None)
            self._manager.data.setdefault("active_jobs", {}).setdefault(
                vacuum_entity_id, {}
            )[str(map_id)] = active_job
            return None

        signature = hashlib.sha1(
            "|".join(
                [
                    str(trigger_entity_id or ""),
                    str(trigger_entity_state or ""),
                    ",".join(str(room["room_id"]) for room in affected_remaining_rooms),
                    ",".join(sorted(triggered_rule_ids)),
                ]
            ).encode("utf-8")
        ).hexdigest()[:16]
        if str(active_job.get("last_path_block_signature", "")).strip() == signature:
            return None

        active_job["last_path_block_signature"] = signature
        self._manager.data.setdefault("active_jobs", {}).setdefault(
            vacuum_entity_id, {}
        )[str(map_id)] = active_job

        return {
            "vacuum_entity_id": vacuum_entity_id,
            "map_id": str(map_id),
            "job_id": active_job.get("job_id"),
            "trigger_entity_id": trigger_entity_id,
            "trigger_entity_state": trigger_entity_state,
            "indeterminate_rules": indeterminate_rules,
            "affected_remaining_room_ids": [
                str(item["room_id"]) for item in affected_remaining_rooms
            ],
            "affected_remaining_room_names": [
                str(item.get("name") or f"Room {item['room_id']}")
                for item in affected_remaining_rooms
            ],
            "directly_blocked_room_ids": [
                str(room_id) for room_id in directly_blocked_remaining_room_ids
            ],
            "indirectly_blocked_room_ids": [
                str(room_id) for room_id in indirectly_blocked_remaining_room_ids
            ],
            "remaining_room_ids": [str(room_id) for room_id in remaining_room_ids],
            "reason_codes": sorted(
                {
                    str(item.get("reason") or "").strip()
                    for item in affected_remaining_rooms
                    if str(item.get("reason") or "").strip()
                }
            ),
            "affected_rooms": affected_remaining_rooms,
            "requires_attention": True,
            "event_scope": "active_job_path_blocked",
        }
