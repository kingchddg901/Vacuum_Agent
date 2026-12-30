"""Tests for the map_state_source REFRESH dispatcher + render / object readers.

Closes the MapSourceCoordinator coverage gap left by the manager re-bundle: the
existing CMP-*/LP-* tests cover ``async_compare_map_sources`` + the live-pose
seam, but the central pre-warm dispatcher (``async_refresh_map_state_source``) and
its storage / memory-primary backends, ``get_live_mapdata_obj`` (zone dispatch),
and ``async_get_map_render_data`` (the card's own-render fetch) were untested.

The ``map_source_runtime`` (`_msr`) helpers, the two ``map_source`` converters, and
the module-level ``_stat_mtime`` are monkeypatched to inject canned provider data,
so the assertions exercise the coordinator's REAL dispatch / cache / fallback
branching — not the parsers (those are unit-tested separately).

Coverage targets
----------------
[MSD-1]  refresh: no map_state_source block -> not_configured, cached.
[MSD-2]  refresh: backend=storage (no memory) -> storage branch + cache mtime/gate.
[MSD-3]  refresh: storage, no device path -> no_device, cached.
[MSD-4]  refresh: storage mtime+gate unchanged -> cached result reused (no re-parse).
[MSD-5]  refresh: store version mismatch -> warned, result passed through.
[MSD-6]  refresh: backend=storage + memory block -> memory-primary (eufy) branch.
[MSD-7]  refresh: memory-primary miss -> falls back to the .storage read.
[MSD-8]  refresh: memory-primary version-cache hit -> reuses scan, no re-convert.
[MSD-9]  refresh: memory-primary convert returns None -> falls back to .storage.
[MSD-10] refresh: present=False (no live image) -> memory branch sees live_map_absent
         and falls back to storage.
[MSD-11] refresh: backend=memory (Roborock introspect) -> result + cache.
[MSD-12] refresh: unknown backend -> unknown_backend marker, cached.
[MSD-13] refresh: a backend raising -> caught, refresh_error marker, cached.
[MSD-14] refresh: camera_attrs + native_current_room -> current_room injected from the NAME
         entity (the card's current-room highlight source; decode leaves vacuum_room null).
[MSD-15] refresh: camera_attrs, native name matches no managed room -> current_room stays None.
[GLM-1]  get_live_mapdata_obj: not configured -> None.
[GLM-2]  get_live_mapdata_obj: backend=memory -> first found MapData object.
[GLM-3]  get_live_mapdata_obj: backend=storage+memory -> object from candidates.
[GLM-4]  get_live_mapdata_obj: an introspector raising -> None (caller refuses).
[GLM-5]  The Dreame arm: the decoded MapData reached via the vacuum entity.
[GLM-6]  The memory arm walks several roots, and the early ones can be empty.
[RND-1]  render_data: no map_render block -> not_configured.
[RND-2]  render_data: unknown format / non-storage backend -> unknown_format.
[RND-3]  render_data: memory-primary present -> render data from the in-memory map.
[RND-4]  render_data: memory absent -> .storage fallback.
[RND-5]  render_data: storage, no device path -> no_device.
[RND-6]  render_data: roborock map_render format -> the raw-map render bridge + room names.
[RND-7]  The third brand's path to the SAME shared frontend decode.
[RIP-1]  _read_inmem_pose: locates candidates + returns the parsed live pose.
[LPG-1]  _load_live_pose_geom: full read -> map_data extracted + cached by mtime.
[LPG-2]  _load_live_pose_geom: unchanged mtime -> cached map_data reused, no re-read.
[LPG-3]  _load_live_pose_geom: store JSON without a map_data dict -> None.
[LKG-1]  _commit_result: present then transient-absent (same map) -> holds last-good, stamped stale.
[LKG-2]  _commit_result: held then a new present result -> replaced, stale flags cleared.
[LKG-3]  _commit_result: transient-absent with a DIFFERENT map_id -> not held (absent written).
[LKG-4]  _commit_result: absent with a hard-clear reason (live_map_absent) -> not held.
[LKG-5]  _commit_result: a held map aged past the TTL -> not held (absent written).
[LKG-6]  _commit_result: stale_since is set ONCE across repeated holds.
[LKG-7]  _commit_result: transient-absent with no prior present cache -> written as-is.
[LKG-8]  refresh (Roborock memory): a present read then no_parsed_map -> the held map is served.
[LKG-9]  RP-027/RF-10: a held result nulls current_room/robot_anchor/path (held_static=True);
         display statics (rooms) survive.
[MSD-4b] RP-026/LC-3: an unchanged mtime is NOT a cache hit for a DIFFERENT map_id.
[MSD-4c] RP-027/RF-10: an unchanged-mtime cache hit re-applies the live pose fresh each read.
[LMI-1]  THE RED INPUT.
[LMI-2]  THE NO-REGRESSION PIN, and the reason this change is additive.
[LMI-3]  The pure-legacy install: no per-map dict at all.
[LMI-4]  An entry whose camera has been deleted or renamed must not pin a dead id — it
         falls through to the per-vacuum value, the same existence bar the override has
         always been held to.
[MDD-1]  Roborock's memory backend carries no per-pixel room mask.
[MDD-2]  Memory-PRIMARY with an off-loop .storage fallback, in that order.
[MDD-3]  "Never raises" -- and each failure answers None, not a partial dict.
[MSC-1]  The mtime cache's input, and the whole cache turns on it.
[RRN-1]  "Best-effort: {} on any missing piece; never raises."
[RRN-2]  The catch-all, which is the promise "never raises" rests on.
"""

from __future__ import annotations

import time
from typing import Any

from custom_components.eufy_vacuum.adapters.registry import register_adapter_config
from custom_components.eufy_vacuum.mapping import map_source
from custom_components.eufy_vacuum.mapping import map_source_coordinator as msc
from custom_components.eufy_vacuum.mapping import map_source_runtime as msr

_VAC = "vacuum.alfred"


def _register(*, source: dict | None = None, render: dict | None = None) -> None:
    cfg: dict[str, Any] = {"adapter_id": "eufy", "source": "code", "entities": {}}
    if source is not None:
        cfg["map_state_source"] = source
    if render is not None:
        cfg["map_render"] = render
    register_adapter_config(_VAC, cfg)


def _present(manager, monkeypatch, image: str | None = "camera.alfred_map") -> None:
    """Force the live-map presence gate to a known value."""
    monkeypatch.setattr(
        manager, "_resolve_live_map_image_entity", lambda **k: image
    )


# ---------------------------------------------------------------------------
# async_refresh_map_state_source — dispatch
# ---------------------------------------------------------------------------

async def test_refresh_not_configured(manager):
    """[MSD-1] no map_state_source -> not_configured, written to the cache."""
    _register(source=None)
    out = await manager.map_source.async_refresh_map_state_source(
        vacuum_entity_id=_VAC, map_id="6"
    )
    assert out == {"present": False, "reason": "not_configured"}
    cached = manager._map_state_source_cache[_VAC]
    assert cached["result"] == out and cached["map_id"] == "6"


async def test_refresh_storage_plain(manager, monkeypatch):
    """[MSD-2] backend=storage (no memory) -> storage branch, cache carries mtime+gate."""
    _register(source={"backend": "storage"})
    _present(manager, monkeypatch)
    result = {"present": True, "backend": "storage", "rooms": [{"number": 1}]}
    monkeypatch.setattr(msr, "eufy_store_path", lambda *a, **k: "/x/store.json")
    monkeypatch.setattr(msc, "_stat_mtime", lambda p: 111.0)
    monkeypatch.setattr(msr, "load_store_json", lambda p: {"data": {"map_data": {}}})
    monkeypatch.setattr(
        msr, "eufy_result_from_store", lambda *a, **k: dict(result)
    )

    out = await manager.map_source.async_refresh_map_state_source(
        vacuum_entity_id=_VAC, map_id="6"
    )
    assert out == result
    cached = manager._map_state_source_cache[_VAC]
    assert cached["mtime"] == 111.0 and cached["present_gate"] is True


async def test_refresh_storage_no_device(manager, monkeypatch):
    """[MSD-3] storage with no resolvable device path -> no_device, cached."""
    _register(source={"backend": "storage"})
    _present(manager, monkeypatch)
    monkeypatch.setattr(msr, "eufy_store_path", lambda *a, **k: "")

    out = await manager.map_source.async_refresh_map_state_source(
        vacuum_entity_id=_VAC, map_id="6"
    )
    assert out == {"present": False, "backend": "storage", "reason": "no_device"}
    assert manager._map_state_source_cache[_VAC]["result"] == out


async def test_refresh_storage_cache_hit(manager, monkeypatch):
    """[MSD-4] unchanged mtime + same present gate -> the cached result is reused."""
    _register(source={"backend": "storage"})
    _present(manager, monkeypatch)
    cached_result = {"present": True, "rooms": [{"number": 9}], "from": "cache"}
    manager._map_state_source_cache[_VAC] = {
        "mtime": 222.0, "present_gate": True, "map_id": "6", "result": cached_result,
    }
    monkeypatch.setattr(msr, "eufy_store_path", lambda *a, **k: "/x/store.json")
    monkeypatch.setattr(msc, "_stat_mtime", lambda p: 222.0)  # unchanged

    def _boom(*a, **k):  # pragma: no cover - asserts no re-parse
        raise AssertionError("load_store_json called on a cache hit")

    monkeypatch.setattr(msr, "load_store_json", _boom)

    out = await manager.map_source.async_refresh_map_state_source(
        vacuum_entity_id=_VAC, map_id="6"
    )
    # RP-027/RF-10 clause 3: a cache hit now always returns a fresh COPY (pose
    # re-applied against it, a no-op here since this adapter declares no
    # live_pose config) rather than the exact same cached object — equal
    # content, not identity.
    assert out == cached_result
    assert out is not cached_result


async def test_refresh_storage_cache_hit_requires_same_map_id(manager, monkeypatch):
    """[MSD-4b] RP-026/LC-3: an unchanged mtime is NOT a cache hit for a DIFFERENT
    map_id — the fork's .storage file is per-vacuum, so two different map_ids
    queried close together can legitimately share one mtime; without the map_id
    check the second query would silently inherit the first map's result."""
    _register(source={"backend": "storage"})
    _present(manager, monkeypatch)
    cached_result = {"present": True, "rooms": [{"number": 9}], "from": "cache"}
    manager._map_state_source_cache[_VAC] = {
        "mtime": 222.0, "present_gate": True, "map_id": "6", "result": cached_result,
    }
    fresh_result = {"present": True, "rooms": [{"number": 3}], "from": "fresh"}
    monkeypatch.setattr(msr, "eufy_store_path", lambda *a, **k: "/x/store.json")
    monkeypatch.setattr(msc, "_stat_mtime", lambda p: 222.0)  # unchanged
    monkeypatch.setattr(msr, "load_store_json", lambda p: {"data": {"map_data": {}}})
    monkeypatch.setattr(msr, "eufy_result_from_store", lambda *a, **k: dict(fresh_result))

    out = await manager.map_source.async_refresh_map_state_source(
        vacuum_entity_id=_VAC, map_id="7"     # a DIFFERENT map_id than the cache entry
    )
    assert out == fresh_result
    assert out is not cached_result


async def test_refresh_storage_cache_hit_reapplies_live_pose(manager, monkeypatch):
    """[MSD-4c] RP-027/RF-10 clause 3: an mtime cache hit re-applies the CURRENT live
    pose on every read rather than re-serving whatever pose was frozen into the
    cache — the .storage file's write cadence is coarser than the in-memory pose,
    so an unchanged file is the common case while the robot is actually moving."""
    _register(source={"backend": "storage", "live_pose": {"backend": "inmem_pixel_pose", "robot_pixel_attrs": ["x"]}})
    _present(manager, monkeypatch)
    monkeypatch.setattr(msr, "eufy_store_path", lambda *a, **k: "/x/store.json")
    monkeypatch.setattr(msc, "_stat_mtime", lambda p: 999.0)
    monkeypatch.setattr(msr, "load_store_json", lambda p: {"data": {"map_data": {"width": 100, "height": 100}}})
    monkeypatch.setattr(
        msr, "eufy_result_from_store",
        lambda *a, **k: {"present": True, "robot_anchor": None},
    )
    poses = iter([
        {"present": True, "robot_pixel": (10, 10), "dock_pixel": None,
         "robot_heading": None, "trail_pixels": None},
        {"present": True, "robot_pixel": (90, 90), "dock_pixel": None,
         "robot_heading": None, "trail_pixels": None},
    ])
    monkeypatch.setattr(manager.map_source, "_read_inmem_pose", lambda vac, cfg: next(poses))

    r1 = await manager.map_source.async_refresh_map_state_source(
        vacuum_entity_id=_VAC, map_id="6"
    )
    r2 = await manager.map_source.async_refresh_map_state_source(   # same mtime -> cache hit
        vacuum_entity_id=_VAC, map_id="6"
    )

    assert r1["robot_anchor"] is not None
    assert r2["robot_anchor"] is not None
    assert r2["robot_anchor"] != r1["robot_anchor"]


async def test_refresh_storage_version_mismatch_warns(manager, monkeypatch):
    """[MSD-5] a store_version_mismatch result is logged and passed through."""
    _register(source={"backend": "storage", "store_version": 3})
    _present(manager, monkeypatch)
    mismatch = {"present": False, "reason": "store_version_mismatch"}
    monkeypatch.setattr(msr, "eufy_store_path", lambda *a, **k: "/x/store.json")
    monkeypatch.setattr(msc, "_stat_mtime", lambda p: 1.0)
    monkeypatch.setattr(msr, "load_store_json", lambda p: {"data": {}})
    monkeypatch.setattr(
        msr, "eufy_result_from_store", lambda *a, **k: dict(mismatch)
    )

    out = await manager.map_source.async_refresh_map_state_source(
        vacuum_entity_id=_VAC, map_id="6"
    )
    assert out["reason"] == "store_version_mismatch"


async def test_refresh_memory_primary(manager, monkeypatch):
    """[MSD-6] backend=storage + memory block -> memory-primary scan (no .storage read)."""
    _register(source={"backend": "storage", "memory": {"mapdata_attrs": ["_map_data"]}})
    _present(manager, monkeypatch)
    monkeypatch.setattr(msr, "eufy_inmem_candidates", lambda *a, **k: ["cand"])
    monkeypatch.setattr(
        msr, "eufy_mapdata_obj_from_candidates",
        lambda *a, **k: {"present": True, "version": "v1", "obj": object()},
    )
    monkeypatch.setattr(map_source, "mapdata_dict_from_obj", lambda *a, **k: {"width": 100})
    monkeypatch.setattr(
        msr, "eufy_result_from_mapdata",
        lambda *a, **k: {"present": True, "rooms": [{"number": 2}], "src": "memory"},
    )

    def _no_storage(*a, **k):  # pragma: no cover - asserts memory path, not storage
        raise AssertionError("fell through to the .storage read")

    monkeypatch.setattr(msr, "eufy_store_path", _no_storage)

    out = await manager.map_source.async_refresh_map_state_source(
        vacuum_entity_id=_VAC, map_id="6"
    )
    assert out["src"] == "memory" and out["rooms"] == [{"number": 2}]
    # The static scan was cached by content version for re-use.
    assert manager.map_source._mem_rooms_cache[_VAC]["version"] == "v1"


async def test_refresh_memory_miss_falls_back_to_storage(manager, monkeypatch):
    """[MSD-7] in-memory map absent -> falls back to the .storage read."""
    _register(source={"backend": "storage", "memory": {"mapdata_attrs": ["_map_data"]}})
    _present(manager, monkeypatch)
    monkeypatch.setattr(msr, "eufy_inmem_candidates", lambda *a, **k: [])
    monkeypatch.setattr(
        msr, "eufy_mapdata_obj_from_candidates",
        lambda *a, **k: {"present": False, "reason": "no_inmem"},
    )
    # Storage fallback is reached:
    monkeypatch.setattr(msr, "eufy_store_path", lambda *a, **k: "/x/store.json")
    monkeypatch.setattr(msc, "_stat_mtime", lambda p: 5.0)
    monkeypatch.setattr(msr, "load_store_json", lambda p: {"data": {}})
    monkeypatch.setattr(
        msr, "eufy_result_from_store",
        lambda *a, **k: {"present": True, "src": "storage_fallback"},
    )

    out = await manager.map_source.async_refresh_map_state_source(
        vacuum_entity_id=_VAC, map_id="6"
    )
    assert out["src"] == "storage_fallback"


async def test_refresh_memory_version_cache_hit(manager, monkeypatch):
    """[MSD-8] same content version -> reuse the cached scan, never re-convert."""
    _register(source={"backend": "storage", "memory": {"mapdata_attrs": ["_map_data"]}})
    _present(manager, monkeypatch)
    static = {"present": True, "rooms": [{"number": 7}], "src": "cached_scan"}
    manager.map_source._mem_rooms_cache[_VAC] = {
        "version": "v9", "result": static, "map_data": {"width": 1},
    }
    monkeypatch.setattr(msr, "eufy_inmem_candidates", lambda *a, **k: ["cand"])
    monkeypatch.setattr(
        msr, "eufy_mapdata_obj_from_candidates",
        lambda *a, **k: {"present": True, "version": "v9", "obj": object()},
    )

    def _boom(*a, **k):  # pragma: no cover - asserts the scan is reused
        raise AssertionError("re-converted on a version cache hit")

    monkeypatch.setattr(map_source, "mapdata_dict_from_obj", _boom)

    out = await manager.map_source.async_refresh_map_state_source(
        vacuum_entity_id=_VAC, map_id="6"
    )
    assert out["src"] == "cached_scan" and out["rooms"] == [{"number": 7}]


async def test_refresh_memory_convert_none_falls_back(manager, monkeypatch):
    """[MSD-9] convert returns None -> falls back to the .storage read."""
    _register(source={"backend": "storage", "memory": {"mapdata_attrs": ["_map_data"]}})
    _present(manager, monkeypatch)
    monkeypatch.setattr(msr, "eufy_inmem_candidates", lambda *a, **k: ["cand"])
    monkeypatch.setattr(
        msr, "eufy_mapdata_obj_from_candidates",
        lambda *a, **k: {"present": True, "version": "v1", "obj": object()},
    )
    monkeypatch.setattr(map_source, "mapdata_dict_from_obj", lambda *a, **k: None)
    monkeypatch.setattr(msr, "eufy_store_path", lambda *a, **k: "/x/store.json")
    monkeypatch.setattr(msc, "_stat_mtime", lambda p: 5.0)
    monkeypatch.setattr(msr, "load_store_json", lambda p: {"data": {}})
    monkeypatch.setattr(
        msr, "eufy_result_from_store", lambda *a, **k: {"present": True, "src": "fallback"},
    )

    out = await manager.map_source.async_refresh_map_state_source(
        vacuum_entity_id=_VAC, map_id="6"
    )
    assert out["src"] == "fallback"


async def test_refresh_memory_present_false_falls_back(manager, monkeypatch):
    """[MSD-10] no live image -> present=False -> memory sees live_map_absent -> storage."""
    _register(source={"backend": "storage", "memory": {"mapdata_attrs": ["_map_data"]}})
    _present(manager, monkeypatch, image=None)  # gate fails -> present False
    monkeypatch.setattr(msr, "eufy_store_path", lambda *a, **k: "/x/store.json")
    monkeypatch.setattr(msc, "_stat_mtime", lambda p: 5.0)
    monkeypatch.setattr(msr, "load_store_json", lambda p: {"data": {}})
    monkeypatch.setattr(
        msr, "eufy_result_from_store",
        lambda *a, present, **k: {"present": present, "src": "storage"},
    )

    def _boom(*a, **k):  # pragma: no cover - in-memory must not be consulted when absent
        raise AssertionError("read in-memory map despite an absent live image")

    monkeypatch.setattr(msr, "eufy_inmem_candidates", _boom)

    out = await manager.map_source.async_refresh_map_state_source(
        vacuum_entity_id=_VAC, map_id="6"
    )
    assert out["src"] == "storage" and out["present"] is False


async def test_refresh_memory_backend_roborock(manager, monkeypatch):
    """[MSD-11] backend=memory -> Roborock introspect; dispatcher caches the result."""
    _register(source={"backend": "memory"})
    _present(manager, monkeypatch)
    monkeypatch.setattr(msr, "roborock_candidates", lambda *a, **k: ["cand"])
    monkeypatch.setattr(
        msr, "roborock_result_from_candidates",
        lambda c, present: {"present": present, "src": "roborock", "diagnostics": {"x": 1}},
    )

    out = await manager.map_source.async_refresh_map_state_source(
        vacuum_entity_id=_VAC, map_id="m"
    )
    assert out["src"] == "roborock" and out["present"] is True
    cached = manager._map_state_source_cache[_VAC]
    assert cached["map_id"] == "m" and cached["result"] == out


async def test_refresh_unknown_backend(manager, monkeypatch):
    """[MSD-12] an unrecognized backend -> a clear marker, cached."""
    _register(source={"backend": "wat"})
    _present(manager, monkeypatch)
    out = await manager.map_source.async_refresh_map_state_source(
        vacuum_entity_id=_VAC, map_id="6"
    )
    assert out == {"present": False, "reason": "unknown_backend:wat"}
    assert manager._map_state_source_cache[_VAC]["result"] == out


async def test_refresh_backend_raises_degrades(manager, monkeypatch):
    """[MSD-13] a backend that raises -> caught; never propagates out of the pre-warm."""
    _register(source={"backend": "memory"})
    _present(manager, monkeypatch)

    def _raise(*a, **k):
        raise RuntimeError("introspector blew up")

    monkeypatch.setattr(msr, "roborock_candidates", _raise)

    out = await manager.map_source.async_refresh_map_state_source(
        vacuum_entity_id=_VAC, map_id="6"
    )
    assert out == {"present": False, "reason": "refresh_error"}
    assert manager._map_state_source_cache[_VAC]["result"] == out


# ---------------------------------------------------------------------------
# camera_attrs — native current-room HIGHLIGHT injection (declaration-proving gate)
# ---------------------------------------------------------------------------

def _register_native_camera_attrs() -> None:
    """A Dreame-shaped brand: camera_attrs render + a native current-room NAME entity."""
    register_adapter_config(_VAC, {
        "adapter_id": "dreame", "source": "code",
        "entities": {"active_cleaning_target": "sensor.alfred_current_room"},
        "room_attribution": {"engine": "noop_room_attribution",
                             "source": "native_current_room"},
        "map_state_source": {"backend": "camera_attrs"},
    })


async def test_refresh_camera_attrs_injects_native_current_room(manager, monkeypatch):
    """[MSD-14] THE GATE. A native_current_room brand whose decoded map carries NO current_room
    (vacuum_room null) gets it filled from the NAME entity, so the card's current-room highlight
    finally has an id to draw. Drop the coordinator injection (or let the resolver miss) and
    current_room stays absent -> the highlight goes dark again, which is exactly the drift this
    proves against: two brands fill current_room from their own decode, this brand could not."""
    _register_native_camera_attrs()
    _present(manager, monkeypatch)
    manager.hass.states.async_set("sensor.alfred_current_room", "Kitchen")
    monkeypatch.setattr(
        manager, "get_managed_rooms",
        lambda **k: {"rooms": {3: {"room_id": 3, "name": "Kitchen"}}},
    )
    # decoded-map render is PRESENT but carries no current_room (Dreame's vacuum_room is null)
    monkeypatch.setattr(
        msr, "dreame_mapdata_candidates",
        lambda *a, **k: {"present": True, "map_data": object()},
    )
    monkeypatch.setattr(
        msr, "dreame_render_from_mapdata",
        lambda *a, **k: {"present": True, "backend": "camera_attrs",
                         "rooms": [{"number": 3, "name": "Kitchen"}]},
    )

    out = await manager.map_source.async_refresh_map_state_source(
        vacuum_entity_id=_VAC, map_id="6"
    )
    assert out["current_room"] == 3


async def test_refresh_camera_attrs_transit_leaves_current_room_absent(manager, monkeypatch):
    """[MSD-15] When the NAME entity names no managed room (a transit tick, or the dock room
    that isn't a cleanable segment), the resolver returns None and current_room is NOT set —
    the highlight shows nothing rather than a wrong room. BITE: name a managed room instead and
    current_room appears (MSD-14), so this is not vacuously green."""
    _register_native_camera_attrs()
    _present(manager, monkeypatch)
    manager.hass.states.async_set("sensor.alfred_current_room", "Garage")  # no such room
    monkeypatch.setattr(
        manager, "get_managed_rooms",
        lambda **k: {"rooms": {3: {"room_id": 3, "name": "Kitchen"}}},
    )
    monkeypatch.setattr(
        msr, "dreame_mapdata_candidates",
        lambda *a, **k: {"present": True, "map_data": object()},
    )
    monkeypatch.setattr(
        msr, "dreame_render_from_mapdata",
        lambda *a, **k: {"present": True, "backend": "camera_attrs", "rooms": []},
    )

    out = await manager.map_source.async_refresh_map_state_source(
        vacuum_entity_id=_VAC, map_id="6"
    )
    assert out.get("current_room") is None


# ---------------------------------------------------------------------------
# get_live_mapdata_obj — zone-dispatch object locator
# ---------------------------------------------------------------------------

def test_get_live_mapdata_obj_not_configured(manager):
    """[GLM-1] no map_state_source -> None (caller must refuse to dispatch)."""
    _register(source=None)
    assert manager.map_source.get_live_mapdata_obj(vacuum_entity_id=_VAC, map_id="6") is None


def test_get_live_mapdata_obj_memory_backend(manager, monkeypatch):
    """[GLM-2] backend=memory -> the first non-None MapData object from candidates."""
    _register(source={"backend": "memory"})
    monkeypatch.setattr(manager, "_resolve_live_map_image_entity", lambda **k: "camera.x")
    md = object()
    monkeypatch.setattr(msr, "roborock_candidates", lambda *a, **k: [("h", "p", "root")])
    monkeypatch.setattr(msr, "find_mapdata", lambda root: (md, "path"))

    assert manager.map_source.get_live_mapdata_obj(vacuum_entity_id=_VAC, map_id="6") is md


def test_get_live_mapdata_obj_storage_memory(manager, monkeypatch):
    """[GLM-3] backend=storage + memory -> object from the in-memory candidates."""
    _register(source={"backend": "storage", "memory": {"mapdata_attrs": ["_map_data"]}})
    obj = object()
    monkeypatch.setattr(msr, "eufy_inmem_candidates", lambda *a, **k: ["cand"])
    monkeypatch.setattr(
        msr, "eufy_mapdata_obj_from_candidates",
        lambda *a, **k: {"present": True, "obj": obj},
    )
    assert manager.map_source.get_live_mapdata_obj(vacuum_entity_id=_VAC, map_id="6") is obj


def test_get_live_mapdata_obj_raises_returns_none(manager, monkeypatch):
    """[GLM-4] an introspector that raises -> None (never breaks dispatch)."""
    _register(source={"backend": "memory"})
    monkeypatch.setattr(manager, "_resolve_live_map_image_entity", lambda **k: "camera.x")

    def _raise(*a, **k):
        raise RuntimeError("boom")

    monkeypatch.setattr(msr, "roborock_candidates", _raise)
    assert manager.map_source.get_live_mapdata_obj(vacuum_entity_id=_VAC, map_id="6") is None


# ---------------------------------------------------------------------------
# async_get_map_render_data — the card's own-render fetch
# ---------------------------------------------------------------------------

async def test_render_data_not_configured(manager):
    """[RND-1] no map_render block -> not_configured."""
    _register(source={"backend": "storage"})  # render absent
    out = await manager.map_source.async_get_map_render_data(vacuum_entity_id=_VAC)
    assert out == {"present": False, "reason": "not_configured"}


async def test_render_data_unknown_format(manager):
    """[RND-2] a format the core can't decode -> unknown_format."""
    _register(source={"backend": "storage"}, render={"format": "mystery_v9"})
    out = await manager.map_source.async_get_map_render_data(vacuum_entity_id=_VAC)
    assert out == {"present": False, "reason": "unknown_format:mystery_v9"}


async def test_render_data_memory_primary(manager, monkeypatch):
    """[RND-3] memory-primary -> render data from the fresh in-memory map (no file read)."""
    _register(
        source={"backend": "storage", "memory": {"mapdata_attrs": ["_map_data"]}},
        render={"format": "room_pixels_v1"},
    )
    monkeypatch.setattr(msr, "eufy_inmem_candidates", lambda *a, **k: ["cand"])
    monkeypatch.setattr(
        msr, "eufy_mapdata_from_candidates",
        lambda *a, **k: {"present": True, "map_data": {"width": 8}},
    )
    monkeypatch.setattr(
        map_source, "render_data_from_storage",
        lambda md: {"present": True, "src": "memory", "width": md["width"]},
    )

    def _boom(*a, **k):  # pragma: no cover - asserts no .storage read
        raise AssertionError("read .storage despite a present in-memory map")

    monkeypatch.setattr(msr, "eufy_store_path", _boom)

    out = await manager.map_source.async_get_map_render_data(vacuum_entity_id=_VAC)
    assert out == {"present": True, "src": "memory", "width": 8}


async def test_render_data_storage_fallback(manager, monkeypatch):
    """[RND-4] in-memory absent -> the .storage render-data read."""
    _register(
        source={"backend": "storage", "memory": {"mapdata_attrs": ["_map_data"]}},
        render={"format": "room_pixels_v1"},
    )
    monkeypatch.setattr(msr, "eufy_inmem_candidates", lambda *a, **k: [])
    monkeypatch.setattr(
        msr, "eufy_mapdata_from_candidates", lambda *a, **k: {"present": False},
    )
    monkeypatch.setattr(msr, "eufy_store_path", lambda *a, **k: "/x/store.json")
    monkeypatch.setattr(msr, "load_store_json", lambda p: {"data": {}})
    monkeypatch.setattr(
        msr, "eufy_render_data_from_store",
        lambda *a, **k: {"present": True, "src": "storage"},
    )

    out = await manager.map_source.async_get_map_render_data(vacuum_entity_id=_VAC)
    assert out == {"present": True, "src": "storage"}


async def test_render_data_storage_no_device(manager, monkeypatch):
    """[RND-5] storage path with no device -> no_device."""
    _register(
        source={"backend": "storage"},  # no memory block -> straight to storage
        render={"format": "room_pixels_v1"},
    )
    monkeypatch.setattr(msr, "eufy_store_path", lambda *a, **k: "")
    out = await manager.map_source.async_get_map_render_data(vacuum_entity_id=_VAC)
    assert out == {"present": False, "reason": "no_device"}


async def test_render_data_legacy_format_key(manager, monkeypatch):
    """[RND-5b] dual-accept: a stored config with the pre-rename "eufy_room_pixels_v1"
    format still PASSES the gate (reaches the storage path -> no_device), rather than
    being rejected as unknown_format. Bites if the coordinator drops the legacy key."""
    _register(
        source={"backend": "storage"},
        render={"format": "eufy_room_pixels_v1"},  # legacy key — remove after one release
    )
    monkeypatch.setattr(msr, "eufy_store_path", lambda *a, **k: "")
    out = await manager.map_source.async_get_map_render_data(vacuum_entity_id=_VAC)
    assert out == {"present": False, "reason": "no_device"}


# ---------------------------------------------------------------------------
# _read_inmem_pose / _load_live_pose_geom — the live-pose read layer
# ---------------------------------------------------------------------------

def test_read_inmem_pose_returns_pose(manager, monkeypatch):
    """[RIP-1] locates candidates and returns the parser's pose verbatim."""
    pose = {"present": True, "robot_pixel": [1, 2], "diagnostics": {"pose_at": "x"}}
    monkeypatch.setattr(msr, "eufy_inmem_candidates", lambda *a, **k: ["cand"])
    monkeypatch.setattr(msr, "eufy_live_pose_from_candidates", lambda *a, **k: dict(pose))
    out = manager.map_source._read_inmem_pose(_VAC, {"robot_pixel_attrs": ["robot_pixel"]})
    assert out == pose


async def test_load_live_pose_geom_reads_and_caches(manager, monkeypatch):
    """[LPG-1] full read: the store's map_data is extracted and cached by mtime."""
    monkeypatch.setattr(msr, "eufy_store_path", lambda *a, **k: "/x/store.json")
    monkeypatch.setattr(msc, "_stat_mtime", lambda p: 7.0)
    monkeypatch.setattr(
        msr, "load_store_json", lambda p: {"data": {"map_data": {"width": 50}}}
    )
    out = await manager.map_source._load_live_pose_geom(_VAC, {"backend": "storage"})
    assert out == {"width": 50}
    assert manager.map_source._live_pose_geom_cache[_VAC] == {
        "mtime": 7.0, "map_data": {"width": 50},
    }


async def test_load_live_pose_geom_cache_hit(manager, monkeypatch):
    """[LPG-2] unchanged mtime -> the cached map_data is reused, store not re-read."""
    manager.map_source._live_pose_geom_cache[_VAC] = {
        "mtime": 9.0, "map_data": {"cached": True},
    }
    monkeypatch.setattr(msr, "eufy_store_path", lambda *a, **k: "/x/store.json")
    monkeypatch.setattr(msc, "_stat_mtime", lambda p: 9.0)

    def _boom(*a, **k):  # pragma: no cover - asserts no re-read on a geom cache hit
        raise AssertionError("load_store_json called on a geom cache hit")

    monkeypatch.setattr(msr, "load_store_json", _boom)
    out = await manager.map_source._load_live_pose_geom(_VAC, {"backend": "storage"})
    assert out == {"cached": True}


async def test_load_live_pose_geom_no_map_data(manager, monkeypatch):
    """[LPG-3] a store JSON without a map_data dict -> None."""
    monkeypatch.setattr(msr, "eufy_store_path", lambda *a, **k: "/x/store.json")
    monkeypatch.setattr(msc, "_stat_mtime", lambda p: 1.0)
    monkeypatch.setattr(msr, "load_store_json", lambda p: {"data": {}})
    out = await manager.map_source._load_live_pose_geom(_VAC, {"backend": "storage"})
    assert out is None


# ---------------------------------------------------------------------------
# _commit_result — last-known-good map retention (hold a present map through a
# TRANSIENT source dropout, e.g. a Roborock cloud map going unavailable on idle)
# ---------------------------------------------------------------------------

_PRESENT = {"present": True, "backend": "memory", "rooms": [{"number": 1}]}
_ABSENT = {"present": False, "reason": "no_parsed_map"}


def test_commit_result_holds_last_good(manager):
    """[LKG-1] a transient-absent result does NOT drop a present map for the same map_id;
    the last-good is kept and stamped stale."""
    co = manager.map_source
    co._commit_result(_VAC, "6", dict(_PRESENT))
    out = co._commit_result(_VAC, "6", dict(_ABSENT))

    assert out["present"] is True and out["rooms"] == [{"number": 1}]     # held, not dropped
    assert out["stale"] is True and out["stale_reason"] == "no_parsed_map"
    assert isinstance(out["stale_since"], float)
    assert manager._map_state_source_cache[_VAC]["result"]["stale"] is True


def test_commit_result_replaced_by_new_present(manager):
    """[LKG-2] a genuinely NEW present result always replaces a held map (stale cleared)."""
    co = manager.map_source
    co._commit_result(_VAC, "6", dict(_PRESENT))
    co._commit_result(_VAC, "6", dict(_ABSENT))                      # holds -> stale
    fresh = {"present": True, "backend": "memory", "rooms": [{"number": 2}]}
    out = co._commit_result(_VAC, "6", dict(fresh))

    assert out["rooms"] == [{"number": 2}] and "stale" not in out
    assert manager._map_state_source_cache[_VAC]["result"] == fresh


def test_commit_result_different_map_not_held(manager):
    """[LKG-3] the sticky rule is map-scoped: an absent read for a DIFFERENT map_id never
    serves map 6's geometry -> the absent marker is written."""
    co = manager.map_source
    co._commit_result(_VAC, "6", dict(_PRESENT))
    out = co._commit_result(_VAC, "7", dict(_ABSENT))               # different map

    assert out == _ABSENT
    cached = manager._map_state_source_cache[_VAC]
    assert cached["map_id"] == "7" and cached["result"] == _ABSENT


def test_commit_result_hard_clear_not_held(manager):
    """[LKG-4] a STRUCTURAL absent reason (the live-map entity removed) clears the held map
    rather than pinning it."""
    co = manager.map_source
    co._commit_result(_VAC, "6", dict(_PRESENT))
    out = co._commit_result(_VAC, "6", {"present": False, "reason": "live_map_absent"})

    assert out == {"present": False, "reason": "live_map_absent"}
    assert manager._map_state_source_cache[_VAC]["result"]["present"] is False


def test_commit_result_ttl_expiry(manager):
    """[LKG-5] a map held past the TTL ages out -> the next absent read clears it."""
    co = manager.map_source
    old = time.time() - msc._STALE_MAP_TTL_SECONDS - 10
    manager._map_state_source_cache[_VAC] = {
        "mtime": None, "map_id": "6",
        "result": {"present": True, "rooms": [{"number": 1}],
                   "stale": True, "stale_since": old},
    }
    out = co._commit_result(_VAC, "6", dict(_ABSENT))

    assert out == _ABSENT                                            # aged out — no longer held
    assert manager._map_state_source_cache[_VAC]["result"] == _ABSENT


def test_commit_result_stale_since_set_once(manager):
    """[LKG-6] stale_since is stamped once, so 'held for N min' + the TTL stay accurate
    across repeated holds."""
    co = manager.map_source
    co._commit_result(_VAC, "6", dict(_PRESENT))
    first = co._commit_result(_VAC, "6", dict(_ABSENT))
    since1 = first["stale_since"]
    second = co._commit_result(_VAC, "6", {"present": False, "reason": "no_room_geometry"})

    assert second["stale_since"] == since1                          # reused, not reset
    assert second["stale_reason"] == "no_room_geometry"


def test_commit_result_no_prior_present(manager):
    """[LKG-7] with no prior present map there is nothing to hold -> the absent marker is
    written as-is."""
    co = manager.map_source
    out = co._commit_result(_VAC, "6", dict(_ABSENT))
    assert out == _ABSENT
    assert manager._map_state_source_cache[_VAC]["result"] == _ABSENT


def test_commit_result_hold_nulls_moving_fields(manager):
    """[LKG-9] RP-027/RF-10: a held result keeps present:True + its frozen STATICS for
    display (rooms unchanged), but nulls the MOVING attribution fields — a docked/idle
    robot must not keep attributing to wherever it was last seen for the whole hold
    window just because nothing downstream reads the stale flag."""
    co = manager.map_source
    live = {
        "present": True, "backend": "memory", "rooms": [{"number": 1}],
        "current_room": "Kitchen", "robot_anchor": [0.5, 0.5],
        "path": [[0.1, 0.1], [0.2, 0.2]],
    }
    co._commit_result(_VAC, "6", dict(live))
    held = co._commit_result(_VAC, "6", dict(_ABSENT))

    assert held["present"] is True and held["rooms"] == [{"number": 1}]  # display surface intact
    assert held["current_room"] is None
    assert held["robot_anchor"] is None
    assert held["path"] == []
    assert held["held_static"] is True


async def test_refresh_holds_roborock_map_on_idle_drop(manager, monkeypatch):
    """[LKG-8] end-to-end: a Roborock memory read that goes present -> no_parsed_map (the
    'Ivy idles and the cloud map entity drops' case) serves the HELD map, not empty."""
    _register(source={"backend": "memory"})
    _present(manager, monkeypatch)
    monkeypatch.setattr(msr, "roborock_candidates", lambda *a, **k: ["cand"])

    monkeypatch.setattr(                                             # first read: map present
        msr, "roborock_result_from_candidates",
        lambda c, present: {"present": True, "src": "roborock", "rooms": [{"number": 3}]},
    )
    await manager.map_source.async_refresh_map_state_source(vacuum_entity_id=_VAC, map_id="m")

    monkeypatch.setattr(                                             # Ivy idles: MapData gone
        msr, "roborock_result_from_candidates",
        lambda c, present: {"present": False, "reason": "no_parsed_map"},
    )
    out = await manager.map_source.async_refresh_map_state_source(
        vacuum_entity_id=_VAC, map_id="m"
    )

    assert out["present"] is True and out["rooms"] == [{"number": 3}]   # held through the drop
    assert out["stale"] is True and out["stale_reason"] == "no_parsed_map"


async def test_render_data_roborock_dispatches(manager, monkeypatch):
    """[RND-6] map_render.format roborock_raw_map_v1 dispatches to the raw-map render bridge,
    with room names sourced from the manager's stored rooms."""
    _register(
        source={"backend": "memory", "hass_data_domain": "roborock"},
        render={"format": "roborock_raw_map_v1"},
    )
    manager.data.setdefault("maps", {})[_VAC] = {
        "1": {"rooms": {"7": {"room_id": 7, "name": "Den"}}}
    }
    seen: dict = {}

    def _fake_bridge(candidates, room_names):
        seen["room_names"] = room_names
        return {"present": True, "format": "room_pixels_v1", "room_pixels": "x"}

    monkeypatch.setattr(msr, "roborock_candidates", lambda *a, **k: ["cand"])
    monkeypatch.setattr(msr, "roborock_render_data_from_candidates", _fake_bridge)

    out = await manager.map_source.async_get_map_render_data(vacuum_entity_id=_VAC)
    assert out["present"] is True and out["format"] == "room_pixels_v1"
    assert seen["room_names"] == {"7": "Den"}     # sourced from the manager's rooms


# ---------------------------------------------------------------------------
# [LMI-1] — [LMI-4]  the live-map camera override is PER MAP
#
# `_resolve_live_map_image_entity` TAKES a map_id and the override ignored it: one
# per-vacuum value, checked first and unconditionally, served every map. On a multi-map
# vacuum that is a wrong backdrop, not a preference — and the user who found it had been
# re-pointing the override by hand before each import, which is the bug's shape handed
# back to him as a workaround.
#
# The per-vacuum value is KEPT as the fallback for maps with no entry of their own, so
# this is additive: no existing install changes and nothing migrates.
# ---------------------------------------------------------------------------

def _vac_record(manager) -> dict:
    return manager.data.setdefault("vacuums", {}).setdefault(_VAC, {})


def _register_pattern() -> None:
    register_adapter_config(_VAC, {
        "adapter_id": "eufy", "source": "code", "entities": {},
        "mapping": {"live_map_image_entity_pattern": "image.{object_id}_{map_slug}"},
    })


def test_lmi_1_a_per_map_override_wins_for_its_own_map(hass, manager):
    """[LMI-1] THE RED INPUT."""
    _register_pattern()
    rec = _vac_record(manager)
    rec["live_map_image_entity"] = "camera.pinned_everywhere"
    rec["live_map_image_entity_by_map"] = {"Upstairs": "camera.upstairs"}
    hass.states.async_set("camera.pinned_everywhere", "idle")
    hass.states.async_set("camera.upstairs", "idle")

    got = manager._resolve_live_map_image_entity(
        vacuum_entity_id=_VAC, map_id="Upstairs"
    )
    assert got == "camera.upstairs", (
        "a camera chosen for THIS map must beat the per-vacuum one"
    )


def test_lmi_2_the_per_vacuum_override_still_serves_maps_without_one(hass, manager):
    """[LMI-2] THE NO-REGRESSION PIN, and the reason this change is additive. Every
    install that has an override today has only the per-vacuum one; it must keep
    working exactly as before for any map that has no entry of its own."""
    _register_pattern()
    rec = _vac_record(manager)
    rec["live_map_image_entity"] = "camera.pinned_everywhere"
    rec["live_map_image_entity_by_map"] = {"Upstairs": "camera.upstairs"}
    hass.states.async_set("camera.pinned_everywhere", "idle")
    hass.states.async_set("camera.upstairs", "idle")

    got = manager._resolve_live_map_image_entity(
        vacuum_entity_id=_VAC, map_id="Downstairs"
    )
    assert got == "camera.pinned_everywhere", (
        "choosing a camera for one floor must not blank another"
    )


def test_lmi_3_with_no_per_map_entries_nothing_changes(hass, manager):
    """[LMI-3] The pure-legacy install: no per-map dict at all. This is what every
    existing user has, and it must behave exactly as it did."""
    _register_pattern()
    rec = _vac_record(manager)
    rec["live_map_image_entity"] = "camera.pinned_everywhere"
    rec.pop("live_map_image_entity_by_map", None)
    hass.states.async_set("camera.pinned_everywhere", "idle")

    for map_id in ("Upstairs", "Downstairs", "6"):
        assert manager._resolve_live_map_image_entity(
            vacuum_entity_id=_VAC, map_id=map_id
        ) == "camera.pinned_everywhere"


def test_lmi_4_a_per_map_entry_pointing_at_nothing_falls_through(hass, manager):
    """[LMI-4] An entry whose camera has been deleted or renamed must not pin a dead
    id — it falls through to the per-vacuum value, the same existence bar the override
    has always been held to."""
    _register_pattern()
    rec = _vac_record(manager)
    rec["live_map_image_entity"] = "camera.pinned_everywhere"
    rec["live_map_image_entity_by_map"] = {"Upstairs": "camera.deleted_last_week"}
    hass.states.async_set("camera.pinned_everywhere", "idle")

    got = manager._resolve_live_map_image_entity(
        vacuum_entity_id=_VAC, map_id="Upstairs"
    )
    assert got == "camera.pinned_everywhere", "a dead per-map entry must not win"


# ---------------------------------------------------------------------------
# [GLM-5..6] get_live_mapdata_obj -- the arms zone dispatch depends on
#
# "Returns the object, or None when no live map is available -- the caller MUST
# then refuse to dispatch." Every existing caller of this method mocks it, so the
# dispatch decision has been tested and the thing it decides on has not.
# ---------------------------------------------------------------------------

def test_glm5_camera_attrs_yields_the_decoded_mapdata_or_None(manager, monkeypatch):
    """[GLM-5] The Dreame arm: the decoded MapData reached via the vacuum entity.

    Unlike the other two backends there is no live-image entity involved -- the
    MapData lives on the base integration's coordinator device, which is the
    render's own source. `.segments` + `.dimensions` is all the go-to / zone affine
    needs, so no pose is resolved here.

    BOTH OUTCOMES, because a method whose contract is "object or None" is only
    half-tested by either alone, and the None is the half that stops a dispatch:
    a zone sent against a map we could not read goes to the wrong coordinates.
    """
    _register(source={"backend": "camera_attrs"})
    md = object()

    monkeypatch.setattr(
        msr, "dreame_mapdata_candidates",
        lambda *a, **k: {"present": True, "map_data": md},
    )
    assert manager.map_source.get_live_mapdata_obj(
        vacuum_entity_id=_VAC, map_id="6"
    ) is md

    monkeypatch.setattr(
        msr, "dreame_mapdata_candidates",
        lambda *a, **k: {"present": False, "reason": "no_coordinator"},
    )
    assert manager.map_source.get_live_mapdata_obj(
        vacuum_entity_id=_VAC, map_id="6"
    ) is None, "an absent Dreame map must refuse, not return a half-built object"


def test_glm6_a_candidate_with_no_mapdata_is_stepped_over_not_fatal(
    manager, monkeypatch
):
    """[GLM-6] The memory arm walks several roots, and the early ones can be empty.

    `_roborock_candidates` returns every plausible root for this vacuum; some hold
    no MapData at all (a coordinator mid-setup, a sibling device). The loop must
    keep going rather than take the first answer, which here is None.

    RED IF THE `md is not None` CHECK GOES: the first root's None is returned and
    zone dispatch refuses on a vacuum whose map is present on the very next
    candidate. The ORDER is the test -- a single good candidate would pass against
    a loop that returns on the first iteration whatever it holds.
    """
    _register(source={"backend": "memory"})
    monkeypatch.setattr(manager, "_resolve_live_map_image_entity", lambda **k: "camera.x")
    md = object()
    seen: list[str] = []

    monkeypatch.setattr(
        msr, "roborock_candidates",
        lambda *a, **k: [("h", "p", "empty_root"), ("h", "p", "good_root")],
    )

    def _find(root):
        seen.append(root)
        return (md, "path") if root == "good_root" else (None, None)

    monkeypatch.setattr(msr, "find_mapdata", _find)

    assert manager.map_source.get_live_mapdata_obj(
        vacuum_entity_id=_VAC, map_id="6"
    ) is md
    assert seen == ["empty_root", "good_root"], (
        "the walk stopped early or skipped a root: %r" % (seen,)
    )


# ---------------------------------------------------------------------------
# [MDD-1..3] async_get_map_data_dict -- the raster every pure reader consumes
# ---------------------------------------------------------------------------

async def test_mdd1_a_non_raster_backend_has_no_map_data_dict(manager, monkeypatch):
    """[MDD-1] Roborock's memory backend carries no per-pixel room mask.

    The dict this returns feeds `rooms_from_room_pixels`, `current_room_for_pixel`
    and `zone_membership` -- all of which read a room_pixels raster. The Roborock
    memory backend has no such thing, so None is the correct answer and not a
    failure. Returning anything else would have those readers interpret a map of
    the wrong shape.

    ⚠ THE STORE READ IS MADE TO SUCCEED, and that is the whole fixture. Written
    without it the guard had NO red: with no store path the read failed anyway and
    the catch-all answered None, which is the guarded answer too. A reader that
    returns a raster for any path makes the refusal visible -- unguarded, a
    Roborock is handed a Eufy raster and the pure readers interpret a map of the
    wrong shape instead of being told there is none.
    """
    monkeypatch.setattr(msr, "eufy_store_path", lambda *a, **k: "/tmp/store.json")
    monkeypatch.setattr(
        msr, "load_store_json",
        lambda path: {"data": {"map_data": {"room_pixels": "AAAA"}}},
    )

    _register(source={"backend": "memory"})
    assert await manager.map_source.async_get_map_data_dict(
        vacuum_entity_id=_VAC
    ) is None, (
        "a Roborock memory backend was handed a Eufy raster; the pure readers "
        "would parse a map of the wrong shape as though it were this vacuum's"
    )

    _register(source=None)
    assert await manager.map_source.async_get_map_data_dict(
        vacuum_entity_id=_VAC
    ) is None, "a vacuum with no map_state_source block answered with a raster"


async def test_mdd2_memory_is_primary_and_storage_is_the_fallback(
    manager, monkeypatch
):
    """[MDD-2] Memory-PRIMARY with an off-loop .storage fallback, in that order.

    The in-memory `_map_data` is the same dict shape and FRESHER than the file, so
    it wins when present. The file read goes through an executor because it is
    blocking, and it only happens when memory has nothing.

    THE EXECUTOR CALL IS COUNTED, not just the returned value: both paths can
    return an equivalent dict, so the count is what proves the precedence. A
    memory hit that still read the file would be a blocking read on every call for
    a value it already had.
    """
    _register(source={"backend": "storage", "memory": {"mapdata_attrs": ["_map_data"]}})
    monkeypatch.setattr(
        manager.map_source, "_inmem_candidates", lambda *a, **k: [("h", "p", "root")]
    )
    reads: list[str] = []
    monkeypatch.setattr(msr, "eufy_store_path", lambda *a, **k: "/tmp/store.json")
    monkeypatch.setattr(
        msr, "load_store_json",
        lambda path: reads.append(path) or {"data": {"map_data": {"from": "file"}}},
    )

    # memory present -> used, and the file is never touched
    monkeypatch.setattr(
        msr, "eufy_mapdata_from_candidates",
        lambda *a, **k: {"present": True, "map_data": {"from": "memory"}},
    )
    assert await manager.map_source.async_get_map_data_dict(
        vacuum_entity_id=_VAC
    ) == {"from": "memory"}
    assert reads == [], "the memory hit still read the store file: %r" % (reads,)

    # memory absent -> the file
    monkeypatch.setattr(
        msr, "eufy_mapdata_from_candidates",
        lambda *a, **k: {"present": False, "reason": "no_candidates"},
    )
    assert await manager.map_source.async_get_map_data_dict(
        vacuum_entity_id=_VAC
    ) == {"from": "file"}
    assert reads == ["/tmp/store.json"]


async def test_mdd3_every_unreadable_shape_degrades_to_None(manager, monkeypatch):
    """[MDD-3] "Never raises" -- and each failure answers None, not a partial dict.

    Four shapes, all of which a real install produces: no store path at all (an old
    install with no map yet), a store whose JSON has no map_data, a map_data that
    is not a dict, and a reader that raises outright.

    Returning a partial or empty dict instead of None is the dangerous failure:
    `rooms_from_room_pixels` on `{}` yields no rooms, which reads as "this map has
    no rooms" rather than "we could not read this map".
    """
    _register(source={"backend": "storage"})

    # THE READER IS MOCKED TO SUCCEED FOR ANY PATH, including None. Without that,
    # the no-path case proved nothing: the real reader raised on `None` and the
    # catch-all answered None, which is the guarded answer too, so the refusal had
    # no red of its own. Measured -- that ablation came back DEAD.
    monkeypatch.setattr(
        msr, "load_store_json", lambda path: {"data": {"map_data": {"any": "thing"}}}
    )
    monkeypatch.setattr(msr, "eufy_store_path", lambda *a, **k: None)
    assert await manager.map_source.async_get_map_data_dict(
        vacuum_entity_id=_VAC
    ) is None, (
        "a vacuum with no store path still produced a raster -- read from where?"
    )

    monkeypatch.setattr(msr, "eufy_store_path", lambda *a, **k: "/tmp/s.json")
    monkeypatch.setattr(msr, "load_store_json", lambda path: {"data": {}})
    assert await manager.map_source.async_get_map_data_dict(
        vacuum_entity_id=_VAC
    ) is None, "store with no map_data"

    monkeypatch.setattr(
        msr, "load_store_json", lambda path: {"data": {"map_data": "not-a-dict"}}
    )
    assert await manager.map_source.async_get_map_data_dict(
        vacuum_entity_id=_VAC
    ) is None, "map_data that is not a dict"

    def _boom(path):
        raise RuntimeError("the store file is a directory")

    monkeypatch.setattr(msr, "load_store_json", _boom)
    assert await manager.map_source.async_get_map_data_dict(
        vacuum_entity_id=_VAC
    ) is None, "a raising reader escaped the accessor"


# ---------------------------------------------------------------------------
# [RRN-1] the render's room labels -- cosmetic, and therefore never fatal
# ---------------------------------------------------------------------------

def test_rrn1_torn_map_storage_costs_labels_not_the_render(manager, monkeypatch):
    """[RRN-1] "Best-effort: {} on any missing piece; never raises."

    These labels are what the render raster maps its resolved room ids onto. They
    are cosmetic -- an unnamed room still renders -- so a torn storage bucket must
    cost the LABEL and nothing else. Raising here would take down the whole render
    for a map whose pixels are perfectly fine.

    A GOOD ROOM SITS BESIDE EVERY TORN ONE. Three defects in one payload (a bucket
    that is not a dict, a room that is not a dict, a room with no name) and the
    readable room still comes back -- without that, a builder that gave up on the
    first defect would pass every "the torn one is absent" assertion.
    """
    manager.data["maps"] = {_VAC: {
        "6": "not-a-dict",
        "7": {"rooms": {
            "1": {"room_id": 1, "name": "Kitchen"},
            "2": "not-a-dict",
            "3": {"room_id": 3},             # no name
            "4": {"name": "No id"},          # no room_id
        }},
    }}

    out = manager.map_source._roborock_render_room_names(_VAC)

    assert out == {"1": "Kitchen"}, (
        "expected only the one readable room, got %r" % (out,)
    )


def test_rrn2_an_unreadable_store_degrades_to_no_labels(manager, monkeypatch):
    """[RRN-2] The catch-all, which is the promise "never raises" rests on.

    `manager.data` is a plain dict here, so the only way to make the walk raise is
    to put something in its place that does -- which is what a storage object
    mid-reload, or a data attribute replaced by a coroutine, looks like from here.
    """
    class _Hostile:
        def get(self, *a, **k):
            raise RuntimeError("storage is being reloaded")

    monkeypatch.setattr(manager, "data", _Hostile(), raising=False)

    assert manager.map_source._roborock_render_room_names(_VAC) == {}, (
        "a raising store took the render down with it; the labels are cosmetic "
        "and the pixels were fine"
    )


# ---------------------------------------------------------------------------
# [MSC-1] the module's own stat helper
# ---------------------------------------------------------------------------

def test_msc1_stat_mtime_answers_None_for_a_file_that_is_not_there(tmp_path):
    """[MSC-1] The mtime cache's input, and the whole cache turns on it.

    `_load_live_pose_geom` re-reads only when the mtime MOVES, so this answering
    None for a missing file is what makes "no file yet" distinguishable from "the
    file has not changed". An exception here instead would propagate out of a
    pre-warm that runs on every refresh tick.

    The present-file arm is asserted against `os.stat` rather than a literal,
    because a hard-coded timestamp would be a different test every time it ran.
    """
    import os

    real = tmp_path / "store.json"
    real.write_text("{}", encoding="utf-8")

    assert msc._stat_mtime(str(real)) == os.stat(str(real)).st_mtime
    assert msc._stat_mtime(str(tmp_path / "never_written.json")) is None
    assert msc._stat_mtime(str(tmp_path)) is not None, (
        "a directory stats fine and must not be confused with a missing path"
    )


async def test_rnd7_the_dreame_render_builds_room_pixels_from_the_decoded_mapdata(
    manager, monkeypatch
):
    """[RND-7] The third brand's path to the SAME shared frontend decode.

    Eufy reads its raster from .storage and Roborock from an in-memory parser;
    Dreame's comes from the base integration's decoded MapData (a pixel_type grid)
    reached via the PUBLIC `coordinator.device`. All three end at `room_pixels_v1`,
    which is the point -- the card has one decoder, not three.

    THREE OUTCOMES, because two of them are absent markers that must not be
    confused:

      MapData present and convertible  -> the render data
      MapData present, conversion empty -> absent, and the reason survives
      MapData absent                    -> absent, with the candidate's own reason

    The middle one is the subtle one: `dreame_render_data_from_mapdata` can return
    a falsy result for a grid it cannot use, and the code falls through to the same
    absent marker rather than returning an empty render. A card handed `{}` as
    render data draws an empty map, which looks like a vacuum that has mapped
    nothing rather than a read that did not work.
    """
    _register(
        source={"backend": "camera_attrs"},
        render={"format": "room_pixels_v1"},
    )
    md = {"pixel_type": "grid"}

    monkeypatch.setattr(
        msr, "dreame_mapdata_candidates",
        lambda *a, **k: {"present": True, "map_data": md},
    )
    monkeypatch.setattr(
        msr, "dreame_render_data_from_mapdata",
        lambda m: {"present": True, "rooms": [1, 2], "from": m},
    )
    out = await manager.map_source.async_get_map_render_data(
        vacuum_entity_id=_VAC
    )
    assert out.get("present") is True and out.get("from") is md

    # present, but the grid yields nothing usable
    monkeypatch.setattr(msr, "dreame_render_data_from_mapdata", lambda m: {})
    out = await manager.map_source.async_get_map_render_data(
        vacuum_entity_id=_VAC
    )
    assert out.get("present") is False, (
        "an unusable grid produced a render payload; the card would draw an empty "
        "map and show it as a vacuum that has mapped nothing"
    )
    assert out.get("reason") == "no_mapdata"

    # no MapData at all -- the candidate's own reason has to survive
    monkeypatch.setattr(
        msr, "dreame_mapdata_candidates",
        lambda *a, **k: {"present": False, "reason": "coordinator_not_ready"},
    )
    out = await manager.map_source.async_get_map_render_data(
        vacuum_entity_id=_VAC
    )
    assert out == {"present": False, "reason": "coordinator_not_ready"}, (
        "the absent marker lost the reason, which is the only thing telling a user "
        "whether to wait or to check their setup: %r" % (out,)
    )
