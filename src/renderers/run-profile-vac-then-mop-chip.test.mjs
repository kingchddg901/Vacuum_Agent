// Run: node --test src/renderers/run-profile-vac-then-mop-chip.test.mjs
//
// Coverage targets — src/renderers/run-profiles.js :: _renderRunProfileStepsEditor
//   [VTC-1] the chip renders, carrying the action the binding listens for
//   [VTC-2] it is HIDDEN for a brand that declares no mop mode — and so is its hint
//   [VTC-3] the hint's carpet sentence rides with the chip, not with the editor
//   [VTC-4] the existing capture chip is untouched either way
//
// ISSUE #84. The state half can be perfect and the user still has no button: #70 took
// three rounds for exactly that reason — a verified save thirty lines below an early
// return, then a row that never rendered. `canVacThenMop()` returning true proves
// nothing about whether anything is on screen, so the markup is asserted here.

import { test } from "node:test";
import assert from "node:assert/strict";

import { applyRunProfilesRenderers } from "./run-profiles.js";

function makeCard() {
  const proto = {};
  applyRunProfilesRenderers(proto);
  const card = Object.create(proto);
  card.t = (key, vars) => `T:${key}${vars ? `:${JSON.stringify(vars)}` : ""}`;
  card.tVocabRaw = (field, val, fallback) => fallback;
  card.escapeHtml = (s) => String(s);
  card.card = { _state: { savedZones: () => [] } };
  return card;
}

function makeState({ canMop }) {
  return {
    runProfileDraftSteps: () => [{ type: "room_group", rooms: [{ room_id: 1 }] }],
    isDraftStepsExpanded: () => true,
    getRoomsForActiveMap: () => [{ id: 1, name: "Kitchen" }],
    canVacThenMop: () => canMop,
  };
}

test("[VTC-1] the chip renders with the action the binding listens for", () => {
  const html = makeCard()._renderRunProfileStepsEditor(makeState({ canMop: true }));

  assert.match(
    html,
    /data-action="capture-run-profile-vac-then-mop"/,
    "no chip in the markup — the state method is unreachable from the UI"
  );
  assert.match(html, /T:run_profiles\.capture_vac_then_mop/, "the chip has no label");
});

test("[VTC-2] a vacuum-only robot gets neither the chip nor its hint", () => {
  const html = makeCard()._renderRunProfileStepsEditor(makeState({ canMop: false }));

  assert.doesNotMatch(
    html,
    /capture-run-profile-vac-then-mop/,
    "a robot with no mop mode is offered a button that can only refuse"
  );
  assert.doesNotMatch(
    html,
    /vac_then_mop_hint/,
    "the hint advertises a chip that is not there"
  );
});

test("[VTC-3] the carpet sentence rides with the chip", () => {
  // The downgrade (a carpet room's mop leg becomes a vacuum leg at dispatch) is
  // correct and completely silent, so the only place a user can learn it is here.
  const html = makeCard()._renderRunProfileStepsEditor(makeState({ canMop: true }));
  assert.match(html, /T:run_profiles\.vac_then_mop_hint/);
});

test("[VTC-4] the ordinary capture chip is unaffected either way", () => {
  for (const canMop of [true, false]) {
    const html = makeCard()._renderRunProfileStepsEditor(makeState({ canMop }));
    assert.match(html, /data-action="capture-run-profile-group"/, `canMop=${canMop}`);
    assert.match(html, /T:run_profiles\.steps_capture_hint/, `canMop=${canMop}`);
  }
});
