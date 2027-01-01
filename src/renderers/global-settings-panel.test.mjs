// "This run's settings" — the global Custom panel in the Rooms tab.
//
// WHAT IT IS FOR. On a device whose per-room and global settings are mutually exclusive
// MODES rather than layers (Dreame's `switch.<obj>_customized_cleaning`), the saved
// per-room store is only read while that switch is ON. With it OFF the run uses the
// device's globals instead — and Vacuum Agent used to set neither, so every per-room
// value the card displayed was silently inert and the run took whatever the vendor app
// last left. This panel is the surface that actually controls the next run in that mode.
//
// WHY THE MODE GATE IS THE LOAD-BEARING PART, and tested from both sides: a control
// rendered in the OTHER mode is a lie. The backend no-ops there (the global selects are
// `unavailable` and the integration refuses a write with
// `unavailable_with_customized_cleaning`), so a visible picker would collect a choice the
// device never honours. Same reason `globalSettingsPayload()` returns {} unless the mode
// is "off": a user who had opened the panel once would otherwise keep shipping a payload
// that does nothing, forever.
//
// Run: node --test src/renderers/global-settings-panel.test.mjs

import { test } from "node:test";
import assert from "node:assert/strict";

import { applyRoomsRenderers } from "./rooms.js";
import { applyMapRenderers } from "./map.js";
import { en as enCatalog } from "../i18n/en.js";

const SPEC = [
  { key: "mode", label: "Mode", default: "vacuum", options: [
    { value: "vacuum", label: "Vacuum" },
    { value: "vacuum_then_mop", label: "Vacuum, then mop" },
  ] },
  { key: "suction", label: "Suction", default: "standard", options: [
    { value: "standard", label: "Standard" },
    { value: "turbo", label: "Turbo" },
  ] },
];

/** A card whose `t` resolves through the REAL English catalogue, so a missing or renamed
 *  key fails here rather than rendering a raw key string at a user. */
function makeCard({ spec = SPEC, mode = "off", draft = {}, rooms = [] } = {}) {
  const proto = {};
  applyMapRenderers(proto);
  applyRoomsRenderers(proto);
  const card = Object.create(proto);
  card.escapeHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  // Interpolates {name} placeholders, as the real t() does. Without this a parameterised
  // key returns its template and an assertion on the rendered text fails for the harness's
  // reason rather than the code's -- which is exactly how [GSP-8] first failed.
  card.t = (key, vars) => {
    const v = enCatalog[key];
    assert.ok(typeof v === "string", `en.js has no key ${key}`);
    return String(v).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] != null ? vars[k] : m));
  };
  card.tVocab = (field, value, fallback) => enCatalog[`vocab.${field}.${value}`] ?? fallback;
  const state = {
    globalSettings: () => spec,
    globalSettingsMode: () => mode,
    globalSettingValue: (k, d) => (draft[k] != null ? draft[k] : d),
    // The carpet note reads the run's rooms. DEFAULTS TO NONE so every case written before
    // it keeps rendering exactly what it did -- no rooms means no carpet means no note, and
    // the panel those cases assert on is unchanged.
    getRoomsForActiveMap: () => rooms,
  };
  return { card, state };
}

test("[GSP-1] global mode renders the panel, its note, and one select per declared axis", () => {
  const { card, state } = makeCard({ mode: "off" });
  const html = card._renderGlobalSettingsPanel(state);

  assert.match(html, /evcc-global-settings-title/);
  assert.equal(html.match(/<select/g).length, 2, "one select per axis");
  assert.match(html, /data-setting-key="mode"/);
  assert.match(html, /data-setting-key="suction"/);
  // The note is what tells the owner their per-room values are inert right now. Asserted
  // by CONTENT, not by presence of the element: an empty note renders the same box.
  assert.match(html, /per-room settings are switched off/i);
});

test("[GSP-2] per-room mode renders NOTHING — a picker there would collect a choice the device refuses", () => {
  // The state is built per case rather than through makeCard's options, because
  // `makeCard({mode: undefined})` would DEFAULT the mode back to "off" and the case would
  // pass by rendering exactly what it set out to forbid. The first draft of this test did
  // that, and the failure is what caught it.
  const { card } = makeCard();
  for (const mode of ["on", null, undefined, "unknown", ""]) {
    const state = {
      globalSettings: () => SPEC,
      globalSettingsMode: () => mode,
      globalSettingValue: (k, d) => d,
    };
    assert.equal(card._renderGlobalSettingsPanel(state), "", `mode=${String(mode)}`);
  }
  // ...and the reader being absent entirely (an older card bundle against a newer backend).
  assert.equal(card._renderGlobalSettingsPanel({ globalSettings: () => SPEC }), "");
});

test("[GSP-3] a brand with no global-settings mode renders nothing, in either mode", () => {
  for (const mode of ["off", "on"]) {
    const { card, state } = makeCard({ spec: [], mode });
    assert.equal(card._renderGlobalSettingsPanel(state), "", `mode=${mode}`);
  }
});

test("[GSP-4] the rows carry the RUN binding, never the zone one", () => {
  const { card, state } = makeCard({ mode: "off" });
  const html = card._renderGlobalSettingsPanel(state);

  assert.match(html, /data-action="global-native-setting"/);
  assert.doesNotMatch(html, /zone-native-setting/,
    "the run panel wired itself to the zone's binding — a pick would land in the zone draft");
});

test("[GSP-5] the chosen value is what shows as selected, not the declared default", () => {
  const { card, state } = makeCard({ mode: "off", draft: { suction: "turbo" } });
  const html = card._renderGlobalSettingsPanel(state);

  assert.match(html, /<option value="turbo" selected>/);
  assert.doesNotMatch(html, /<option value="standard" selected>/);
});

test("[GSP-6] option words resolve through the vocabulary, so the fourth mode is translatable", () => {
  const { card, state } = makeCard({ mode: "off" });
  const html = card._renderGlobalSettingsPanel(state);

  // Not the adapter's raw English label: the catalogue's word for the token. These are
  // the same in English, so assert against the CATALOGUE rather than a literal — the
  // point is which source it came from.
  assert.match(html, new RegExp(enCatalog["vocab.clean_mode.vacuum_then_mop"]));
});

test("[GSP-7] the zone panel still emits the zone binding — generalising the row renderer did not move it", () => {
  const { card } = makeCard();
  const zoneState = { zoneSettingValue: (k, d) => d };
  const html = card._renderNativeZoneSettingRows(zoneState, SPEC);

  assert.match(html, /data-action="zone-native-setting"/);
  assert.doesNotMatch(html, /global-native-setting/);
});

/* --- per-stage overrides -------------------------------------------------- */

import { applyMapState } from "../state/map.js";
import { applyLearningState } from "../state/learning.js";

const PHASES = [
  { index: 0, label: "Kitchen" },
  { index: 1, label: "Bathroom, Hallway" },
];

function makePhaseCard({ phases = PHASES, mode = "off", base = {}, perPhase = {} } = {}) {
  const { card } = makeCard({ mode });
  const state = {
    globalSettings: () => SPEC,
    globalSettingsMode: () => mode,
    globalSettingsPhases: () => phases,
    globalSettingValue: (k, d) => (base[k] != null ? base[k] : d),
    globalPhaseSettingValue: (i, k, d) => {
      const row = perPhase[String(i)];
      return row && row[k] != null ? row[k] : d;
    },
    syncGlobalPhaseDraft: () => phases.length,
  };
  return { card, state };
}

/** A real state object, for the payload/draft logic rather than the markup. */
function makeState(snapshot) {
  const proto = {};
  applyMapState(proto);
  applyLearningState(proto);
  const st = Object.create(proto);
  st.dashboardSnapshot = () => snapshot;
  return st;
}

test("[GSP-8] one block per projected stage, each wired to its own index", () => {
  const { card, state } = makePhaseCard();
  const html = card._renderGlobalSettingsPanel(state);

  assert.match(html, /data-action="global-phase-setting-0"/);
  assert.match(html, /data-action="global-phase-setting-1"/);
  assert.match(html, /Stage 1 — Kitchen/);
  assert.match(html, /Stage 2 — Bathroom, Hallway/, "the index shown is 1-based, the key is not");
});

test("[GSP-9] a stage row falls back to the BASE value, not the axis default", () => {
  // base suction=turbo, stage 1 overrides to quiet. Stage 0 must SHOW turbo -- showing
  // the declared default would tell the owner a stage runs at "standard" when it will not.
  const { card, state } = makePhaseCard({ base: { suction: "turbo" }, perPhase: { 1: { suction: "standard" } } });
  const html = card._renderGlobalSettingsPanel(state);
  // Split on the BLOCK, not on the action: every select inside one stage shares that
  // stage's action, so splitting on it yields a piece per select and the pieces no longer
  // line up with the stages. The first draft of this test did that and failed.
  const blocks = html.split('class="evcc-global-settings-phase"').slice(1);
  assert.equal(blocks.length, 2, "expected one block per stage");

  assert.match(blocks[0], /<option value="turbo" selected>/, "stage 0 did not inherit the base");
  assert.match(blocks[1], /<option value="standard" selected>/, "stage 1 ignored its override");
});

test("[GSP-10] an atomic run renders no stage blocks at all", () => {
  for (const phases of [[], [{ index: 0, label: "Everything" }]]) {
    const { card, state } = makePhaseCard({ phases });
    const html = card._renderGlobalSettingsPanel(state);
    assert.ok(html, "the base block must still render");
    assert.doesNotMatch(html, /global-phase-setting-/,
      `one phase or none is not a sequence (${phases.length})`);
  }
});

test("[GSP-11] the by-stage payload carries only what DIFFERS from the base", () => {
  const st = makeState({
    global_settings: SPEC,
    global_settings_mode: "off",
    global_settings_phases: PHASES,
  });
  st.setGlobalSetting("suction", "turbo");
  st.setGlobalPhaseSetting(0, "suction", "turbo");    // same as base -> not sent
  st.setGlobalPhaseSetting(1, "suction", "standard"); // differs -> sent

  assert.deepEqual(st.globalSettingsByPhasePayload(), { 1: { suction: "standard" } });
});

test("[GSP-12] the stage draft is dropped when the phase list changes shape", () => {
  // Toggling strict order can turn one batch phase into one per room. An override keyed
  // to "stage 2" then points at a different stage than the owner picked.
  let phases = PHASES;
  const st = makeState({
    global_settings: SPEC,
    global_settings_mode: "off",
    get global_settings_phases() { return phases; },
  });
  st.syncGlobalPhaseDraft();
  st.setGlobalPhaseSetting(1, "suction", "standard");
  assert.equal(st.globalPhaseSettingValue(1, "suction", "x"), "standard");

  phases = [{ index: 0 }, { index: 1 }, { index: 2 }, { index: 3 }];
  st.syncGlobalPhaseDraft();

  assert.equal(st.globalPhaseSettingValue(1, "suction", "x"), "x", "a stale stage key survived");
  assert.deepEqual(st.globalSettingsByPhasePayload(), {});
});

test("[GSP-13] per-stage payload is empty in per-room mode, like the base payload", () => {
  const st = makeState({
    global_settings: SPEC,
    global_settings_mode: "on",
    global_settings_phases: PHASES,
  });
  st.setGlobalPhaseSetting(1, "suction", "standard");
  assert.deepEqual(st.globalSettingsByPhasePayload(), {});
});

test("[GSP-14] with no draft the BASE payload is the declared defaults, the per-stage one is empty", () => {
  // PINS TODAY'S BEHAVIOUR, and it is not what the first draft of this test assumed.
  //
  // With nothing chosen, globalSettingsPayload() still returns every axis's DECLARED
  // DEFAULT, because it falls back to `p.default` per axis (the zone payload it was
  // modelled on does the same). So an owner who never opens the panel still has these
  // pushed on every start while the device is in global mode — temporarily, since the
  // restore puts their values back at the end of the job, but it does override a
  // deliberate app-side choice for the duration of the run.
  //
  // ANSWERED (Chris): "drafts should not send defaults blindly — if the card shows what is
  // going to be sent that is ok." So the panel is now seeded from the device's CURRENT
  // value (snapshot `current`), and an untouched axis sends what the device already has
  // rather than our notion of standard. `default` survives only as the fallback for an axis
  // whose entity is unreadable — which is exactly the case this test constructs, since SPEC
  // carries no `current`. [GSP-15] covers the seeded case.
  const withReader = makeState({
    global_settings: SPEC, global_settings_mode: "off", global_settings_phases: PHASES,
  });
  assert.deepEqual(withReader.globalSettingsPayload(), { mode: "vacuum", suction: "standard" });

  // The PER-STAGE payload has no such fallback and is correctly empty: it carries only
  // differences from the base, and with no stage draft there are none.
  assert.deepEqual(withReader.globalSettingsByPhasePayload(), {});

  // And the sound reason a ROOM CARD sends nothing: its state is a separate instance
  // (VacuumCardState is constructed per element), so it is not in global mode at all
  // without its own snapshot saying so.
  const otherCard = makeState({ global_settings: SPEC, global_settings_mode: "on" });
  assert.deepEqual(otherCard.globalSettingsPayload(), {});
});

test("[GSP-15] an untouched axis shows AND sends the device's current value, not the default", () => {
  // THE RULE: the card must show what is going to be sent. Display and payload are seeded
  // by ONE helper (globalAxisSeed) so they cannot disagree; this asserts both ends of it
  // against the same spec, which is the only way a divergence would show up.
  const SEEDED = [
    { key: "mode", label: "Mode", default: "vacuum", current: "vacuum_then_mop", options: SPEC[0].options },
    { key: "suction", label: "Suction", default: "standard", current: "turbo", options: SPEC[1].options },
  ];

  // 1. the PAYLOAD sends what the device holds, not the declared default
  const st = makeState({ global_settings: SEEDED, global_settings_mode: "off" });
  assert.deepEqual(st.globalSettingsPayload(), { mode: "vacuum_then_mop", suction: "turbo" });

  // 2. the PICKER shows the same thing
  const { card } = makeCard({ mode: "off" });
  const html = card._renderGlobalSettingsPanel({
    globalSettings: () => SEEDED,
    globalSettingsMode: () => "off",
    globalSettingValue: (k, d) => st.globalSettingValue(k, d),
    globalAxisSeed: (p) => st.globalAxisSeed(p),
  });
  assert.match(html, /<option value="vacuum_then_mop" selected>/);
  assert.match(html, /<option value="turbo" selected>/);
  assert.doesNotMatch(html, /<option value="standard" selected>/,
    "the picker showed the declared default while the payload sends the device's value");

  // 3. an explicit pick still wins over the device's value
  st.setGlobalSetting("suction", "standard");
  assert.equal(st.globalSettingsPayload().suction, "standard");

  // 4. an axis with no readable current falls back to the default, and still agrees
  const bare = makeState({ global_settings: SPEC, global_settings_mode: "off" });
  assert.equal(bare.globalAxisSeed(SPEC[1]), "standard");
  assert.equal(bare.globalSettingsPayload().suction, "standard");
});


// ---------------------------------------------------------------------------
// The carpet leg note -- GSP-16..20
//
// The backend moves carpet rooms out of a mopping phase into their own vacuum leg, because
// with the per-room gate off the device never reads a room's saved settings and one mop
// room licenses wet water for the whole phase. This note is the only place the card says
// so, and it renders on the SAME predicate the backend splits on, so it cannot promise a
// stage that will not exist.
// ---------------------------------------------------------------------------

const HARD = { room_id: 1, name: "Kitchen", enabled: true, floorType: "hardwood" };
const RUG = { room_id: 2, name: "Lounge", enabled: true, floorType: "carpet_low_pile" };
const RUG2 = { room_id: 3, name: "Study", enabled: true, floorType: "carpet_high_pile" };
const MOPPING = { mode: "vacuum_then_mop" };

test("[GSP-16] a mopping mode over mixed floors names the carpet rooms", () => {
  const { card, state } = makeCard({ draft: MOPPING, rooms: [HARD, RUG, RUG2] });
  const html = card._renderGlobalSettingsPanel(state);

  assert.match(html, /evcc-global-settings-note--carpet/,
    "the note is absent -- nothing on screen says the carpet rooms are separated out");
  assert.match(html, /Lounge, Study/, "the note must name the rooms it is about");
  // The string states the GUARANTEE, not the staging: an earlier wording promised the rooms
  // "will run last, as a vacuum-only stage", which is false on screen for a stepped profile
  // whose carpet rooms are their own FIRST step -- this predicate is run-level, the split is
  // per-phase. Assert the claim that holds under every shape.
  assert.match(html, /vacuumed rather than mopped/i);
  assert.doesNotMatch(html, /run last/i, "the note must not promise an order it cannot know");
  assert.doesNotMatch(html.split("--carpet")[1].split("</div>")[0], /Kitchen/,
    "the hard floor is not in the carpet leg and must not be named as if it were");
});

test("[GSP-17] a vacuum-only mode renders no note", () => {
  const { card, state } = makeCard({ draft: { mode: "vacuum" }, rooms: [HARD, RUG] });
  assert.doesNotMatch(card._renderGlobalSettingsPanel(state),
    /evcc-global-settings-note--carpet/,
    "nothing can wet a carpet on a vacuum run, so the note is noise there");
});

test("[GSP-18] the axis DEFAULT decides it when nothing has been picked", () => {
  // SPEC's mode default is "vacuum", so an untouched panel is quiet -- the note must key
  // on the value the run would actually use, not on the absence of a draft.
  const { card, state } = makeCard({ rooms: [HARD, RUG] });
  assert.doesNotMatch(card._renderGlobalSettingsPanel(state),
    /evcc-global-settings-note--carpet/);
});

test("[GSP-19] an ALL-carpet and an all-hard run both render no note", () => {
  // All-carpet is already dry: every room resolves to vacuum, so the backend's water floor
  // drops the whole run and there is no separate leg to describe.
  const allCarpet = makeCard({ draft: MOPPING, rooms: [RUG, RUG2] });
  assert.doesNotMatch(allCarpet.card._renderGlobalSettingsPanel(allCarpet.state),
    /evcc-global-settings-note--carpet/, "an all-carpet run is not split");

  const allHard = makeCard({ draft: MOPPING, rooms: [HARD] });
  assert.doesNotMatch(allHard.card._renderGlobalSettingsPanel(allHard.state),
    /evcc-global-settings-note--carpet/, "no carpet, nothing to separate");
});

test("[GSP-20] a disabled carpet room is not in the run, and room names are escaped", () => {
  const off = makeCard({ draft: MOPPING, rooms: [HARD, { ...RUG, enabled: false }] });
  assert.doesNotMatch(off.card._renderGlobalSettingsPanel(off.state),
    /evcc-global-settings-note--carpet/,
    "a room that is not in this run cannot be a reason to split it");

  const nasty = makeCard({ draft: MOPPING,
    rooms: [HARD, { ...RUG, name: "<img src=x onerror=1>" }] });
  const html = nasty.card._renderGlobalSettingsPanel(nasty.state);
  assert.match(html, /&lt;img src=x onerror=1&gt;/, "the name reached the DOM unescaped");
  assert.doesNotMatch(html, /<img/);
});
