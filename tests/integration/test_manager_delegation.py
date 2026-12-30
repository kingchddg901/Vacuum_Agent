"""Delegation wiring smoke-test for core/manager.py.

EufyVacuumManager exposes ~49 thin delegation methods that forward to the
extracted subsystems (RunPlanManager, ActiveJobTracker, AccessGraphManager,
RoomMapManager, MaintenanceManager, ProfileManager). Bug #11 was one of these
that was *called by a listener but never delegated* after the bundle-out.

This test calls each delegation against the real manager and asserts it
forwards without AttributeError — covering the delegation lines and acting as a
regression net for the #11 bug-class (a delegation whose target went missing in
a refactor).

Coverage targets
----------------
[MD-1]  water-model + estimation delegations.
[MD-2]  active-job helper delegations.
[MD-3]  access-graph delegations.
[MD-4]  run-plan delegations (incl. get_runtime_path_block_report).
[MD-5]  room CRUD + maps delegations.
[MD-6]  upkeep / maintenance delegations.
[MD-7]  notify-callback fan-out resilience: one raising callback is skipped, the rest still fire.
[MD-8]  remaining manager seams + async job-control delegations forward without AttributeError.
[MD-9]  async dock-action delegations forward to DockManager.
[MD-10] doc 33 §5: all FIVE locally-held notification channels are idempotent in BOTH
        directions -- registering twice adds one entry, unregistering something absent
        is a no-op rather than a ValueError.
[MD-11] async_shutdown cancels every registered background task and calls every
        registered timer-cancel, and reports what it did.
[CMR-1] _find_button_entity_by_tokens: prefix-skip + all-tokens match + None miss.
[CMR-1d] _find_button_entity_by_tokens: a sibling a MORE SPECIFIC declaration owns is
        not a candidate here (issue #49, dry_mop vs stop_dry_mop).
[CMR-1e] ...and the ownership rule is proper-superset only, so a merely-different
        rival still abstains rather than being resolved by tiebreak.
[CMR-2]  live:ENT-13 — a declared role that resolved records WHY.
"""

from __future__ import annotations

import asyncio

import pytest

from homeassistant.helpers import entity_registry as er

from custom_components.eufy_vacuum.adapters.registry import register_adapter_config

from tests.brand_catalogs import adapter_config

from .conftest import setup_map


_VAC = "vacuum.alfred"
_MAP = "6"

_ADAPTER = adapter_config(**{
    "adapter_id": "t", "source": "t",
    "entities": {
        "task_status": "sensor.alfred_task_status",
        "dock_status": "sensor.alfred_dock_status",
        "active_map": "sensor.alfred_active_map",
        "water_level": "sensor.alfred_water_level",
        "wash_frequency_mode": "select.alfred_wash_mode",
        "wash_frequency_value_time": "number.alfred_wash_interval",
        "charging": "binary_sensor.alfred_charging",
    },
    "water_model_configs": {"X8": {
        "robot_internal_tank_ml": 80, "dock_clean_tank_capacity_ml": 4000,
        "dock_wash_overhead_ml_per_cycle": 100}},
    "vocabulary": {},
    "maintenance_components": {"main_brush": {
        "sensor_suffix": "main_brush", "label": "Main Brush", "icon": "mdi:brush",
        "default_interval_hours": 150.0, "max_interval_hours": 300.0}},
})


@pytest.fixture
def mgr(manager):
    register_adapter_config(_VAC, _ADAPTER)
    manager.ensure_vacuum_record(vacuum_entity_id=_VAC)
    setup_map(manager, _VAC, _MAP, count=2)
    return manager


# ---------------------------------------------------------------------------

def test_water_delegations(mgr):
    """[MD-1]"""
    assert mgr._normalize_water_level_key("High") == "high"
    assert mgr._water_rate_ml_per_minute("high") > 0
    mgr.get_station_clean_water_percent(vacuum_entity_id=_VAC)
    assert isinstance(mgr._get_water_model_config(vacuum_entity_id=_VAC), dict)
    assert isinstance(mgr._derive_wash_frequency_config(vacuum_entity_id=_VAC), dict)
    out = mgr.estimate_job_water_usage(vacuum_entity_id=_VAC, resolved_rooms=[])
    assert "available" in out


def test_active_job_delegations(mgr):
    """[MD-2]"""
    assert mgr._parse_job_timestamp("2026-01-01T00:00:00+00:00") is not None
    assert isinstance(mgr._default_active_job_state(
        vacuum_entity_id=_VAC, map_id=_MAP), dict)
    assert isinstance(mgr._normalize_active_job({"status": "idle"}), dict)
    mgr._derive_active_job_current_room_id({"queue_room_ids": [1, 2]})
    assert isinstance(mgr._is_charging(_VAC), bool)
    assert isinstance(mgr._generate_job_id(), str)
    mgr.record_active_lifecycle_observed(vacuum_entity_id=_VAC, map_id=_MAP)


def test_access_graph_delegations(mgr):
    """[MD-3]"""
    managed = {"1": {"room_id": 1, "name": "K", "is_dock_room": True,
                     "grants_access_to": [2], "rules": []},
               "2": {"room_id": 2, "name": "B", "grants_access_to": [], "rules": []}}
    assert mgr._normalize_grants_access_to([2, 2], room_id=1) == [2]
    assert mgr._normalize_room_rules([]) == []
    v = mgr._validate_room_access_graph(managed_rooms=managed)
    assert "issues" in v
    assert isinstance(mgr._structural_access_graph_issues(v), list)
    assert mgr._access_graph_state(managed, v) in {"blank", "partial", "complete"}
    assert isinstance(mgr._any_rooms_have_rules(managed), bool)
    assert isinstance(mgr._room_rule_matches(
        {"entity_id": "binary_sensor.x", "operator": "exists"}), bool)
    g, r = mgr._build_room_access_views(managed_rooms=managed)
    assert isinstance(g, dict) and isinstance(r, dict)
    assert isinstance(mgr._normalized_managed_rooms_with_automation(
        vacuum_entity_id=_VAC, map_id=_MAP), dict)
    assert "code" in mgr._format_access_graph_issue(
        issue={"type": "self_reference", "room_id": 1}, room_names={})


def test_run_plan_delegations(mgr):
    """[MD-4]"""
    assert isinstance(mgr._room_estimate_minutes_map(
        vacuum_entity_id=_VAC, map_id=_MAP), dict)
    assert mgr._build_blocked_room_entry(
        room_id=1, name="K", source="s", reason="r")["room_id"] == 1
    assert mgr._build_modified_room_entry(room_id=1, name="K")["room_id"] == 1
    plan = mgr._build_effective_start_plan(vacuum_entity_id=_VAC, map_id=_MAP)
    assert "preflight" in plan
    # the #11 method — must exist and forward
    mgr.get_runtime_path_block_report(
        vacuum_entity_id=_VAC, map_id=_MAP, trigger_entity_id="binary_sensor.x")


def test_room_crud_delegations(mgr):
    """[MD-5]"""
    assert isinstance(mgr.get_managed_rooms(
        vacuum_entity_id=_VAC, map_id=_MAP), dict)
    assert isinstance(mgr.get_vacuum_maps(vacuum_entity_id=_VAC), dict)
    rebuilt = mgr.rebuild_map(vacuum_entity_id=_VAC, map_id=_MAP)
    assert isinstance(rebuilt, dict)
    removed = mgr.remove_map(vacuum_entity_id=_VAC, map_id=_MAP)
    assert isinstance(removed, dict)


def test_upkeep_delegations(mgr):
    """[MD-6]"""
    assert isinstance(mgr._get_upkeep_model_meta(vacuum_entity_id=_VAC), dict)
    snap = mgr.get_upkeep_snapshot(vacuum_entity_id=_VAC)
    assert isinstance(snap, dict)


@pytest.mark.parametrize("register,notify", [
    ("register_room_update_callback", "_notify_rooms_updated"),
    ("register_run_profile_update_callback", "_notify_run_profiles_updated"),
    ("register_room_history_update_callback", "_notify_room_history_updated"),
    ("register_room_rule_status_update_callback", "_notify_room_rule_status_updated"),
])
def test_notify_callback_resilience(manager, register, notify):
    """[MD-7] a raising callback is logged and skipped; the others still fire.

    Reclassified from logger-only SKIP: the except sits in a fan-out loop, so a
    failing callback must not block the rest (skip-one-continue resilience).
    """
    seen = []

    def bad(**kw):
        raise RuntimeError("boom")

    def good(**kw):
        seen.append(kw)

    getattr(manager, register)(bad)
    getattr(manager, register)(good)
    getattr(manager, notify)(vacuum_entity_id=_VAC, map_id="6")
    assert seen, "the surviving callback should still fire after one raises"


def test_find_button_entity_by_tokens(manager):
    """[CMR-1] _find_button_entity_by_tokens scans the entity registry for a
    button whose entity_id starts with ``button.<object_id>_`` and contains
    every required token.

    Covers manager.py:803 (skip a registry entity whose id doesn't match the
    ``button.<object_id>_`` prefix) and :806 (return None when no entity carries
    all required tokens). The match path returns the matching ``entry.entity_id``.
    """
    reg = er.async_get(manager.hass)
    # The target reset button for vacuum object_id "alfred".
    reg.async_get_or_create(
        "button", "eufy_vacuum", "uid_reset",
        suggested_object_id="alfred_main_brush_reset",
    )
    # An unrelated button whose id fails the button.alfred_ prefix → exercises
    # the prefix-skip continue (803). It carries the same tokens, so if the
    # prefix gate were absent it would be a false positive.
    reg.async_get_or_create(
        "button", "eufy_vacuum", "uid_other",
        suggested_object_id="other_main_brush_reset",
    )
    assert manager.hass.states.get("button.alfred_main_brush_reset") is None

    # Match path: prefix matches and all tokens present → returns the entity_id.
    assert manager._find_button_entity_by_tokens(
        object_id="alfred", required_tokens=["main_brush", "reset"],
    ) == "button.alfred_main_brush_reset"

    # Miss path (806): a token no registered button carries → None, even though
    # the prefix-matching button.alfred_main_brush_reset exists.
    assert manager._find_button_entity_by_tokens(
        object_id="alfred", required_tokens=["nonexistent"],
    ) is None


@pytest.mark.parametrize("method", [
    "async_wash_mop",
    "async_dry_mop",
    "async_empty_dust",
    "async_stop_dry_mop",
])
async def test_async_dock_action_delegations(mgr, method):
    """[MD-9] async dock-action delegations forward to DockManager.

    async_wash_mop / async_dry_mop / async_empty_dust / async_stop_dry_mop are
    the manager's async delegations; each awaits
    DockManager._async_run_dock_action and returns its dict. With the bare mgr
    fixture (no docked vacuum_state, no dock action button entities) the action
    is gated, so a *blocked* dict comes back — which still covers the delegation
    line and proves the await/forward wiring is intact (the #11/#13 bug-class).
    """
    out = await getattr(mgr, method)(vacuum_entity_id=_VAC, map_id=_MAP)
    assert isinstance(out, dict)
    # The gated path returns the structured action result, not a bare {}.
    assert out["performed"] is False
    assert out["allowed"] is False
    assert "reason" in out


@pytest.mark.parametrize("method,flag,reason", [
    ("async_pause_active_job", "paused", "no_started_job"),
    ("async_resume_active_job", "resumed", "no_paused_job"),
    ("async_cancel_active_job", "cancelled", "no_active_job"),
])
async def test_async_job_control_delegations(mgr, method, flag, reason):
    """[MD-8] async job-control delegations forward to ActiveJobTracker.

    async_pause_active_job / async_resume_active_job / async_cancel_active_job
    are the manager's async delegations (manager.py:3526/3530/3534); each awaits
    the matching ActiveJobTracker coroutine and returns its dict. With the bare
    mgr fixture no active job is seeded, so the tracked job is the default
    ``status == "idle"`` state. Each method therefore takes its no-job
    short-circuit *before* issuing any ``vacuum.*`` service call or entering the
    cancel-confirm poll loop, returning a structured negative-result dict. That
    still covers the delegation/forward line and proves the await wiring is
    intact (the #11/#13 bug-class), while keeping the test deterministic — no
    real services, no asyncio.sleep, no timers to cancel.
    """
    out = await getattr(mgr, method)(vacuum_entity_id=_VAC, map_id=_MAP)
    assert isinstance(out, dict)
    # The no-job path returns the structured negative result, not a bare {}.
    assert out[flag] is False
    assert out["reason"] == reason
    assert out["vacuum_entity_id"] == _VAC
    assert out["map_id"] == _MAP
    assert isinstance(out["active_job"], dict)


def test_find_button_by_tokens_rescues_a_sibling_the_prefix_cannot_see(manager, monkeypatch):
    """[CMR-1b] The hostile-naming rescue: found by SIBLING scope, not by name.

    The prefix scan is the FALLBACK now, not the only path. It carried the same
    naming assumption as the derived-suffix lookup it exists to rescue --
    `button.{object_id}_...` -- so on an install whose companions are not named
    after the vacuum, BOTH failed together. That is issue #49's dock actions
    reading unavailable while MQTT plainly exposes them, and the maintenance reset
    buttons with them.

    The sibling SCOPE itself is HA's registry and is exercised elsewhere; what is
    pinned here is the DECISION made over it.
    """
    from custom_components.eufy_vacuum.core import manager as _mgr

    monkeypatch.setattr(_mgr, "sweep_siblings", lambda reg, entry: (
        ["sensor.living_room_dock_status",
         "button.living_room_dock_main_brush_reset"], 2))
    monkeypatch.setattr(
        er.async_get(manager.hass), "async_get", lambda eid: object(), raising=False)

    assert manager._find_button_entity_by_tokens(
        object_id="alfred", required_tokens=["main_brush", "reset"],
    ) == "button.living_room_dock_main_brush_reset"


def test_find_button_by_tokens_abstains_when_two_siblings_match(manager, monkeypatch):
    """[CMR-1c] Exactly-one or nothing.

    Token matching is loose -- "all tokens appear anywhere in the id" -- so a
    widened scope without an abstention rule makes a wrong bind MORE likely, not
    less. Two candidates means we cannot tell which is right, and a confident
    wrong answer here presses the wrong button. Falls through to the prefix scan,
    which finds nothing for these ids, so the answer is None rather than a guess.
    """
    from custom_components.eufy_vacuum.core import manager as _mgr

    monkeypatch.setattr(_mgr, "sweep_siblings", lambda reg, entry: (
        ["button.dock_a_main_brush_reset", "button.dock_b_main_brush_reset"], 2))
    monkeypatch.setattr(
        er.async_get(manager.hass), "async_get", lambda eid: object(), raising=False)

    assert manager._find_button_entity_by_tokens(
        object_id="alfred", required_tokens=["main_brush", "reset"],
    ) is None


def test_find_button_by_tokens_skips_a_sibling_a_longer_declaration_owns(manager, monkeypatch):
    """[CMR-1d] issue #49: the abstention was right, the candidate list was wrong.

    ptruman's device carries BOTH `_dry_mop` and `_stop_dry_mop`. `dry_mop`
    declares `["dry", "mop"]`, which is a SUBSET of `stop_dry_mop`'s
    `["stop", "dry", "mop"]`, so it matched two siblings and refused to guess --
    correctly, by [CMR-1c]. The user lost a button that exists and works.

    `_stop_dry_mop` already has a rightful owner, so it is not a candidate here.
    One match remains and the abstention rule is untouched.
    """
    from custom_components.eufy_vacuum.core import manager as _mgr

    monkeypatch.setattr(_mgr, "sweep_siblings", lambda reg, entry: (
        ["button.living_room_eufy_clean_x10_pro_omni_dry_mop",
         "button.living_room_eufy_clean_x10_pro_omni_stop_dry_mop"], 2))
    monkeypatch.setattr(
        er.async_get(manager.hass), "async_get", lambda eid: object(), raising=False)

    # Unarmed -- the shipped behaviour before the fix, pinned so the guard is
    # shown to be what changes the answer rather than the fixture.
    assert manager._find_button_entity_by_tokens(
        object_id="alfred", required_tokens=["dry", "mop"],
    ) is None

    assert manager._find_button_entity_by_tokens(
        object_id="alfred", required_tokens=["dry", "mop"],
        rival_token_sets=[["stop", "dry", "mop"]],
    ) == "button.living_room_eufy_clean_x10_pro_omni_dry_mop"

    # The owner itself is unaffected: nothing is more specific than it.
    assert manager._find_button_entity_by_tokens(
        object_id="alfred", required_tokens=["stop", "dry", "mop"],
        rival_token_sets=[["dry", "mop"]],
    ) == "button.living_room_eufy_clean_x10_pro_omni_stop_dry_mop"


def test_find_button_by_tokens_still_abstains_for_a_rival_that_is_merely_different(
    manager, monkeypatch
):
    """[CMR-1e] PROPER SUPERSET, not "bigger" -- the guard does not become a tiebreak.

    A rival of equal or unrelated specificity explains no more of the id than we
    do, so the ambiguity is real and abstaining is still the right answer. Without
    this, the fix for [CMR-1d] would quietly convert every two-way collision into
    a confident guess -- the exact failure [CMR-1c] exists to prevent.
    """
    from custom_components.eufy_vacuum.core import manager as _mgr

    monkeypatch.setattr(_mgr, "sweep_siblings", lambda reg, entry: (
        ["button.dock_a_stop_dry_mop", "button.dock_b_stop_dry_mop"], 2))
    monkeypatch.setattr(
        er.async_get(manager.hass), "async_get", lambda eid: object(), raising=False)

    assert manager._find_button_entity_by_tokens(
        object_id="alfred", required_tokens=["dry", "mop"],
        # overlapping and larger, but NOT a superset of ["dry", "mop"]
        rival_token_sets=[["stop", "dry"], ["dry", "mop"]],
    ) is None


def test_bindings_report_derived_for_a_role_that_resolved_on_its_own(manager):
    """[CMR-2] live:ENT-13 — a declared role that resolved records WHY.

    `entity_sources` only ever recorded a PROBE-resolved role, so a role from the
    adapter's declared map carried no provenance and the card fell back to
    "Name match" regardless — a positive claim that a rung fired, on a row where
    nothing was recorded. Measured on a live install before this landed: 21 of 21
    rows on one vacuum, 12 of 17 on the other.

    "Name match" is the right words; it just has to be EARNED. A declared id that
    resolves on its own is exactly that.
    """
    from custom_components.eufy_vacuum.adapters.registry import register_adapter_config

    register_adapter_config(_VAC, {
        "adapter_id": "t", "source": "t",
        "entities": {"battery": "sensor.alfred_battery"},
        "room_profiles": {"builtins": {}},
    })
    manager.hass.states.async_set("sensor.alfred_battery", "100")

    rows = {r["role"]: r for r in manager._entity_bindings(_VAC)}
    assert rows["battery"]["entity_id"] == "sensor.alfred_battery"
    assert rows["battery"]["chosen_by"] == "derived", (
        "a declared role that resolved on its own must record derivation, not "
        "leave the card to assume it"
    )


def test_bindings_do_not_invent_provenance_for_an_unresolved_role(manager):
    """[CMR-2b] The over-correction guard.

    Annotating must not become "assert a rung fired for everything". A role whose
    entity does not resolve has no provenance to report, and saying "Name match"
    about a binding that is not working would be the original defect wearing a
    new hat.
    """
    from custom_components.eufy_vacuum.adapters.registry import register_adapter_config

    register_adapter_config(_VAC, {
        "adapter_id": "t", "source": "t",
        "entities": {"battery": "sensor.alfred_does_not_exist"},
        "room_profiles": {"builtins": {}},
    })

    rows = {r["role"]: r for r in manager._entity_bindings(_VAC)}
    assert rows["battery"]["chosen_by"] is None, (
        "an unresolved role must report no provenance at all"
    )


# ---------------------------------------------------------------------------
# [MD-10] the idempotence of the notification channels.
#
# Doc 33 §5 names five channels held HERE (room updates, run-profile updates,
# room-history updates, room-rule-status updates, new managed vacuums) plus the theme
# channel, which delegates to the subsystem owning its data. The five local ones are
# the ones with guards to take.
#
# NOTE ON THE CHANNEL COUNT: the code also delegates `clean_order` the same way themes
# does (manager.py:1071-1077), so there are SEVEN channels with TWO delegated, where
# doc 33 §5 says six with one. The five asserted below are unaffected; the count is
# recorded here because a reader trusting the doc's arithmetic would look for one
# delegated channel and find two.
# ---------------------------------------------------------------------------

#: How long [MD-11]'s background task would run if shutdown failed to cancel it. Short
#: BY NECESSITY, not for speed -- see that test's docstring: an uncancelled task is
#: AWAITED by `async_shutdown`, so this bound is the difference between the ablation
#: failing and the ablation hanging.
_CANCEL_WAIT_SECONDS = 5

_CHANNELS = [
    ("room_update", "_room_update_callbacks"),
    ("run_profile_update", "_run_profile_update_callbacks"),
    ("room_history_update", "_room_history_update_callbacks"),
    ("room_rule_status_update", "_room_rule_status_update_callbacks"),
    ("vacuum_added", "_vacuum_added_callbacks"),
]


@pytest.mark.parametrize(
    ("channel", "attr"), _CHANNELS, ids=[c[0] for c in _CHANNELS]
)
def test_md10_every_local_notification_channel_is_idempotent_both_ways(
    manager, channel, attr
):
    """[MD-10] Five channels, ten guards, one table.

    A PLATFORM RE-REGISTERS ON RELOAD, which is the reason doc 33 §5 gives, and the two
    directions fail differently:

      - register twice without the guard puts the SAME callback in the list twice, so
        every notification fires it twice. On the room-history channel that is two
        `async_write_ha_state` calls per room update, per duplicate, forever.
      - unregister something absent without the guard reaches `list.remove`, which
        raises ValueError on a missing element. That runs inside HA's unload path, so
        the exception surfaces as a failed teardown rather than as a harmless no-op.

    `count(cb) == 1` IS THE ASSERTION, not `cb in lst`. Membership is true of a list
    holding the callback twice, which is precisely the state the guard exists to
    prevent -- so the obvious assertion is invariant under the mutation it should catch.

    THE COUNTS ARE DELTAS AGAINST THE FIXTURE, because the manager under test already
    has real subscribers on some of these channels; an absolute length would be
    asserting the fixture rather than the guard.

    Ten guards and one table on purpose: a test per channel proves only that each copy
    agrees with itself, and ten near-identical copies are exactly where one drifts.
    """
    lst = getattr(manager, attr)
    register = getattr(manager, "register_%s_callback" % channel)
    unregister = getattr(manager, "unregister_%s_callback" % channel)
    before = len(lst)

    def cb(**kwargs):
        return None

    register(cb)
    register(cb)
    assert lst.count(cb) == 1, (
        "%s accumulated a duplicate: every notification would fire it twice" % channel
    )
    assert len(lst) == before + 1

    unregister(cb)
    assert cb not in lst and len(lst) == before

    unregister(cb)          # absent now -- list.remove would raise ValueError here
    assert len(lst) == before, (
        "unregistering an absent callback disturbed the channel"
    )


async def test_md11_shutdown_cancels_every_task_and_timer_it_was_given(manager):
    """[MD-11] `async_shutdown` exists so "a reloaded entry's previous manager can
    neither run nor write" -- a task that survives teardown writes to a store the new
    manager has replaced.

    THE TASK IS A REAL `asyncio.Task` AND THE ASSERTION IS `cancelled()`, not that the
    set was emptied. Clearing the collection is what a shutdown that forgot to cancel
    anything also does, and it is the more likely regression: the loop and the clear
    are separate statements. A task object that reports cancelled can only have got
    there through `task.cancel()`.

    THE TIMER CANCELS ARE RECORDED RATHER THAN RAISING, because this seam swallows: the
    loop wraps each `cancel()` in its own try/except. A raising stub would be caught and
    prove nothing -- the same distinction doc 12 §1 records paying for once already. So
    the stubs append, and the assertion is that both were called.

    THE RETURNED COUNTS ARE DELTAS, since the fixture's manager may already hold timers
    of its own; and they are asserted because that dict is what `__init__.py` logs on
    unload, so a shutdown that cancelled nothing but reported two would read as healthy.

    THE TASK'S SLEEP IS BOUNDED AND THAT IS LOAD-BEARING, measured the hard way. With a
    3600-second sleep this test did not FAIL under the `task.cancel()` mutation, it HUNG:
    `async_shutdown` awaits `asyncio.gather(*cancelled_tasks, return_exceptions=True)`,
    and a task that was never cancelled is simply awaited to completion. Two ablation
    runs died on it. A mutation whose failure mode is an unbounded wait is not a bite --
    in CI it is a job timeout with no assertion to read. At `_CANCEL_WAIT_SECONDS` the
    healthy path still pays nothing (the cancel lands immediately) and the mutant waits
    out the bound and then fails on `task.cancelled()`, which is a red with a message.
    """
    before_timers = len(manager._timers)
    before_tasks = len(manager._background_tasks)

    cancelled_timers = []
    manager._timers.add(lambda: cancelled_timers.append("t1"))
    manager._timers.add(lambda: cancelled_timers.append("t2"))

    async def _pending():
        await asyncio.sleep(_CANCEL_WAIT_SECONDS)

    task = manager.hass.async_create_task(_pending())
    manager._background_tasks.add(task)

    out = await manager.async_shutdown()

    assert task.cancelled(), "a registered background task survived shutdown"
    assert sorted(cancelled_timers) == ["t1", "t2"], (
        "not every registered timer-cancel was called: %r" % (cancelled_timers,)
    )
    assert out["tasks_cancelled"] == before_tasks + 1
    assert out["timers_cancelled"] == before_timers + 2
    assert not manager._background_tasks and not manager._timers

    # idempotent, as the docstring claims: a second call reports nothing to do
    assert await manager.async_shutdown() == {
        "timers_cancelled": 0, "tasks_cancelled": 0,
    }
