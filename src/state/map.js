// Card-local state for the map view: zoom/pan transform, segment selection, segment↔room associations,
// dot anchor positions, robot-position room detection, and animal companion settings.

import { mascotFacingSign, commitFacing } from "./mascot-facing.js";
import { accumulateTrail } from "./live-trail.js";
import { normalizeFit } from "../textures/floor-fit.js";

// Smallest slice of the scaled map content (in container px) that must stay
// inside the viewport. The pinned translate is stored in absolute container px,
// so a view saved for one container size and restored into a smaller one (window
// resize between reloads, sidebar↔dashboard, phone rotation) can place the
// content entirely outside the box → blank map. clampMapTransform keeps at least
// this much on-screen so the map is always reachable (and pannable back).
const MAP_VIEW_MARGIN_PX = 32;

// Own cleaning-trail (mapOverlayData path): the fork's own trail attribute caps/sticks after
// ~a room, so we build the trail from the robot ANCHOR (which keeps updating), freezing it
// while docked and resetting only on a card-dispatched clean (see live-trail.js). The point
// list is bounded so it can't grow without limit.
const TRAIL_MAX_POINTS = 600;

export function applyMapState(proto) {
  proto._mapViewActive = null; // null = not yet read from localStorage
  proto._mapSegmentsData = null;
  proto._selectedSegmentIds = null; // lazily created Set

  proto._mapViewStorageKey = function () {
    return `evcc_map_view_active_${(this.vacuumObjectId() || "")}`;
  };

  // ONE-TIME migration for the empty-vacuum-id bug: the per-vacuum localStorage keys used
  // to read config.vacuum (undefined → an EMPTY id), so every vacuum shared a single
  // suffix-less key (e.g. `evcc_animal_`) — which is why alfred + ivy shared the map view /
  // mascot / textures / pan-zoom. Now the keys are correctly per-vacuum; carry each legacy
  // value over to THIS vacuum's key on first sync so nothing resets (both vacuums seed from
  // the shared value, then diverge). Idempotent; the legacy key is left in place so a second
  // vacuum can migrate from it too.
  proto._migrateLegacyVacKeys = function () {
    if (this._legacyVacKeysMigrated) return;
    const vac = this.vacuumObjectId?.();
    if (!vac) return;   // vacuum not resolvable yet — retried on the next sync
    this._legacyVacKeysMigrated = true;
    const move = (legacyKey, newKey) => {
      try {
        if (legacyKey !== newKey && localStorage.getItem(newKey) === null) {
          const v = localStorage.getItem(legacyKey);
          if (v !== null) localStorage.setItem(newKey, v);
        }
      } catch (_) {}
    };
    // Fixed-prefix keys — the legacy key is the prefix with an EMPTY vacuum id appended.
    const PREFIXES = [
      "evcc_map_view_active_", "evcc_va_render_", "evcc_map_labels_",
      "evcc_animal_", "evcc_animal_scale_", "evcc_animal_on_", "evcc_animal_follow_",
      "evcc_map_xform_panel_", "evcc_map_xform_card_",
      "evcc_mascot_bar_collapsed_",
      "evcc_floor_tex_map_", "evcc_floor_tex_rooms_",
    ];
    for (const p of PREFIXES) move(p, p + vac);
    // Room-name anchors are `<pfx><vac>_<mapId>`; the empty-vac legacy is `<pfx>_<mapId>`
    // (double underscore). Collect THEN move (don't mutate localStorage mid-iteration).
    // NOTE the scan assumes a vacuum object_id never begins with "_" (HA strips leading
    // underscores from slugs), so the double-underscore form uniquely marks the empty-vac
    // legacy — a `<pfx>_<mapId>` real key would only arise from an entity like `vacuum._x`,
    // which HA won't produce (and move()'s null-destination guard prevents data loss anyway).
    try {
      const RN = "evcc_map_room_names_";
      const legacy = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(RN + "_")) legacy.push(k);   // the empty-vac form only
      }
      for (const k of legacy) move(k, RN + vac + k.slice(RN.length));
    } catch (_) {}
    // DELIBERATELY NOT migrated: `evcc_seg_rooms_<vac>_<mapId>` + `evcc_dot_anchors_<vac>_<mapId>`.
    // Those two ALSO carried the empty-id bug, but they are one-way localStorage→backend DRAIN
    // keys (read once → push to backend → removeItem; no active setItem write path), so any
    // remnant was already drained under the old code and the backend is now canonical. Moving a
    // stale remnant onto the per-vac key would risk the drain path pushing it OVER good backend
    // data — leaving it orphaned (and ignored) is the safer choice.
  };

  proto.isMapViewActive = function () {
    if (this._mapViewActive === null) {
      const stored = localStorage.getItem(this._mapViewStorageKey());
      this._mapViewActive = stored === "true";
    }
    return this._mapViewActive;
  };

  proto.setMapViewActive = function (active) {
    this._mapViewActive = Boolean(active);
    try {
      localStorage.setItem(this._mapViewStorageKey(), String(this._mapViewActive));
    } catch (_) {}
  };

  proto.toggleMapView = function () {
    this.setMapViewActive(!this.isMapViewActive());
  };

  // ---- Live-map rotation (a VIEW control that IS a dispatch input, BACKEND-stored per map) ----
  // The live map image (Roborock) can be oriented differently from how the user
  // pictures their home; let them rotate it in 90° steps to match. Stored on the
  // map bucket + surfaced in the dashboard snapshot (write via the
  // set_live_map_rotation action/service) so the orientation FOLLOWS THE USER across
  // browsers/devices, like the dot anchors. An optimistic overlay covers the click →
  // service-ack → snapshot-refresh window so the turn is instant. Applied only to the
  // live-image element (which fills a SQUARE container, so a 90° turn about its centre
  // stays perfectly in frame) — NOT to CV/custom maps, whose polygons would drift.
  //
  // ⚠ was: "Display only — never touches dispatch (cleaning is by room id)". That is
  // FALSE for anything dispatched by GEOMETRY, and the rationale is what rotted: room
  // clean IS by room id and stays rotation-blind, but zone clean is by rectangle, and
  // the rotation is an input to two paths in this file —
  //   • zoneDraftsToNormalizedRects un-rotates every drawn rect by
  //     effectiveMapRotation() (via _unrotateRectPct) before it becomes a
  //     start_zone_clean rect, so the angle chosen here decides where the robot goes;
  //   • canDrawHideArea refuses the hide-area draw unless effectiveMapRotation() is 0.
  // The by-room-id sentence was written before the zone-draft un-rotation existed and
  // was never revisited when it landed; C31 (see zoneDraftsToNormalizedRects below) is
  // the mis-dispatch that coupling actually produced. The same stale sentence is
  // replicated backend-side in const.py, services.yaml and mapping/mapping_services.py
  // — tracked as D18; do not re-derive "display only" from those copies.
  // ---- Stall capture armed (BACKEND-stored per VACUUM) ----
  // Whether a detected stall renders the room and notifies. Absent means OFF: a feature
  // that writes an image of someone's home must be opted into, never inherited by an
  // upgrade. Read from the dashboard snapshot; written via the set_stall_capture
  // action/service. An optimistic overlay covers the click -> ack -> snapshot-refresh
  // window so the switch does not visibly bounce back before settling.
  proto._stallCaptureOverlay = null; // pending optimistic value (bool) or null
  proto.stallCaptureEnabled = function () {
    const snap = !!this.dashboardSnapshot()?.stall_capture_enabled;
    if (this._stallCaptureOverlay !== null) {
      // Hold the optimistic value until the BACKEND SNAPSHOT catches up to it, exactly as
      // mapRotation does. Clearing it when the service call returns is too early: the
      // snapshot has not been pushed yet, so the control reverts to the stale value and
      // reads as a toggle that refuses to flip.
      if (this._stallCaptureOverlay === snap) { this._stallCaptureOverlay = null; return snap; }
      return this._stallCaptureOverlay;
    }
    return snap;
  };
  proto.setStallCaptureOptimistic = function (value) {
    this._stallCaptureOverlay = !!value;
  };
  proto.clearStallCaptureOptimistic = function () {
    this._stallCaptureOverlay = null;
  };

  proto._mapRotationOverlay = null; // pending optimistic value (deg) or null
  proto._normRotation = function (deg) {
    return (((Math.round(Number(deg) / 90) * 90) % 360) + 360) % 360;
  };
  proto.mapRotation = function () {
    const snap = this._normRotation(this.dashboardSnapshot()?.live_map_rotation ?? 0);
    if (this._mapRotationOverlay != null) {
      // Drop the overlay once the backend snapshot has caught up to it.
      if (this._mapRotationOverlay === snap) { this._mapRotationOverlay = null; return snap; }
      return this._mapRotationOverlay;
    }
    return snap;
  };
  proto.setMapRotationOptimistic = function (deg) {
    this._mapRotationOverlay = this._normRotation(deg);
  };

  // The rotation ACTUALLY applied to the content rotator. The whole content block (backdrop +
  // co-rotated overlays/labels/masks) turns as one unit, so rotation is safe for the two
  // object-fit:contain backdrops that stay inside the SQUARE container at 90/270 — the VA
  // self-render canvas AND a live device image. It is NOT applied to an uploaded CV/custom
  // backdrop (which can be stretched `--fill` and would leave the square frame when turned).
  // The renderer, the drag handlers (mascot, area-label) AND the zone-draft un-rotation all read
  // this one source, so a drag or a drawn rect converts pointer->content in the SAME frame the
  // rotator is rendered in. Anything that turns a SCREEN position into a DEVICE position belongs
  // on this list; reading raw mapRotation() instead is C31, where a zone dispatched a quarter-turn
  // from where it was drawn.
  //
  // ⚠ This comment used to end "(Rubber-band DRAWS — zone/hide-area — still require rotation 0;
  // their letterbox math isn't rotation-aware.)" That was true before _unrotateRectPct existed and
  // is now false for ZONES: the rect is un-rotated in the square pct box FIRST, which returns it to
  // the content frame _rectToNormalized's letterbox math already assumes, so the order makes the
  // pair rotation-aware. It remains true for HIDE-AREA, which has no un-rotation step and is
  // therefore still gated to a rotation-0 display (canDrawHideArea).
  proto.effectiveMapRotation = function () {
    if (this.isVaRenderActive?.()) return this.mapRotation?.() ?? 0;
    const hasLiveImage = Boolean(this.liveMapImageEntity?.());
    const wantVa = Boolean(this.useVaRender?.() && this.supportsVaRender?.());
    return (hasLiveImage && !wantVa) ? (this.mapRotation?.() ?? 0) : 0;
  };

  // Map a pointer position given as a 0-100 pct of the (unrotated) .evcc-map-layers box
  // into the CONTENT frame inside .evcc-map-content-rotator, which is rotated `rot`
  // degrees. The container is square, so a 90/180/270 turn maps pct corners exactly.
  // Used by the mascot drag so a dragged anchor lands — and is stored — at the right
  // spot on a rotated live map (a 90/270 drag was previously off by the rotation).
  // Identity at rot 0.
  proto.unrotatePct = function (fx, fy, rot) {
    switch (this._normRotation(rot)) {
      case 90:  return [fy, 100 - fx];
      case 180: return [100 - fx, 100 - fy];
      case 270: return [100 - fy, fx];
      default:  return [fx, fy];
    }
  };

  // ---- Dwell-debounced mascot room tracker (display only) ----
  // Moves the mascot to the room the robot is PHYSICALLY in — including transit /
  // passthrough rooms not on the job queue — but only after the SAME room is seen
  // for N consecutive renders, so a flickery live current-room signal never makes
  // it jitter (sustained dwell IS the debounce). Reads the RAW brand current-room
  // NAME (lifecycle.active_cleaning_target) and resolves it to a managed room by
  // slug/name. Fully separate from the backend job-completion rollover (which stays
  // target-filtered + authoritative for the queue/timeline); this fires no events
  // and advances nothing. Holds the last committed room while a new candidate
  // accrues dwell; returns null before the first commit (the renderer then falls
  // back to the live map source current_room, then current_room_id).
  proto._mascotDwellState = null;     // { observed: id|null, count, committed: id|null }
  proto._mascotDwellThreshold = 3;    // consecutive renders before a hop commits
  proto.mascotDwelledRoomId = function () {
    const st = this._mascotDwellState
      || (this._mascotDwellState = { observed: null, count: 0, committed: null });
    // Primary signal: the brand's native current-room NAME (Roborock's
    // active_cleaning_target). When a brand has none (Eufy), fall back to the live
    // map source's own current_room (device segmentation, render-frame) so the
    // mascot still tracks the physical room. Both are authoritative live signals —
    // no learned bounds.
    let resolved = this._resolveRoomIdByName(
      this.dashboardLifecycle?.()?.active_cleaning_target,
    );
    if (resolved == null) {
      const mss = this.mapOverlayData?.() ?? this.mapStateSource?.();
      resolved = this._resolveManagedRoomId(mss?.current_room);
    }
    if (resolved == null) {
      // No usable signal this tick: break any in-progress streak but HOLD the last
      // committed room (don't snap the mascot away on a momentary blank/transit).
      st.observed = null;
      st.count = 0;
      return st.committed;
    }
    if (resolved === st.observed) {
      st.count += 1;
    } else {
      st.observed = resolved;
      st.count = 1;
    }
    if (st.count >= this._mascotDwellThreshold) st.committed = resolved;
    return st.committed;
  };

  // Resolve a raw current-room NAME to a managed room id (ANY room, incl. transit).
  // Slug first, then case/space-insensitive name; null for blank/sentinels/no match.
  proto._resolveRoomIdByName = function (rawName) {
    const norm = (s) => String(s ?? "").trim().toLowerCase().replace(/[\s_]+/g, " ");
    const n = norm(rawName);
    if (!n || ["unknown", "unavailable", "none", "null"].includes(n)) return null;
    for (const r of (this.getRoomsForActiveMap?.() ?? [])) {
      if (r?.slug != null && norm(r.slug) === n) return r.id;
      if (r?.name != null && norm(r.name) === n) return r.id;
    }
    return null;
  };

  // Validate a live-map-source current_room id (a device room number) against the
  // managed rooms for the active map. Returns the managed room id, or null.
  proto._resolveManagedRoomId = function (raw) {
    if (raw == null) return null;
    for (const r of (this.getRoomsForActiveMap?.() ?? [])) {
      if (r?.id != null && String(r.id) === String(raw)) return r.id;
    }
    return null;
  };

  proto.mapSegmentsData = function () {
    return this._mapSegmentsData;
  };

  proto.setMapSegmentsData = function (data) {
    const oldMapId = this._mapSegmentsData?.map_id;
    const oldKey = `${oldMapId ?? ""}:${this._mapSegmentsData?.active_custom_layout_id ?? ""}`;
    const newKey = `${data?.map_id ?? ""}:${data?.active_custom_layout_id ?? ""}`;
    this._mapSegmentsData = data;
    // Fresh backend segments are authoritative for hidden_regions + area-label anchors — drop
    // the optimistic overlays.
    this._hiddenRegionsOverlay = null;
    this._areaLabelOverlay = null;
    if (oldKey !== newKey) {
      // Reset overlays + draft when the active map OR layout changes — what was
      // true for the old map/layout's segments has nothing to do with the new.
      this._segmentRoomOverlay = null;
      this._dotAnchorOverlay = null;
      this._mapAnchorMode = false;
      this._hideDrawMode = false;        // exit hide-area draw on any map/layout switch
      this._composeDraft = null;       // new map/layout → fresh draft, reload from its segments
      this._composeSelectedId = null;
      this._composeMergeFrom = null;
      this._composeLoadedFor = null;
      this._zoneDrawMode = false;      // exit ad-hoc zone-draw on any map/layout switch
      this._zoneDrafts = [];
      this._zoneSettingsDraft = null;  // reseed native zone settings from defaults
      this._gotoMode = false;          // exit go-to on any map/layout switch (frame changed)
      this._mascotDwellState = null;   // fresh dwell tracking for the new map/layout
      this._furnishedArtDraft = null;  // new map/layout → reseed the art draft from its saved transform
      this._furnishedArtDraftKey = null;
      // A floor placement is scoped to ONE map's rooms, and room ids are only unique
      // within a map -- carrying a draft across a switch would place room 3 of the new
      // map with room 3 of the old one's numbers, which is wrong and looks deliberate.
      this._floorFitDrafts = null;
      this._floorRotDrafts = null;
      this._floorPlacementRoomId = null;
      this._furnishedModeOverlay = null;
      if (data?.map_id !== oldMapId) {
        // Reset the PINNED pan/zoom only on a genuine switch between two REAL maps —
        // never on first load (oldMapId undefined) or a transient null-clear, which
        // would wipe the just-restored saved view (and delete its localStorage key).
        // _xformMapId tracks the last real map id we've settled the transform for.
        const newMapId = data?.map_id;
        if (newMapId != null && this._xformMapId != null && this._xformMapId !== newMapId) {
          this.resetMapTransform();
        }
        if (newMapId != null) this._xformMapId = newMapId;
        // Rotation is stored per-map; drop a pending optimistic overlay so a freshly
        // switched map renders at ITS rotation, not the previous map's.
        this._mapRotationOverlay = null;
      }
    } else {
      // Same map, fresh data — the backend's authoritative state has
      // landed. Drop any optimistic overlay entries the user clicked
      // since the last fetch; they're either now reflected in the
      // backend payload or were rejected (rare; the action would log).
      this._segmentRoomOverlay = null;
      this._dotAnchorOverlay = null;
      this._furnishedModeOverlay = null;   // fresh segments carry the saved render_mode now
    }
    // Legacy localStorage migration is driven by the action layer
    // (`getMapSegments` in actions/map.js) — state has no card
    // back-reference for service calls.
  };

  proto.mapSegments = function () {
    return this._mapSegmentsData?.segments ?? [];
  };

  proto.segmentationMode = function () {
    return this._mapSegmentsData?.segmentation_mode ?? "cv";
  };

  // Named custom layouts: a map can hold many (each its own backdrop / segments /
  // links / mascot anchors). The list + active id ride on every get_map_segments.
  proto.customLayouts = function () {
    return this._mapSegmentsData?.custom_layouts ?? [];
  };

  proto.activeCustomLayoutId = function () {
    return this._mapSegmentsData?.active_custom_layout_id ?? null;
  };

  proto.activeCustomLayout = function () {
    const id = this.activeCustomLayoutId();
    if (id == null) return null;
    return (this.customLayouts() || []).find((l) => String(l.id) === String(id)) ?? null;
  };

  // ---- Custom-layout name editor (create / rename) ----
  proto._layoutEditor = null;
  proto._ensureLayoutEditor = function () {
    if (!this._layoutEditor) this._layoutEditor = { open: false, mode: "new", name: "" };
    return this._layoutEditor;
  };
  proto.isLayoutEditorOpen = function () { return this._ensureLayoutEditor().open === true; };
  proto.layoutEditorMode = function () { return this._ensureLayoutEditor().mode; };
  proto.layoutDraftName = function () { return this._ensureLayoutEditor().name; };
  proto.setLayoutDraftName = function (name) { this._ensureLayoutEditor().name = String(name ?? ""); };
  proto.openNewLayoutEditor = function () { this._layoutEditor = { open: true, mode: "new", name: "" }; };
  proto.openRenameLayoutEditor = function () {
    this._layoutEditor = { open: true, mode: "rename", name: this.activeCustomLayout()?.name ?? "" };
  };
  proto.closeLayoutEditor = function () { this._layoutEditor = { open: false, mode: "new", name: "" }; };

  proto.mapImageUrl = function () {
    const variants = this._mapSegmentsData?.image_variants ?? {};
    // In custom mode the authored polygons sit on the ACTIVE layout's OWN
    // backdrop (custom_<id>). Show only that: a per-layout backdrop that has
    // not been uploaded yet must read as "missing" (-> upload prompt), never
    // silently borrow a sibling layout's image. Only the shared/legacy "custom"
    // variant keeps the CV-image fallback, for trace-over on the pre-layout flow.
    if (this.segmentationMode() === "custom") {
      // A layout explicitly pinned to the live map ("Live map" source) always shows
      // the brand's live image as its backdrop — never an uploaded variant — so you
      // compose rooms straight over the live camera/image.
      if (this.activeCustomLayout()?.backdrop_source === "live") {
        return this._liveMapImageUrl();
      }
      const v = this.activeCustomLayout()?.backdrop_variant || "custom";
      const own = variants[v];
      if (own) return own.browser_url ?? null;
      // A per-layout backdrop that hasn't been uploaded falls back to the brand's
      // LIVE image (Roborock) so the user can compose room polygons straight over
      // the live map — no static upload needed (the save captures its pixel size).
      if (v !== "custom") return this._liveMapImageUrl();
      return (variants.dark ?? variants.default ?? variants.light)?.browser_url
        ?? this._liveMapImageUrl();
    }
    // No CV/custom backdrop (e.g. a Roborock with native segments and no uploaded
    // map): fall back to the brand's LIVE map image entity if one is declared.
    return (variants.dark ?? variants.default ?? variants.light)?.browser_url
      ?? this._liveMapImageUrl();
  };

  // Live-camera poll tick. Bumped by the card's poll timer (main._scheduleLiveMapRefresh)
  // so a camera.* backdrop refetches on the frame cadence — see _liveMapImageUrl below.
  proto._liveMapTick = 0;
  proto.bumpLiveMapTick = function () { this._liveMapTick = (this._liveMapTick || 0) + 1; };

  /**
   * The LIVE map backdrop URL: the live-map entity's entity_picture.
   * - An `image.` entity (Roborock current map) rotates its token on each frame, so
   *   the URL self-busts and <img src> refreshes live with no polling.
   * - A `camera.` entity (e.g. the eufy-clean fork's camera.<device>_map) has a STABLE
   *   token, and HA dedupes identical state writes, so its last_updated only advances on
   *   token rotation (~5 min) — NOT per pushed frame. last_updated alone would leave the
   *   <img> on a frozen frame until a manual refresh; the card polls the camera on the
   *   frame cadence (main._scheduleLiveMapRefresh) and bumps _liveMapTick, which we fold
   *   into the cache-bust so each poll refetches the latest frame.
   * Null when the adapter declares no live entity (plain Eufy) or there's no picture yet.
   */
  proto._liveMapImageUrl = function () {
    const eid = this.liveMapImageEntity?.();
    if (!eid) return null;
    const ent = this.entity?.(eid);
    const url = ent?.attributes?.entity_picture ?? null;
    if (!url) return null;
    let stamp = ent?.last_updated ? Date.parse(ent.last_updated) : 0;
    // camera.* doesn't self-bust (stable token + deduped writes) -> fold in the poll tick.
    if (eid.startsWith("camera.")) stamp += (this._liveMapTick || 0);
    if (!stamp) return url;
    return url + (url.includes("?") ? "&" : "?") + "_=" + stamp;
  };

  /**
   * True when the active custom layout is backed by the LIVE image (no uploaded
   * backdrop). The composer must then render the backdrop with object-fit:contain
   * (NOT the custom-mode --fill stretch) so a non-square live image letterboxes the
   * SAME way in the composer and the room view — keeping drawn polygons aligned to
   * the picture in both. Uploaded custom backdrops keep the fill behaviour.
   */
  proto.isLiveBackdropActive = function () {
    if (this.segmentationMode() !== "custom") return false;
    // A layout pinned to the live map is always live-backed (ignores any upload).
    if (this.activeCustomLayout()?.backdrop_source === "live") {
      return Boolean(this._liveMapImageUrl());
    }
    const variants = this._mapSegmentsData?.image_variants ?? {};
    const v = this.activeCustomLayout()?.backdrop_variant || "custom";
    if (variants[v]) return false; // an uploaded backdrop exists -> not live-backed
    return Boolean(this._liveMapImageUrl());
  };

  /* =========================================================
     FURNISHED CUSTOM RENDER (Wave 1 — WHOLE-HOME art over the live map)
     =========================================================
     The user uploads a to-scale render of their home, aligns it ONCE over the live
     map (drag/scale/rotate), and the live robot/dock/path/room overlays ride on top.
     The art is one rotated rect {tx,ty,scale,rotation} in the live image's NATURAL
     (pre-live_map_rotation) pct frame (D1/D2); it renders as an <img class="evcc-map-art">
     INSIDE .evcc-map-content-rotator (so it inherits zoom + rotation for free), over the
     faded live base, UNDER the overlay SVG/markers. Brand-agnostic — it rides
     liveMapImageEntity()/mapImageSize(), no brand strings.

     TWO READ PATHS (mirrors area_label_anchors / hidden_regions):
       • Room view (plain dashboard): dashboardSnapshot().furnished_render (resolved
         server-side: home_art.art_url already a browser_url + transform).
       • Editor (config view): the ACTIVE custom layout's summary from get_map_segments
         carries render_mode + home_art ({art_variant, art_placement_transform}); the
         art_variant resolves to a browser_url via image_variants. The optimistic draft
         transform (below) overrides both while the user is dragging.

     Per-room art / sub-tabs / saved viewport are Wave 2 — NOT read or written here. */

  // Resolved furnished_render from the dashboard snapshot (room view). null when the map
  // isn't in custom mode / no active layout / no furnished data.
  proto.furnishedRender = function () {
    return this.dashboardSnapshot?.()?.furnished_render ?? null;
  };

  // The whole-home art URL to paint, resolving the editor read-path when segments are
  // loaded (custom mode authoring) and the snapshot otherwise. Editor: resolve the active
  // layout's home_art.art_variant through image_variants → browser_url. Snapshot:
  // furnished_render.home_art.art_url is already a browser_url. null = nothing to paint.
  proto.furnishedHomeArtUrl = function () {
    // Editor path: the active layout summary carries home_art {art_variant, ...}; resolve
    // it via the variants store (the same store mapImageUrl reads). Authoritative while the
    // config view's segments are loaded, so a freshly-uploaded art shows before a snapshot push.
    if (this.segmentationMode?.() === "custom") {
      const variant = this.activeCustomLayout?.()?.home_art?.art_variant;
      if (variant) {
        const entry = (this._mapSegmentsData?.image_variants ?? {})[variant];
        const url = entry?.browser_url;
        if (url) return url;
      }
    }
    const snapUrl = this.furnishedRender()?.home_art?.art_url;
    return snapUrl || null;
  };

  // The saved whole-home art placement transform {tx,ty,scale,rotation} (pct, natural
  // frame). Editor read-path first (active layout home_art.art_placement_transform), else
  // the snapshot. null when the art has no saved placement yet (renderer uses identity).
  proto.furnishedHomeArtTransform = function () {
    if (this.segmentationMode?.() === "custom") {
      const t = this.activeCustomLayout?.()?.home_art?.art_placement_transform;
      if (t && typeof t === "object") return t;
    }
    const snap = this.furnishedRender()?.home_art?.transform;
    return (snap && typeof snap === "object") ? snap : null;
  };

  // The layout-level render mode (live | art | blend). Editor read-path first (active
  // layout render_mode), else the snapshot, else "live" (art hidden, base full).
  proto.furnishedRenderMode = function () {
    if (this._furnishedModeOverlay != null) return this._furnishedModeOverlay;
    let mode = null;
    if (this.segmentationMode?.() === "custom") {
      mode = this.activeCustomLayout?.()?.render_mode ?? null;
    }
    if (mode == null) mode = this.furnishedRender()?.render_mode ?? null;
    return (mode === "art" || mode === "blend" || mode === "live") ? mode : "live";
  };

  // Optimistic render-mode flip (cleared once a fresh snapshot/segments fetch carries it),
  // so the live/art/blend toggle is instant across the click → service-ack → refresh window.
  proto._furnishedModeOverlay = null;
  proto.setFurnishedRenderModeOptimistic = function (mode) {
    this._furnishedModeOverlay = (mode === "art" || mode === "blend" || mode === "live") ? mode : null;
  };
  proto.clearFurnishedRenderModeOptimistic = function () { this._furnishedModeOverlay = null; };

  // ---- Art-only alignment DRAFT (one transform, separate from the segment composer) ----
  // A single {tx,ty,scale,rotation} the user nudges/drags while aligning. NO group/op/
  // room_id, NO composeToSegments / polygon bake (that path destroys the editable angle —
  // D8). Seeded lazily from the saved transform; persisted via set_furnished_art_placement
  // on drop. Cleared on map/layout switch (setMapSegmentsData) so it reloads per layout.
  proto._furnishedArtDraft = null;          // {tx,ty,scale,rotation} | null (not yet seeded)
  proto._furnishedArtDraftKey = null;       // map:layout the draft was seeded for

  // The transform the renderer/drag should use: the live draft if seeded, else the saved
  // transform, else identity (centered, full-frame, no rotation). tx/ty are a pct offset
  // (0 = centred in the letterbox), scale multiplies the contain size, rotation is degrees.
  proto.furnishedArtTransform = function () {
    if (this._furnishedArtDraft) return this._furnishedArtDraft;
    const saved = this.furnishedHomeArtTransform();
    return {
      tx: Number(saved?.tx ?? 0),
      ty: Number(saved?.ty ?? 0),
      scale: Number(saved?.scale ?? 1),
      rotation: Number(saved?.rotation ?? 0),
    };
  };

  // Seed (once per map/layout) the editable draft from the saved transform, so the first
  // nudge/drag starts from where the art currently sits. Idempotent within a layout.
  proto.ensureFurnishedArtDraft = function () {
    const key = `${this._mapSegmentsData?.map_id ?? ""}:${this.activeCustomLayoutId?.() ?? ""}`;
    if (this._furnishedArtDraft && this._furnishedArtDraftKey === key) return this._furnishedArtDraft;
    const t = this.furnishedArtTransform();
    this._furnishedArtDraft = { tx: t.tx, ty: t.ty, scale: t.scale, rotation: t.rotation };
    this._furnishedArtDraftKey = key;
    return this._furnishedArtDraft;
  };

  proto.clearFurnishedArtDraft = function () {
    this._furnishedArtDraft = null;
    this._furnishedArtDraftKey = null;
  };

  // Set the draft offset directly (CONTENT-frame pct, already unrotated by the caller).
  // No on-canvas clamp — the art legitimately overhangs the frame (D8). Returns the draft.
  proto.setFurnishedArtOffset = function (tx, ty) {
    const d = this.ensureFurnishedArtDraft();
    d.tx = Number(tx) || 0;
    d.ty = Number(ty) || 0;
    return d;
  };

  // Multiply the draft scale (about the art centre). Clamp only to sane floors/ceilings —
  // the art may scale well past the frame (D8). Returns the draft.
  proto.scaleFurnishedArt = function (factor) {
    const d = this.ensureFurnishedArtDraft();
    d.scale = Math.max(0.05, Math.min(20, (Number(d.scale) || 1) * (Number(factor) || 1)));
    return d;
  };

  // Rotate the draft by `deg` (wraps 0-360). Returns the draft. Fractional deg is fine —
  // the coarse/fine/micro buttons pass ±90 / ±1 / ±0.1; the transform + backend store the
  // raw float (backend rounds to 4 dp), so sub-degree alignment is lossless.
  proto.rotateFurnishedArt = function (deg) {
    const d = this.ensureFurnishedArtDraft();
    const r = ((((Number(d.rotation) || 0) + (Number(deg) || 0)) % 360) + 360) % 360;
    d.rotation = Math.round(r * 10000) / 10000;   // 4dp — matches the backend, no float-drift accrual
    return d;
  };

  // Set the draft rotation to an ABSOLUTE angle in degrees (wraps 0-360). Used by the
  // fine-trim slider, which previews a relative trim inline during the drag and commits the
  // resulting absolute angle on release. Returns the draft.
  proto.setFurnishedArtRotationAbsolute = function (deg) {
    const d = this.ensureFurnishedArtDraft();
    const r = (((Number(deg) || 0) % 360) + 360) % 360;
    d.rotation = Math.round(r * 10000) / 10000;   // 4dp — matches the backend, no float-drift accrual
    return d;
  };

  // Nudge the draft offset by a pct delta (button pad; CONTENT-frame, no unrotate needed —
  // the buttons are axis-aligned in the rotated content frame). Returns the draft.
  proto.nudgeFurnishedArt = function (dx, dy) {
    const d = this.ensureFurnishedArtDraft();
    d.tx = (Number(d.tx) || 0) + (Number(dx) || 0);
    d.ty = (Number(d.ty) || 0) + (Number(dy) || 0);
    return d;
  };

  // True when the furnished-art authoring affordances + the art layer should be live: an
  // active custom layout pinned to the live backdrop (the "Live map" layout, D7) with a
  // present live image. Gated HARD on a present image_size in the renderer (null → square
  // assumed → the transform is the user's reconciliation; we still allow it, see §6).
  proto.isFurnishedLayoutActive = function () {
    return (this.segmentationMode?.() === "custom")
        && this.activeCustomLayout?.()?.backdrop_source === "live"
        && Boolean(this._liveMapImageUrl?.());
  };

  // ---- Custom-segment composer draft (in-progress shapes, not yet saved) ----
  // Each shape is one room/segment: { id, type:"rect"|"circle", ...geom (pct),
  // room_id? }. Saved (replace-all) via set_custom_segments in a later pass.
  proto._composeDraft = null; // lazily []
  proto._composeSelectedId = null;
  proto._composeNextId = 1;

  proto.composeDraft = function () {
    if (this._composeDraft === null) this._composeDraft = [];
    return this._composeDraft;
  };

  proto.composeSelectedId = function () {
    return this._composeSelectedId;
  };

  proto.selectComposeShape = function (id) {
    this._composeSelectedId = id ?? null;
  };

  proto.addComposeShape = function (type) {
    // Guarantee a fresh id even if loaded shapes reused earlier draft_N ids
    // (the counter resets on page load; reloaded shapes keep their saved ids).
    const used = new Set(this.composeDraft().map((s) => s.id));
    let id;
    do { id = `draft_${this._composeNextId++}`; } while (used.has(id));
    const off = (this.composeDraft().length % 6) * 5; // cascade so adds don't stack
    const shape = type === "circle"
      ? { id, type: "circle", cx: 28 + off, cy: 28 + off, r: 14 }
      : { id, type: "rect", x: 22 + off, y: 22 + off, w: 28, h: 22, angle: 0 };
    this.composeDraft().push(shape);
    this._composeSelectedId = id;
    return shape;
  };

  // ── Ad-hoc zone clean (draw boxes on the live map → clean them) ─────────
  // Transient card-only state (like the compose draft): a LIST of rectangles in
  // pct (0-100) of the square map container, drawn → dispatched → discarded.
  // Never persisted. _zoneDrawMode toggles the draw interaction; _zoneDrafts holds
  // the committed rectangles ({x,y,w,h} pct). The in-progress drag box is painted
  // straight to the DOM and pushed here on release. The per-clean zone cap is
  // brand-specific (snapshot.zone_max via zoneMax(); e.g. Eufy 10, Roborock S6 5);
  // this constant is the fallback before the snapshot loads.
  proto._ZONE_MAX = 10;
  proto._zoneDrawMode = false;
  proto._zoneDrafts = null; // lazily []
  // What the current draw is FOR: "clean" (ad-hoc zone clean — the default) or "save"
  // (draw a box to store as a named saved zone, Cut 3). Gates which panel/commit shows;
  // the drag + zoneDraftsToNormalizedRects are shared.
  proto._zoneDrawPurpose = "clean";

  proto.zoneDrawMode = function () { return this._zoneDrawMode; };
  proto.zoneDrawPurpose = function () { return this._zoneDrawPurpose; };
  proto.zoneDrafts = function () {
    if (this._zoneDrafts === null) this._zoneDrafts = [];
    return this._zoneDrafts;
  };
  proto.zoneCount = function () { return this.zoneDrafts().length; };
  proto.zoneMax = function () {
    const m = this.dashboardSnapshot?.()?.zone_max;
    return (typeof m === "number" && m > 0) ? m : this._ZONE_MAX;
  };
  proto.zoneAtCap = function () { return this.zoneCount() >= this.zoneMax(); };

  proto.setZoneDrawMode = function (on, purpose = "clean") {
    this._zoneDrawMode = Boolean(on);
    this._zoneDrawPurpose = this._zoneDrawMode && purpose === "save" ? "save" : "clean";
    if (!this._zoneDrawMode) this._zoneDrafts = [];
  };

  // Commit one drawn rectangle. Returns false (ignored) once at the brand zone cap.
  proto.addZoneDraft = function (rect) {
    if (!rect) return false;
    const list = this.zoneDrafts();
    if (list.length >= this.zoneMax()) return false;
    list.push({ x: rect.x, y: rect.y, w: rect.w, h: rect.h });
    return true;
  };
  proto.removeZoneDraft = function (i) {
    const list = this.zoneDrafts();
    if (i >= 0 && i < list.length) list.splice(i, 1);
  };
  proto.clearZoneDrafts = function () { this._zoneDrafts = []; };

  // --- Go-to: cruise the robot to one tapped point (the point sibling of zone-draw) ----
  // _gotoMode toggles the "tap the map to send the robot here" interaction. No drafts — a
  // single tap dispatches immediately (dispatch/manager.py::dispatch_goto validates +
  // converts to device-mm, refusing on a bad projection). Never persisted; reset on any
  // map/layout switch (alongside _zoneDrawMode above).
  proto._gotoMode = false;
  proto.gotoMode = function () { return this._gotoMode; };
  proto.setGotoMode = function (on) { this._gotoMode = Boolean(on); };

  /**
   * Convert ONE tapped point (pct 0-100 of the SQUARE map container) into a normalized
   * [nx, ny] in the live-map IMAGE frame (fractions 0-1, top-left origin) — the frame the
   * go-to service expects. Reuses the zone-draw un-rotation (C31: the wrong rotation sends
   * the robot a quarter-turn off) + letterbox correction, minus _rectToNormalized's
   * MIN_SIDE guard (a point has no size). null when the backdrop dims aren't ready.
   * @param {number} pctX @param {number} pctY @param {{width:number,height:number}} backdropDims
   */
  proto.gotoPointToNormalized = function (pctX, pctY, backdropDims) {
    if (!backdropDims) return null;
    const rot = this.effectiveMapRotation?.() ?? 0;
    const [ux, uy] = this.unrotatePct(pctX, pctY, rot);
    const W = backdropDims.width, H = backdropDims.height;
    if (!(W > 0) || !(H > 0)) return null;
    const imgPctW = W >= H ? 100 : (100 * W) / H;
    const imgPctH = H >= W ? 100 : (100 * H) / W;
    const offX = (100 - imgPctW) / 2;
    const offY = (100 - imgPctH) / 2;
    const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
    return [clamp01((ux - offX) / imgPctW), clamp01((uy - offY) / imgPctH)];
  };

  // --- Native per-clean zone settings draft (Dreame suction/water) --------------------
  // The chosen canonical token per param key (seeded from zoneSettings() defaults on
  // read), sent in start_zone_clean.settings. NOT a device entity set — it rides the zone
  // call. Reset on any map/layout switch (alongside the zone drafts above).
  proto._zoneSettingsDraft = null;
  proto.zoneSettingValue = function (key, dflt) {
    const d = this._zoneSettingsDraft;
    return (d && d[key] != null) ? d[key] : dflt;
  };
  proto.setZoneSetting = function (key, value) {
    if (!this._zoneSettingsDraft) this._zoneSettingsDraft = {};
    this._zoneSettingsDraft[key] = value;
  };
  /**
   * The {key: token} settings to send with a zone clean — each declared param's chosen
   * value or its default. Empty object when the brand declares no native zone settings
   * (so start_zone_clean omits `settings` and the device keeps its saved values).
   */
  proto.zoneSettingsPayload = function () {
    const out = {};
    for (const p of (this.zoneSettings?.() ?? [])) {
      if (!p || !p.key) continue;
      const v = this.zoneSettingValue(p.key, p.default);
      if (v != null && v !== "") out[p.key] = v;
    }
    return out;
  };

  // --- GLOBAL settings draft for a ROOM run ------------------------------------------
  // The same shape as the zone draft above and deliberately SEPARATE from it: a zone and
  // a room run are different calls with different lifetimes, and sharing one draft would
  // make a zone's suction silently become a room run's.
  /**
   * WHAT AN UNTOUCHED AXIS IS WORTH: the device's CURRENT value, falling back to the
   * declared default only when the entity is unreadable.
   *
   * ONE OWNER ON PURPOSE. The picker shows this and the payload sends this; if the two
   * computed it separately they could disagree, and a panel that displays one value while
   * sending another is the exact failure this rule exists to prevent -- Chris's ruling is
   * that a draft must not send defaults blindly, and showing what will be sent is what
   * makes it not blind. Seeded from `current`, an untouched axis sends the value already on
   * the device, so starting a run changes nothing the owner did not see and pick.
   * [GSP-15] pins that the rendered selection and the payload agree.
   */
  proto.globalAxisSeed = function (p) {
    if (!p) return undefined;
    return (p.current != null && p.current !== "") ? p.current : p.default;
  };

  proto._globalSettingsDraft = null;
  proto.globalSettingValue = function (key, dflt) {
    const d = this._globalSettingsDraft;
    return (d && d[key] != null) ? d[key] : dflt;
  };
  proto.setGlobalSetting = function (key, value) {
    if (!this._globalSettingsDraft) this._globalSettingsDraft = {};
    this._globalSettingsDraft[key] = value;
  };
  /**
   * The {key: token} map to send as start_selected_rooms.global_settings — each declared
   * axis's chosen value or its default.
   *
   * EMPTY unless the device is in global mode. That is not a display nicety: the backend
   * no-ops while the gate is on, so sending values then would be a request the device
   * cannot honour, and a user who had once opened this panel would keep shipping a
   * payload that does nothing. An empty object means the caller omits the field.
   */
  proto.globalSettingsPayload = function () {
    const out = {};
    // TWO INDEPENDENT REASONS THIS IS EMPTY ON A ROOM CARD, and only the second is sound.
    //
    // Incidentally: `state/learning.js` is not in the standalone room-cards bundle
    // (src/cards-standalone.js), so `globalSettingsMode` is absent there and `?.` yields
    // undefined. Soundly: VacuumCardState is constructed PER ELEMENT
    // (cards/vacuum-map-host.js, main.js), so a room card never holds the panel's draft —
    // there is nothing to send even where the reader exists. [GSP-14] pins the sound one.
    //
    // ⚠ So do NOT "fix" this by adding state/learning.js to that bundle: the payload would
    // still be empty, for the reason that actually governs, and the bundle would grow.
    if (this.globalSettingsMode?.() !== "off") return out;
    for (const p of (this.globalSettings?.() ?? [])) {
      if (!p || !p.key) continue;
      const v = this.globalSettingValue(p.key, this.globalAxisSeed(p));
      if (v != null && v !== "") out[p.key] = v;
    }
    return out;
  };

  // --- PER-PHASE overrides -----------------------------------------------------------
  // Keyed by phase index. Sparse on purpose: a phase with no entry inherits the base, so
  // only what differs is held, and only what differs is sent.
  proto._globalPhaseDraft = null;
  // The phase COUNT the draft was built against. Toggling strict order re-shapes the
  // phases (a path-optimising brand goes from one batch phase to one per room), so an
  // override keyed to "phase 2" can stop meaning anything at all. Clearing on a count
  // change is the safe rule: a stale key would otherwise land on a different phase than
  // the owner picked, silently.
  proto._globalPhaseDraftFor = 0;

  proto.globalPhaseSettingValue = function (idx, key, dflt) {
    const d = this._globalPhaseDraft;
    const row = d && d[String(idx)];
    return (row && row[key] != null) ? row[key] : dflt;
  };

  proto.setGlobalPhaseSetting = function (idx, key, value) {
    if (!this._globalPhaseDraft) this._globalPhaseDraft = {};
    const k = String(idx);
    if (!this._globalPhaseDraft[k]) this._globalPhaseDraft[k] = {};
    this._globalPhaseDraft[k][key] = value;
  };

  /** Drop the per-phase draft when the phase list changes shape. Call on render. */
  proto.syncGlobalPhaseDraft = function () {
    const n = (this.globalSettingsPhases?.() ?? []).length;
    if (n !== this._globalPhaseDraftFor) {
      this._globalPhaseDraft = null;
      this._globalPhaseDraftFor = n;
    }
    return n;
  };

  /**
   * The {phaseIndex: {axis: token}} map to send as global_settings_by_phase.
   *
   * ONLY THE DIFFERENCES FROM THE BASE. Sending a phase's full set would be the same
   * values twice and would freeze the base's defaults into every phase, so a later change
   * to the base would silently not reach them. Empty unless the device is in global mode,
   * for the same reason globalSettingsPayload is.
   */
  proto.globalSettingsByPhasePayload = function () {
    const out = {};
    if (this.globalSettingsMode?.() !== "off") return out;
    const d = this._globalPhaseDraft;
    if (!d) return out;
    const phases = this.globalSettingsPhases?.() ?? [];
    for (const ph of phases) {
      const idx = String(ph?.index);
      const row = d[idx];
      if (!row) continue;
      const diff = {};
      for (const p of (this.globalSettings?.() ?? [])) {
        if (!p || !p.key) continue;
        const chosen = row[p.key];
        if (chosen == null || chosen === "") continue;
        if (chosen !== this.globalSettingValue(p.key, this.globalAxisSeed(p))) diff[p.key] = chosen;
      }
      if (Object.keys(diff).length) out[idx] = diff;
    }
    return out;
  };

  /**
   * Convert ONE pct rect (0-100 of the SQUARE map container) into a normalized
   * [x0,y0,x1,y1] in the live-map IMAGE frame (fractions 0-1, top-left origin) —
   * the shape the provider's zone_clean expects. Corrects for `object-fit:contain`
   * letterboxing: the longer image side fills the box; the shorter side is centered
   * with equal bars, so "50% of the box" is NOT 50% of the image on a non-square map.
   * Returns null for a degenerate rect (drawn entirely inside a letterbox bar).
   *
   * @param {{x:number,y:number,w:number,h:number}} d pct rect
   * @param {{width:number,height:number}} backdropDims natural px of the live image
   * @returns {number[]|null} [x0,y0,x1,y1] in 0-1, or null
   */
  proto._rectToNormalized = function (d, backdropDims) {
    if (!d || !backdropDims) return null;
    const W = backdropDims.width, H = backdropDims.height;
    if (!(W > 0) || !(H > 0)) return null;
    const imgPctW = W >= H ? 100 : (100 * W) / H;
    const imgPctH = H >= W ? 100 : (100 * H) / W;
    const offX = (100 - imgPctW) / 2;
    const offY = (100 - imgPctH) / 2;
    const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
    const toNorm = (px, py) => [
      clamp01((px - offX) / imgPctW),
      clamp01((py - offY) / imgPctH),
    ];
    const [nx0, ny0] = toNorm(Math.min(d.x, d.x + d.w), Math.min(d.y, d.y + d.h));
    const [nx1, ny1] = toNorm(Math.max(d.x, d.x + d.w), Math.max(d.y, d.y + d.h));
    const x0 = Math.min(nx0, nx1), y0 = Math.min(ny0, ny1);
    const x1 = Math.max(nx0, nx1), y1 = Math.max(ny0, ny1);
    const MIN_SIDE = 0.01;
    if (x1 - x0 < MIN_SIDE || y1 - y0 < MIN_SIDE) return null;
    return [x0, y0, x1, y1];
  };

  // Un-rotate a drawn pct rect {x,y,w,h} from the displayed (rotated) .evcc-map-layers box
  // back to the CONTENT frame the device coordinates live in, so a zone drawn on a rotated
  // live map dispatches to the right place. 90/180/270 swap/flip the corners (square
  // container — see unrotatePct); identity at rotation 0. Re-min/maxed.
  proto._unrotateRectPct = function (d, rot) {
    if (!d) return d;
    const [ax, ay] = this.unrotatePct(d.x, d.y, rot);
    const [bx, by] = this.unrotatePct(d.x + d.w, d.y + d.h, rot);
    return { x: Math.min(ax, bx), y: Math.min(ay, by), w: Math.abs(bx - ax), h: Math.abs(by - ay) };
  };

  // All committed zones as normalized [x0,y0,x1,y1] rects (degenerate ones dropped). Each
  // drawn rect is un-rotated to the content frame first, so a zone drawn on a rotated live
  // map maps to the correct device region (identity when rotation is 0).
  proto.zoneDraftsToNormalizedRects = function (backdropDims) {
    // C31. MUST be effectiveMapRotation, not mapRotation: the user drew on the
    // DISPLAYED frame, so the un-rotation has to undo exactly the rotation that
    // was rendered. The two diverge when a VA render is WANTED but its raster is
    // absent — effectiveMapRotation returns 0 there while mapRotation still
    // reports the user's 90/180/270. Reading the raw value un-rotated a rect that
    // was never rotated on screen, and the zone dispatched a quarter-turn from
    // where it was drawn: the robot cleaned the wrong part of the house. Nothing
    // downstream could object, because the rect is well-formed either way.
    const rot = this.effectiveMapRotation?.() ?? 0;
    return this.zoneDrafts()
      .map((d) => this._rectToNormalized(this._unrotateRectPct(d, rot), backdropDims))
      .filter(Boolean);
  };

  /**
   * Single source of truth for whether the ad-hoc zone-draw control may be
   * shown AND used right now: the provider supports zone clean AND a device-
   * accurate backdrop is on screen to draw over — either the live-image backdrop
   * (isLiveBackdropActive, the custom-layout-pinned-to-live case) OR the decoded
   * VA raster (isVaRenderActive). The raster is the surface brands that never
   * enter custom mode draw on (e.g. Roborock, whose room geometry is decoded from
   * the raw map into the same room_pixels shape) — and it's the frame the
   * backend's normalized→device coord conversion inverts, with a round-trip
   * refuse-gate backstopping any frame mismatch (it refuses rather than mis-cleans).
   * Map rotation IS supported — the drawn rect is un-rotated to the content frame
   * in zoneDraftsToNormalizedRects (the square container makes a 90/180/270 turn a
   * clean corner swap). The renderer gate and the drag/confirm guards both call
   * this so they never drift.
   */
  proto.canDrawZone = function () {
    return (this.supportsZoneClean?.() ?? false)
        && ((this.isLiveBackdropActive?.() ?? false)
            || (this.isVaRenderActive?.() ?? false))
        && !this.frameUngrounded();
  };

  /**
   * True while the device coordinate frame is un-grounded after a map switch. Backend-
   * fed (snapshot.map_switcher.frame_ungrounded): after a map_load the raster + rooms
   * update at once but the pose/coord frame stays on the OLD map until the robot MOVES
   * and re-localizes, so any screen→device coordinate op (zone drawing) would land wrong.
   * The backend clears it on robot movement or a user override (acknowledgeMapFrame).
   */
  proto.frameUngrounded = function () {
    return Boolean(this.mapSwitcher?.()?.frame_ungrounded);
  };

  /**
   * True when zone drawing WOULD be available (provider + backdrop) but is currently
   * suppressed only because the frame is un-grounded after a switch. Drives the map's
   * "drawing paused" banner + override control — distinct from "zones just aren't
   * supported here", which shows nothing.
   */
  proto.zoneDrawSuppressedBySwitch = function () {
    return (this.supportsZoneClean?.() ?? false)
        && ((this.isLiveBackdropActive?.() ?? false)
            || (this.isVaRenderActive?.() ?? false))
        && this.frameUngrounded();
  };

  /**
   * Debounce for the map-switch picker. setMapSwitchPending records the label of an in-flight
   * switch; mapSwitchPending returns it until the backend snapshot's map_switcher reflects it
   * (current === pending) or an 8s timeout elapses, then clears itself. While non-null the
   * renderers disable the picker + show the pending label, so a second switch can't fire
   * mid-transition — which trips the fork's merged-map ghost (stale segmentation lag).
   */
  proto.setMapSwitchPending = function (target) {
    this._mapSwitchPending = target || null;
    this._mapSwitchPendingAt = target ? Date.now() : 0;
  };
  proto.mapSwitchPending = function () {
    if (this._mapSwitchPending == null) return null;
    const cur = this.mapSwitcher?.()?.current;
    const settled = cur === this._mapSwitchPending || Date.now() - (this._mapSwitchPendingAt || 0) > 8000;
    if (settled) {
      this._mapSwitchPending = null;
      this._mapSwitchPendingAt = 0;
      return null;
    }
    return this._mapSwitchPending;
  };

  /* =========================================================
     HIDDEN REGIONS (user-drawn rects that MASK map noise, e.g. a
     porch off a room). Persisted per-map like companion_anchors
     (ride along on get_map_segments as `hidden_regions`); stored as
     normalized [x0,y0,x1,y1] in the rendered-image frame — the same
     space the device overlays use, so _overlayTransform places them.
     ========================================================= */
  proto._hideDrawMode = false;
  proto.hideDrawMode = function () { return this._hideDrawMode; };
  proto.setHideDrawMode = function (on) { this._hideDrawMode = Boolean(on); };

  // Optimistic overlay so a draw/delete shows instantly; the set_hidden_regions
  // response (authoritative) replaces it, and a fresh segments fetch clears it.
  proto._hiddenRegionsOverlay = null;
  proto.hiddenRegions = function () {
    if (Array.isArray(this._hiddenRegionsOverlay)) return this._hiddenRegionsOverlay;
    // Editor fetch when present, else the dashboard snapshot — same reason as areaLabelAnchor.
    // Empty-aware: a present-but-empty [] from the editor must not shadow a populated snapshot
    // (get_map_segments always emits hidden_regions:[]). An intentional in-editor clear is held
    // by the optimistic overlay above until the snapshot settles.
    const seg = this.mapSegmentsData?.()?.hidden_regions;
    const r = (Array.isArray(seg) && seg.length)
      ? seg
      : this.dashboardSnapshot?.()?.hidden_regions;
    return Array.isArray(r) ? r : [];
  };
  proto.setHiddenRegionsOptimistic = function (list) {
    this._hiddenRegionsOverlay = Array.isArray(list) ? list : [];
  };
  proto.clearHiddenRegionsOptimistic = function () { this._hiddenRegionsOverlay = null; };

  // Draw gate: a device-overlay-aligned backdrop is shown (live image OR VA render — the
  // masks need map_state_source.image_size for the letterbox transform) and the DISPLAYED
  // rotation is 0 (a rotated map letterboxes on the swapped axis, and unlike zones there is
  // no un-rotation step here, so this genuinely cannot be drawn on turned).
  //
  // effectiveMapRotation, not mapRotation, for the same reason as C31 — what matters is the
  // frame ON SCREEN. The two diverge when a VA render is wanted but absent; reading raw
  // refused a draw on a display that was in fact unrotated and perfectly safe to draw on.
  // That direction was harmless (a false refusal, never a mis-clean), which is why it went
  // unnoticed while the zone sibling was silently mis-dispatching.
  proto.canDrawHideArea = function () {
    return (this.overlaysAligned?.() ?? false)
        && !!this.mapImageSize?.()
        && (this.effectiveMapRotation?.() ?? 0) === 0;
  };

  /* =========================================================
     AREA-LABEL ANCHORS — per-room position for the m² chip, so it
     can be dragged off the room-name label. Now served from the SAME
     device-local store as the room-name label (see below); the
     backend `area_label_anchors` payload is read once to seed a
     device and is otherwise unused.

     Returns the {pct_x, pct_y} shape the renderer already consumes,
     so the drag/render path is untouched by the storage change.
     null => default (room centre).
     ========================================================= */
  proto.areaLabelAnchor = function (roomKey) {
    const a = this._labelAnchor("area", roomKey);
    return a ? { pct_x: a.x, pct_y: a.y } : null;
  };

  /* =========================================================
     MAP LABEL ANCHORS — per room, per label KIND, localStorage.
     =========================================================
     Where the user dragged a map label off its default centroid, in
     map-content-box % (container-independent, so a position rides
     across the panel and card maps).

     ONE implementation for both label kinds. The m² area chip used to
     persist through a BACKEND service instead (set_area_label_anchor ->
     a `label_anchor` field on the room record), so the same gesture on
     two adjacent labels stored two ways, synced differently, and failed
     differently — and the backend one was the fragile half: neither room
     writer carries `label_anchor` through RoomConfig, so any room re-save
     or map rebuild silently dropped it (R2-BUG-4).

     Chris's call: the two paths were one job built twice. Collapsed onto
     this one, which makes R2-BUG-4 disappear rather than get fixed —
     there is no persisted room field left for a writer to drop.

     Device-local is the right default for label layout: placement is a
     function of YOUR screen, so a phone and a desktop legitimately want
     different ones.

     Keyed per vacuum + active map + kind.
     ========================================================= */
  proto._labelAnchors = {};        // storageKey -> {roomKey:{x,y}}
  proto._labelAnchorSeeded = {};   // storageKey -> true, one-shot backend seed

  proto._labelStorageKey = function (kind) {
    // "name" keeps the ORIGINAL key so existing dragged room-name positions
    // survive this refactor untouched; "area" gets its own namespace.
    const base = kind === "area" ? "evcc_map_room_areas" : "evcc_map_room_names";
    return `${base}_${(this.vacuumObjectId() || "")}_${this.activeMapId?.() ?? "main"}`;
  };

  proto._loadLabelAnchors = function (kind) {
    const key = this._labelStorageKey(kind);
    if (this._labelAnchors[key]) return this._labelAnchors[key];
    let parsed = null;
    try {
      const raw = localStorage.getItem(key);
      parsed = raw ? JSON.parse(raw) : null;
    } catch (_) { /* quota, private mode, corrupt JSON — fall through to empty */ }
    const anchors = (parsed && typeof parsed === "object") ? parsed : {};

    // ONE-SHOT SEED (area only). Positions dragged before this refactor live in
    // the backend snapshot. Adopt them the first time each device loads the map,
    // so nobody's layout resets under them — then this device is local forever.
    // Read-only: nothing is written back, and the backend copy simply goes
    // vestigial as room rebuilds shed it.
    // The seeded marker is PERSISTED, not per-session. An in-memory guard resets on
    // every reload, so a user who dragged a chip back to centre (clearing the local
    // anchor) would have the stale backend value re-adopted on their next page load —
    // an undo that silently undoes itself.
    let seeded = this._labelAnchorSeeded[key];
    if (kind === "area" && !seeded) {
      try { seeded = localStorage.getItem(`${key}__seeded`) === "1"; } catch (_) {}
    }
    if (kind === "area" && !seeded) {
      this._labelAnchorSeeded[key] = true;
      try { localStorage.setItem(`${key}__seeded`, "1"); } catch (_) {}
      const legacy = this.mapSegmentsData?.()?.area_label_anchors
        ?? this.dashboardSnapshot?.()?.area_label_anchors;
      if (legacy && typeof legacy === "object") {
        let adopted = false;
        for (const [roomKey, a] of Object.entries(legacy)) {
          if (anchors[roomKey]) continue;  // a local drag always wins
          const x = Number(a?.pct_x);
          const y = Number(a?.pct_y);
          if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
          anchors[roomKey] = { x, y };
          adopted = true;
        }
        if (adopted) {
          try { localStorage.setItem(key, JSON.stringify(anchors)); } catch (_) {}
        }
      }
    }

    this._labelAnchors[key] = anchors;
    return anchors;
  };

  proto._labelAnchor = function (kind, roomKey) {
    const a = this._loadLabelAnchors(kind)[String(roomKey)];
    return (a && Number.isFinite(a.x) && Number.isFinite(a.y)) ? a : null;
  };
  proto._setLabelAnchor = function (kind, roomKey, pctX, pctY) {
    const anchors = this._loadLabelAnchors(kind);
    anchors[String(roomKey)] = { x: pctX, y: pctY };
    try { localStorage.setItem(this._labelStorageKey(kind), JSON.stringify(anchors)); } catch (_) {}
  };
  proto._clearLabelAnchor = function (kind, roomKey) {
    const anchors = this._loadLabelAnchors(kind);
    delete anchors[String(roomKey)];
    try { localStorage.setItem(this._labelStorageKey(kind), JSON.stringify(anchors)); } catch (_) {}
  };

  proto.roomNameAnchor = function (roomKey) { return this._labelAnchor("name", roomKey); };
  proto.setRoomNameAnchorLocal = function (roomKey, x, y) { this._setLabelAnchor("name", roomKey, x, y); };
  proto.clearRoomNameAnchor = function (roomKey) { this._clearLabelAnchor("name", roomKey); };

  proto.setAreaLabelAnchorLocal = function (roomKey, x, y) { this._setLabelAnchor("area", roomKey, x, y); };
  proto.clearAreaLabelAnchor = function (roomKey) { this._clearLabelAnchor("area", roomKey); };

  /* =========================================================
     MAP_STATE_SOURCE OVERLAYS (Wave 3c) — the VA's read of the
     device's own map (rooms+area, anchors, no-go/walls/zones/path/
     obstacles), normalized 0–1 of the LIVE rendered image, + the
     per-layer visibility the user toggles.
     ========================================================= */

  // Card-side defaults — a mirror of the backend OVERLAY_VISIBILITY_DEFAULTS, used
  // only if the snapshot omits a layer (it normally resolves all of them server-side).
  proto._OVERLAY_VIS_DEFAULTS = {
    room_labels: true, room_area: true, current_room: true, robot: true, dock: true,
    no_go: false, no_mop: false, walls: false, zones: false, path: false, obstacles: false,
    hidden_regions: true,
  };

  proto.mapStateSource = function () {
    return this.dashboardSnapshot?.()?.map_state_source ?? null;
  };

  // CARD-2 clause 1 (RP-027's hold contract): true while the coordinator is
  // showing a HELD result — the map source went transiently absent and the
  // last-good read is being shown in its place, up to a 6h TTL. Overlay
  // positions (robot/dock/current_room/path) inside a held result are FROZEN
  // at their last live values, not nulled -- so this drives a dim treatment +
  // "last seen" badge honestly describing a frozen-but-real last known state,
  // not an "absent" one.
  proto.isMapStale = function () {
    return this.mapStateSource()?.stale === true;
  };

  // ISO timestamp the hold started, or null when not stale / absent entirely.
  proto.mapStaleSince = function () {
    return this.isMapStale() ? (this.mapStateSource()?.stale_since ?? null) : null;
  };

  /* -- Auto-derived click targets: pixel-exact room hit-test ---------------------
     Given a CONTENT-box % point (0-100 of the rotator, i.e. AFTER unrotatePct), resolve the
     DEVICE ROOM ID under it by reading the room raster from the card-render data (room_pixels
     + decode params from get_map_render_data — the same bundle the ▦ render decodes). Exact
     room boundaries (no bbox overlap). null when off-map / a catch-all cell / no render data.
     The device room id IS the managed room id, so the caller toggles it straight into the
     clean selection. */
  proto._roomRasterBin = function (rd) {
    // Decode the base64 raster once, cached by content version.
    if (this._roomRasterCache && this._roomRasterCache.version === rd.version) {
      return this._roomRasterCache.bin;
    }
    let bin = null;
    try { bin = atob(rd.room_pixels || ""); } catch (_) { bin = null; }
    this._roomRasterCache = { version: rd.version, bin };
    return bin;
  };

  proto.roomIdAtContentPct = function (contentX, contentY, rd) {
    if (!rd || !rd.present || !rd.room_pixels) return null;
    const W = rd.width | 0, H = rd.height | 0;
    if (!(W > 0 && H > 0)) return null;
    // content% -> image-normalized: undo the object-fit:contain letterbox (same math as
    // _overlayTransform/_rectToNormalized). Aspect comes from map_state_source.image_size when
    // present, else the render dims (rd.width/height) — the VA canvas IS letterboxed by those, and
    // for the camera-less VA-render config map_state_source is absent, so mapImageSize() is null.
    // Both derive from the same md.width/height, so this is byte-identical whenever both exist.
    const size = this.mapImageSize?.();
    const iw = (Array.isArray(size) && size[0] > 0 && size[1] > 0) ? size[0] : W;
    const ih = (Array.isArray(size) && size[0] > 0 && size[1] > 0) ? size[1] : H;
    const sx = iw >= ih ? 100 : (100 * iw) / ih;
    const sy = ih >= iw ? 100 : (100 * ih) / iw;
    const offX = (100 - sx) / 2;
    const offY = (100 - sy) / 2;
    const nx = (contentX - offX) / sx;
    const ny = (contentY - offY) / sy;
    if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return null;   // outside the image (letterbox bar)
    // image-normalized -> MAIN-grid pixel (undo normalize_rendered's Y-flip).
    const flip = rd.flip_y !== false;
    const px = Math.min(W - 1, Math.max(0, Math.floor(nx * W)));
    const pyN = flip ? ((H - 1) - ny * H) : (ny * H);
    const py = Math.min(H - 1, Math.max(0, Math.floor(pyN)));
    // MAIN grid -> room_outline raster cell -> rid (byte >> rid_shift), catch-all filtered.
    const bin = this._roomRasterBin(rd);
    if (!bin) return null;
    const roW = rd.ro_width | 0, roH = rd.ro_height | 0;
    const rx = px - (rd.ro_dx | 0), ry = py - (rd.ro_dy | 0);
    if (rx < 0 || rx >= roW || ry < 0 || ry >= roH) return null;
    const idx = ry * roW + rx;
    if (idx < 0 || idx >= bin.length) return null;
    const rid = bin.charCodeAt(idx) >> (rd.rid_shift | 0);
    const catchAll = rd.catch_all_rid | 0;
    return (rid > 0 && rid < catchAll) ? rid : null;
  };

  /* Bbox hit-test for the auto-derived click target when there's NO render raster — a bare
     live map (Roborock; or Eufy live map with no drawn rooms). A CONTENT-box % point -> the
     device room NUMBER (== managed room id) whose map_state_source bbox contains it. The
     bboxes are already in the rendered-image normalized frame (proj applied the Y-flip), so
     content% -> normalized uses the same contain-letterbox as roomIdAtContentPct, with NO
     extra flip. Smallest containing bbox wins (L-shaped rooms overlap). null when outside
     every room / no live rooms. Approximate (bbox, not pixel-exact) — matches `approximate`. */
  proto.deviceRoomIdAtContentPct = function (contentX, contentY) {
    const mss = this.mapOverlayData?.() ?? this.mapStateSource?.();
    if (!mss || !mss.present || !Array.isArray(mss.rooms)) return null;
    const size = this.mapImageSize?.();
    if (!(Array.isArray(size) && size[0] > 0 && size[1] > 0)) return null;
    const iw = size[0], ih = size[1];
    const sx = iw >= ih ? 100 : (100 * iw) / ih;
    const sy = ih >= iw ? 100 : (100 * ih) / iw;
    const nx = (contentX - (100 - sx) / 2) / sx;
    const ny = (contentY - (100 - sy) / 2) / sy;
    if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return null;   // letterbox bar
    let best = null, bestArea = Infinity;
    for (const r of mss.rooms) {
      const b = r?.bbox;
      if (!Array.isArray(b) || b.length !== 4) continue;
      if (nx >= b[0] && nx <= b[2] && ny >= b[1] && ny <= b[3]) {
        const area = (b[2] - b[0]) * (b[3] - b[1]);
        if (area < bestArea) { bestArea = area; best = r.number; }
      }
    }
    return best;
  };

  /* -- Live pose (Phase B) ------------------------------------------------------
     The snapshot's map_state_source carries the MOVING overlays (robot/dock/current-
     room/path) too, but only as fresh as the slow snapshot cadence — so a cleaning
     robot visibly lags. The card polls get_map_live_pose (~2s, in-memory, loop-safe)
     and stashes the result here; mapOverlayData() folds it over the snapshot so the
     STATIC segmentation (rooms/area/hazards/image_size) stays from the snapshot while
     the moving fields track live. null => no live override (poll off / unsupported). */
  proto._livePose = null;
  // Mascot travel-facing tracker (direction-aware sprite mirror). committed = -1|+1,
  // cand/count = the boustrophedon debounce streak; prevAnchor = last robot_anchor.
  proto._mascotFacing = { committed: 1, cand: 0, count: 0 };
  proto._mascotPrevAnchor = null;
  proto._liveTrail = null;      // OUR position-built cleaning trail (per clean), or null
  proto.setLivePose = function (pose) {
    const next = (pose && pose.present) ? pose : null;
    // Travel direction from the CHANGE in robot_anchor (Eufy exposes no heading),
    // projected through the display rotation to screen-x, debounced, committed. Only
    // while a live anchor is streaming; cleared on dock/loss so a parked mascot can't
    // inherit a stale delta and flip on the next move.
    const anchor = next && Array.isArray(next.robot_anchor) && next.robot_anchor.length === 2
      ? next.robot_anchor
      : null;
    if (anchor && this._mascotPrevAnchor) {
      const sign = mascotFacingSign(
        anchor[0] - this._mascotPrevAnchor[0],
        anchor[1] - this._mascotPrevAnchor[1],
        this.effectiveMapRotation?.() ?? 0,
      );
      this._mascotFacing = commitFacing(this._mascotFacing, sign);
    }
    // OWN cleaning trail (see live-trail.js): the fork's trail caps/sticks after ~a room, so
    // build it from the anchor — accumulate while cleaning, FREEZE while docked (a mid-clean
    // recharge just pauses it). Reset is external: the card calls resetLiveTrail() on a clean
    // dispatch, so a whole multi-room clean is ONE trace and a dock hit never splits it.
    this._liveTrail = accumulateTrail(
      this._liveTrail, anchor, Boolean(next && next.robot_docked), { max: TRAIL_MAX_POINTS },
    );
    this._mascotPrevAnchor = anchor;
    this._livePose = next;
  };
  proto.livePose = function () { return this._livePose; };
  // Committed travel-facing sign: +1 = moving screen-right, -1 = screen-left. The renderer
  // decides the mirror from this + the animals' authored facing (LEFT) + the moonwalk mode.
  proto.mascotFacing = function () { return this._mascotFacing?.committed ?? 1; };
  // OUR position-built cleaning trail (>= 2 points) or null — overrides the fork's capped/
  // sticking trail in mapOverlayData().
  proto.liveTrail = function () {
    return (Array.isArray(this._liveTrail) && this._liveTrail.length >= 2) ? this._liveTrail : null;
  };
  // Start a fresh trace — the card calls this on a clean DISPATCH (room / zone / saved zone),
  // so a whole multi-room clean is one trace and only a new clean wipes it. A mid-clean dock
  // (recharge / strict-order return) does NOT call this, so it never splits the trace.
  proto.resetLiveTrail = function () { this._liveTrail = null; };

  // The overlay source the device-overlay renderers read: the snapshot map_state_source
  // with the live pose's moving fields layered on top (when present). Same normalized
  // frame, so the existing letterbox transform (image_size) still applies unchanged.
  proto.mapOverlayData = function () {
    const base = this.mapStateSource();
    const lp = this._livePose;
    if (!base || !base.present || !lp || !lp.present) return base;
    const merged = { ...base };
    // The live pose OWNS current_room + path when present: clear the stale snapshot values
    // REPLICA RN538E27 -- primary: mapping/map_source.py::apply_live_pose_override.
    // first (mirrors the backend apply_live_pose_override) so a live anchor in a no-room
    // (catch-all) cell, or with no live trail, can't leave the old room highlighted / a
    // lagged trail drawn — the exact "stale in the kitchen" ghost this feature kills.
    delete merged.current_room;
    delete merged.path;
    if (Array.isArray(lp.robot_anchor)) merged.robot_anchor = lp.robot_anchor;
    if (Array.isArray(lp.dock_anchor)) merged.dock_anchor = lp.dock_anchor;
    if (lp.current_room != null) merged.current_room = lp.current_room;
    if (lp.robot_heading != null) merged.robot_heading = lp.robot_heading;
    if (Array.isArray(lp.path)) merged.path = lp.path;
    merged.robot_docked = Boolean(lp.robot_docked);
    // Our position-built trail wins over the fork's (which caps/sticks after ~a room); fall
    // back to the fork trail until we've accumulated enough points of our own.
    const ownTrail = this.liveTrail();
    if (ownTrail) merged.path = ownTrail;
    return merged;
  };

  // Rendered-image dims [w, h] for the overlay letterbox correction (the overlays are
  // normalized to the IMAGE frame, but the live <img> is object-fit:contain inside a
  // SQUARE box). Only the aspect is used. null → card assumes square (no correction).
  proto.mapImageSize = function () {
    const s = this.mapStateSource()?.image_size;
    return (Array.isArray(s) && s.length === 2 && s[0] > 0 && s[1] > 0) ? s : null;
  };

  // Pending optimistic per-layer toggles (cleared once the snapshot catches up),
  // so a checkbox flip is instant across the click → service-ack → refresh window.
  proto._overlayVisOverlay = null;
  proto.mapOverlayVisibility = function () {
    const snap = this.dashboardSnapshot?.()?.map_overlay_visibility ?? {};
    const base = { ...this._OVERLAY_VIS_DEFAULTS, ...snap };
    if (this._overlayVisOverlay) {
      for (const [k, v] of Object.entries(this._overlayVisOverlay)) {
        if (snap[k] === v) delete this._overlayVisOverlay[k]; // backend caught up
        else base[k] = v;
      }
      if (Object.keys(this._overlayVisOverlay).length === 0) this._overlayVisOverlay = null;
    }
    return base;
  };
  proto.isOverlayVisible = function (layer) {
    return Boolean(this.mapOverlayVisibility()[layer]);
  };
  proto.setOverlayVisibilityOptimistic = function (layer, on) {
    if (!this._overlayVisOverlay) this._overlayVisOverlay = {};
    this._overlayVisOverlay[layer] = Boolean(on);
  };
  // Roll back one pending optimistic flip (e.g. the service call failed) so the
  // checkbox + overlay revert to the backend value instead of sticking unsaved.
  proto.clearOverlayVisibilityOptimistic = function (layer) {
    if (!this._overlayVisOverlay) return;
    delete this._overlayVisOverlay[layer];
    if (Object.keys(this._overlayVisOverlay).length === 0) this._overlayVisOverlay = null;
  };

  /**
   * True when the DISPLAYED backdrop is the LIVE device image — the only space the
   * map_state_source overlays are normalized to. Mirrors mapImageUrl()'s live
   * branches: Roborock/no-CV always live; Eufy shows the CV image unless a live
   * source is active, so overlays hide there (they'd misalign). NOT
   * isLiveBackdropActive() (that's the custom-layout-pinned-to-live predicate).
   */
  proto.isLiveImageDisplayed = function () {
    if (!this._liveMapImageUrl?.()) return false;
    const variants = this._mapSegmentsData?.image_variants ?? {};
    const hasCv = Boolean(variants.dark || variants.default || variants.light);
    if (this.segmentationMode?.() === "custom") {
      if (this.activeCustomLayout?.()?.backdrop_source === "live") return true;
      const v = this.activeCustomLayout?.()?.backdrop_variant || "custom";
      if (variants[v]) return false;     // an uploaded custom backdrop is showing
      if (v !== "custom") return true;   // per-layout, not uploaded → live
      return !hasCv;                     // shared "custom": CV fallback if present
    }
    return !hasCv;                       // non-custom: CV variant if present, else live
  };

  /* =========================================================
     VA-RENDERED MAP BACKDROP (Wave 1 — client-side canvas, no dependency)
     =========================================================
     The card draws its OWN full-grid backdrop from the device's room raster
     (get_map_render_data, adapter-driven). The VA owns the frame, so the overlays
     align perfectly (no fork-camera crop). A per-vacuum toggle picks it over the
     live camera; the raster is cached in-memory by version (static; re-fetched only
     when the map changes). Only offered when the adapter supplies a map_render block.
     ========================================================= */

  proto.supportsVaRender = function () {
    return Boolean(this.dashboardSnapshot?.()?.supports_va_render);
  };

  // True when this state drives the EMBEDDED dashboard-card map (the host sets
  // _mapCtx = "card"), vs the sidebar panel. Used to trim controls that don't suit the
  // small card — e.g. the VA-render toggle: the raw camera backdrop is too noisy at card
  // size, so the card always shows the clean VA render and drops the toggle (issue #35).
  proto.embeddedInCard = function () {
    return this._mapCtx === "card";
  };

  proto._useVaRender = null; // null = not yet read from localStorage
  proto._useVaRenderKey = function () {
    return `evcc_va_render_${(this.vacuumObjectId() || "")}`;
  };
  proto.useVaRender = function () {
    if (this._useVaRender === null) {
      try {
        this._useVaRender = localStorage.getItem(this._useVaRenderKey()) === "1";
      } catch (_) {
        this._useVaRender = false;
      }
    }
    return this._useVaRender;
  };
  proto.setUseVaRender = function (on) {
    this._useVaRender = !!on;
    // (Re)enabling drops any cached render data so the binding re-fetches fresh — this
    // is also the retry path after a failed fetch (which stored a present:false sentinel).
    if (on) this._mapRenderData = null;
    try {
      localStorage.setItem(this._useVaRenderKey(), on ? "1" : "0");
    } catch (_) {}
  };
  proto.toggleUseVaRender = function () {
    this.setUseVaRender(!this.useVaRender());
  };

  // In-memory cache of the get_map_render_data response (the raster + decode params).
  proto._mapRenderData = null;
  proto.mapRenderData = function () {
    return this._mapRenderData;
  };
  proto.setMapRenderData = function (rd) {
    this._mapRenderData = (rd && typeof rd === "object") ? rd : null;
  };
  proto.mapRenderVersion = function () {
    return this._mapRenderData?.version ?? null;
  };

  // The VA canvas is the active backdrop right now (toggle on + brand supports it +
  // we have render data to draw).
  proto.isVaRenderActive = function () {
    return this.useVaRender()
        && this.supportsVaRender()
        && Boolean(this.mapRenderData()?.present);
  };

  // Floor-texture paint is a FLAVOR of the VA raster (the same room_pixels canvas), so it
  // only applies once that canvas is the backdrop — floor just swaps each room's flat fill
  // for its floor-type material. Per-vacuum localStorage, mirroring _useVaRender.
  proto._useFloorTexture = null; // null = not yet read from localStorage
  proto._useFloorTextureKey = function () {
    return `evcc_floor_texture_${(this.vacuumObjectId() || "")}`;
  };
  proto.useFloorTexture = function () {
    if (this._useFloorTexture === null) {
      try {
        this._useFloorTexture = localStorage.getItem(this._useFloorTextureKey()) === "1";
      } catch (_) {
        this._useFloorTexture = false;
      }
    }
    return this._useFloorTexture;
  };
  proto.setUseFloorTexture = function (on) {
    this._useFloorTexture = Boolean(on);
    try {
      localStorage.setItem(this._useFloorTextureKey(), on ? "1" : "0");
    } catch (_) {}
  };
  proto.toggleUseFloorTexture = function () {
    this.setUseFloorTexture(!this.useFloorTexture());
  };
  proto.isFloorRenderActive = function () {
    return this.isVaRenderActive() && this.useFloorTexture();
  };

  // Overlays + the layers panel align on ANY grid-frame backdrop: the live device
  // image OR the VA render. (Both are normalized to the same image_size grid.)
  proto.overlaysAligned = function () {
    return (this.isLiveImageDisplayed?.() ?? false) || this.isVaRenderActive();
  };

  proto.updateComposeShape = function (id, patch) {
    const s = this.composeDraft().find((x) => x.id === id);
    if (s) Object.assign(s, patch);
  };

  proto.deleteComposeShape = function (id) {
    this._composeDraft = this.composeDraft().filter((x) => x.id !== id);
    if (this._composeSelectedId === id) this._composeSelectedId = null;
    if (this._composeMergeFrom === id) this._composeMergeFrom = null;
  };

  proto.clearComposeDraft = function () {
    this._composeDraft = [];
    this._composeSelectedId = null;
    this._composeMergeFrom = null;
  };

  // Move / scale / resize a shape — all button-driven (mobile-friendly, no drag).
  // Geometry is pct (0-100); scale + resize keep the shape centred.
  proto.moveComposeShape = function (id, dx, dy) {
    const s = this.composeDraft().find((x) => x.id === id);
    if (!s) return;
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    if (s.type === "circle") {
      s.cx = clamp(s.cx + dx, 0, 100);
      s.cy = clamp(s.cy + dy, 0, 100);
    } else if (s.type === "polygon") {
      const xs = s.points.map((p) => p[0]), ys = s.points.map((p) => p[1]);
      const ddx = clamp(dx, -Math.min(...xs), 100 - Math.max(...xs));
      const ddy = clamp(dy, -Math.min(...ys), 100 - Math.max(...ys));
      s.points = s.points.map(([x, y]) => [x + ddx, y + ddy]);
    } else {
      s.x = clamp(s.x + dx, 0, 100 - s.w);
      s.y = clamp(s.y + dy, 0, 100 - s.h);
    }
  };

  proto.scaleComposeShape = function (id, factor) {
    const s = this.composeDraft().find((x) => x.id === id);
    if (!s) return;
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    if (s.type === "circle") {
      s.r = clamp(s.r * factor, 2, 50);
    } else if (s.type === "polygon") {
      const xs = s.points.map((p) => p[0]), ys = s.points.map((p) => p[1]);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
      const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      s.points = s.points.map(([x, y]) => [
        clamp(cx + (x - cx) * factor, 0, 100),
        clamp(cy + (y - cy) * factor, 0, 100),
      ]);
    } else {
      const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
      s.w = clamp(s.w * factor, 3, 100);
      s.h = clamp(s.h * factor, 3, 100);
      s.x = clamp(cx - s.w / 2, 0, 100 - s.w);
      s.y = clamp(cy - s.h / 2, 0, 100 - s.h);
    }
  };

  proto.resizeComposeShape = function (id, dim, delta) {
    const s = this.composeDraft().find((x) => x.id === id);
    if (!s || s.type !== "rect") return;   // W/H only applies to rectangles
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
    if (dim === "w") {
      s.w = clamp(s.w + delta, 3, 100);
      s.x = clamp(cx - s.w / 2, 0, 100 - s.w);
    } else {
      s.h = clamp(s.h + delta, 3, 100);
      s.y = clamp(cy - s.h / 2, 0, 100 - s.h);
    }
  };

  // Nudge step size (pct). Fine=1 / Med=3 / Coarse=7; move + resize scale by it.
  /* ============================================================
     FLOOR PLACEMENT DRAFT -- what makes the nudge controls a LIVE control.

     `_drawVaFloorRender` reads this in preference to the room's saved `floor_fit`, so
     a nudge repaints the floor on the next frame and the saved value is untouched
     until somebody commits it. That is the whole difference between a control and a
     form field, and it is the half I left out first time round: the persisted
     placement landed without it, so every button changed an invisible draft and the
     floor sat still.

     Modelled on `_furnishedArtDraft`, which solved the same problem for the art
     overlay -- draft seeded from the saved value, renderer reads the draft, an
     explicit save commits it, a map switch discards it.

     Keyed by ROOM, not by material: two rooms sharing a material place it
     independently, which is the entire point of fitting per room.
     ============================================================ */
  proto._floorFitDrafts = null;

  /** The placement in force for a room: the draft if one is open, else null. */
  proto.floorFitDraft = function (roomId) {
    const d = this._floorFitDrafts;
    return d ? (d[String(roomId)] ?? null) : null;
  };

  /** Merge a patch into a room's draft, seeding from `saved` on the first touch.
   *  MERGED because each control moves one axis -- a pan after a zoom keeps the zoom. */
  proto.setFloorFitDraft = function (roomId, patch, saved) {
    if (!this._floorFitDrafts) this._floorFitDrafts = {};
    const key = String(roomId);
    const base = this._floorFitDrafts[key]
      ?? (saved && typeof saved === "object" ? { ...saved } : {});
    // The BASE is normalised too, not just the patch: it can come from a SAVED placement
    // authored before the scale floor existed (one real one did -- 0.30x), and a patch
    // that only touches `tx` would otherwise carry that sub-cover scale forward untouched
    // and keep the arrows dead for a reason the user just tried to fix.
    const next = { ...base, ...normalizeFit(base), ...normalizeFit(patch) };
    this._floorFitDrafts[key] = next;
  };

  /** Back to centred, exact cover -- an EMPTY draft, not a discard. Discarding would
   *  fall back to the SAVED placement, which is the opposite of what a reset asks. */
  proto.resetFloorFitDraft = function (roomId) {
    if (!this._floorFitDrafts) this._floorFitDrafts = {};
    this._floorFitDrafts[String(roomId)] = {};
  };

  /** Throw the draft away and fall back to what is stored. */
  proto.discardFloorFitDrafts = function () { this._floorFitDrafts = null; };

  /* A ROOM'S UNSAVED FLOOR ANGLE.
     Separate from the fit draft because `floor_rotation` is its own stored field, not an
     axis of `floor_fit` -- it predates the placement work, the setup editor writes it,
     and the draw reads it to rotate the mask. Kept as a draft for the same reason the fit
     is: the turn buttons must repaint the floor on the next frame rather than wait for
     the service round-trip and the attribute push back, which is the lag that made an
     earlier version of this panel feel like it had no feedback at all.
     `null` means no draft -- distinct from a draft of 0, which is a real angle. */
  proto._floorRotDrafts = null;

  proto.floorRotDraft = function (roomId) {
    const d = this._floorRotDrafts;
    if (!d) return null;
    const v = d[String(roomId)];
    return typeof v === "number" ? v : null;
  };

  proto.setFloorRotDraft = function (roomId, deg) {
    if (!this._floorRotDrafts) this._floorRotDrafts = {};
    const n = Number(deg);
    if (Number.isFinite(n)) this._floorRotDrafts[String(roomId)] = n;
  };

  proto.discardFloorRotDrafts = function () { this._floorRotDrafts = null; };

  /** Room ids with an open draft, so a save knows what to send and a UI knows to offer. */
  proto.floorFitDraftRoomIds = function () {
    return this._floorFitDrafts ? Object.keys(this._floorFitDrafts) : [];
  };

  /* WHICH ROOM THE PLACEMENT PANEL IS ADJUSTING.

     Its own selection, deliberately not the room editor's. The editor is a full-screen
     modal that COVERS THE MAP -- so keying the panel on it put the control and the floor
     it changes on opposite sides of an overlay, which is the fourth surface this control
     was attached to without a person being able to see both at once. A panel in the side
     column sits BESIDE the map, so the floor repaints where you can watch it. */
  proto._floorPlacementRoomId = null;
  proto.floorPlacementRoomId = function () { return this._floorPlacementRoomId; };
  proto.setFloorPlacementRoomId = function (id) {
    this._floorPlacementRoomId = id == null ? null : String(id);
  };

  proto._floorFitStep = 3;
  proto.floorFitStep = function () { return this._floorFitStep; };
  proto.setFloorFitStep = function (n) {
    const v = Number(n);
    this._floorFitStep = Number.isFinite(v) && v > 0 ? v : 3;
  };

  proto._composeStep = 3;
  proto.composeStep = function () { return this._composeStep; };
  proto.setComposeStep = function (n) { this._composeStep = Number(n) || 3; };

  // Tap-to-place: jump the selected shape's centre to a pct point on the map.
  proto.placeComposeShape = function (id, pctX, pctY) {
    const s = this.composeDraft().find((x) => x.id === id);
    if (!s) return;
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    if (s.type === "circle") {
      s.cx = clamp(pctX, 0, 100);
      s.cy = clamp(pctY, 0, 100);
    } else if (s.type === "polygon") {
      const xs = s.points.map((p) => p[0]), ys = s.points.map((p) => p[1]);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
      const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      this.moveComposeShape(id, pctX - cx, pctY - cy);
    } else {
      s.x = clamp(pctX - s.w / 2, 0, 100 - s.w);
      s.y = clamp(pctY - s.h / 2, 0, 100 - s.h);
    }
  };

  // Map the draft to the set_custom_segments payload. Group-aware: shapes are
  // bucketed by `group` (default = each shape's own id, i.e. one room each), so
  // merge/cut (shared group + op:subtract) drops in later with no change here.
  // anchor: RNNPSKT7  the composer's 2dp CORNER ROUNDING -- the replica set.
  // map-compose-and-viewport.test.mjs carries its own r2() helper repeating the same
  // arithmetic; change the precision here and the test asserts against its own stale
  // copy and stays green.
  proto.composeToSegments = function () {
    const rectCorners = (s) => {
      const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
      const rad = ((s.angle || 0) * Math.PI) / 180, cos = Math.cos(rad), sin = Math.sin(rad);
      const rot = (px, py) => [
        Math.round((cx + (px - cx) * cos - (py - cy) * sin) * 100) / 100,
        Math.round((cy + (px - cx) * sin + (py - cy) * cos) * 100) / 100,
      ];
      return [rot(s.x, s.y), rot(s.x + s.w, s.y), rot(s.x + s.w, s.y + s.h), rot(s.x, s.y + s.h)];
    };
    const groups = {};
    for (const s of this.composeDraft()) {
      const g = s.group ?? s.id;
      (groups[g] = groups[g] || []).push(s);
    }
    return Object.keys(groups).map((gid) => {
      const members = groups[gid];
      // Subtract primitives must be drawn AFTER the fills they carve, whatever
      // order the shapes were added in (Array.sort is stable).
      const ordered = [...members].sort(
        (a, b) => (a.op === "subtract" ? 1 : 0) - (b.op === "subtract" ? 1 : 0),
      );
      // The merged room's link is whichever member carries a room_id (group-mates
      // are kept in sync by assignComposeRoom/mergeComposeShapes).
      const roomMember = members.find((s) => s.room_id != null);
      return {
        id: gid,
        room_id: roomMember ? roomMember.room_id : undefined,
        primitives: ordered.map((s) => {
          const p = s.type === "circle"
            ? { type: "circle", cx: s.cx, cy: s.cy, r: s.r }
            : s.type === "polygon"
              ? { type: "polygon", points: s.points }
              : s.angle
                ? { type: "polygon", points: rectCorners(s) }   // rotated rect -> polygon
                : { type: "rect", x: s.x, y: s.y, w: s.w, h: s.h };
          if (s.op === "subtract") p.op = "subtract";
          return p;
        }),
      };
    });
  };

  // Re-editability: rebuild the draft from saved custom segments as polygon
  // shapes (the backend stores polygons, not the original primitives). Runs
  // once per map (maybeLoadComposeDraft), so it won't clobber an in-progress
  // draft or reload right after a save.
  proto.loadComposeDraftFromSegments = function (data) {
    const draft = [];
    for (const seg of (data?.segments ?? [])) {
      const pts = seg?.polygon_pct;
      if (!Array.isArray(pts) || pts.length < 3) continue;
      draft.push({
        id: String(seg.segment_id ?? `loaded_${draft.length + 1}`),
        type: "polygon",
        points: pts.map((p) => [Number(p[0]), Number(p[1])]),
        room_id: seg.room_id != null ? String(seg.room_id) : undefined,
      });
    }
    this._composeDraft = draft;
    this._composeSelectedId = null;
    this._composeMergeFrom = null;
    this._composeLoadedFor = this._composeKey(data);
    // Advance the id counter past any reloaded draft_N ids so new shapes can't
    // collide with one that came back from a save.
    let maxN = 0;
    for (const s of draft) {
      const m = /(\d+)$/.exec(s.id);
      if (m) maxN = Math.max(maxN, Number(m[1]));
    }
    this._composeNextId = maxN + 1;
  };

  proto._composeKey = function (data) {
    return `${data?.map_id ?? ""}:${data?.active_custom_layout_id ?? ""}`;
  };

  proto.maybeLoadComposeDraft = function (data) {
    if (!data || (data.segmentation_mode ?? "cv") !== "custom") return;
    // Key on map AND active layout — switching layouts reloads that layout's shapes.
    if (this._composeLoadedFor === this._composeKey(data)) return;
    this.loadComposeDraftFromSegments(data);
  };

  // Link the shape to a room (set on the draft; persisted on Save by segment id).
  // Tapping the already-linked room clears it. 1:1 — the chip UI disables rooms
  // already taken by another shape.
  proto.assignComposeRoom = function (id, roomId) {
    const draft = this.composeDraft();
    const s = draft.find((x) => x.id === id);
    if (!s) return;
    const rid = roomId == null ? undefined : String(roomId);
    const next = (s.room_id != null && String(s.room_id) === rid) ? undefined : rid;
    // A room links to a whole merged group, so set it on every group-mate.
    const grp = s.group ?? s.id;
    for (const m of draft) if ((m.group ?? m.id) === grp) m.room_id = next;
  };

  /* =========================================================
     MERGE / CUT
     =========================================================
     Shapes sharing a `group` rasterise into ONE segment (room); a member with
     op:"subtract" carves a hole out of it. Group defaults to a shape's own id,
     so an un-merged shape is its own room. Merge is a two-tap flow (select a
     target, then tap another shape); _composeMergeFrom holds the target while
     the next tap is pending. */
  proto._composeMergeFrom = null;
  proto.composeMergeFrom = function () { return this._composeMergeFrom; };
  proto.startComposeMerge = function (id) { this._composeMergeFrom = id ?? null; };
  proto.cancelComposeMerge = function () { this._composeMergeFrom = null; };

  proto.mergeComposeShapes = function (targetId, memberId) {
    if (!targetId || !memberId || targetId === memberId) return;
    const draft = this.composeDraft();
    const target = draft.find((x) => x.id === targetId);
    const member = draft.find((x) => x.id === memberId);
    if (!target || !member) return;
    const tg = target.group ?? target.id;
    const mg = member.group ?? member.id;
    // Move the member's WHOLE current group into the target's group (so chained
    // merges stay coherent)...
    for (const s of draft) if ((s.group ?? s.id) === mg) s.group = tg;
    // ...then unify the room link across the result (target's wins, else member's).
    const room = target.room_id ?? member.room_id;
    for (const s of draft) if ((s.group ?? s.id) === tg) s.room_id = room;
  };

  proto.splitComposeShape = function (id) {
    const s = this.composeDraft().find((x) => x.id === id);
    if (!s) return;
    s.group = undefined;    // its own segment again
    s.op = undefined;       // a standalone cutout is meaningless
    s.room_id = undefined;  // don't duplicate the group's room link (1:1)
  };

  proto.toggleComposeOp = function (id) {
    const s = this.composeDraft().find((x) => x.id === id);
    if (!s) return;
    s.op = s.op === "subtract" ? undefined : "subtract";
  };

  /* =========================================================
     MOVE SCOPE (room vs piece)
     =========================================================
     When a merged shape is selected, moving can shift the whole room together
     ("room", the default) or just the one piece ("piece"). Shaping (scale /
     resize / rotate) is always per-piece. Standalone shapes ignore the scope. */
  proto._composeMoveScope = "room";
  proto.composeMoveScope = function () { return this._composeMoveScope; };
  proto.setComposeMoveScope = function (scope) {
    this._composeMoveScope = scope === "piece" ? "piece" : "room";
  };

  proto._composeGroupMembers = function (id) {
    const draft = this.composeDraft();
    const s = draft.find((x) => x.id === id);
    if (!s) return [];
    const grp = s.group ?? s.id;
    return draft.filter((x) => (x.group ?? x.id) === grp);
  };

  proto._composeIsMerged = function (id) {
    return this._composeGroupMembers(id).length >= 2;
  };

  // Translate one shape's geometry in place (no clamp — the caller clamps the group).
  proto._translateShape = function (s, ddx, ddy) {
    if (s.type === "circle") { s.cx += ddx; s.cy += ddy; }
    else if (s.type === "polygon") { s.points = s.points.map(([x, y]) => [x + ddx, y + ddy]); }
    else { s.x += ddx; s.y += ddy; }
  };

  // Axis-aligned bbox (pct) over a set of shapes. Rect rotation is ignored here —
  // this only bounds the group-move clamp, which is coarse by design.
  proto._composeShapesBBox = function (shapes) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const grow = (x, y) => {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    };
    for (const s of shapes) {
      if (s.type === "circle") { grow(s.cx - s.r, s.cy - s.r); grow(s.cx + s.r, s.cy + s.r); }
      else if (s.type === "polygon") { for (const [x, y] of s.points) grow(x, y); }
      else { grow(s.x, s.y); grow(s.x + s.w, s.y + s.h); }
    }
    return { minX, minY, maxX, maxY };
  };

  proto.moveComposeGroup = function (id, dx, dy) {
    const members = this._composeGroupMembers(id);
    if (!members.length) return;
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const bb = this._composeShapesBBox(members);
    // Clamp the delta so no member leaves the canvas.
    const ddx = clamp(dx, -bb.minX, 100 - bb.maxX);
    const ddy = clamp(dy, -bb.minY, 100 - bb.maxY);
    for (const s of members) this._translateShape(s, ddx, ddy);
  };

  proto.placeComposeGroup = function (id, pctX, pctY) {
    const members = this._composeGroupMembers(id);
    if (!members.length) return;
    const bb = this._composeShapesBBox(members);
    this.moveComposeGroup(id, pctX - (bb.minX + bb.maxX) / 2, pctY - (bb.minY + bb.maxY) / 2);
  };

  // Scope-aware dispatchers used by the move pad and tap-to-place.
  proto.moveComposeScoped = function (id, dx, dy) {
    if (this._composeMoveScope === "room" && this._composeIsMerged(id)) this.moveComposeGroup(id, dx, dy);
    else this.moveComposeShape(id, dx, dy);
  };
  proto.placeComposeScoped = function (id, pctX, pctY) {
    if (this._composeMoveScope === "room" && this._composeIsMerged(id)) this.placeComposeGroup(id, pctX, pctY);
    else this.placeComposeShape(id, pctX, pctY);
  };

  // Rotate (deg). Rects carry an angle (applied at render + baked to a polygon on
  // save); polygons rotate their points about the bbox centre; circles no-op.
  proto.rotateComposeShape = function (id, deg) {
    const s = this.composeDraft().find((x) => x.id === id);
    if (!s || s.type === "circle") return;
    if (s.type === "rect") {
      s.angle = ((((s.angle || 0) + deg) % 360) + 360) % 360;
      return;
    }
    const xs = s.points.map((p) => p[0]), ys = s.points.map((p) => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const rad = (deg * Math.PI) / 180, cos = Math.cos(rad), sin = Math.sin(rad);
    s.points = s.points.map(([x, y]) => [
      Math.round((cx + (x - cx) * cos - (y - cy) * sin) * 100) / 100,
      Math.round((cy + (x - cx) * sin + (y - cy) * cos) * 100) / 100,
    ]);
  };

  proto._getSegmentIds = function () {
    if (!this._selectedSegmentIds) this._selectedSegmentIds = new Set();
    return this._selectedSegmentIds;
  };

  proto.selectedSegmentIds = function () {
    return this._getSegmentIds();
  };

  proto.isSegmentSelected = function (segmentId) {
    return this._getSegmentIds().has(String(segmentId));
  };

  proto.toggleSegmentSelected = function (segmentId) {
    const ids = this._getSegmentIds();
    const id = String(segmentId);
    if (ids.has(id)) {
      ids.delete(id);
    } else {
      ids.add(id);
    }
  };

  proto.clearSegmentSelection = function () {
    this._getSegmentIds().clear();
  };

  proto.enableSegmentForRoom = function (roomId) {
    const segId = this.segmentIdForRoom(roomId);
    if (segId) this._getSegmentIds().add(String(segId));
  };

  proto.disableSegmentForRoom = function (roomId) {
    const segId = this.segmentIdForRoom(roomId);
    if (segId) this._getSegmentIds().delete(String(segId));
  };

  proto.selectedSegments = function () {
    const segs = this.mapSegments();
    const result = [];
    for (const id of this._getSegmentIds()) {
      const seg = segs.find((s) => String(s.segment_id) === id);
      if (seg) result.push(seg);
    }
    return result;
  };

  /* =========================================================
     CONFIG VIEW STATE
     ========================================================= */

  proto._configSelectedSegmentId = null;

  proto.configSelectedSegmentId = function () {
    return this._configSelectedSegmentId;
  };

  proto.setConfigSelectedSegmentId = function (id) {
    this._configSelectedSegmentId = id != null ? String(id) : null;
  };

  /* =========================================================
     SEGMENT ↔ ROOM ASSOCIATIONS
     =========================================================
     One-to-one: each segment maps to at most one room and vice versa.
     Stored in localStorage per vacuum+map combination.
     ========================================================= */

  // Local optimistic-update overlay on top of the backend's canonical
  // segment_room_links map. Each segment payload from the backend
  // already carries its `room_id` field when linked; this Map only
  // exists so a freshly-clicked link is visible before the service
  // round-trip resolves. Cleared whenever fresh segments arrive.
  proto._segmentRoomOverlay = null;

  proto._segRoomLegacyKey = function () {
    const mapId = this._mapSegmentsData?.map_id ?? "unknown";
    const vacId = (this.vacuumObjectId() || "");
    return `evcc_seg_rooms_${vacId}_${mapId}`;
  };

  proto._ensureSegmentRoomOverlay = function () {
    if (!this._segmentRoomOverlay) this._segmentRoomOverlay = new Map();
    return this._segmentRoomOverlay;
  };

  /**
   * Read legacy localStorage segment-room links if any exist. Returns
   * a plain `{segment_id: room_id}` dict, or null if nothing's stored.
   *
   * The actual migration (push to backend + clear localStorage) lives
   * in the action layer (`getMapSegments` in actions/map.js) — state
   * has no card back-reference for service calls. This helper just
   * surfaces the data; the action drives the round-trip.
   */
  proto.getLegacySegmentRoomLinks = function () {
    try {
      const raw = localStorage.getItem(this._segRoomLegacyKey());
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;
      return parsed;
    } catch (_) {
      return null;
    }
  };

  proto.clearLegacySegmentRoomLinks = function () {
    try { localStorage.removeItem(this._segRoomLegacyKey()); } catch (_) {}
  };

  proto.roomIdForSegment = function (segmentId) {
    const segIdStr = String(segmentId);
    // Backend payload is canonical when present.
    const seg = this.mapSegments().find(
      (s) => String(s.segment_id) === segIdStr
    );
    if (seg?.room_id != null) return String(seg.room_id);
    // Optimistic overlay covers the gap between user click and backend ack.
    return this._segmentRoomOverlay?.get(segIdStr) ?? null;
  };

  proto.segmentIdForRoom = function (roomId) {
    const roomStr = String(roomId);
    const fromBackend = this.mapSegments().find(
      (s) => s.room_id != null && String(s.room_id) === roomStr
    );
    if (fromBackend) return String(fromBackend.segment_id);
    if (this._segmentRoomOverlay) {
      for (const [segId, rId] of this._segmentRoomOverlay) {
        if (rId === roomStr) return segId;
      }
    }
    return null;
  };

  /**
   * Optimistic local update. The binding fires the backend service
   * call right after this returns — state has no card back-reference,
   * so the persistence side is orchestrated from the binding layer
   * (where both `card._state` and `card.setSegmentRoomLink` are
   * available).
   */
  proto.assignSegmentRoom = function (segmentId, roomId) {
    const segId = String(segmentId);
    const rId   = String(roomId);
    const overlay = this._ensureSegmentRoomOverlay();
    // Enforce 1:1 in the overlay too (matches backend's enforcement).
    for (const [s, r] of overlay) {
      if (r === rId && s !== segId) overlay.delete(s);
    }
    overlay.set(segId, rId);
  };

  proto.unassignSegmentRoom = function (segmentId) {
    this._ensureSegmentRoomOverlay().delete(String(segmentId));
  };

  proto.configSelectedSegment = function () {
    const id = this._configSelectedSegmentId;
    if (!id) return null;
    return this.mapSegments().find((s) => String(s.segment_id) === id) ?? null;
  };

  /* =========================================================
     ACTION STATUS
     ========================================================= */

  proto._mapActionStatus = null;

  proto.mapActionStatus = function () {
    return this._mapActionStatus;
  };

  proto.setMapActionStatus = function (status) {
    this._mapActionStatus = status;
  };

  proto.clearMapActionStatus = function () {
    this._mapActionStatus = null;
  };

  /* =========================================================
     PER-VARIANT DELETE CONFIRMATION
     =========================================================
     Backed by the confirmation registry. Keys take the shape
     "map-config.delete-variant.<variant>", so multiple variants
     could in theory be armed, but the shim enforces single-arm
     semantics by clearing siblings before arming a new one.
     The registry handles the 5 s auto-clear (no more
     card._mapVariantDeleteArmTimer bookkeeping on the binding).
     ========================================================= */
  const VARIANT_DELETE_PREFIX = "map-config.delete-variant.";

  proto.armMapVariantDelete = function (variant) {
    const v = variant ? String(variant) : null;
    if (!v) return;
    // Only one variant armed at a time — drop any sibling first.
    this.disarmConfirmationsWithPrefix?.(VARIANT_DELETE_PREFIX);
    // No grace window — original code didn't have one for variant
    // delete; the risk of accidental fire is lower than mid-job
    // cancel because the file is recoverable via re-upload.
    this.armConfirmation?.(`${VARIANT_DELETE_PREFIX}${v}`, { ttl: 5000, grace: 0 });
  };

  proto.clearMapVariantDeleteArm = function () {
    this.disarmConfirmationsWithPrefix?.(VARIANT_DELETE_PREFIX);
  };

  proto.mapVariantDeleteArmed = function () {
    const key = this.firstArmedConfirmationKey?.(VARIANT_DELETE_PREFIX);
    return key ? key.slice(VARIANT_DELETE_PREFIX.length) : null;
  };

  proto.isMapVariantDeleteArmed = function (variant) {
    if (!variant) return false;
    return this.isConfirmationArmed?.(`${VARIANT_DELETE_PREFIX}${String(variant)}`) === true;
  };

  proto.mapNudgeStep = function () {
    const variants = this._mapSegmentsData?.image_variants ?? {};
    const variant = variants.dark ?? variants.default ?? variants.light;
    const w = variant?.width ?? 1000;
    const h = variant?.height ?? 1000;
    return {
      x: Math.max(1, Math.round(w * 0.005)),
      y: Math.max(1, Math.round(h * 0.005)),
    };
  };

  /* =========================================================
     ZOOM / PAN STATE
     =========================================================
     Transform is: translate(tx, ty) scale(zoom)
     with transform-origin: 0 0 on the .evcc-map-layers element.

     A point at layers-local coord (lx, ly) appears at
     container coord: (tx + lx * zoom, ty + ly * zoom).
     ========================================================= */

  proto._mapZoom = 1;
  proto._mapTranslateX = 0;
  proto._mapTranslateY = 0;
  proto._mapTransformLoaded = false;
  proto._xformMapId = null;   // last real map id the pinned transform was settled for (reset-on-switch guard)

  // Pinned pan/zoom (per-device viewport pref) — localStorage, like _useVaRender. Keyed per
  // vacuum AND context: the sidebar panel and the embedded dashboard-card map have different
  // container sizes and translate is in container px, so each pins its own view. `_mapCtx`
  // is set by the embedded map host ("card"); the panel leaves it default ("panel").
  proto._mapTransformKey = function () {
    const ctx = this._mapCtx || "panel";
    return `evcc_map_xform_${ctx}_${(this.vacuumObjectId() || "")}`;
  };
  proto._loadMapTransform = function () {
    if (this._mapTransformLoaded) return;
    this._mapTransformLoaded = true;
    try {
      const raw = localStorage.getItem(this._mapTransformKey());
      if (!raw) return;
      const v = JSON.parse(raw);
      const z = Number(v?.z), tx = Number(v?.tx), ty = Number(v?.ty);
      if (Number.isFinite(z) && Number.isFinite(tx) && Number.isFinite(ty)) {
        this._mapZoom = Math.max(0.5, Math.min(8, z));
        this._mapTranslateX = tx;
        this._mapTranslateY = ty;
      }
    } catch (_) {}
  };
  proto._persistMapTransform = function () {
    // Debounced: a pan drag calls applyMapPan continuously; coalesce the writes.
    if (this._mapXformSaveTimer) clearTimeout(this._mapXformSaveTimer);
    this._mapXformSaveTimer = setTimeout(() => {
      this._mapXformSaveTimer = null;
      try {
        localStorage.setItem(this._mapTransformKey(), JSON.stringify({
          z: this._mapZoom, tx: this._mapTranslateX, ty: this._mapTranslateY,
        }));
      } catch (_) {}
    }, 250);
  };

  // Flush a pending debounced save NOW (called on teardown): a pan/zoom in the last
  // 250ms isn't lost, and the timer can't fire (writing localStorage) after the host
  // element is gone. No-op when nothing is queued (e.g. right after a reset).
  proto.flushMapTransform = function () {
    if (!this._mapXformSaveTimer) return;
    clearTimeout(this._mapXformSaveTimer);
    this._mapXformSaveTimer = null;
    try {
      localStorage.setItem(this._mapTransformKey(), JSON.stringify({
        z: this._mapZoom, tx: this._mapTranslateX, ty: this._mapTranslateY,
      }));
    } catch (_) {}
  };

  // Getters lazy-restore the saved view on first read (the first render), then return live state.
  proto.mapZoom = function () { this._loadMapTransform(); return this._mapZoom; };
  proto.mapTranslateX = function () { this._loadMapTransform(); return this._mapTranslateX; };
  proto.mapTranslateY = function () { this._loadMapTransform(); return this._mapTranslateY; };

  proto.resetMapTransform = function () {
    if (this._mapXformSaveTimer) { clearTimeout(this._mapXformSaveTimer); this._mapXformSaveTimer = null; }
    this._mapZoom = 1;
    this._mapTranslateX = 0;
    this._mapTranslateY = 0;
    this._mapTransformLoaded = true;   // a later getter must NOT reload the now-cleared saved view
    try { localStorage.removeItem(this._mapTransformKey()); } catch (_) {}
  };

  proto.applyMapZoom = function (newZoom, originX, originY) {
    this._loadMapTransform();
    const clamped = Math.max(0.5, Math.min(8, newZoom));
    const ratio = clamped / this._mapZoom;
    this._mapTranslateX = originX - (originX - this._mapTranslateX) * ratio;
    this._mapTranslateY = originY - (originY - this._mapTranslateY) * ratio;
    this._mapZoom = clamped;
    this._persistMapTransform();
  };

  proto.applyMapPan = function (dx, dy) {
    this._loadMapTransform();
    this._mapTranslateX += dx;
    this._mapTranslateY += dy;
    this._persistMapTransform();
  };

  // Clamp the pinned translate to the CURRENT container so the scaled content can
  // never be pushed fully off-screen. `viewW`/`viewH` are the container's CSS px
  // (== the untransformed .evcc-map-layers box, which is inset:0). With
  // transform-origin 0 0 the scaled content spans [tx, tx + viewW*z]; we keep a
  // MAP_VIEW_MARGIN_PX slice of it inside [0, viewW] (same for y). Pure on the
  // viewport size — callers measure the live rect (a resize between save and a
  // later reload would otherwise strand a px translate). Returns true iff a value
  // changed, so the caller can persist the correction. No-op without a real size.
  proto.clampMapTransform = function (viewW, viewH) {
    this._loadMapTransform();
    if (!(viewW > 0) || !(viewH > 0)) return false;
    const z = this._mapZoom;
    const mx = Math.min(MAP_VIEW_MARGIN_PX, viewW / 2);
    const my = Math.min(MAP_VIEW_MARGIN_PX, viewH / 2);
    // lo: content's right/bottom edge stays >= margin; hi: its left/top edge stays
    // <= viewport - margin. lo <= hi for any z >= 0 with margin < half-viewport.
    const clamp = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.min(Math.max(v, lo), hi));
    const nx = clamp(this._mapTranslateX, mx - viewW * z, viewW - mx);
    const ny = clamp(this._mapTranslateY, my - viewH * z, viewH - my);
    const changed = nx !== this._mapTranslateX || ny !== this._mapTranslateY;
    this._mapTranslateX = nx;
    this._mapTranslateY = ny;
    return changed;
  };

  /* =========================================================
     DOT ANCHOR — per room, backend-persisted
     =========================================================
     Anchor is a pct position (0-100 space) for where the
     presence dot renders when the robot is in that room.
     Defaults to polygon centroid (computed in renderer).

     Storage moved from browser localStorage to the backend
     so anchors follow the user across browsers and devices.
     The card reads the canonical map from
     `_mapSegmentsData.companion_anchors` (which the backend
     enriches into the segments response). An optimistic
     overlay covers the user-click → service-ack window.
     ========================================================= */

  proto._dotAnchorOverlay = null;
  proto._mapAnchorMode    = false;

  proto._dotAnchorLegacyKey = function () {
    const mapId = this._mapSegmentsData?.map_id ?? "unknown";
    const vacId = (this.vacuumObjectId() || "");
    return `evcc_dot_anchors_${vacId}_${mapId}`;
  };

  proto._ensureDotAnchorOverlay = function () {
    if (!this._dotAnchorOverlay) this._dotAnchorOverlay = new Map();
    return this._dotAnchorOverlay;
  };

  /**
   * Surface legacy localStorage anchors so the action layer can push
   * them to the backend. Returns `{room_id: {pct_x, pct_y}}` or null.
   * State has no card back-reference, so the migration round-trip is
   * orchestrated by `getMapSegments` in actions/map.js.
   */
  proto.getLegacyDotAnchors = function () {
    try {
      const raw = localStorage.getItem(this._dotAnchorLegacyKey());
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;
      return parsed;
    } catch (_) {
      return null;
    }
  };

  proto.clearLegacyDotAnchors = function () {
    try { localStorage.removeItem(this._dotAnchorLegacyKey()); } catch (_) {}
  };

  proto.roomDotAnchor = function (roomId) {
    const idStr = String(roomId);
    // Optimistic overlay covers click → ack window.
    if (this._dotAnchorOverlay?.has(idStr)) {
      return this._dotAnchorOverlay.get(idStr);
    }
    // Backend-canonical: rides along on the segments payload.
    const fromBackend = this._mapSegmentsData?.companion_anchors?.[idStr];
    return fromBackend ?? null;
  };

  /**
   * Optimistic local update. Binding fires the backend save right
   * after this returns.
   */
  proto.setRoomDotAnchor = function (roomId, pct_x, pct_y) {
    const idStr = String(roomId);
    this._ensureDotAnchorOverlay().set(idStr, { pct_x, pct_y });
  };

  proto.isMapAnchorMode = function () { return this._mapAnchorMode; };
  proto.setMapAnchorMode = function (v) { this._mapAnchorMode = Boolean(v); };

  /* =========================================================
     CURRENT MAP ROOM
     =========================================================
     Determines which room the robot is in by checking raw
     vacuum coordinates against each room's learned bounds.
     Uses the same margin as the backend BOUNDS_MARGIN = 50.
     ========================================================= */

  proto.currentMapRoom = function () {
    const pos = this.rawRobotPosition?.();
    if (!pos || pos.x == null || pos.y == null) return null;

    const rooms  = this.getRoomsForActiveMap?.() ?? [];
    const MARGIN = 50;

    for (const room of rooms) {
      if (room.is_transition || room.isTransition) continue;
      const b = room.bounds;
      if (!b) continue;
      if (
        pos.x >= b.min_x - MARGIN && pos.x <= b.max_x + MARGIN &&
        pos.y >= b.min_y - MARGIN && pos.y <= b.max_y + MARGIN
      ) {
        return room;
      }
    }
    return null;
  };

  proto._configSelectedVertexIndex = null;

  proto.configSelectedVertexIndex = function () {
    return this._configSelectedVertexIndex;
  };

  proto.setConfigSelectedVertexIndex = function (idx) {
    this._configSelectedVertexIndex = idx != null ? Number(idx) : null;
  };

  /* =========================================================
     ANIMAL SELECTION — which animal-svg companion to show
     =========================================================
     Persisted per vacuum in localStorage. Defaults to "cat".
     Available values come from the animal-svg registry:
     cat | dog | raccoon | parrot | snake
     ========================================================= */

  proto._mapAnimalSelection = null; // null = not yet read

  proto._animalSelectionKey = function () {
    return `evcc_animal_${(this.vacuumObjectId() || "")}`;
  };

  proto.mapAnimalSelection = function () {
    if (this._mapAnimalSelection === null) {
      try {
        this._mapAnimalSelection =
          localStorage.getItem(this._animalSelectionKey()) ?? "cat";
      } catch (_) {
        this._mapAnimalSelection = "cat";
      }
    }
    return this._mapAnimalSelection;
  };

  proto.setMapAnimalSelection = function (animal) {
    this._mapAnimalSelection = animal;
    try {
      localStorage.setItem(this._animalSelectionKey(), animal);
    } catch (_) {}
  };

  /* =========================================================
     ANIMAL SCALE
     =========================================================
     Multiplier applied to the base icon dimensions (64 × 44 px).
     Range: 0.5 – 3.0, step 0.25, default 1.0.
     Persisted per vacuum in localStorage.
     ========================================================= */

  proto._mapAnimalScale = null; // null = not yet read

  proto._animalScaleKey = function () {
    return `evcc_animal_scale_${(this.vacuumObjectId() || "")}`;
  };

  proto.mapAnimalScale = function () {
    if (this._mapAnimalScale === null) {
      try {
        const raw = parseFloat(localStorage.getItem(this._animalScaleKey()));
        this._mapAnimalScale = isFinite(raw) ? raw : 1.0;
      } catch (_) {
        this._mapAnimalScale = 1.0;
      }
    }
    return this._mapAnimalScale;
  };

  proto.setMapAnimalScale = function (scale) {
    const clamped = Math.max(0.5, Math.min(3.0, Number(scale)));
    this._mapAnimalScale = clamped;
    try {
      localStorage.setItem(this._animalScaleKey(), String(clamped));
    } catch (_) {}
  };

  /* =========================================================
     MASCOT ON / OFF  (per vacuum, localStorage)
     =========================================================
     Separate from the animal SELECTION so toggling off then on keeps the chosen
     animal. Default on. */
  proto._mapAnimalEnabled = null; // null = not yet read
  proto._animalEnabledKey = function () {
    return `evcc_animal_on_${(this.vacuumObjectId() || "")}`;
  };
  proto.mapAnimalEnabled = function () {
    if (this._mapAnimalEnabled === null) {
      try {
        this._mapAnimalEnabled = localStorage.getItem(this._animalEnabledKey()) !== "0";
      } catch (_) {
        this._mapAnimalEnabled = true;
      }
    }
    return this._mapAnimalEnabled;
  };
  proto.setMapAnimalEnabled = function (on) {
    this._mapAnimalEnabled = !!on;
    try {
      localStorage.setItem(this._animalEnabledKey(), on ? "1" : "0");
    } catch (_) {}
  };
  /* ISSUE #82 — collapse the companion CONTROL ROW, PERSISTED per robot.
     Deliberately NOT the session-only shape of `isLiveQueueCollapsed`: the reporter's ask
     is "I do not need this", and a setting that forgets on every reload does not answer
     that — they would re-collapse it forever. So it stores, like every sibling mascot
     setting beside it (`evcc_animal_on_`, `evcc_animal_scale_`, `evcc_animal_follow_`),
     and keys on the VACUUM so two robots can differ.
     DEFAULT IS EXPANDED. Absent must read as "not collapsed", so the test is `=== "1"`
     rather than truthiness — a user who never touched this still sees the controls, and
     a cleared localStorage degrades to the default rather than hiding a row they never
     asked to hide.
     LOCAL TO ONE BROWSER, which is worth saying out loud because it is the limit of this
     mechanism, not an oversight: nothing here follows the user to another device. */
  proto._mascotBarCollapsed = null; // null = not yet read

  proto._mascotBarKey = function () {
    return `evcc_mascot_bar_collapsed_${(this.vacuumObjectId() || "")}`;
  };

  proto.isMascotBarCollapsed = function () {
    if (this._mascotBarCollapsed === null) {
      try {
        this._mascotBarCollapsed = localStorage.getItem(this._mascotBarKey()) === "1";
      } catch (_) {
        this._mascotBarCollapsed = false;
      }
    }
    return this._mascotBarCollapsed;
  };

  proto.setMascotBarCollapsed = function (on) {
    this._mascotBarCollapsed = !!on;
    try {
      localStorage.setItem(this._mascotBarKey(), on ? "1" : "0");
    } catch (_) {}
  };

  proto.toggleMascotBarCollapsed = function () {
    this.setMascotBarCollapsed(!this.isMascotBarCollapsed());
  };

  proto.toggleMapAnimalEnabled = function () {
    this.setMapAnimalEnabled(!this.mapAnimalEnabled());
  };

  /* Mascot FOLLOWS the live robot pixel (rides robot_anchor, replacing the position
     dot) vs. homing to rooms / the dock spot. Default OFF — the existing room/dock
     behavior (and the draggable dock spot) is unchanged unless turned on. When docked
     the mascot still homes to the dock spot in BOTH modes, so dragging survives. */
  proto._mapAnimalFollowsRobot = null; // null = not yet read
  proto._animalFollowsRobotKey = function () {
    return `evcc_animal_follow_${(this.vacuumObjectId() || "")}`;
  };
  proto.mapAnimalFollowsRobot = function () {
    if (this._mapAnimalFollowsRobot === null) {
      try {
        this._mapAnimalFollowsRobot = localStorage.getItem(this._animalFollowsRobotKey()) === "1";
      } catch (_) {
        this._mapAnimalFollowsRobot = false;
      }
    }
    return this._mapAnimalFollowsRobot;
  };
  proto.setMapAnimalFollowsRobot = function (on) {
    this._mapAnimalFollowsRobot = !!on;
    try {
      localStorage.setItem(this._animalFollowsRobotKey(), on ? "1" : "0");
    } catch (_) {}
  };
  proto.toggleMapAnimalFollowsRobot = function () {
    this.setMapAnimalFollowsRobot(!this.mapAnimalFollowsRobot());
  };

  /* ---- Mascot physics: Normal universe vs Moonwalk mode (per vacuum, localStorage) ----
     OFF (default) = "Normal universe": the sprite faces its travel direction (mascotFacing).
     ON = "Moonwalk mode": the sprite faces the OPPOSITE of travel, so it glides backward. */
  proto._mapAnimalMoonwalk = null; // null = not yet read
  proto._animalMoonwalkKey = function () {
    return `evcc_animal_moonwalk_${(this.vacuumObjectId() || "")}`;
  };
  proto.mapAnimalMoonwalk = function () {
    if (this._mapAnimalMoonwalk === null) {
      try {
        this._mapAnimalMoonwalk = localStorage.getItem(this._animalMoonwalkKey()) === "1";
      } catch (_) {
        this._mapAnimalMoonwalk = false;
      }
    }
    return this._mapAnimalMoonwalk;
  };
  proto.setMapAnimalMoonwalk = function (on) {
    this._mapAnimalMoonwalk = !!on;
    try {
      localStorage.setItem(this._animalMoonwalkKey(), on ? "1" : "0");
    } catch (_) {}
  };
  proto.toggleMapAnimalMoonwalk = function () {
    this.setMapAnimalMoonwalk(!this.mapAnimalMoonwalk());
  };

  /* =========================================================
     ROOM LABELS ON / OFF  (per vacuum, localStorage)
     =========================================================
     VA draws its own room-name labels over the map. A live backdrop (e.g. the
     eufy-clean fork's camera map) already bakes in its OWN room labels, so VA's
     would stack on top into noise — this toggle hides VA's labels. Default on. */
  proto._mapRoomLabelsEnabled = null; // null = not yet read
  proto._roomLabelsEnabledKey = function () {
    return `evcc_map_labels_${(this.vacuumObjectId() || "")}`;
  };
  proto.mapRoomLabelsEnabled = function () {
    if (this._mapRoomLabelsEnabled === null) {
      try {
        this._mapRoomLabelsEnabled = localStorage.getItem(this._roomLabelsEnabledKey()) !== "0";
      } catch (_) {
        this._mapRoomLabelsEnabled = true;
      }
    }
    return this._mapRoomLabelsEnabled;
  };
  proto.setMapRoomLabelsEnabled = function (on) {
    this._mapRoomLabelsEnabled = !!on;
    try {
      localStorage.setItem(this._roomLabelsEnabledKey(), on ? "1" : "0");
    } catch (_) {}
  };
  proto.toggleMapRoomLabelsEnabled = function () {
    this.setMapRoomLabelsEnabled(!this.mapRoomLabelsEnabled());
  };

  /* =========================================================
     FLOOR TEXTURES ON / OFF  (per vacuum, localStorage)
     =========================================================
     Two INDEPENDENT toggles — the map polygons and the room-card layers are
     controlled separately. Each first read seeds from the legacy unified key
     (evcc_floor_tex_<vac>) so an existing on/off preference carries over to
     both. Default on. */
  proto._mapFloorTextureEnabled  = null; // null = not yet read
  proto._roomFloorTextureEnabled = null;
  proto._floorTexKey = function (which) {
    return `evcc_floor_tex_${which}_${(this.vacuumObjectId() || "")}`;
  };
  proto._readFloorTex = function (which) {
    try {
      const v = localStorage.getItem(this._floorTexKey(which));
      if (v !== null) return v !== "0";
      // Migrate from the legacy unified key (absent => default on).
      const legacy = localStorage.getItem(`evcc_floor_tex_${(this.vacuumObjectId() || "")}`);
      return legacy !== "0";
    } catch (_) {
      return true;
    }
  };
  proto._writeFloorTex = function (which, on) {
    try { localStorage.setItem(this._floorTexKey(which), on ? "1" : "0"); } catch (_) {}
  };

  proto.mapFloorTextureEnabled = function () {
    if (this._mapFloorTextureEnabled === null) this._mapFloorTextureEnabled = this._readFloorTex("map");
    return this._mapFloorTextureEnabled;
  };
  proto.setMapFloorTextureEnabled = function (on) {
    this._mapFloorTextureEnabled = !!on;
    this._writeFloorTex("map", !!on);
  };
  proto.toggleMapFloorTextureEnabled = function () {
    this.setMapFloorTextureEnabled(!this.mapFloorTextureEnabled());
  };

  proto.roomFloorTextureEnabled = function () {
    if (this._roomFloorTextureEnabled === null) this._roomFloorTextureEnabled = this._readFloorTex("rooms");
    return this._roomFloorTextureEnabled;
  };
  proto.setRoomFloorTextureEnabled = function (on) {
    this._roomFloorTextureEnabled = !!on;
    this._writeFloorTex("rooms", !!on);
  };
  proto.toggleRoomFloorTextureEnabled = function () {
    this.setRoomFloorTextureEnabled(!this.roomFloorTextureEnabled());
  };
}
