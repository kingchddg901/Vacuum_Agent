/**
 * ============================================================
 * HARNESS: HEADLESS MOUNT ENTRY (browser bundle)
 * ============================================================
 *
 * Bundled by harness/build.mjs (esbuild → harness/dist/mount.js,
 * IIFE) and loaded into a Playwright Chromium page. Exposes
 * `window.__evcc` so the Node side can render any tab and screenshot
 * it.
 *
 * THE LOAD-BEARING PROPERTY
 * -------------------------
 * Renderers are pure: `render(ctx) -> HTML string`, reading state
 * only through the narrow `ctx.state` accessor. So we recreate the
 * EXACT ship path — `renderHeader(ctx) + renderView(ctx)` composed
 * into the same shadow-DOM frame as src/main.js, with the same
 * STYLES injected — and feed it a stub `state` plus a flat
 * `--evcc-*` bundle. Identical path, recolored only by the bundle:
 * zero test/prod skew. The harness is the only genuinely new piece;
 * everything it renders already ships.
 *
 * Structure and color are orthogonal inputs to one render: the
 * fixture (stub state) decides which states are present; the bundle
 * decides their color. Neither knows about the other.
 *
 * ============================================================
 */

import { VacuumCardRenderers } from "../src/renderers/index.js";
import { VacuumCardState } from "../src/state/index.js";
import {
  buildRenderContext,
  renderHeader,
  renderView,
  VIEWS,
  VIEW_ORDER,
} from "../src/render-cycle.js";
import { STYLES, MODAL_HOST_STYLES, applyDynamicTheme } from "../src/styles/index.js";
import { applyThemeToCard } from "../src/styles/apply-theme.js";
import { registerLocale, applyDir } from "../src/i18n/index.js";
import { ensureFontFacesInDocument } from "../src/styles/fonts.js";
import { en } from "../src/i18n/en.js";
import { formatShadow, parseShadow } from "../src/theme-tokens/shadow-value.js";
import { flattenLocale } from "../src/i18n/flatten.js";
import { makeStubState, makeNullObject } from "./fixtures/stub-state.js";
import { makePseudoLong } from "./lib/pseudo-locale.mjs";
import { GALLERY } from "./fixtures/gallery.js";
import { README_SHOTS } from "./fixtures/readme-shots.js";
import { CARD_FIXTURES, CARD_STATES, CARD_SERVICE_RESPONSES } from "./fixtures/cards.js";
import { SEMANTIC_COLOR_TOKENS } from "./semantic-tokens.js";
import { BADGE_MARK_PATHS, MARK_VIEWBOX } from "../src/renderers/badge-marks.js";
import { detectFloorScope, clampThemeScalars, isFloorOnlyKeySet, floorTypeNames } from "../src/theme-tokens/floor-scope.js";
import { flattenThemeBuckets } from "../src/theme-tokens/flatten.js";
import { THEME_TOKEN_MAP } from "../src/theme-tokens/index.js";
import { THEME_PREVIEW_REGISTRY } from "../src/renderers/theme-preview-registry.js";
import { themeLibraryFixture, tokenCount } from "./fixtures/theme-library.mjs";
// REAL-CARD MOUNT (opt-in): importing main.js for its side effect registers
// <eufy-vacuum-command-center> with customElements. Everything above renders a
// SYNTHETIC frame; this is the only path that builds the card's own.
import "../src/main.js";
// STANDALONE CARD MOUNT (opt-in): same deal for the three sibling Lovelace cards.
// This mirrors src/cards-standalone.js — the bundle a real install loads on every
// HA page — so the harness defines the cards from SOURCE, never from the built
// artifact under custom_components/.../frontend/ (which only changes on a deploy
// build, so rendering from it would shoot whatever was last deployed while every
// test stayed green).
import "../src/room-card.js";
import "../src/cards/dashboard-card.js";
import "../src/cards/profile-card.js";

/* =========================================================
   GLOBAL STUB: window.AnimalSVG
   =========================================================
   The one known purity breach: src/renderers/rooms.js reads
   window.AnimalSVG directly at render time (a renderer reaching
   outside its ctx contract). We stub it headlessly; routing it
   through ctx is the idiomatic fix, tracked as a follow-up.
   ========================================================= */

if (typeof window !== "undefined" && !window.AnimalSVG) {
  window.AnimalSVG = {
    // DERIVED AT BUILD TIME from the custom_components/eufy_vacuum/frontend/
    // animal-svg/animals/ DIRECTORY -- see the block above `animalIds` in
    // harness/build.mjs, which reads it and injects it through esbuild `define`,
    // the same way __ASSET_VER__ arrives.
    //
    // THIS USED TO BE A HAND-KEPT LITERAL AND IT DRIFTED THREE TIMES. It listed
    // five while seven shipped, so every harness shot of the mascot picker silently
    // under-represented the product (`fox` and `mittens` were invisible to any render
    // the harness produced). `46378b0d` then added `red-fox-natural` and left it at
    // seven. Then `targ` (#91) merged and reddened master, which is what finally made
    // the point structural: the animal submission workflow writes a module into that
    // directory and opens the PR itself, so a mirror only a human can update means
    // EVERY community animal lands red through no fault of the contributor.
    //
    // The gate that caught all three (gallery-completeness.spec.mjs) STAYS, and its
    // own note records what it can and cannot still see now that this is derived.
    //
    // The `typeof` guard is for a direct import outside the bundle, where esbuild has
    // not substituted the identifier: it yields [], which the gate's own
    // "the stub returned nothing" assertion rejects rather than passing quietly.
    list: () => (typeof __ANIMAL_IDS__ === "undefined" ? [] : __ANIMAL_IDS__),
    has: () => true,
    get: (name) => ({
      id: name,
      key: name,
      label: name,
      name,
      viewBox: "0 0 100 100",
      svg: `<svg viewBox="0 0 100 100" aria-hidden="true"></svg>`,
      markup: `<svg viewBox="0 0 100 100" aria-hidden="true"></svg>`,
      paths: [],
    }),
  };
}

/* =========================================================
   HA `ha-card` CHROME SHIM (harness-only)
   =========================================================
   The real host frame is <ha-card>, a Home Assistant element that
   supplies display:block + a card background/border/shadow. It does
   not exist headlessly, so we emulate its chrome here. This stands
   in for HA — it is NOT shipped. Card content styling still comes
   entirely from the real STYLES (`:host` + `.evcc-*`).
   ========================================================= */

const HA_CARD_SHIM = `
  ha-card {
    display: block;
    background: var(--ha-card-background, var(--card-background-color, #1c2127));
    border-radius: var(--ha-card-border-radius, 12px);
    border: 1px solid var(--ha-card-border-color, rgba(255, 255, 255, 0.08));
    box-shadow: var(--ha-card-box-shadow, 0 2px 6px rgba(0, 0, 0, 0.25));
    color: var(--primary-text-color, #e1e2e4);
    overflow: hidden;
  }
`;

// Freeze animations/transitions for deterministic capture (Wave 3 uses
// this; harmless in Wave 1). Applied only when opts.freeze is set.
const FREEZE_STYLE = `
  *, *::before, *::after {
    animation-delay: 0s !important;
    animation-duration: 0s !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0s !important;
    transition-delay: 0s !important;
    caret-color: transparent !important;
  }
`;

/* =========================================================
   FRAME (byte-faithful to src/main.js _ensureShellFrame)
   ========================================================= */

function frameHtml(view, headerHtml, viewHtml, freeze, modalHtml, chrome = {}) {
  // viewport/bottomNav/overlay mirror main.js's mobile fork (see render): on
  // mobile the shell is tagged data-viewport="mobile", the header is the mobile
  // header, and the bottom-nav / overflow-sheet regions are populated. Desktop
  // leaves them empty exactly as the live card does.
  const { viewport = "desktop", bottomNavHtml = "", mobileOverlayHtml = "" } = chrome;
  // Body-level modal host, mirroring main.js _renderModals(): in the live card,
  // modals mount to document.body with their OWN MODAL_HOST_STYLES (the shadow
  // modalStyles are inert). We reproduce that as a sibling of <ha-card> in the
  // shadow root so it inherits the host's --evcc-* tokens and Playwright's
  // shadow-piercing clip can crop straight to the modal.
  const modalBlock = modalHtml
    ? `<style data-evcc-modal-host-style>${MODAL_HOST_STYLES}</style>`
      + `<div class="evcc-modal-host" data-evcc-modal-host>${modalHtml}</div>`
    : "";
  return `
    <style data-evcc-style-root>${STYLES}</style>
    <style data-evcc-harness-chrome>${HA_CARD_SHIM}</style>
    ${freeze ? `<style data-evcc-harness-freeze>${FREEZE_STYLE}</style>` : ""}

    <ha-card>
      <div class="evcc-shell" data-viewport="${viewport}">
        <div data-evcc-header-root>${headerHtml}</div>
        <div class="evcc-view-stage" data-evcc-view-stage data-view="${view}">
          <div class="evcc-view-root" data-evcc-view-root="${view}" aria-hidden="false">${viewHtml}</div>
        </div>
        <div data-evcc-bottom-nav-root>${bottomNavHtml}</div>
        <div data-evcc-mobile-overlay-root>${mobileOverlayHtml}</div>
      </div>
    </ha-card>
    ${modalBlock}
  `;
}

/* =========================================================
   RENDER ONE TAB
   ========================================================= */

/**
 * Render a single tab headlessly into #root's shadow DOM and apply a
 * token bundle. Returns a serialisable result (never throws to the
 * page) so the Node side can assert on it.
 *
 * @param {string} view - a VIEWS value (e.g. "rooms").
 * @param {object} [opts]
 * @param {object} [opts.bundle]    - flat `--evcc-*` -> value map (default {}).
 * @param {object} [opts.overrides] - per-accessor real state returns.
 * @param {number} [opts.width]     - host width in px (default 500).
 * @param {boolean}[opts.freeze]    - freeze animations for determinism.
 * @param {string} [opts.modal]     - a renderer method name (e.g.
 *   "renderExternalWizardModal") to render as a body-level modal host. Opt-in
 *   because the stub null-object makes every modal's isOpen() accessor truthy.
 * @param {string} [opts.lang]      - BCP-47 code seeded into the stub
 *   `_hass.locale.language` so renderers resolve THIS locale (default: the stub
 *   coerces to English). Pair with registerLocale() to render a foreign/pseudo
 *   catalog and prove the UI actually switches language + survives the layout.
 * @param {boolean}[opts.mobile]    - render the MOBILE chrome: forces
 *   state.isMobileViewport()->true, tags the shell data-viewport="mobile", and
 *   composes the mobile header + bottom nav + overlay (renderMobile*), exactly
 *   as main.js forks. The CALLER should also size the page viewport (the bottom
 *   nav is viewport-fixed) — see the mobile layout gate.
 * @returns {{view,ok,error?,stack?,headerLen?,viewLen?,misses:{state:string[],hass:string[]}}}
 */
// A fixed instant for DETERMINISTIC relative-time rendering. The live-progress
// overlay (and any "N ago" pill) computes against Date.now(), so without this the
// gallery-rooms-active baseline flaps by a line as wall-clock advances between
// runs. Freezing Date.now() + argless `new Date()` — while leaving `new Date(iso)`
// parsing of fixture timestamps intact — pins every render to the same moment.
// Active only when `freeze` is set (every visual-regression render passes it).
const FROZEN_NOW = Date.parse("2026-06-07T12:00:00Z");
function freezeClock() {
  const RealDate = Date;
  class FrozenDate extends RealDate {
    constructor(...args) { super(...(args.length ? args : [FROZEN_NOW])); }
    static now() { return FROZEN_NOW; }
  }
  globalThis.Date = FrozenDate;
  return () => { globalThis.Date = RealDate; };
}

function render(view, opts = {}) {
  const font = opts.font ?? null;
  const { bundle = {}, overrides = {}, controller = null, width = 500, height = null, freeze = false, modal = null, lang = null, mobile = false, real = null } = opts;
  const restoreClock = freeze ? freezeClock() : null;

  const stateMisses = new Set();
  const hassMisses = new Set();
  const result = { view, ok: false, misses: { state: [], hass: [] } };

  try {
    // Mobile mode forces isMobileViewport()->true (a caller override still wins).
    const effectiveOverrides = mobile ? { isMobileViewport: () => true, ...overrides } : overrides;
    const state = makeStubState({ overrides: effectiveOverrides, record: stateMisses, real });

    // Minimal card stub: renderers read exactly _config/_state/_renderers/
    // _view/_mobileMoreOpen. _hass is a recording null-object so any direct
    // hass reach (another contract breach) is surfaced, not silently fed.
    const card = {
      // Pin the requested locale via config (the explicit per-dashboard override)
      // so it renders FAITHFULLY — this is the path a user takes when they pick a
      // language, and crucially it BYPASSES the draft-gate (resolveLang sends a
      // draft reached via the system language back to English; a pin does not).
      // No lang -> {} -> English canonical renders are unchanged.
      // opts.config carries anything a renderer reads straight off the card's own
      // config rather than through state — the Setup tab's vacuum_entity_id is the
      // only one today, and without it that tab renders its unregistered branch.
      _config: { ...(opts.config ?? {}), ...(lang ? { i18n: { locale: String(lang) } } : {}) },
      _state: state,
      _renderers: null,
      _view: view,
      _mobileMoreOpen: false,
      _learningController: controller,
      // Seed locale.language when a lang is requested so renderers resolve THIS
      // locale; otherwise the null-object coerces to "" -> English (unchanged).
      _hass: makeNullObject(hassMisses, "_hass", lang ? { locale: { language: lang } } : null),
    };
    const renderers = new VacuumCardRenderers(card);
    card._renderers = renderers;

    const ctx = buildRenderContext(card); // real builder; view comes from card._view
    // Header forks by viewport exactly as main.js does; the bottom nav + overflow
    // overlay are mobile-only chrome (empty on desktop).
    const headerHtml = mobile && typeof renderers.renderMobileHeader === "function"
      ? renderers.renderMobileHeader(ctx)
      : renderHeader(ctx);
    const viewHtml = renderView(ctx);
    const bottomNavHtml = mobile && typeof renderers.renderMobileBottomNav === "function"
      ? renderers.renderMobileBottomNav(ctx) : "";
    const mobileOverlayHtml = mobile && typeof renderers.renderMobileOverlay === "function"
      ? renderers.renderMobileOverlay(ctx) : "";
    // Body-level modals (main.js _renderModals) live outside renderView, so a
    // fixture that wants one names its renderer via opts.modal. We render only
    // that one — NOT every modal renderer — because the null-object would make
    // each modal's isOpen() guard truthy and emit garbage for unrelated shots.
    const modalHtml =
      modal && typeof renderers[modal] === "function" ? renderers[modal](ctx) : "";

    const root = document.getElementById("root");
    root.innerHTML = "";
    const host = document.createElement("div");
    host.id = "evcc-host";
    host.style.width = `${width}px`;
    // A DEFINITE height where the view owns a scroll container. `:host` is
    // height:100%, so an auto-height host lets a scroller grow to its content
    // instead of scrolling — the Themes token editor then renders all ~400 token
    // rows at once, which is a harness artefact, not a view anyone ever sees.
    // Omit for the tabs that genuinely flow (their full length IS the shot).
    if (height) host.style.height = `${height}px`;
    // Faithful to src/main.js _render(): stamp dir on the host from the resolved
    // language so `direction` inherits into the shadow tree and the logical CSS
    // (inset/margin/padding-inline-*) flips for RTL. Without this the harness
    // rendered RTL *strings* but never the RTL *layout*, so an RTL flip could not
    // be gated at all. LTR langs (and lang=null) stamp dir="ltr" — no [dir="ltr"]
    // selector exists and ltr is the default, so every existing baseline is
    // pixel-identical.
    applyDir(host, lang);
    // Accessibility typeface, stamped the same way and for the same reason dir
    // is: styles/fonts.js keys --evcc-font-family off :host([data-evcc-font=…]),
    // so without the attribute the harness would render the font's STRINGS but
    // never the font itself — exactly the gap applyDir was added to close for
    // RTL layout. src/main.js's _applyFontAttribute does this on the live card.
    //
    // The attribute ALONE was not enough, and the gate said otherwise for three
    // days. Chromium ignores @font-face declared inside a shadow tree, so the
    // faces must be registered on the DOCUMENT — every SHIP entry calls
    // ensureFontFacesInDocument() for exactly this reason (live:FONT-1) and this
    // entry did not. Measured before the fix: document.fonts.size === 0, zero
    // network requests for either woff2, and a span styled with the OpenDyslexic
    // stack measuring identically to plain sans-serif. The consequence was that
    // gallery-rooms-opendyslexic.png was BYTE-IDENTICAL to gallery-rooms-active.png
    // (both sha256 16f6440f…), i.e. the typeface gate was pinning the default face
    // and could never have failed. Idempotent, so calling it per render is free.
    if (font) {
      ensureFontFacesInDocument();
      host.setAttribute("data-evcc-font", font);
    }
    root.appendChild(host);

    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = frameHtml(view, headerHtml, viewHtml, freeze, modalHtml, {
      viewport: mobile ? "mobile" : "desktop",
      bottomNavHtml,
      mobileOverlayHtml,
    });

    // CALL apply-theme's applier; do not re-implement it.
    //
    // This loop used to be a hand-rolled copy, with a comment saying it behaved
    // "exactly as src/styles/apply-theme.js does". That held only while the real
    // applier did nothing but set properties. ISSUE #65 added `syncColourScheme`
    // to it -- the light/dark stamp every scheme-keyed rule depends on -- and a
    // mirror cannot inherit a step it does not know about, so every harness shot,
    // every CVD report and every visual-regression baseline would have rendered
    // the card with NO scheme attribute and silently kept passing. A re-rendering
    // of production is a fixture that agrees with the caller instead of the callee.
    applyDynamicTheme(host, { tokens: bundle });

    // Mirror apply-theme.js step 2 (applyDynamicTheme(card._modalHost)):
    // the body-level modal host gets the resolved layer on its OWN node
    // too, so an explicit --evcc-modal-* override outranks the canonical-
    // derived stylesheet defaults in MODAL_HOST_STYLES — exactly as it
    // does on the live card.
    const modalHostEl = modalHtml ? shadow.querySelector("[data-evcc-modal-host]") : null;
    if (modalHostEl) {
      applyDynamicTheme(modalHostEl, { tokens: bundle });
    }

    result.ok = true;
    result.headerLen = headerHtml.length;
    result.viewLen = viewHtml.length;
    result.modalLen = modalHtml.length;
  } catch (err) {
    result.ok = false;
    result.error = String((err && err.message) || err);
    result.stack = err && err.stack
      ? String(err.stack).split("\n").slice(0, 8).join("\n")
      : null;
  }

  if (restoreClock) restoreClock();
  result.misses.state = [...stateMisses].sort();
  result.misses.hass = [...hassMisses].sort();
  return result;
}

/* =========================================================
   EXPOSE
   ========================================================= */

/**
 * Render a named gallery entry (a fixture that forces every colored
 * branch of a tab). Returns the render result plus the entry's clip
 * selector and label for the Node-side capture.
 */
function renderGallery(id, opts = {}) {
  const entry = GALLERY.find((g) => g.id === id);
  if (!entry) return { id, ok: false, error: `unknown gallery id: ${id}`, misses: { state: [], hass: [] } };
  const res = render(entry.view, {
    overrides: entry.state,
    controller: entry.controller ?? null,
    bundle: { ...(entry.bundle || {}), ...(opts.bundle || {}) },
    width: opts.width,
    freeze: opts.freeze,
    modal: entry.modal ?? null,
    lang: opts.lang ?? null,
    mobile: opts.mobile ?? false,
    // Entry-declared, overridable per shot — so one fixture can be shot in both
    // typefaces without a second fixture that could drift from the first.
    font: opts.font ?? entry.font ?? null,
  });
  return { ...res, id, clip: entry.clip ?? null, label: entry.label };
}

/**
 * Render one README panel shot and MEASURE what landed on screen.
 *
 * The measurement is the whole point. `render()` succeeds — ok:true, a headerLen,
 * a viewLen — for a tab that rendered its empty state, because an empty state is a
 * successful render of nothing. `renderRoomsView` returns `.evcc-empty` the moment
 * `getRoomsForActiveMap()` is falsy, and the resulting PNG has the right chrome,
 * the right tab active, and no content. So this returns live counts off the shadow
 * tree plus the rendered text, and the Node side refuses to write a file whose
 * fixture's declared `gate` is not met (harness/shoot-readme.mjs).
 *
 * A shot may name a `gallery` entry instead of carrying its own `state`, so the
 * seven tabs the all-states gallery already fixtures are shot from THAT fixture
 * rather than a second copy that could drift from it.
 *
 * @param {string} id - a README_SHOTS id.
 * @param {object} [opts]
 * @param {object} [opts.bundle] - flat `--evcc-*` map applied to the host.
 * @param {number} [opts.width]  - host width in CSS px.
 * @param {object} [opts.data]   - payload for fixtures whose `state` is a factory
 *   (the theme shots, which are seeded with the shipped theme library).
 * @returns {object} serialisable render report (never throws to the page).
 */
function renderReadmeShot(id, opts = {}) {
  const entry = README_SHOTS.find((s) => s.id === id);
  if (!entry) return { id, ok: false, error: `unknown README shot: ${id}`, misses: { state: [], hass: [] } };

  const gallery = entry.gallery ? GALLERY.find((g) => g.id === entry.gallery) : null;
  if (entry.gallery && !gallery) {
    return { id, ok: false, error: `shot "${id}" names a gallery entry that does not exist: ${entry.gallery}`, misses: { state: [], hass: [] } };
  }

  // A fixture's `state` may be a FACTORY (data) -> overrides, so a shot that needs a
  // live VacuumCardState can build one per render instead of sharing mutable state
  // across shots. `__real` is that instance, lifted out into the stub's real layer.
  const authored = typeof entry.state === "function" ? entry.state(opts.data ?? {}) : (entry.state ?? {});
  const { __real: real = null, ...overrides } = authored;

  // A gallery-backed shot may overlay a few accessors WITHOUT editing the gallery
  // fixture, whose render is a committed visual baseline. Used to suppress
  // null-object artefacts that are harmless in an all-states colour sheet but read
  // as a live state in a published screenshot (an action button stuck on
  // "Working...", for instance).
  const res = render(entry.view, {
    overrides: gallery ? { ...gallery.state, ...(entry.overlay ?? {}) } : overrides,
    controller: (gallery ? gallery.controller : entry.controller) ?? null,
    real: gallery ? null : real,
    config: entry.config ?? { vacuum_entity_id: "vacuum.alfred" },
    bundle: { ...(gallery?.bundle || {}), ...(entry.bundle || {}), ...(opts.bundle || {}) },
    width: opts.width ?? entry.width,
    height: entry.height ?? null,
    freeze: true,
    modal: (gallery ? gallery.modal : entry.modal) ?? null,
  });

  const clip = (gallery ? gallery.clip : entry.clip) ?? null;
  const out = { ...res, id, file: entry.file, label: entry.label, clip };
  if (!res.ok) return out;

  /* ---- measure ---- */
  const host = document.getElementById("evcc-host");
  const root = host && host.shadowRoot;
  // Measure the SHELL, not the shadow root: the root's textContent also carries the
  // injected <style> blocks, which are tens of kilobytes of CSS and documentation
  // prose. Every text assertion would then be matching against the stylesheet — and
  // the `[object Object]` / `NaN` artefact check would be reading comments.
  const scope = clip ? root?.querySelector(clip) : root?.querySelector(".evcc-shell");
  if (!scope) {
    out.ok = false;
    out.error = clip ? `clip selector matched nothing: ${clip}` : "no shadow root after render";
    return out;
  }

  const counts = {};
  for (const selector of Object.keys(entry.gate?.selectors ?? {})) {
    try {
      counts[selector] = scope.querySelectorAll(selector).length;
    } catch {
      counts[selector] = -1;   // an unparseable selector is a fixture bug, not a pass
    }
  }

  const box = scope.getBoundingClientRect();
  // Overflow, so "nothing is clipped" is measured rather than eyeballed. ha-card's
  // chrome is overflow:hidden, so anything the shell cannot fit is cropped out of
  // the capture silently. A shot given an explicit `height` is a BOUNDED panel —
  // its view owns a scroll container and scrolling is the design, not a clip — so
  // the vertical check is skipped for those (`bounded` below carries that out).
  const shell = root.querySelector(".evcc-shell");
  out.metrics = {
    counts,
    text: (scope.textContent || "").replace(/\s+/g, " ").trim(),
    height: Math.round(box.height),
    width: Math.round(box.width),
    activeTab: root.querySelector(".evcc-nav-tab.active")?.getAttribute("data-view") ?? null,
    emptyStates: scope.querySelectorAll(".evcc-empty").length,
    overflowY: shell ? shell.scrollHeight - shell.clientHeight : 0,
    overflowX: shell ? shell.scrollWidth - shell.clientWidth : 0,
  };
  out.bounded = Boolean(entry.height);
  out.gate = entry.gate ?? {};
  return out;
}

/**
 * Ingest gate — turn an UNTRUSTED theme export into a safe flat bundle, the
 * same validate + clamp path import_theme uses. Pure data in, pure data out:
 *   - keep only known registry `--evcc-*` keys (drops unknown keys AND
 *     unknown floor-type namespaces this build doesn't recognise);
 *   - clamp bounded scalars to each token's range (clampThemeScalars);
 *   - drop non-primitive values; never eval;
 *   - flatten the three buckets through flattenThemeBuckets, which COMPOSES
 *     `alpha[k]` onto `colors[k]` instead of overwriting it. Concatenating
 *     them (the old behaviour) resolved a paired key to a bare `0.76` — a
 *     defined-but-invalid colour, so the CSS fallback never fired and the
 *     built-in default painted, with `0 skipped` reported.
 * The returned values are applied downstream via host.style.setProperty
 * (CSS-validated), never injected into HTML — so running a stranger's export
 * in CI is safe.
 *
 * @param {object} envelope - parsed export ({ theme:{tokens,colors,alpha}, scope? }).
 * @returns {{ bundle: object, scope: string[], report: object }} report carries
 *   `composed` (keys whose alpha was baked in — positive evidence the path
 *   fired) and `unappliedAlpha` (alpha entries that reached nothing: no colour
 *   for that key, or a base no alpha can bake into). Neither was visible before,
 *   which is why `0 clamped, 0 skipped` read as an all-clear over dead colours.
 */
function ingestTheme(envelope) {
  const report = {
    ok: false, reason: null, keyCount: 0, clamped: 0,
    skippedKeys: [], unknownFloor: [], composed: [], unappliedAlpha: [],
  };
  if (!envelope || typeof envelope !== "object" || Array.isArray(envelope)) {
    report.reason = "not an object";
    return { bundle: {}, scope: [], floorOnly: false, report };
  }
  if (!envelope.theme || typeof envelope.theme !== "object") {
    report.reason = "missing theme";
    return { bundle: {}, scope: [], floorOnly: false, report };
  }

  report.unknownFloor = detectFloorScope(envelope).unknown;
  const { envelope: clamped, corrected } = clampThemeScalars(envelope, THEME_TOKEN_MAP);
  report.clamped = corrected;

  const theme = clamped.theme || {};
  // Validate PER BUCKET (registry membership + primitive), keeping the three
  // apart — they only merge in flattenThemeBuckets, which knows that `alpha`
  // composes onto `colors` rather than replacing it.
  const kept = { tokens: {}, colors: {}, alpha: {} };
  for (const bucket of ["tokens", "colors", "alpha"]) {
    const dict = theme[bucket];
    if (!dict || typeof dict !== "object") continue;
    for (const [key, value] of Object.entries(dict)) {
      if (typeof key !== "string" || !key.startsWith("--evcc-") || !THEME_TOKEN_MAP[key]) {
        report.skippedKeys.push(key);
        continue;
      }
      if (value == null || typeof value === "object" || typeof value === "function") {
        report.skippedKeys.push(key);
        continue;
      }
      kept[bucket][key] = value;
    }
  }
  const { bundle, composed, unappliedAlpha } = flattenThemeBuckets(kept);
  report.composed = composed;
  report.unappliedAlpha = unappliedAlpha;
  report.keyCount = Object.keys(bundle).length;
  report.ok = true;
  const scope = Array.isArray(envelope.scope) ? envelope.scope.slice() : detectFloorScope(envelope).known;
  // `scope` says WHICH floor types this defines. `floorOnly` says whether that is
  // ALL it defines. Two different questions — see isFloorOnlyKeySet.
  const floorOnly = isFloorOnlyKeySet(Object.keys(bundle));
  return { bundle, scope, floorOnly, report };
}

/**
 * Render the Themes (presets) grid with a REAL state seeded with a theme
 * library. The stub null-object can't exercise the facet filter (every accessor
 * returns a truthy null-object), so this gives the theme picker a faithful
 * fixture: derived tags, facet bar, search, and Browse link rendered as they
 * ship. `themes` is an array of library entries ({id,name,tokens,colors,alpha,
 * source?}); `bundle` themes the host; `activeThemeId` marks one Active.
 */
function renderThemePresets(themes, opts = {}) {
  const { bundle = {}, width = 760, height = null, activeThemeId = null, facets = null, search = "", editId = null, filtersOpen = false, themeMode = null, deviceThemeId = null } = opts;
  const result = { ok: false };
  try {
    const list = Array.isArray(themes) ? themes : [];
    const card = {
      _config: {},
      _renderers: null,
      _view: "theme",
      _mobileMoreOpen: false,
      _hass: makeNullObject(new Set(), "_hass"),
    };
    const state = new VacuumCardState({}, {});
    const library = {};
    for (const t of list) library[t.id] = t;
    state.setThemeLibrary({
      library,
      themes: list.map((t) => ({ id: t.id, name: t.name })),
      default_theme_id: list[0]?.id || null,
    });
    state.setThemeSubTab("presets");
    if (activeThemeId) state.applyThemeActivation(activeThemeId, { clearDraft: true });
    // Pre-seed the filter exactly as the binding would (togglePresetFacet /
    // setPresetSearchQuery), so a screenshot can show a filtered state and the
    // returned `shown` exercises filteredPresetIds in-browser.
    if (facets) {
      for (const [facet, values] of Object.entries(facets)) {
        for (const v of values) state.togglePresetFacet(facet, v);
      }
    }
    if (search) state.setPresetSearchQuery(search);
    if (editId) state.setPresetTagEditId(editId);
    if (filtersOpen) state.togglePresetFilters();
    if (themeMode === "device") {
      state.setThemeMode("device");
      if (deviceThemeId) state.setDeviceThemeId(deviceThemeId);
    }
    result.shown = state.filteredPresetIds();
    card._state = state;
    const renderers = new VacuumCardRenderers(card);
    card._renderers = renderers;

    const presetsHtml = renderers._renderThemePresets(state._ensureThemeState());
    const viewHtml = `<div class="evcc-view evcc-view--theme"><div class="evcc-view-content">${presetsHtml}</div></div>`;

    const root = document.getElementById("root");
    root.innerHTML = "";
    const host = document.createElement("div");
    host.id = "evcc-host";
    host.style.width = `${width}px`;
    // A fixed height lets the grid's scroll container flex (mirrors the live
    // card, where the view sits in a bounded shell); omit for natural height.
    if (height) host.style.height = `${height}px`;
    root.appendChild(host);
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = frameHtml("theme", "", viewHtml, false, "");
    for (const [key, value] of Object.entries(bundle)) {
      if (value !== null && value !== undefined && value !== "") host.style.setProperty(key, value);
    }
    result.ok = true;
  } catch (err) {
    result.ok = false;
    result.error = String((err && err.message) || err);
    result.stack = err && err.stack ? String(err.stack).split("\n").slice(0, 8).join("\n") : null;
  }
  return result;
}

/**
 * Render the FULL theme view (presets / palette / TOKEN EDITOR) with a REAL
 * state seeded from a theme library — the editor's counterpart to
 * renderThemePresets above.
 *
 * WHY THIS EXISTS: render()'s stub state supplies no theme data, so the editor
 * body renders EMPTY. A layout probe against it reports a clean shell having
 * measured nothing — it did exactly that, greenly, and claimed the theme editor
 * fits on a phone while the real device clipped the search box, the preview copy
 * and the footer. The token editor was unreachable below 600px until the
 * MOBILE_TOKEN_EDITOR test build, which is why no fixture ever existed.
 *
 * `themes` is plain serialisable data (harness/fixtures/theme-library.mjs), so a
 * spec can pass it through page.evaluate; the live VacuumCardState is built HERE,
 * in-page, because functions cannot cross that boundary. Everything else — chrome,
 * the mobile fork, bundle application — is render()'s rather than a copy of it:
 * `real` delegates each accessor to the genuine state, while render()'s own
 * `mobile` override still wins for isMobileViewport().
 *
 * @param {Array<{id:string,name:string,tokens:object,colors?:object,alpha?:object}>} themes
 * @param {{subTab?:"presets"|"palette"|"tokens", activeThemeId?:string|null}} [opts]
 *        plus every render() option (width/height/mobile/freeze/bundle/lang...).
 */
function renderThemeEditor(themes, opts = {}) {
  const { subTab = "tokens", activeThemeId = null, ...rest } = opts;
  try {
    // Pass null to use the derived default fixture. It is generated HERE, in-page,
    // from the same THEME_TOKEN_REGISTRY the card itself loaded — a spec-side
    // import cannot be trusted to match (Playwright's Node loader does not even
    // resolve that module's `export let`), and a fixture that drifts from the
    // registry silently stops covering whichever group was added last.
    const list = Array.isArray(themes) && themes.length ? themes : themeLibraryFixture();
    if (!list.length) {
      return { view: "theme", ok: false, misses: { state: [], hass: [] },
               error: "renderThemeEditor: no themes supplied — the gate would measure nothing" };
    }
    const real = new VacuumCardState({}, {});
    const library = {};
    for (const t of list) library[t.id] = t;
    real.setThemeLibrary({
      library,
      themes: list.map((t) => ({ id: t.id, name: t.name })),
      default_theme_id: list[0]?.id || null,
    });
    real.applyThemeActivation(activeThemeId || list[0].id, { clearDraft: true });
    real.setThemeSubTab(subTab);
    const out = render("theme", { ...rest, real });
    // Surface the registry size so a gate can report "0 of N rendered" rather
    // than a bare zero — the difference between a useful failure and a puzzle.
    out.tokenCount = tokenCount();
    return out;
  } catch (err) {
    return {
      view: "theme", ok: false, misses: { state: [], hass: [] },
      error: String((err && err.message) || err),
      stack: err && err.stack ? String(err.stack).split("\n").slice(0, 8).join("\n") : null,
    };
  }
}

/* ===========================================================
   REAL-CARD MOUNT — explicitly called, never the default.
   ===========================================================
   Everything else in this harness renders a SYNTHETIC frame: stub state straight
   into VacuumCardRenderers, wrapped in frameHtml(). That is the right default —
   it lets a fixture drive any state with no `hass` at all, which is most of the
   gallery's value.

   Its cost is that main.js's OWN frame is never built, so anything main.js owns is
   invisible to every assertion: the shell construction, viewport detection and the
   ResizeObserver, sticky mobile chrome, the body-level modal/toast hosts, the
   typeface chain on the real shell. Three separate bugs in one day traced back to
   exactly that gap — a gallery case that was byte-identical to its plain twin, a
   token claim that could not be verified, and a layout probe that shipped unproven.

   So: call this when the thing under test IS the frame. Keep using render()/
   renderGallery() for everything else — this path needs a hass and cannot inject
   arbitrary state.

   The HA surface main.js touches is tiny (hass.states/locale/language and one
   <ha-card>), so the stubs below are the whole adapter.
   =========================================================== */

if (!customElements.get("ha-card")) {
  // Real ha-card's chrome is DECLARED BY ITS CONSUMER, through --ha-card-*: the
  // element paints whatever those resolve to and nothing otherwise. Reproduce
  // exactly that contract rather than a fixed look, because both callers depend
  // on a different half of it:
  //
  //   - the panel (mountRealCard) sets NONE of them, so every fallback below is
  //     the inert one — transparent, zero border, no shadow, no radius. Its
  //     measurements are byte-identical to a bare passthrough, which is what the
  //     real-frame specs assert against.
  //   - the standalone room card is the opposite: it draws NO frame of its own
  //     and instead drives --ha-card-background / -border-* / -box-shadow off the
  //     evcc tokens, precisely so a theme can override the frame. Emulated with a
  //     bare passthrough it renders as unstyled text on the page background.
  //
  // Harness-only chrome. It stands in for Home Assistant; it is NOT shipped.
  customElements.define("ha-card", class extends HTMLElement {
    connectedCallback() {
      if (!this.shadowRoot) {
        this.attachShadow({ mode: "open" }).innerHTML =
          `<style>:host{
             display: block;
             height: 100%;
             background: var(--ha-card-background, var(--card-background-color, transparent));
             border-radius: var(--ha-card-border-radius, 0);
             border: var(--ha-card-border-width, 0) solid var(--ha-card-border-color, transparent);
             box-shadow: var(--ha-card-box-shadow, none);
           }</style><slot></slot>`;
      }
    }
  });
}

function makeStubHass({ states = {}, language = "en", locale, callService, callWS } = {}) {
  // Normalise to the SHAPE HA actually hands the card. A bare
  // {state, attributes} is missing entity_id/last_changed, and code that reads
  // them fails with a TypeError far from the cause -- so a test would look like a
  // card bug when it is really a malformed fixture.
  const norm = {};
  for (const [id, v] of Object.entries(states)) {
    norm[id] = {
      entity_id: id,
      state: "unknown",
      attributes: {},
      last_changed: "2026-01-01T00:00:00+00:00",
      last_updated: "2026-01-01T00:00:00+00:00",
      context: { id: "stub", parent_id: null, user_id: null },
      ...v,
    };
  }
  return {
    states: norm,
    language,
    locale: locale ?? { language, number_format: "language", time_format: "language" },
    // Overridable so a fixture can answer the RESPONSE-capable reads (the cards
    // fetch their snapshot / profile library through callService with
    // returnResponse=true). Default stays the inert no-op.
    callService: callService ?? (async () => ({})),
    callWS: callWS ?? (async () => ({})),
    connection: { subscribeEvents: async () => (() => {}) },
    localize: (k) => k,
  };
}

/* ===========================================================
   STANDALONE CARD MOUNT — the three sibling Lovelace cards.
   ===========================================================
   These are NOT the panel and cannot use render()/renderGallery(): they are
   plain custom elements with `setConfig` + a `hass` setter, and every value they
   show is read back out of hass — `hass.states` for the room switches, and two
   response-capable service calls for the dashboard snapshot / saved profiles.
   So the fixture is a stub HASS (fixtures/cards.js), and the mount is the real
   element in the real document, exactly as Lovelace does it.

   Everything the shot needs to be TRUE of the card is therefore true of it: the
   chips come from the adapter option lists on the switches, the active chip comes
   from the card's own comparison, the manifest comes from the shared step
   renderer. Nothing here draws.
   =========================================================== */

/**
 * A Home Assistant document shim for a card mounted OUTSIDE the panel.
 *
 * The panel's own `:host` declares `font-family: var(--evcc-a11y-font-family,
 * var(--evcc-font-family, var(--paper-font-body1_-_font-family, sans-serif)))`.
 * The standalone cards deliberately declare no face at all — on a dashboard they
 * inherit HA's. A bare harness page supplies none, so without this every card
 * would shoot in Chromium's default SERIF and look nothing like an install.
 * Harness-only; not shipped.
 */
const HA_DOCUMENT_SHIM = "font-family: var(--paper-font-body1_-_font-family, sans-serif);";

/** Resolve a returnResponse service call against the fixture's canned payloads. */
function cardServiceCall(domain, service, _data, _target, _notify, returnResponse) {
  if (!returnResponse) return Promise.resolve({});
  const payload = CARD_SERVICE_RESPONSES[`${domain}.${service}`];
  return Promise.resolve(payload === undefined ? {} : { response: payload });
}

/** Let the card's one-shot `_ensureData()` fetch settle, then let it paint. */
function settle() {
  return new Promise((resolve) => {
    setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(resolve)), 0);
  });
}

/**
 * Mount one CARD_FIXTURES entry into #root and report what it actually rendered.
 *
 * The report is the point: a card that fails to mount produces a small empty box
 * that passes any check asserting only that a file exists. `chips` / `rooms` /
 * `steps` / `text` are counted off the LIVE shadow tree so the Node side can
 * refuse to write a shot of nothing.
 *
 * @param {string} id      - a CARD_FIXTURES id ("room" | "dashboard" | "profile").
 * @param {object} [opts]
 * @param {object} [opts.bundle] - flat `--evcc-*` map applied to the host, exactly
 *   as src/styles/apply-theme.js does (the cards read the same tokens the panel does).
 * @param {boolean}[opts.freeze] - freeze the clock + animations for determinism.
 * @returns {Promise<object>} serialisable render report (never throws to the page).
 */
async function mountCard(id, opts = {}) {
  const { bundle = {}, freeze = false } = opts;
  const entry = CARD_FIXTURES.find((c) => c.id === id);
  if (!entry) return { id, ok: false, error: `unknown card fixture: ${id}` };

  const restoreClock = freeze ? freezeClock() : null;
  const result = { id, ok: false, element: entry.element, label: entry.label, width: entry.width };

  try {
    const root = document.getElementById("root") || document.body;
    root.innerHTML = "";
    // Every card paints its own OPAQUE surface behind a rounded corner, so a
    // page colour would survive in the four corners of an element screenshot and
    // read as notches against any host page. Clear it and let the caller capture
    // with omitBackground, so the corners come out transparent instead.
    document.documentElement.style.background = "transparent";
    document.body.style.background = "transparent";

    const holder = document.createElement("div");
    holder.id = "evcc-card-holder";
    holder.style.cssText = `width:${entry.width}px;${HA_DOCUMENT_SHIM}`;
    // The cards read --evcc-* with literal fallbacks, so an empty bundle is the
    // real cold-dashboard look. A bundle themes them the same way it themes the panel.
    for (const [key, value] of Object.entries(bundle)) {
      if (value !== null && value !== undefined && value !== "") holder.style.setProperty(key, value);
    }
    if (freeze) {
      const style = document.createElement("style");
      style.setAttribute("data-evcc-harness-freeze", "");
      style.textContent = FREEZE_STYLE;
      document.head.appendChild(style);
    }
    root.appendChild(holder);

    const el = document.createElement(entry.element);
    el.setConfig({ ...entry.config });
    holder.appendChild(el);
    el.hass = makeStubHass({ states: CARD_STATES, callService: cardServiceCall });

    await settle();

    // Open the requested room rows the way a user does — the card owns which rows
    // are expanded, so there is no state to inject. A collapsed dashboard shows no
    // settings chips at all, which is the difference between a hero shot and a list.
    for (const roomId of entry.expand ?? []) {
      el.shadowRoot?.querySelector(`[data-expand="${roomId}"]`)?.click();
    }
    await settle();
    if (document.fonts && document.fonts.ready) await document.fonts.ready;

    const shadow = el.shadowRoot;
    const text = (shadow?.textContent || "").trim().replace(/\s+/g, " ");
    result.ok = Boolean(shadow && shadow.innerHTML.length);
    result.htmlLen = shadow ? shadow.innerHTML.length : 0;
    result.chips = shadow ? shadow.querySelectorAll(".chip").length : 0;
    result.rooms = shadow ? shadow.querySelectorAll(".room-row").length : 0;
    result.steps = shadow ? shadow.querySelectorAll(".evcc-run-profiles-seq-step").length : 0;
    result.activeChips = shadow ? shadow.querySelectorAll(".chip.active").length : 0;
    result.text = text.slice(0, 400);
    result.height = Math.round(el.getBoundingClientRect().height);
  } catch (err) {
    result.ok = false;
    result.error = String((err && err.message) || err);
    result.stack = err && err.stack ? String(err.stack).split("\n").slice(0, 8).join("\n") : null;
  }

  if (restoreClock) restoreClock();
  return result;
}

/**
 * Mount the REAL custom element and return what the frame actually produced.
 *
 * @param {object}  opts
 * @param {object}  opts.config  card config (layout_probe, mobile_shell, ...)
 * @param {object}  opts.hass    partial hass; merged over the stub
 * @param {number}  opts.width   host width in px — drives viewport detection, so
 *                               this is the knob a mobile-layout test turns
 */
async function mountRealCard({ config = {}, hass = {}, width = null, hostHeight = "100dvh" } = {}) {
  const root = document.getElementById("evcc-root") || document.body;
  root.innerHTML = "";

  const holder = document.createElement("div");
  holder.id = "evcc-real-holder";
  // A DEFINITE height, because height:100% on :host resolves against this. Leaving
  // it auto silently reproduces the collapsed-shell bug in every test, which would
  // make the harness agree with a fault instead of detecting it.
  holder.style.cssText = `height:${hostHeight};${width == null ? "" : `width:${width}px;`}`;
  root.appendChild(holder);

  const el = document.createElement("eufy-vacuum-command-center");
  el.setConfig({ vacuum_entity_id: "vacuum.alfred", ...config });
  holder.appendChild(el);
  el.hass = makeStubHass(hass);

  // Two frames: one for the element's own render, one for the ResizeObserver that
  // decides the viewport. Asserting before this reads the pre-measurement state.
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

  const shell = el.shadowRoot?.querySelector(".evcc-shell");
  return {
    mounted: Boolean(shell),
    viewport: shell?.dataset?.viewport ?? null,
    hostWidth: Math.round(el.getBoundingClientRect().width),
    shellHeight: Math.round(shell?.getBoundingClientRect?.().height ?? 0),
    shellScrollHeight: shell?.scrollHeight ?? 0,
    html: shell?.outerHTML?.slice(0, 400) ?? null,
  };
}

/**
 * REAL-FRAME theme editor — mountRealCard + a seeded theme library.
 *
 * renderThemeEditor() above uses the SYNTHETIC frame, which is fine for content
 * but cannot answer questions about the frame itself: main.js's shell, its
 * ResizeObserver viewport decision and the sticky mobile chrome are all absent
 * there (see the REAL-CARD MOUNT block — it names "a layout probe that shipped
 * unproven" as one of three bugs from exactly that gap). A mobile layout gate is
 * precisely a question about the frame, so it belongs on this path.
 *
 * Two harness liberties, both deliberate:
 *  - `el.id = "evcc-host"` so probeLayout's `#evcc-host` lookup resolves to the
 *    REAL card's shadow root, and the same probe works on both paths unchanged.
 *  - `_view` is assigned directly rather than through the card's view setter,
 *    which bounces unavailable views back to ROOMS under a stub hass. We are
 *    testing layout, not navigation.
 */
async function mountRealThemeEditor(themes, opts = {}) {
  const { subTab = "tokens", activeThemeId = null, width = null, config = {}, hass = {} } = opts;
  const mount = await mountRealCard({ config, hass, width });
  const el = document.querySelector("eufy-vacuum-command-center");
  if (!el) return { ok: false, error: "real card did not mount", mount };

  el.id = "evcc-host";
  const list = Array.isArray(themes) && themes.length ? themes : themeLibraryFixture();
  const library = {};
  for (const t of list) library[t.id] = t;
  el._state.setThemeLibrary({
    library,
    themes: list.map((t) => ({ id: t.id, name: t.name })),
    default_theme_id: list[0]?.id || null,
  });
  el._state.applyThemeActivation(activeThemeId || list[0].id, { clearDraft: true });
  el._state.setThemeSubTab(subTab);
  el._view = VIEWS.THEME;
  el._scheduleRender();
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

  const root = el.shadowRoot;
  return {
    ok: true,
    mount,
    tokenCount: tokenCount(),
    viewport: root?.querySelector(".evcc-shell")?.dataset?.viewport ?? null,
    tokenRows: root?.querySelectorAll(".evcc-token-row").length ?? 0,
    scrollbox: root?.querySelectorAll(".evcc-theme-editor-scrollbox").length ?? 0,
  };
}

window.__evcc = {
  mountRealCard,      // OPT-IN: builds the card's own frame; see the block above
  mountRealThemeEditor, // REAL-frame theme editor for layout gating; see its doc
  mountCard,          // OPT-IN: mounts one STANDALONE Lovelace card; see the block above
  cards: CARD_FIXTURES.map((c) => ({
    id: c.id,
    element: c.element,
    file: c.file,
    label: c.label,
    width: c.width,
    config: c.config,
  })),
  // The fixture hass.states, exposed for specs that mount the PANEL and need a hass
  // the standalone cards can actually render from — card-preview.spec.mjs mounts a
  // real room card inside the theme editor's preview pane.
  // EXPOSED rather than imported for the same reason everything else here is:
  // Playwright's Node loader treats a typeless .js as CommonJS and refuses its named
  // ESM exports, so `import { CARD_STATES } from "../fixtures/cards.js"` inside a spec
  // fails at collection with "Named export not found" and the suite reports
  // "No tests found" — a spec that cannot even be collected looks identical to one
  // that does not exist.
  cardStates: CARD_STATES,

  // The per-keystroke theme writer. Exposed so a spec can drive the path the 15 editor
  // controls use -- draft, then applyThemeToCard, with NO re-render. Without this, a
  // spec can only exercise the render path, and the two halves of the preview's token
  // bridge are written in different files for different reasons: a test that covers
  // only one passes while the other is deleted.
  applyThemeToCard,
  version: 1,
  VIEWS,
  VIEW_ORDER,
  render,
  renderGallery,
  renderReadmeShot,   // the committed README panel shots; gate-measured, see the fn doc
  readmeShots: README_SHOTS.map((s) => ({
    id: s.id, file: s.file, view: s.view, label: s.label,
    clip: s.clip ?? null, needsThemes: typeof s.state === "function",
  })),
  renderThemePresets,
  renderThemeEditor,  // full theme view incl. the token editor; see its doc
  registerLocale, // inject a foreign/pseudo locale catalog before rendering with opts.lang
  makePseudoLong, // build the layout-stress catalog IN-PAGE (avoids a Node-side en.js import)
  en,             // English manifest — flatten a shipped locale JSON against it IN-PAGE
  flattenLocale,  // (Node-side specs can't import en.js/flatten.js: Playwright's loader
                  //  treats a typeless .js as CJS and won't reparse the ESM export)
  VacuumCardState, // exposed so tooling can drive real state (e.g. per-device theme)
  // The box-shadow grammar, for the SAME reason as flattenLocale above: a Node-side spec
  // cannot import it (typeless .js reads as CJS to Playwright's loader, so a named import
  // throws), and a spec that re-implemented the join would be comparing the UI against a
  // copy of the rule rather than the rule. [SHL-5] recomposes IN-PAGE with these.
  formatShadow,
  parseShadow,
  semanticTokens: SEMANTIC_COLOR_TOKENS,
  // Registry-derived floor materials, for [FLOOR-1]'s expectation side.
  floorTypes: floorTypeNames(),
  badgeMarks: BADGE_MARK_PATHS,
  markViewBox: MARK_VIEWBOX,
  ingestTheme,
  tokenMap: THEME_TOKEN_MAP,
  // A FUNCTION, not a snapshot: THEME_PREVIEW_REGISTRY is an `export let` that
  // gets REBUILT when an animal registers itself, so a value captured here would
  // freeze the roster at module-eval time. Read at call time, a gate enumerates
  // whatever is actually registered — which is the point of exposing it. A spec
  // that hardcodes the group list stops covering the group added after it.
  themePreviewGroups: () => Object.keys(THEME_PREVIEW_REGISTRY),
  gallery: GALLERY.map((g) => ({
    id: g.id,
    view: g.view,
    label: g.label,
    tokens: g.tokens,
    clip: g.clip ?? null,
    modal: g.modal ?? null,
    font: g.font ?? null,
  })),
};
