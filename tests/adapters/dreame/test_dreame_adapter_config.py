"""Dreame adapter config-shape assertions — the wires that route the brand's NATIVE
current-room signal to the subsystems that must consume it.

Dreame publishes the live room directly on ``sensor.<id>_current_room`` (the
``active_cleaning_target`` entity). Three consumers must ride that ONE signal, and each
was a declared-but-unwired gap at some point:

  * the map current-room HIGHLIGHT (``room_attribution.source: native_current_room`` +
    the coordinator injection — see tests/unit/test_current_room_resolve.py),
  * the pose sampler's attribution, and
  * the room ROLLOVER that writes ``completed_rooms``.

[DAC-1] native_transition_source is declared True -> rollover follows the native signal,
        NOT Eufy's counter_plateau. BITE: drop it and the rollover falls back to
        counter_plateau, which mis-attributes the whole run's area to the first room and
        drops the LAST room ("Not reached"), the live-observed failure this fixes.
[DAC-2] room_attribution.source is native_current_room (the highlight + attribution wire).
[DAC-3] the two wires agree — a brand that declares the native attribution source but not
        the native rollover would split its signal across subsystems (the drift these guard).
[DAC-4] the counter tool is DROPPED for the finalize: job_segmenter declares noop +
        finalize_source=native_current_room (per-room timings cut at the native boundaries).
[DAC-5] brand_facts exposes native_finalize=True — the flag the finalize actually reads.
[DAC-6] "no_error" is a not-error sentinel, so the error tracker does not read the clear as a
        fresh fault (the live phantom-second-error); a real fault ("brush") still latches.
[DAC-7] a Dreame fault names itself from the error-entity STATE slug -> fault.dreame.<slug>
        (the harvested locale keys), + a "robot" default source; sentinels yield no key.
[DAC-8] external (app-started) capture vocab: active_run_task_states carries the live clean,
        and external_mid_run_statuses holds the grace-finalize open through a station cycle.
[DAC-9] external_run.queue_from_active_segments is declared, so the app-run finalizer reads the
        device's own queue snapshot (active_segments) as ground truth for queued/not-reached.
[DAC-10] the PER-ROOM clean_mode axis is exactly THREE wide on every surface that carries it.
        The device has a FOURTH mode (mopping_after_sweeping) and it is GLOBAL-ONLY by
        construction, so a fourth per-room entry would be a value the segment wire cannot
        take. BITE: add one, anywhere in the three surfaces, and this goes red.
[DAC-11] the ZONE panel's GLOBAL mode list is FOUR wide and carries vacuum_then_mop ->
        mopping_after_sweeping, the device sequencing a vacuum pass then a mop pass in
        ONE run. Also pins the SAFETY property the token's spelling buys (it folds to
        vacuum_mop, so may_wet_floor is True) and the i18n keys, which nothing else
        covers -- AVK-1 walks the EUFY alias maps only.
[DAC-12] zone.global_precall and dispatch.global_settings are the SAME OBJECT, and the
        schema declares the latter. The axes belong to the DEVICE, so one spec serves
        both; only the behaviour differs (a zone flips the gate, a run follows it).
        BITE: copy the dict instead of sharing it, or drop the dispatch declaration.
"""

from __future__ import annotations

import pytest

from custom_components.eufy_vacuum.adapters.dreame.adapter import (
    register_dreame_adapter_for_vacuum,
)
from custom_components.eufy_vacuum.adapters.registry import get_adapter_config

_DVAC = "vacuum.robin_cfg"


@pytest.fixture
def dreame_config(hass):
    register_dreame_adapter_for_vacuum(hass, _DVAC)
    return get_adapter_config(_DVAC)


def test_native_transition_source_declared(dreame_config):
    """[DAC-1] the native rollover path is enabled for Dreame."""
    lt = dreame_config.get("live_transition") or {}
    assert lt.get("native_transition_source") is True
    assert lt.get("enabled") is True


def test_room_attribution_is_native(dreame_config):
    """[DAC-2] attribution + highlight both key off the native current-room entity."""
    assert (dreame_config.get("room_attribution") or {}).get("source") == "native_current_room"


def test_rollover_and_attribution_agree(dreame_config):
    """[DAC-3] declaring the native attribution source WITHOUT the native rollover would
    leave the rollover on counter_plateau — the exact split this fixes. Assert both, together."""
    native_attr = (dreame_config.get("room_attribution") or {}).get("source") == "native_current_room"
    native_roll = (dreame_config.get("live_transition") or {}).get("native_transition_source") is True
    assert native_attr and native_roll


def test_counter_tool_dropped_for_finalize(dreame_config):
    """[DAC-4] the eufy counter segmenter is dropped for Dreame's finalize — it returns one
    segment for Dreame's cumulative counters + sub-30s transits (whole run -> first room, last
    room "Not reached"). noop + finalize_source route the atomic per-room timings through the
    native current_room boundaries instead. BITE: restore engine=counter_plateau_v1 -> red."""
    js = dreame_config.get("job_segmenter") or {}
    assert js.get("engine") == "noop_job_fallback"
    assert js.get("finalize_source") == "native_current_room"


def test_brand_facts_exposes_native_finalize(dreame_config):
    """[DAC-5] brand_facts.native_finalize is the flag learning/history_store reads to pick the
    native builder over the counter path. Drop finalize_source and this + the finalize go red."""
    from custom_components.eufy_vacuum.learning.brand_facts import brand_facts_for

    assert brand_facts_for(_DVAC).native_finalize is True


def test_no_error_is_a_sentinel_no_phantom_latch(dreame_config):
    """[DAC-6] "no_error" (dreame_vacuum's ERROR_NO_ERROR clear value) is declared a not-error
    sentinel, so the error tracker fires on the fault RISE but NOT on the clear. Observed live:
    without it, one brush jam recorded TWO faults — the rise AND the clear-to-"no_error" (which
    read as a fresh error). A real fault slug ("brush") still latches. BITE: drop "no_error"
    from not_error_sentinels and the "no_error" assert flips True — the phantom is back."""
    from custom_components.eufy_vacuum.core.error_tracker import (
        _get_not_error_set,
        _is_error_value,
    )

    sentinels = _get_not_error_set(_DVAC)
    assert "no_error" in sentinels
    assert _is_error_value("no_error", not_error=sentinels) is False  # the clear — no phantom
    assert _is_error_value("brush", not_error=sentinels) is True      # a real fault still latches


def test_slug_faults_name_themselves_from_state(dreame_config):
    """[DAC-7] Dreame's fault is the error-entity STATE slug (dreame_vacuum's ERROR_* value), not
    a numeric code, so the fault names itself fault.dreame.<slug> — the harvested locale keys. A
    sentinel/empty state yields no key. Source defaults to "robot" (component-side faults). BITE:
    drop fault_label_from_message and the "brush" assert returns None; drop default_error_source
    and the source assert flips to None."""
    from custom_components.eufy_vacuum.core.error_tracker import (
        default_error_source,
        error_label_key_from_message,
    )

    assert error_label_key_from_message(_DVAC, "brush") == "fault.dreame.brush"
    assert error_label_key_from_message(_DVAC, "side_brush") == "fault.dreame.side_brush"
    assert error_label_key_from_message(_DVAC, "no_error") is None  # sentinel -> no key
    assert error_label_key_from_message(_DVAC, "") is None
    assert default_error_source(_DVAC) == "robot"


def test_external_run_task_status_vocab(dreame_config):
    """[DAC-8] External (app-started) capture rides the generic detection + native attribution;
    the Dreame-specific wiring is the task_status vocab. active_run_task_states carries the live
    clean (so the pose sampler doesn't null a cleaning tick as parked); external_mid_run_statuses
    holds the grace-finalize open through a mid-run station cycle (mop wash / dock) so it doesn't
    end the capture early. BITE: drop external_mid_run_statuses and mid_run_statuses goes empty."""
    from custom_components.eufy_vacuum.learning.brand_facts import brand_facts_for

    active = set((dreame_config.get("vocabulary") or {}).get("active_run_task_states") or [])
    assert {"room_cleaning", "cleaning"} <= active
    mid = brand_facts_for(_DVAC).mid_run_statuses
    assert {"station_cleaning", "returning_to_install_mop"} <= mid


def test_external_queue_from_active_segments_declared(dreame_config):
    """[DAC-9] the app-run finalizer reads the device's own queue snapshot (active_segments) as
    the GROUND TRUTH for the external record — which rooms were selected + the tap order — rather
    than inferring only the cleaned set from swept area. BITE: drop the flag and the finalizer
    reverts to pose-only (no queued_room_ids / not_reached on the record)."""
    assert (dreame_config.get("external_run") or {}).get("queue_from_active_segments") is True


def test_per_room_clean_mode_axis_is_three_wide(dreame_config):
    """[DAC-10] The per-room cleaning-mode axis carries exactly vacuum / mop / vacuum_mop, on
    every surface, and NEVER the device's fourth mode.

    WHY THIS EXISTS, AND WHY IT IS NOT AN ARBITRARY COUNT. The device really does have a
    fourth cleaning mode -- ``DreameVacuumCleaningMode.MOPPING_AFTER_SWEEPING = 3``, which
    robin declares live (``vacuum.robin.cleaning_mode_list`` carries "Mopping after
    sweeping"). So "the map is missing a mode" is the obvious-looking and WRONG conclusion
    a completeness sweep reaches, and nothing in the suite used to contradict it.

    It is global-only BY CONSTRUCTION, not by model. The integration rebuilds
    ``segment_cleaning_mode_list`` from all four codes and then pops mop-after-sweep with
    NO capability guard (``dreame/device.py:797``), where the GLOBAL ``cleaning_mode_list``
    pops it only when ``not capability.mopping_after_sweeping`` (``:735``). The per-room
    wire therefore has no slot for a fourth value on any Dreame, ever; the fourth mode is
    reachable only through the global select, behind the customized-cleaning flip.

    BITE: add ``mopping_after_sweeping`` (or any fourth value) to CLEAN_MODE_OPTIONS or to
    CLEAN_MODE_VALUE_MAP and this fails, naming the surface. Ablated 2026-12-29.
    """
    from custom_components.eufy_vacuum.adapters.dreame import vocabulary

    CANON = ["vacuum", "mop", "vacuum_mop"]

    # 1. the declared per-room vocabulary the card renders
    vocab_opts = (dreame_config.get("vocabulary") or {}).get("clean_mode_options") or []
    assert [o["value"] for o in vocab_opts] == CANON

    # 2. the canonical -> device-word map used at dispatch
    assert sorted(vocabulary.CLEAN_MODE_VALUE_MAP) == sorted(CANON)
    assert "mopping_after_sweeping" not in set(vocabulary.CLEAN_MODE_VALUE_MAP.values())

    # 3. the settings_write column that actually reaches the segment wire
    sw_fields = ((dreame_config.get("dispatch") or {}).get("settings_write") or {}).get("fields") or []
    mode_field = next(f for f in sw_fields if f.get("canonical") == "clean_mode")
    assert mode_field["wire"] == "cleaning_mode"
    assert sorted(mode_field["value_map"]) == sorted(CANON), (
        "the segment wire's value_map grew a mode the per-room list cannot carry"
    )


def test_zone_global_mode_offers_the_fourth_mode(dreame_config):
    """[DAC-11] The zone panel drives the GLOBAL cleaning-mode select, which is four wide.

    A zone has no rooms, so its settings can only be the device's GLOBALS -- which is what
    zone.global_precall exists for: it flips the customized-cleaning gate off, sets them,
    reads them back, runs the bare zone and restores. The global select carries a mode the
    segment wire cannot: MOPPING_AFTER_SWEEPING, one run in which the robot vacuums
    everything and then mops it. This panel offered only the three-wide per-room list, so
    that mode was unreachable from Vacuum Agent on a robot that has it.

    THREE THINGS ARE PINNED HERE, and the second is the one that matters most.
    """
    from custom_components.eufy_vacuum.adapters.dreame import vocabulary
    from custom_components.eufy_vacuum.profiles.room_profiles import (
        canonical_clean_mode, is_mop_clean_mode, may_wet_floor,
    )

    mode = next(
        s for s in (dreame_config["zone"]["global_precall"]["settings"]) if s["key"] == "mode"
    )
    values = [o["value"] for o in mode["options"]]

    # 1. FOUR wide, and a SUPERSET of the per-room three -- not a replacement for them.
    assert values == ["vacuum", "mop", "vacuum_mop", "vacuum_then_mop"]
    per_room = [o["value"] for o in vocabulary.CLEAN_MODE_OPTIONS]
    assert per_room == ["vacuum", "mop", "vacuum_mop"], "DAC-10's list must stay three wide"
    assert mode["value_map"]["vacuum_then_mop"] == "mopping_after_sweeping"

    # 2. THE SAFETY PROPERTY. canonical_clean_mode folds any phrasing carrying BOTH verbs
    #    to vacuum_mop, and that fold is the only reason the water accounting, the carpet
    #    downgrade and the mixed-batch safest-water choice treat this as a wet mode. The
    #    counterexamples are the point: a shorter token silently answers the wrong thing,
    #    and nothing downstream would report it.
    assert canonical_clean_mode("vacuum_then_mop") == "vacuum_mop"
    assert is_mop_clean_mode("vacuum_then_mop") is True
    assert may_wet_floor("vacuum_then_mop") is True
    assert is_mop_clean_mode("mop_after_vac") is False, (
        "the abbreviation breaks the both-verbs fold -- do not rename the token to this"
    )
    assert may_wet_floor("sequential") is False, (
        "a name carrying neither verb is a mop run the framework believes is dry"
    )

    # 3. THE i18n KEYS. The card renders this option through tVocab('clean_mode', value),
    #    which falls back to the adapter's ENGLISH label when unkeyed -- silently, in all
    #    18 languages. AVK-1 only walks the Eufy alias maps, so nothing else covers this.
    import json
    import pathlib
    import re

    repo = pathlib.Path(__file__).resolve().parents[3]
    en = (repo / "src" / "i18n" / "en.js").read_text(encoding="utf-8")
    assert re.search(r'"vocab\.clean_mode\.vacuum_then_mop"\s*:\s*"[^"]+"', en), (
        "no en.js key -- the picker would show the adapter's raw English label"
    )
    packs = sorted((repo / "custom_components" / "eufy_vacuum" / "frontend" / "locales").glob("*.json"))
    checked = 0
    for path in packs:
        data = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(data, dict) or "clean_mode" not in (data.get("vocab") or {}):
            continue  # index.json is a list; en.reference.jsonc is generated
        words = data["vocab"]["clean_mode"]
        assert words.get("vacuum_then_mop"), f"{path.name} has no vacuum_then_mop"
        assert words["vacuum_then_mop"] != words["vacuum_mop"], (
            f"{path.name} renders 'vacuum then mop' identically to 'vacuum and mop' -- they "
            "are different cleaning behaviours and the picker must let a user tell them apart"
        )
        checked += 1
    assert checked == 17, f"expected 17 translated packs, checked {checked}"


def test_global_settings_spec_has_one_owner(dreame_config):
    """[DAC-12] One spec, two consumers, declared in the schema.

    `switch.customized_cleaning` is the device's MODE SELECTOR and the modes are mutually
    exclusive, so the GLOBAL axes are a property of the device rather than of what is being
    cleaned. A zone reads them because it has no rooms and can only ever be a global clean;
    a room or phased run reads them when the owner has put the device in global mode. Two
    copies of that list would drift the way a copied vocabulary always does -- and the
    drift would be invisible, because each surface would keep working on its own copy.

    What differs between the two is BEHAVIOUR, and that lives in code: the zone FLIPS the
    gate off and restores at completion; a run FOLLOWS the gate.
    """
    from custom_components.eufy_vacuum.adapters.dreame import vocabulary

    zone_spec = dreame_config["zone"]["global_precall"]
    run_spec = dreame_config["dispatch"]["global_settings"]

    # The SAME object, not merely equal -- equality would pass on the day someone copies it.
    assert zone_spec is run_spec
    assert zone_spec is vocabulary.GLOBAL_SETTINGS
    assert zone_spec["gate_switch_suffix"] == "customized_cleaning"
    assert [s["key"] for s in zone_spec["settings"]] == ["mode", "suction", "route", "water"]

    # Every axis names a GLOBAL entity, never a per-room one: a `room_` suffix here would
    # aim the apply at an entity that goes unavailable in exactly the mode this runs in.
    for s in zone_spec["settings"]:
        assert "room_" not in s["entity_suffix"], s

    # The schema must DECLARE it. An undeclared key is absent from ADAPTER-CONFIG.generated
    # and from every contract walk -- which is how global_precall itself went undocumented
    # (it lives inside zone's explicitly opaque interior).
    from custom_components.eufy_vacuum.adapters.config_schema import ADAPTER_CONFIG_SCHEMA

    dispatch_fields = ADAPTER_CONFIG_SCHEMA["dispatch"]["fields"]
    assert "global_settings" in dispatch_fields
    assert dispatch_fields["global_settings"]["required"] is False
