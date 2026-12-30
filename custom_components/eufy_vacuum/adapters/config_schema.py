"""
Adapter configuration schema for the ha_vacuum_manager framework.

Defines the canonical shape of the per-vacuum adapter config dict that
both the code adapter path and the config adapter path must produce.

The schema is the contract between:
  - Adapter authors (who produce it)
  - The framework runtime (which consumes it)
  - The UI config flow (which will generate it in a future pass)

Every field is documented with:
  - What it controls in the framework
  - Whether it is required or optional
  - What the framework does when it is absent (graceful degradation)

Two paths produce this schema:
  - Code adapter: registers at startup via register_adapter_config()
  - Config adapter: written by the UI config flow to storage

The framework reads from the adapter registry regardless of which path
populated it. See adapters/registry.py.
"""

from __future__ import annotations

from typing import Any

ADAPTER_CONFIG_SCHEMA: dict[str, dict] = {

    # === IDENTITY =========================================================

    "adapter_id": {
        "type": "str",
        "required": True,
        "description": (
            "Unique identifier for this adapter. Used for logging and "
            "disambiguation when multiple adapters are registered. "
            "Example: 'eufy_x10_pro_omni'"
        ),
    },

    "source": {
        "type": "str",
        "required": True,
        "values": ["code", "config"],
        "description": (
            "How this adapter config was produced. 'code' = registered by "
            "a code adapter at startup. 'config' = written to storage by the "
            "UI/service adapter-config path (save_adapter_config). "
            "⚠ was: \"The framework treats both identically at runtime.\" — false "
            "at the one boundary where `source` is the whole point. registry.py "
            "branches on this exact value at registration (RP-033/RF-32, anchor "
            "INYA5T84): when _validate_adapter returns any issue a 'config' config "
            "HARD-RAISES ServiceValidationError, while a 'code' config carrying the "
            "identical issues only logs warnings and registers. Everything "
            "DOWNSTREAM does treat them identically — nothing else in the tree "
            "branches on this key — so the asymmetry is registration severity and "
            "nothing more. Do not expect a stored config to get away with an "
            "omission the shipped code adapters do."
        ),
    },

    "display_name": {
        "type": "str",
        "required": False,
        "description": "Human-readable name shown in the UI and logs.",
    },

    "brand": {
        "type": "str",
        "required": False,
        "description": (
            "Short brand/app name the card uses in copy — e.g. \"Eufy\" "
            "renders \"Clean from the Eufy app\" in the External Jobs empty "
            "state. The card falls back to generic phrasing when absent."
        ),
    },

    # === ENTITIES =========================================================
    # Full entity IDs for each companion sensor/entity the framework reads.
    # All are optional — absent entities degrade the corresponding feature.

    "entities": {
        "type": "dict",
        "required": True,
        "description": "Full HA entity IDs for companion entities.",
        "fields": {
            # --- shipped before they were declared (see the block comment at the
            # bottom of this file); types read from the adapters, all optional
            # because neither brand ships the full set. ---
            "job_active": {
                "type": "str",
                "required": False,
                "description": (
                    "Binary sensor that is on while a job runs. Roborock only. Drives "
                    "completion.require_job_active_clear — the brand's terminal signal."
                ),
            },
            "mop_active": {
                "type": "str",
                "required": False,
                "description": "Binary sensor reporting the mop is attached/active. Roborock only.",
            },
            "mop_intensity": {
                "type": "str",
                "required": False,
                "description": (
                    "Device-GLOBAL mop/water intensity select. Declared as a ROLE so the "
                    "entity rescue can reach it and a user can override it; the mop "
                    "global_pre_call names it via service.target_role rather than freezing "
                    "an id, because pre-calls are built BEFORE the rescue runs and a frozen "
                    "id stays wrong on a localized install (issue #51). Roborock only."
                ),
            },
            "mop_mode": {
                "type": "str",
                "required": False,
                "description": (
                    "Device-GLOBAL mop ROUTE select — the pass-density axis the framework "
                    "carries as the per-room `path_type` field (Roborock: standard / deep / "
                    "deep_plus). Declared as a ROLE for the same reason mop_intensity above "
                    "is: the route global_pre_call names it via service.target_role, and a "
                    "frozen id is wrong on every non-English install — both reports came "
                    "from localized boxes (`select.s7_modo_mopa`). Issue #66. Roborock only."
                ),
            },
            "dock_firmware_version": {
                "type": "str",
                "required": False,
                "description": "Dock firmware version sensor. Diagnostic only.",
            },
            "total_cleaning_area": {
                "type": "str",
                "required": False,
                "description": "Lifetime cleaned-area counter. Diagnostic only.",
            },
            "total_cleaning_count": {
                "type": "str",
                "required": False,
                "description": "Lifetime completed-job counter. Diagnostic only.",
            },
            "last_clean_end": {
                "type": "str",
                "required": False,
                "description": (
                    "Timestamp the device stamps when it writes a clean-summary "
                    "record. OBSERVABILITY ONLY — never gates completion. Read by "
                    "the issue #46 observation trace (job_active_signal.py) and "
                    "diagnostics; deliberately absent from the lifecycle watch "
                    "list so a clean-summary edge cannot re-trigger the "
                    "completion gate."
                ),
            },
            "total_cleaning_time": {
                "type": "str",
                "required": False,
                "description": "Lifetime cleaning-time counter. Diagnostic only.",
            },
            "task_status": {
                "type": "str",
                "required": False,
                "description": (
                    "Task status sensor. Required for lifecycle detection, "
                    "job completion signal, and error tracking. "
                    "Degradation: lifecycle and learning disabled without it."
                ),
            },
            "task_type": {
                "type": "str",
                "required": False,
                "description": (
                    "Optional secondary completion signal. Some brands (Dreame) expose a "
                    "task_type sensor that clears to `unavailable` at end-of-run — named "
                    "by completion.secondary_clear_entity when the default "
                    "active_cleaning_target reverts to the DOCK ROOM instead of clearing. "
                    "Absent = no override; the default gate applies."
                ),
            },
            "dock_status": {
                "type": "str",
                "required": False,
                "description": (
                    "Dock status sensor. Required for dock event recording, "
                    "mop wash observation, and water amendment. "
                    "Degradation: dock events and water amendment disabled."
                ),
            },
            "active_map": {
                "type": "str",
                "required": False,
                "description": (
                    "Active map sensor. Required for map mismatch detection "
                    "and multi-floor support. "
                    "Degradation: map mismatch check skipped."
                ),
            },
            "active_cleaning_target": {
                "type": "str",
                "required": False,
                "description": (
                    "Active cleaning target sensor. Used as secondary "
                    "completion signal alongside task_status. "
                    "Degradation: completion relies on task_status alone."
                ),
            },
            "cleaning_time": {
                "type": "str",
                "required": False,
                "description": (
                    "Cleaning time sensor. Used by the job finalizer for actual "
                    "duration. The framework reads the entity's own "
                    "unit_of_measurement first; a BARE number with no unit falls back "
                    "to this adapter's top-level `cleaning_time_unit` (\"min\" or "
                    "\"s\", declared in this same schema), and only then is assumed to "
                    "be seconds. "
                    "⚠ was: \"Cleaning time sensor in seconds.\" — true of Eufy only. "
                    "Roborock's counter is a bare number in MINUTES and declares "
                    "cleaning_time_unit: \"min\". A porter who takes \"in seconds\" as "
                    "the contract and ships a bare minutes sensor without declaring "
                    "the unit stores every duration 60x low — listeners/job_metrics.py "
                    "says exactly that at the ct_unit_hint read. The unit is a brand "
                    "fact, not a framework requirement. "
                    "Degradation: duration derived from job timestamps only."
                ),
            },
            "cleaning_area": {
                "type": "str",
                "required": False,
                "description": (
                    "Cleaning area sensor. Used by the job finalizer. The framework "
                    "normalizes whatever the sensor reports to canonical m² from its "
                    "unit_of_measurement (learning/utils.py::cleaning_area_to_m2, "
                    "whose _AREA_TO_M2 covers m²/ft²/in²/yd²/cm²); an absent or "
                    "unknown unit is assumed to be m² already, never guessed. "
                    "⚠ was: \"Cleaning area sensor in m².\" — not a contract the "
                    "adapter author can honour, because the unit follows the USER's HA "
                    "unit system rather than the brand: an imperial HA exposes Eufy's "
                    "cleaning_area in ft² while Roborock's stays m² (confirmed live on "
                    "sensor.alfred_cleaning_area vs sensor.ivy_cleaning_area). A new "
                    "consumer that reads `state` bare on the strength of that sentence "
                    "reintroduces the ~10.76x inflation that breaks cross-brand "
                    "comparison and mis-fires swept_area_min_m2. The real contract is: "
                    "declare the entity, the framework reads its unit. "
                    "Degradation: area omitted from job record."
                ),
            },
            "battery": {
                "type": "str",
                "required": False,
                "description": (
                    "Battery level sensor (0-100). Used by battery health "
                    "manager and low battery return detection. "
                    "Degradation: falls back to vacuum entity battery_level "
                    "attribute."
                ),
            },
            "error_message": {
                "type": "str",
                "required": False,
                "description": (
                    "Error message sensor. Primary signal for error tracking. "
                    "Degradation: error tracking relies on secondary channels "
                    "only (vacuum state, task_status)."
                ),
            },
            "charging": {
                "type": "str",
                "required": False,
                "description": (
                    "Charging binary sensor — the sole charging detection signal. "
                    "Absent/unknown -> is_charging() returns False; there is NO "
                    "substring fallback on task_status/dock_status (removed as a "
                    "false-negative source, see core/charging.py)."
                ),
            },
            "wash_frequency_mode": {
                "type": "str",
                "required": False,
                "description": (
                    "Wash frequency mode select entity. "
                    "Degradation: water estimation uses default interval."
                ),
            },
            "wash_frequency_value_time": {
                "type": "str",
                "required": False,
                "description": (
                    "Wash frequency interval number entity (minutes). "
                    "Degradation: water estimation uses default interval."
                ),
            },
            "dry_duration": {
                "type": "str",
                "required": False,
                "description": (
                    "Dry duration select entity. Read at dry_start dock "
                    "events and stored with the event record."
                ),
            },
            "water_level": {
                "type": "str",
                "required": False,
                "description": (
                    "Station clean water level sensor (0-100%). "
                    "Degradation: water estimation uses flow rates only, "
                    "no actual tank level tracking."
                ),
            },
            "clean_water_tank_status": {
                "type": "str",
                "required": False,
                "description": (
                    "Clean-water tank state as an ENUM (installed / not_installed / "
                    "low_water / not_available), for devices that report tank STATE rather "
                    "than a numeric fill percent — Dreame publishes no fill level on any "
                    "model. Surfaced by the maintenance snapshot as tank_status.clean and "
                    "rendered as its own card. "
                    "Degradation: no clean-tank card; nothing is inferred."
                ),
            },
            "dirty_water_tank_status": {
                "type": "str",
                "required": False,
                "description": (
                    "Dirty/waste-water tank state as an ENUM, the counterpart to "
                    "clean_water_tank_status. Surfaced as tank_status.dirty. "
                    "Degradation: no dirty-tank card; nothing is inferred."
                ),
            },
            "robot_position_x": {
                "type": "str",
                "required": False,
                "description": (
                    "Robot X position sensor (raw vacuum coordinates). "
                    "Required for trace-based room bounds derivation. "
                    "Degradation: mapping subsystem inactive."
                ),
            },
            "robot_position_y": {
                "type": "str",
                "required": False,
                "description": (
                    "Robot Y position sensor (raw vacuum coordinates). "
                    "Required for trace-based room bounds derivation. "
                    "Degradation: mapping subsystem inactive."
                ),
            },
            "work_mode": {
                "type": "str",
                "required": False,
                "description": (
                    "Work mode sensor. Read ONLY by core/capabilities.py, and only "
                    "for PRESENCE — the entity (or its registry entry) existing sets "
                    "supports_work_mode / work_mode_available for the card. The "
                    "sensor's STATE is never consulted anywhere in the framework. "
                    "⚠ was: \"Used by the start-blocker check in core/manager.py to "
                    "detect blocked work modes. Degradation: work mode block check "
                    "skipped.\" — false. No start-blocker reads work_mode: "
                    "jobs/job_monitor.py::build_start_blocker_from_lifecycle has arms "
                    "for vacuum_busy, mid_job_service, active_job_running, "
                    "map_mismatch and friends, and no work-mode arm at all. The check "
                    "was REAL once — see the vocabulary.blocked_work_mode_states note "
                    "below and docs/dev/22-adapter-contract.md §5 for its four datable "
                    "stages — but declaring this entity buys no start protection "
                    "today, and someone debugging \"why did a job start during Smart "
                    "Follow?\" will hunt a core/manager.py check that does not exist. "
                    "Degradation: only the supports_work_mode capability flag is lost."
                ),
            },
            # ⚠ NEVER BOUND AS A SLOT. The Eufy assembler sources entity roles from the
            # capability probe's `entities` dict, which has ten fixed keys and does not
            # include this one — so the expression is unconditionally None and the key is
            # stripped from the resolved config. The role IS probed, but from the candidate
            # list as a BOOLEAN feeding path-control support, so the description below is
            # true of the candidate and not of the slot it annotates. The value is
            # discarded either way, so this note is the remedy rather than a code change —
            # but read as written the sentence claims an authority the slot does not have.
            "cleaning_intensity": {
                "type": "str",
                "required": False,
                "description": (
                    "Cleaning intensity select entity. Used as fallback for "
                    "path control capability detection. "
                    "Degradation: path control inferred from model family only."
                ),
            },
            "scene_select": {
                "type": "str",
                "required": False,
                "description": (
                    "Vendor-app scenes select entity (e.g. eufy-clean "
                    "select.<object_id>_scene). Its options are the app's saved "
                    "scenes; selecting one RUNS it immediately. Surfaced on the "
                    "dashboard snapshot for the card's 'App scenes' run-launcher. "
                    "Degradation: absent (Roborock) -> the scenes group is hidden."
                ),
            },
        },
    },

    # === VOCABULARY =======================================================
    # Brand-specific state strings matched after .strip().lower().

    "vocabulary": {
        "type": "dict",
        "required": False,
        "description": "Brand-specific state vocabulary sets.",
        "fields": {
            "hard_service_states": {
                "type": "list[str]",
                "required": False,
                "description": (
                    "Dock/task states that hard-block job start. The dock or "
                    "vacuum is performing a service action that cannot be "
                    "interrupted (washing, recycling, emptying). "
                    "Degradation: no hard service blocking."
                ),
            },
            "drying_states": {
                "type": "list[str]",
                "required": False,
                "description": (
                    "Dock states that produce a warning but do not block "
                    "job start. "
                    "Degradation: drying warning skipped."
                ),
            },
            "active_run_task_states": {
                "type": "list[str]",
                "required": False,
                "description": (
                    "Task status strings that indicate the vacuum is actively "
                    "running a job. Used to set has_observed_active_lifecycle "
                    "and detect vacuum_busy state."
                ),
            },
            "not_error_sentinels": {
                "type": "list[str]",
                "required": False,
                "description": (
                    "Error message values that mean no error is present. "
                    "Anything not in this set is treated as a real error. "
                    "Degradation: uses framework defaults."
                ),
            },
            # NOT CONSUMED — both keys below. Declaring them has no effect, and the
            # schema is a porter-facing surface, so saying so here is the whole repair.
            # They are fossils of a start-block ladder this product genuinely used to
            # run (a Jinja ladder in the generator, ported verbatim to a
            # `build_start_block_reason` in the first Python integration, orphaned inside
            # the pre-git window, then correctly deleted as a dead orphan). See
            # docs/dev/22-adapter-contract.md §5 for the four datable stages.
            "blocked_work_mode_states": {
                "type": "list[str]",
                "required": False,
                "description": (
                    "NOT CONSUMED. Nothing reads this key. Historically: work mode "
                    "strings that blocked job start, raw (non-normalized) values from "
                    "the work_mode sensor. No start-blocker consults work_mode today — "
                    "entities.work_mode is read only by core/capabilities.py, for "
                    "capability detection. Declaring this changes nothing."
                ),
            },
            "blocked_task_status_states": {
                "type": "list[str]",
                "required": False,
                "description": (
                    "NOT CONSUMED, and SUPERSEDED rather than lost — which is the "
                    "difference that matters. The gate it named still exists; it is "
                    "spelled with different vocabulary. jobs/job_monitor.py::"
                    "evaluate_job_lifecycle refuses a start on active_run_task_states "
                    "and on hard_service_states, and those two cover every value the "
                    "reference brand declares here (verified 2026-08-23: Cleaning and "
                    "Returning via active_run_task_states, Washing Mop via "
                    "hard_service_states). Restoring a reader for this key would add a "
                    "SECOND, shorter copy of a live rule with its own message — which is "
                    "how the shorter copy becomes the bug. Declare the two sets above "
                    "instead."
                ),
            },
            "blocked_dock_status_states": {
                "type": "list[str]",
                "required": False,
                "description": (
                    "Dock status strings that block job start. Raw "
                    "(non-normalized) values. "
                    "Degradation: dock status block check skipped."
                ),
            },
            "cancel_service_exclusion_states": {
                "type": "list[str]",
                "required": False,
                "description": (
                    "Normalized task_status strings that, if seen in the "
                    "transition history of a very short job, explain the "
                    "early return as a service event (low-battery return, "
                    "mop wash, dust empty) rather than a manual cancel. "
                    "When any of these strings appears the cancel detection "
                    "check returns cancel_likely=False. "
                    "Degradation: uses framework defaults."
                ),
            },
            "cancel_detection_states": {
                "type": "dict[str, Any]",
                "required": False,
                "description": (
                    "Normalized task_status transition strings the cancel "
                    "detector matches against. Keys: 'active' (the cleaning "
                    "state — a single string, OR a list of strings for brands "
                    "whose active status is mode-specific, e.g. Roborock's "
                    "cleaning / segment_cleaning / zoned_cleaning), 'returning' "
                    "(the return-to-dock state, e.g. 'returning' for Eufy, "
                    "'returning_home' for Roborock), 'paused'. A cancel-like "
                    "transition is active->returning or paused->returning on the "
                    "task_status entity. "
                    "Degradation: defaults to the HA-standard "
                    "cleaning/returning/paused strings."
                ),
            },
            "water_level_aliases": {
                "type": "dict[str, str]",
                "required": False,
                "description": (
                    "Maps brand-specific water-level display strings (lowercased) "
                    "to canonical keys the framework uses for water-rate lookup. "
                    "Canonical keys: 'low', 'medium', 'high'. "
                    "Example: {'small': 'low', 'standard': 'medium', 'large': 'high'}. "
                    "Degradation: unknown values pass through with spaces replaced "
                    "by underscores and the estimator uses default flow rate."
                ),
            },
            "wash_frequency_mode_aliases": {
                "type": "dict[str, str]",
                "required": False,
                "description": (
                    "Maps brand-specific wash-frequency-mode display strings "
                    "(lowercased) to canonical mode keys. "
                    "Canonical keys: 'by_room', 'by_time', 'off'. "
                    "Example: {'by room': 'by_room', 'by time': 'by_time'}. "
                    "Degradation: unknown values pass through and the estimator "
                    "falls back to the default interval."
                ),
            },
            "clean_mode_aliases": {
                "type": "dict[str, str]",
                "required": False,
                "description": (
                    "Maps brand clean-mode display strings (lowercased, non-alnum "
                    "collapsed to a single space) to the canonical codes the card "
                    "vocab is keyed on. Canonical codes: 'vacuum', 'mop', "
                    "'vacuum_mop'. Example: {'vacuum and mop': 'vacuum_mop'}. The "
                    "learning manager normalizes observed settings through this so "
                    "the card receives a code, not a display string. Degradation: "
                    "unknown values slug through (spaces -> underscores)."
                ),
            },
            "clean_intensity_aliases": {
                "type": "dict[str, str]",
                "required": False,
                "description": (
                    "Maps brand clean-intensity display strings to canonical codes. "
                    "Canonical codes: 'quick', 'narrow', 'deep', 'normal', "
                    "'standard'. May be empty when the brand's display values "
                    "already slug to the canonical code. Degradation: slug-through."
                ),
            },
            "fan_speed_aliases": {
                "type": "dict[str, str]",
                "required": False,
                "description": (
                    "Maps brand suction/fan-speed display strings to canonical "
                    "codes. Canonical codes: 'quiet', 'gentle', 'standard', "
                    "'boost', 'turbo', 'max'. Example: {'boostiq': 'boost'}. "
                    "Degradation: slug-through."
                ),
            },

            # --- User-facing dropdown vocabularies -----------------
            # The card's room editor and rule editor populate dropdowns
            # for clean_mode / fan_speed / water_level / clean_intensity
            # from these lists. Each entry is {value, label}:
            #   - `value` is what the adapter writes to room records and
            #     dispatch payloads (the canonical framework value).
            #   - `label` is the human-readable display text shown to
            #     the user.
            # Adapters declare which values are actually supported for
            # their brand. Eufy declares 4 fan speeds; Roborock with
            # Max+ would declare 5; etc.
            "clean_mode_options": {
                "type": "list[dict]",
                "required": False,
                "description": (
                    "Valid clean-mode values for this vacuum. List of "
                    "{value, label} dicts. Canonical values: 'vacuum', "
                    "'mop', 'vacuum_mop'. Example: "
                    "[{'value': 'vacuum', 'label': 'Vacuum'}, ...]. "
                    "Degradation: card falls back to a framework-canonical "
                    "default list with all three values."
                ),
                "entry_fields": {
                    "value": {"type": "str", "required": True},
                    "label": {"type": "str", "required": True},
                },
            },
            "fan_speed_options": {
                "type": "list[dict]",
                "required": False,
                "description": (
                    "Valid fan-speed values for this vacuum. List of "
                    "{value, label} dicts. Eufy: Quiet/Standard/Boost/Max. "
                    "Roborock with Max+: Quiet/Standard/Boost/Max/Max+. "
                    "Each brand declares what its hardware supports."
                ),
                "entry_fields": {
                    "value": {"type": "str", "required": True},
                    "label": {"type": "str", "required": True},
                },
            },
            "water_level_options": {
                "type": "list[dict]",
                "required": False,
                "description": (
                    "Valid water-level values for this vacuum (mop-capable "
                    "models only). List of {value, label} dicts. "
                    "Eufy: Off/Low/Medium/High."
                ),
                "entry_fields": {
                    "value": {"type": "str", "required": True},
                    "label": {"type": "str", "required": True},
                },
            },
            "water_level_range": {
                "type": "dict",
                "required": False,
                "description": (
                    "CONTINUOUS water/wetness axis, for a brand whose water is a "
                    "numeric scale rather than a fixed enum (Dreame: wetness_level "
                    "1..32, step 1). {min, max, step} ints (step default 1). A mop-"
                    "capable brand declares EXACTLY ONE of water_level_options "
                    "(dropdown) or water_level_range (slider) — the sibling axis is "
                    "the framework's own 'declare exactly one' rule (clean_intensity/"
                    "path_type). The stored water_level is then a numeric STRING "
                    "(\"16\"), opaque to the profiles subsystem the same way an enum "
                    "token is, so nothing there needs a numeric branch; only the card "
                    "(slider vs dropdown) and the adapter's wire mapping read the "
                    "shape. optional endpoint labels via water_level_range.labels "
                    "{min_label, mid_label, max_label} for the slider ends."
                ),
                "fields": {
                    "min": {"type": "int", "required": True},
                    "max": {"type": "int", "required": True},
                    "step": {"type": "int", "required": False},
                    "labels": {"type": "dict", "required": False},
                },
            },
            "clean_intensity_options": {
                "type": "list[dict]",
                "required": False,
                "description": (
                    "Valid clean-intensity values for this vacuum. List "
                    "of {value, label} dicts. Eufy: Quick/Narrow/Deep. "
                    "A brand declares this OR path_type_options, never "
                    "both — they are two names for the same pass-density "
                    "axis, and declaring both puts one physical property "
                    "on the wire twice. Omit and the card hides the picker."
                ),
                "entry_fields": {
                    "value": {"type": "str", "required": True},
                    "label": {"type": "str", "required": True},
                },
            },
            "path_type_options": {
                "type": "list[dict]",
                "required": False,
                "description": (
                    "Valid path/route values for this vacuum. List of "
                    "{value, label} dicts. Roborock: wide/narrow. This is "
                    "the same axis as clean_intensity_options under the "
                    "other brand's name — declare exactly one of the two. "
                    "Declaring the list is what makes a stored value "
                    "judgeable by the store repair, and is required even "
                    "when no current model exposes the axis: without it a "
                    "bad value can be neither dropped (the field IS "
                    "declared) nor reset (nothing to check against)."
                ),
                "entry_fields": {
                    "value": {"type": "str", "required": True},
                    "label": {"type": "str", "required": True},
                },
            },
        },
    },

    # === COMPLETION =======================================================

    "completion": {
        "type": "dict",
        "required": False,
        "description": "Job completion signal configuration.",
        "fields": {
            "task_status_value": {
                "type": "str",
                "required": False,
                "description": (
                    "Normalized task_status value that signals job completion. "
                    "Default: 'completed'."
                ),
            },
            "secondary_clear_entity": {
                "type": "str",
                "required": False,
                "description": (
                    "⚠ UNWIRED SEAM — DECLARED, VALIDATED, AND READ BY NOTHING (A9). "
                    "Setting this has NO EFFECT today. The completion gate hardcodes "
                    "the role: listeners/_common.py builds "
                    "`'active_target': _state(entities.get('active_cleaning_target'))` "
                    "and compares THAT against secondary_clear_sentinels. Verified by "
                    "an AST sweep of every module, not a grep — zero readers. It was "
                    "born orphaned: `git log -S` puts the declaration and the hardcode "
                    "that ignores it in the SAME commit (2bfda655), so this is an "
                    "aspirational declaration, not a consumer that was lost. "
                    "INTENDED, once wired: entity key from the entities dict whose "
                    "cleared state is required alongside task_status_value. "
                    "Default: 'active_cleaning_target'. "
                    "⚠ THE DANGEROUS CASE IS NOT 'jobs never finalize'. A porter who "
                    "sets this AND omits entities.active_cleaning_target gets "
                    "`_state(None) == ''`, and '' IS in the default sentinel set — so "
                    "the secondary is ALWAYS satisfied and the gate silently collapses "
                    "to task_status alone. A premature finalize ends a running job and "
                    "writes a wrong run record; a late one is recoverable. "
                    "KEPT, NOT DELETED: a string naming ANY role is strictly more "
                    "general than the shipped require_job_active_clear, which is a bool "
                    "hardcoding ONE alternative role. Deleting it would also flip a "
                    "stored config that sets it from silently-ignored to loudly-rejected."
                ),
            },
            "secondary_clear_sentinels": {
                "type": "list[str]",
                "required": False,
                "description": (
                    "Values that mean the secondary entity is cleared. "
                    "Default: ['', 'unknown', 'unavailable', 'none', 'null']."
                ),
            },
            "require_job_active_clear": {
                "type": "bool",
                "required": False,
                "description": (
                    "When True, completion keys on the job-active (cleaning) binary "
                    "clearing (entities.job_active, enforced by the recharge-resume "
                    "guard) INSTEAD of the secondary_clear sentinel check. Needed for "
                    "brands whose active_cleaning_target reverts to a non-sentinel at "
                    "the end of a run (Roborock current_room -> the dock room's name), "
                    "where the sentinel check would never pass. Pair with "
                    "entities.job_active. Default: False (use secondary_clear)."
                ),
            },
        },
    },

    # === CHARGING =========================================================

    "charging": {
        "type": "dict",
        "required": False,
        "description": (
            "Low-battery mid-job return detection. The charging *state* itself "
            "is read from the dedicated entities.charging binary sensor "
            "(core/charging.py); this block only configures the low-battery-"
            "return classifier."
        ),
        "fields": {
            "low_battery_return_task_status": {
                "type": "str",
                "required": False,
                "description": (
                    "Normalized task_status string the vacuum reports when it "
                    "returns to dock specifically to recharge mid-job (Eufy: "
                    "'returning to charge'). Authoritative — no battery gate "
                    "needed when it matches. Absent: low-battery return is "
                    "detected only via the generic 'returning' vacuum state + "
                    "low_battery_threshold_percent gate."
                ),
            },
            "low_battery_threshold_percent": {
                "type": "int",
                "required": False,
                "description": (
                    "Battery percent at/below which a generic 'returning' "
                    "vacuum state is treated as a low-battery return (so a "
                    "user-initiated return_to_base on a full battery isn't "
                    "mis-classified). Default: 20."
                ),
            },
        },
    },

    # === ERROR TRACKING ===================================================

    "error_tracking": {
        "type": "dict",
        "required": False,
        "description": (
            "Error tracker configuration.\n\n"
            "CODE TYPE (R2-TYPE-1): the five classification tables below are keyed "
            "`int|str`, not `int`. A brand's error code is whatever its firmware "
            "reports — Eufy sends numbers, Roborock sends enum strings "
            "(`bumper_stuck`), and `core.error_tracker._code_key` normalises both into "
            "one comparable key. The annotations used to say `int`, describing what "
            "Eufy ships rather than what the seams accept, which read as a rule that "
            "string-keyed tables were malformed when they are the supported shape."
        ),
        "fields": {
            "message_is_code": {
                "type": "bool",
                "required": False,
                "description": (
                    "TRUE when this brand's error_message entity STATE is itself the "
                    "error code, rather than prose about it. Roborock's "
                    "sensor.<id>_vacuum_error reports `bumper_stuck`; Eufy's reports "
                    "'Robot is stuck'. Declared, never sniffed: with it the tracker "
                    "carries the message value into `code` when the attribute route "
                    "yields nothing, and without it that same fallback would mint "
                    "pseudo-codes like `robot is stuck` out of Eufy prose and pollute "
                    "every classification table with garbage keys. Default: False — a "
                    "brand that says nothing keeps the attribute-only behaviour."
                ),
            },
            "fault_label_from_message": {
                "type": "bool",
                "required": False,
                "description": (
                    "TRUE when this brand's error_message entity STATE is a fault SLUG "
                    "(dreame_vacuum reports `brush`), so the fault names itself "
                    "`fault.<brand>.<slug>` directly — no numeric code and no code->key "
                    "table. DISTINCT from `message_is_code`, which carries the message "
                    "into `code` for the classification tables; this one forms the DISPLAY "
                    "label_key (core.error_tracker.error_label_key_from_message). Default: "
                    "False — a human-sentence message brand keeps code-based labels."
                ),
            },
            "default_error_source": {
                "type": "str",
                "required": False,
                "description": (
                    "Fallback fault source ('robot' / 'dock') used when the code-based "
                    "source table cannot place a fault — for a brand whose codes are slugs "
                    "the table was never built for. Dreame declares 'robot' (its faults are "
                    "component-side: brush / wheel / sensor / dock). Default: none, so the "
                    "source stays the honest 'unknown'."
                ),
            },
            "task_status_error_value": {
                "type": "str",
                "required": False,
                "description": (
                    "Normalized task_status value that indicates an error "
                    "state. Used as secondary error channel alongside "
                    "vacuum entity state. Default: 'error'."
                ),
            },
            "grace_window_seconds": {
                "type": "int",
                "required": False,
                "description": (
                    "Seconds to wait after secondary error signal before "
                    "finalizing as unknown error. Some firmware emits the "
                    "state before the error message. Default: 5."
                ),
            },
            "error_code_attribute_names": {
                "type": "list[str]",
                "required": False,
                "description": (
                    "Attribute key names to check when reading the error "
                    "code from the vacuum or error_message entity attributes. "
                    "Tried in order — first non-zero int wins."
                ),
            },
            "unknown_error_message": {
                "type": "str",
                "required": False,
                "description": (
                    "Placeholder message used when the grace window elapses "
                    "without a real error message arriving. "
                    "Default: 'Unknown error during run'."
                ),
            },
            "evidence_invalidating_error_codes": {
                "type": "list[int|str]",
                "required": False,
                "description": (
                    "Error codes after which the run's cleaning evidence "
                    "cannot be trusted. ONLY these are deducted from "
                    "cleaning_time_seconds. A brand that omits this deducts "
                    "nothing — the failure mode degrades toward trusting the "
                    "run rather than toward zeroing it."
                ),
            },
            "error_label_keys": {
                "type": "dict[int|str, str]",
                "required": False,
                "description": (
                    "Maps this brand's error codes to i18n keys for the card's "
                    "fault labels. The strings live in the frontend locale "
                    "packs; core only passes the key through, so it never "
                    "learns a brand's codes. A code absent from this map has "
                    "no label and the card falls back to the raw number."
                ),
            },
            "evidence_safe_error_codes": {
                "type": "list[int|str]",
                "required": False,
                "description": (
                    "Error codes that leave the floor work valid — station "
                    "faults the robot cleaned straight through, and robot "
                    "faults that bracket the clean (docking, undocking) "
                    "rather than interrupt it. Declared SEPARATELY from the "
                    "invalidating list so a code in neither is visibly "
                    "unclassified: unknown must stay distinguishable from "
                    "deliberately-safe, or a code the vendor ships after this "
                    "table was written silently changes the arithmetic."
                ),
            },
            "dock_sourced_error_codes": {
                "type": "list[int|str]",
                "required": False,
                "description": (
                    "Error codes raised by the BASE STATION. A SECOND, "
                    "independent axis from the two evidence lists above — not a "
                    "finer grain of them. Evidence decides whether seconds may "
                    "be deducted; source decides which box to point the user at, "
                    "and a station fault the robot cleaned straight through is "
                    "both evidence-safe and dock-sourced. Reported only, never "
                    "subtracted. A brand that omits this reports every fault as "
                    "unattributed rather than guessing a majority class."
                ),
            },
            "robot_sourced_error_codes": {
                "type": "list[int|str]",
                "required": False,
                "description": (
                    "Error codes raised by the ROBOT itself. Companion to "
                    "dock_sourced_error_codes; a code in neither reports as "
                    "'unknown', which stays honest as the vendor adds codes. "
                    "Defaulting an unrecognised fault to 'robot' would start "
                    "blaming hardware that is fine."
                ),
            },
        },
    },

    # === DOCK EVENTS ======================================================

    "dock_events": {
        "type": "dict",
        "required": False,
        "description": "Dock event recording configuration.",
        "fields": {
            "enabled": {
                "type": "bool",
                "required": False,
                "description": (
                    "Whether to record dock events (wash, empty, dry). "
                    "Set False for brands with no dock actions. Default: False."
                ),
            },
            "triggers": {
                "type": "dict[str, list[str]]",
                "required": False,
                "description": (
                    "Maps framework event type keys to the dock_status "
                    "strings that trigger them. Keys are framework vocabulary "
                    "('last_mop_wash', 'last_dust_empty', 'last_dry_start'). "
                    "Values are normalized dock_status strings. "
                    "Absent keys produce no events."
                ),
            },
            "extra_watches": {
                "type": "list[dict]",
                "required": False,
                "description": (
                    "Additional event sources, for a brand whose dock state is not "
                    "one status string. Each entry is {role|action, triggers}: "
                    "'role' names a declared entity role, 'action' names a dock "
                    "action (resolved through the localization-safe ladder). "
                    "'triggers' is the same {event_type: [states]} shape as "
                    "'triggers' above, scoped to that one source. Roborock keeps "
                    "wash/empty in the VACUUM's status sensor and exposes drying "
                    "only as a switch, so neither fits the dock_status field."
                ),
            },
            "debounce_seconds": {
                "type": "dict[str, float]",
                "required": False,
                "description": (
                    "Per-event-type cooldown that collapses noisy dock_status "
                    "flips into a single counted event. Keys are the same "
                    "framework event type names as 'triggers'; values are "
                    "minimum seconds between counted events. Also gates the "
                    "active-job mop-wash observation via the 'last_mop_wash' "
                    "key. Absent key (or 0) = no debounce, every flip counts."
                ),
            },
            "action_controls": {
                "type": "dict[str, dict]",
                "required": False,
                "description": (
                    "DECLARE HOW THIS DOCK IS DRIVEN -- one entry per framework action "
                    "('wash_mop', 'dry_mop', 'stop_dry_mop', 'empty_dust'). Each value: "
                    "{'entity_suffixes': [str] appended to '<domain>.{object_id}_', tried "
                    "in order; 'token_sets': [[str]] each an all-tokens-must-match "
                    "registry fallback, BUTTON DOMAIN ONLY; 'domain': the HA domain the "
                    "control lives in, default 'button'; 'service': the service to call, "
                    "default 'press' for the button domain and REQUIRED for any other; "
                    "'data': dict of extra service fields}. An absent action resolves to "
                    "nothing and is reported unavailable. "
                    "WAS 'action_buttons', and the name was the defect: named for its "
                    "first consumer, it became a lie the moment a brand drove its dock "
                    "with something else. Roborock does -- wash/dry/empty are SWITCHES "
                    "(mop_washing / mop_drying / dust_emptying) and the device publishes "
                    "no dock button at all. "
                    "THE PAIR THIS SHAPE EXISTS TO EXPRESS: on Roborock 'dry_mop' and "
                    "'stop_dry_mop' are the SAME entity with inverse services (turn_on / "
                    "turn_off, upstream APP_SET_DRYER_STATUS 1 and 0). The old schema "
                    "could not say that at all. A future select-driven control is "
                    "{'domain': 'select', 'service': 'select_option', 'data': {...}} with "
                    "no further schema change, because this is a service-call description "
                    "-- the same contract dispatch.global_pre_calls already uses. "
                    "token_sets stay button-only on purpose: the registry fallback they "
                    "drive scans 'button.{object_id}_'. A non-button control declares "
                    "entity_suffixes, which resolve through the shared act-path ladder "
                    "(derived id -> sibling suffix -> upstream translation_key) and so "
                    "survive the localized install where this is needed most."
                ),
            },
        },
    },

    # === POST-JOB WASH AMENDMENT ==========================================

    "post_job_wash_amendment": {
        "type": "dict",
        "required": False,
        "description": (
            "Post-job mop wash water amendment configuration. "
            "Only needed for brands whose dock washes the mop after docking, "
            "after the job file has been finalized."
        ),
        "fields": {
            "enabled": {
                "type": "bool",
                "required": False,
                "description": (
                    "Whether to register the post-job wash watcher. "
                    "Set False for brands with no post-job wash behavior. "
                    "Default: False."
                ),
            },
            "trigger_states": {
                "type": "list[str]",
                "required": False,
                "description": (
                    "Normalized dock_status strings that increment the "
                    "post-job wash count."
                ),
            },
            "commit_state": {
                "type": "str",
                "required": False,
                "description": (
                    "Normalized dock_status string that signals the wash "
                    "cycle is complete and triggers the amendment commit."
                ),
            },
            "debounce_seconds": {
                "type": "float",
                "required": False,
                "description": (
                    "Minimum seconds between wash count increments. Prevents "
                    "double-counting multi-state wash sequences. "
                    "Set to 0 for brands with single-state wash cycles."
                ),
            },
            "timeout_seconds": {
                "type": "int",
                "required": False,
                "description": (
                    "Seconds after which the amendment watcher closes "
                    "regardless of commit_state. Safety valve."
                ),
            },
        },
    },

    # === ROOM DISCOVERY ===================================================

    "discovery": {
        "type": "dict",
        "required": False,
        "description": "Room discovery configuration.",
        "fields": {
            "implicit_map_id": {
                "type": "str",
                "required": False,
                "description": (
                    "Synthetic map id used when the transport exposes no real map "
                    "(Eufy scalar/Tuya ships \"main\"). NOTE: it is non-numeric, which is "
                    "why map-id handling must not assume an int — learned area bands are "
                    "keyed by map id and become unreachable for such installs."
                ),
            },
            "source": {
                "type": "str",
                "required": False,
                "values": ["entity_attribute", "service_response"],
                "description": (
                    "Where the room list comes from. 'entity_attribute' (default, "
                    "Eufy): a live attribute on an HA entity, read synchronously. "
                    "'service_response' (Roborock): the room list only exists in a "
                    "service-call RESPONSE (get_maps). For service sources the "
                    "framework calls the service at the async discovery boundaries, "
                    "flattens it, and caches it for the sync discovery path — see "
                    "rooms/source_refresh.py. Absent = 'entity_attribute'."
                ),
            },
            "room_list_shape": {
                "type": "str",
                "required": False,
                "values": ["flat_list", "per_map_mapping"],
                "description": (
                    "SHAPE of the room list, declared independently of the SOURCE it "
                    "arrives through. 'flat_list' (default): the rooms for one map, as "
                    "a list of dicts. 'per_map_mapping': a {map_name: [room, ...]} "
                    "mapping covering every map, from which the active map's entry is "
                    "selected. Source and shape were conflated until 2026-08-07 — "
                    "'entity_attribute' assumed a flat list and 'service_response' "
                    "assumed per-map keying — which left the diagonal unexpressible: a "
                    "brand serving a per-map MAPPING as a live ATTRIBUTE (Dreame's "
                    "vacuum `rooms` attribute is {map_name: [{id, name, icon}, ...]}) "
                    "read as 'missing or invalid' and discovered ZERO rooms. Declaring "
                    "the shape is the extension point; branching on a brand name is "
                    "not. Ignored for source='service_response', whose flattener "
                    "always produces per-map keying."
                ),
            },
            "maps_service": {
                "type": "dict",
                "required": False,
                "description": (
                    "For source='service_response': the response-returning service "
                    "that lists maps + rooms. {'domain': str, 'service': str}, called "
                    "with the vacuum entity as target and return_response=True. "
                    "Example: {'domain': 'roborock', 'service': 'get_maps'}."
                ),
            },
            "maps_rooms_key": {
                "type": "str",
                "required": False,
                "description": (
                    "For source='service_response': key in each map entry of the "
                    "service response that holds the rooms. The value may be a "
                    "{segment_id_str: name} mapping (flattened to list-of-dicts by "
                    "the shim) or already a list of dicts. Default: 'rooms'."
                ),
            },
            "map_name_key": {
                "type": "str",
                "required": False,
                "description": (
                    "For source='service_response': key in each map entry that holds "
                    "the map's identity. The flattened cache is keyed by this value, "
                    "which must match what entities.active_map reports (Roborock's "
                    "select.{id}_selected_map reports the map NAME). Default: 'name'."
                ),
            },
            "room_list_entity": {
                "type": "str",
                "required": False,
                "description": (
                    "For source='entity_attribute': which entity exposes the room "
                    "list. Use 'vacuum_entity' to read from the vacuum entity "
                    "itself, or supply a full entity ID. Default: 'vacuum_entity'."
                ),
            },
            "room_list_attribute": {
                "type": "str",
                "required": False,
                "description": (
                    "For source='entity_attribute': attribute name on the entity "
                    "that contains the room list. Expected to be a list of dicts."
                ),
            },
            "room_id_key": {
                "type": "str",
                "required": False,
                "description": (
                    "Key in each room dict that contains the room ID. "
                    "Example: 'id' for Eufy, 'segment_id' for Roborock."
                ),
            },
            "room_name_key": {
                "type": "str",
                "required": False,
                "description": (
                    "Key in each room dict that contains the room name. "
                    "Example: 'name'."
                ),
            },
            "auto_refresh_on": {
                "type": "list[str]",
                "required": False,
                "values": [
                    "vacuum_docked",
                    "active_map_changed",
                    "config_entry_reload",
                ],
                "description": (
                    "Event triggers that automatically run room discovery. "
                    "'vacuum_docked' fires whenever the vacuum entity "
                    "transitions to 'docked'. 'active_map_changed' fires "
                    "when the active_map sensor value changes. "
                    "'config_entry_reload' fires once per integration setup. "
                    "Manual rescan via service call is always available "
                    "regardless of this list. "
                    "Default: ['vacuum_docked', 'active_map_changed', "
                    "'config_entry_reload']."
                ),
            },
            "auto_refresh_interval_seconds": {
                "type": "int",
                "required": False,
                "description": (
                    "Safety-net periodic discovery interval in seconds. "
                    "Runs in addition to event-driven triggers; covers idle "
                    "vacuums that never reach a triggering event. "
                    "Set to 0 to disable the periodic floor. "
                    "Default: 21600 (6 hours)."
                ),
            },
            "removal_confirmation_passes": {
                "type": "int",
                "required": False,
                "description": (
                    "Number of consecutive discovery passes a configured "
                    "room must be absent from before it is flagged as "
                    "removed in the setup-status response. Prevents "
                    "transient API glitches from producing spurious "
                    "removal notifications. Set higher for noisy "
                    "integrations, lower for stable ones. "
                    "Default: 3."
                ),
            },
            "new_room_confirmation_passes": {
                "type": "int",
                "required": False,
                "description": (
                    "Number of consecutive discovery passes a new room "
                    "must appear in before it is flagged for user review. "
                    "Default: 1 (surface immediately). Increase only for "
                    "integrations that frequently surface phantom rooms."
                ),
            },
        },
    },

    # === SETUP ============================================================
    # Adapter-declared setup steps. Drives the integration's onboarding
    # state machine and the card's setup tab.

    "setup": {
        "type": "dict",
        "required": False,
        "description": (
            "Setup-flow step declaration. Each step ID maps to a "
            "framework-defined service and card view. The framework "
            "iterates the adapter's declared list in order; unknown "
            "step IDs reject the adapter at registration. "
            "Absent = default to ['add_vacuum', 'save_rooms']."
        ),
        "fields": {
            "steps": {
                "type": "list[str]",
                "required": True,
                "values": [
                    "add_vacuum",
                    "import_active_map",
                    "save_rooms",
                    "calibrate_map",
                    "set_dock_position",
                ],
                "description": (
                    "Ordered list of setup step IDs. "
                    "'add_vacuum' is required for every adapter. "
                    "'save_rooms' is required for every adapter. "
                    "'import_active_map' is in practice required too: it is the "
                    "brand-agnostic \"discover + create the map bucket\" op (it "
                    "refreshes the map source first), and without it Configure Rooms "
                    "has no bucket to show rooms from. BOTH shipped adapters declare "
                    "it, for opposite reasons — Eufy because its integration surfaces "
                    "one cloud map at a time and needs an explicit import, Roborock "
                    "because the bucket still has to be built from the get_maps rooms "
                    "(its own setup block says so). "
                    "⚠ was: \"needed by brands whose integration surfaces one map at a "
                    "time and requires an explicit import operation (Eufy)\" — that "
                    "reads as a test a porter applies to their own brand, so a brand "
                    "exposing all maps at once correctly concludes it may drop the "
                    "step, then ships a setup flow whose room step shows nothing. "
                    "setup/drift.py's _DEFAULT_SETUP_STEPS ('add_vacuum', "
                    "'save_rooms') omits it, so an adapter that declares no setup "
                    "block at all inherits exactly that broken shape. "
                    "'calibrate_map' and 'set_dock_position' are reserved "
                    "for future brand-specific extensions."
                ),
            },
        },
    },

    # === DISPATCH =========================================================

    "dispatch": {
        "type": "dict",
        "required": True,
        "description": "Job dispatch configuration.",
        "fields": {
            # A7: DECLARED because the runtime READS it — dispatch/manager.py consults
            # `zone_passes_max` on BOTH zone branches, yet it was absent from this
            # `fields` list. Since `dispatch` declares `fields`, the schema walker
            # recurses and REJECTS undeclared keys, so a porter following the prose in
            # `supports_zone_repeat` above (which names zone_passes_max) hit a
            # ServiceValidationError from save_adapter_config, and an in-repo code
            # adapter hit the same rejection in test_adapter_contract. Read-but-
            # undeclared is the mirror of A9's declared-but-unread; this file already
            # documents the identical shape for low_clean_water_margin_ml.
            "zone_passes_max": {
                "type": "int",
                "required": False,
                "description": (
                    "Max repeat count the ZONE command accepts, per zone. Falls back to "
                    "`passes_max`, then 3. Consulted on both coordinate branches — "
                    "unlike capabilities.supports_zone_repeat, which is non-device_mm "
                    "only (see its note)."
                ),
            },
            "passes_max": {
                "type": "int",
                "required": False,
                "description": (
                    "Maximum clean_passes the wire accepts. Load-bearing: the queue engine "
                    "clamps to it before dispatch. Absent => the framework default, which "
                    "may exceed what the brand tolerates."
                ),
            },
            "zone_command": {
                "type": "str",
                "required": False,
                "description": "Service/command name used to dispatch a zone clean.",
            },
            "zone_coords": {
                "type": "str",
                "required": False,
                "description": (
                    "Coordinate space the zone command expects (e.g. \"device_mm\"). "
                    "Zone rectangles are converted into this space before dispatch."
                ),
            },
            # NO ``zone_shape`` KEY, AND THAT IS DELIBERATE — but it is the key to add here
            # if it ever becomes false. Both shipped brands take a 4-POINT RECT and nothing
            # else: Eufy ``zone_clean`` {zones:[[x0,y0,x1,y1],...]}, Roborock
            # ``app_zoned_clean`` [[x0,y0,x1,y1,repeat],...]. Saved zones are STORED as
            # polygons (CREATE_SAVED_ZONE_SCHEMA takes Length(min=3)) and both clean handlers
            # flatten whatever is stored to its bounding rect before dispatch, so a permissive
            # store is harmless: a door opening into a narrow hallway. The flattening is the
            # safeguard, not the schema.
            #
            # THE DAY A BRAND DECLARES A SHAPE RICHER THAN A RECT, THAT STOPS BEING TRUE.
            # The hallway widens, a malformed polygon can reach a device instead of being
            # flattened, and CREATE_SAVED_ZONE_SCHEMA's Length(min=3) becomes a real bad-input
            # hole. So a new zone_shape declaration lands TOGETHER WITH input validation on
            # the create side and a dispatch-side refusal for any shape a brand has not
            # declared — never on its own. Same rule the ``kind`` allow-list states in
            # mapping_services.py (widen only alongside a real dispatch-side consumer);
            # ledger C13 carries the measurement.
            "phase_timing": {
                "type": "dict",
                "required": False,
                "description": "Per-phase dispatch timing/settle tuning for stepped runs.",
            },
            "live_room_refresh": {
                "type": "dict",
                "required": False,
                "description": (
                    "Live current-room pulse config (Lever B) — nudges the provider to "
                    "refresh its current-room signal faster than its own cache interval."
                ),
            },
            "template": {
                "type": "str",
                "required": True,
                "values": [
                    "eufy_room_clean",
                    "roborock_segment_clean",
                    "dreame_room_clean",
                    "generic_room_ids",
                ],
                "description": (
                    "Payload template to use. Determines how the framework "
                    "constructs the service call payload from the resolved "
                    "room list."
                ),
            },
            "service_domain": {
                "type": "str",
                "required": True,
                "description": "HA service domain. Example: 'vacuum'.",
            },
            "service_name": {
                "type": "str",
                "required": True,
                "description": "HA service name. Example: 'send_command'.",
            },
            "command": {
                "type": "str | null",
                "required": False,
                "description": (
                    "Command string passed to the service. Required for "
                    "templates that use a 'command' field (e.g. Eufy). "
                    "Declare NULL (not omit) for a direct-merge service that takes "
                    "the payload fields inline (Dreame's vacuum_clean_segment): an "
                    "omitted key defaults to command='room_clean' and ships the "
                    "wrapped {command, params} envelope (DQ-DE-3), so the intended "
                    "direct-merge shape must be stated explicitly as null."
                ),
            },
            "params_as_list": {
                "type": "bool",
                "required": False,
                "description": (
                    "When True, the payload is wrapped in a single-element list on "
                    "the wire: params=[payload] (Roborock app_segment_clean wants "
                    "params=[{segments:[...],repeat:n}]). Default False = the bare "
                    "payload dict (Eufy room_clean). Only applies to the "
                    "command/params envelope (ignored for direct-merge templates)."
                ),
            },
            "map_id_field": {
                "type": "str",
                "required": False,
                "description": (
                    "Field name for map_id in the payload. "
                    "Default: 'map_id'."
                ),
            },
            "map_id_type": {
                "type": "str",
                "required": False,
                "values": ["int", "str"],
                "description": (
                    "Type to cast map_id to before dispatch. "
                    "Default: 'str'."
                ),
            },
            "room_id_field": {
                "type": "str",
                "required": False,
                "description": (
                    "Field name for room ID in each room payload entry. "
                    "Example: 'id' for Eufy, 'segment_id' for Roborock."
                ),
            },
            "clean_passes_field": {
                "type": "str | null",
                "required": False,
                "description": (
                    "Field name for clean passes in each room payload entry. "
                    "Example: 'clean_times' for Eufy, 'repeat' for Roborock. Declare "
                    "NULL when passes do NOT ride the clean payload (PAY-7) — Dreame "
                    "sends a BARE segment clean and applies passes via "
                    "dispatch.settings_write instead; the engine then emits no passes "
                    "array."
                ),
            },
            "passes_is_global": {
                "type": "bool",
                "required": False,
                "description": (
                    "True when clean passes is ONE batch scalar for the whole run "
                    "(the flat-list engines collapse the selected rooms to the MAX "
                    "requested passes) rather than per-room on the wire. The card "
                    "keeps per-room passes chips but notes the strongest setting "
                    "applies to the entire run. Default: False (per-room passes, "
                    "Eufy/Dreame)."
                ),
            },
            "rooms_field": {
                "type": "str",
                "required": False,
                "description": (
                    "Field name for the rooms list in the payload. "
                    "Example: 'rooms' for Eufy, 'segments' for Roborock."
                ),
            },
            "resolve_live_ids_by_slug": {
                "type": "bool",
                "required": False,
                "description": (
                    "When True, the framework re-resolves each target room's name "
                    "slug to its CURRENT segment id from a fresh discovery refresh "
                    "(get_maps) right before sending, rewriting the wire id list. "
                    "For brands whose segment ids renumber on re-segment (Roborock) "
                    "so a stored id never cleans the wrong room. A target whose slug "
                    "is absent from the current map is skipped; an unavailable source "
                    "falls back to the stored ids. Default: False (use stored ids)."
                ),
            },
            "settings_write": {
                "type": "dict",
                "required": False,
                "description": (
                    "A single BULK per-room settings write pushed pre-dispatch while the "
                    "robot is parked, for brands whose per-room settings are PERSISTENT "
                    "DEVICE STATE the clean payload cannot carry (Dreame: "
                    "vacuum_set_custom_cleaning — the saved store WINS, so "
                    "vacuum_clean_segment's own suction/water/repeats are decorative). "
                    "The THIRD pre-dispatch shape: distinct from global_pre_calls (one "
                    "global scalar/run) and per_room_live_settings (one per-room ENTITY "
                    "write per room, mid-run) — this is ONE service call carrying index-"
                    "aligned arrays over the queued rooms. Shape: {'domain', 'service', "
                    "'segment_id_field' (default 'segment_id'), 'fields': [{'canonical' "
                    "(room field, e.g. 'fan_speed'), 'wire' (service field, e.g. "
                    "'suction_level'), optional 'value_map' (canonical->wire; an unmapped "
                    "value takes the filler, never a stray string on an int wire), "
                    "optional 'filler' (value for an empty room field; default 0), "
                    "optional 'clamp' [min,max], optional 'gate_room_suffix' — emit the "
                    "field ONLY when select.<obj>_room_<first_id>_<suffix> is registered "
                    "(capability by entity presence; a UI-unavailable but registered "
                    "entity still counts)}]}. Best-effort but LOUD: a failed write logs "
                    "at ERROR and the run proceeds on the device's stored settings (no "
                    "wet-mop hazard, so it does not abort). Executed by "
                    "dispatch/manager.py::_run_settings_write. Absent = no settings write "
                    "(every brand but Dreame)."
                ),
            },
            "global_settings": {
                "type": "dict",
                "required": False,
                "description": (
                    "The device's GLOBAL settings axes, for a brand whose per-room and "
                    "global settings are MUTUALLY EXCLUSIVE MODES rather than layers "
                    "(Dreame: switch.<obj>_customized_cleaning is the mode selector — ON "
                    "puts the settings on the per-room entities and makes the global "
                    "selects `unavailable`; OFF makes them settable and they are what the "
                    "run uses). The FOURTH pre-dispatch shape, and the only one that is a "
                    "MODE rather than a push: global_pre_calls sends one global scalar per "
                    "run derived from the rooms, per_room_live_settings sends one entity "
                    "write per room mid-run, settings_write sends one bulk per-room array "
                    "— all three ADD to whatever mode the device is in, while this one "
                    "says which mode the run reads from. Shape: {'gate_switch_suffix' (the "
                    "mode switch, as switch.<obj>_<suffix>), 'restore_gate', 'settings': "
                    "[{'key' (the card's axis name: mode/suction/route/water), 'label', "
                    "'entity_suffix' (the GLOBAL entity, as <domain>.<obj>_<suffix>), "
                    "'options' [{value,label}], optional 'value_map' (canonical->wire), "
                    "optional 'domain'/'service'/'value_field' (default "
                    "select/select_option/option; a NUMBER-backed axis declares "
                    "number/set_value/value), optional 'default'}]}. THE SAME OBJECT is "
                    "normally also declared as zone.global_precall — the axes are a "
                    "property of the device, not of what is being cleaned; only the "
                    "BEHAVIOUR differs, and that lives in code. A zone FLIPS the gate off "
                    "for the run and restores at completion (it has no rooms, so it is "
                    "always a global clean); a room or phased run FOLLOWS the gate, and a "
                    "phased run applies per phase while restoring once at JOB end, because "
                    "the robot docks between phases. Every apply READS BACK and refuses "
                    "rather than cleaning with settings that did not take. Absent = this "
                    "brand has no global-settings mode (every brand but Dreame)."
                ),
            },
            "per_room_live_settings": {
                "type": "list[dict]",
                "required": False,
                "description": (
                    "Per-room device settings pushed LIVE as the robot enters each "
                    "room (driven by the native current_room rollover —  "
                    "live_transition.native_transition_source), for brands where a "
                    "setting takes effect mid-run on the room being cleaned (Roborock: "
                    "vacuum.set_fan_speed). True per-room control without per-room "
                    "re-dispatch — the device keeps one path-optimized run. Each entry: "
                    "{'field' (canonical room field, e.g. 'fan_speed'), 'service' "
                    "({'domain','service','value_key', optional 'target_entity_id'}), "
                    "optional 'value_map', optional 'options_key' (a vocabulary list "
                    "name — the value is pushed only when it's one of those options, "
                    "skipping the framework's Eufy-shaped default on a brand whose "
                    "vocabulary differs), optional 'state_attribute' (the attribute "
                    "on the TARGET entity that reports the value now; default: the "
                    "service's own 'value_key')}. The value is the entered room's "
                    "resolved per-room value. IDEMPOTENT: an entry whose target "
                    "already reports the value is NOT sent (ISSUE #78 — the native "
                    "pointer is non-monotonic wherever rooms_unique_per_job is "
                    "False, so a revisited room re-entered this path on every flap "
                    "and a robot that acknowledges the command audibly chimed each "
                    "time). Skipped only on a POSITIVE match: a missing or "
                    "unavailable entity, or an absent attribute, still sends. "
                    "Best-effort + fire-and-forget. Absent = no live "
                    "per-room settings. Distinct from global_pre_calls (one value/run, "
                    "pre-dispatch) — use this when the device honors mid-run per-room "
                    "changes."
                ),
            },
            "global_pre_calls": {
                "type": "list[dict]",
                "required": False,
                "description": (
                    "Global device settings pushed before a dispatch, for brands that "
                    "expose a setting only globally. Each entry picks the value from the "
                    "dispatched rooms' canonical field by max-wins over 'rank' (strongest "
                    "request applies — mirrors the batch-passes max rule), maps it via "
                    "optional 'value_map', and calls 'service'. Rooms whose value isn't in "
                    "'rank' are ignored; if none rank, the setting is left untouched. For a "
                    "SEQUENCED job it re-runs PER PHASE from that phase's own rooms "
                    "(phase_runner._dispatch_active_phase), so a vacuum group then a mop "
                    "group each apply their own value; for an atomic job it fires once at "
                    "start. Best-effort for ordinary entries: a failed pre-call logs and "
                    "continues. NOT best-effort when mixed_mode_water_policy is 'safest' "
                    "— that entry RAISES and aborts the dispatch on a missing target or a "
                    "rejected select, because pushing safe water before a batch with dry "
                    "rooms is what stops them being wet-mopped. Absent = "
                    "no pre-call. Use per_room_live_settings instead when the device honors "
                    "mid-run per-room changes."
                ),
                "entry_fields": {
                    "field": {
                        "type": "str",
                        "required": True,
                        "description": (
                            "Canonical per-room field to read (e.g. 'fan_speed', "
                            "'water_level')."
                        ),
                    },
                    "rank": {
                        "type": "list[str]",
                        "required": True,
                        "description": (
                            "Allowed values in ASCENDING order; max-wins picks the "
                            "highest present across the selected rooms. Doubles as the "
                            "valid-value set (unrecognized room values are ignored). "
                            "Example fan: ['gentle','quiet','balanced','turbo','max']."
                        ),
                    },
                    "service": {
                        "type": "dict",
                        "required": True,
                        "description": (
                            "{'domain', 'service', 'value_key', optional "
                            "'target_role' or 'target_entity_id'}. PREFER target_role: "
                            "it names an entities-map role resolved at CALL time, so a "
                            "rescued (localized or renamed) entity receives the push. A "
                            "frozen target_entity_id is the PRE-RESCUE guess, because "
                            "these blocks are built before resolve_declared_entities runs. "
                            "The service is called with "
                            "{entity_id: resolved target_role or target_entity_id or the vacuum, "
                            "value_key: <wire value>}. Example: vacuum.set_fan_speed "
                            "with value_key='fan_speed'; select.select_option targeting "
                            "the mop-intensity select with value_key='option'."
                        ),
                    },
                    "value_map": {
                        "type": "dict[str, Any] | null",
                        "required": False,
                        "description": (
                            "Optional canonical->wire value map. Identity passthrough "
                            "when absent (Roborock fan/water values already match the "
                            "wire)."
                        ),
                    },
                    "mixed_mode_water_policy": {
                        "type": "str | null",
                        "required": False,
                        "values": ["safest"],
                        "description": (
                            "Mixed-batch safety for a device-GLOBAL water/mop-intensity "
                            "select, which cannot be zeroed per room. Declare 'safest' so "
                            "a batch containing BOTH mop rooms and vacuum-only rooms "
                            "picks the lowest rung (off) instead of max-wins — otherwise "
                            "the dry rooms get wet-mopped. Under-mop is accepted over "
                            "wet-mop. A single-mode batch keeps max-wins. Omit on entries "
                            "where max-wins is always right (a fan entry must NOT carry "
                            "it, or suction drops to the weakest room's setting). "
                            "Read by dispatch/manager.py."
                        ),
                    },
                },
            },
            "room_fields": {
                "type": "dict[str, dict]",
                "required": False,
                "description": (
                    "Per-canonical-field rename + value mapping for the "
                    "per-room payload entries. Keys are canonical field "
                    "names the framework writes internally; values are "
                    "{field_name, value_map} dicts that control how each "
                    "field appears on the wire. Absent canonical keys "
                    "fall back to identity (canonical name, no value "
                    "transform). field_name=null omits the field entirely."
                ),
                "canonical_fields": [
                    "fan_speed",
                    "clean_mode",
                    "clean_intensity",
                    "water_level",
                    "edge_mopping",
                    "path_type",
                ],
                "entry_fields": {
                    "field_name": {
                        "type": "str | null",
                        "required": False,
                        "description": (
                            "Wire field name to use for this canonical field. "
                            "Set to null to omit the field from the payload "
                            "entirely (for brands that don't expose it)."
                        ),
                    },
                    "value_map": {
                        "type": "dict[str, Any] | null",
                        "required": False,
                        "description": (
                            "Maps canonical string values to the brand-"
                            "specific wire values. Lookup is by str(value) — "
                            "booleans and other non-string canonical values "
                            "are stringified before lookup. Values not in "
                            "the map pass through unchanged. Set to null or "
                            "omit for identity passthrough."
                        ),
                    },
                },
            },
        },
    },

    # === CAPABILITIES =====================================================

    "capabilities": {
        "type": "dict",
        "required": False,
        "description": (
            "Explicit capability flag declarations. Override or supplement "
            "the entity-presence-based capability detection in capabilities.py. "
            "For code adapters these are set from known hardware specs. "
            "For config adapters these are set by the user in the UI."
        ),
        "fields": {
            # --- zone clean: the whole sub-vocabulary shipped undeclared. Note the two
            # brands express zone limits in DIFFERENT units (Eufy side-length metres,
            # Roborock area m2), so a consumer must not assume one shape. ---
            "supports_zone_clean": {"type": "bool", "required": False},
            "supports_zone_repeat": {
                "type": "bool",
                "required": False,
                "description": (
                    "Whether the zone-clean command accepts a repeat count. False "
                    "(or omitted zone_passes_max/passes_max in dispatch) normalizes "
                    "clean_times to 1 rather than shipping it verbatim. "
                    "⚠ BRANCH-SCOPED, AND DELIBERATELY SO (A6). This is read at exactly "
                    "ONE site — dispatch/manager.py, inside the NON-device_mm branch. A "
                    "`dispatch.zone_coords: device_mm` brand (Roborock app_zoned_clean) "
                    "never consults it: that branch clamps with "
                    "`min(clean_times, zone_passes_max or passes_max or 3)` regardless. "
                    "THE SCOPING IS A STATED EDGE, NOT AN UNFINISHED WAVE: RP-022/RF-23 "
                    "enumerated the hoist set as zone_max plus min/max area and side "
                    "bounds, and closed with 'Roborock's device_mm clamp unchanged'; "
                    "Q12 is likewise scoped to Eufy zones, verbatim, in the decision "
                    "register and in the in-code comment. "
                    "⚠ DO NOT 'FINISH' IT BY CLAMPING repeat TO 1 ON device_mm. The two "
                    "branches carry repeat differently: the else branch puts it in a "
                    "NAMED field (`clean_times`), where 1 is a harmless no-op, while "
                    "device_mm puts it as the 5th POSITIONAL element of every rect. A "
                    "brand that genuinely accepts no repeat count needs a FOUR-element "
                    "rect, so repeat=1 would still ship the element the declaration says "
                    "does not exist — the hoist would not deliver the contract."
                ),
            },
            "zone_max": {
                "type": "int",
                "required": False,
                "description": "Maximum number of zones accepted in a single dispatch.",
            },
            "zone_max_side_m": {
                "type": "float",
                "required": False,
                "description": "Max zone side length in metres (Eufy-style limit).",
            },
            "zone_min_side_m": {
                "type": "float",
                "required": False,
                "description": "Min zone side length in metres (Eufy-style limit).",
            },
            "zone_max_area_m2": {
                "type": "float",
                "required": False,
                "description": "Max zone area in m2 (Roborock-style limit).",
            },
            "zone_min_area_m2": {
                "type": "float",
                "required": False,
                "description": "Min zone area in m2 (Roborock-style limit).",
            },
            "supports_mop_features": {"type": "bool", "required": False},
            "supports_water_control": {"type": "bool", "required": False},
            "supports_path_control": {"type": "bool", "required": False},
            # The pass-density axis the card calls Cleaning Path — NOT the go-to flag
            # above, which dispatch_goto reads. A brand declares this only when it can
            # DERIVE it; otherwise it stays absent, which means "nobody established
            # this" and is a third state the card must not collapse to False.
            "supports_cleaning_path": {"type": "bool", "required": False},
            "supports_goto": {"type": "bool", "required": False},
            "supports_edge_mopping": {"type": "bool", "required": False},
            "supports_mop_wash": {"type": "bool", "required": False},
            "supports_mop_dry": {"type": "bool", "required": False},
            "supports_empty_dust": {"type": "bool", "required": False},
            "supports_robot_position": {"type": "bool", "required": False},
            "supports_station_water": {"type": "bool", "required": False},
            "position_lock_reliable": {"type": "bool", "required": False},
            "rooms_unique_per_job": {"type": "bool", "required": False},
            "supports_room_profiles": {
                "type": "bool",
                "required": False,
                "description": (
                    "Whether the card shows the reusable room-PROFILES section. "
                    "Default True. Set False for brands with a single editable "
                    "per-room field (Roborock: fan only), where a profile would be "
                    "degenerate — the editor hides the section."
                ),
            },
            "honors_clean_order": {
                "type": "bool",
                "required": False,
                "description": (
                    "Whether the device cleans rooms in the dispatched queue order. "
                    "Default True (Eufy send_command). Set False for brands that "
                    "path-optimize and ignore the order (Roborock app_segment_clean, "
                    "unless an order is set in the vacuum's app) — the card surfaces "
                    "an 'order is advisory' note at run start."
                ),
            },
        },
    },

    "live_transition": {
        "type": "dict",
        "required": False,
        "description": (
            "Live room-rollover orchestration. Controls how the framework advances "
            "the current room during a running job. Absent = the Eufy-style "
            "counter-plateau / timing heuristic over the job-segmenter engine."
        ),
        "fields": {
            "enabled": {
                "type": "bool",
                "required": False,
                "description": (
                    "Whether live rollover runs at all. Default: True. False "
                    "disables in-run room advancement (the job still finalizes)."
                ),
            },
            "rollover_kinds": {
                "type": "list[str]",
                "required": False,
                "description": (
                    "Which counter-boundary kinds advance the room for counter-"
                    "driven brands (Eufy): subset of wash_plateau/transit/area_jump. "
                    "Ignored when native_transition_source is set."
                ),
            },
            "native_transition_source": {
                "type": "bool",
                "required": False,
                "description": (
                    "When True, rollover FOLLOWS the brand's native live-room signal "
                    "(entities.active_cleaning_target — a room NAME, e.g. Roborock "
                    "current_room) instead of the counter/timing heuristic: the "
                    "signal is matched to a job TARGET room by name slug (transit "
                    "rooms not in the job are ignored), the previous confirmed target "
                    "is completed when the signal moves, and current is set directly "
                    "to the new target (order-agnostic — the device path-optimizes). "
                    "Assumes rooms_unique_per_job. Default: False (Eufy counter/timing "
                    "path, untouched)."
                ),
            },
        },
    },

    "external_mid_run_statuses": {
        "type": "list",
        "required": False,
        "description": (
            "task_status strings meaning the robot docked MID-run and will resume "
            "(mop wash / dust empty / recharge-resume). The external-run finalizer "
            "holds the run open while task_status is one of these instead of closing "
            "it at the dock, so a vacuum->mop run stays one multi-segment record."
        ),
    },

    "external_run": {
        "type": "dict",
        "required": False,
        "description": (
            "External (app-started) run capture options."
        ),
        "fields": {
            "queue_from_active_segments": {
                "type": "bool",
                "required": False,
                "description": (
                    "TRUE when the live-map camera exposes the run's queue snapshot on its "
                    "`active_segments` attribute (Dreame): the rooms the user selected AND the "
                    "tap ORDER, persisted post-dock. Read at finalize as the GROUND-TRUTH queue "
                    "for the external record — drives `queued_room_ids` + `not_reached_room_ids` "
                    "(queued but never accrued swept area), independent of the pose inference. "
                    "Default: False — a brand with no such snapshot keeps the pose-only path."
                ),
            },
        },
    },

    # === SETTINGS SELECTS (external-run capture) ===========================

    "settings_selects": {
        "type": "dict",
        "required": False,
        "description": (
            "Global select entities that reflect the current room's per-room "
            "settings while a job runs. Used to recover per-room settings for "
            "app-started (external) jobs, which the integration did not dispatch. "
            "Maps a canonical setting key (clean_mode/fan_speed/water_level/"
            "clean_intensity/mop_intensity) to {entity_id, value_map}, where "
            "value_map (optional) normalizes raw firmware strings to canonical."
        ),
    },

    # === MAINTENANCE COMPONENTS ===========================================

    "maintenance_components": {
        "type": "dict[str, dict]",
        "required": False,
        "description": (
            "Maintenance component catalog. Keyed by component ID. "
            "Defines which components the firmware exposes as replacement "
            "counters and their display metadata and interval configuration. "
            "Absent = maintenance view empty, degrades gracefully."
        ),
        "entry_fields": {
            "sensor_suffix": {
                "type": "str | null",
                "required": True,
                "description": (
                    "Full suffix appended to 'sensor.{object_id}_' to form the "
                    "replacement counter sensor entity ID (e.g. 'filter_remaining' "
                    "-> sensor.{object_id}_filter_remaining). ABSENT when the "
                    "integration publishes no counter for this component — it then "
                    "sources from the one clock entity the user picked for the "
                    "vacuum, since every uncounted component wants the same thing: "
                    "hours the machine has run."
                ),
            },
            "proxy_for": {
                # `str | null` like `sensor_suffix` and `label_key`: the projection emits this
                # key for EVERY component (an explicit field list cannot conditionally omit
                # one), so a component that declares no proxy arrives as None.
                "type": "str | null",
                "required": False,
                "description": (
                    "Component id whose sensor THIS component borrows when it has no "
                    "counter of its own. Removed 2026-09-12 and RESTORED 2026-09-14: it "
                    "was deleted because a borrowed counter is not monotonic from the "
                    "borrower's side — resetting the source part dropped the borrower to "
                    "zero and it silently read brand new — but that failure belonged to "
                    "the old point-value maths. core/usage_accumulator.py re-baselines on "
                    "a move against expectation and books nothing, so the source part's "
                    "reset no longer touches the borrower's total. Prefer it over the "
                    "per-vacuum clock where the adapter can name the counter itself: it "
                    "needs no user choice, and on Eufy the borrowed sensor carries a "
                    "`usage_hours` attribute, so direction is DECLARED and the component "
                    "never spends a reading learning it. Resolution order is own sensor > "
                    "proxy > picked clock. A component with a proxy and no counter of its "
                    "own should also set `maintenance_only`: a borrowed counter can say "
                    "how long the machine ran, never how worn THIS part is, so it must "
                    "not drive a Replacement row."
                ),
            },
            "reset_button": {
                "type": "dict",
                "required": False,
                "description": (
                    "Resolves the upstream replacement-counter reset button. "
                    "{'entity_suffixes': [str] appended to 'button.{object_id}_' "
                    "tried in order; 'token_sets': [[str]] each an all-tokens-"
                    "must-match registry fallback}. Absent = no reset button."
                ),
            },
            "default_interval_hours": {
                "type": "float",
                "required": True,
                "description": (
                    "Manufacturer guide recommendation. Never changes. "
                    "Reference anchor for the user's configured interval."
                ),
            },
            "max_interval_hours": {
                "type": "float",
                "required": True,
                "description": (
                    "Ceiling for user-configured interval override. "
                    "Set above default to allow light-use extension."
                ),
            },
            "label": {
                "type": "str",
                "required": True,
                "description": "Human-readable component name for display.",
            },
            "label_key": {
                "type": "str | null",
                "required": False,
                "description": (
                    "Per-brand DISPLAY key. The component key is canonical (e.g. "
                    "main_brush); a brand that keeps its own display word points "
                    "label_key at its translated vocab.maintenance_component entry "
                    "(Eufy main_brush -> 'rolling_brush' -> 'Rolling Brush'). Absent "
                    "= the card uses the component key. Core owns the key; the brand "
                    "keeps the word."
                ),
            },
            "icon": {
                "type": "str",
                "required": True,
                "description": "MDI icon string.",
            },
            "maintenance_only": {
                "type": "bool",
                "required": False,
                "description": (
                    "When True, surface the component only as a Maintenance item "
                    "(integration-tracked interval), never as a Replacement row. "
                    "For cleanables with no service-life replacement curve (e.g. "
                    "the cleaning tray). Absent = False."
                ),
            },
        },
    },

    # === UPKEEP CATALOG ===================================================
    # Display data for the per-component upkeep guides shown in the card.
    # Pure strings — no logic. Replaced wholesale for a brand port.

    "upkeep_catalog": {
        "type": "dict",
        "required": False,
        "description": (
            "Per-model upkeep guide catalog. Display data only — pure strings, "
            "no logic. The framework reads model_names to label the maintenance "
            "view, then resolves the guide by REGIME: the model code resolves a "
            "regime via model_key_regimes and key_guides supplies i18n KEYS, which "
            "the CARD resolves in the READER's own language. The backend carries no "
            "guide words at all. "
            "ONE ROUTING. There was a second — per-FAMILY prose (model_guide_families "
            "+ guide_library + guide_translations), removed 2026-09-12 once every "
            "adapter had moved off it. It chose translated text by HA INSTANCE "
            "language, which is the wrong axis: two people reading one card in "
            "different languages got the same words. Moving the choice to the card is "
            "the fix, and it is why the backend holds keys instead of sentences. "
            "Absent = upkeep view falls back to component labels only with no "
            "step-by-step instructions."
        ),
        "fields": {
            "model_names": {
                "type": "dict[str, str]",
                "required": False,
                "description": (
                    "Maps device model code (as reported by the vacuum entity's "
                    "'detected_model' attribute) to a human-readable display name. "
                    "Example: {'T2351': 'Robovac X10 Pro Omni'}."
                ),
            },
            # REMOVED 2026-09-12 — guide_translations, model_guide_families,
            # guide_family_names and guide_library. The per-FAMILY prose routing they
            # described had no adapter left once all three ported to keys. A declared field
            # nothing supplies and nothing reads is configuration that looks supported.
            "model_key_regimes": {
                "type": "dict[str, str]",
                "required": False,
                "description": (
                    "KEY ROUTING. Maps device model code to a REGIME id — the guide "
                    "equivalent of model_guide_families, but derived from measured "
                    "hardware rather than authored per model. Dreame's id is readable "
                    "back to the three fields that produced it. "
                    "Example: {'dreame.vacuum.r2469a': 'pad|wash+empty|yes'}."
                ),
            },
            "key_guides": {
                "type": "dict[str, dict[str, dict]]",
                "required": False,
                "description": (
                    "KEY ROUTING. Two-level dict: regime_id → component_key → "
                    "{'steps': list[str], 'notes': list[str]}, where every list item is "
                    "an i18n KEY, not text. Component keys must match the CANONICAL "
                    "maintenance_components keys, exactly as guide_library's do — a key "
                    "guide under a component with no maintenance_components row never "
                    "reaches a screen, and one under a name the brand does not use "
                    "produces a second card for an object that already has one. "
                    "The regime also GATES guide-only cleanables: a maintenance_only "
                    "component with no sensor is shown only when the model's regime "
                    "lists it. No frequency field — a key guide states none."
                ),
            },
        },
    },

    # === WATER MODEL CONFIGS ==============================================
    # Hardware water-tank constants per model. Pure measurements — no logic.

    "water_model_configs": {
        "type": "dict[str, dict]",
        "required": False,
        "description": (
            "Per-model physical water-tank dimensions. Each entry maps a "
            "device model code to the measured hardware capacities. These "
            "are not calculated values — they must be measured on real "
            "hardware. The estimator reads these to convert tank-percent "
            "deltas into ml. "
            "Absent = water estimation falls back to flow-rate-only and "
            "cannot report actual tank-level deltas."
        ),
        "entry_fields": {
            "robot_internal_tank_ml": {
                "type": "float",
                "required": True,
                "description": (
                    "Capacity of the robot's onboard water reservoir in ml, measured "
                    "on real hardware. REPORTED ONLY: "
                    "planning/run_plan.py::estimate_job_water_usage reads it once and "
                    "echoes it straight into the returned estimate dict — no "
                    "calculation consults it. "
                    "⚠ was: \"Used to convert wash-frequency intervals into volume.\" "
                    "— false; that arithmetic uses dock_wash_overhead_ml_per_cycle and "
                    "the wash-cycle count, never this field. Still `required: True` on "
                    "purpose (EST-CLAMP-1, stated at the read): every port measures it "
                    "because folding it into the estimate — per-refill capping? "
                    "overhead timing? — is a design question for a dedicated "
                    "follow-up, not a one-line fix. Do not size or debug the water "
                    "estimate against this number; it cannot move it."
                ),
            },
            "dock_clean_tank_capacity_ml": {
                "type": "float",
                "required": False,
                "description": (
                    "Capacity of the dock's clean-water tank in ml. "
                    "Omit for models with no dock clean tank (no mop station). "
                    "Used to convert station_clean_water_percent deltas into ml."
                ),
            },
            "dock_wash_overhead_ml_per_cycle": {
                "type": "float",
                "required": False,
                "description": (
                    "Measured water consumption per mop-wash cycle, in ml. "
                    "Subtracted from the total dock-water delta to isolate "
                    "the floor-mopping water from the post-job wash water. "
                    "Omit for models with no dock wash cycle."
                ),
            },
            "water_rates": {
                "type": "dict[str, float]",
                "required": False,
                "description": (
                    "Per-water-level flow rate in ml/min, keyed by the LOWERCASED "
                    "canonical water level ('off'/'low'/'medium'/'high'). Overrides the "
                    "framework's generic rate table when estimating a run's water use. "
                    "Omit to use the generic table. Read by planning/run_plan.py."
                ),
            },
            # Undeclared until 2026-08-15 while being READ by
            # planning/run_plan.py::estimate_job_water_usage and DOCUMENTED at doc 22
            # §... with a worked example. entry_fields IS enforced
            # (validate_against_schema recurses into it, unknown-key rejection
            # included), so a porter following the doc wrote this key, hit
            # save_adapter_config, and got "key(s) not declared in the schema".
            # Our own code adapters never hit it -- they bypass the schema walk.
            # ⚠ this note cited "run_plan.py:539" and the description below named
            # `_build_effective_start_plan` until 2026-08-24. Both had rotted into dead
            # ends: :539 is blank space inside the wash-cycle-count block, and
            # _build_effective_start_plan never touches this key -- a reader chasing
            # either one concludes the key is unused, or edits the wrong plan-assembly
            # path. Cite the FUNCTION, not the line.
            "low_clean_water_margin_ml": {
                "type": "float",
                "required": False,
                "description": (
                    "Dock clean-tank remaining, in ml, at or below which the run plan "
                    "raises the 'low clean water' margin warning. Default 300.0 (Eufy "
                    "dock tuning) -- the one water key that truly defaults rather than "
                    "falling back to flow-rate-only. Read in "
                    "planning/run_plan.py::estimate_job_water_usage (the water block)."
                ),
            },
        },
    },

    # === PLUGGABLE ENGINES + LATE-ADDED BLOCKS =============================
    #
    # These blocks shipped before they were declared here. The schema had no runtime
    # importer, so nothing noticed: `_validate` in tests/adapters/test_adapter_contract.py
    # walks ADAPTER_CONFIG_SCHEMA and is structurally blind to a config key the schema
    # omits. `test_no_undeclared_top_level_keys` now asserts the inverse direction, so a
    # future block cannot ship undeclared.
    #
    # Nested shapes are intentionally NOT enumerated for the engine blocks: several are
    # already validated at registration by registry._validate_adapter (mapping,
    # job_segmenter, room_attribution, room_profiles), and declaring a nested field here
    # incorrectly would produce false conformance failures. Declaring the block is what
    # closes the blind spot; tightening the interiors is a separate, additive step.

    "mapping": {
        "type": "dict",
        "required": False,
        "description": (
            "Pluggable MAP segmenter engine selection + tuning (doc 22 §13a). "
            "Engine name and tuning keys are validated at registration by "
            "registry._validate_adapter. Absent => the framework default engine."
        ),
    },

    "map_state_source": {
        "type": "dict",
        "required": False,
        "description": (
            "Read the provider's own map segmentation instead of segmenting an image "
            "(doc 22 §13a.2). Absent => no provider-side room source."
        ),
    },

    "goto": {
        "type": "dict",
        "required": False,
        "description": (
            "Go-to (cruise-to-a-point) service declaration: service_domain / service_name "
            "and x_field / y_field for the device-mm coordinate. Consumed by "
            "dispatch/manager.py::dispatch_goto; gated by capabilities.supports_path_control. "
            "Interior not validated (opaque, like map_state_source)."
        ),
    },

    "zone": {
        "type": "dict",
        "required": False,
        "description": (
            "DEDICATED zone-clean service declaration (a brand whose zone clean is its own "
            "service rather than a send_command verb — Dreame's vacuum_clean_zone): "
            "service_domain / service_name, zone_field / repeats_field, zone_coords, "
            "zone_passes_max. Consumed by dispatch/manager.py::dispatch_zone_clean; gated by "
            "capabilities.supports_zone_clean. Brands whose zone rides a send_command verb use "
            "dispatch.zone_command instead. Interior not validated (opaque, like goto)."
        ),
    },

    "map_render": {
        "type": "dict",
        "required": False,
        "description": (
            "VA-owned client-side map render declaration (doc 22 §13a.3). Presence is "
            "the gate for supports_va_render — presence only; the interior is not "
            "validated. The gate is one line in core/manager.py::get_dashboard_snapshot "
            "(`supports_va_render = isinstance(_adapter_cfg.get(\"map_render\"), dict)`), "
            "exported in that same snapshot dict. "
            "⚠ was: \"core/manager.py ~:4055\", a line pointer that no longer lands on "
            "the gate. What :4055 held when that pointer was written is not recoverable "
            "without the sha it was written against, so this note does NOT say — an "
            "earlier draft of this correction guessed, and guessed wrong. Cite the "
            "function, not the line."
        ),
    },

    "device_clean_order": {
        "type": "dict",
        "required": False,
        "description": (
            "DEVICE-side clean order — the order the robot itself will clean rooms in, "
            "which on a path-optimising brand overrides its own optimisation. Absent (or "
            "enabled False) => the brand has no such concept: no read, and no clean-order "
            "sensor is created. `read.via` names the acquisition strategy and is the "
            "REPOINT SEAM (today only 'v1_debug_log'); an unimplemented via reads as "
            "unavailable, never as an empty order. Consumed by clean_order/manager.py."
        ),
    },

    "job_segmenter": {
        "type": "dict",
        "required": False,
        "description": (
            "Pluggable JOB/run segmenter engine + threshold tuning (doc 22 §13a.1). "
            "NOTE: an absent block does NOT mean 'no segmentation' — the resolver falls "
            "back to the Eufy counter engine, not to noop. A brand that emits no counter "
            "signal must declare an explicit engine."
        ),
    },

    "room_attribution": {
        "type": "dict",
        "required": False,
        "description": (
            "Pluggable room-attribution engine (doc 22 §13a.4) — decides which room a "
            "captured run segment belongs to. Absent => the Eufy anchor-winding engine, "
            "which a brand with no pose/anchor signal cannot satisfy."
        ),
    },

    "room_profiles": {
        "type": "dict",
        # REQUIRED, and it always was in effect: registry._validate_adapter rejects
        # an absent (or empty) block outright, deliberately, since 2026-08-07 -- an
        # adapter that declares nothing used to inherit the framework catalog, which
        # was Eufy's vocabulary, and a Roborock room then stored `fan_speed: "Max"`
        # and applied NO SUCTION AT ALL.
        #
        # This flag said False until 2026-08-15, and the gap only bit the CONFIG
        # path: validate_adapter_config() (the save_adapter_config service) honoured
        # the flag and saved happily, then registration refused the stored config --
        # landing the failure exactly where registry's own docstring says it must
        # not ("fails here rather than at the first clean"). Code adapters never
        # noticed because they do not go through the schema walk.
        #
        # The schema still cannot express the whole rule: `{}` is also rejected, and
        # `required` has no way to say non-empty. The schema is a FLOOR, not the
        # contract -- see tests/unit/test_adapter_config_parity.py.
        "required": True,
        "description": (
            "Adapter-declared room profile catalog / overrides (doc 22 §13d). "
            "REQUIRED: registration fails without it, and an empty dict fails too "
            "-- a brand with zero profile vocabulary can resolve nothing. "
            "Enforced in full by registry._validate_adapter."
        ),
    },

    "anomaly": {
        "type": "dict",
        "required": False,
        "description": (
            "Anomaly-detection thresholds for run sanity checks (doc 22 §13c)."
        ),
    },

    "wash_frequency_bounds": {
        "type": "dict",
        "required": False,
        "description": (
            "Bounds for the mop-wash cadence control, in minutes (doc 22 §17a). "
            "planning/run_plan.py reads these; the learning estimator historically "
            "hardcoded the Eufy X10 range instead."
        ),
        "fields": {
            "default": {"type": "float", "required": False},
            "min": {"type": "float", "required": False},
            "max": {"type": "float", "required": False},
        },
    },

    "cleaning_time_unit": {
        "type": "str",
        "required": False,
        "description": (
            "Unit of the vacuum's bare-number cleaning-time counter — \"min\" or \"s\" "
            "(doc 22 §14d). Roborock reports minutes; Eufy reports seconds. Omitted => "
            "the framework default. This is the ONE BrandFacts property only Roborock "
            "declares, so it is the seam most likely to be missed by an Eufy-anchored test."
        ),
    },

    "model_family": {
        "type": "str",
        "required": False,
        "description": (
            "Coarse hardware family (e.g. \"x10\", \"s6\") used to select model-specific "
            "behavior and maintenance catalogs. Shipped by the Eufy adapter and consumed "
            "by capability detection; previously undeclared in both the schema and doc 22."
        ),
    },

    "capability_hints": {
        "type": "dict",
        "required": False,
        "description": (
            "Explicit capability declarations fed INTO runtime detection "
            "(core/capabilities.detect_capabilities). Distinct from the `capabilities` "
            "block above, which is the adapter's own declared capability set — the two "
            "share key names but are different dictionaries with different consumers. "
            "⚠ A HINT IS NOT UNIFORMLY AUTHORITATIVE, AND THIS SAID IT WAS UNTIL "
            "2026-08-24 (A4). detect_capabilities applies TWO rules, and which one a "
            "key gets is not visible from here. "
            "AUTHORITATIVE (`_hint_wins` — a declared False is binding): "
            "supports_water_control, supports_edge_mopping, supports_passes, "
            "supports_custom_room_config, supports_room_clean, supports_zone_clean, "
            "supports_goto. "
            "PERMISSIVE (hint OR live entity presence — a declared False is OVERRIDDEN "
            "when the entity resolves): supports_mop_features, supports_mop_wash, "
            "supports_mop_dry, supports_empty_dust, supports_path_control, "
            "has_attribute_rooms. "
            "So a porter declaring `supports_mop_wash: False` for a brand that "
            "categorically cannot wash a mop is silently overridden the moment a "
            "wash-mop button resolves by name-token match on any sibling entity. "
            "THE SPLIT IS BY DESIGN, not a defect: the code's own comment reserves "
            "`_hint_wins` for 'capabilities a brand can categorically NOT do'. What was "
            "wrong is only this description claiming the strong rule for all twelve. If "
            "a permissive key needs to become binding for your brand, move it into the "
            "`_hint_wins` set rather than declaring False and expecting it to hold."
        ),
    },
}


# ---------------------------------------------------------------------------
# anchor: INYA5T84  runtime validation is the SAME walk as the tests; severity by source
# Schema walker — RP-033/RF-32.
#
# Originally lived only in tests/adapters/test_adapter_contract.py as a
# pytest-only ``_validate`` helper: ADAPTER_CONFIG_SCHEMA (above) was a
# documented contract nothing at runtime ever actually enforced --
# save_adapter_config (services/adapter_config.py) checked exactly two keys
# by hand before registering a config over whatever adapter was live.
# Extracted here so the SAME walk backs both the test suite and the real
# save-path (services/adapter_config.py._handle_save_adapter_config calls
# validate_adapter_config() before persisting/registering) -- one
# implementation, not two that can drift apart.
# ---------------------------------------------------------------------------

#: Schema "type" strings describe a family, not an exact class. We map the
#: outer container only -- "list[str]" checks list-ness, not element types,
#: since the schema's own entry_fields / nested rules cover element shape
#: where it matters. A trailing "| null" (or "| None") permits None.
#: Unrecognised type strings (e.g. "dict[str, Any]") fall back to the outer
#: container so the walker never spuriously fails on an exotic annotation.
_TYPE_FAMILIES: dict[str, tuple[type, ...]] = {
    "str": (str,),
    "bool": (bool,),
    # bool is a subclass of int in Python; the schema's "int" fields are
    # never meant to accept True/False, so exclude bool explicitly below.
    "int": (int,),
    "float": (int, float),  # ints are acceptable where a float is declared
    "dict": (dict,),
    "list": (list,),
}


def _type_ok(value: Any, type_str: str) -> bool:
    """Return True if ``value`` matches the schema ``type_str`` family.

    Only the outer container is checked. "| null" / "| None" permits None.
    """
    allow_none = False
    spec = type_str.strip()
    for suffix in ("| null", "| none", "|null", "|none"):
        if spec.lower().endswith(suffix):
            allow_none = True
            spec = spec[: -len(suffix)].strip()
            break

    if value is None:
        return allow_none

    # Outer container family: take the text before any "[" generic args.
    outer = spec.split("[", 1)[0].strip()

    if outer == "int":
        # bool is a subclass of int — reject it for genuine int fields.
        return isinstance(value, int) and not isinstance(value, bool)
    if outer == "float":
        return isinstance(value, (int, float)) and not isinstance(value, bool)

    families = _TYPE_FAMILIES.get(outer)
    if families is None:
        # Unknown family ("Any", etc.) — don't fail the walk on it.
        return True
    return isinstance(value, families)


def validate_against_schema(config: Any, schema: dict[str, dict], path: str = "") -> list[str]:
    """Recursively validate ``config`` against a schema node.

    Returns a list of human-readable violation strings; empty == conformant.
    Walks: required keys, type families, enum ``values`` membership, nested
    ``fields`` (fixed sub-schema), and ``entry_fields`` (per-entry required
    sub-keys for catalog dicts/lists).

    Generic over ``schema`` (not bound to ADAPTER_CONFIG_SCHEMA) so it can
    recurse into a ``fields``/``entry_fields`` sub-schema, and so the test
    suite's own validator-unit-tests can exercise it against small ad hoc
    schemas. ``validate_adapter_config`` below is the production entry point
    bound to the real schema.

    A top-level-or-nested key whose name starts with "_" is exempt from the
    "unknown key" check at every level: RP-033/VAC-3 stashes adapter-internal
    bookkeeping (e.g. the code adapters' full entity_candidates) under such a
    key on the registered config, deliberately NOT part of the user-facing
    schema surface a stored/config adapter would ever declare.
    """
    issues: list[str] = []

    if not isinstance(config, dict):
        return [f"{path or '<root>'}: expected dict, got {type(config).__name__}"]

    # UNKNOWN KEYS (RC-1). The loop below iterates the SCHEMA, so without this a key the
    # schema does not declare is never looked at — the walker reported an identical (empty)
    # result for a clean config and for one carrying a typo'd top-level block plus a made-up
    # entity key. That is the whole reason the "contract, as data" artifact could sit ~10
    # blocks behind what shipped without a single test going red.
    #
    # Only applied where the schema actually enumerates the shape. TEN top-level blocks are
    # declared as bare `dict` with neither `fields` nor `entry_fields`, so the recursion
    # below never reaches them; they are legitimately open-ended and asserting there would
    # be noise, not a contract. Written out in full, because the count is the part that
    # rots: settings_selects, mapping, map_state_source, map_render, device_clean_order,
    # job_segmenter, room_attribution, room_profiles, anomaly, capability_hints.
    # ⚠ this said "Nine blocks ... (settings_selects, mapping, map_render, room_profiles,
    # …)" until 2026-08-24, and was one short -- most likely map_state_source or
    # device_clean_order landed after the note and nobody reconciled it. A count is
    # checkable and somebody will check it; finding ten under a claim of nine reads as rot
    # and casts doubt on the surrounding (correct) reasoning. Recount by AST-walking
    # ADAPTER_CONFIG_SCHEMA for `type: dict` entries carrying neither key.
    unknown = sorted(
        k for k in (set(config) - set(schema))
        if not (isinstance(k, str) and k.startswith("_"))
    )
    if unknown:
        issues.append(
            f"{path or '<root>'}: key(s) not declared in the schema: {unknown}"
        )

    for key, spec in schema.items():
        loc = f"{path}.{key}" if path else key
        present = key in config

        if spec.get("required", False) and not present:
            issues.append(f"{loc}: required key missing")
            continue
        if not present:
            continue

        value = config[key]
        type_str = spec.get("type", "")

        if type_str and not _type_ok(value, type_str):
            issues.append(
                f"{loc}: expected type {type_str!r}, got {type(value).__name__}"
            )
            # Type is wrong — deeper checks would be noise.
            continue

        # Enum membership. For scalar fields value is the member; for list
        # fields every element must be a member.
        allowed = spec.get("values")
        if allowed is not None and value is not None:
            members = value if isinstance(value, list) else [value]
            for m in members:
                if m not in allowed:
                    issues.append(
                        f"{loc}: value {m!r} not in allowed {allowed}"
                    )

        # Nested fixed sub-schema.
        fields = spec.get("fields")
        if fields and isinstance(value, dict):
            issues.extend(validate_against_schema(value, fields, loc))

        # Catalog entry_fields: applies to each entry of a dict-of-dicts or
        # each element of a list-of-dicts.
        entry_fields = spec.get("entry_fields")
        if entry_fields:
            if isinstance(value, dict):
                entries = [(f"{loc}[{k!r}]", v) for k, v in value.items()]
            elif isinstance(value, list):
                entries = [(f"{loc}[{i}]", v) for i, v in enumerate(value)]
            else:
                entries = []
            for entry_loc, entry in entries:
                issues.extend(validate_against_schema(entry, entry_fields, entry_loc))

    return issues


def validate_adapter_config(config: Any) -> list[str]:
    """Validate ``config`` against ADAPTER_CONFIG_SCHEMA. Empty list = clean.

    The SAVE-door entry point: services/adapter_config.py calls this BEFORE
    persisting/registering a stored (UI/service-authored) adapter config, so a
    config missing a required block (entities, dispatch, dispatch.template,
    dispatch.service_domain, dispatch.service_name, ...) is refused up front
    instead of silently shadowing the live adapter with every omitted block
    falling through to that block's own absent-default behaviour.

    ⚠ IT IS NOT "THE PRODUCTION ENTRY POINT", which is what this docstring said
    until 2026-08-24 (ledger C32). This function has exactly ONE caller in
    ``custom_components/``: ``services/adapter_config.py::_handle_save_adapter_config``.
    THE STARTUP LOAD DOOR DOES NOT PASS THROUGH HERE.
    ``config_loader.load_stored_adapter_configs`` calls
    ``registry.register_adapter_config`` directly, and that runs
    ``registry._validate_adapter`` — a hand-written
    block-by-block check with NO unknown-key rejection and no schema walk. So the
    same stored config can be REFUSED at save time for a key the schema does not
    declare and REGISTERED SILENTLY at the next restart from storage. Code adapters
    never touch this function at all (both shipped brands register via
    ``register_brand_adapter``), which is the same asymmetry ``const.py`` records
    above ``HA_ACTIVE_VACUUM_STATES``.

    A reader who takes an "unknown key is rejected" guarantee from this docstring
    and applies it to what is on disk gets the wrong answer. The gate is real; it
    covers one of the two doors. Closing the gap is a CODE change (route the load
    path through the same walk, or state a deliberate reason not to) and is not
    done here.
    """
    return validate_against_schema(config, ADAPTER_CONFIG_SCHEMA)
