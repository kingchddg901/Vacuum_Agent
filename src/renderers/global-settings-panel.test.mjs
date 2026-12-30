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
function makeCard({ spec = SPEC, mode = "off", draft = {} } = {}) {
  const proto = {};
  applyMapRenderers(proto);
  applyRoomsRenderers(proto);
  const card = Object.create(proto);
  card.escapeHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  card.t = (key) => {
    const v = enCatalog[key];
    assert.ok(typeof v === "string", `en.js has no key ${key}`);
    return v;
  };
  card.tVocab = (field, value, fallback) => enCatalog[`vocab.${field}.${value}`] ?? fallback;
  const state = {
    globalSettings: () => spec,
    globalSettingsMode: () => mode,
    globalSettingValue: (k, d) => (draft[k] != null ? draft[k] : d),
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
