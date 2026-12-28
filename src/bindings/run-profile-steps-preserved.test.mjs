// Run: node --test src/bindings/run-profile-steps-preserved.test.mjs
//
// Coverage targets — src/bindings/run-profiles.js :: _shouldAnnounceStepsPreserved
//   [RPSP-1] a preserved sequence is announced
//   [RPSP-2] an ordinary re-snapshot is silent — both the false and the absent shape
//   [RPSP-3] silent while the steps editor is open, because the draft replaces them anyway
//   [RPSP-4] a missing/!null result never throws
//
// ISSUE #84. overwrite_run_profile re-snapshots its steps from the live queue, which
// is one flat list of enabled rooms — so a room appearing in two room_groups
// ("vacuum the kitchen, then mop it") had no spelling there and was DESTROYED.
// Measured before the backend guard: two groups in, zero out, reporting
// overwritten: true. The backend now preserves those and reports steps_preserved;
// this is the half that tells the user, because the rooms they had enabled did not
// become the profile's run and silence reads as though they did.

import { test } from "node:test";
import assert from "node:assert/strict";

import { applyRunProfilesBindings } from "./run-profiles.js";

function ctx() {
  const proto = {};
  applyRunProfilesBindings(proto);
  return Object.create(proto);
}

test("[RPSP-1] a preserved sequence is announced", () => {
  assert.equal(
    ctx()._shouldAnnounceStepsPreserved({ overwritten: true, steps_preserved: true }, false),
    true
  );
});

test("[RPSP-2] an ordinary re-snapshot stays silent", () => {
  const c = ctx();
  // Explicit false AND absent: the backend sends the key both ways on purpose, and a
  // truthiness bug that fired on every overwrite would pass if only one were checked.
  assert.equal(c._shouldAnnounceStepsPreserved({ overwritten: true, steps_preserved: false }, false), false);
  assert.equal(c._shouldAnnounceStepsPreserved({ overwritten: true }, false), false);
});

test("[RPSP-3] silent while the steps editor is open", () => {
  // The handler writes the draft steps straight after the overwrite, so those steps
  // are replaced regardless and nothing was held back from the user.
  assert.equal(
    ctx()._shouldAnnounceStepsPreserved({ overwritten: true, steps_preserved: true }, true),
    false
  );
});

test("[RPSP-4] a missing result does not throw", () => {
  const c = ctx();
  assert.equal(c._shouldAnnounceStepsPreserved(null, false), false);
  assert.equal(c._shouldAnnounceStepsPreserved(undefined, false), false);
});
