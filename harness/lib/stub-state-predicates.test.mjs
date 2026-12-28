// Run: node --test harness/lib/stub-state-predicates.test.mjs
//
// Coverage targets — harness/fixtures/stub-state.js :: makeStubState
//   [SSP-1] every predicate the stub DECLARES answers a real boolean
//   [SSP-2] `canVacThenMop` defaults to false — the honest answer for a flat fixture
//   [SSP-3] a fixture can still opt IN, and its override wins
//   [SSP-4] an UNDECLARED accessor still absorbs, truthy — the contrast that makes
//           [SSP-1] mean something
//
// WHY. `makeStubState` hands any accessor it does not know to a recording null-object,
// which is callable and TRUTHY. That is a sane default for "give me a value" and
// exactly backwards for "is this true?": every `if (state.somePredicate())` takes the
// true branch. It has cost real coverage twice.
//
//   isBrandDefaultSetting — absorbed TRUE, so the card believed every per-room setting
//   was at its brand default and HID the suction, path and water chips. Three accepted
//   baselines quietly stopped covering any setting chip at all, in the shots whose whole
//   job is to notice chips changing.
//
//   canVacThenMop — absorbed TRUE, so the "Add vacuum, then mop" chip rendered in the
//   run-profiles gallery shot whether or not the fixture asked for it. The damage there
//   is subtler and worse: the chip would have gone on rendering with the capability gate
//   DELETED, so no baseline could ever have noticed it going away. A shot that renders a
//   chip unconditionally is not covering the chip.
//
// Both were found the same way — by a shot changing size — and neither had a test. This
// file is that test. It also fixes the shape of the fix: the stub DECLARES predicates in
// `essentials` and fixtures opt in by override, instead of each fixture discovering the
// absorption for itself.
//
// THE INPUT THAT MAKES THESE RED: delete either predicate from `essentials` in
// stub-state.js. [SSP-1] and the matching per-predicate case go red immediately.
// Verified by ablation 2026-12-28, both of them, one at a time.
//
// DRIFT. PREDICATES below is a hand-kept list, which is the shape that always rots: a
// THIRD predicate added to the card and not declared here absorbs exactly as these two
// did, and this file stays green. There is no machine-readable "this is a predicate"
// marker on an accessor to derive it from, so the honest mitigation is to say so here
// and to add the name when one is declared. [SSP-4] is what keeps that honest in the
// other direction — it pins that undeclared accessors really do still absorb truthy, so
// [SSP-1] cannot be passing because the stub went false for everything.

import { test } from "node:test";
import assert from "node:assert/strict";

import { makeStubState } from "../fixtures/stub-state.js";

// name -> why this default is the HONEST stub answer (not merely a safe one).
const PREDICATES = {
  isBrandDefaultSetting:
    "a flat fixture room has no brand declaration behind it, so nothing is at a brand " +
    "default and every setting chip renders",
  canVacThenMop:
    "a flat fixture declares no clean_mode options, so no mop mode is declared and the " +
    "chip is not offered",
};

test("[SSP-1] every declared predicate answers a real boolean", () => {
  const state = makeStubState({});
  for (const [name, why] of Object.entries(PREDICATES)) {
    const v = state[name]();
    assert.equal(
      typeof v,
      "boolean",
      `${name} absorbed instead of answering (${typeof v}) — ${why}`,
    );
  }
});

test("[SSP-2] canVacThenMop is false by default", () => {
  // False, not true: production reads the adapter's DECLARED clean_mode options, and a
  // fixture has none. Truthy here would paint the chip into shots that never asked.
  assert.equal(makeStubState({}).canVacThenMop(), false);
  assert.equal(makeStubState({}).isBrandDefaultSetting(), false);
});

test("[SSP-3] a fixture override wins over the declared default", () => {
  // This is how the run-profiles gallery entry gets the chip — deliberately, by name,
  // so the baseline covers it on purpose rather than by absorption.
  const state = makeStubState({ overrides: { canVacThenMop: () => true } });
  assert.equal(state.canVacThenMop(), true);
});

test("[SSP-4] an UNDECLARED accessor still absorbs, and absorbs TRUTHY", () => {
  // The contrast arm. Without it, [SSP-1] would also pass on a stub that had simply
  // stopped absorbing anything — and then it would be measuring nothing. This pins the
  // absorption that is still the default for the ~184 accessors nobody has declared,
  // and pins that it is the TRUTHY kind, which is the whole hazard.
  const state = makeStubState({});
  const absorbed = state.someAccessorNobodyDeclared();
  assert.notEqual(typeof absorbed, "boolean", "it should NOT have answered a boolean");
  assert.ok(absorbed, "absorption is truthy — that is exactly why predicates must be declared");
});
