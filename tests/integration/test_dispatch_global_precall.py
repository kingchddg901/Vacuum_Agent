"""Tests for the global fan/mop pre-call (Wave 2b follow-up).

Roborock exposes fan + water only as GLOBAL device settings (app_segment_clean
carries passes only), so before dispatch the framework pushes one fan + one mop
value, max-wins across the selected rooms. Driven entirely by the adapter's
dispatch.global_pre_calls — no brand logic in core.

Coverage targets
----------------
[GPC-1] fan: max-wins over the suction rank; case-insensitive (default "Max").
[GPC-2] water: max-wins -> the mop-intensity select.
[GPC-3] no global_pre_calls declared -> no service calls (Eufy).
[GPC-4] a value absent from the rank is ignored; all-unrankable -> no call.
[GPC-5] all rooms water=off -> mop pushed off (not skipped).

Mixed-batch safe water (mixed_mode_water_policy="safest"):
[GPC-6] a MIXED mop + vacuum-only batch picks the SAFEST (lowest) water, not the strongest,
        so a dry room is never wet-mopped by the device-global select.
[GPC-6b] an ALL-VACUUM batch forces water OFF (issue #51) -- the old guard only fired on a
        MIXED batch, so zero mop rooms fell through to max-wins and pushed the room's
        STORED water level, because resolved_rooms keeps it on a dry room.
[GPC-6c] ...same across several dry rooms, one of them asking for HIGH.
[GPC-6d] a safest-water target that does NOT EXIST aborts the dispatch (issue #51) --
        HA warns rather than raises on a missing service target, so the abort could
        never fire and the run silently kept the vendor app's water.
[GPC-6e] `target_role` resolves the entity at CALL time, so a rescued (localized)
        entity receives the push -- pre_calls are built before the rescue runs.
[GPC-7] an ALL-MOP batch keeps max-wins even with the safest marker (single-mode).
[GPC-8] the safest marker does NOT touch a fan_speed entry (suction stays max-wins).
[GPC-9] chosen "off" but the target select has no "off" option -> lower to the select's
        minimum available option (never leave a prior HIGH value).
[GPC-10] a vacuum-only room with NO water_level field still forces the safe 'off' — the
        presence of a dry room is the signal, not the min of DECLARED levels.
[GPC-11] DQ-ACT-6: pre-calls run AFTER payload resolution, so a start that aborts
        there leaves the robot's global settings untouched.
[GPC-12] the safest-water push RAISING aborts the dispatch -- [GPC-6d] covers the
        target that does not EXIST, which HA answers with a warning; this covers the
        service that exists and FAILS, which is the only way the `except` is reached.
[GPC-13] a non-safest pre-call that raises degrades quietly and the loop continues,
        so one brand's broken select cannot abort a run it was never protecting.
[GPC-14] a missing target WITHOUT the safest marker warns and continues -- the
        best-effort half of the [GPC-6d] refusal.
[RGS-17] The outline is the PLAN's own answer, and asking for it must cost nothing.
[RGS-18] A charge-wait stage keeps its INDEX and loses its block.
[RGS-19] `current` is what the card seeds its pickers from, so it has to speak the same
         language as `options`.

Idempotence (issues #78/#79) -- this entry runs once at job start AND once per phase,
so a strict-order run re-sent an identical value at every room start and a robot that
acknowledges the write chimed each time. The evidence for suppressing a re-send is OUR
OWN earlier push, never the reported state: see dispatch/manager.py for why the state
cannot carry that weight on the water entry.
[GPC-15] a mid-job re-send of the SAME value to the SAME target is suppressed (one send
        across two calls).
[GPC-16] a NEW job re-sends it, even though the previous job pushed the same value --
        `reuse_pushed_values` defaults to False, which is the fail-safe polarity.
[GPC-17] a target that has since reported something ELSE vetoes the skip and re-sends,
        so an external change the poll has caught re-arms the push.
[GPC-18] absence is no information: (a) an `unavailable` target does NOT veto our own
        evidence, and (b) a reported value alone, with no push of ours behind it, NEVER
        suppresses the first push. (b) is the wet-mop protection -- it is the whole
        reason this is a provenance check and not a state check.
[GPC-19] DQ-ACT-7: the comparison is case-normalised on BOTH sides, so it is not alive
        on a lowercase-option device and dead on a capitalised one.
[GPC-20] a push that RAISED leaves no evidence, so the next phase pushes again.
[GPC-21] the skip never pre-empts the [GPC-6d]/#51 existence refusal: a recorded push
        plus a target that has since vanished still ABORTS.
[GPC-22] where the value is read from follows the service DOMAIN -- a select's value is
        its state, a vacuum's fan speed is an attribute. Both halves, because reading
        the wrong one is silent.
[GPC-22c] an entry may DECLARE the attribute to read, overriding the domain default.
[GPC-23] an entry missing ANY required key is skipped; its sibling still fires.
        Parametrised over all five terms of the conjunction -- a partial guard
        reads as complete.
[GPC-24] the safest-water path with nothing rankable pushes NOTHING (not 'off').
[GPC-25] the off-fallback walk finding NO candidate: the call still goes out carrying
        'off' to a select that has no 'off'. Pins today's behaviour and NAMES the gap.
        Nothing shipped reaches it, so without this test the branch is only present.

RUN-LEVEL GLOBAL SETTINGS (dispatch.global_settings) — a MODE, not a push. These FOLLOW
the device's customized-cleaning gate instead of flipping it, which is what separates them
from the zone path in test_dispatch_zone_clean.py.
[RGS-1] gate OFF -> the chosen globals are pushed and read back; reports that a restore
        is owed.
[RGS-2] gate ON -> NOTHING is pushed and no restore is owed. The per-room store owns that
        mode and the global selects are `unavailable`, so a push would be refused anyway.
[RGS-3] no dispatch.global_settings declared -> no calls at all (every brand but Dreame).
[RGS-4] settings declared but none CHOSEN -> no calls; the device keeps what it holds.
[RGS-5] a read-back mismatch RAISES rather than cleaning with settings that did not take.
[RGS-6] THE SNAPSHOT IS JOB-SCOPED. A later phase re-applies over the FIRST apply's
        priors, so the restore returns the owner's pre-JOB values -- not the previous
        phase's. Re-snapshotting would "restore" a setting the owner never chose.
[RGS-7] the restore POPS its state, so a second call (a cancel racing a finalize) is a
        harmless no-op rather than a second write.
[RGS-8] this path NEVER touches the gate. A zone flips it; a run must not, or it would
        silently change the mode the owner selected.
[RGS-9] the dashboard snapshot PROJECTS the spec for the card, dropping an axis with no
        options. The card cannot render a panel for a field that never crosses.
[RGS-10] the snapshot's mode MIRRORS the gate switch -- on/off, and None for an absent
        switch, an unreadable state, or a brand with no such mode. The card renders the
        panel off this, so a wrong value here shows a control the device would refuse.

PER-PHASE (the request outlives the call that carried it):
[RGS-11] a phase inherits the BASE and its own override wins key by key -- it never has
        to restate a full set.
[RGS-12] phase keys normalise from the strings a service call delivers; a str/int
        mismatch would look exactly like "this phase has no override".
[RGS-13] THE WATER FLOOR. A phase whose rooms ask for no mop mode has its water lowered
        to the dry rung and its mode to the dry one, EVEN WHEN ITS OWN OVERRIDE SAYS
        OTHERWISE -- a device-global water value cannot be zeroed per room, so a wet
        override would wet every room in that phase. An EMPTY room list is not evidence
        of dryness and must not trigger it.
[RGS-14] the restore fires on EVENT_JOB_FINISHED, which is the ONLY place that sees all
        three exits (lifecycle / pause-timeout / path-blocker). Parametrised over the
        shapes those three send.
[RGS-15] an event for ANOTHER vacuum does not restore this one.
[RGS-16] the request dies with the job: a second job does not inherit the first's
        settings, and re-arming does not leak a listener.
[RGS-20] A REFUSED FIRST APPLY PUTS BACK WHAT DID TAKE. The apply writes every axis
        before reading any back, so a partial take raises with the accepted axes on the
        device -- and the refusal aborts the START, so the job-finished restore never
        arms. The accepted axis must be back on the owner's value, and nothing may be
        left owed. A LATER phase must NOT restore here: the job is running, its restore
        IS armed, and per-phase restoring is the thrash the job-scoped design avoids.
"""

from __future__ import annotations

import pytest

from homeassistant.exceptions import HomeAssistantError

from custom_components.eufy_vacuum.adapters.registry import register_adapter_config


_VAC = "vacuum.ivy"
_MOP = "select.ivy_mop_intensity"

_PRE_CALLS = [
    {
        "field": "fan_speed",
        "rank": ["gentle", "quiet", "balanced", "turbo", "max"],
        "service": {"domain": "vacuum", "service": "set_fan_speed", "value_key": "fan_speed"},
    },
    {
        "field": "water_level",
        "rank": ["off", "low", "medium", "high"],
        "service": {
            "domain": "select", "service": "select_option",
            "value_key": "option", "target_entity_id": _MOP,
        },
    },
]


def _register(hass, *, pre_calls=_PRE_CALLS):
    dispatch = {"template": "roborock_segment_clean", "service_domain": "vacuum",
                "service_name": "send_command", "command": "app_segment_clean"}
    if pre_calls is not None:
        dispatch["global_pre_calls"] = pre_calls
    register_adapter_config(_VAC, {
        "adapter_id": "rb", "source": "code", "entities": {}, "dispatch": dispatch,
    })


def _capture(hass, *, targets_exist=True):
    """Register stub fan + select services that record their call data.

    ``targets_exist`` also puts the TARGET ENTITIES in the state machine, which is
    what production looks like and what these tests previously omitted. It matters
    because a pre-call now refuses when its target does not exist: HA does not raise
    on a service call naming a missing entity, it logs a warning, so the old
    behaviour was a silent no-op that the safety abort could never catch (issue #51).
    Pass False to model exactly that install.
    """
    if targets_exist:
        hass.states.async_set(_VAC, "docked")
        hass.states.async_set(_MOP, "off", {"options": ["off", "low", "medium", "high"]})

    fan: list[dict] = []
    sel: list[dict] = []

    async def _set_fan(call):
        fan.append(dict(call.data))

    async def _select_option(call):
        sel.append(dict(call.data))

    hass.services.async_register("vacuum", "set_fan_speed", _set_fan)
    hass.services.async_register("select", "select_option", _select_option)
    return fan, sel


async def test_fan_and_water_max_wins(hass, manager):
    """[GPC-1] + [GPC-2]"""
    _register(hass)
    fan, sel = _capture(hass)
    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC,
        resolved_rooms=[
            {"fan_speed": "quiet", "water_level": "off"},
            {"fan_speed": "Max", "water_level": "high"},   # capitalized default
            {"fan_speed": "turbo", "water_level": "low"},
        ],
    )
    assert fan == [{"entity_id": _VAC, "fan_speed": "max"}]
    assert sel == [{"entity_id": _MOP, "option": "high"}]


async def test_no_pre_calls_when_absent(hass, manager):
    """[GPC-3]"""
    _register(hass, pre_calls=None)
    fan, sel = _capture(hass)
    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC, resolved_rooms=[{"fan_speed": "max", "water_level": "high"}]
    )
    assert fan == []
    assert sel == []


async def test_unrankable_values_skipped(hass, manager):
    """[GPC-4] Eufy-flavored values not in the Roborock rank are ignored."""
    _register(hass)
    fan, sel = _capture(hass)
    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC,
        resolved_rooms=[{"fan_speed": "Boost", "water_level": "Standard"}],
    )
    assert fan == []   # "boost" not in the fan rank
    assert sel == []   # "standard" not in the water rank


async def test_all_off_pushes_off(hass, manager):
    """[GPC-5] all rooms vacuum-only -> mop explicitly pushed off."""
    _register(hass)
    fan, sel = _capture(hass)
    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC,
        resolved_rooms=[
            {"fan_speed": "balanced", "water_level": "off"},
            {"fan_speed": "balanced", "water_level": "off"},
        ],
    )
    assert fan == [{"entity_id": _VAC, "fan_speed": "balanced"}]
    assert sel == [{"entity_id": _MOP, "option": "off"}]


# ---------------------------------------------------------------------------
# Mixed-batch safe water (defect: a mixed mop + vacuum-only batch on a settable
# device max-wins the GLOBAL water select to the strongest, wet-mopping the dry
# rooms). mixed_mode_water_policy="safest" flips a MIXED batch to the lowest water.
# ---------------------------------------------------------------------------

_SAFEST_WATER = [
    {
        "field": "water_level",
        "rank": ["off", "low", "medium", "high"],
        "mixed_mode_water_policy": "safest",
        "service": {
            "domain": "select", "service": "select_option",
            "value_key": "option", "target_entity_id": _MOP,
        },
    },
]


async def test_mixed_batch_picks_safest_water(hass, manager):
    """[GPC-6] a vacuum-only room (no mop clean_mode) alongside a HIGH-water mop room ->
    the global select is pushed to the SAFEST (off), never high, so the dry room isn't
    wet-mopped. (Max-wins would have pushed 'high' and wet-mopped the vacuum-only room.)"""
    _register(hass, pre_calls=_SAFEST_WATER)
    _fan, sel = _capture(hass)
    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC,
        resolved_rooms=[
            {"clean_mode": "vacuum", "water_level": "off"},          # vacuum-only (dry)
            {"clean_mode": "vacuum_mop", "water_level": "high"},     # mop, high water
        ],
    )
    assert sel == [{"entity_id": _MOP, "option": "off"}]


async def test_all_vacuum_batch_forces_water_off(hass, manager):
    """[GPC-6b] issue #51: an ALL-VACUUM batch must push water OFF, not the room's
    stored level.

    The mixed-batch guard read `0 < mop_rooms < len(rooms)`, so a batch with NO mop
    rooms — the plainest "vacuum only" request there is — was not "mixed" and fell
    through to max-wins. Max-wins then FINDS a level, because `resolved_rooms` is the
    framework's internal record and keeps `water_level` on a dry room; only the wire
    payload drops it. So a single vacuum-only room pushed its stored water to the
    device-global mop select and the robot mopped.

    Reported on a Qrevo Curv: "I set up one room for vacuum only ... and it ran it as
    normal with mopping." His run was exactly this shape — Scope: Single Room, one
    room, vacuum profile.
    """
    _register(hass, pre_calls=_SAFEST_WATER)
    _fan, sel = _capture(hass)
    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC,
        resolved_rooms=[{"clean_mode": "vacuum", "water_level": "medium"}],
    )
    assert sel == [{"entity_id": _MOP, "option": "off"}]


async def test_all_vacuum_multi_room_forces_water_off(hass, manager):
    """[GPC-6c] the same for several dry rooms, including one asking for HIGH water.

    A stored water level on a room the user set to vacuum-only is stale intent, not a
    request. Max-wins would have picked 'high' here and wet-mopped every dry room.
    """
    _register(hass, pre_calls=_SAFEST_WATER)
    _fan, sel = _capture(hass)
    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC,
        resolved_rooms=[
            {"clean_mode": "vacuum", "water_level": "high"},
            {"clean_mode": "vacuum", "water_level": "low"},
        ],
    )
    assert sel == [{"entity_id": _MOP, "option": "off"}]


async def test_missing_safest_target_aborts_instead_of_silently_no_opping(hass, manager):
    """[GPC-6d] issue #51: a target that does not exist must REFUSE, not warn.

    The abort below this line could never fire. Home Assistant does not raise when a
    service call names a missing entity — it collects the ids and calls log_missing(),
    a WARNING. So on an install whose mop select is `..._wisch_intensitat` while we
    aimed at `..._mop_intensity`, the water push no-opped, `except Exception` never
    ran, the safety abort never happened, and the run proceeded with whatever water
    the vendor app had last set. Silent, and exactly the wet-mop this guard exists to
    prevent.
    """
    _register(hass, pre_calls=_SAFEST_WATER)
    _fan, sel = _capture(hass, targets_exist=False)   # the localized install

    with pytest.raises(HomeAssistantError, match="dispatch aborted"):
        await manager._run_global_pre_calls(
            vacuum_entity_id=_VAC,
            resolved_rooms=[{"clean_mode": "vacuum", "water_level": "off"}],
        )
    assert sel == []


async def test_pre_call_target_resolves_by_role_not_frozen_id(hass, manager):
    """[GPC-6e] a `target_role` reads the RESOLVED entity at call time.

    global_pre_calls are built BEFORE resolve_declared_entities runs, so any id baked
    into them is the pre-rescue guess. Naming the role instead lets the rescued
    entity — here a German one — receive the call.
    """
    _GERMAN = "select.ivy_wisch_intensitat"
    dispatch = {
        "template": "roborock_segment_clean", "service_domain": "vacuum",
        "service_name": "send_command", "command": "app_segment_clean",
        "global_pre_calls": [{
            "field": "water_level",
            "rank": ["off", "low", "medium", "high"],
            "mixed_mode_water_policy": "safest",
            "service": {
                "domain": "select", "service": "select_option",
                "value_key": "option", "target_role": "mop_intensity",
            },
        }],
    }
    register_adapter_config(_VAC, {
        "adapter_id": "rb", "source": "code",
        # What the resolver produced: the role bound to the localized entity.
        "entities": {"mop_intensity": _GERMAN},
        "dispatch": dispatch,
    })
    _fan, sel = _capture(hass, targets_exist=False)
    hass.states.async_set(_VAC, "docked")
    hass.states.async_set(_GERMAN, "off", {"options": ["off", "low", "medium", "high"]})

    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC,
        resolved_rooms=[{"clean_mode": "vacuum", "water_level": "off"}],
    )
    assert sel == [{"entity_id": _GERMAN, "option": "off"}]


async def test_all_mop_batch_keeps_max_wins(hass, manager):
    """[GPC-7] a single-mode ALL-MOP batch is NOT mixed, so even with the safest marker it
    keeps max-wins -> the strongest requested water (high)."""
    _register(hass, pre_calls=_SAFEST_WATER)
    _fan, sel = _capture(hass)
    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC,
        resolved_rooms=[
            {"clean_mode": "mop", "water_level": "low"},
            {"clean_mode": "vacuum_mop", "water_level": "high"},
        ],
    )
    assert sel == [{"entity_id": _MOP, "option": "high"}]


async def test_safest_marker_does_not_touch_fan(hass, manager):
    """[GPC-8] the marker rides only the water entry; a fan entry stays max-wins even in a
    mixed batch (suction is safe to run strong on every room)."""
    pre = [_PRE_CALLS[0], _SAFEST_WATER[0]]   # fan (no marker) + water (safest)
    _register(hass, pre_calls=pre)
    fan, sel = _capture(hass)
    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC,
        resolved_rooms=[
            {"clean_mode": "vacuum", "fan_speed": "quiet", "water_level": "off"},
            {"clean_mode": "mop", "fan_speed": "turbo", "water_level": "high"},
        ],
    )
    assert fan == [{"entity_id": _VAC, "fan_speed": "turbo"}]     # fan: still max-wins
    assert sel == [{"entity_id": _MOP, "option": "off"}]          # water: safest (mixed)


async def test_off_fallback_to_min_option_when_no_off(hass, manager):
    """[GPC-9] chosen 'off' but the target select exposes only low/medium/high -> lower to
    the minimum available option (low), never leave a prior (possibly HIGH) value."""
    _register(hass, pre_calls=_SAFEST_WATER)
    _fan, sel = _capture(hass)
    # The select advertises NO "off" option.
    hass.states.async_set(_MOP, "high", {"options": ["low", "medium", "high"]})
    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC,
        resolved_rooms=[
            {"clean_mode": "vacuum", "water_level": "off"},
            {"clean_mode": "mop", "water_level": "high"},
        ],
    )
    # Mixed -> safest is "off", but the select has no "off" -> the minimum it DOES have (low).
    assert sel == [{"entity_id": _MOP, "option": "low"}]


async def test_mixed_batch_vacuum_room_without_water_level(hass, manager):
    """[GPC-10] a vacuum-only room that carries NO water_level field still forces the safe
    'off' — the presence of a dry room is the signal, not the min of DECLARED levels (which
    would leave the mop room's 'high' as the only rankable value and wet-mop the dry room)."""
    _register(hass, pre_calls=_SAFEST_WATER)
    _fan, sel = _capture(hass)
    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC,
        resolved_rooms=[
            {"clean_mode": "vacuum"},                                 # dry, no water_level key
            {"clean_mode": "vacuum_mop", "water_level": "high"},      # mop, high water
        ],
    )
    assert sel == [{"entity_id": _MOP, "option": "off"}]


# ---------------------------------------------------------------------------
# [GPC-11] DQ-ACT-6 — ordering: the device is not reconfigured by a start that
# then fails to reach dispatch.
# ---------------------------------------------------------------------------

def test_pre_calls_run_after_payload_resolution():
    """[GPC-11] DQ-ACT-6: a failed start must not leave the robot rewritten.

    The pre-calls push GLOBAL device settings — on Roborock, the mop-intensity
    select. They used to run BEFORE _resolve_live_dispatch_payload, which is a
    real failure path rather than a theoretical one: it raises when the map has
    been re-segmented and the stored slugs no longer resolve
    (dispatch/manager.py, "been re-segmented; re-import rooms"). The start then
    aborted with the robot's global mop intensity already changed and nothing to
    put it back, so the next clean the user ran from the vendor app inherited a
    setting that outlived the job it was made for.

    ORDER is the fix, so order is what this pins — read off the real start path
    rather than from a stub sequence, because a mock-driven ordering test passes
    just as happily when the production order is wrong: the mocks answer in the
    order the test calls them, not the order the code does.
    """
    import inspect

    from custom_components.eufy_vacuum.core.manager import EufyVacuumManager

    src = inspect.getsource(EufyVacuumManager.start_selected_rooms)

    resolve_at = src.index("await self._resolve_live_dispatch_payload(")
    pre_calls_at = src.index("await self._run_global_pre_calls(")
    dispatch_at = src.index("await self._dispatch_clean_payload(")

    assert resolve_at < pre_calls_at, (
        "global pre-calls run before payload resolution — a resolution failure "
        "would abort the start with the device already reconfigured (DQ-ACT-6)"
    )
    assert pre_calls_at < dispatch_at, (
        "pre-calls must still precede dispatch, or the settings they push do not "
        "apply to the job being dispatched"
    )


# ---------------------------------------------------------------------------
# The pre-call FAILURE handler.
#
# [GPC-6d] above pins the target that does not EXIST. That is a different path:
# HA answers a missing target with a warning, never an exception, which is why the
# existence check had to be added ahead of the `try` at all. The `except` block is
# therefore reached only when the service EXISTS and FAILS -- an unregistered
# domain, or a select that rejects the option -- and nothing exercised it.
#
# The split matters because the two halves disagree on purpose: with the safest
# marker a failure ABORTS, without it the failure is swallowed so one brand's broken
# entity cannot kill a run the guard was never protecting.
# ---------------------------------------------------------------------------


def _raise_on_select(hass, exc=RuntimeError("device rejected the option")):
    """Replace the recording select handler with one that fails.

    Registered AFTER `_capture` so the target entities it puts in the state machine
    still exist -- otherwise the existence check refuses first and the `try` is never
    entered, which would make these tests pass for the wrong reason.
    """
    async def _boom(call):
        raise exc

    hass.services.async_register("select", "select_option", _boom)


async def test_safest_water_push_that_raises_aborts_the_dispatch(hass, manager):
    """[GPC-12] the safest push FAILING must abort, not proceed.

    Same consequence as [GPC-6d] and a different cause. If the select is present but
    rejects the write, the device keeps whatever water the vendor app last set, and a
    batch containing a dry room gets wet-mopped by the device-global value. The
    abort is the only thing standing between a failed write and a wet floor.
    """
    _register(hass, pre_calls=_SAFEST_WATER)
    _fan, sel = _capture(hass)          # targets EXIST, so the existence check passes
    _raise_on_select(hass)

    with pytest.raises(HomeAssistantError, match="dispatch aborted"):
        await manager._run_global_pre_calls(
            vacuum_entity_id=_VAC,
            # one vacuum-only room -> _any_dry_room, which is what arms _use_safest.
            # Without a dry room the marker alone does nothing and this would pass
            # while testing the best-effort path instead.
            resolved_rooms=[{"clean_mode": "vacuum", "water_level": "off"}],
        )
    assert sel == []


async def test_best_effort_pre_call_that_raises_does_not_abort(hass, manager):
    """[GPC-13] without the safest marker, a failing pre-call is swallowed."""
    _register(hass)                     # _PRE_CALLS: no mixed_mode_water_policy
    fan, sel = _capture(hass)
    _raise_on_select(hass)

    # Must NOT raise.
    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC,
        # `fan_speed` is load-bearing: without it the fan entry is UNRANKABLE and
        # skipped ([GPC-4]), so `fan` would be empty whether or not the loop survived
        # the failure -- the assertion below would pass for the wrong reason.
        resolved_rooms=[{"clean_mode": "vacuum_mop", "water_level": "high",
                         "fan_speed": "max"}],
    )

    # The fan entry precedes the water entry, so a non-empty `fan` proves the loop
    # reached the failing entry and carried on rather than unwinding.
    assert fan == [{"entity_id": _VAC, "fan_speed": "max"}]
    assert sel == []


async def test_missing_target_without_safest_marker_degrades_quietly(hass, manager):
    """[GPC-14] the best-effort half of [GPC-6d]: warn and continue, never refuse.

    Both targets are absent here -- the water entry names the mop select, and the fan
    entry names no target at all so it falls back to the vacuum entity, which
    `targets_exist=False` also withholds. Neither may raise.
    """
    _register(hass)                     # no safest marker
    fan, sel = _capture(hass, targets_exist=False)

    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC,
        # BOTH fields present on purpose. Omitting `fan_speed` leaves the fan entry
        # unrankable and skipped ([GPC-4]), so `fan == []` would hold without the
        # existence check ever refusing anything -- the assertion would be vacuous.
        # With it, an empty `fan` means the entry was BUILT and then refused.
        resolved_rooms=[{"clean_mode": "vacuum_mop", "water_level": "high",
                         "fan_speed": "max"}],
    )

    assert fan == []
    assert sel == []


async def test_gpc6f_a_disabled_target_says_so_instead_of_does_not_exist(hass, manager):
    """[GPC-6f] "does not exist" is useless to the person who switched it off.

    A disabled entity has no state, so it lands in the same missing-target branch as one
    that was never created — and the two need different advice. The message the user got
    on ISSUE #67 said the entity did not exist while it sat in their entity list,
    disabled, exactly where it had been put. They spent an upgrade cycle on it.

    The refusal itself is unchanged and must stay: a disabled control on a device that
    can mop still cannot receive the call, so proceeding would wet-mop dry rooms
    ([MS-8]). Only the sentence changes.

    ABLATION: drop the `disabled_by` lookup and this goes red on the wording while
    [GPC-6d] stays green — the abort is the same, the explanation is not.
    """
    from homeassistant.helpers import entity_registry as er

    _register(hass, pre_calls=_SAFEST_WATER)
    _fan, sel = _capture(hass, targets_exist=False)
    # Registered and switched off: no state, so the branch above is reached either way.
    er.async_get(hass).async_get_or_create(
        "select", "roborock", "uid_mop_intensity",
        suggested_object_id=_MOP.split(".", 1)[1],
        disabled_by=er.RegistryEntryDisabler.USER,
    )
    assert hass.states.get(_MOP) is None, "a disabled entity has no state"

    with pytest.raises(HomeAssistantError) as err:
        await manager._run_global_pre_calls(
            vacuum_entity_id=_VAC,
            resolved_rooms=[{"clean_mode": "vacuum", "water_level": "off"}],
        )

    msg = str(err.value)
    assert "DISABLED" in msg, f"the refusal must name the actual cause — got: {msg!r}"
    assert "does not exist" not in msg, (
        "telling someone an entity they can see in their own entity list does not "
        "exist is what sent #67 looking in the wrong place"
    )
    assert "Re-enable it" in msg, "say what to do about it"
    assert sel == [], "the refusal still refuses"


# ---------------------------------------------------------------------------
# Idempotence (issues #78/#79). A user on an S6 MaxV heard a chime at every room
# start of a strict-order run: this entry fires at job start AND once per phase,
# and re-sent an identical value each time.
#
# Every test below asserts across TWO calls, because one call can never show the
# defect -- which is why the 18 tests above all stayed green when the skip landed.
# ---------------------------------------------------------------------------


async def test_mid_job_resend_of_the_same_value_is_suppressed(hass, manager):
    """[GPC-15] the chime. One send across two calls in the same job.

    ABLATION: delete the `_pushed_pre_call_values.get(...)` skip in
    dispatch/manager.py and this goes red with two identical sends -- which is the
    behaviour the reporter heard.
    """
    _register(hass, pre_calls=_SAFEST_WATER)
    _fan, sel = _capture(hass)
    rooms = [{"clean_mode": "vacuum", "water_level": "off"}]

    await manager._run_global_pre_calls(vacuum_entity_id=_VAC, resolved_rooms=rooms)
    assert sel == [{"entity_id": _MOP, "option": "off"}], "job start always pushes"

    # The phase runner's call: same job, same value, same target.
    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC, resolved_rooms=rooms, reuse_pushed_values=True,
    )
    assert len(sel) == 1, f"the re-send should have been suppressed, got {sel!r}"


async def test_a_new_job_re_sends_even_a_value_the_last_job_pushed(hass, manager):
    """[GPC-16] `reuse_pushed_values=False` is the fail-safe default.

    A new job knows nothing about what the device holds: the vendor app may have
    moved the select since the last run ended. So the first push of every job goes
    out unconditionally, and a caller that forgets the flag gets that behaviour
    rather than inheriting a stale permission to skip.

    ABLATION: make the reset unconditional on `reuse_pushed_values` (or drop the
    per-vacuum clear) and this goes red with one send.
    """
    _register(hass, pre_calls=_SAFEST_WATER)
    _fan, sel = _capture(hass)
    rooms = [{"clean_mode": "vacuum", "water_level": "off"}]

    await manager._run_global_pre_calls(vacuum_entity_id=_VAC, resolved_rooms=rooms)
    # A SECOND JOB -- the default, not reuse_pushed_values=True.
    await manager._run_global_pre_calls(vacuum_entity_id=_VAC, resolved_rooms=rooms)

    assert len(sel) == 2, (
        "a new job must re-assert the safe water; skipping it would trust a reading "
        f"that may be a poll interval out of date. got {sel!r}"
    )


async def test_a_target_reporting_something_else_vetoes_the_skip(hass, manager):
    """[GPC-17] an external change the poll HAS caught re-arms the push.

    This is the half of the design that limits the damage of trusting our own push:
    the record says we set `off`, the select now says `high`, so something moved it
    and the push goes out again.

    ABLATION: drop the `_reported != _wire_norm` clause and this goes red -- the
    mid-run re-assertion of safe water disappears with it.
    """
    _register(hass, pre_calls=_SAFEST_WATER)
    _fan, sel = _capture(hass)
    rooms = [{"clean_mode": "vacuum", "water_level": "off"}]

    await manager._run_global_pre_calls(vacuum_entity_id=_VAC, resolved_rooms=rooms)
    # The vendor app raised it mid-job and the coordinator polled it.
    hass.states.async_set(_MOP, "high", {"options": ["off", "low", "medium", "high"]})

    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC, resolved_rooms=rooms, reuse_pushed_values=True,
    )
    assert len(sel) == 2, f"a disagreeing reading must re-arm the push, got {sel!r}"


async def test_an_unavailable_target_does_not_veto_our_own_evidence(hass, manager):
    """[GPC-18a] absence is no information, so it cannot veto.

    We pushed `off` and the call did not raise, so the device took it. The select
    then going `unavailable` tells us nothing newer -- and re-pushing to an
    unavailable select would RAISE, which on this entry aborts a clean that is
    already running.

    ABLATION: treat a None reading as a disagreement and this goes red.
    """
    _register(hass, pre_calls=_SAFEST_WATER)
    _fan, sel = _capture(hass)
    rooms = [{"clean_mode": "vacuum", "water_level": "off"}]

    await manager._run_global_pre_calls(vacuum_entity_id=_VAC, resolved_rooms=rooms)
    hass.states.async_set(_MOP, "unavailable")

    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC, resolved_rooms=rooms, reuse_pushed_values=True,
    )
    assert len(sel) == 1, f"absence must not re-arm or veto, got {sel!r}"


async def test_a_reported_value_alone_never_suppresses_the_first_push(hass, manager):
    """[GPC-18b] THE WET-MOP PROTECTION. The whole reason this is a provenance check.

    The select already reports `off` and the batch is all-dry, so the value we are
    about to send is the value it claims to hold -- and the push still goes out,
    because that reading can be a poll interval out of date. HA's Roborock
    mop-intensity select registers no push listener, so a vendor-app change does not
    reach it until the next coordinator cycle; `off` is also the modal reading,
    precisely because this code puts it there. Suppressing on that reading alone
    reproduces #51: the run proceeds with whatever water the vendor app last set,
    and the dry rooms get wet-mopped with no warning and no abort.

    ABLATION: add a state-only skip (`if _reported == _wire_norm: continue`) and this
    goes red. That ablation is exactly the fix shape this issue was first written up
    with, which is why the test is here and not in a comment.
    """
    _register(hass, pre_calls=_SAFEST_WATER)
    _fan, sel = _capture(hass)      # seeds the select to "off" -- what we would send
    assert hass.states.get(_MOP).state == "off", "the premise of this test"

    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC,
        resolved_rooms=[{"clean_mode": "vacuum", "water_level": "off"}],
        # Even WITH permission to reuse, there is nothing of ours to reuse.
        reuse_pushed_values=True,
    )
    assert sel == [{"entity_id": _MOP, "option": "off"}], (
        "a value only the state machine claims is not evidence the device holds it"
    )


async def test_the_comparison_is_case_normalised_on_both_sides(hass, manager):
    """[GPC-19] DQ-ACT-7: a bare `==` is dead on a capitalised-option install.

    `rank` is lowercased when it is read, while a select keeps its own option case,
    so the maintainer's lowercase S6 would have shown a working skip while a
    capitalised-option device silently kept chiming.

    ABLATION: drop `.casefold()` from either side and this goes red with two sends.
    """
    _register(hass, pre_calls=_SAFEST_WATER)
    _fan, sel = _capture(hass)
    # A device whose select advertises capitalised options and reports one.
    hass.states.async_set(_MOP, "Off", {"options": ["Off", "Low", "Medium", "High"]})
    rooms = [{"clean_mode": "vacuum", "water_level": "off"}]

    await manager._run_global_pre_calls(vacuum_entity_id=_VAC, resolved_rooms=rooms)
    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC, resolved_rooms=rooms, reuse_pushed_values=True,
    )
    assert len(sel) == 1, (
        f"'Off' and 'off' are the same rung; a case-sensitive read makes the skip "
        f"install-dependent. got {sel!r}"
    )


async def test_a_push_that_raised_leaves_no_evidence(hass, manager):
    """[GPC-20] a failed push must never read as a value the device holds.

    Recorded in the `else` of the try, so only a call that returned without raising
    counts. Were it recorded before or regardless of the outcome, a rejected write
    would suppress every later attempt and leave the device on the vendor app's
    water for the rest of the run.

    ABLATION: move the record above the `await` (or into a `finally`) and this goes
    red with one attempt.
    """
    _register(hass)                  # best-effort: a raise is swallowed, not aborted
    _fan, _sel = _capture(hass)

    attempts: list[dict] = []

    async def _boom_once_then_record(call):
        attempts.append(dict(call.data))
        if len(attempts) == 1:
            raise RuntimeError("device rejected the option")

    hass.services.async_register("select", "select_option", _boom_once_then_record)
    rooms = [{"fan_speed": "balanced", "water_level": "off"}]

    await manager._run_global_pre_calls(vacuum_entity_id=_VAC, resolved_rooms=rooms)
    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC, resolved_rooms=rooms, reuse_pushed_values=True,
    )
    assert len(attempts) == 2, (
        f"the first push raised, so the second must still be attempted. got {attempts!r}"
    )


async def test_the_skip_never_pre_empts_the_missing_target_refusal(hass, manager):
    """[GPC-21] #51's guarantee survives the skip, and ORDERING is what preserves it.

    A recorded push is not a licence to stop checking that the target is still there.
    If the select has vanished since (a re-import, a rename, a disabled entity) the
    safest entry must abort exactly as [GPC-6d] requires -- an unapplied safe-water
    push aborts rather than passing silently.

    ABLATION: move the skip block ABOVE the existence check in dispatch/manager.py
    and this goes red: the recorded value matches, nothing vetoes it (a missing
    entity reads as None), so the dispatch proceeds with no water push and no abort.
    That is #51 re-opened.
    """
    _register(hass, pre_calls=_SAFEST_WATER)
    _fan, sel = _capture(hass)
    rooms = [{"clean_mode": "vacuum", "water_level": "off"}]

    await manager._run_global_pre_calls(vacuum_entity_id=_VAC, resolved_rooms=rooms)
    assert len(sel) == 1
    hass.states.async_remove(_MOP)       # the target is gone

    with pytest.raises(HomeAssistantError, match="dispatch aborted"):
        await manager._run_global_pre_calls(
            vacuum_entity_id=_VAC, resolved_rooms=rooms, reuse_pushed_values=True,
        )
    assert len(sel) == 1, "no further push went out"


async def test_a_selects_value_is_read_from_its_state(hass, manager):
    """[GPC-22a] a select publishes `options` and nothing else; its value IS the state.

    A verbatim copy of the per-room suction skip reads
    `state.attributes.get(value_key)` -- `attributes["option"]` on a select, which
    does not exist. It would read None forever: no veto, no skip ever created, a
    guard that cannot fire and a chime unfixed.

    The select here carries a BOGUS `option` attribute that disagrees with its state,
    so the two read locations give opposite answers and the test can tell them apart.

    ABLATION: read the attribute for every domain and this goes red with two sends.
    """
    _register(hass, pre_calls=_SAFEST_WATER)
    _fan, sel = _capture(hass)
    hass.states.async_set(
        _MOP, "off",
        {"options": ["off", "low", "medium", "high"], "option": "high"},
    )
    rooms = [{"clean_mode": "vacuum", "water_level": "off"}]

    await manager._run_global_pre_calls(vacuum_entity_id=_VAC, resolved_rooms=rooms)
    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC, resolved_rooms=rooms, reuse_pushed_values=True,
    )
    assert len(sel) == 1, (
        f"the state says off and only a non-existent attribute says high. got {sel!r}"
    )


async def test_a_vacuums_fan_speed_is_read_from_its_attribute(hass, manager):
    """[GPC-22b] the other half: a non-select target keeps its value in an attribute.

    Reading the STATE of a vacuum gets `cleaning`/`docked`, never a suction word, so
    getting this backwards is silent -- it never matches, so it never creates a wrong
    skip, it just quietly stops the guard working on that domain. The vacuum here
    reports a state that EQUALS the wire value and an attribute that does not, so the
    two read locations disagree.

    ABLATION: read the state for every domain and this goes red with one send.
    """
    _register(hass, pre_calls=[_PRE_CALLS[0]])      # the fan entry alone
    fan, _sel = _capture(hass)
    hass.states.async_set(_VAC, "max", {"fan_speed": "quiet"})
    rooms = [{"fan_speed": "max"}]

    await manager._run_global_pre_calls(vacuum_entity_id=_VAC, resolved_rooms=rooms)
    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC, resolved_rooms=rooms, reuse_pushed_values=True,
    )
    assert len(fan) == 2, (
        f"the fan_speed attribute says quiet, so the push must go out. Only the "
        f"vacuum's STATE coincidentally reads 'max'. got {fan!r}"
    )


async def test_a_declared_state_attribute_overrides_the_domain_default(hass, manager):
    """[GPC-22c] an entry may name the attribute to read, overriding the domain default.

    Without this the reader has two paths -- state for a select, `value_key` as an
    attribute otherwise -- and a target that keeps its value somewhere else has no way
    to say so. The override existed from the start and NOTHING reached it: no shipped
    adapter declares `state_attribute` on a global pre-call, and the other tests here
    all take one of the two defaults. Coverage found it as one uncovered line, which is
    exactly how a prepared key reads as covered when it is only ever present.

    The vacuum below disagrees with itself ON PURPOSE: `suction` holds the value we
    pushed, `fan_speed` (the `value_key` default) holds something else. Only reading
    the declared attribute can suppress the re-send.

    ABLATION: delete the `if state_attribute:` branch in `_reported_pre_call_value`
    and this goes red with two sends -- the reader falls back to `fan_speed`, sees a
    disagreement, and pushes again.
    """
    entry = {
        "field": "fan_speed",
        "rank": ["gentle", "quiet", "balanced", "turbo", "max"],
        "service": {
            "domain": "vacuum", "service": "set_fan_speed", "value_key": "fan_speed",
            # The declared override: not the state (this is not a select), and not
            # `value_key` either.
            "state_attribute": "suction",
        },
    }
    _register(hass, pre_calls=[entry])
    fan, _sel = _capture(hass)
    hass.states.async_set(_VAC, "docked", {"suction": "max", "fan_speed": "quiet"})
    rooms = [{"fan_speed": "max"}]

    await manager._run_global_pre_calls(vacuum_entity_id=_VAC, resolved_rooms=rooms)
    assert fan == [{"entity_id": _VAC, "fan_speed": "max"}], "job start always pushes"

    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC, resolved_rooms=rooms, reuse_pushed_values=True,
    )
    assert len(fan) == 1, (
        f"the declared attribute `suction` reports 'max', which is what we pushed, so "
        f"the re-send is redundant. Only `fan_speed` disagrees, and it is not what the "
        f"entry asked us to read. got {fan!r}"
    )


# ---------------------------------------------------------------------------
# [GPC-23] / [GPC-24] -- the last two uncovered statements in dispatch/manager.py
# (848 and 896), measured 2026-11-07 with the per-module coverage recipe.
#
# Both drop a pre-call rather than emit a wrong one, and that polarity is the
# whole safety story of this path: these calls set DEVICE-GLOBAL fan and water
# before a run, so a malformed or guessed value is applied to every room in the
# batch, including the dry ones. Silence is the correct failure.
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("missing", ["field", "rank", "domain", "service", "value_key"])
async def test_a_malformed_pre_call_entry_is_skipped(hass, manager, missing):
    """[GPC-23] An entry missing any required key emits nothing, and its SIBLING still fires.

    Line 848 guards a FIVE-TERM conjunction --
    `field and rank and domain and service_name and value_key` -- so it is
    parametrised over all five rather than tested once. A partial guard reads as
    complete: lose one term and four of the five shapes still pass, which is exactly
    the asymmetry a single case cannot see.

    These entries come from an adapter's own `dispatch.global_pre_calls` declaration,
    so the reachable mistake is a hand-written port omitting a key -- the same class
    [SW-14]..[SW-18] covers for settings_write. The sibling assertion is the other
    half: a guard that `break`s instead of `continue`ing would silently drop every
    entry declared after the bad one, and the fan entry sits second here on purpose.
    """
    entry = {
        "field": "water_level",
        "rank": ["off", "low", "medium", "high"],
        "service": {
            "domain": "select", "service": "select_option",
            "value_key": "option", "target_entity_id": _MOP,
        },
    }
    if missing == "field":
        entry.pop("field")
    elif missing == "rank":
        entry.pop("rank")
    elif missing == "domain":
        entry["service"].pop("domain")
    elif missing == "service":
        entry["service"].pop("service")
    elif missing == "value_key":
        entry["service"].pop("value_key")

    _register(hass, pre_calls=[entry, _PRE_CALLS[0]])
    fan, sel = _capture(hass)

    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC,
        resolved_rooms=[{"fan_speed": "turbo", "water_level": "high"}],
    )

    assert sel == [], f"a declaration missing {missing!r} must emit no water call"
    assert fan == [{"entity_id": _VAC, "fan_speed": "turbo"}], (
        "the well-formed sibling declared AFTER the malformed one must still fire -- "
        "this guard skips an entry, it does not abandon the list"
    )


async def test_safest_water_with_nothing_rankable_pushes_nothing(hass, manager):
    """[GPC-24] The safest-water path with no rankable value anywhere stays silent (line 896).

    [GPC-6b] pins that an ALL-VACUUM batch forces water OFF, which is the safe answer
    when the batch tells us something about water. This is the case where it tells us
    NOTHING: every room carries a value outside the entry's rank, so there is no rung
    to choose and no evidence the device should be changed. The code's own comment
    says it -- "a room carrying no rankable value at all still leaves the device
    alone, which is the honest answer".

    THE DISCRIMINATOR AGAINST [GPC-6b] IS THE ASSERTION, not the setup: both batches
    are all-vacuum, and without this guard both would push "off". So `sel == []` is
    the only thing that separates "we chose the safest rung" from "we had no basis to
    choose". The values are deliberately Eufy-flavoured, because the reachable way to
    get here is a room whose stored water level was written under another brand's
    vocabulary -- the same mismatch [GPC-4] covers on the max-wins path.
    """
    _register(hass, pre_calls=_SAFEST_WATER)
    fan, sel = _capture(hass)

    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC,
        resolved_rooms=[
            {"clean_mode": "vacuum", "water_level": "Standard"},
            {"clean_mode": "vacuum", "water_level": "Quick"},
        ],
    )

    assert sel == [], (
        "no room carried a value in the rank, so there is no safest rung to pick and "
        "the device-global select must be left exactly as the user left it"
    )


async def test_off_fallback_when_the_select_shares_nothing_with_the_rank(hass, manager):
    """[GPC-25] The off-fallback walk finding NO candidate -- and what it then sends.

    [GPC-9] covers the fallback working: chosen "off", the select has no "off", so the
    walk lowers to the select's lowest AVAILABLE rank member. This is the arm where
    the walk completes and finds nothing, because the select's options and the entry's
    rank are disjoint. It was the last uncovered branch arc in dispatch/manager.py.

    PINNING CURRENT BEHAVIOUR, AND NAMING A GAP RATHER THAN CHANGING IT. With no
    candidate, `canonical_value` stays "off" and the call goes out carrying "off" --
    to a select that has just told us it has no such option. Home Assistant does not
    raise on an invalid `select_option`; it logs and no-ops. So the fallback that
    exists precisely to avoid a silent no-op degrades, in this one case, into exactly
    one.

    I am asserting what the code does today rather than what it arguably should,
    because this is a hardware-facing path and "skip the call instead" is a shipped
    behaviour change, not a test fix. The alternatives are to send nothing (leaving
    the device at whatever the vendor app last set, which may be wetter than the
    batch wants) or to refuse the dispatch outright the way the zone converter does.
    Both are decisions about safety posture.
    """
    _register(hass)
    fan, sel = _capture(hass)
    # Options that are real for some device but share no member with ["off", "low",
    # "medium", "high"] -- and crucially no "off", so the fallback walk is entered.
    hass.states.async_set(_MOP, "damp", {"options": ["dry", "damp", "soaked"]})

    await manager._run_global_pre_calls(
        vacuum_entity_id=_VAC,
        resolved_rooms=[{"fan_speed": "balanced", "water_level": "off"}],
    )

    assert fan == [{"entity_id": _VAC, "fan_speed": "balanced"}], "control: fan unaffected"
    assert sel == [{"entity_id": _MOP, "option": "off"}], (
        "today the call still goes out carrying 'off' to a select that has no 'off' "
        "-- a silent no-op. If this assertion is ever changed, it is because the "
        "posture was decided, not because the test drifted"
    )


# --------------------------------------------------------------------------- #
# RUN-LEVEL GLOBAL SETTINGS — dispatch.global_settings, following the gate
# --------------------------------------------------------------------------- #

_DVAC = "vacuum.robin"
_GATE = "switch.robin_customized_cleaning"


def _register_global_settings(hass, *, declare=True):
    """A Dreame-shaped adapter carrying the REAL spec, not a hand-written stand-in.

    Using vocabulary.GLOBAL_SETTINGS means these tests fail if the shipped spec stops
    matching what the dispatch reads — a fixture of my own invention would encode my
    assumption instead ([DAC-12] pins the spec's own shape).
    """
    from custom_components.eufy_vacuum.adapters.dreame import vocabulary

    dispatch = {"template": "dreame_room_clean", "service_domain": "dreame_vacuum",
                "service_name": "vacuum_clean_segment", "command": None,
                "rooms_field": "segments"}
    if declare:
        dispatch["global_settings"] = vocabulary.GLOBAL_SETTINGS
    register_adapter_config(_DVAC, {
        "adapter_id": "dreame", "source": "code", "entities": {}, "dispatch": dispatch,
    })


def _global_entities(hass, *, gate="off", mode="sweeping", suction="standard",
                     route="standard", wetness="16"):
    hass.states.async_set(_DVAC, "docked")
    hass.states.async_set(_GATE, gate)
    hass.states.async_set("select.robin_cleaning_mode", mode)
    hass.states.async_set("select.robin_suction_level", suction)
    hass.states.async_set("select.robin_cleaning_route", route)
    hass.states.async_set("number.robin_wetness_level", wetness)


def _recording_services(hass, *, apply_to_state=True):
    """Stub select/number/switch writes. They also UPDATE the state machine, because the
    apply READS BACK — a stub that only records would make every apply raise, and the
    tests would pass for the wrong reason."""
    calls: list[tuple[str, dict]] = []

    async def _select_option(call):
        calls.append(("select_option", dict(call.data)))
        if apply_to_state:
            hass.states.async_set(call.data["entity_id"], call.data["option"])

    async def _set_value(call):
        calls.append(("set_value", dict(call.data)))
        if apply_to_state:
            hass.states.async_set(call.data["entity_id"], str(call.data["value"]))

    async def _switch(call):
        calls.append(("switch", dict(call.data)))

    hass.services.async_register("select", "select_option", _select_option)
    hass.services.async_register("number", "set_value", _set_value)
    hass.services.async_register("switch", "turn_on", _switch)
    hass.services.async_register("switch", "turn_off", _switch)
    return calls


async def test_rgs1_gate_off_applies_and_owes_a_restore(hass, manager):
    """[RGS-1]"""
    _register_global_settings(hass)
    _global_entities(hass, gate="off")
    calls = _recording_services(hass)

    applied = await manager._apply_run_global_settings(
        vacuum_entity_id=_DVAC, settings={"mode": "vacuum_then_mop", "suction": "turbo"},
    )
    await hass.async_block_till_done()

    assert applied is True
    pushed = {c[1]["entity_id"]: c[1].get("option", c[1].get("value")) for c in calls}
    assert pushed["select.robin_cleaning_mode"] == "mopping_after_sweeping"
    assert pushed["select.robin_suction_level"] == "turbo"
    # route/water were not chosen, so they are not touched at all
    assert "select.robin_cleaning_route" not in pushed
    assert "number.robin_wetness_level" not in pushed


async def test_rgs2_gate_on_pushes_nothing(hass, manager):
    """[RGS-2] The per-room store owns that mode. Pushing here would be the mirror of the
    bug this exists to fix: writing settings the device will not read."""
    _register_global_settings(hass)
    _global_entities(hass, gate="on")
    calls = _recording_services(hass)

    applied = await manager._apply_run_global_settings(
        vacuum_entity_id=_DVAC, settings={"mode": "vacuum_then_mop", "suction": "turbo"},
    )
    await hass.async_block_till_done()

    assert applied is False
    assert calls == []


async def test_rgs3_no_declaration_no_calls(hass, manager):
    """[RGS-3]"""
    _register_global_settings(hass, declare=False)
    _global_entities(hass, gate="off")
    calls = _recording_services(hass)

    assert await manager._apply_run_global_settings(
        vacuum_entity_id=_DVAC, settings={"suction": "turbo"},
    ) is False
    await hass.async_block_till_done()
    assert calls == []


@pytest.mark.parametrize("chosen", [None, {}, {"suction": ""}, {"nosuchaxis": "x"}])
async def test_rgs4_nothing_chosen_keeps_the_device_as_is(hass, manager, chosen):
    """[RGS-4] Four ways to choose nothing, because an empty plan and an empty dict reach
    the no-op by different lines and only one of them was obvious."""
    _register_global_settings(hass)
    _global_entities(hass, gate="off")
    calls = _recording_services(hass)

    assert await manager._apply_run_global_settings(
        vacuum_entity_id=_DVAC, settings=chosen,
    ) is False
    await hass.async_block_till_done()
    assert calls == []


async def test_rgs5_readback_mismatch_raises(hass, manager):
    """[RGS-5] The forward path's only protection: a select that refuses an option does
    not raise, so without the read-back a refused setting is indistinguishable from an
    accepted one."""
    _register_global_settings(hass)
    _global_entities(hass, gate="off")
    _recording_services(hass, apply_to_state=False)   # the device ignores every write

    with pytest.raises(ValueError, match="did not take"):
        await manager._apply_run_global_settings(
            vacuum_entity_id=_DVAC, settings={"suction": "turbo"},
        )


async def test_rgs20_a_refused_first_apply_puts_back_what_did_take(hass, manager):
    """[RGS-20] THE ROOM PATH'S MISSING HALF OF THE ZONE PATH'S GUARD.

    `_apply_global_settings` writes EVERY axis before it reads ANY of them back, so a
    PARTIAL take is the realistic refusal: the device accepts the suction and silently
    declines the water. `async_call` does not raise for the decline, so the read-back is
    what catches it -- and by then the suction is already on the device.

    The refusal aborts the START, so `_arm_job_finished_restore` never armed and
    EVENT_JOB_FINISHED never fires. Without the restore here, the owner's robot keeps the
    job's suction after a run that never happened, with their priors recorded and nobody
    to put them back -- indistinguishable from a correct refusal unless you read the
    device. The zone sibling has always restored-then-raised; this is the room copy.

    BITE: revert the `except` in `_apply_run_global_settings` and the suction stays
    `turbo` while the run is refused.
    """
    _register_global_settings(hass)
    _global_entities(hass, gate="off", suction="standard", wetness="16")

    calls: list[tuple[str, dict]] = []

    async def _select_option(call):
        calls.append(("select_option", dict(call.data)))
        hass.states.async_set(call.data["entity_id"], call.data["option"])

    async def _set_value(call):
        # THE DEVICE DECLINES THE WATER AND SAYS NOTHING -- the state never moves, and
        # `async_call` does not raise. This is the shape the read-back exists to catch.
        calls.append(("set_value", dict(call.data)))

    hass.services.async_register("select", "select_option", _select_option)
    hass.services.async_register("number", "set_value", _set_value)

    with pytest.raises(ValueError, match="did not take"):
        await manager._apply_run_global_settings(
            vacuum_entity_id=_DVAC, settings={"suction": "turbo", "water": "wet"},
        )
    await hass.async_block_till_done()

    assert hass.states.get("select.robin_suction_level").state == "standard", (
        "the axis the device ACCEPTED was left on the job's value after a refused "
        "start -- the run never ran and the owner's robot kept its settings"
    )
    assert manager.dispatch._run_global_restore.get(_DVAC) is None, (
        "priors still recorded with no armed restore to consume them"
    )


async def test_rgs20_a_later_phase_refusal_leaves_the_job_restore_to_do_it(hass, manager):
    """[RGS-20] THE OTHER HALF, AND THE REASON THE GUARD IS CONDITIONAL.

    Once the job is running its restore IS armed, so a later phase's refusal must leave
    the priors alone and let JOB end put them back. Restoring per phase would hand phase
    N+1 the owner's values instead of its own -- the thrash
    `_restore_run_global_settings` is job-scoped to avoid.

    BITE: drop the `if _first_apply:` and the owner's `standard` comes back mid-job,
    with nothing left owed at the end.
    """
    _register_global_settings(hass)
    _global_entities(hass, gate="off", suction="standard", wetness="16")
    calls = _recording_services(hass)

    # Phase 1 takes cleanly, so the job is running and a restore is owed.
    assert await manager._apply_run_global_settings(
        vacuum_entity_id=_DVAC, settings={"suction": "turbo"}, label="phase",
    ) is True
    await hass.async_block_till_done()
    assert hass.states.get("select.robin_suction_level").state == "turbo"

    # Phase 2: the device now declines the water.
    async def _set_value(call):
        calls.append(("set_value", dict(call.data)))

    hass.services.async_register("number", "set_value", _set_value)

    with pytest.raises(ValueError, match="did not take"):
        await manager._apply_run_global_settings(
            vacuum_entity_id=_DVAC, settings={"water": "wet"}, label="phase",
        )
    await hass.async_block_till_done()

    assert manager.dispatch._run_global_restore.get(_DVAC) is not None, (
        "a later phase restored mid-job -- phase N+1 would start from the owner's "
        "values instead of its own, and job end would have nothing left to put back"
    )

    # JOB end is what puts it back, however the job dies.
    await manager._restore_run_global_settings(vacuum_entity_id=_DVAC)
    await hass.async_block_till_done()
    assert hass.states.get("select.robin_suction_level").state == "standard"


async def test_rgs6_the_snapshot_is_job_scoped_not_per_phase(hass, manager):
    """[RGS-6] THE SUBTLE ONE.

    A sequenced run applies its globals once per phase. If the snapshot were retaken
    before phase 2 it would capture PHASE 1's values, and the restore would then put the
    owner on a setting they never chose -- quiet, permanent, and indistinguishable from
    a correct restore unless you look at the value.

    Phase 1 takes suction to turbo, phase 2 to quiet; the restore must land on the
    owner's original `standard`.
    """
    _register_global_settings(hass)
    _global_entities(hass, gate="off", suction="standard")
    calls = _recording_services(hass)

    assert await manager._apply_run_global_settings(
        vacuum_entity_id=_DVAC, settings={"suction": "turbo"}, label="phase",
    ) is True
    await hass.async_block_till_done()
    assert hass.states.get("select.robin_suction_level").state == "turbo"

    assert await manager._apply_run_global_settings(
        vacuum_entity_id=_DVAC, settings={"suction": "quiet"}, label="phase",
    ) is True
    await hass.async_block_till_done()
    assert hass.states.get("select.robin_suction_level").state == "quiet"

    await manager._restore_run_global_settings(vacuum_entity_id=_DVAC)
    await hass.async_block_till_done()

    assert hass.states.get("select.robin_suction_level").state == "standard", (
        "the restore used a later phase's value as the owner's -- the snapshot was retaken"
    )


async def test_rgs7_restore_is_idempotent(hass, manager):
    """[RGS-7] A cancel racing a finalize must not write twice."""
    _register_global_settings(hass)
    _global_entities(hass, gate="off", suction="standard")
    calls = _recording_services(hass)

    await manager._apply_run_global_settings(
        vacuum_entity_id=_DVAC, settings={"suction": "turbo"},
    )
    await hass.async_block_till_done()
    await manager._restore_run_global_settings(vacuum_entity_id=_DVAC)
    await hass.async_block_till_done()
    before = len(calls)

    await manager._restore_run_global_settings(vacuum_entity_id=_DVAC)
    await hass.async_block_till_done()

    assert len(calls) == before, "the second restore wrote again"


async def test_rgs8_the_run_path_never_touches_the_gate(hass, manager):
    """[RGS-8] A zone FLIPS the gate; a run must not. Flipping it here would change the
    mode the owner selected, and the per-room settings they can see would stop applying."""
    _register_global_settings(hass)
    _global_entities(hass, gate="off", suction="standard")
    calls = _recording_services(hass)

    await manager._apply_run_global_settings(
        vacuum_entity_id=_DVAC, settings={"suction": "turbo"},
    )
    await manager._restore_run_global_settings(vacuum_entity_id=_DVAC)
    await hass.async_block_till_done()

    assert [c for c in calls if c[0] == "switch"] == [], (
        "the run path flipped the customized-cleaning gate"
    )


async def test_rgs9_snapshot_projects_the_spec_for_the_card(hass, manager):
    """[RGS-9] The hop the card depends on. A declaration the snapshot does not carry is a
    panel that never renders, with both ends self-consistent and every test green."""
    _register_global_settings(hass)
    _global_entities(hass, gate="off")

    snap = manager.get_dashboard_snapshot(vacuum_entity_id=_DVAC, map_id="1")
    spec = snap["global_settings"]

    assert [p["key"] for p in spec] == ["mode", "suction", "route", "water"]
    mode = spec[0]
    assert mode["default"] == "vacuum"
    assert {"value": "vacuum_then_mop", "label": "Vacuum, then mop"} in mode["options"]
    assert all(p["label"] for p in spec), "a label-less axis would render an empty caption"


async def test_rgs9b_an_axis_with_no_options_is_dropped(hass, manager):
    """[RGS-9] The card renders a `<select>` per axis; one with no options is an empty
    picker, so it is dropped at the projection rather than shipped and skipped later."""
    _register_global_settings(hass)
    # Replace the declaration with one carrying an optionless axis.
    cfg = register_adapter_config
    cfg(_DVAC, {
        "adapter_id": "dreame", "source": "code", "entities": {},
        "dispatch": {"template": "dreame_room_clean", "service_domain": "dreame_vacuum",
                     "service_name": "vacuum_clean_segment", "command": None,
                     "rooms_field": "segments",
                     "global_settings": {
                         "gate_switch_suffix": "customized_cleaning",
                         "settings": [
                             {"key": "mode", "label": "Mode", "entity_suffix": "cleaning_mode",
                              "options": [{"value": "vacuum", "label": "Vacuum"}]},
                             {"key": "ghost", "label": "Ghost", "entity_suffix": "ghost",
                              "options": []},
                         ]}},
    })
    _global_entities(hass, gate="off")

    spec = manager.get_dashboard_snapshot(vacuum_entity_id=_DVAC, map_id="1")["global_settings"]
    assert [p["key"] for p in spec] == ["mode"]


@pytest.mark.parametrize(
    ("gate_state", "expected"),
    [("off", "off"), ("on", "on"), ("unavailable", None), ("unknown", None)],
)
async def test_rgs10_snapshot_mode_mirrors_the_gate(hass, manager, gate_state, expected):
    """[RGS-10] The card renders the panel off this value, and only "off" is the mode the
    settings reach -- so an unreadable gate must read None, never a cheerful "off"."""
    _register_global_settings(hass)
    _global_entities(hass, gate=gate_state)

    snap = manager.get_dashboard_snapshot(vacuum_entity_id=_DVAC, map_id="1")
    assert snap["global_settings_mode"] == expected


async def test_rgs10b_mode_is_none_without_a_gate_or_a_declaration(hass, manager):
    """[RGS-10] Two ways to have no mode at all, and they must not differ."""
    # Declared, but the switch does not exist on this install.
    _register_global_settings(hass)
    hass.states.async_set(_DVAC, "docked")
    snap = manager.get_dashboard_snapshot(vacuum_entity_id=_DVAC, map_id="1")
    assert snap["global_settings_mode"] is None
    assert snap["global_settings"], "the SPEC still crosses; only the mode is unknown"

    # No declaration at all -- every brand but one.
    _register_global_settings(hass, declare=False)
    snap = manager.get_dashboard_snapshot(vacuum_entity_id=_DVAC, map_id="1")
    assert snap["global_settings"] == []
    assert snap["global_settings_mode"] is None


# --------------------------------------------------------------------------- #
# PER-PHASE: the remembered request, the floor, and the job-scoped restore
# --------------------------------------------------------------------------- #

def _remember(manager, base, by_phase=None):
    manager.dispatch.remember_run_global_request(
        vacuum_entity_id=_DVAC, base=base, by_phase=by_phase,
    )


def _mop_room(**kw):
    return {"room_id": 1, "clean_mode": "mop", **kw}


def _vac_room(**kw):
    return {"room_id": 2, "clean_mode": "vacuum", **kw}


async def test_rgs11_a_phase_inherits_the_base_and_overrides_key_by_key(hass, manager):
    """[RGS-11]"""
    _register_global_settings(hass)
    _remember(manager, {"suction": "turbo", "route": "standard"}, {1: {"suction": "quiet"}})

    phase0 = manager.dispatch.resolve_run_global_settings(
        vacuum_entity_id=_DVAC, phase_index=0, resolved_rooms=[_mop_room()])
    phase1 = manager.dispatch.resolve_run_global_settings(
        vacuum_entity_id=_DVAC, phase_index=1, resolved_rooms=[_mop_room()])

    assert phase0 == {"suction": "turbo", "route": "standard"}
    assert phase1 == {"suction": "quiet", "route": "standard"}, "route must survive from the base"


async def test_rgs12_phase_keys_normalise_from_service_strings(hass, manager):
    """[RGS-12] A service call delivers object keys as STRINGS. Left unnormalised, every
    lookup by int misses and the override silently never applies."""
    _register_global_settings(hass)
    _remember(manager, {"suction": "turbo"}, {"1": {"suction": "quiet"}})

    got = manager.dispatch.resolve_run_global_settings(
        vacuum_entity_id=_DVAC, phase_index=1, resolved_rooms=[_mop_room()])
    assert got == {"suction": "quiet"}


@pytest.mark.parametrize("override", [{}, {"water": "wet"}, {"mode": "vacuum_then_mop"}])
async def test_rgs13_a_dry_phase_cannot_be_given_wet_water(hass, manager, override):
    """[RGS-13] THE FLOOR, and the parametrisation is the point: it holds whether the
    phase asked for wet water, asked for a mop MODE, or asked for nothing at all."""
    _register_global_settings(hass)
    _remember(manager, {"water": "wet", "mode": "vacuum_then_mop", "suction": "turbo"},
              {0: override})

    from custom_components.eufy_vacuum.adapters.dreame import vocabulary

    got = manager.dispatch.resolve_run_global_settings(
        vacuum_entity_id=_DVAC, phase_index=0, resolved_rooms=[_vac_room(), _vac_room()])

    # ⚠ THE MODE IS THE LOAD-BEARING HALF ON THIS BRAND, and the first draft of this test
    # asserted water == "off" and failed. Dreame's global wetness axis HAS NO OFF -- its
    # own vocabulary says so ("Min is 1 -- THERE IS NO 0/off (carpet no-water is the mode
    # downgrade)") -- so the lowest rung is `slightly_dry` and lowering water ALONE would
    # still put water on a dry phase's floor. Dropping the MODE to vacuum is what actually
    # keeps it dry. Both are asserted, and the water rung is read from the declared list
    # rather than named, so a brand that does have an off is covered by the same line.
    dry_rung = [o["value"] for o in vocabulary.WATER_LEVEL_OPTIONS][0]
    assert got["water"] == dry_rung, "a vacuum-only phase kept a wetter rung than its lowest"
    assert got["mode"] == "vacuum", (
        "a vacuum-only phase kept a mop mode -- on Dreame this, not the water rung, is what "
        "stops water reaching the floor"
    )
    assert got["suction"] == "turbo", "the floor must not touch axes it is not about"


async def test_rgs13b_one_mop_room_is_enough_and_no_rooms_is_not_evidence(hass, manager):
    """[RGS-13] Both sides of the predicate. A mixed phase keeps the wet value (a mop room
    needs it); an EMPTY room list means "unknown", not "dry", and must not lower anything
    -- inferring dryness from absence is how a guard starts rewriting correct settings."""
    _register_global_settings(hass)
    _remember(manager, {"water": "wet", "mode": "mop"})

    mixed = manager.dispatch.resolve_run_global_settings(
        vacuum_entity_id=_DVAC, phase_index=0, resolved_rooms=[_vac_room(), _mop_room()])
    assert mixed["water"] == "wet"

    unknown = manager.dispatch.resolve_run_global_settings(
        vacuum_entity_id=_DVAC, phase_index=0, resolved_rooms=[])
    assert unknown["water"] == "wet"


@pytest.mark.parametrize("extra", [
    {},                                       # lifecycle: the plain finalize
    {"reason": "pause_timeout"},              # pause-timeout cancellation
    {"reason": "path_blocked", "cancelled": True},   # path-blocker forced cancel
])
async def test_rgs14_the_restore_fires_on_job_finished_however_the_job_ended(hass, manager, extra):
    """[RGS-14] Wiring the restore to completion alone would leave the owner's device on
    the job's settings after any cancel -- a guard that exists and reads as complete.
    All three exits build their payload with job_finished_event_data, so the EVENT is the
    one hook that sees every one of them."""
    from custom_components.eufy_vacuum.const import EVENT_JOB_FINISHED

    _register_global_settings(hass)
    _global_entities(hass, gate="off", suction="standard")
    _recording_services(hass)
    _remember(manager, {"suction": "turbo"})

    assert await manager._apply_run_global_settings(
        vacuum_entity_id=_DVAC,
        settings=manager.dispatch.resolve_run_global_settings(
            vacuum_entity_id=_DVAC, phase_index=0, resolved_rooms=[_mop_room()]),
    ) is True
    manager.dispatch._arm_job_finished_restore(vacuum_entity_id=_DVAC)
    await hass.async_block_till_done()
    assert hass.states.get("select.robin_suction_level").state == "turbo"

    hass.bus.async_fire(EVENT_JOB_FINISHED, {"vacuum_entity_id": _DVAC, "map_id": "1", **extra})
    await hass.async_block_till_done()

    assert hass.states.get("select.robin_suction_level").state == "standard"


async def test_rgs15_another_vacuums_job_does_not_restore_this_one(hass, manager):
    """[RGS-15] One bus, every vacuum's events on it."""
    from custom_components.eufy_vacuum.const import EVENT_JOB_FINISHED

    _register_global_settings(hass)
    _global_entities(hass, gate="off", suction="standard")
    _recording_services(hass)
    _remember(manager, {"suction": "turbo"})

    await manager._apply_run_global_settings(
        vacuum_entity_id=_DVAC,
        settings=manager.dispatch.resolve_run_global_settings(
            vacuum_entity_id=_DVAC, phase_index=0, resolved_rooms=[_mop_room()]),
    )
    manager.dispatch._arm_job_finished_restore(vacuum_entity_id=_DVAC)
    await hass.async_block_till_done()

    hass.bus.async_fire(EVENT_JOB_FINISHED, {"vacuum_entity_id": "vacuum.someone_else", "map_id": "1"})
    await hass.async_block_till_done()

    assert hass.states.get("select.robin_suction_level").state == "turbo", (
        "another vacuum's job restored this one"
    )


async def test_rgs16_the_request_dies_with_the_job(hass, manager):
    """[RGS-16] A second run must not inherit the first's settings, and re-arming must not
    leak a listener -- two armed subscriptions would both schedule a restore."""
    from custom_components.eufy_vacuum.const import EVENT_JOB_FINISHED

    _register_global_settings(hass)
    _global_entities(hass, gate="off", suction="standard")
    _recording_services(hass)
    _remember(manager, {"suction": "turbo"})
    manager.dispatch._arm_job_finished_restore(vacuum_entity_id=_DVAC)
    manager.dispatch._arm_job_finished_restore(vacuum_entity_id=_DVAC)   # re-arm, no leak

    await manager._restore_run_global_settings(vacuum_entity_id=_DVAC)
    await hass.async_block_till_done()

    assert manager.dispatch.resolve_run_global_settings(
        vacuum_entity_id=_DVAC, phase_index=0, resolved_rooms=[_mop_room()]) == {}

    # And the event is now inert: nothing armed, nothing held.
    hass.bus.async_fire(EVENT_JOB_FINISHED, {"vacuum_entity_id": _DVAC, "map_id": "1"})
    await hass.async_block_till_done()


async def test_rgs17_the_projection_delegates_and_never_consumes_the_stash(hass, manager):
    """[RGS-17] The outline is the PLAN's own answer, and asking for it must cost nothing.

    THE SAFETY PROPERTY IS THE SECOND HALF. `_build_effective_start_plan` can CONSUME a run
    profile's stashed steps; it defaults to `consume_pending_steps=False` precisely so a
    preflight cannot eat them before the dispatch builds its plan. The snapshot calls this
    on every card refresh, so passing True here would make a card refresh silently swallow
    a profile's steps and flatten the next run.

    The first version of this method re-spelled the steps-vs-dispatch branch instead of
    delegating, and read `managed_rooms` -- which omits that `effective_rooms` disables
    BLOCKED rooms and renumbers order densely, so the phase count and the index->room
    mapping could both differ from the run. Overrides are keyed by index. Hence delegation.
    """
    seen: list[dict] = []

    def _fake_plan(**kw):
        seen.append(dict(kw))
        return {"phases": [
            {"resolved_rooms": [{"name": "Kitchen"}]},
            {"resolved_rooms": [{"name": "Hallway"}, {"room_id": 7}]},
        ]}

    rp = manager.run_plan
    orig = rp._build_effective_start_plan
    try:
        rp._build_effective_start_plan = _fake_plan
        out = rp.project_run_phases(vacuum_entity_id=_DVAC, map_id="1", strict_order=True)
    finally:
        rp._build_effective_start_plan = orig

    assert len(seen) == 1, "the outline must come from ONE plan call"
    assert seen[0].get("strict_order") is True, "the caller's strict value was not forwarded"
    assert not seen[0].get("consume_pending_steps"), (
        "the projection asked the plan to CONSUME the stash -- a card refresh would eat a "
        "run profile's steps"
    )
    # Asserted field by field, not by exact dict equality: the outline has gained keys once
    # already (phase_type/configurable) and a whole-shape assertion fails on every addition
    # for a reason that has nothing to do with what this test is about.
    assert [(p["index"], p["label"]) for p in out] == [(0, "Kitchen"), (1, "Hallway, 7")], (
        "the label is built from each phase's own resolved rooms, falling back to the id"
    )


async def test_rgs18_the_outline_keeps_non_cleaning_phases_but_marks_them(hass, manager):
    """[RGS-18] A charge-wait stage keeps its INDEX and loses its block.

    Global settings never reach a charge_wait / wait / zone phase -- it goes through
    _run_charge_wait_phase, not _dispatch_active_phase -- so offering a settings block for
    one would collect a choice nothing applies. But the job's current_phase_index COUNTS
    it, so dropping it from the outline would slide every later stage one place left and
    land every override on the wrong phase. It stays, flagged `configurable: False`, and
    the card renders nothing for it.

    Also pins what an EMPTY queue really does. An earlier guard here returned [] for no
    rooms; the real plan returns ONE phase with no rooms, which the card already renders
    nothing for (it needs more than one stage). Asserting the invented answer hid the real
    one.
    """
    from custom_components.eufy_vacuum.step_types import CLEANING_PHASE_TYPE

    rp = manager.run_plan
    orig = rp._build_effective_start_plan
    try:
        rp._build_effective_start_plan = lambda **kw: {"phases": [
            {"phase_type": CLEANING_PHASE_TYPE, "resolved_rooms": [{"name": "Kitchen"}]},
            {"phase_type": "charge_wait", "resolved_rooms": []},
            {"phase_type": CLEANING_PHASE_TYPE, "resolved_rooms": [{"name": "Hallway"}]},
        ]}
        out = rp.project_run_phases(vacuum_entity_id=_DVAC, map_id="1")
    finally:
        rp._build_effective_start_plan = orig

    assert [p["index"] for p in out] == [0, 1, 2], "an index was renumbered around the wait"
    assert [p["configurable"] for p in out] == [True, False, True]
    assert out[2]["label"] == "Hallway", "the stage after the wait kept its own rooms"


async def test_rgs18b_an_empty_queue_yields_one_unconfigurable_looking_stage(hass, manager):
    """[RGS-18] The real shape for nothing queued: one phase, no rooms, empty label. The
    card needs MORE THAN ONE stage to render blocks, so this shows nothing either way."""
    orig = manager._normalized_managed_rooms_with_automation
    try:
        manager._normalized_managed_rooms_with_automation = lambda **kw: {}
        out = manager.run_plan.project_run_phases(
            vacuum_entity_id=_DVAC, map_id="1", strict_order=True)
    finally:
        manager._normalized_managed_rooms_with_automation = orig

    assert len(out) <= 1, out
    if out:
        assert out[0]["label"] == "", "a phantom room name appeared for an empty queue"


async def test_rgs19_the_snapshot_reports_each_axis_current_value_as_a_canonical_token(hass, manager):
    """[RGS-19] `current` is what the card seeds its pickers from, so it has to speak the
    same language as `options`.

    THE REVERSE MAP IS THE LOAD-BEARING PART AND IT FAILS SILENTLY. The entity reports the
    WIRE word -- `select.robin_cleaning_mode` says "mopping_after_sweeping" -- while every
    option here is a canonical token ("vacuum_then_mop"). Hand the wire word to the card and
    it matches no option, the picker quietly falls back, and the panel shows a different
    value than the device holds: precisely the "sends something you were not shown" that
    seeding from `current` exists to prevent.
    """
    _register_global_settings(hass)
    _global_entities(hass, gate="off", mode="mopping_after_sweeping", suction="turbo",
                     route="quick", wetness="27")

    spec = manager.get_dashboard_snapshot(vacuum_entity_id=_DVAC, map_id="1")["global_settings"]
    cur = {p["key"]: p["current"] for p in spec}

    assert cur["mode"] == "vacuum_then_mop", "the wire word reached the card unmapped"
    assert cur["suction"] == "turbo", "an axis with no value_map passes through"
    assert cur["route"] == "quick"
    # Every reported value must be selectable, or the picker cannot show it.
    for p in spec:
        if p["current"] is not None:
            assert p["current"] in {o["value"] for o in p["options"]}, p["key"]


@pytest.mark.parametrize("state", ["unavailable", "unknown", "", "something_undeclared"])
async def test_rgs19b_an_unreadable_axis_reports_no_current(hass, manager, state):
    """[RGS-19] None, not a guess. An unreadable or undeclared value must NOT become a
    `current` the card would display as the device's -- the card then falls back to the
    declared default, which is the honest answer for "we cannot tell"."""
    _register_global_settings(hass)
    _global_entities(hass, gate="off", suction=state)

    spec = manager.get_dashboard_snapshot(vacuum_entity_id=_DVAC, map_id="1")["global_settings"]
    assert {p["key"]: p["current"] for p in spec}["suction"] is None
