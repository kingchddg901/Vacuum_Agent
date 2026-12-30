"""Unit tests for the map_state_source candidate COLLECTORS.

The collectors in ``mapping/map_source_runtime.py`` are the HA-aware glue that
gathers candidate ROOTS (the in-memory provider objects the defensive introspectors
then walk) from ``hass.data[domain]``, each config-entry's ``runtime_data``, and — for
Roborock — the live map IMAGE entity object. They never raise: a config-entry lookup
that blows up degrades to the remaining sources.

Covered here (previously ~0%):
  [MSC-1] eufy_inmem_candidates  — hass.data bucket + per-entry runtime_data; degrade.
  [MSC-2] roborock_candidates    — image entity + runtime_data + hass.data bucket; degrade.
  [MSC-3] image_entity_object    — entity-component registry lookup vs None.
  [MSC-4] With two coordinators loaded, only the device's own entry can answer.
  [MSC-5] THE DEFECT, pinned: with no serial both vacuums resolve to the FIRST
          coordinator.
  [MSC-6] THE DEFECT, pinned for Roborock too: with no duid the walk reaches whichever
          coordinator comes first, for every vacuum.

These assert the documented return shape ``[(origin_label, key, root_obj), ...]`` — the
exact tuples the introspectors consume — not merely "doesn't crash".
"""
import types

import pytest

from custom_components.eufy_vacuum.mapping.map_source_runtime import (
    device_identifier_value,
    dreame_coordinator,
    dreame_mapdata_candidates,
    eufy_inmem_candidates,
    eufy_store_path,
    image_entity_object,
    roborock_candidates,
)

# The collectors carry NO brand default — the adapter ALWAYS declares hass_data_domain
# (adapters/eufy/adapter.py + adapters/roborock/adapter.py), so the tests declare it too.
_EUFY = {"hass_data_domain": "robovac_mqtt"}
_RB = {"hass_data_domain": "roborock"}


# ---------------------------------------------------------------------------
# Minimal fakes: just enough hass surface for the collectors.
# The collectors touch ONLY hass.data (a dict) and
# hass.config_entries.async_entries(domain).
# ---------------------------------------------------------------------------

class _Entry:
    """A fake config entry exposing .entry_id and (optionally) .runtime_data."""

    def __init__(self, entry_id, runtime_data=None, has_runtime=True):
        self.entry_id = entry_id
        if has_runtime:
            self.runtime_data = runtime_data


class _ConfigEntries:
    """Fake hass.config_entries — async_entries(domain) returns seeded entries,
    or raises when ``raise_exc`` is set (defensive-degradation path)."""

    def __init__(self, entries=None, raise_exc=None):
        self._entries = entries or []
        self._raise_exc = raise_exc

    def async_entries(self, domain):
        if self._raise_exc is not None:
            raise self._raise_exc
        return list(self._entries)


class _ImageComponent:
    """Fake entity_components['image'] with a get_entity(entity_id) map lookup."""

    def __init__(self, entities=None, raise_exc=None):
        self._entities = entities or {}
        self._raise_exc = raise_exc

    def get_entity(self, entity_id):
        if self._raise_exc is not None:
            raise self._raise_exc
        return self._entities.get(entity_id)


class _Hass:
    """Minimal hass: a .data dict + .config_entries with async_entries(domain)."""

    def __init__(self, data=None, entries=None, raise_exc=None):
        self.data = {} if data is None else data
        self.config_entries = _ConfigEntries(entries=entries, raise_exc=raise_exc)


# ---------------------------------------------------------------------------
# [MSC-1] eufy_inmem_candidates
# ---------------------------------------------------------------------------

def test_eufy_inmem_hass_data_bucket_only():
    """[MSC-1] a hass.data[domain] bucket -> the ('hass_data', domain, bucket) candidate."""
    bucket = {"coordinators": ["x"]}
    hass = _Hass(data={"robovac_mqtt": bucket})
    out = eufy_inmem_candidates(hass, _EUFY)
    assert out == [("hass_data", "robovac_mqtt", bucket)]
    # the third tuple element is the SAME object (a root to walk), not a copy
    assert out[0][2] is bucket


def test_eufy_inmem_runtime_data_only():
    """[MSC-1b] a config entry with runtime_data -> ('runtime_data', entry_id, rd)."""
    rd = object()
    hass = _Hass(entries=[_Entry("entry_abc", runtime_data=rd)])
    out = eufy_inmem_candidates(hass, _EUFY)
    assert out == [("runtime_data", "entry_abc", rd)]
    assert out[0][2] is rd


def test_eufy_inmem_both_sources_ordered():
    """[MSC-1c] both present -> hass_data candidate FIRST, then each runtime_data."""
    bucket = {"b": 1}
    rd1, rd2 = object(), object()
    hass = _Hass(
        data={"robovac_mqtt": bucket},
        entries=[_Entry("e1", rd1), _Entry("e2", rd2)],
    )
    out = eufy_inmem_candidates(hass, _EUFY)
    assert out == [
        ("hass_data", "robovac_mqtt", bucket),
        ("runtime_data", "e1", rd1),
        ("runtime_data", "e2", rd2),
    ]


def test_eufy_inmem_runtime_data_none_skipped():
    """[MSC-1d] an entry whose runtime_data is None contributes no candidate."""
    hass = _Hass(entries=[
        _Entry("e_none", runtime_data=None),     # rd is None -> skipped
        _Entry("e_real", runtime_data=object()),
    ])
    out = eufy_inmem_candidates(hass, _EUFY)
    assert [(o, k) for o, k, _ in out] == [("runtime_data", "e_real")]


def test_eufy_inmem_neither_present_empty():
    """[MSC-1e] no bucket and no entries -> []."""
    hass = _Hass()
    assert eufy_inmem_candidates(hass, _EUFY) == []


def test_eufy_inmem_custom_domain_from_cfg():
    """[MSC-1f] the DECLARED hass_data_domain selects the bucket — the collector carries no
    brand default, so a different domain's bucket is NOT consulted."""
    bucket = {"x": 1}
    hass = _Hass(data={"my_fork": bucket})
    out = eufy_inmem_candidates(hass, {"hass_data_domain": "my_fork"})
    assert out == [("hass_data", "my_fork", bucket)]
    assert eufy_inmem_candidates(_Hass(data={"robovac_mqtt": bucket}),
                                 {"hass_data_domain": "my_fork"}) == []


def test_eufy_inmem_no_domain_declared_returns_empty():
    """[MSC-1j] no hass_data_domain -> [] even with a bucket + entries present (no brand
    fallback: an adapter that declares no domain can't locate candidates)."""
    hass = _Hass(data={"robovac_mqtt": {"x": 1}}, entries=[_Entry("e", runtime_data=object())])
    assert eufy_inmem_candidates(hass, {}) == []


def test_eufy_inmem_async_entries_raises_degrades_to_hass_data():
    """[MSC-1g] async_entries() raising degrades to [] for the entry source but STILL
    returns the hass_data candidate (never aborts the whole collection)."""
    bucket = {"b": 1}
    hass = _Hass(data={"robovac_mqtt": bucket}, raise_exc=RuntimeError("HA internals shifted"))
    out = eufy_inmem_candidates(hass, _EUFY)
    assert out == [("hass_data", "robovac_mqtt", bucket)]


def test_eufy_inmem_async_entries_raises_no_bucket_empty():
    """[MSC-1h] async_entries() raising and no bucket -> [] (clean degrade, no raise)."""
    hass = _Hass(raise_exc=ValueError("boom"))
    assert eufy_inmem_candidates(hass, _EUFY) == []


def test_eufy_inmem_hass_data_none():
    """[MSC-1i] hass.data is None -> the (hass.data or {}) guard yields no bucket -> []."""
    hass = _Hass()
    hass.data = None
    assert eufy_inmem_candidates(hass, _EUFY) == []


# ---------------------------------------------------------------------------
# [MSC-2] roborock_candidates
# ---------------------------------------------------------------------------

def test_roborock_image_entity_candidate():
    """[MSC-2] when image_entity_id resolves to an object -> the image_entity candidate
    is FIRST (the parsed MapData most likely lives on the image entity)."""
    ent = object()
    hass = _Hass(data={"entity_components": {"image": _ImageComponent(
        {"image.ivy_map": ent})}})
    out = roborock_candidates(hass, _RB, image_entity_id="image.ivy_map")
    assert out == [("image_entity", "image.ivy_map", ent)]
    assert out[0][2] is ent


def test_roborock_image_entity_unresolved_omitted():
    """[MSC-2b] image_entity_id given but get_entity returns None -> no image candidate."""
    hass = _Hass(data={"entity_components": {"image": _ImageComponent({})}})
    out = roborock_candidates(hass, _RB, image_entity_id="image.missing")
    assert out == []


def test_roborock_runtime_data_and_hass_data_order():
    """[MSC-2c] full collection order: image_entity, then each runtime_data, then hass_data."""
    ent, rd = object(), object()
    bucket = {"b": 1}
    hass = _Hass(
        data={
            "roborock": bucket,
            "entity_components": {"image": _ImageComponent({"image.ivy_map": ent})},
        },
        entries=[_Entry("e1", rd)],
    )
    out = roborock_candidates(hass, _RB, image_entity_id="image.ivy_map")
    assert out == [
        ("image_entity", "image.ivy_map", ent),
        ("runtime_data", "e1", rd),
        ("hass_data", "roborock", bucket),
    ]


def test_roborock_no_image_id_runtime_and_bucket():
    """[MSC-2d] no image_entity_id -> just runtime_data + hass_data (declared domain 'roborock')."""
    rd = object()
    bucket = {"b": 1}
    hass = _Hass(data={"roborock": bucket}, entries=[_Entry("e1", rd)])
    out = roborock_candidates(hass, _RB)
    assert out == [
        ("runtime_data", "e1", rd),
        ("hass_data", "roborock", bucket),
    ]


def test_roborock_custom_domain_from_cfg():
    """[MSC-2e] the DECLARED hass_data_domain selects both entries+bucket (no brand default)."""
    rd = object()
    bucket = {"b": 1}
    hass = _Hass(data={"rr2": bucket}, entries=[_Entry("e1", rd)])
    out = roborock_candidates(hass, {"hass_data_domain": "rr2"})
    assert out == [
        ("runtime_data", "e1", rd),
        ("hass_data", "rr2", bucket),
    ]


def test_roborock_no_domain_declared_keeps_image_only():
    """[MSC-2g] no hass_data_domain -> the image candidate is still gathered (domain-independent),
    but the runtime_data / hass_data sources are skipped (no brand fallback)."""
    ent = object()
    hass = _Hass(
        data={"roborock": {"b": 1},
              "entity_components": {"image": _ImageComponent({"image.ivy_map": ent})}},
        entries=[_Entry("e1", object())],
    )
    out = roborock_candidates(hass, {}, image_entity_id="image.ivy_map")
    assert out == [("image_entity", "image.ivy_map", ent)]


def test_roborock_async_entries_raises_keeps_image_and_hass_data():
    """[MSC-2f] async_entries() raising degrades the entry source but STILL returns the
    image_entity and hass_data candidates (the introspector still has roots to walk)."""
    ent = object()
    bucket = {"b": 1}
    hass = _Hass(
        data={
            "roborock": bucket,
            "entity_components": {"image": _ImageComponent({"image.ivy_map": ent})},
        },
        raise_exc=RuntimeError("entries unavailable"),
    )
    out = roborock_candidates(hass, _RB, image_entity_id="image.ivy_map")
    assert out == [
        ("image_entity", "image.ivy_map", ent),
        ("hass_data", "roborock", bucket),
    ]


def test_roborock_runtime_data_none_skipped():
    """[MSC-2g] an entry with runtime_data None contributes nothing; bucket still added."""
    bucket = {"b": 1}
    hass = _Hass(data={"roborock": bucket}, entries=[_Entry("e_none", runtime_data=None)])
    out = roborock_candidates(hass, _RB)
    assert out == [("hass_data", "roborock", bucket)]


def test_roborock_empty_when_nothing_present():
    """[MSC-2h] no image id, no entries, no bucket -> []."""
    assert roborock_candidates(_Hass(), {}) == []


def test_roborock_hass_data_none():
    """[MSC-2i] hass.data None -> the (hass.data or {}) guard yields no bucket -> []
    (no image id given, no entries)."""
    hass = _Hass()
    hass.data = None
    assert roborock_candidates(hass, _RB) == []


# ---------------------------------------------------------------------------
# [MSC-3] image_entity_object
# ---------------------------------------------------------------------------

def test_image_entity_object_resolves():
    """[MSC-3] entity_components['image'].get_entity(id) -> the entity object."""
    ent = object()
    hass = _Hass(data={"entity_components": {"image": _ImageComponent(
        {"image.ivy_map": ent})}})
    assert image_entity_object(hass, "image.ivy_map") is ent


def test_image_entity_object_unknown_id_none():
    """[MSC-3b] an id the component doesn't know -> None."""
    hass = _Hass(data={"entity_components": {"image": _ImageComponent({})}})
    assert image_entity_object(hass, "image.nope") is None


def test_image_entity_object_no_entity_components():
    """[MSC-3c] no 'entity_components' bucket at all -> None (not a KeyError)."""
    assert image_entity_object(_Hass(), "image.ivy_map") is None


def test_image_entity_object_no_image_component():
    """[MSC-3d] entity_components present but no 'image' key -> None."""
    hass = _Hass(data={"entity_components": {}})
    assert image_entity_object(hass, "image.ivy_map") is None


def test_image_entity_object_get_entity_raises_none():
    """[MSC-3e] get_entity raising (defensive over HA internals) is swallowed -> None."""
    hass = _Hass(data={"entity_components": {"image": _ImageComponent(
        raise_exc=RuntimeError("registry shifted"))}})
    assert image_entity_object(hass, "image.ivy_map") is None


def test_image_entity_object_component_without_get_entity():
    """[MSC-3f] a component object lacking get_entity -> None (hasattr guard)."""
    class _NoGetEntity:
        pass

    hass = _Hass(data={"entity_components": {"image": _NoGetEntity()}})
    assert image_entity_object(hass, "image.ivy_map") is None


# ---------------------------------------------------------------------------
# [MSC-4] dreame_coordinator — route 1, the device -> config entry hop
#
# ISSUE #69 changed this hop from `device.config_entries` (deprecated in HA 2026.8,
# removed in 2027.10) to `device_config_entry_ids`. The function had NO tests, and its
# body is wrapped in a blanket `except Exception` — so a hop that raised, or returned
# nothing, would be swallowed and the "exactly one coordinator loaded" fallback would
# answer instead. The tests below therefore load TWO coordinators, which disables that
# fallback: anything that reaches it returns None and the test fails.
# ---------------------------------------------------------------------------

_DREAME = "dreame_vacuum"


class _Coord:
    def __init__(self, name):
        self.device = object()
        self.name = name


def _two_dreame_entries(hass):
    """A real device + entity registry with TWO loaded dreame coordinators.

    Returns (vacuum_entity_id, wanted_coordinator). The second coordinator exists only
    to make the single-coordinator fallback decline, so route 1 has to do the work.
    """
    from homeassistant.helpers import device_registry as dr, entity_registry as er
    from pytest_homeassistant_custom_component.common import MockConfigEntry

    mine = MockConfigEntry(domain=_DREAME, entry_id="msc4_mine")
    mine.add_to_hass(hass)
    other = MockConfigEntry(domain=_DREAME, entry_id="msc4_other")
    other.add_to_hass(hass)

    device = dr.async_get(hass).async_get_or_create(
        config_entry_id=mine.entry_id, identifiers={(_DREAME, "msc4_duid")},
    )
    vac = er.async_get(hass).async_get_or_create(
        "vacuum", _DREAME, "msc4_uid",
        suggested_object_id="msc4", device_id=device.id, config_entry=mine,
    )

    wanted = _Coord("mine")
    hass.data[_DREAME] = {mine.entry_id: wanted, other.entry_id: _Coord("other")}
    return vac.entity_id, wanted, device


def test_msc4_route1_resolves_the_entry_that_owns_the_device(hass):
    """[MSC-4] With two coordinators loaded, only the device's own entry can answer.

    ABLATION: make `device_config_entry_ids` return an empty set and this goes red —
    the fallback declines at two coordinators, so there is nothing to mask the break.
    """
    vacuum_entity_id, wanted, _ = _two_dreame_entries(hass)

    got = dreame_coordinator(hass, vacuum_entity_id, None, _DREAME)

    assert got is wanted, "route 1 must pick the entry the device belongs to"


def test_msc4b_route1_emits_no_deprecation_report(hass):
    """[MSC-4b] The hop must not go through the deprecated property.

    The returned coordinator is the same either way, so the ANSWER cannot tell the two
    code paths apart — only the report can. `_report_deprecated_config_entries_property`
    is what prints the warning ISSUE #69 was filed about.

    ABLATION: put `device.config_entries` back in `dreame_coordinator` and this goes
    red while [MSC-4] stays green.
    """
    from homeassistant.helpers import device_registry as dr

    vacuum_entity_id, wanted, _ = _two_dreame_entries(hass)

    reports = []
    original = dr._report_deprecated_config_entries_property
    dr._report_deprecated_config_entries_property = (
        lambda *a, **k: reports.append(a) or original(*a, **k)
    )
    try:
        got = dreame_coordinator(hass, vacuum_entity_id, None, _DREAME)
    finally:
        dr._report_deprecated_config_entries_property = original

    assert got is wanted
    assert reports == [], f"deprecated property read on the dreame hop: {reports}"


# ---------------------------------------------------------------------------
# [MSC-5] eufy_inmem_candidates — PER-VACUUM scoping (issue #77)
#
# Two Eufy vacuums made every in-memory read answer with the first one. The bucket the
# collector returns is `hass.data[domain][entry_id]["coordinators"]` — a LIST per entry,
# and the bucket spans ENTRIES — so the attr-matching introspectors downstream stopped at
# whichever coordinator came first and used it for every vacuum: pose, rooms and raster.
#
# The shape below is the provider's real one, read from robovac_mqtt/__init__.py:
#     hass.data.setdefault(DOMAIN, {})
#     hass.data[DOMAIN][entry.entry_id] = {"coordinators": coordinators}
# and the id attr is EufyCleanCoordinator.device_id (the serial), which is also the
# (robovac_mqtt, <serial>) device-registry identifier eufy_store_path already keys on.
# ---------------------------------------------------------------------------

from custom_components.eufy_vacuum.mapping.map_source_runtime import (  # noqa: E402
    eufy_live_pose_from_candidates,
)

_EUFY_IDS = {"hass_data_domain": "robovac_mqtt", "device_id_attrs": ["device_id"]}


class _EufyCoord:
    """An EufyCleanCoordinator stand-in: a serial plus the two pose attrs the
    introspector matches on (PRESENCE, not value — the fork nulls the robot pixel
    while docked, which is why _is_pose_holder tests for the attrs existing)."""

    def __init__(self, device_id, robot, dock):
        self.device_id = device_id
        self._robot_pixel = robot
        self._dock_pixel = dock


def _two_vacuums_one_entry():
    """HAL and Cogsworth on ONE config entry — the reporter's setup."""
    hal = _EufyCoord("SERIAL_HAL", (10, 10), (1, 1))
    cogs = _EufyCoord("SERIAL_COGS", (90, 90), (99, 99))
    bucket = {"entry_1": {"coordinators": [hal, cogs]}}
    return _Hass(data={"robovac_mqtt": bucket}), hal, cogs


def _two_vacuums_two_entries():
    """The same two vacuums on SEPARATE config entries. The issue title says one
    account; the bucket is keyed by entry and the collector returns the WHOLE bucket,
    so the collision never depended on sharing one."""
    hal = _EufyCoord("SERIAL_HAL", (10, 10), (1, 1))
    cogs = _EufyCoord("SERIAL_COGS", (90, 90), (99, 99))
    bucket = {"entry_1": {"coordinators": [hal]}, "entry_2": {"coordinators": [cogs]}}
    return _Hass(data={"robovac_mqtt": bucket}), hal, cogs


def _pixel(cands):
    """The reader normalises a pixel tuple to a LIST, so compare like with like."""
    return _pose(cands).get("robot_pixel")


def _pose(cands):
    return eufy_live_pose_from_candidates(
        cands, robot_attrs=["_robot_pixel"], dock_attrs=["_dock_pixel"],
    )


def test_msc5_unscoped_reproduces_the_bug():
    """[MSC-5] THE DEFECT, pinned: with no serial both vacuums resolve to the FIRST
    coordinator. This is the pre-fix behaviour and the fallback path, so it must stay
    exactly as it was for single-vacuum installs — asserted, not merely tolerated."""
    hass, hal, cogs = _two_vacuums_one_entry()
    out = eufy_inmem_candidates(hass, _EUFY_IDS)              # no device_id
    assert [(o, k) for o, k, _ in out] == [("hass_data", "robovac_mqtt")]
    # The introspector walks that one root and stops at HAL — for every caller.
    assert _pixel(out) == list(hal._robot_pixel)
    assert _pixel(out) != list(cogs._robot_pixel)


def test_msc5b_each_serial_selects_its_own_coordinator():
    """[MSC-5b] THE FIX: each serial resolves to its own coordinator, one entry."""
    hass, hal, cogs = _two_vacuums_one_entry()
    for want in (hal, cogs):
        out = eufy_inmem_candidates(hass, _EUFY_IDS, device_id=want.device_id)
        assert len(out) == 1
        origin, key, root = out[0]
        assert (origin, key) == ("device", want.device_id)
        assert root is want
        assert _pixel(out) == list(want._robot_pixel)


def test_msc5c_scoping_works_across_config_entries():
    """[MSC-5c] and across SEPARATE entries — the defect never needed one account."""
    hass, hal, cogs = _two_vacuums_two_entries()
    # Unscoped: the whole bucket, so the walk still finds HAL for both.
    assert _pixel(eufy_inmem_candidates(hass, _EUFY_IDS)) == list(hal._robot_pixel)
    for want in (hal, cogs):
        out = eufy_inmem_candidates(hass, _EUFY_IDS, device_id=want.device_id)
        assert out[0][2] is want
        assert _pixel(out) == list(want._robot_pixel)


def test_msc5d_scoped_root_REPLACES_the_shared_roots():
    """[MSC-5d] the design decision, pinned. Returning the scoped root merely FIRST would
    leave the shared bucket behind it, and the introspectors fall through on a miss — so a
    vacuum whose own map is briefly absent would silently inherit its neighbour's. The
    scoped root must be the ONLY one, making a miss resolve to absent (the storage path
    behind it is per-vacuum keyed and answers correctly)."""
    hal = _EufyCoord("SERIAL_HAL", (10, 10), (1, 1))
    blind = _EufyCoord("SERIAL_BLIND", None, None)
    del blind._robot_pixel, blind._dock_pixel          # this vacuum's map is not loaded yet
    hass = _Hass(data={"robovac_mqtt": {"e": {"coordinators": [hal, blind]}}})

    out = eufy_inmem_candidates(hass, _EUFY_IDS, device_id="SERIAL_BLIND")
    assert [o for o, _, _ in out] == ["device"], "the shared bucket must not ride along"
    got = _pose(out)
    assert got["present"] is False and got["reason"] == "no_pose"
    assert got.get("robot_pixel") != list(hal._robot_pixel), "must never answer with the neighbour"


def test_msc5e_unknown_serial_degrades_to_the_unscoped_roots():
    """[MSC-5e] a serial that matches nothing (provider renamed the attr, registry
    mismatch) degrades to today's roots rather than to an empty list — a single-vacuum
    install must not lose its map because the match failed."""
    hass, hal, _ = _two_vacuums_one_entry()
    out = eufy_inmem_candidates(hass, _EUFY_IDS, device_id="SERIAL_NOT_HERE")
    assert [(o, k) for o, k, _ in out] == [("hass_data", "robovac_mqtt")]
    assert _pixel(out) == list(hal._robot_pixel)


def test_msc5f_declared_attr_names_are_honoured():
    """[MSC-5f] the id attr is DECLARED, not hardcoded — a provider that calls it
    something else is a config change, not a core change."""
    class _Odd:
        def __init__(self):
            self.serial_no = "SERIAL_ODD"
            self._robot_pixel, self._dock_pixel = (5, 5), (0, 0)

    odd = _Odd()
    hass = _Hass(data={"robovac_mqtt": {"e": {"coordinators": [_EufyCoord("OTHER", (1, 1), (2, 2)), odd]}}})
    assert eufy_inmem_candidates(hass, _EUFY_IDS, device_id="SERIAL_ODD") != [("device", "SERIAL_ODD", odd)]
    out = eufy_inmem_candidates(
        hass, _EUFY_IDS, device_id="SERIAL_ODD", device_id_attrs=["serial_no"],
    )
    assert out[0][2] is odd


def test_msc5g_raising_id_attr_degrades_to_a_non_match():
    """[MSC-5g] a provider property that raises must not abort the search — the other
    coordinators still get matched. These walks run ON THE EVENT LOOP inside the
    dashboard snapshot, so a raise here would take the whole snapshot down."""
    class _Boom:
        @property
        def device_id(self):
            raise RuntimeError("provider internals")

    hal = _EufyCoord("SERIAL_HAL", (10, 10), (1, 1))
    hass = _Hass(data={"robovac_mqtt": {"e": {"coordinators": [_Boom(), hal]}}})
    out = eufy_inmem_candidates(hass, _EUFY_IDS, device_id="SERIAL_HAL")
    assert out[0][2] is hal


def test_msc5h_the_coordinator_threads_the_serial_and_the_declared_attrs():
    """[MSC-5h] REACHABILITY. eufy_inmem_candidates being correct buys nothing if the six
    call sites don't hand it the vacuum — which is precisely the shape of the original
    defect (`_read_inmem_pose` took `vacuum_entity_id` and used it only in a log line).

    So: record what MapSourceCoordinator._inmem_candidates actually passes. Record rather
    than raise — the pose path wraps its body in `except Exception`, so a raising stub
    there is swallowed and proves nothing (docs/dev/12-map-source.md §1).
    """
    from custom_components.eufy_vacuum.mapping import map_source_coordinator as _c
    from custom_components.eufy_vacuum.mapping import map_source_runtime as _r

    declared = {
        "identifier_domain": "robovac_mqtt",
        "device_id_attrs": ["device_id"],
        "memory": {"hass_data_domain": "robovac_mqtt"},
    }
    seen = {}

    orig_cfg, orig_dev, orig_cand = (
        _c._get_adapter_config, _r.device_identifier_value, _r.eufy_inmem_candidates,
    )
    _c._get_adapter_config = lambda vid: {"map_state_source": declared}
    _r.device_identifier_value = lambda hass, vid, domain: (
        "SERIAL_HAL" if domain == "robovac_mqtt" else None
    )
    _r.eufy_inmem_candidates = lambda hass, cfg, **kw: seen.update(cfg=cfg, **kw) or []
    try:
        coord = _c.MapSourceCoordinator(manager=type("M", (), {"hass": object()})())
        coord._inmem_candidates("vacuum.hal", declared["memory"])
    finally:
        _c._get_adapter_config, _r.device_identifier_value, _r.eufy_inmem_candidates = (
            orig_cfg, orig_dev, orig_cand,
        )

    assert seen.get("device_id") == "SERIAL_HAL", f"serial not threaded: {seen}"
    assert list(seen.get("device_id_attrs") or []) == ["device_id"], (
        f"the adapter's declared device_id_attrs never reached the collector: {seen}"
    )


def test_msc5i_the_eufy_adapter_declares_the_id_attrs():
    """[MSC-5i] and the declaration exists where the coordinator reads it. Without it the
    threading above is live but carries None, every install keeps the unscoped fallback,
    and nothing goes red — a green suite over an unfixed bug.

    The config is assembled inside ``register_eufy_adapter_for_vacuum`` (needs hass + a
    live entity), so this reads the declaration from the adapter SOURCE. That is not a
    proxy here: the thing under test IS a literal in that file, so the literal is the
    artefact, not a stand-in for behaviour. [MSC-5h] covers the behaviour.
    """
    import ast
    from pathlib import Path
    import custom_components.eufy_vacuum.adapters.eufy.adapter as _a

    tree = ast.parse(Path(_a.__file__).read_text(encoding="utf-8"))
    blocks = [
        node for node in ast.walk(tree)
        if isinstance(node, ast.Dict)
        and any(
            isinstance(k, ast.Constant) and k.value == "identifier_domain"
            for k in node.keys
        )
    ]
    assert blocks, "no map_state_source-shaped dict found in the eufy adapter"
    block = blocks[0]
    keys = {k.value for k in block.keys if isinstance(k, ast.Constant)}
    assert "device_id_attrs" in keys, (
        "map_state_source.device_id_attrs is not declared — the six in-memory reads "
        "would silently fall back to the unscoped, cross-vacuum roots (issue #77)"
    )

    attrs = dict(zip([k.value for k in block.keys], block.values))["device_id_attrs"]
    assert [e.value for e in attrs.elts] == ["device_id"], (
        "the declared attr must match EufyCleanCoordinator.device_id, which is also the "
        "(robovac_mqtt, <serial>) registry identifier store_key already fills from. "
        "It must ALSO equal map_source_runtime._DEFAULT_DEVICE_ID_ATTRS: the SECOND "
        "scoping layer (eufy_mapdata_obj_from_candidates device_id filter) uses that "
        "default and is not handed the declared names, so declaring anything else makes "
        "layer 1 match and layer 2 refuse -- device_not_found, i.e. a vanished map. If "
        "you are changing this, thread device_id_attrs into that locator too."
    )
    from custom_components.eufy_vacuum.mapping.map_source_runtime import (
        _DEFAULT_DEVICE_ID_ATTRS,
    )
    assert tuple(e.value for e in attrs.elts) == _DEFAULT_DEVICE_ID_ATTRS, (
        "the declaration and the second layer's default have diverged"
    )

    # One declaration, read from the parent — not duplicated into the two nested blocks
    # the six reads pass as `cfg`, which would be a replica with nothing reconciling it.
    for name in ("memory", "live_pose"):
        nested = dict(zip([k.value for k in block.keys], block.values)).get(name)
        if nested is None:
            continue
        nested_keys = {k.value for k in nested.keys if isinstance(k, ast.Constant)}
        assert "device_id_attrs" not in nested_keys, (
            f"device_id_attrs duplicated into {name} — it is read from the parent block"
        )


# ---------------------------------------------------------------------------
# [MSC-6] roborock_candidates — PER-VACUUM scoping (issue #77, the Roborock half)
#
# Found by the 2.5.2 pre-release audit, which refuted the release note claiming Roborock
# "located its map per-vacuum since the feature shipped". Two of its four reads --
# _read_mapdata_pose and async_get_map_render_data -- passed no image entity, so they walked
# `entry.runtime_data` and took the first hit. The core integration shape (verified against
# homeassistant/components/roborock at the version this project targets):
#
#     entry.runtime_data = RoborockCoordinators()      # ._coordinators = {duid: coordinator}
#     coordinator.duid -> str                          # also the (roborock, <duid>) identifier
# ---------------------------------------------------------------------------

_RB_IDS = {"hass_data_domain": "roborock", "device_id_attrs": ["duid"]}


class _RbCoord:
    """A Roborock coordinator stand-in: duid + a map object the introspectors look for."""

    def __init__(self, duid, rooms):
        self._duid = duid
        self.map_data = type("MapData", (), {"rooms": rooms, "image": object()})()

    @property
    def duid(self):          # a PROPERTY on the real class too
        return self._duid


class _RbCoordinators:
    """RoborockCoordinators stand-in — duid-keyed, holds every vacuum on the account."""

    def __init__(self, coords):
        self._coordinators = {c.duid: c for c in coords}


def _rb(hass, **kw):
    """Call roborock_candidates the way MapSourceCoordinator does.

    `device_id_attrs` is a KWARG the coordinator reads off the adapter declaration and
    passes in; the collector never reads it back out of `source_cfg`. Writing that out once
    here because getting it wrong looks exactly like the scoping failing to match -- it
    falls back to the unscoped roots, silently, which is the behaviour under test.
    """
    return roborock_candidates(hass, _RB_IDS, device_id_attrs=_RB_IDS["device_id_attrs"], **kw)


def _two_roborocks():
    a = _RbCoord("duid_A", ["room_a"])
    b = _RbCoord("duid_B", ["room_b"])
    hass = _Hass(entries=[_Entry("rb_entry", runtime_data=_RbCoordinators([a, b]))])
    return hass, a, b


def test_msc6_unscoped_roborock_reproduces_the_bug():
    """[MSC-6] THE DEFECT, pinned for Roborock too: with no duid the walk reaches whichever
    coordinator comes first, for every vacuum. This is the pre-fix behaviour AND the
    fallback, so a single-Roborock install must keep it exactly."""
    hass, _a, _b = _two_roborocks()
    out = _rb(hass)
    assert [(o, k) for o, k, _ in out] == [("runtime_data", "rb_entry")]


def test_msc6b_each_duid_selects_its_own_coordinator():
    """[MSC-6b] THE FIX: the duid picks that vacuum's coordinator and nothing else."""
    hass, a, b = _two_roborocks()
    for want in (a, b):
        out = _rb(hass, device_id=want.duid)
        assert [(o, k) for o, k, _ in out] == [("device", want.duid)]
        assert out[0][2] is want


def test_msc6c_the_image_entity_root_survives_the_narrowing():
    """[MSC-6c] the one asymmetry with Eufy. Roborock's live-map IMAGE entity is already
    resolved from the asking vacuum, so it is per-vacuum by construction and must be KEPT
    alongside the match -- the two reads that pass one rely on it being tried first. Only
    the shared roots are dropped."""
    hass, a, _b = _two_roborocks()
    img = object()
    hass.data["image_component_stub"] = img

    class _Comp:
        @staticmethod
        def get_entity(_eid):
            return img

    hass.data["entity_components"] = {"image": _Comp()}
    out = _rb(hass, image_entity_id="image.ivy_map", device_id=a.duid)
    origins = [o for o, _, _ in out]
    assert origins == ["image_entity", "device"], origins
    assert out[0][2] is img and out[1][2] is a
    assert "runtime_data" not in origins and "hass_data" not in origins


def test_msc6d_unknown_duid_degrades_to_the_unscoped_roots():
    """[MSC-6d] a duid matching nothing falls back rather than returning empty — losing the
    map is a worse failure than the one being fixed."""
    hass, _a, _b = _two_roborocks()
    out = _rb(hass, device_id="duid_NOT_HERE")
    assert [(o, k) for o, k, _ in out] == [("runtime_data", "rb_entry")]


def test_msc6e_the_roborock_adapter_declares_its_id_attr():
    """[MSC-6e] and the declaration exists. Roborock keys on `duid`, not `device_id` — the
    whole reason the attr is declared per brand rather than assumed by core."""
    import ast
    from pathlib import Path
    import custom_components.eufy_vacuum.adapters.roborock.adapter as _a

    tree = ast.parse(Path(_a.__file__).read_text(encoding="utf-8"))
    blocks = [
        n for n in ast.walk(tree)
        if isinstance(n, ast.Dict)
        and {k.value for k in n.keys if isinstance(k, ast.Constant)} >= {"identifier_domain", "hass_data_domain"}
    ]
    assert blocks, "no map_state_source-shaped dict in the roborock adapter"
    pairs = dict(zip([k.value for k in blocks[0].keys], blocks[0].values))
    assert "device_id_attrs" in pairs, "roborock map_state_source.device_id_attrs is not declared"
    assert [e.value for e in pairs["device_id_attrs"].elts] == ["duid"]


def test_msc6f_the_coordinator_threads_the_duid_into_roborock_candidates():
    """[MSC-6f] REACHABILITY, the lesson from the Eufy half: a correct collector buys
    nothing if the call sites don't pass the vacuum. Record what the coordinator sends."""
    from custom_components.eufy_vacuum.mapping import map_source_coordinator as _c
    from custom_components.eufy_vacuum.mapping import map_source_runtime as _r

    declared = {"identifier_domain": "roborock", "hass_data_domain": "roborock",
                "device_id_attrs": ["duid"]}
    seen = {}
    orig = (_c._get_adapter_config, _r.device_identifier_value, _r.roborock_candidates)
    _c._get_adapter_config = lambda vid: {"map_state_source": declared}
    _r.device_identifier_value = lambda hass, vid, domain: "duid_A" if domain == "roborock" else None
    _r.roborock_candidates = lambda hass, cfg, **kw: seen.update(kw) or []
    try:
        coord = _c.MapSourceCoordinator(manager=type("M", (), {"hass": object()})())
        coord._roborock_candidates("vacuum.ivy", declared, image_entity_id="image.ivy_map")
    finally:
        _c._get_adapter_config, _r.device_identifier_value, _r.roborock_candidates = orig

    assert seen.get("device_id") == "duid_A", f"duid not threaded: {seen}"
    assert list(seen.get("device_id_attrs") or []) == ["duid"], f"declared attrs not threaded: {seen}"
    assert seen.get("image_entity_id") == "image.ivy_map", "the image entity must still be passed"


# ---------------------------------------------------------------------------
# [MSC-5] dreame_mapdata_candidates — the whole body was uncovered
#
# This is the locator for a Dreame user's map: it resolves the Tasshack
# `dreame_vacuum` coordinator, reads the decoded `MapData` off its device, and — only
# when an image entity is supplied — rides the live camera's CORRECTED pose along.
# `map_source_coordinator.py` consumes it from three places, so every one of them was
# resting on a function with no unit coverage.
#
# WHAT IT COSTS WHEN IT ANSWERS ABSENT WHILE A MAP EXISTS: the coordinator falls
# through to the camera-attribute bbox fallback, and the Dreame adapter deliberately
# declares `map_pixel_size: None`, so that fallback yields RAW PIXEL coordinates
# instead of 0..1 — rooms land in the wrong frame.
#
# THE FIXTURE VOCABULARY IS READ FROM THE INSTALLED COMPONENT, not assumed. Verified
# against `custom_components/dreame_vacuum` v2.0.3 on the live box:
#   * `hass.data["dreame_vacuum"][entry_id]` is the COORDINATOR OBJECT — not a dict and
#     not a `{"coordinators": [...]}` list, which is the Eufy fork's shape.
#   * `dreame/types.py` declares `self.pixel_type: Optional[Any] = None` inside
#     `MapData`, while `MapDataPartial` declares no `pixel_type` at all — so BOTH
#     "present but None" and "absent" are real producer shapes, and both are the
#     no-mapdata gate's real inputs.
#   * `ATTR_ROBOT_POSITION = "vacuum_position"` and `ATTR_CHARGER = "charger_position"`
#     are the camera attribute names, and `MapData.as_dict` assigns the RAW position
#     object to them (unlike `ATTR_ROOMS`, which calls `.as_dict()` on its members) —
#     so the attribute value is an object with `.x/.y/.a`, not a dict.
# Chris has a Dreame (Robin, an L10s Ultra Gen 2), so these shapes are checkable
# against hardware rather than being a test author's guess.
# ---------------------------------------------------------------------------

_MD = types.SimpleNamespace(pixel_type=object())      # only `pixel_type` is gated on


class _Dev:
    """A device whose `selected_map` and `get_map` are both observable.

    `get_map` RECORDS rather than raises, and that is the load-bearing detail. The
    production fallback is wrapped in `except Exception`, so a raising stub is
    SWALLOWED: a preference-order test built on one passes just as happily with the
    preference inverted. The repo already carries this lesson as the LP-3 note in
    docs/testing/subsystems/07-mapping.md.
    """

    def __init__(self, selected_map=None, from_get_map=None):
        self.status = types.SimpleNamespace(selected_map=selected_map)
        self._from_get_map = from_get_map
        self.calls: list[int] = []

    def get_map(self, index):
        self.calls.append(index)
        return self._from_get_map


def _with_device(hass, dev):
    """`_two_dreame_entries` plus a device on the coordinator the device owns."""
    vacuum_entity_id, wanted, _ = _two_dreame_entries(hass)
    wanted.device = dev
    return vacuum_entity_id


def test_msc5_no_coordinator_is_a_named_absence(hass):
    """[MSC-5] Nothing loaded under the domain -> a named reason, never a raise.

    The docstring promises "never raises", and this is the arm a user hits while the
    Dreame integration is still setting up.
    """
    _two_dreame_entries(hass)
    hass.data[_DREAME] = {}

    out = dreame_mapdata_candidates(hass, "vacuum.msc4", {}, None)

    assert out == {"present": False, "reason": "no_coordinator"}


def test_msc5b_the_adapter_declaration_decides_the_domain(hass):
    """[MSC-5b] `identifier_domain` is READ, not assumed — core holds no brand word.

    The coordinator is loaded under `dreame_vacuum`, and this asks for a different
    domain. A locator that ignored the declaration would find it anyway and answer
    present, which is the shape this repo treats as a defect in its own right: a
    brand-agnostic core must not default to a brand's word. The `or "dreame_vacuum"`
    fallback in the production line is for callers that pass no config at all
    ([MSC-5] above relies on it), so BOTH halves of that expression are live.

    RED: replace `source_cfg.get("identifier_domain") or "dreame_vacuum"` with the
    bare literal and this goes red while every other case here stays green.
    """
    _with_device(hass, _Dev(selected_map=_MD))

    out = dreame_mapdata_candidates(
        hass, "vacuum.msc4", {"identifier_domain": "not_dreame"}, None,
    )

    assert out == {"present": False, "reason": "no_coordinator"}


def test_msc5c_selected_map_is_preferred_and_get_map_is_not_called(hass):
    """[MSC-5c] `status.selected_map` wins, and the fallback is not consulted at all.

    Asserted by RECORDING, not by raising — see `_Dev`. The production fallback sits
    under `except Exception`, so a raising `get_map` would be swallowed and this test
    would pass with the preference inverted, proving nothing. `dev.calls == []` is the
    assertion that can actually fail.
    """
    dev = _Dev(selected_map=_MD, from_get_map=types.SimpleNamespace(pixel_type=object()))
    vacuum_entity_id = _with_device(hass, dev)

    out = dreame_mapdata_candidates(hass, vacuum_entity_id, {}, None)

    assert out["present"] is True
    assert out["map_data"] is _MD, "the SELECTED map, by identity"
    assert dev.calls == [], "the fallback must not be consulted when selected_map answers"


def test_msc5d_the_fallback_asks_for_map_index_zero(hass):
    """[MSC-5d] With no selected_map, the fallback reads index 0 — the LIVE map.

    The literal is load-bearing on the real device: index 0 is `status.current_map`
    (live) and index 1 is the saved map, so an off-by-one here hands the user their
    other floor. `selected_map` returns None on the real device while a temporary or
    new map is pending, which is exactly why this fallback exists rather than being
    belt-and-braces.

    RED: change the call to `dev.get_map(1)` and the recorded index assertion fails.
    """
    fallback = types.SimpleNamespace(pixel_type=object())
    dev = _Dev(selected_map=None, from_get_map=fallback)
    vacuum_entity_id = _with_device(hass, dev)

    out = dreame_mapdata_candidates(hass, vacuum_entity_id, {}, None)

    assert out["map_data"] is fallback
    assert dev.calls == [0], "index 0 is the live map; 1 is the saved one"


def test_msc5e_a_device_that_cannot_answer_degrades_to_no_mapdata(hass):
    """[MSC-5e] A device with neither `status` nor `get_map` is absence, not a crash.

    `_Coord.device` defaults to a bare `object()`, so this is the shape an
    unfinished-setup coordinator really presents: `getattr(dev, "status", None)` is
    None and `dev.get_map` raises AttributeError, which the `except Exception` turns
    into a clean absent marker.
    """
    _two_dreame_entries(hass)          # coordinators keep their default object() device

    out = dreame_mapdata_candidates(hass, "vacuum.msc4", {}, None)

    assert out == {"present": False, "reason": "no_mapdata"}


@pytest.mark.parametrize("md,why", [
    (types.SimpleNamespace(pixel_type=None), "MapData declares pixel_type = None"),
    (types.SimpleNamespace(), "MapDataPartial declares no pixel_type at all"),
])
def test_msc5f_a_map_without_a_raster_is_not_present(hass, md, why):
    """[MSC-5f] Both real shapes of "decoded, but no raster yet".

    The gate is `md is None or getattr(md, "pixel_type", None) is None`, and the two
    rows are the two ways the installed component produces that: `MapData` carries
    `pixel_type` defaulting to None, and `MapDataPartial` has no such attribute. One
    row alone would leave the other arm of the `or` unproven, and they fail for
    different reasons — a missing attribute versus a present-but-empty one.
    """
    vacuum_entity_id = _with_device(hass, _Dev(selected_map=md))

    out = dreame_mapdata_candidates(hass, vacuum_entity_id, {}, None)

    assert out == {"present": False, "reason": "no_mapdata"}, why


def test_msc5g_the_live_camera_pose_rides_along_when_an_image_entity_is_given(hass):
    """[MSC-5g] The camera's CORRECTED pose, read by its real attribute names.

    `MapData.robot_position` is a {0,0} origin sentinel on a docked device, so the
    anchors come from the camera entity instead. The attribute names are the
    component's own `ATTR_ROBOT_POSITION`/`ATTR_CHARGER` — `"vacuum_position"` and
    `"charger_position"` — and it assigns the RAW position object, not a dict, which
    is why these assert by IDENTITY. A fixture using dicts, or the plausible-looking
    `robot_position`/`charger_position` names, would pass a shape check and read
    nothing the producer emits.
    """
    vacuum_entity_id = _with_device(hass, _Dev(selected_map=_MD))
    robot = types.SimpleNamespace(x=1200, y=900, a=90)
    dock = types.SimpleNamespace(x=100, y=100, a=0)
    hass.states.async_set(
        "camera.robin_map", "idle",
        {"vacuum_position": robot, "charger_position": dock},
    )

    out = dreame_mapdata_candidates(
        hass, vacuum_entity_id, {}, "camera.robin_map",
    )

    assert out["present"] is True
    assert out["robot_pos"] is robot, "the live pose, untouched"
    assert out["dock_pos"] is dock


@pytest.mark.parametrize("image_entity_id,why", [
    ("camera.absent_map", "an image entity that has no state yet"),
    (None, "no image entity at all -- what two of the three call sites pass"),
])
def test_msc5h_no_camera_state_means_no_pose_keys_at_all(hass, image_entity_id, why):
    """[MSC-5h] Absent pose keys, not keys holding None.

    Downstream reads these with `.get()` and then truthiness, so a key present and
    None would behave the same today — which is exactly why this asserts ABSENCE: it
    pins the contract the consumer is written against rather than the behaviour it
    happens to tolerate. Two rows because the guards are separate: one for the image
    entity being given but unknown to the state machine, one for it being `None`.
    """
    vacuum_entity_id = _with_device(hass, _Dev(selected_map=_MD))

    out = dreame_mapdata_candidates(hass, vacuum_entity_id, {}, image_entity_id)

    assert out == {"present": True, "map_data": _MD}, why


# ---------------------------------------------------------------------------
# [MSC-6] device_identifier_value + eufy_store_path — the registry readers
#
# These answer "where is this vacuum's Store file", from the PUBLIC device registry
# plus the adapter's declaration. Both producers are outside this module: HA's
# registries, and a hand-written adapter block.
#
# ⚠ THE IDENTIFIER VALUE AND THE SERIAL MUST DIFFER IN THESE FIXTURES, and that is
# not cosmetic. `device_identifier_value` scans `device.identifiers` for the asked-for
# domain and FALLS BACK to `device.serial_number`. On a real Eufy device those two are
# the same string -- the fork keys its Store by the serial, which IS the
# `(robovac_mqtt, <serial>)` identifier -- so a fixture built from the real device
# cannot tell the scan from the fallback: delete the whole scan loop and the test
# still passes, because line 73 returns the same value. Measured on exactly that
# fixture shape, both routes print the same string. So these use a distinct serial,
# which is the only arrangement in which the two arms are distinguishable.
# ---------------------------------------------------------------------------

_IDENT = "AFC96X0F33201054"          # the (robovac_mqtt, …) registry identifier
_SERIAL = "SERIAL-DIFFERENT-ON-PURPOSE"


def _eufy_device(hass, *, serial=_SERIAL, identifiers=None):
    """A device + vacuum entity whose identifier and serial are deliberately unequal."""
    from homeassistant.helpers import device_registry as dr, entity_registry as er
    from pytest_homeassistant_custom_component.common import MockConfigEntry

    entry = MockConfigEntry(domain="robovac_mqtt", entry_id="msc6_entry")
    entry.add_to_hass(hass)
    device = dr.async_get(hass).async_get_or_create(
        config_entry_id=entry.entry_id,
        identifiers=identifiers if identifiers is not None else {("robovac_mqtt", _IDENT)},
        serial_number=serial,
    )
    vac = er.async_get(hass).async_get_or_create(
        "vacuum", "robovac_mqtt", "msc6_uid",
        suggested_object_id="msc6", device_id=device.id, config_entry=entry,
    )
    return vac.entity_id


def test_msc6_the_matching_identifier_wins_over_the_serial(hass):
    """[MSC-6] The scan loop returns the IDENTIFIER, not the serial fallback.

    RED: delete the `for domain, ident in device.identifiers:` scan and this returns
    the serial instead. That ablation is invisible on a real-shaped fixture where the
    two are equal, which is why they are unequal here.
    """
    vacuum_entity_id = _eufy_device(hass)

    got = device_identifier_value(hass, vacuum_entity_id, "robovac_mqtt")

    assert got == _IDENT
    assert got != _SERIAL, "the scan, not the fallback"


def test_msc6b_an_unmatched_domain_falls_back_to_the_serial(hass):
    """[MSC-6b] The other arm: no identifier of that domain -> `device.serial_number`.

    The fallback exists because the serial EQUALS the fork identifier on Eufy, so it
    is a free second route to the same answer. Here the device carries only a
    different-domain identifier, so the fallback is the only route and its value is
    distinguishable.

    RED: delete `return device.serial_number` and this returns None, which downstream
    means `eufy_store_path` yields no path and the map never loads.
    """
    vacuum_entity_id = _eufy_device(hass, identifiers={("some_other_brand", "x")})

    assert device_identifier_value(hass, vacuum_entity_id, "robovac_mqtt") == _SERIAL


def test_msc6c_an_unknown_entity_is_none(hass):
    """[MSC-6c] No registry entry for that entity id -> None, before any device lookup."""
    assert device_identifier_value(hass, "vacuum.never_registered", "robovac_mqtt") is None


def test_msc6d_an_entity_with_no_device_is_none(hass):
    """[MSC-6d] A registered entity that belongs to no device -> None.

    A vacuum entity without a device is unusual but legal, and the Store path cannot
    be derived without one.

    ⚠ THIS GUARD AND THE `device is None` ONE BELOW IT ARE A REDUNDANT PAIR, measured
    by ablation: delete `entry is None or entry.device_id is None` and this test stays
    GREEN, because `dr.async_get(hass).async_get(None)` returns None and the next
    guard returns None anyway. Either guard alone is sufficient -- which is also why
    line 69 never executes and stays uncovered.

    Reaching line 69 for real would need an entity whose `device_id` names a device
    the registry no longer holds, and HA does not permit that in-process: removing a
    device cascades to its entities, and creating an entity against a missing device
    raises `ValueError: Device ... does not exist` out of `entity_registry`. So this
    test asserts the BEHAVIOUR -- an entity with no device yields no identifier --
    rather than either guard, and the pair is classified rather than tested.
    """
    from homeassistant.helpers import entity_registry as er
    from pytest_homeassistant_custom_component.common import MockConfigEntry

    entry = MockConfigEntry(domain="robovac_mqtt", entry_id="msc6d_entry")
    entry.add_to_hass(hass)
    vac = er.async_get(hass).async_get_or_create(
        "vacuum", "robovac_mqtt", "msc6d_uid",
        suggested_object_id="msc6d", config_entry=entry,      # no device_id
    )

    assert device_identifier_value(hass, vac.entity_id, "robovac_mqtt") is None


def test_msc6e_the_store_path_uses_the_declared_key_template(hass):
    """[MSC-6e] `store_key` is a template the adapter declares; `{device_id}` fills it.

    Both arms of `source_cfg.get("store_key") or f"{domain}.{{device_id}}"`: an
    explicit template, and the default built from the domain. The default is what the
    Eufy fork's own Store is named, so getting it wrong means reading a file that is
    not there.
    """
    vacuum_entity_id = _eufy_device(hass)

    default = eufy_store_path(
        hass, vacuum_entity_id, {"identifier_domain": "robovac_mqtt"},
    )
    explicit = eufy_store_path(
        hass, vacuum_entity_id,
        {"identifier_domain": "robovac_mqtt", "store_key": "custom.{device_id}.json"},
    )

    assert default.endswith(f"robovac_mqtt.{_IDENT}")
    assert ".storage" in default, "it must sit under HA's .storage"
    assert explicit.endswith(f"custom.{_IDENT}.json")


@pytest.mark.parametrize("cfg,why", [
    ({}, "no identifier_domain declared at all"),
    ({"identifier_domain": "no_such_brand"}, "a domain this device does not carry"),
])
def test_msc6f_an_unresolvable_store_path_is_none(hass, cfg, why):
    """[MSC-6f] Two early returns, both of which mean "no Store to read".

    The second row is the interesting one: the device exists, but it carries no
    identifier of the asked-for domain AND no serial number, so both routes in
    `device_identifier_value` come up empty and the path cannot be built.

    ⚠ THE FIRST ROW'S GUARD IS SUBSUMED, measured: delete `if not domain: return None`
    and this stays green, because with `domain=None` the identifier scan matches
    nothing, the serial fallback is None on this fixture, and `if not device_id:
    return None` below returns None regardless. So the row pins the BEHAVIOUR -- an
    adapter that declares no identifier_domain gets no Store path -- and the guard's
    own red set is empty. That is the third such pair in this module; see the
    subsumption list in `test_dreame_mapdata_decode.py`.
    """
    vacuum_entity_id = _eufy_device(hass, serial=None,
                                    identifiers={("some_other_brand", "x")})

    assert eufy_store_path(hass, vacuum_entity_id, cfg) is None, why


def test_msc6g_a_malformed_store_key_template_is_none_not_a_raise(hass):
    """[MSC-6g] A template naming a placeholder that is not supplied.

    `"robovac_mqtt.{serial}"` is the typo someone would actually make: "serial" is
    what this value is called in the docstring and in the retired adapter doc, so
    reaching for it in the template is natural. `str.format` raises `KeyError`, and
    the handler turns that into "no path" rather than a failed refresh.

    RED: delete the `except (KeyError, IndexError, ValueError)` and this raises
    KeyError('serial') out of the map refresh.
    """
    vacuum_entity_id = _eufy_device(hass)

    got = eufy_store_path(
        hass, vacuum_entity_id,
        {"identifier_domain": "robovac_mqtt", "store_key": "robovac_mqtt.{serial}"},
    )

    assert got is None
