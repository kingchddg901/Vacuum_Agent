"""Tests for the adapters/ infra — registry, config_loader, config_schema.

Covers the adapter contract surface (high-priority: adapter-degraded paths,
storage contracts): the AdapterCoordinator, the legacy bare-function fallback
shims (no-coordinator path), adapter validation, and the stored-config loader.

Coverage targets
----------------
[RG-1]  AdapterCoordinator register/get/get_all/unregister/clear/get_adapter_value.
[RG-2]  AdapterCoordinator construct sets active pointer; shutdown clears it.
[RG-3]  register with invalid mapping logs but still stores; non-dict raises.
[RG-4]  _validate_adapter: valid, mapping-not-dict, missing/unknown engine, noop ok.
[RG-5]  bare-function fallback shims operate on _REGISTRY when no coordinator.
[RG-6]  adapter_honors_clean_order: only a literal False opts out (True/False/
        None/0/""/absent/non-dict block), on both registry surfaces; and the
        five consumer call sites all route through it.
[RG-7]  _validate_adapter: the ten issue arms nothing had ever fired, as a SET --
        every malformed block answers with its own sentence and NOTHING ELSE, and a
        non-dict room_profiles is faulted twice because both gates read it.
[CL-1]  load_stored_adapter_configs: non-dict store → 0; malformed skipped; counts.
[CL-2]  load_stored_adapter_configs: register exception is swallowed.
[CL-3]  save / delete / get_stored_adapter_config round-trip.
[CS-1]  ADAPTER_CONFIG_SCHEMA is importable and has the required top-level keys.
[RC-3]  A hint key the reader does not know is a SILENT no-op.
[RC-4]  Every permissive default in this framework resolves to a concrete EUFY answer
        rather than to a refusal.
"""

from __future__ import annotations

from pathlib import Path

import pytest

from pytest_homeassistant_custom_component.common import MockConfigEntry

import custom_components.eufy_vacuum.adapters.registry as reg
from custom_components.eufy_vacuum.adapters import config_loader as cl
from custom_components.eufy_vacuum.adapters.config_schema import ADAPTER_CONFIG_SCHEMA
from custom_components.eufy_vacuum.adapters.registry import (
    AdapterCoordinator,
    _validate_adapter,
    clear_registry,
    get_active_coordinator,
    register_adapter_config,
)
from custom_components.eufy_vacuum.const import DOMAIN


_VAC = "vacuum.alfred"


@pytest.fixture(autouse=True)
def _preserve_registry():
    """Snapshot + reset the module-level registry globals around each test."""
    prev = reg._active_coordinator
    snap = dict(reg._REGISTRY)
    reg._set_active_coordinator(None)
    reg._REGISTRY.clear()
    yield
    reg._set_active_coordinator(prev)
    reg._REGISTRY.clear()
    reg._REGISTRY.update(snap)


def _coord(hass):
    return AdapterCoordinator(hass, MockConfigEntry(domain=DOMAIN))


# ---------------------------------------------------------------------------
# AdapterCoordinator
# ---------------------------------------------------------------------------

def test_coordinator_crud(hass):
    """[RG-1]"""
    c = _coord(hass)
    c.register_adapter_config(_VAC, {"adapter_id": "a", "source": "code"})
    assert c.get_adapter_config(_VAC)["adapter_id"] == "a"
    assert _VAC in c.get_all_adapter_configs()
    assert c.get_adapter_value(_VAC, "adapter_id") == "a"
    assert c.get_adapter_value(_VAC, "nope", fallback="d") == "d"
    assert c.get_adapter_value(_VAC, "adapter_id", "deeper", fallback="d") == "d"
    c.unregister_adapter_config(_VAC)
    assert c.get_adapter_config(_VAC) is None
    c.register_adapter_config(_VAC, {"adapter_id": "a"})
    c.clear_registry()
    assert c.get_all_adapter_configs() == {}
    c.shutdown()


def test_coordinator_active_pointer(hass):
    """[RG-2]"""
    assert get_active_coordinator() is None
    c = _coord(hass)
    assert get_active_coordinator() is c
    c.shutdown()
    assert get_active_coordinator() is None
    c.shutdown()  # idempotent


def test_coordinator_invalid_and_nondict(hass):
    """[RG-3] unknown segmenter engine logs but still stores; non-dict raises."""
    c = _coord(hass)
    c.register_adapter_config(_VAC, {
        "adapter_id": "a", "mapping": {"segmenter_engine": "does_not_exist"}})
    # invalid mapping is a warning, not fatal — config is still stored
    assert c.get_adapter_config(_VAC) is not None
    with pytest.raises(TypeError):
        c.register_adapter_config(_VAC, "not-a-dict")
    c.shutdown()


# ---------------------------------------------------------------------------
# _validate_adapter
# ---------------------------------------------------------------------------

#: The minimum profile declaration a config needs to validate. Since 2026-08-07 an
#: adapter must DECLARE its profile vocabulary — core carries no catalog to inherit —
#: so a config that omits the block is an incomplete declaration, not a minimal valid
#: one. ``builtins: {}`` says "this brand supplies no framework built-ins", which is a
#: legitimate statement and exactly what a validation fixture wants: present, explicit,
#: and carrying nobody's words.
_RP = {"room_profiles": {"builtins": {}}}


def test_validate_adapter():
    """[RG-4]"""
    assert _validate_adapter({"adapter_id": "a", **_RP}) == []
    assert _validate_adapter("nope") == ["adapter config must be a dict"]
    assert "'mapping' must be a dict if present" in _validate_adapter(
        {"mapping": "x"})
    # mapping present but no engine declared
    assert any("segmenter_engine is required" in i
               for i in _validate_adapter({"mapping": {}}))
    # unknown engine name
    assert any("is unknown" in i for i in _validate_adapter(
        {"mapping": {"segmenter_engine": "bogus_engine"}}))
    # a real engine passes validation
    assert _validate_adapter(
        {"mapping": {"segmenter_engine": "noop_fallback"}, **_RP}) == []


def test_validate_adapter_job_segmenter_block():
    """[RG-4] job_segmenter block is the 2nd-brand JobSegmenter seam contract.

    A declared block that is not-a-dict / omits the engine / names an unknown
    engine must surface a checked issue (so registration rejects a brand that
    would otherwise silently fall back to the Eufy counter engine), mirroring
    the mapping.segmenter_engine contract. The declared 'noop_job_fallback'
    sentinel must pass clean.
    """
    # block present but not a dict
    assert "'job_segmenter' must be a dict if present" in _validate_adapter(
        {"job_segmenter": "x"})
    # block present but no engine declared
    assert any("job_segmenter.engine is required" in i
               for i in _validate_adapter({"job_segmenter": {}}))
    # unknown engine name
    assert any("is unknown" in i for i in _validate_adapter(
        {"job_segmenter": {"engine": "bogus_job_engine"}}))
    # the documented disable sentinel passes validation
    assert _validate_adapter(
        {"job_segmenter": {"engine": "noop_job_fallback"}, **_RP}) == []


# ---------------------------------------------------------------------------
# bare-function fallback shims (no active coordinator)
# ---------------------------------------------------------------------------

def test_fallback_shims():
    """[RG-5] with no coordinator active, shims operate on _REGISTRY."""
    assert get_active_coordinator() is None  # _preserve set it None
    reg.register_adapter_config(_VAC, {"adapter_id": "a", "source": "code"})
    assert reg.get_adapter_config(_VAC)["adapter_id"] == "a"
    assert _VAC in reg.get_all_adapter_configs()
    assert reg.get_adapter_value(_VAC, "adapter_id") == "a"
    assert reg.get_adapter_value(_VAC, "missing", fallback="d") == "d"
    reg.unregister_adapter_config(_VAC)
    assert reg.get_adapter_config(_VAC) is None
    reg.register_adapter_config(_VAC, {"adapter_id": "a"})
    reg.clear_registry()
    assert reg.get_all_adapter_configs() == {}


def test_fallback_register_nondict_raises():
    """[RG-5] fallback path also rejects non-dict configs."""
    with pytest.raises(TypeError):
        reg.register_adapter_config(_VAC, "not-a-dict")


# ---------------------------------------------------------------------------
# adapter_honors_clean_order — the ONE read of capabilities.honors_clean_order
# ---------------------------------------------------------------------------
#
# The predicate was hand-copied at five call sites and ONE copy diverged:
# get_dashboard_snapshot used `bool(_caps_cfg.get("honors_clean_order", True))`,
# which folds None/0/"" to False, while the four gates used `is False`. An
# adapter declaring `honors_clean_order: null` was therefore order-honoring to
# the backend and path-optimizing to the card. The declared contract is
# default-True (config_schema + docs/dev/22-adapter-config-reference.md §14) —
# a brand OPTS OUT by declaring False — so these cases pin `is False`.


@pytest.mark.parametrize(
    "capabilities,expected",
    [
        ({"honors_clean_order": True}, True),
        ({"honors_clean_order": False}, False),
        # The four falsy non-False values. Each one is what `bool(...)` got
        # wrong; none of them is a declaration of "does not honor order".
        ({"honors_clean_order": None}, True),
        ({"honors_clean_order": 0}, True),
        ({"honors_clean_order": ""}, True),
        # Absent key (Eufy: omits the flag entirely) and absent block.
        ({"supports_zone_clean": True}, True),
        ({}, True),
        # Unreadable capabilities block — still not a declaration of False.
        ("not-a-dict", True),
        ([("honors_clean_order", False)], True),
        (None, True),
    ],
)
def test_honors_clean_order_only_literal_false_opts_out(capabilities, expected):
    """[RG-6] only a literal False means "does not honor order"."""
    config = {"adapter_id": "a", "source": "code"}
    if capabilities is not None:
        config["capabilities"] = capabilities
    reg.register_adapter_config(_VAC, config)
    assert reg.adapter_honors_clean_order(_VAC) is expected


def test_honors_clean_order_unregistered_vacuum_defaults_true():
    """[RG-6] no adapter at all is not a declaration of False either."""
    assert reg.get_adapter_config("vacuum.nobody") is None
    assert reg.adapter_honors_clean_order("vacuum.nobody") is True


@pytest.mark.parametrize(
    "capabilities,expected",
    [({"honors_clean_order": False}, False), ({"honors_clean_order": None}, True)],
)
def test_honors_clean_order_same_answer_on_the_coordinator_surface(
    hass, capabilities, expected
):
    """[RG-6] the predicate reads through get_adapter_value, so it must give the
    same answer whether the config lives in the coordinator (production) or in
    the module-level _REGISTRY fallback (pre-setup / unit tests)."""
    coord = _coord(hass)
    coord.register_adapter_config(
        _VAC, {"adapter_id": "a", "source": "code", "capabilities": capabilities}
    )
    assert reg.get_active_coordinator() is coord
    assert reg._REGISTRY == {}  # proves the answer came from the coordinator
    assert reg.adapter_honors_clean_order(_VAC) is expected


def test_every_honors_clean_order_call_site_routes_through_the_predicate():
    """[RG-6] the five call sites must ask the shared predicate, not re-derive
    the read. Two independent checks, because either alone is passable:

      1. Each consumer module binds the SAME function object (an identity check
         — an equal-looking local copy would fail it).
      2. No consumer module contains a raw ``.get("honors_clean_order"...)``.
         Identity alone would still pass if a sixth site were hand-rolled next
         to a correct import, which is exactly how the divergence arose.

    Prose references to the flag in docstrings are untouched by (2) — it looks
    only for the dict read.
    """
    from custom_components.eufy_vacuum.core import manager as _manager
    from custom_components.eufy_vacuum.jobs import active_job as _active_job
    from custom_components.eufy_vacuum.jobs import phase_runner as _phase_runner
    from custom_components.eufy_vacuum.planning import run_plan as _run_plan

    consumers = (_manager, _active_job, _phase_runner, _run_plan)
    for module in consumers:
        assert (
            module.adapter_honors_clean_order is reg.adapter_honors_clean_order
        ), f"{module.__name__} does not use the shared predicate"

    for module in consumers:
        source = Path(module.__file__).read_text(encoding="utf-8")
        for raw in ('.get("honors_clean_order"', ".get('honors_clean_order'"):
            assert raw not in source, (
                f"{module.__name__} re-derives honors_clean_order; call "
                f"adapters.registry.adapter_honors_clean_order instead"
            )


# ---------------------------------------------------------------------------
# config_loader
# ---------------------------------------------------------------------------

def test_load_stored_configs(hass):
    """[CL-1]"""
    assert cl.load_stored_adapter_configs(hass, {"adapters": "not-a-dict"}) == 0
    data = {"adapters": {
        _VAC: {"adapter_id": "a", "source": "config", **_RP},
        "vacuum.bad": "malformed",   # non-dict → skipped
    }}
    assert cl.load_stored_adapter_configs(hass, data) == 1
    assert reg.get_adapter_config(_VAC)["adapter_id"] == "a"


def test_load_stored_configs_register_raises(hass, monkeypatch):
    """[CL-2] a register failure is logged and skipped, not propagated."""
    def _boom(*a, **k):
        raise RuntimeError("nope")

    monkeypatch.setattr(cl, "register_adapter_config", _boom)
    data = {"adapters": {_VAC: {"adapter_id": "a"}}}
    assert cl.load_stored_adapter_configs(hass, data) == 0


def test_save_delete_get_stored():
    """[CL-3]"""
    data: dict = {}
    cl.save_adapter_config(data, _VAC, {"adapter_id": "a"})
    assert cl.get_stored_adapter_config(data, _VAC)["adapter_id"] == "a"
    assert cl.delete_adapter_config(data, _VAC) is True
    assert cl.get_stored_adapter_config(data, _VAC) is None
    assert cl.delete_adapter_config(data, _VAC) is False


# ---------------------------------------------------------------------------
# config_schema
# ---------------------------------------------------------------------------

def test_schema_shape():
    """[CS-1]"""
    for key in ("adapter_id", "source", "entities", "dispatch"):
        assert key in ADAPTER_CONFIG_SCHEMA
    assert ADAPTER_CONFIG_SCHEMA["adapter_id"]["required"] is True


# --- RC-4: an omitted engine block resolves to EUFY, and must say so ----------

def _minimal(**extra):
    """The smallest registerable config, plus whatever blocks the test declares."""
    return {
        "adapter_id": "brand3", "source": "code",
        "entities": {}, "dispatch": {},
        **extra,
    }


def test_omitting_an_engine_block_warns_which_eufy_default_takes_over(caplog):
    """[RC-4] Every permissive default in this framework resolves to a concrete EUFY
    answer rather than to a refusal.

    A brand-3 config assembled from the schema silently runs Eufy's counter-plateau
    segmenter and anchor-winding attribution against a device that emits neither signal:
    no crash, no warning, wrong learned boundaries. The engine resolvers already warn on
    an UNKNOWN name, but an ABSENT block was silent — a resolver only receives a name and
    cannot tell "no adapter at all" (legacy, fine) from "an adapter omitted this".

    At registration the whole config is in hand, so the difference is knowable there.
    """
    import logging
    caplog.set_level(logging.WARNING)
    clear_registry()

    register_adapter_config("vacuum.brand3", _minimal())

    text = caplog.text
    for block, eufy_default in (
        ("mapping", "cv_image_v1"),
        ("job_segmenter", "eufy_counter_v1"),
        ("room_attribution", "swept_area_winding_v1"),
    ):
        assert block in text, f"no advisory for the omitted {block!r} block"
        assert eufy_default in text, (
            f"the {block!r} advisory does not name the Eufy default it falls back to"
        )
    # The advisory must tell the porter how to opt OUT, not just that it happened.
    assert "noop_job_fallback" in text and "noop_room_attribution" in text


def test_declaring_the_blocks_is_silent(caplog):
    """[RC-4] Both shipped brands declare all three, so this must be silent on every real
    install today — an advisory that fires for correct configs is noise, and noise is how
    a real warning gets ignored."""
    import logging
    caplog.set_level(logging.WARNING)
    clear_registry()

    register_adapter_config("vacuum.brand3", _minimal(
        mapping={"segmenter_engine": "noop_fallback"},
        job_segmenter={"engine": "noop_job_fallback"},
        room_attribution={"engine": "noop_room_attribution"},
    ))

    for block in ("mapping", "job_segmenter", "room_attribution"):
        assert f"declares no '{block}' block" not in caplog.text


def test_omitting_the_completion_gate_warns_which_eufy_default_takes_over(caplog):
    """[RC-4] The completion gate is the same class of silent-Eufy-default as the engine
    blocks. A brand that declares neither completion.secondary_clear_entity nor
    completion.require_job_active_clear inherits Eufy's model — active_cleaning_target
    must clear to a sentinel — and if that entity reverts to the dock room at end-of-run
    (the Dreame/Roborock shape) its jobs never auto-finalize, a stuck state discoverable
    only by watching a run hang. Knowable at registration; must be audible there.
    """
    import logging
    caplog.set_level(logging.WARNING)
    clear_registry()

    # _minimal() declares no completion block at all -> neither key present.
    register_adapter_config("vacuum.brand3", _minimal())

    text = caplog.text
    assert "secondary_clear_entity" in text, (
        "the advisory does not name the field that opts out"
    )
    assert "active_cleaning_target" in text, (
        "the advisory does not name the Eufy default it falls back to"
    )
    assert "auto-finalize" in text, (
        "the advisory does not state the failure mode (jobs never finalize)"
    )


@pytest.mark.parametrize(
    "completion",
    [
        {"secondary_clear_entity": "active_cleaning_target"},  # Eufy
        {"require_job_active_clear": True},                    # Roborock
        {"secondary_clear_entity": "task_type"},               # Dreame
    ],
)
def test_declaring_a_completion_gate_key_is_silent(caplog, completion):
    """[RC-4] All three shipped brands declare one of the two keys, so the completion-gate
    advisory must be silent for each — an advisory that fires for correct configs is noise.
    """
    import logging
    caplog.set_level(logging.WARNING)
    clear_registry()

    register_adapter_config("vacuum.brand3", _minimal(completion=completion))

    assert "declares neither completion.secondary_clear_entity" not in caplog.text


def test_an_unknown_capability_hint_is_reported_not_ignored():
    """[RC-3] A hint key the reader does not know is a SILENT no-op.

    `_hints.get(name)` misses and the derived/default value stands, so a typo is
    indistinguishable from declaring nothing — a brand saying "I categorically cannot do
    this" gets ignored exactly as thoroughly as a brand saying nothing. That is the same
    silent-wrong-answer shape `_hint_wins` exists to prevent, one level up.
    """
    issues = _validate_adapter({
        "adapter_id": "brand3", "source": "code", "entities": {}, "dispatch": {},
        "capability_hints": {"supports_zone_cleen": False, "supports_passes": True},
        **_RP,
    })
    # Exactly one issue, and it names the typo as its SUBJECT. Checked by count rather
    # than by substring: every message also prints the valid-key list, so `"supports_passes"
    # in issue` is true for the typo's own message too.
    assert len(issues) == 1, issues
    assert issues[0].startswith("capability_hints.'supports_zone_cleen'"), issues[0]


def test_known_capability_hints_matches_what_the_module_actually_reads():
    """[RC-3] The gate is only as good as its key set, and that set is hand-maintained.

    Derive the truth from the source instead of trusting the list: every `_hints` read in
    capabilities.py must appear in KNOWN_CAPABILITY_HINTS, and vice versa. Without this a
    newly-added hint would be rejected as a typo, which is a worse failure than the one
    the gate fixes.
    """
    import inspect
    import re

    from custom_components.eufy_vacuum.core import capabilities as caps_mod
    from custom_components.eufy_vacuum.core.capabilities import KNOWN_CAPABILITY_HINTS

    src = inspect.getsource(caps_mod)
    read = set(re.findall(r'_hints(?:\.get\(|\[)"([a-z_]+)"', src))
    read |= set(re.findall(r'_hint_wins\("([a-z_]+)"', src))

    assert read == set(KNOWN_CAPABILITY_HINTS), (
        f"KNOWN_CAPABILITY_HINTS drifted from the reads:\n"
        f"  read but undeclared: {sorted(read - set(KNOWN_CAPABILITY_HINTS))}\n"
        f"  declared but unread: {sorted(set(KNOWN_CAPABILITY_HINTS) - read)}"
    )


# ---------------------------------------------------------------------------
# [RG-7] the validator's negative arms.
#
# WHY THESE MATTER MORE THAN THEIR LINE COUNT, per doc 22 §1: `_validate_adapter` runs
# on both registration paths, but `register_adapter_config` (registry.py:179) raises
# ONLY when `config["source"] == "config"`. A code-declared brand -- which all three
# shipped brands are -- gets a log line and registers anyway. So the issue list is not
# decoration: it is the entire refusal mechanism for a config a USER saved, and a rule
# that stops producing its sentence fails open.
#
# ONE TABLE, NOT TEN TESTS. The repo has paid for the difference before (see
# _REBUILD_CLAIMING_SERVICES in test_learning_processing_toggle.py): a test per copy
# proves only that each copy agrees with itself, while a table bites the SET. These
# arms are six near-identical block families plus four field checks, and the failure
# mode is one of them drifting out of step with its siblings.
# ---------------------------------------------------------------------------

#: (id, the fragment merged over a VALID baseline, the issue sentences it must produce)
#:
#: Each expected tuple is the COMPLETE set for that fragment, and the test asserts the
#: count as well as the substrings -- so a row goes red both when its own arm stops
#: firing and when a sibling arm starts firing on an input that is not its business.
_VALIDATOR_ARMS = [
    ("room_attribution_not_dict",
     {"room_attribution": "swept_area_winding_v1"},
     ("'room_attribution' must be a dict if present",)),
    ("room_attribution_engine_missing",
     {"room_attribution": {}},
     ("room_attribution.engine is required",)),
    ("room_profiles_not_dict",
     {"room_profiles": ["vacuum_quick"]},
     # BOTH gates read it: the "not written yet" gate (_validate_room_profiles, whose
     # result is EXTENDED into the list at registry.py:394, not returned) and the
     # field-type gate further down. The two sentences are spelled differently -- one
     # with a colon, one with quotes -- which is why both are named here verbatim.
     ("room_profiles: must be a dict", "'room_profiles' must be a dict if present")),
    ("default_profile_not_a_string",
     {"room_profiles": {"builtins": {}, "default_profile": 5}},
     ("room_profiles.default_profile must be a string (got 5)",)),
    ("vocabulary_key_not_dict",
     {"room_profiles": {"builtins": {}, "normalize_defaults": ["standard"]}},
     ("room_profiles.normalize_defaults must be a dict if present",)),
    ("capability_hints_not_dict",
     {"capability_hints": ["supports_passes"]},
     ("'capability_hints' must be a dict if present",)),
    ("dispatch_template_unknown",
     {"dispatch": {"template": "brand4_room_clean"}},
     ("dispatch.template 'brand4_room_clean' is unknown",)),
    ("phase_timing_not_dict",
     {"dispatch": {"phase_timing": "fast"}},
     ("'dispatch.phase_timing' must be a dict if present",)),
    ("setup_not_dict",
     {"setup": "add_vacuum"},
     ("'setup' must be a dict if present",)),
]


@pytest.mark.parametrize(
    ("name", "fragment", "expected"), _VALIDATOR_ARMS, ids=[r[0] for r in _VALIDATOR_ARMS]
)
def test_rg7_every_malformed_block_answers_with_its_own_sentence(name, fragment, expected):
    """[RG-7] Nine fragments, each faulted by exactly the arm that owns it.

    THE BASELINE IS ASSERTED CLEAN IN EVERY ROW, which is what stops this being a
    family of tests that pass on a validator that complains about everything. The
    fragment is merged OVER a config the validator accepts, so the issues that come
    back are attributable to the fragment and to nothing else -- and the row's
    expectation is the COMPLETE list, by count as well as by content.

    Asserting the count is the half that bites in the other direction. `any(... in i)`
    -- the idiom [RG-4] uses -- cannot see a sibling arm firing on an input that is
    not its business, which is exactly how six near-identical block families drift
    apart. Here a spurious extra sentence fails the length check.

    THE SENTENCES ARE QUOTED VERBATIM, including the inconsistent quoting of
    `room_profiles` between its two gates ("room_profiles: must be a dict" from the
    declaration gate, "'room_profiles' must be a dict if present" from the field-type
    gate). That inconsistency is live and a reader greps for these strings; pinning the
    prettified form would be pinning something nothing emits.

    The `room_profiles_not_dict` row is the one that carries two sentences, and it is
    not redundancy: `_validate_room_profiles`' answer is EXTENDED into the list at
    registry.py:394 rather than returned, so validation continues and the second gate
    reads the same bad value again. One input, two arms, both previously unfired.
    """
    baseline = {"adapter_id": "brand_four", **_RP}
    assert _validate_adapter(baseline) == [], (
        "the baseline is not clean, so nothing below is attributable to the fragment"
    )

    issues = _validate_adapter({**baseline, **fragment})

    for sentence in expected:
        assert any(sentence in i for i in issues), (
            "%s: no issue contained %r -- got %r" % (name, sentence, issues)
        )
    assert len(issues) == len(expected), (
        "%s: expected exactly %d issue(s), got %r" % (name, len(expected), issues)
    )
