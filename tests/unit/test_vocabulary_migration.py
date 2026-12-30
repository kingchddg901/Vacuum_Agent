"""The one-shot repair of rooms written under the framework's former Eufy default.

This rewrites SETTINGS ON A USER'S REAL ROOMS at startup, so the bar is higher than
"the happy path works". What matters as much as the rooms it repairs is the rooms it
declines to touch: a migration that over-reaches silently changes how somebody's vacuum
cleans, and there is no error to notice.

The dangerous rule is DROP. An early draft keyed it on "the brand declares no options
for this field", which reads correct and would have stripped ``clean_mode`` and
``water_level`` from every room on a Roborock S6 — that model declares no options for
them because its mop is not settable, not because the axis does not exist. MIG-5 pins
the distinction that averted it: absence of an OPTION LIST means "cannot judge"; only
absence from the brand's own PROFILES means "no such axis".

Coverage targets
----------------
[MIG-1] DROP: a field no declared profile carries is removed.
[MIG-2] RESET: an out-of-vocabulary value becomes the brand's default_profile value.
[MIG-3] in-vocabulary values are left exactly alone.
[MIG-4] a vacuum whose adapter declares nothing is SKIPPED, never guessed at.
[MIG-5] no option list declared → the field is not judged (the S6 safety case).
[MIG-6] the brand's own default being out-of-vocabulary is reported, not worked around.
[MIG-7] idempotent: the second run is a no-op, and an edited-back room stays edited.
[MIG-8] planning is pure — planning alone mutates nothing.
[MIG-9] the retired-value fold is subsumed without any retired-value map.
[MIG-10] A RETIRED value the brand aliases keeps its MEANING, not the default.
[MIG-11] a run that saw NO adapter does not latch the one shot; an install with no
         stored rooms does (nothing to come back for).
[MIG-12] a target that can NEVER be adjudicated defers quietly (DEBUG), and still
         defers — the C61 ruling moved the volume, not the latch.
[MIG-13] three corrupt shapes in the SAME walk — a non-dict maps bucket, a non-dict map
         bucket and two non-dict rooms — are skipped, not fatal, and not a `break`.
[MIG-14] the per-axis residue wrappers each pass their OWN field set. Asymmetric on
         purpose: swapping the two would redden both.
[MIG-15] an adapter declaring an empty `builtins` judges nothing, rather than treating
         every stored value as undeclared and dropping it.
"""

from __future__ import annotations

import logging

import pytest

from custom_components.eufy_vacuum.rooms.vocabulary_migration import (
    MIGRATION_KEY,
    migrate_room_vocabulary,
    plan_fan_speed_residue_repair,
    plan_room_vocabulary_migration,
    plan_water_level_residue_repair,
)

from tests.brand_catalogs import EUFY_BLOCK, SYNTHETIC_BLOCK, SYNTHETIC_VOCABULARY

_VAC = "vacuum.probe"


def _config(**overrides):
    cfg = {
        "adapter_id": "synthetic",
        "room_profiles": SYNTHETIC_BLOCK,
        "vocabulary": SYNTHETIC_VOCABULARY,
    }
    cfg.update(overrides)
    return cfg


def _data(rooms: dict, vacuum: str = _VAC) -> dict:
    return {"maps": {vacuum: {"map1": {"rooms": rooms}}}}


def _getter(config):
    return lambda vacuum_entity_id: config


def _room(**fields):
    base = {"room_id": 1, "name": "Kitchen"}
    base.update(fields)
    return base


# ---------------------------------------------------------------------------
# DROP
# ---------------------------------------------------------------------------

def test_drops_a_field_the_brand_declares_no_axis_for():
    """[MIG-1] Roborock's live case: rooms carrying ``clean_intensity``, which it omits
    from every profile on purpose, written there by core's Eufy-shaped default."""
    no_intensity = {
        **SYNTHETIC_BLOCK,
        "builtins": {
            name: {k: v for k, v in profile.items() if k != "clean_intensity"}
            for name, profile in SYNTHETIC_BLOCK["builtins"].items()
        },
        "custom_template": {
            k: v for k, v in SYNTHETIC_BLOCK["custom_template"].items()
            if k != "clean_intensity"
        },
    }
    data = _data({"1": _room(clean_intensity="Standard", fan_speed="SynthMid")})

    result = migrate_room_vocabulary(
        data=data, get_config=_getter(_config(room_profiles=no_intensity)),
    )

    room = data["maps"][_VAC]["map1"]["rooms"]["1"]
    assert "clean_intensity" not in room
    assert room["fan_speed"] == "SynthMid", "an unrelated field was touched"
    assert [c["action"] for c in result["changes"]] == ["drop"]


# ---------------------------------------------------------------------------
# RESET
# ---------------------------------------------------------------------------

def test_resets_an_out_of_vocabulary_value_to_the_brands_default():
    """[MIG-2] The live Ivy case: a room storing a fan speed absent from its brand's
    declared options, which dispatch skips entirely — the setting silently does nothing."""
    data = _data({"1": _room(fan_speed="Max")})   # Eufy's word, on a synthetic brand

    result = migrate_room_vocabulary(data=data, get_config=_getter(_config()))

    expected = SYNTHETIC_BLOCK["builtins"]["vacuum_quick"]["fan_speed"]
    assert data["maps"][_VAC]["map1"]["rooms"]["1"]["fan_speed"] == expected
    assert result["changes"][0]["action"] == "reset"
    assert result["changes"][0]["old"] == "Max"


def test_reset_does_not_pick_a_nearest_option():
    """[MIG-2b] The replacement is the DECLARED default, not the closest-looking value.

    "Nearest rung" would be a guess dressed as a fix, and the option lists are declared
    sets with no ordering to be nearest in. ``SynthMax`` is lexically closest to the
    stored ``Max``; the correct answer is the default profile's ``SynthMid``.
    """
    data = _data({"1": _room(fan_speed="Max")})
    migrate_room_vocabulary(data=data, get_config=_getter(_config()))
    assert data["maps"][_VAC]["map1"]["rooms"]["1"]["fan_speed"] == "SynthMid"


def test_leaves_in_vocabulary_values_completely_alone():
    """[MIG-3] The adversarial half: a correct room must come through byte-identical."""
    good = _room(
        fan_speed="SynthMax", water_level="SynthWet", clean_intensity="SynthDeep",
        clean_mode="vacuum_mop", path_type="narrow", clean_passes=2, edge_mopping=True,
    )
    data = _data({"1": dict(good)})

    result = migrate_room_vocabulary(data=data, get_config=_getter(_config()))

    assert result["changes"] == []
    assert data["maps"][_VAC]["map1"]["rooms"]["1"] == good


# ---------------------------------------------------------------------------
# Refusals — what it must NOT do
# ---------------------------------------------------------------------------

def test_skips_a_vacuum_whose_adapter_declares_nothing():
    """[MIG-4] No declaration is no licence. An unregistered or undeclared adapter must
    never authorise edits to stored rooms — there is nothing to judge them against."""
    data = _data({"1": _room(fan_speed="Max", clean_intensity="Standard")})

    result = migrate_room_vocabulary(data=data, get_config=lambda _v: None)

    assert result["changes"] == []
    assert data["maps"][_VAC]["map1"]["rooms"]["1"]["fan_speed"] == "Max"


def test_a_run_that_saw_no_adapter_does_not_burn_the_one_shot():
    """[MIG-11] The skip in MIG-4 must not also count as the repair having happened.

    Adapters are registered from the vacuum entities of OTHER integrations. On a cold
    boot those may not have set up yet, so every vacuum is skipped for want of a
    declaration — the same branch MIG-4 exercises. Latching there marked the repair done
    having judged nothing, and the rooms kept their bad values forever, silently.

    Observed on hardware before this guard: two full restarts repaired nothing, and a
    config-entry reload (by which point the vacuums existed) repaired all twenty rooms.
    """
    data = _data({"1": _room(fan_speed="Max", clean_intensity="Standard")})

    blind = migrate_room_vocabulary(data=data, get_config=lambda _v: None)

    assert blind["changes"] == []
    assert blind["latched"] is False
    assert MIGRATION_KEY not in data.get("migrations", {})

    # The next start, with adapters up, still gets its one shot.
    ready = migrate_room_vocabulary(data=data, get_config=_getter(_config()))

    assert ready["changes"], "the retry must actually repair"
    assert ready["latched"] is True
    assert data["migrations"][MIGRATION_KEY] is True


def test_one_ready_adapter_does_not_burn_the_shot_for_a_slower_one():
    """[MIG-11] The dangerous case is PARTIAL readiness, not total.

    Two vacuums, two providers, independent setup order. A first draft of this guard
    latched as soon as ANY declaration was found — which on a real two-vacuum install
    repairs the ready one and abandons the other permanently. Repairing what it can is
    correct; calling itself finished is not.
    """
    data = {
        "maps": {
            "vacuum.ready": {"map1": {"rooms": {"1": _room(fan_speed="Max")}}},
            "vacuum.slow": {"map1": {"rooms": {"2": _room(fan_speed="Max")}}},
        }
    }
    only_ready = lambda v: _config() if v == "vacuum.ready" else None  # noqa: E731

    partial = migrate_room_vocabulary(data=data, get_config=only_ready)

    # It repairs what it legitimately can...
    assert any(c["vacuum_entity_id"] == "vacuum.ready" for c in partial["changes"])
    assert not any(c["vacuum_entity_id"] == "vacuum.slow" for c in partial["changes"])
    # ...but must NOT declare itself done while a target is unevaluated.
    assert partial["latched"] is False
    assert MIGRATION_KEY not in data.get("migrations", {})

    # Next start, both up: the slow one still gets its repair, and NOW it latches.
    both = migrate_room_vocabulary(data=data, get_config=_getter(_config()))

    assert any(c["vacuum_entity_id"] == "vacuum.slow" for c in both["changes"])
    assert both["latched"] is True
    assert data["migrations"][MIGRATION_KEY] is True


def test_an_install_with_no_stored_rooms_still_latches():
    """[MIG-11] "Nothing to judge against" and "nothing to repair" are different.

    Without this half, a user with no rooms yet would re-run the scan on every single
    start forever, since no adapter is ever consulted for a store with no maps. There is
    nothing to come back for — rooms created later are born under current rules.
    """
    data: dict = {"maps": {}}

    result = migrate_room_vocabulary(data=data, get_config=lambda _v: None)

    assert result["changes"] == []
    assert result["latched"] is True
    assert data["migrations"][MIGRATION_KEY] is True


def test_does_not_judge_a_field_with_no_declared_option_list():
    """[MIG-5] The check that averted a destructive migration.

    A Roborock S6 declares no ``water_level_options`` because its mop is not settable —
    a capability statement, not a vocabulary one. Treating that absence as "no such
    axis" would have stripped water_level from every room on that model. Absence of an
    option list means CANNOT JUDGE; only absence from the brand's own profiles means
    the axis does not exist, and water_level IS in its profiles.
    """
    vocab = {k: v for k, v in SYNTHETIC_VOCABULARY.items() if k != "water_level_options"}
    data = _data({"1": _room(water_level="TotallyBogus")})

    result = migrate_room_vocabulary(
        data=data, get_config=_getter(_config(vocabulary=vocab)),
    )

    assert result["changes"] == []
    assert data["maps"][_VAC]["map1"]["rooms"]["1"]["water_level"] == "TotallyBogus"


def test_a_brand_whose_own_default_is_invalid_is_reported_not_worked_around(caplog):
    """[MIG-6] The brand's default_profile value is not in the brand's own options.

    That is an adapter defect. Substituting something plausible would hide it, so the
    room is left as-is and the mismatch is logged — a wrong setting the user can see
    beats a silently invented one they cannot.
    """
    broken = {
        **SYNTHETIC_BLOCK,
        "builtins": {
            **SYNTHETIC_BLOCK["builtins"],
            "vacuum_quick": {
                **SYNTHETIC_BLOCK["builtins"]["vacuum_quick"], "fan_speed": "NotDeclared",
            },
        },
    }
    data = _data({"1": _room(fan_speed="Max")})

    result = migrate_room_vocabulary(
        data=data, get_config=_getter(_config(room_profiles=broken)),
    )

    assert result["changes"] == []
    assert data["maps"][_VAC]["map1"]["rooms"]["1"]["fan_speed"] == "Max"
    assert "no valid replacement" in caplog.text


# ---------------------------------------------------------------------------
# Once, and only once
# ---------------------------------------------------------------------------

def test_runs_once_and_a_repaired_room_stays_repaired_after_a_user_edit():
    """[MIG-7] Idempotence is not a nicety here.

    Without the flag, a user who deliberately sets a room back to an unusual value would
    have it "repaired" again on every restart — the migration would become a permanent
    policy rather than a one-time fix.
    """
    data = _data({"1": _room(fan_speed="Max")})

    first = migrate_room_vocabulary(data=data, get_config=_getter(_config()))
    assert first["ran"] is True and first["changes"]
    assert data["migrations"][MIGRATION_KEY] is True

    # The user deliberately sets something the brand does not declare.
    data["maps"][_VAC]["map1"]["rooms"]["1"]["fan_speed"] = "Max"
    second = migrate_room_vocabulary(data=data, get_config=_getter(_config()))

    assert second["ran"] is False
    assert second["changes"] == []
    assert data["maps"][_VAC]["map1"]["rooms"]["1"]["fan_speed"] == "Max"


def test_planning_mutates_nothing():
    """[MIG-8] The dry run must be genuinely pure — it is how the change is reviewed
    before it is allowed to touch a real store."""
    data = _data({"1": _room(fan_speed="Max", clean_intensity="Standard")})
    before = {k: dict(v) for k, v in data["maps"][_VAC]["map1"]["rooms"].items()}

    planned = plan_room_vocabulary_migration(data=data, get_config=_getter(_config()))

    assert planned, "nothing planned — this test would pass vacuously"
    assert data["maps"][_VAC]["map1"]["rooms"] == before
    assert "migrations" not in data


# ---------------------------------------------------------------------------
# What it replaced
# ---------------------------------------------------------------------------

def test_the_retired_eufy_intensity_fold_is_subsumed_with_no_retired_value_map():
    """[MIG-9] The retired-value fold needs no retired-value MAP — the generic RESET
    plus the brand's own declarations reach the answer.

    NOTE WHICH PATH THIS IS. The config below declares option lists and NO
    ``clean_intensity_aliases``, so this exercises the fallback: a retired value the
    brand aliases nothing for lands on the ``default_profile``. Eufy itself DOES
    declare ``standard`` -> ``narrow``, so the real adapter's answer is "Narrow", not
    the "Quick" asserted here — see [MIG-10] directly below, which is the shipped
    behaviour and the case that shipped wrong once already.

    Kept distinct on purpose: the two paths are different rules, and a test that only
    ever ran the aliased one would not notice the fallback breaking.
    """
    eufy_config = {
        "adapter_id": "eufy",
        "room_profiles": EUFY_BLOCK,
        "vocabulary": {
            "clean_intensity_options": [
                {"value": "Quick", "label": "Quick"},
                {"value": "Narrow", "label": "Narrow"},
                {"value": "Deep", "label": "Deep"},
            ],
        },
    }
    data = _data({"1": _room(clean_intensity="Standard")})

    migrate_room_vocabulary(data=data, get_config=_getter(eufy_config))

    assert data["maps"][_VAC]["map1"]["rooms"]["1"]["clean_intensity"] == "Quick"


@pytest.mark.parametrize("retired", ["Standard", "Normal"])
def test_both_retired_intensity_values_are_repaired(retired):
    """[MIG-9b] Both values the old fold knew about, reached without naming either.

    Same no-alias fallback as [MIG-9] — this config declares no
    ``clean_intensity_aliases`` either. With Eufy's real declarations both land on
    "Narrow"; [MIG-10] covers that.
    """
    eufy_config = {
        "adapter_id": "eufy",
        "room_profiles": EUFY_BLOCK,
        "vocabulary": {"clean_intensity_options": [
            {"value": v, "label": v} for v in ("Quick", "Narrow", "Deep")
        ]},
    }
    data = _data({"1": _room(clean_intensity=retired)})
    migrate_room_vocabulary(data=data, get_config=_getter(eufy_config))
    assert data["maps"][_VAC]["map1"]["rooms"]["1"]["clean_intensity"] == "Quick"


def test_mig_10_a_retired_value_keeps_its_meaning_via_a_declared_alias():
    """[MIG-10] A RETIRED value the brand aliases keeps its MEANING, not the default.

    The case that shipped wrong. Eufy's "Standard" was not a phantom: the original
    YAML system declared Fast / Standard / Deep with Standard as the INITIAL value —
    the middle pass density — and robovac_mqtt still maps "standard" to
    CleanExtent.NORMAL (0), the middle. A 2026-07-26 commit folded it to "quick" on
    the premise that it "was never a real Eufy value", and this migration inherited
    that by falling through to the default profile.

    The result was valid-looking and wrong: every affected room moved from the middle
    density to the FASTEST one. Less cleaning, chosen by nobody, and undetectable
    afterwards because the stored value was a perfectly legal option.
    """
    eufy_config = {
        "adapter_id": "eufy",
        "room_profiles": EUFY_BLOCK,
        "vocabulary": {
            "clean_intensity_options": [
                {"value": v, "label": v} for v in ("Quick", "Narrow", "Deep")
            ],
            "clean_intensity_aliases": {"fast": "quick", "standard": "narrow",
                                        "normal": "narrow"},
        },
    }
    data = _data({"1": _room(clean_intensity="Standard")})
    migrate_room_vocabulary(data=data, get_config=_getter(eufy_config))
    # The MIDDLE option, not the default profile's Quick.
    assert data["maps"][_VAC]["map1"]["rooms"]["1"]["clean_intensity"] == "Narrow"


def test_mig_10b_without_the_alias_it_still_falls_back_to_the_default():
    """[MIG-10b] The control. Only an ALIASED value keeps its meaning; a value the
    brand says nothing about still resolves to the declared default, because there is
    nothing to preserve."""
    eufy_config = {
        "adapter_id": "eufy",
        "room_profiles": EUFY_BLOCK,
        "vocabulary": {
            "clean_intensity_options": [
                {"value": v, "label": v} for v in ("Quick", "Narrow", "Deep")
            ],
            "clean_intensity_aliases": {"standard": "narrow"},
        },
    }
    data = _data({"1": _room(clean_intensity="Bogus")})
    migrate_room_vocabulary(data=data, get_config=_getter(eufy_config))
    assert data["maps"][_VAC]["map1"]["rooms"]["1"]["clean_intensity"] == "Quick"


def test_mig_10c_an_alias_pointing_at_an_undeclared_option_is_ignored():
    """[MIG-10c] An alias whose target the brand does not declare is an adapter defect.
    Honouring it would write an undeliverable value onto a room, so the default wins."""
    eufy_config = {
        "adapter_id": "eufy",
        "room_profiles": EUFY_BLOCK,
        "vocabulary": {
            "clean_intensity_options": [
                {"value": v, "label": v} for v in ("Quick", "Narrow", "Deep")
            ],
            "clean_intensity_aliases": {"standard": "does_not_exist"},
        },
    }
    data = _data({"1": _room(clean_intensity="Standard")})
    migrate_room_vocabulary(data=data, get_config=_getter(eufy_config))
    assert data["maps"][_VAC]["map1"]["rooms"]["1"]["clean_intensity"] == "Quick"


# ---------------------------------------------------------------------------
# How loudly it defers
# ---------------------------------------------------------------------------

_MIGRATION_LOGGER = "custom_components.eufy_vacuum.rooms.vocabulary_migration"


def test_mig_12_a_target_that_can_never_be_adjudicated_defers_quietly(caplog):
    """[MIG-12] The deferral line is DEBUG, not WARNING — MAINTAINER RULING, C61.

    MIG-11 pins the deferral itself. This pins its VOLUME, which is a separate
    property and used to be wrong. A vacuum on an UNSUPPORTED brand registers no
    adapter while staying managed, so ``get_config`` returns None FOREVER: it is
    pending on this run and on every run after it, unlike the cold-boot race the
    latch was designed against, which resolves on the next start. At WARNING that
    made an unactionable message reappear on every single Home Assistant start for
    the life of the install — which is how a user learns to mute the integration's
    log, taking the warnings that do mean something with it.

    Both halves are asserted, because a downgrade that also dropped the message
    would pass a "no warning" check while destroying the only record a diagnoser
    has. So does the latch: a quieter line that ALSO stopped retrying would be the
    rejected terminal-disposition fix wearing this one's diff.
    """
    caplog.set_level(logging.DEBUG, logger=_MIGRATION_LOGGER)
    data = _data({"1": _room(fan_speed="Max")})

    result = migrate_room_vocabulary(data=data, get_config=lambda _v: None)

    shouted = [r.getMessage() for r in caplog.records if r.levelno >= logging.WARNING]
    assert shouted == [], f"a permanently-pending target must not warn: {shouted}"

    deferrals = [
        r.getMessage() for r in caplog.records
        if r.levelno == logging.DEBUG and "could not be evaluated" in r.getMessage()
    ]
    assert len(deferrals) == 1, "the detail must survive the downgrade, at DEBUG"
    assert _VAC in deferrals[0]

    # Untouched by the ruling: still deferred, still retried, still nothing persisted.
    assert result["latched"] is False
    assert MIGRATION_KEY not in data.get("migrations", {})
    assert dict(data.get("migrations", {})) == {}, (
        "the rejected fix was a persisted disposition; no key may appear here"
    )


def test_mig13_corrupt_shapes_do_not_stop_the_plan():
    """[MIG-13] Three skips in one walk, each with its junk row FIRST.

    This is the persisted room store, so every one of these shapes is something an
    older version or a hand-edit can leave behind: a vacuum whose `maps` is not a
    mapping, a map bucket that is not a mapping, and room entries that are not dicts.
    Each guard protects the dereference on the next line.

    THE ORDER IS THE INPUT. The junk vacuum precedes the real one, the junk map
    precedes the real map, and both junk rooms precede the real room -- so a `break` in
    place of any of the three `continue`s loses the one change this must find. With the
    junk last, all three would be invisible.

    THE EXPECTED VALUE IS A ONE-ELEMENT LIST, NOT A COUNT. `[]` is what this function
    returns for every malformed input, so asserting "no exception" or a length would
    pass against a walk that found nothing. Naming the vacuum, map, room and field is
    what shows it walked past three corruptions and still adjudicated the one real
    room.
    """
    data = {
        "maps": {
            "vacuum.junk_maps": "not-a-dict",
            _VAC: {
                "map0": "not-a-dict",
                "map1": {
                    "rooms": {
                        "0": None,
                        "1": 5,
                        "2": _room(room_id=2, name="Lounge", clean_mode="ZZZ"),
                    }
                },
            },
        }
    }

    planned = plan_room_vocabulary_migration(data=data, get_config=_getter(_config()))

    assert [
        (c["vacuum_entity_id"], c["map_id"], c["room_id"], c["field"], c["action"])
        for c in planned
    ] == [(_VAC, "map1", "2", "clean_mode", "reset")]


def test_mig14_each_residue_wrapper_passes_its_own_field_set():
    """[MIG-14] The per-axis wrappers, and why they are tested rather than deleted.

    `plan_residue_repair` is generic over `fields`; the three `plan_*_residue_repair`
    wrappers name one axis each. Only the `path_type` one had a test, so a classifier
    reading call sites alone proposed deleting the other two as orphans. They ARE
    uncalled -- one tracked reference each, their own `def`. But all three AXES ship:
    `migrate_path_type_residue`, `migrate_fan_speed_residue` and
    `migrate_water_level_residue` are each called from `__init__.py`, each reads its own
    `*_RESIDUE_FIELDS`, and the docstrings cite live hardware. The wrappers are the
    planning half of a live symmetric set -- the dry-run door -- so the gap was a
    missing test, not dead weight.

    ASYMMETRIC BY CONSTRUCTION, which is the whole design of this input. The room
    carries an out-of-vocabulary value on BOTH axes, so each wrapper must return
    exactly its own one. Had the room carried only one bad axis, or had both
    assertions expected the same shape, swapping the two field sets would leave the
    test green -- the symmetric-assertion trap.

    A RESET, NOT A DROP: both axes ARE declared by the synthetic profile, so an
    out-of-vocabulary value is reset to the brand's default rather than removed. That
    is also what makes `plan_residue_repair` the right generic here -- it filters to
    resets only.
    """
    data = _data({"1": _room(water_level="NotAWaterLevel", fan_speed="NotAFanSpeed")})
    get_config = _getter(_config())

    water = plan_water_level_residue_repair(data=data, get_config=get_config)
    fan = plan_fan_speed_residue_repair(data=data, get_config=get_config)

    assert [(c["field"], c["action"]) for c in water] == [("water_level", "reset")]
    assert [(c["field"], c["action"]) for c in fan] == [("fan_speed", "reset")]


def test_mig15_an_adapter_declaring_no_profile_fields_judges_nothing():
    """[MIG-15] An empty `builtins` must not read as "every field is undeclared".

    The planner drops a field no declared profile carries ([MIG-1]) and resets one whose
    value is out of vocabulary ([MIG-2]). Both decisions rest on the DECLARED field set,
    so an adapter whose `builtins` is empty would, without this guard, have every stored
    field treated as undeclared and dropped -- a silent wipe of the user's room
    settings on an adapter that simply has not declared its profiles yet.

    [MIG-4] covers the adjacent case, an adapter that declares NOTHING AT ALL. This one
    is the adapter that declares a profiles block whose builtins are empty, which is a
    different shape and reaches a different guard.

    The room carries two values that WOULD otherwise be judged -- `clean_mode` out of
    vocabulary and `water_level` out of vocabulary -- so an empty plan is the guard
    talking rather than an input nothing could act on.
    """
    config = _config(room_profiles={"default_profile": "standard", "builtins": {}})
    data = _data({"1": _room(clean_mode="ZZZ", water_level="NotAWaterLevel")})

    assert plan_room_vocabulary_migration(data=data, get_config=_getter(config)) == []
