// Vacuum Agent — Dashboard Mode: a compact, embeddable multi-room control card.
//
// Drop it on a dashboard (next to the lights) to pick rooms + per-room settings,
// run a saved profile or a vendor-app scene, and start / dock — without opening
// the full sidebar panel. Sibling to the single-room eufy-room-card; both share
// the helpers in ./_shared.js. The run-launcher logic is the pure, unit-tested
// module ./dashboard-dispatch.js — this element only renders + executes its plan.
//
// CONTRACT: arm-only. Toggling rooms / picking a profile or scene mutates card
// LOCAL state only; nothing reaches the vacuum until Start. (Load-bearing for the
// Eufy scene, where select_option IS the run.) Exactly one run SOURCE is ever
// armed — see dashboard-dispatch.nextArmed.

import {
  translate, resolveLang, ensureLocalesLoaded, applyDir,
  esc, vocab, roomSwitchesFor, adapterOptions, adapterRange, committedRoomFields, isMopMode,
  chipRow, sliderRow, SLIDER_ROW_CSS, callResponse, registerCard, defineCard, stripNull,
  renderThemePanelLink, wireThemePanelLink, THEME_PANEL_LINK_CSS, renderLangControl, wireLangControl, LANG_CSS, getStoredLang, setStoredLang, GRID_DASHBOARD_CARD,
  applyCardThemeVars } from "./_shared.js";
// ISSUE #65 -- this card owns its CSS and shipped with NO --evcc-* defined, so every
// evcc token reference in it fell through to its white-alpha fallback and the card rendered
// invisible on a light HA theme. Same gap as the standalone map embed, same repair:
// define the tokens here rather than re-inking each fallback.
import { foundationTokens } from "../styles/foundation.js";
import { applyVaThemeToCard } from "../styles/card-theme.js";
// See room-card.js: --evcc-animal-* are bare hsl() components, not colours.
import { animalHslComponents } from "../styles/apply-tokens.js";
import { emptyArmed, nextArmed, planStart, armedIsValid } from "./dashboard-dispatch.js";
import { draftsToNormalizedRects, normRotation, ZONE_MAX_FALLBACK } from "./zone-geometry.js";
import { dashboardSuggestion } from "./card-suggestions.js";
import { canZoneRepeat } from "./zone-repeat.js";
import { deriveSequenceRowState, findCleanOrderSensor, findOverrideSwitch } from "../state/sequence-override.js";
import { entityDisplayName } from "../state/entity-display-name.js";


/* Build-injected cache-bust token for the lazily-imported map bundle (esbuild
   --define __MAP_VER__, keyed to that bundle's own bytes). "dev" unbundled. */
const MAP_VER = (typeof __MAP_VER__ !== "undefined") ? __MAP_VER__ : "dev";

import { DASHBOARD_CARD_NAME as CARD_NAME } from "../constants.js";
const CARD_EDITOR = "vacuum-agent-dashboard-editor";
const DOMAIN      = "eufy_vacuum";

/* ================================================================
   EDITOR
   ================================================================ */

class EufyDashboardCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hass = null;
    this._config = {};
  }

  setConfig(config) { this._config = config ?? {}; this._render(); }

  set hass(hass) {
    this._hass = hass;
    ensureLocalesLoaded(() => this._render());
    this._render();
  }

  t(key, vars) { return translate(resolveLang(this._hass, this._config), key, vars); }

  _vacuumEntities() {
    if (!this._hass) return [];
    return Object.keys(this._hass.states).filter((id) => id.startsWith("vacuum.")).sort();
  }

  _fire(config) {
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
  }

  _render() {
    const vacuums = this._vacuumEntities();
    const selected = this._config.vacuum_entity_id ?? "";
    const bool = (k, dflt) => (this._config[k] ?? dflt) !== false;

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; font-family: var(--paper-font-body1_-_font-family, sans-serif); }
        .field { display: flex; flex-direction: column; gap: 4px; margin-bottom: 16px; }
        label { font-size: 0.80rem; font-weight: 500; color: var(--secondary-text-color, #888); text-transform: uppercase; letter-spacing: 0.04em; }
        select, input[type=text] {
          width: 100%; box-sizing: border-box; padding: 8px 10px;
          border: 1px solid var(--divider-color, rgba(255,255,255,0.12)); border-radius: 6px;
          background: var(--card-background-color, #1c2127); color: var(--primary-text-color, #f0f2f5);
          font-size: 0.92rem; appearance: none; -webkit-appearance: none;
        }
        .toggles { display: flex; flex-direction: column; gap: 10px; }
        .toggle { display: flex; align-items: center; gap: 8px; font-size: 0.9rem; color: var(--primary-text-color, #f0f2f5); }
        /* ISSUE #82 -- the companion toggle is a CHILD of "Show map": with no map there
           is no companion either way. The indent is the whole explanation, which is why
           it does not need a hint line of its own. */
        .toggle.sub { margin-inline-start: 22px; }
        .hint { font-size: 0.75rem; color: var(--secondary-text-color, #888); margin-top: 2px; }
        ${THEME_PANEL_LINK_CSS}
      </style>

      <div class="field">
        <label>${this.t("room_card.editor_vacuum_label")}</label>
        <select id="vacuum">
          <option value="" disabled ${!selected ? "selected" : ""}>${this.t("room_card.editor_pick_vacuum")}</option>
          ${vacuums.map((v) => `<option value="${esc(v)}" ${v === selected ? "selected" : ""}>${esc(v)}</option>`).join("")}
        </select>
      </div>

      <div class="field">
        <label>${this.t("vacuum_card.editor_title_label")} <span style="font-weight:400;text-transform:none">${this.t("room_card.editor_optional")}</span></label>
        <input id="title" type="text" placeholder="${this.t("vacuum_card.editor_title_placeholder")}" value="${esc(this._config.title ?? "")}">
      </div>

      <div class="field">
        <label>${this.t("vacuum_card.editor_sections_label")}</label>
        <div class="toggles">
          <label class="toggle"><input id="show_profiles" type="checkbox" ${bool("show_profiles", true) ? "checked" : ""}> ${this.t("vacuum_card.editor_show_profiles")}</label>
          <label class="toggle"><input id="show_scenes" type="checkbox" ${bool("show_scenes", true) ? "checked" : ""}> ${this.t("vacuum_card.editor_show_scenes")}</label>
          <label class="toggle"><input id="show_dock" type="checkbox" ${bool("show_dock", true) ? "checked" : ""}> ${this.t("vacuum_card.editor_show_dock")}</label>
          <label class="toggle"><input id="show_map" type="checkbox" ${bool("show_map", true) ? "checked" : ""}> ${this.t("vacuum_card.editor_show_map")}</label>
          <label class="toggle sub"><input id="show_companion" type="checkbox" ${bool("show_companion", true) ? "checked" : ""}> ${this.t("vacuum_card.editor_show_companion")}</label>
        </div>
        <div class="hint">${this.t("vacuum_card.editor_sections_hint")}</div>
      </div>

      <div class="field">
        <label class="toggle" style="text-transform:none;letter-spacing:0;font-weight:400">
          <input id="va-theme" type="checkbox" style="width:auto" ${this._config.va_theme === true ? "checked" : ""}>
          ${this.t("room_card.editor_va_theme_label")}
        </label>
        <div class="hint">${this.t("room_card.editor_va_theme_hint")}</div>
      </div>

      ${/* His ask 2026-11-16: the tokens this card reads are edited in the panel's Theme
           tab, and nothing here said where that was. Renders ONLY when a vacuum is chosen
           and Home Assistant actually has that panel registered -- a button that navigates
           to a 404 is worse than no button. One implementation in cards/_shared.js; all
           three editors call it. */""}
      ${renderThemePanelLink({
        t: (k) => this.t(k),
        hass: this._hass,
        vacuumEntityId: this._config?.vacuum_entity_id,
      })}
    `;

    wireThemePanelLink(this.shadowRoot);

    this.shadowRoot.getElementById("vacuum")?.addEventListener("change", (e) => {
      this._fire({ ...this._config, vacuum_entity_id: e.target.value });
    });
    this.shadowRoot.getElementById("title")?.addEventListener("change", (e) => {
      const val = e.target.value.trim();
      const next = { ...this._config };
      if (val) next.title = val; else delete next.title;
      this._fire(next);
    });
    for (const key of ["show_profiles", "show_scenes", "show_dock", "show_map", "show_companion"]) {
      this.shadowRoot.getElementById(key)?.addEventListener("change", (e) => {
        this._fire({ ...this._config, [key]: e.target.checked });
      });
    }
    // NOT in the loop above, and not via the bool() helper either. Those four default ON
    // and are written as a plain boolean; va_theme defaults OFF and is written ONLY when
    // true, so a card that never opted in carries no key at all and its stored config is
    // byte-identical to one from before this option existed. `[key]: e.target.checked`
    // would persist `va_theme: false` onto every dashboard that merely opened the editor.
    this.shadowRoot.getElementById("va-theme")?.addEventListener("change", (e) => {
      const next = { ...this._config };
      if (e.target.checked) next.va_theme = true; else delete next.va_theme;
      this._fire(next);
    });
  }

  static getConfigElement() { return document.createElement(CARD_EDITOR); }

  static getStubConfig(hass) {
    const vacuum = Object.keys(hass?.states ?? {}).find((id) => id.startsWith("vacuum.")) ?? "";
    return { vacuum_entity_id: vacuum };
  }
}

defineCard(CARD_EDITOR, EufyDashboardCardEditor);

/* ================================================================
   CARD
   ================================================================ */

class EufyDashboardCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hass = null;
    this._config = null;
    this._armed = emptyArmed();
    this._clearConfirm = false;  // Clear is armed-then-confirmed; never sticky
    this._rowFields = {};        // roomId -> draft field overrides (unsaved)
    this._expanded = new Set();  // roomIds whose settings body is open
    this._roomsCollapsed = false; // whether the whole Rooms group is collapsed
    this._mapCollapsed = false;  // whether the map section is collapsed
    this._langOverride = "auto"; // per-user language choice (loaded once)
    this._langMenuOpen = false;
    this._langLoaded = false;
    this._strictOrder = false;   // force strict room order on the run (Roborock)
    this._zoneDrafts = [];       // committed zone rects {x,y,w,h} in container pct
    this._cleanTimes = 1;        // start_zone_clean repeat count
    this._drawing = false;       // active rubber-band drag (suppresses re-render)
    this._cleaningZones = false; // zone dispatch in flight
    this._snapshot = null;       // get_dashboard_snapshot payload (fetched once)
    this._profiles = [];         // get_saved_run_profiles list (fetched once)
    this._fetchedFor = null;     // vacuum id the above were fetched for
    this._fetching = false;
    this._starting = false;
  }

  setConfig(config) {
    if (!config?.vacuum_entity_id) throw new Error("vacuum-agent-dashboard: vacuum_entity_id is required");
    this._config = config;
    this._armed = emptyArmed();
    this._clearConfirm = false;
    this._rowFields = {};
    this._expanded = new Set();
    this._roomsCollapsed = false;
    this._mapCollapsed = false;
    this._strictOrder = false;
    this._zoneDrafts = [];
    this._cleanTimes = 1;
    this._drawing = false;
    this._cleaningZones = false;
    this._starting = false;
    this._snapshot = null;
    this._profiles = [];
    this._fetchedFor = null;     // re-fetch snapshot/profiles for the new vacuum
    // Tear down the embedded map so it rebuilds for the (possibly new) vacuum.
    this._mapEl?.remove();
    this._mapEl = null;
    this._render();
  }

  disconnectedCallback() {
    // Drop the map element so its pollers/timers tear down with the card.
    this._mapEl?.remove();
    this._mapEl = null;
  }

  set hass(hass) {
    const prev = this._hass;
    this._hass = hass;
    this._maybeLoadLang();
    ensureLocalesLoaded(() => this._render());
    const relevant = this._shouldRender(prev, hass);
    // If the card loaded before the integration was ready, the one-shot fetch
    // failed and left no snapshot. Retry it — but ONLY on a relevant change (not
    // every tick), so a persistently-failing fetch can't storm.
    if (relevant && !this._snapshot && !this._fetching) this._fetchedFor = null;
    this._ensureData();
    // Re-render only when something the card actually shows changed. HA pushes a
    // new hass on ANY entity update; a blind re-render would rebuild innerHTML and
    // slam shut an open profile/scene <select> mid-pick. Local interactions call
    // _render() directly, so this guard only short-circuits irrelevant ticks.
    if (relevant) this._render();
  }

  /** True iff the vacuum, a managed room switch, the scene, or the live map changed. */
  _shouldRender(prev, hass) {
    if (!prev) return true;
    // Never rebuild the DOM mid-draw — it would wipe the in-progress zone box.
    if (this._drawing) return false;
    const vid = this._vacuumId();
    if (prev.states?.[vid] !== hass.states?.[vid]) return true;
    const ids = new Set();
    for (const r of roomSwitchesFor(hass, vid)) ids.add(r.entityId);
    for (const r of roomSwitchesFor(prev, vid)) ids.add(r.entityId);
    for (const id of ids) if (prev.states?.[id] !== hass.states?.[id]) return true;
    // The sequence-override row's two entities. NEITHER is covered above: the
    // override switch carries no room_id so roomSwitchesFor() excludes it by
    // construction, and the clean-order sensor is not a room switch at all. Without
    // this the card did not repaint when either changed — toggling the switch left
    // the row stale, and pressing Apply left it stale until some UNRELATED entity
    // happened to tick. That is the same "Apply looks inert" symptom the panel had,
    // arriving by a different route. Found while writing the harness mount for this
    // row: the row would not appear at all when the entities were added.
    // RESOLVED FRESH EVERY TICK, deliberately, after a memo here caused a worse
    // bug than the one it was avoiding.
    //
    // The memo cached a NEGATIVE (`null` = resolved and absent) and relied on the
    // render path to refresh it. That self-heals for the SWITCH — it is added in the
    // same `async_add_entities` batch as every room switch, so the batch carrying it
    // also trips the room-switch diff above and forces the render that re-resolves.
    // It does NOT self-heal for the SENSOR, which lives in a different platform that
    // lands a beat later: the room-switch diff fires while the sensor is still
    // absent, the memo records null, and nothing the card watches can ever force the
    // render that would fix it. On a docked robot — no vacuum-state ticks — the row
    // then reads "could not check" indefinitely while the sensor reads fine, and
    // Apply looks inert. Which is precisely the symptom the sensor watch was added
    // to prevent.
    //
    // The perf case for the memo does not survive its own context: `roomSwitchesFor`
    // is called TWICE two lines above, each an Object.entries over every state. The
    // memo saved at most one scan in three and bought a staleness class for it.
    // Correctness wins; the extra pass is the same order as what already happens.
    const seq = findOverrideSwitch(hass, vid) || findOverrideSwitch(prev, vid);
    if (seq && prev.states?.[seq.entity_id] !== hass.states?.[seq.entity_id]) return true;
    // Only worth looking for the sensor where the switch exists — no switch, no row,
    // so nothing the sensor could change is on screen. That also keeps the majority
    // of installs (every Eufy, every non-V1 Roborock) to a single extra lookup.
    if (seq) {
      const sensor = findCleanOrderSensor(hass, vid) || findCleanOrderSensor(prev, vid);
      if (sensor && prev.states?.[sensor.entity_id] !== hass.states?.[sensor.entity_id]) return true;
    }
    const scene = this._snapshot?.scene_select;
    if (scene && prev.states?.[scene] !== hass.states?.[scene]) return true;
    const mapEnt = this._snapshot?.live_map_image_entity;
    if (mapEnt && prev.states?.[mapEnt] !== hass.states?.[mapEnt]) return true;
    return false;
  }

  /* Sections-view sizing. Without this HA warns that the card "does not fully
     support resizing"; the values are MEASURED -- see _shared.js. */
  getGridOptions() { return { ...GRID_DASHBOARD_CARD }; }

  getCardSize() { return 4; }

  /* ---- i18n shims ---- */
  t(key, vars) { return translate(resolveLang(this._hass, this._config, this._langOverride), key, vars); }
  _tVocab(field, value, fallback) { return vocab((k, v) => this.t(k, v), field, value, fallback, this._snapshot?.adapter_id); }

  // Load the per-user language choice ONCE (server-side, cross-device). Fails soft.
  _maybeLoadLang() {
    if (this._langLoaded || !this._hass) return;
    this._langLoaded = true;
    getStoredLang(this._hass).then((code) => {
      if (this._langPicked || code == null || code === this._langOverride) return;
      this._langOverride = code;
      this._render();
    });
  }

  _vacuumId() { return this._config?.vacuum_entity_id ?? ""; }

  /* =========================================================
     DATA — snapshot + saved profiles (fetched once per vacuum)
     ========================================================= */

  async _ensureData() {
    const vid = this._vacuumId();
    if (!this._hass || !vid || this._fetching || this._fetchedFor === vid) return;
    // Claim BEFORE the await so rapid hass updates don't double-fetch, and so a
    // failed fetch (snapshot/profiles null) isn't retried on every state tick
    // (storm-proof). The rooms path works without this data; reloading the page
    // or changing the configured vacuum re-fetches.
    this._fetching = true;
    this._fetchedFor = vid;
    try {
      const [snap, profs] = await Promise.all([
        callResponse(this._hass, DOMAIN, "get_dashboard_snapshot", { vacuum_entity_id: vid }),
        callResponse(this._hass, DOMAIN, "get_saved_run_profiles", { vacuum_entity_id: vid }),
      ]);
      // The configured vacuum may have changed while these were in flight; drop
      // stale results so the new vacuum isn't rendered against the old snapshot.
      if (this._vacuumId() !== vid) return;
      this._snapshot = snap ?? null;
      this._profiles = Array.isArray(profs?.profiles) ? profs.profiles : [];
      this._mapEl?.setSnapshot?.(this._snapshot);   // forward to the embedded map
    } finally {
      this._fetching = false;
      this._render();
    }
  }

  _rooms() { return roomSwitchesFor(this._hass, this._vacuumId()); }

  // Rooms belong to a specific map; a vacuum can have several. The room list must show
  // ONLY the active map's rooms (matching the main card's getRoomsForActiveMap) — otherwise
  // a multi-map device (e.g. Alfred: map 6 + map 7) lists every map's rooms at once. Keep
  // _rooms() unfiltered (it feeds _activeMapId's fallback + the shouldUpdate diff); filter
  // here. Unknown active map (no snapshot map_id, no rooms) -> show all rather than hide.
  _roomsForActiveMap() {
    const rooms = this._rooms();
    const mapId = this._activeMapId();
    if (mapId == null) return rooms;
    return rooms.filter((r) => String(r.attrs?.map_id) === String(mapId));
  }

  _activeMapId() {
    if (this._snapshot?.map_id != null) return String(this._snapshot.map_id);
    const mapId = this._rooms()[0]?.attrs?.map_id;
    // undefined (not "") when unknown, so planStart omits map_id and the backend
    // resolves the active map itself rather than receiving an empty string.
    return mapId != null ? String(mapId) : undefined;
  }

  /* ---- zone map (draw-a-box → start_zone_clean) ---- */

  _liveMapUrl() {
    const id = this._snapshot?.live_map_image_entity;
    return id ? (this._hass?.states?.[id]?.attributes?.entity_picture ?? null) : null;
  }

  // The zone-draw map shows only when enabled + the provider supports zone clean +
  // a live-map image actually resolves (you draw the box on that image).
  _canZone() {
    return this._config?.show_map !== false
      && this._snapshot?.supports_zone_clean === true
      && !!this._liveMapUrl();
  }

  _zoneMax() {
    const m = this._snapshot?.zone_max;
    return (typeof m === "number" && m > 0) ? m : ZONE_MAX_FALLBACK;
  }

  // CARD-6 clause 2 (Q12): the 1x/2x repeat chips render only when the
  // snapshot declares the capability. See zone-repeat.js for why this is
  // unconditionally false today.
  _canZoneRepeat() {
    return canZoneRepeat(this._snapshot);
  }

  _mapRotation() { return normRotation(this._snapshot?.live_map_rotation ?? 0); }

  _sceneEntityId() {
    if (this._config?.show_scenes === false) return null;
    return this._snapshot?.scene_select ?? null;
  }

  _sceneOptions() {
    const id = this._sceneEntityId();
    const opts = id ? this._hass?.states?.[id]?.attributes?.options : null;
    if (!Array.isArray(opts)) return [];
    // eufy-clean seeds the scene select with a default "None" entry — drop it (and any
    // blank). The launcher gates the scenes group on a non-empty list, so a select that
    // only has "None" leaves no real scenes and the group is hidden entirely.
    return opts.filter((o) => {
      const v = String(o ?? "").trim();
      return v !== "" && v.toLowerCase() !== "none";
    });
  }

  _profilesShown() {
    if (this._config?.show_profiles === false) return false;
    if (this._snapshot && this._snapshot.supports_room_profiles === false) return false;
    return this._profiles.length > 0;
  }

  /* =========================================================
     PER-ROOM DRAFT FIELDS
     ========================================================= */

  _roomFields(room) {
    const id = String(room.attrs.room_id);
    return this._rowFields[id] ?? committedRoomFields(room.attrs);
  }

  _roomDirty(room) {
    const id = String(room.attrs.room_id);
    if (!this._rowFields[id]) return false;
    const committed = committedRoomFields(room.attrs);
    return Object.keys(this._rowFields[id]).some((k) => this._rowFields[id][k] !== committed[k]);
  }

  _setRoomField(roomId, key, value) {
    const id = String(roomId);
    const attrs = this._roomByIdAttrs(id);
    // Switch dropped out between render and click — don't seed a draft from
    // all-defaults (it would flag every field dirty and overwrite real values).
    if (!this._rowFields[id] && !Object.keys(attrs).length) return;
    const base = this._rowFields[id] ?? committedRoomFields(attrs);
    this._rowFields[id] = { ...base, [key]: value };
    this._render();
  }

  _roomByIdAttrs(roomId) {
    // Active-map only: map 6 and map 7 can share room_id 1..7, so an unfiltered find
    // could return the wrong map's room.
    return this._roomsForActiveMap().find((r) => String(r.attrs.room_id) === String(roomId))?.attrs ?? {};
  }

  /* =========================================================
     RENDER
     ========================================================= */

  _render() {
    applyDir(this, resolveLang(this._hass, this._config, this._langOverride));

    /* Opt-in VA theme — see styles/card-theme.js. Painted on EVERY render so the card
       tracks a theme edit, an HA theme switch, or the option being turned off again, and
       called even when OFF because the writer clears by being handed nothing.
       ABOVE the early return below: innerHTML="" clears the card's CHILDREN, while the
       tokens live in the inline style of the HOST and outlive it. Below the return, a
       card whose vacuum was deselected would sit empty still wearing the palette. */
    applyVaThemeToCard(
      this,
      this._hass,
      this._config?.vacuum_entity_id,
      this._config?.va_theme === true,
    );

    /* HIS RULING 2026-11-16: "YAML can be the winner its set directly after all".
       `theme_vars` on this card's own config is the TOP rung -- above the Vacuum Agent
       theme -- because it is set on one instance rather than on every card a theme
       touches. AFTER the writer above and on EVERY render, because applyDynamicTheme
       removeProperty()s every registry token the theme does not carry and both write
       inline on this same host: running it first would have the theme erase it on the
       same tick, and applying it once at setConfig would lose it on the next state
       change. The previous set is tracked so deleting a key from the YAML stops
       painting it, rather than leaving it stuck until a reload. */
    this._appliedThemeVars = applyCardThemeVars(
      this, this._config, this._appliedThemeVars, animalHslComponents,
    );
    this._applyThemeToMapHost();

    if (!this._config?.vacuum_entity_id) { this.shadowRoot.innerHTML = ""; return; }

    const vid = this._vacuumId();
    const vacuumState = this._hass?.states?.[vid];
    // The card's own title wins — it is the one name the user set here. Otherwise ask HA,
    // so this header agrees with every built-in card on the dashboard (2026.11 naming).
    const title = this._config.title ?? (entityDisplayName(this._hass, vid, vacuumState) || vid);
    const rooms = this._roomsForActiveMap();
    // Room selection is the live switch state (shared with the map → they sync).
    const onCount = rooms.filter((r) => r.state === "on").length;
    const armedSomething = this._armed.source != null || onCount > 0;

    this.shadowRoot.innerHTML = `
      <style>${foundationTokens}${CARD_CSS}${LANG_CSS}</style>
      <div class="card">
        ${this._renderHeader(title, vacuumState)}
        ${this._renderMapSection()}
        ${rooms.length
          ? `<div class="section rooms ${this._roomsCollapsed ? "is-collapsed" : ""}">
               <div class="group-head" id="rooms-toggle" role="button" tabindex="0" aria-expanded="${!this._roomsCollapsed}">
                 <span class="section-label">${this.t("vacuum_card.rooms_label")}</span>
                 ${onCount ? `<span class="count">${this.t("vacuum_card.rooms_selected", { count: onCount })}</span>` : ""}
                 <span class="group-chevron">▾</span>
               </div>
               ${this._roomsCollapsed ? "" : rooms.map((r) => this._renderRoomRow(r)).join("") + this._renderStrictOrder(onCount) + this._renderSequenceOverrideRow(rooms)}
             </div>`
          : `<div class="empty">${this.t("vacuum_card.no_rooms")}</div>`}
        ${this._renderLauncher()}
        <div class="footer">
          ${this._config.show_dock === false ? "" : `
            <button class="btn" id="dock-btn">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M4 4h16v2H4zm2 4h12l-1 8H7z"/></svg>
              ${this.t("vacuum_card.dock")}
            </button>`}
          <button class="btn btn-start" id="start-btn" ${(!armedSomething || this._starting) ? "disabled" : ""}>
            ${this._starting
              ? `<span class="spin">↻</span> ${this.t("vacuum_card.starting")}`
              : `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="5,3 19,12 5,21"/></svg> ${this.t("vacuum_card.start")}`}
          </button>
        </div>
      </div>
    `;

    this._wire();
  }

  _renderHeader(title, vacuumState) {
    const state = vacuumState?.state ?? "unknown";
    // Inline template so check-i18n sees vacuum_card.status.* as reachable.
    const statusTxt = this.t(`vacuum_card.status.${state}`);
    const status = statusTxt === `vacuum_card.status.${state}` ? esc(state) : statusTxt;
    // Coerce + finite-check (the codebase idiom): a transient "unknown"/"" firmware
    // report must suppress the chip, not render "🔋 NaN%" / "🔋 0%".
    const battery = Number(vacuumState?.attributes?.battery_level);
    return `
      <div class="header">
        <span class="title">${esc(title)}</span>
        <span class="meta">
          ${status}
          ${Number.isFinite(battery) ? `<span class="batt">🔋 ${esc(Math.round(battery))}${esc(this.t("metrics.unit_percent"))}</span>` : ""}
        </span>
        ${renderLangControl({
          t: (k, v) => this.t(k, v),
          override: this._langOverride,
          currentLang: resolveLang(this._hass, this._config, this._langOverride),
          open: this._langMenuOpen,
        })}
      </div>
    `;
  }

  _renderRoomRow(room) {
    const attrs = room.attrs;
    const roomId = String(attrs.room_id);
    const name = attrs.room_name ?? attrs.friendly_name ?? this.t("room_card.room_fallback", { room_id: roomId });
    // Selection is the live switch state — shared with the map, so tapping a room
    // on the map and toggling it here are the same thing (they stay in sync).
    const selected = room.state === "on";
    const isOpen = this._expanded.has(roomId);
    return `
      <div class="room-row ${selected ? "is-selected" : ""} ${isOpen ? "is-open" : ""}">
        <div class="room-head">
          <button class="include" data-room="${esc(roomId)}" role="checkbox" aria-checked="${selected}" title="${this.t("vacuum_card.include_room")}">
            <span class="box"></span>
          </button>
          <span class="room-name" data-expand="${esc(roomId)}">${esc(name)}</span>
          ${this._roomDirty(room) ? `<span class="dot" title="${this.t("room_card.unsaved_badge")}"></span>` : ""}
          <button class="chevron" data-expand="${esc(roomId)}" aria-expanded="${isOpen}">▾</button>
        </div>
        ${isOpen ? `<div class="room-body">${this._renderRoomBody(room)}</div>` : ""}
      </div>
    `;
  }

  // Strict-order toggle — only for brands that path-optimize and ignore the dispatched
  // order (Roborock; honors_clean_order=false) and only when ≥2 rooms are selected.
  _renderStrictOrder(onCount) {
    if (this._snapshot?.honors_clean_order !== false || onCount < 2) return "";
    const on = this._strictOrder;
    return `
      <div class="strict-order">
        <button class="chip ${on ? "active" : ""}" id="strict-order-toggle" aria-pressed="${on}">
          ${on ? this.t("rooms.strict_order_on_label") : this.t("rooms.force_exact_order")}
        </button>
      </div>`;
  }

  // Sequence-override row — the PERSISTENT companion to the per-run strict-order
  // chip above. Where strict_order builds one phase per room for a single run,
  // this writes a saved sequence to the vendor app that orders EVERY start,
  // including ones the user begins from the Roborock app. Only appears when the
  // vacuum's adapter+model declares the write (Roborock V1 today); on other
  // models the switch entity does not exist and this row renders nothing.
  //
  // Five states — see src/state/sequence-override.js.
  _renderSequenceOverrideRow(rooms) {
    // ⚠ NO esc() AROUND t(). translate() ALREADY escapes (i18n/index.js: `if
    // (!(options && options.raw)) s = esc(s)`), so wrapping it double-escapes:
    // "device's" leaves t() as "device&#39;s" and a second pass renders the literal
    // text &#39; on screen. This row wrapped every one of them. It was invisible
    // only because the row threw before anything could be seen — see below.
    // esc() still guards RAW values (room names off entity attributes); those do
    // not come through t() and are the actual XSS boundary.
    //
    // ⚠ `esc`, the module-level helper — NOT `this.escapeHtml`, which does not
    // exist on this class. This function shipped with 19 calls to it, and every one
    // was a TypeError the instant the row rendered. _render() has no try/catch
    // around it, so the throw took THE WHOLE CARD down, not just this row: a
    // Roborock V1 owner who put the standalone dashboard card on a Lovelace view
    // got a dead card the moment their override switch existed.
    //
    // It survived because nothing ever rendered the row. _shouldRender did not
    // track either clean-order entity (see there), the render-harness fixture
    // carries neither, and the panel — which does have escapeHtml — is a different
    // class rendering different markup. Found by mounting this element for the
    // first time, not by any review of the code.
    const vid = this._vacuumId();
    if (!vid) return "";
    const switchState = findOverrideSwitch(this._hass, vid);
    if (!switchState) return "";  // adapter/model does not declare the write
    // Two-tier, like the switch above it. The conventional id only resolves where
    // the locale pack does not translate the sensor's name; eight of eighteen do.
    const sensorState = findCleanOrderSensor(this._hass, vid);

    // Queue rooms, IN DISPATCH ORDER. The sort is not optional, and the comment
    // that used to sit here ("in the order the queue would dispatch") was false:
    // `rooms` comes from roomSwitchesFor(), which is
    // Object.entries(hass.states).filter(...) with no sort anywhere in the chain --
    // the order the room-switch entities happened to enter the state machine.
    // deriveSequenceRowState does not sort either; it trusts caller order
    // absolutely. So this surface compared the device's real sequence against an
    // arbitrary permutation: green when the device did NOT match the queue, and
    // still amber right after a successful Apply.
    //
    // (order ?? 999) then name -- the key queue_engine and state/rooms.js both use.
    // Note `??`, never `||`: a room's order can be 0 (number.py sets the control's
    // minimum to 0), and `0 || 999` sorts it last.
    const queueRooms = (rooms || [])
      .map((r) => ({
        room_id: Number(r?.attrs?.room_id),
        // `room_name`, NOT `name` — a room switch has no `name` attribute at all
        // (room_entities.py exposes room_name / profile_name / friendly_name), so
        // this read was the empty string for every room. Two things broke quietly:
        // the confirmed-match and mismatch rows rendered BLANK where room names
        // belong, and the name tiebreak below was inert, leaving ties resolved by
        // hass.states insertion order — the very thing the sort was added to stop.
        // Same fallback chain this file already uses at line 491.
        name: r?.attrs?.room_name ?? r?.attrs?.friendly_name ?? "",
        on: r?.state === "on",
        order: Number(r?.attrs?.order ?? 999),
      }))
      .sort((a, b) => (a.order - b.order) || String(a.name).localeCompare(String(b.name)));

    const state = deriveSequenceRowState({ switchState, sensorState, queueRooms });
    if (state.kind === "absent") return "";

    // Consent text is always visible when the switch is ON — this edits the
    // user's Roborock app, so the surface says so. When off, we keep it
    // available as a title on the toggle rather than shouting it.
    const consentBadge = state.overrideOn
      ? `<span class="soro-consent">${this.t("rooms.override_order.consent")}</span>`
      : "";

    // INLINE CONFIRM, not window.confirm. state/dialog.js records why: native
    // dialogs are unreliable inside the Home Assistant app / webview, where
    // window.confirm() is commonly SUPPRESSED and returns false -- it silently
    // swallowed "delete profile" once already. This card has no dialog host (the
    // panel's card._confirm does not exist here), so Clear ARMS into a confirm
    // strip rendered by the card itself. Only strings already present in all 18
    // packs are used, so this adds no untranslated surface.
    const clearControl = this._clearConfirm
      ? `<div class="soro-actions">
           <span class="soro-consent">${this.t("rooms.override_order.consent")}</span>
           <button class="chip" id="sequence-override-clear-cancel">${this.t("common.cancel")}</button>
           <button class="chip soro-danger" id="sequence-override-clear-confirm">${this.t("common.confirm")}</button>
         </div>`
      : `<button class="chip" id="sequence-override-clear">${this.t("rooms.override_order.clear")}</button>`;

    const toggle = `
      <button class="chip ${state.overrideOn ? "active" : ""}"
              id="sequence-override-toggle"
              aria-pressed="${state.overrideOn}"
              title="${this.t("rooms.override_order.consent")}">
        ${this.t("rooms.override_order.toggle_label")}
      </button>`;

    const body = (() => {
      switch (state.kind) {
        case "path_optimizing":
          return `<div class="soro-body">${this.t("rooms.override_order.path_optimizing")}</div>`;
        case "saved": {
          const names = state.deviceNames?.length
            ? state.deviceNames.map((n) => esc(n)).join(" · ")
            : "";
          return `
            <div class="soro-body">
              <div class="soro-names">${names}</div>
              ${clearControl}
            </div>`;
        }
        case "matching": {
          const names = state.queueNames?.length
            ? state.queueNames.map((n) => esc(n)).join(" · ")
            : "";
          return `
            <div class="soro-body soro-green">
              <div class="soro-status">${this.t("rooms.override_order.matching")}</div>
              <div class="soro-names">${names}</div>
              ${clearControl}
            </div>`;
        }
        case "mismatch": {
          const deviceNames = state.deviceNames?.length
            ? state.deviceNames.map((n) => esc(n)).join(" · ")
            : this.t("rooms.override_order.empty_placeholder");
          const queueNames = state.queueNames?.length
            ? state.queueNames.map((n) => esc(n)).join(" · ")
            : this.t("rooms.override_order.empty_placeholder");
          return `
            <div class="soro-body soro-amber">
              <div class="soro-status">${this.t("rooms.override_order.mismatch")}</div>
              <div class="soro-diff">
                <div><small>${this.t("rooms.override_order.device_label")}</small> ${deviceNames}</div>
                <div><small>${this.t("rooms.override_order.queue_label")}</small> ${queueNames}</div>
              </div>
              <div class="soro-actions">
                <button class="chip active" id="sequence-override-apply">${this.t("rooms.override_order.apply")}</button>
                ${clearControl}
              </div>
            </div>`;
        }
        case "unverifiable":
          // Apply IS offered here — see the canApply note in
          // state/sequence-override.js. Grey means "we do not know the device's
          // order", not "you may not act", and Apply is how the answer is obtained.
          // Rendering no action here deadlocked the feature on every install.
          return `
            <div class="soro-body soro-grey">
              <div class="soro-status">${this.t("rooms.override_order.unverifiable")}</div>
              ${state.canApply ? `<button class="chip active" id="sequence-override-apply">${this.t("rooms.override_order.apply")}</button>` : ""}
            </div>`;
        default:
          return "";
      }
    })();

    return `
      <div class="sequence-override">
        <div class="soro-header">${toggle}${consentBadge}</div>
        ${body}
      </div>`;
  }

  _renderRoomBody(room) {
    const attrs = room.attrs;
    const roomId = String(attrs.room_id);
    const fields = this._roomFields(room);
    const isCarpet = Boolean(attrs.carpet ?? false);
    const isMop = isMopMode(fields.clean_mode);
    const tv = (f, v, l) => this._tVocab(f, v, l);

    const cleanModes = adapterOptions(attrs, "clean_mode_options");
    const suction    = adapterOptions(attrs, "fan_speed_options");
    const water      = isMop && !isCarpet ? adapterOptions(attrs, "water_level_options") : [];
    // Range brands (Dreame wetness 1..32) declare water_level_range instead of options
    // → a slider, not chips. A brand declares exactly one, so at most one is non-empty.
    const waterRange = isMop && !isCarpet ? adapterRange(attrs, "water_level_range") : null;
    const intensity  = adapterOptions(attrs, "clean_intensity_options");
    // Edge mopping is a per-model capability (Dreame + Roborock S6 declare it False),
    // not a universal mop feature — hide the toggle unless the brand supports it.
    // Default (undefined) shows, keeping Eufy unchanged.
    const showEdge   = isMop && !isCarpet && this._snapshot?.supports_edge_mopping !== false;
    // Clamp to [2, 9] (mirrors room-editor's maxCleanPasses) so a bad snapshot
    // value can't spin a huge chip loop.
    const maxPasses  = Math.min(Number(this._snapshot?.max_clean_passes ?? 2) || 2, 9);

    const passesRow = () => {
      const chips = [];
      for (let p = 1; p <= Math.max(2, maxPasses); p++) {
        chips.push(`<button class="chip ${fields.clean_passes === p ? "active" : ""}" data-scope="${esc(roomId)}" data-field="clean_passes" data-value="${p}">${this.t("vacuum_card.passes_n", { count: p })}</button>`);
      }
      return `<div class="field-group"><div class="field-label">${this.t("room_card.passes_label")}</div><div class="chips">${chips.join("")}</div></div>`;
    };

    const edgeRow = () => !showEdge ? "" : `
      <div class="field-group"><div class="field-label">${this.t("room_card.edge_mopping_label")}</div>
        <div class="chips">
          <button class="chip ${fields.edge_mopping ? "active" : ""}" data-scope="${esc(roomId)}" data-field="edge_mopping" data-value="true">${this.t("common.on")}</button>
          <button class="chip ${!fields.edge_mopping ? "active" : ""}" data-scope="${esc(roomId)}" data-field="edge_mopping" data-value="false">${this.t("common.off")}</button>
        </div>
      </div>`;

    return `
      ${isCarpet ? `<div class="carpet">🪵 ${this.t("room_card.carpet_notice")}</div>` : ""}
      ${chipRow(this.t("room_card.cleaning_mode_label"), "clean_mode", cleanModes, fields.clean_mode, tv, roomId)}
      ${chipRow(this.t("room_card.suction_level_label"), "fan_speed", suction, fields.fan_speed, tv, roomId)}
      ${waterRange
        ? sliderRow(this.t("room_card.water_level_label"), "water_level", waterRange, fields.water_level, tv, roomId)
        : (water.length ? chipRow(this.t("room_card.water_level_label"), "water_level", water, fields.water_level, tv, roomId) : "")}
      ${chipRow(this.t("room_card.cleaning_path_label"), "clean_intensity", intensity, fields.clean_intensity, tv, roomId)}
      ${passesRow()}
      ${edgeRow()}
    `;
  }

  // The lightweight zone-draw map BODY (no outer section/label — _renderMapSection
  // supplies the collapsible chrome). Returns "" when there's nothing to draw on.
  _renderZoneMap() {
    if (!this._canZone()) return "";
    const url = this._liveMapUrl();
    const rot = this._mapRotation();
    const n = this._zoneDrafts.length;
    const atCap = n >= this._zoneMax();
    const rects = this._zoneDrafts.map((d, i) => `
      <div class="zone-rect" data-zone="${i}" style="inset-inline-start:${d.x}%;top:${d.y}%;width:${d.w}%;height:${d.h}%" title="${this.t("vacuum_card.zone_remove")}">
        <span class="zone-num">${i + 1}</span>
      </div>`).join("");
    return `
      <div class="zone">
        <div class="zone-surface" id="zone-surface">
          <div class="zone-rotator" style="transform: rotate(${rot}deg)">
            <img class="zone-img" id="zone-img" src="${esc(url)}" draggable="false" alt="">
          </div>
          <div class="zone-overlay">
            ${rects}
            <div class="zone-draft-live" id="zone-draft-live"></div>
          </div>
        </div>
        <div class="zone-bar">
          <span class="zone-hint">${n ? this.t("vacuum_card.zones_drawn", { count: n }) : this.t("vacuum_card.zones_hint")}${atCap ? ` · ${this.t("vacuum_card.zones_at_cap")}` : ""}</span>
          <span class="spacer"></span>
          ${this._canZoneRepeat() ? `
            <button class="chip ${this._cleanTimes === 1 ? "active" : ""}" id="zone-times-1">1×</button>
            <button class="chip ${this._cleanTimes === 2 ? "active" : ""}" id="zone-times-2">2×</button>
          ` : ""}
          ${n ? `<button class="btn" id="zone-clear">${this.t("vacuum_card.zones_clear")}</button>` : ""}
          <button class="btn btn-start" id="zone-clean" ${(!n || this._cleaningZones) ? "disabled" : ""}>
            ${this._cleaningZones ? `<span class="spin">↻</span> ` : ""}${this.t("vacuum_card.zones_clean", { count: n })}
          </button>
        </div>
      </div>
    `;
  }

  _renderLauncher() {
    const showProfiles = this._profilesShown();
    const scenes = this._sceneOptions();
    const showScenes = scenes.length > 0;
    if (!showProfiles && !showScenes) return "";

    const armedProfile = this._armed.source === "profile" ? this._armed.profileId : "";
    const armedScene = this._armed.source === "scene" ? this._armed.sceneOption : "";

    const profileSel = !showProfiles ? "" : `
      <div class="launch-group">
        <div class="section-label">${this.t("vacuum_card.profiles_label")}</div>
        <select id="profile-select">
          <option value="" ${!armedProfile ? "selected" : ""}>${this.t("vacuum_card.profiles_placeholder")}</option>
          ${this._profiles.map((p) => `<option value="${esc(p.id)}" ${p.id === armedProfile ? "selected" : ""}>${esc(p.name)}${p.summary ? ` — ${esc(p.summary)}` : ""}</option>`).join("")}
        </select>
      </div>`;

    const sceneSel = !showScenes ? "" : `
      <div class="launch-group">
        <div class="section-label">${this.t("vacuum_card.scenes_label")}</div>
        <select id="scene-select">
          <option value="" ${!armedScene ? "selected" : ""}>${this.t("vacuum_card.scenes_placeholder")}</option>
          ${scenes.map((s) => `<option value="${esc(s)}" ${s === armedScene ? "selected" : ""}>${esc(s)}</option>`).join("")}
        </select>
        <div class="hint">${this.t("vacuum_card.scenes_hint")}</div>
      </div>`;

    return `<div class="section launcher">${profileSel}${sceneSel}</div>`;
  }

  /* =========================================================
     EVENT WIRING
     ========================================================= */

  _wire() {
    this._wireZoneMap();
    this._maybeMountMap();
    wireLangControl(this.shadowRoot, {
      toggle: () => { this._langMenuOpen = !this._langMenuOpen; this._render(); },
      close: () => { this._langMenuOpen = false; this._render(); },
      set: (code) => {
        this._langPicked = true;
        this._langOverride = code;
        this._langMenuOpen = false;
        setStoredLang(this._hass, code);   // persist per-user (cross-device)
        this._syncMapLang();
        this._render();
      },
    });
    // Collapse / expand the whole Rooms group
    const roomsToggle = this.shadowRoot.getElementById("rooms-toggle");
    if (roomsToggle) {
      const toggle = () => { this._roomsCollapsed = !this._roomsCollapsed; this._render(); };
      roomsToggle.addEventListener("click", toggle);
      roomsToggle.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
      });
    }
    // Collapse / expand the Map section (body drops from the DOM; _maybeMountMap
    // re-parents the persistent map element when it comes back on expand)
    const mapToggle = this.shadowRoot.getElementById("map-toggle");
    if (mapToggle) {
      const toggle = () => { this._mapCollapsed = !this._mapCollapsed; this._render(); };
      mapToggle.addEventListener("click", toggle);
      mapToggle.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
      });
    }
    // Room include toggles — flip the live switch (shared with the map). Arm-only
    // still holds: flipping a switch marks the room for the next run, it doesn't run.
    this.shadowRoot.querySelectorAll(".include").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const roomId = btn.dataset.room;
        const room = this._roomsForActiveMap().find((r) => String(r.attrs.room_id) === roomId);
        if (!room || !this._hass) return;
        // A room is its own run source — clear any armed profile/scene.
        if (this._armed.source) this._armed = emptyArmed();
        await this._hass.callService("switch", room.state === "on" ? "turn_off" : "turn_on", { entity_id: room.entityId });
        this._render();
      });
    });
    // Strict-order toggle (Roborock)
    this.shadowRoot.getElementById("strict-order-toggle")?.addEventListener("click", () => {
      this._strictOrder = !this._strictOrder;
      this._render();
    });
    // Sequence-override toggle — flips the persistent switch entity. Toggling
    // off DOES NOT clear the device; Clear is a separate button (per the
    // FINDINGS-roborock-clean-sequence design, and pinned by [CO-OV-4]).
    this.shadowRoot.getElementById("sequence-override-toggle")?.addEventListener("click", async () => {
      const vid = this._vacuumId();
      // Resolve through the SAME two-tier lookup the row renders from. Building
      // the id here instead would toggle nothing on any install where HA did not
      // give the entity the id we guessed — and the row would still be on screen,
      // because it rendered from the entity the lookup DID find. A control that is
      // visible and inert is worse than one that is absent.
      const sw = findOverrideSwitch(this._hass, vid);
      if (!sw) return;
      const next = sw.state === "on" ? "turn_off" : "turn_on";
      await this._hass.callService("switch", next, { entity_id: sw.entity_id });
      // Do NOT force a re-render here — the state change flows back via
      // hass.states, and the card re-renders on the next update tick. Forcing
      // it would show the wrong state briefly if the call fails.
    });
    // Apply — writes the current queue to the device via the eufy_vacuum service.
    this.shadowRoot.getElementById("sequence-override-apply")?.addEventListener("click", async () => {
      const vid = this._vacuumId();
      // The consent text is already visible on this row when the switch is ON,
      // so an extra confirm dialog would be ceremony. The device write ITSELF
      // is idempotent (a full REPLACE) so a mispress is recoverable via Clear.
      await this._hass.callService("eufy_vacuum", "apply_clean_sequence", { vacuum_entity_id: vid });
    });
    // Clear — wipes the device's saved sequence. Confirms because this may
    // destroy a sequence the user set in their own Roborock app (the reason
    // toggle-off deliberately does not do this).
    this.shadowRoot.getElementById("sequence-override-clear")?.addEventListener("click", () => {
      this._clearConfirm = true;   // arm; the row re-renders as a confirm strip
      this._render();
    });
    this.shadowRoot.getElementById("sequence-override-clear-cancel")?.addEventListener("click", () => {
      this._clearConfirm = false;
      this._render();
    });
    this.shadowRoot.getElementById("sequence-override-clear-confirm")?.addEventListener("click", async () => {
      const vid = this._vacuumId();
      this._clearConfirm = false;
      await this._hass.callService("eufy_vacuum", "clear_clean_sequence", { vacuum_entity_id: vid });
    });
    // Expand / collapse a room's settings body
    this.shadowRoot.querySelectorAll("[data-expand]").forEach((el) => {
      el.addEventListener("click", () => {
        const roomId = el.dataset.expand;
        if (this._expanded.has(roomId)) this._expanded.delete(roomId);
        else this._expanded.add(roomId);
        this._render();
      });
    });
    // Per-row setting chips
    this.shadowRoot.querySelectorAll(".chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        const { scope, field, value } = btn.dataset;
        if (!scope) return;
        let parsed = value;
        if (field === "clean_passes") parsed = Number(value);
        if (field === "edge_mopping") parsed = value === "true";
        this._setRoomField(scope, field, parsed);
      });
    });
    // Per-row water slider (continuous axis, e.g. Dreame wetness 1..32). Live-update the
    // value pill + word chip on "input"; commit the numeric STRING on "change". Mirrors
    // the modal's slider binding in bindings/index.js.
    this.shadowRoot.querySelectorAll("[data-slider-field]").forEach((input) => {
      const scope = input.dataset.scope;
      const field = input.dataset.sliderField;
      if (!scope || !field) return;
      const row = input.closest(".slider-row") || input.parentElement;
      const out = row?.querySelector(".slider-value");
      const wordEl = row?.querySelector("[data-slider-word]");
      const syncWord = () => {
        if (!wordEl) return;
        const v = Number(input.value), mn = Number(input.min), mx = Number(input.max);
        const third = (mx - mn) / 3;
        wordEl.textContent = v <= mn + third ? (input.dataset.wordLow || "")
          : v >= mx - third ? (input.dataset.wordHigh || "") : (input.dataset.wordMid || "");
      };
      input.addEventListener("input", () => {
        if (out) out.textContent = input.value;
        syncWord();
      });
      input.addEventListener("change", () => this._setRoomField(scope, field, input.value));
    });
    // Run-launcher dropdowns (arm only — never fire here). Arming a profile/scene is a
    // complete run, so it clears the room selection (turns off the room switches).
    this.shadowRoot.getElementById("profile-select")?.addEventListener("change", (e) => {
      this._armed = nextArmed(this._armed, { type: "pickProfile", profileId: e.target.value });
      if (e.target.value) this._turnOffAllRooms();
      this._render();
    });
    this.shadowRoot.getElementById("scene-select")?.addEventListener("change", (e) => {
      this._armed = nextArmed(this._armed, { type: "pickScene", option: e.target.value });
      if (e.target.value) this._turnOffAllRooms();
      this._render();
    });
    // Actions
    this.shadowRoot.getElementById("start-btn")?.addEventListener("click", () => this._handleStart());
    this.shadowRoot.getElementById("dock-btn")?.addEventListener("click", () => this._handleDock());
  }

  /* =========================================================
     ACTIONS — the ONLY place a run is dispatched
     ========================================================= */

  _startContext() {
    const rooms = this._roomsForActiveMap().map((r) => {
      const id = String(r.attrs.room_id);
      const dirty = this._roomDirty(r);
      return {
        entityId: r.entityId,
        roomId: Number.isFinite(Number(id)) ? Number(id) : id,
        mapId: r.attrs.map_id != null ? String(r.attrs.map_id) : undefined,
        currentlyOn: r.state === "on",
        dirty,
        fields: dirty ? this._rowFields[id] : undefined,
      };
    });
    return {
      vacuumEntityId: this._vacuumId(),
      mapId: this._activeMapId(),
      sceneEntityId: this._sceneEntityId(),
      rooms,
    };
  }

  async _turnOffAllRooms() {
    if (!this._hass) return;
    // Active-map only — arming a profile/scene clears THIS map's selection; it must not
    // reach into another map's room switches.
    await Promise.all(
      this._roomsForActiveMap().filter((r) => r.state === "on")
        .map((r) => this._hass.callService("switch", "turn_off", { entity_id: r.entityId })),
    );
  }

  _startFailed(err) {
    console.error("[vacuum-agent] start failed", err);
    this.dispatchEvent(new CustomEvent("hass-notification", {
      detail: { message: this.t("vacuum_card.start_failed") },
      bubbles: true, composed: true,
    }));
  }

  async _handleStart() {
    if (this._starting || !this._hass) return;

    // PROFILE / SCENE: the arm-only dispatcher. Re-validate first — a scene option or
    // saved profile can vanish (vendor-app / library edit) between arming and Start; a
    // stale scene must never fire select_option (selecting IS the run).
    if (this._armed.source) {
      if (!armedIsValid(this._armed, {
        sceneOptions: this._sceneOptions(),
        profileIds: this._profiles.map((p) => p.id),
      })) {
        this._armed = emptyArmed();
        this._render();
        return;
      }
      const plan = planStart(this._armed, this._startContext());
      if (!plan.length) return;
      this._starting = true;
      this._render();
      try {
        for (const call of plan) await this._hass.callService(call.domain, call.service, call.data);
      } catch (err) { this._startFailed(err); }
      finally { this._starting = false; this._render(); }
      return;
    }

    // ROOMS: switch-based selection (synced with the map). Persist any unsaved per-row
    // edits for the rooms that are on, then start; strict_order forces ordered cleaning.
    const onRooms = this._roomsForActiveMap().filter((r) => r.state === "on");
    if (!onRooms.length) return;
    const mapId = this._activeMapId();
    this._starting = true;
    this._render();
    try {
      for (const r of onRooms) {
        const id = String(r.attrs.room_id);
        if (this._roomDirty(r) && this._rowFields[id]) {
          await this._hass.callService("eufy_vacuum", "update_room_fields", {
            vacuum_entity_id: this._vacuumId(),
            map_id: String(r.attrs.map_id ?? mapId ?? ""),
            room_id: r.attrs.room_id,
            ...stripNull(this._rowFields[id]),
          });
          delete this._rowFields[id];
        }
      }
      const data = { vacuum_entity_id: this._vacuumId() };
      if (mapId != null) data.map_id = mapId;
      if (this._strictOrder) data.strict_order = true;
      // "This run's settings". globalSettingsPayload() is EMPTY unless the device is in
      // global mode, so the field is omitted rather than carrying values the backend
      // would no-op on.
      const globals = this._state?.globalSettingsPayload?.() ?? {};
      if (Object.keys(globals).length) data.global_settings = globals;
      // Only the phases that DIFFER from the base; the backend inherits the rest.
      const byPhase = this._state?.globalSettingsByPhasePayload?.() ?? {};
      if (Object.keys(byPhase).length) data.global_settings_by_phase = byPhase;
      await this._hass.callService("eufy_vacuum", "start_selected_rooms", data);
    } catch (err) { this._startFailed(err); }
    finally { this._starting = false; this._render(); }
  }

  async _handleDock() {
    if (!this._hass) return;
    await this._hass.callService("vacuum", "return_to_base", { entity_id: this._vacuumId() });
  }

  /* =========================================================
     ZONE MAP — draw-a-box, then Clean N zones
     ========================================================= */

  _wireZoneMap() {
    const surface = this.shadowRoot.getElementById("zone-surface");
    if (!surface) return;
    const live = this.shadowRoot.getElementById("zone-draft-live");

    // Pointer position as 0-100 pct of the (unrotated) square surface, clamped.
    const pct = (e) => {
      const r = surface.getBoundingClientRect();
      const clamp = (v) => Math.min(Math.max(v, 0), 100);
      return { x: clamp(((e.clientX - r.left) / r.width) * 100), y: clamp(((e.clientY - r.top) / r.height) * 100) };
    };
    let start = null;
    const boxOf = (a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) });

    surface.addEventListener("pointerdown", (e) => {
      // Clicking an existing zone removes it (handled below); don't start a draw.
      if (e.target.closest(".zone-rect")) return;
      if (this._zoneDrafts.length >= this._zoneMax()) return;
      start = pct(e);
      this._drawing = true;   // suppress hass-driven re-render mid-draw
      surface.setPointerCapture?.(e.pointerId);
      e.preventDefault();
    });
    surface.addEventListener("pointermove", (e) => {
      if (!start || !live) return;
      const b = boxOf(start, pct(e));
      live.style.cssText = `display:block;inset-inline-start:${b.x}%;top:${b.y}%;width:${b.w}%;height:${b.h}%`;
    });
    const finish = (e) => {
      if (!start) return;
      const b = boxOf(start, pct(e));
      start = null;
      this._drawing = false;
      if (live) live.style.cssText = "display:none";
      // Drop a stray tap (needs a real box); cap defended here too.
      if (b.w >= 1 && b.h >= 1 && this._zoneDrafts.length < this._zoneMax()) {
        this._zoneDrafts.push(b);
      }
      this._render();
    };
    surface.addEventListener("pointerup", finish);
    surface.addEventListener("pointercancel", finish);

    // Remove a committed zone by clicking it.
    this.shadowRoot.querySelectorAll(".zone-rect").forEach((el) => {
      el.addEventListener("click", () => {
        const i = Number(el.dataset.zone);
        if (Number.isInteger(i) && i >= 0 && i < this._zoneDrafts.length) {
          this._zoneDrafts.splice(i, 1);
          this._render();
        }
      });
    });

    this.shadowRoot.getElementById("zone-times-1")?.addEventListener("click", () => { this._cleanTimes = 1; this._render(); });
    this.shadowRoot.getElementById("zone-times-2")?.addEventListener("click", () => { this._cleanTimes = 2; this._render(); });
    this.shadowRoot.getElementById("zone-clear")?.addEventListener("click", () => { this._zoneDrafts = []; this._render(); });
    this.shadowRoot.getElementById("zone-clean")?.addEventListener("click", () => this._handleCleanZones());
  }

  /* ---- W2b: the full <eufy-vacuum-map> host (lazy chunk) ---- */

  _wantsFullMap() {
    // The full map host is worth loading when there's an actual map to draw on:
    // a live-map image OR the brand's VA room-blob render. Gated by show_map.
    return this._config?.show_map !== false
      && (!!this._liveMapUrl() || this._snapshot?.supports_va_render === true);
  }

  // Section under the header: the full <eufy-vacuum-map> slot when wanted, else the
  // lightweight W2a zone-draw map (which also covers a brand with zones but no map).
  // Wrapped in a collapsible group (mirrors the Rooms group) so the card stays compact;
  // when collapsed the body is dropped from the DOM — the map element survives on the
  // JS instance (this._mapEl) and is re-parented when expanded (see _maybeMountMap).
  _renderMapSection() {
    let body;
    if (this._wantsFullMap()) {
      const loading = this._mapEl ? "" : `<div class="map-loading">${this.t("vacuum_card.map_loading")}</div>`;
      body = `<div class="map-slot" id="map-slot">${loading}</div>`;
    } else {
      body = this._renderZoneMap();   // "" when there's nothing to draw on → no section
      if (!body) return "";
    }
    const collapsed = this._mapCollapsed;
    return `
      <div class="section map-section ${collapsed ? "is-collapsed" : ""}">
        <div class="group-head" id="map-toggle" role="button" tabindex="0" aria-expanded="${!collapsed}">
          <span class="section-label">${this.t("vacuum_card.map_label")}</span>
          <span class="group-chevron">▾</span>
        </div>
        ${collapsed ? "" : body}
      </div>`;
  }

  // Called after every render. Re-parents the persistent map element into the fresh
  // slot (it survives the card's innerHTML wipe — its zoom/pan/zone state lives on the
  // JS instance), or lazily loads + creates it the first time.
  _maybeMountMap() {
    if (!this._wantsFullMap()) return;
    const slot = this.shadowRoot.getElementById("map-slot");
    if (!slot) return;
    if (this._mapEl) {
      if (this._mapEl.parentNode !== slot) slot.appendChild(this._mapEl); // sync re-parent
      this._mapEl._langOverride = this._langOverride;                      // keep language in sync
      this._mapEl.hass = this._hass;                                       // forward latest hass (re-renders)
      return;
    }
    this._loadAndMountMap(slot);
  }

  // Push the card's language to the embedded map (its renderers read card._langOverride).
  _syncMapLang() {
    if (this._mapEl) { this._mapEl._langOverride = this._langOverride; this._mapEl._scheduleRender?.(); }
  }

  async _loadAndMountMap() {
    if (this._mapEl || this._mapLoading) return;
    this._mapLoading = true;
    try {
      // Dynamic import of the heavy map bundle's ABSOLUTE served URL (external; esbuild
      // leaves it a runtime load, like main.js's animal-svg) — loads only on demand.
      if (!this._mapModulePromise) {
        // Cache-busted by the map bundle's OWN content hash (esbuild --define
        // __MAP_VER__, see scripts/build-card.mjs). This URL is hard-coded here rather
        // than minted by `_frontend_url.py` like the other two bundles, so without a
        // version a deploy that changed the map left every browser on the old copy --
        // and not because of a service worker: on a plain-HTTP LAN origin there is none
        // (measured 2026-11-16), it is ordinary HTTP caching of a URL that never moved.
        // "dev" when unbundled, matching _ASSET_VER / SHIPPED_LOCALE_VER next door.
        this._mapModulePromise = import(
          `/eufy_vacuum/frontend/eufy-vacuum-map.js?v=${MAP_VER}`
        );
      }
      await this._mapModulePromise;
    } finally {
      this._mapLoading = false;
    }
    if (this._mapEl || !this._wantsFullMap()) return;
    const slot = this.shadowRoot.getElementById("map-slot");
    if (!slot) return;
    this._mapEl = document.createElement("eufy-vacuum-map");
    this._mapEl._langOverride = this._langOverride;   // map follows the card's language
    // hass before config so the host builds its state stack with hass already present.
    this._mapEl.hass = this._hass;
    this._mapEl.config = this._config;
    this._mapEl.setSnapshot?.(this._snapshot);
    this._applyThemeToMapHost();   // before it enters the document, so it never paints unthemed
    slot.appendChild(this._mapEl);
    this._render();  // re-render so the section drops the loading hint
  }

  /* ---- the theme layer for the NESTED map host ----
     <eufy-vacuum-map> has its OWN shadow root and injects foundationTokens into it, which
     DECLARES ~425 --evcc-* tokens. A declaration in an element's own tree beats a value
     inherited from this card, so forwarding hass/config/language was not enough: the map
     re-derived every surface from the Home Assistant theme while the card frame followed
     the Vacuum Agent one. Measured 2026-11-16 -- the card read Warm Light's #E7E0D3 for
     --evcc-surface-panel while a host injecting the same foundationTokens read
     color-mix(#1c2127 85%, #f0f2f5 15%). That is the dark map box in a light card.

     applyVaThemeToCard writes the resolved layer as INLINE properties, and inline beats
     the host's own :host rule -- the same bridge apply-theme.js makes for the modal host
     and the mounted preview card. Calling it with enabled=false is not a no-op and must
     not be skipped: it writes an EMPTY map, which is what REMOVES a previous paint when
     va_theme is turned off. Gated by [MAP-THEME-*]. */
  _applyThemeToMapHost() {
    if (!this._mapEl) return;
    applyVaThemeToCard(
      this._mapEl,
      this._hass,
      this._config?.vacuum_entity_id,
      this._config?.va_theme === true,
    );
    // Same reason the theme has to be bridged here at all: the map host injects
    // foundationTokens into its OWN shadow root, so a value inherited from this card
    // loses to its own declaration. Tracked separately from the card's own set.
    this._appliedMapThemeVars = applyCardThemeVars(
      this._mapEl, this._config, this._appliedMapThemeVars, animalHslComponents,
    );
  }

  async _handleCleanZones() {
    if (this._cleaningZones || !this._hass) return;
    const img = this.shadowRoot.getElementById("zone-img");
    const dims = { width: img?.naturalWidth ?? 0, height: img?.naturalHeight ?? 0 };
    // pct rects → normalized [x0,y0,x1,y1] (un-rotated + letterbox-corrected).
    const zones = draftsToNormalizedRects(this._zoneDrafts, dims, this._mapRotation());
    if (!zones.length) return;
    this._cleaningZones = true;
    this._render();
    try {
      await this._hass.callService("eufy_vacuum", "start_zone_clean", {
        vacuum_entity_id: this._vacuumId(),
        zones,
        clean_times: this._cleanTimes,
      });
      this._zoneDrafts = [];
    } catch (err) {
      console.error("[vacuum-agent] start_zone_clean failed", err);
      this.dispatchEvent(new CustomEvent("hass-notification", {
        detail: { message: this.t("vacuum_card.zones_failed") },
        bubbles: true, composed: true,
      }));
    } finally {
      this._cleaningZones = false;
      this._render();
    }
  }

  static getConfigElement() { return document.createElement(CARD_EDITOR); }

  static getStubConfig(hass) {
    const vacuum = Object.keys(hass?.states ?? {}).find((id) => id.startsWith("vacuum.")) ?? "";
    return { vacuum_entity_id: vacuum };
  }
}

/* ================================================================
   STYLES (own shadow root — sibling cards carry their own CSS)
   ================================================================ */

const CARD_CSS = `
  :host {
    display: block;
    --accent:       var(--evcc-accent, #3b82f6);
    --surface:      var(--evcc-surface-card, #1c2127);
    --border:       var(--evcc-border-default, rgba(255,255,255,0.10));
    --text-primary: var(--evcc-text-primary, #f0f2f5);
    --text-muted:   var(--evcc-text-muted, rgba(240,242,245,0.48));
    --radius:       var(--evcc-radius-card, 12px);
    /* Status surfaces for the sequence-override row. Mapped here WITH fallbacks
       like everything above, because this card is standalone: mounted on a plain
       Lovelace dashboard there is no --evcc-* anywhere in its ancestry, and a
       var() with no fallback would resolve to nothing. */
    --status-warning-bg:   var(--evcc-surface-warning, rgba(255,180,0,0.12));
    --status-warning-line: var(--evcc-sem-warning, #f5a623);
    --status-success-bg:   var(--evcc-surface-success, rgba(76,175,110,0.12));
    --status-success-line: var(--evcc-sem-success, #4caf6e);
  }
  /* REPLICA RNA0TM68 -- the card FRAME. Twins: src/room-card.js (as --ha-card-*) and
     src/cards/profile-card.js (.evcc-pcard). See src/theme-tokens/cards.js. */
  /* ISSUE #83 second pass -- the HA name is the MIDDLE fallback: VA token, then whatever
     an HA theme set, then our literal. This card frames with a plain div and never
     declares --ha-card-*, so unlike the room card there is no cycle to route around. */
  .card { background: var(--evcc-card-dashboard-frame-background, var(--evcc-card-frame-background, var(--surface))); border: var(--evcc-card-dashboard-frame-border-width, var(--evcc-card-frame-border-width, var(--ha-card-border-width, 1px))) solid var(--evcc-card-dashboard-frame-border-color, var(--evcc-card-frame-border-color, var(--border))); border-radius: var(--radius); box-shadow: var(--evcc-card-dashboard-frame-shadow, var(--evcc-card-frame-shadow, var(--ha-card-box-shadow, none))); overflow: hidden; max-width: 480px; }

  .header { display: flex; align-items: baseline; gap: 10px; padding: var(--evcc-card-dashboard-header-padding, var(--evcc-card-header-padding, var(--evcc-card-padding, 14px 16px 10px))); flex-wrap: wrap; }
  .header .va-lang { margin-inline-start: auto; align-self: center; }
  .title { font-size: calc(1.0rem * var(--evcc-card-dashboard-font-scale, var(--evcc-card-font-scale, 1))); font-weight: 700; color: var(--evcc-text-strong, var(--text-primary)); }
  .meta { font-size: calc(0.80rem * var(--evcc-card-dashboard-font-scale, var(--evcc-card-font-scale, 1))); color: var(--text-muted); display: inline-flex; align-items: center; gap: 8px; }
  .batt { white-space: nowrap; }

  .section { padding: var(--evcc-card-dashboard-section-padding, var(--evcc-card-section-padding, var(--evcc-card-padding, 4px 12px 8px))); }
  .section-label { font-size: calc(0.70rem * var(--evcc-card-dashboard-font-scale, var(--evcc-card-font-scale, 1))); font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; padding: 6px 4px 4px; }
  .rooms.is-disabled { opacity: 0.4; pointer-events: none; }
  .group-head { display: flex; align-items: center; gap: var(--evcc-space-sm, 8px); cursor: pointer; user-select: none; -webkit-tap-highlight-color: transparent; }
  .group-head .section-label { flex: 0 0 auto; }
  .group-head .count { font-size: calc(0.68rem * var(--evcc-card-dashboard-font-scale, var(--evcc-card-font-scale, 1))); font-weight: 600; color: var(--evcc-chip-active-text, color-mix(in srgb, var(--accent) 90%, white)); background: var(--evcc-chip-active-bg, color-mix(in srgb, var(--accent) 16%, transparent)); border-radius: 10px; padding: 1px 8px; }
  .group-chevron { margin-inline-start: auto; color: var(--text-muted); font-size: calc(0.9rem * var(--evcc-card-dashboard-font-scale, var(--evcc-card-font-scale, 1))); transition: transform var(--evcc-transition-normal, 150ms ease); }
  .rooms:not(.is-collapsed) .group-chevron,
  .map-section:not(.is-collapsed) .group-chevron { transform: rotate(180deg); }
  .empty { padding: var(--evcc-space-lg, 16px); font-size: calc(0.85rem * var(--evcc-card-dashboard-font-scale, var(--evcc-card-font-scale, 1))); color: var(--text-muted); }

  .room-row { border: 1px solid var(--border); border-radius: var(--evcc-radius-inner, 8px); margin: var(--evcc-space-xs, 4px) 0; overflow: hidden; }
  .room-row.is-selected { border-color: color-mix(in srgb, var(--accent) 55%, transparent); background: color-mix(in srgb, var(--accent) 6%, transparent); }
  .room-head { display: flex; align-items: center; gap: 10px; padding: var(--evcc-card-dashboard-row-padding, var(--evcc-card-row-padding, var(--evcc-card-padding, 8px 10px))); }
  .include { width: 22px; height: 22px; flex-shrink: 0; border: none; background: transparent; cursor: pointer; padding: 0; }
  .include .box { display: block; width: 18px; height: 18px; border-radius: 5px; border: 2px solid var(--text-muted); transition: all var(--evcc-transition-normal, 150ms ease); }
  .room-row.is-selected .include .box { background: var(--accent); border-color: var(--accent); box-shadow: inset 0 0 0 2px var(--surface); }
  .room-name { flex: 1; min-width: 0; font-size: calc(0.92rem * var(--evcc-card-dashboard-font-scale, var(--evcc-card-font-scale, 1))); font-weight: 600; color: var(--evcc-text-strong, var(--text-primary)); cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--accent); flex-shrink: 0; }
  .chevron { background: transparent; border: none; color: var(--text-muted); cursor: pointer; font-size: calc(0.9rem * var(--evcc-card-dashboard-font-scale, var(--evcc-card-font-scale, 1))); transition: transform var(--evcc-transition-normal, 150ms ease); }
  .room-row.is-open .chevron { transform: rotate(180deg); }

  .room-body { display: flex; flex-direction: column; gap: var(--evcc-section-gap, 10px); padding: 4px 12px 12px; border-top: 1px solid var(--border); }
  .carpet { font-size: calc(0.78rem * var(--evcc-card-dashboard-font-scale, var(--evcc-card-font-scale, 1))); color: var(--text-muted); background: var(--evcc-surface-subtle, rgba(255,255,255,0.04)); border: 1px solid var(--border); border-radius: var(--evcc-radius-inner, 8px); padding: 6px 10px; }
  .field-group { display: flex; flex-direction: column; gap: var(--evcc-card-dashboard-field-gap, var(--evcc-card-field-gap, var(--evcc-card-gap, 6px))); }
  .field-label { font-size: calc(0.70rem * var(--evcc-card-dashboard-font-scale, var(--evcc-card-font-scale, 1))); font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
  /* REPLICA RNN1M4G1 -- the card CHIP. Twin: src/room-card.js, which carries the
     primary and the reasoning. Mirrors .evcc-chip in src/styles/foundation.js; the
     fallbacks are the --evcc-chip-* token defaults, not what this card used to
     hardcode, so one chip token moves the panel and both cards identically. */
  .chips { display: flex; flex-wrap: wrap; gap: var(--evcc-chip-gap, 6px); }
  .chip { display: inline-flex; align-items: center; justify-content: center; min-height: var(--evcc-chip-height, 24px); padding: var(--evcc-chip-padding, 5px 14px); border-radius: var(--evcc-chip-radius, 999px); border: 1px solid var(--evcc-chip-border, var(--evcc-border-default)); background: var(--evcc-chip-bg, var(--evcc-surface-input)); color: var(--evcc-chip-text, var(--evcc-text-secondary)); font-size: calc(var(--evcc-chip-font-size, 0.82rem) * var(--evcc-card-dashboard-font-scale, var(--evcc-card-font-scale, 1))); font-weight: var(--evcc-chip-font-weight, 500); line-height: 1; cursor: pointer; transition: background var(--evcc-transition-normal, 150ms ease), border-color var(--evcc-transition-normal, 150ms ease), color var(--evcc-transition-normal, 150ms ease); }
  .chip:hover:not(.active) { background: var(--evcc-chip-hover-bg, var(--evcc-surface-panel)); color: var(--evcc-chip-hover-text, var(--evcc-text-primary)); border-color: var(--evcc-chip-hover-border, var(--evcc-border-strong)); }
  /* The active label's fallback is the card's SHIPPED colour (accent lightened 10%
     toward white, 4.02:1), not the panel's token default (bare accent, 3.49:1) -- the
     one deliberate exception to this set's fallbacks-are-the-token-defaults rule. See
     the long note at the twin in src/room-card.js. Pinned by [CHP-4]. */
  .chip.active { background: var(--evcc-chip-active-bg, color-mix(in srgb, var(--evcc-accent) 18%, transparent)); color: var(--evcc-chip-active-text, color-mix(in srgb, var(--evcc-accent) 90%, white)); border-color: var(--evcc-chip-active-border, color-mix(in srgb, var(--evcc-accent) 40%, transparent)); font-weight: 600; }
  ${SLIDER_ROW_CSS}

  .launcher { display: flex; flex-direction: column; gap: var(--evcc-section-gap, 10px); }
  .launch-group { display: flex; flex-direction: column; gap: var(--evcc-space-xs, 4px); }
  select { width: 100%; box-sizing: border-box; padding: 8px 10px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); color: var(--text-primary); font-size: calc(0.88rem * var(--evcc-card-dashboard-font-scale, var(--evcc-card-font-scale, 1))); appearance: none; -webkit-appearance: none; }
  /* The POPUP, which the rule above cannot reach. A closed <select> takes the card's
     background; the open option list is painted by the UA and on several platforms
     ignores the control's own colours entirely, so a dark card opened a light list.
     src/styles/foundation.js:134-137 already carries exactly this rule -- but it lives
     in sharedChipStyles, which NO card imports (the cards pull only foundationTokens),
     so the fix has existed and never applied here. This is the ONLY card-body select in
     the three cards: room-card's and profile-card's are inside their config EDITORS,
     which are HA chrome and deliberately left alone. */
  select option { background: var(--evcc-surface-panel, #1c2127); color: var(--evcc-text-primary, #f0f2f5); }
  .hint { font-size: calc(0.72rem * var(--evcc-card-dashboard-font-scale, var(--evcc-card-font-scale, 1))); color: var(--text-muted); padding: 0 2px; }

  .zone { display: flex; flex-direction: column; gap: 8px; }
  .zone-surface { position: relative; width: 100%; aspect-ratio: 1 / 1; border: 1px solid var(--border); border-radius: 8px; overflow: hidden; background: var(--evcc-surface-sunken, rgba(0,0,0,0.18)); touch-action: none; cursor: crosshair; -webkit-user-select: none; user-select: none; }
  .zone-rotator { position: absolute; inset: 0; }
  .zone-img { width: 100%; height: 100%; object-fit: contain; display: block; pointer-events: none; }
  .zone-overlay { position: absolute; inset: 0; pointer-events: none; }
  .zone-rect { position: absolute; box-sizing: border-box; border: 2px solid var(--accent); background: color-mix(in srgb, var(--accent) 22%, transparent); border-radius: 3px; cursor: pointer; pointer-events: auto; }
  .zone-rect:hover { background: color-mix(in srgb, var(--accent) 36%, transparent); }
  .zone-num { position: absolute; top: -1px; inset-inline-start: -1px; font-size: calc(0.6rem * var(--evcc-card-dashboard-font-scale, var(--evcc-card-font-scale, 1))); font-weight: 700; color: var(--evcc-text-on-accent, #fff); background: var(--accent); border-radius: 0 0 6px 0; padding: 0 5px; line-height: 1.45; }
  .zone-draft-live { position: absolute; display: none; box-sizing: border-box; border: 2px dashed var(--accent); background: color-mix(in srgb, var(--accent) 14%, transparent); }
  .zone-bar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .zone-bar .spacer { flex: 1; }
  .zone-hint { font-size: calc(0.72rem * var(--evcc-card-dashboard-font-scale, var(--evcc-card-font-scale, 1))); color: var(--text-muted); }

  .strict-order { display: flex; padding: 8px 4px 2px; }

  .map-section { padding: var(--evcc-card-dashboard-section-padding, var(--evcc-card-section-padding, var(--evcc-card-padding, 4px 12px 8px))); }
  .map-slot { display: block; min-height: 40px; }
  .map-loading { padding: 24px 12px; text-align: center; font-size: calc(0.78rem * var(--evcc-card-dashboard-font-scale, var(--evcc-card-font-scale, 1))); color: var(--text-muted); }

  .footer { display: flex; justify-content: flex-end; align-items: center; gap: var(--evcc-space-sm, 8px); padding: 10px 16px; border-top: 1px solid var(--border); }
  .btn { display: inline-flex; align-items: center; gap: 6px; padding: 7px 16px; border-radius: var(--evcc-radius-chip, 999px); border: 1px solid var(--border); background: transparent; color: var(--text-muted); font-size: calc(0.82rem * var(--evcc-card-dashboard-font-scale, var(--evcc-card-font-scale, 1))); font-weight: 600; cursor: pointer; transition: all var(--evcc-transition-normal, 150ms ease); }
  .btn:hover { color: var(--text-primary); }
  .btn-start { box-shadow: var(--evcc-card-dashboard-action-glow, var(--evcc-card-action-glow, none)); color: var(--evcc-text-on-accent, #fff); border-color: transparent; background: var(--accent); }
  .btn-start:hover { background: color-mix(in srgb, var(--accent) 85%, white); }
  .btn-start:disabled { opacity: 0.4; cursor: default; background: var(--accent); }
  .btn-start:active:not(:disabled) { transform: scale(var(--evcc-press-scale, 0.96)); }
  @keyframes spin { to { transform: rotate(360deg); } }
  .spin { animation: spin 0.9s linear infinite; display: inline-block; }
  /* ---- Sequence-override row -------------------------------------------------
     MOVED HERE 2026-08-24 from src/styles/rooms.js, where it had always lived and
     could never apply. This element attaches its own shadow root and injects only
     CARD_CSS + LANG_CSS, so the panel's stylesheet does not reach it -- shadow DOM
     encapsulation, not an oversight in the bundler. The row therefore rendered as
     unstyled divs on this surface for its entire life, and the only colour on it
     came from the generic .chip.active, i.e. the theme accent: a CONFIRMED MATCH
     painted amber on an amber-accented theme. Two commits believed they had fixed
     that by editing rooms.js.
     Three verification states, per the design: amber = checked and WRONG,
     green = confirmed, grey = could not check. */
  .sequence-override {
    margin-top: 8px;
    padding: 8px 10px;
    border-radius: var(--evcc-radius-inner, 8px);
    border: 1px solid color-mix(in srgb, var(--text-muted) 20%, transparent);
    background: color-mix(in srgb, var(--text-muted) 5%, transparent);
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-size: calc(0.85rem * var(--evcc-card-dashboard-font-scale, var(--evcc-card-font-scale, 1)));
  }
  .soro-header { display: flex; align-items: center; justify-content: space-between; gap: var(--evcc-space-sm, 8px); flex-wrap: wrap; }
  .soro-consent { font-size: calc(0.72rem * var(--evcc-card-dashboard-font-scale, var(--evcc-card-font-scale, 1))); color: var(--text-muted); flex: 1 1 auto; min-width: 0; }
  .soro-body { display: flex; flex-direction: column; gap: 6px; }
  .soro-names { color: inherit; word-break: break-word; }
  .soro-status { font-weight: 600; }
  .soro-diff { display: flex; flex-direction: column; gap: var(--evcc-space-xs, 4px); font-size: calc(0.8rem * var(--evcc-card-dashboard-font-scale, var(--evcc-card-font-scale, 1))); }
  .soro-diff small { color: var(--text-muted); margin-inline-end: 6px; display: inline-block; }
  /* wrap: two full-width buttons on a phone ran off the edge of the panel's copy
     of this row, and the same labels sit here. */
  .soro-actions { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }

  .soro-amber {
    background: var(--status-warning-bg);
    border-inline-start: 3px solid var(--status-warning-line);
    padding: 6px 10px;
    border-radius: var(--evcc-radius-inner, 6px);
  }
  .soro-green {
    background: var(--status-success-bg);
    border-inline-start: 3px solid var(--status-success-line);
    padding: 6px 10px;
    border-radius: var(--evcc-radius-inner, 6px);
  }
  .soro-grey {
    background: color-mix(in srgb, var(--text-muted) 12%, transparent);
    border-inline-start: 3px solid var(--text-muted);
    padding: 6px 10px;
    border-radius: var(--evcc-radius-inner, 6px);
    color: var(--text-muted);
  }
  /* The armed Clear. Danger colouring so an irreversible write to the user's own
     vendor-app sequence does not look like every other chip. */
  .soro-danger {
    background: color-mix(in srgb, var(--evcc-sem-error, #e05252) 18%, transparent);
    border-color: color-mix(in srgb, var(--evcc-sem-error, #e05252) 45%, transparent);
    color: var(--evcc-sem-error, #e05252);
    font-weight: 600;
  }

`;

defineCard(CARD_NAME, EufyDashboardCard);

registerCard({
  type: CARD_NAME,
  name: "Vacuum Agent — Dashboard Mode",
  description: "Compact multi-room control card: pick rooms + settings, run a saved profile or app scene, start / dock.",
  preview: true,
  // HA 2026.6+ "By entity" card picker: suggest this card (under the Community
  // section) when the user picks one of OUR managed vacuums. Ignored on older HA.
  getEntitySuggestion: (hass, entityId) => dashboardSuggestion(hass, entityId, CARD_NAME),
});
