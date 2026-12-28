// Run: node --test src/state/run-profile-vac-then-mop.test.mjs
//
// Coverage targets — src/state/run-profiles.js
//   :: captureVacThenMopAsDraftGroups, _declaredCleanModeValue, canVacThenMop
//
//   [VTM-1] two groups over the SAME rooms, vacuum first then mop
//   [VTM-2] the legs carry the BRAND's declared words, not minted tokens
//   [VTM-3] a brand with no mop mode refuses, and the chip is hidden
//   [VTM-4] nothing enabled refuses with a DIFFERENT reason
//   [VTM-5] `vacuum_mop` is not a mop leg — the canonical fold keeps them apart
//   [VTM-6] existing draft steps are appended to, never replaced
//   [VTM-7] the two legs differ in clean_mode and NOTHING else
//
// ISSUE #84 / #72. The dispatch layer has executed this since the room-group work
// (_build_steps_phases overlays each group's own settings — [QRG-3]); what was missing
// was any way to author it short of capturing the same rooms twice with the settings
// changed in between. Two brands asked for a feature that had already shipped.

import { test } from "node:test";
import assert from "node:assert/strict";

import { applyRunProfilesState } from "./run-profiles.js";

/** Brand vocabularies, in the {value,label} shape all three adapters declare. */
const FULL = [
  { value: "vacuum", label: "Vacuum" },
  { value: "mop", label: "Mop" },
  { value: "vacuum_mop", label: "Vacuum & Mop" },
];
const VACUUM_ONLY = [{ value: "vacuum", label: "Vacuum" }];
const NO_MOP_ONLY_COMBINED = [
  { value: "vacuum", label: "Vacuum" },
  { value: "vacuum_mop", label: "Vacuum & Mop" },
];

function makeState({ options = FULL, rooms = null, steps = [] } = {}) {
  const proto = {};
  applyRunProfilesState(proto);
  const s = Object.create(proto);
  let draft = [...steps];
  s.expanded = false;

  s.adapterOptionsFor = (role) => (role === "clean_mode" ? options : []);
  s.getRoomsForActiveMap = () =>
    rooms ?? [
      { id: 3, enabled: true, cleanMode: "vacuum", fanSpeed: "Max", waterLevel: "High", cleanPasses: 1 },
      { id: 7, enabled: true, cleanMode: "mop", fanSpeed: "Quiet", waterLevel: "Low", cleanPasses: 2 },
      { id: 9, enabled: false, cleanMode: "vacuum" },
    ];
  s.runProfileDraftSteps = () => draft;
  s._setDraftSteps = (next) => { draft = next; };
  s.expandDraftSteps = () => { s.expanded = true; };
  s.draft = () => draft;
  return s;
}

test("[VTM-1] two groups over the same rooms, vacuum then mop", () => {
  const s = makeState();
  assert.equal(s.captureVacThenMopAsDraftGroups(), true);

  const steps = s.draft();
  assert.equal(steps.length, 2, "a vacuum-then-mop capture is TWO groups");
  assert.deepEqual(steps.map((g) => g.type), ["room_group", "room_group"]);

  // Same rooms, in the same order, in both legs — and the disabled room in neither.
  const ids = (g) => g.rooms.map((r) => r.room_id);
  assert.deepEqual(ids(steps[0]), [3, 7]);
  assert.deepEqual(ids(steps[1]), [3, 7]);

  assert.ok(steps[0].rooms.every((r) => r.clean_mode === "vacuum"), "leg 1 must vacuum");
  assert.ok(steps[1].rooms.every((r) => r.clean_mode === "mop"), "leg 2 must mop");
  assert.equal(s.expanded, true, "the editor must open, or the user cannot see what was added");
});

test("[VTM-2] the legs carry the brand's OWN declared words, verbatim", () => {
  // Declared with capitals and a display spelling for the combined mode — the shape a
  // real adapter uses. The leg must carry the string the ADAPTER declared, not the
  // canonical token it folds to, or core writes one brand's vocabulary onto a path
  // every brand shares and the value diverges from whatever the Rooms view writes.
  const s = makeState({
    options: [
      { value: "Vacuum", label: "Vacuum" },
      { value: "Mop", label: "Mop" },
      { value: "Vacuum & Mop", label: "Vacuum & Mop" },
    ],
  });
  assert.equal(s.captureVacThenMopAsDraftGroups(), true);
  const [vac, mop] = s.draft();
  assert.equal(vac.rooms[0].clean_mode, "Vacuum",
    "lower-cased to the canonical token instead of keeping the declared spelling");
  assert.equal(mop.rooms[0].clean_mode, "Mop");
});

test("[VTM-8] an unrecognised spelling fails CLOSED", () => {
  // canonicalCleanMode folds the alias table and the combined case, and otherwise
  // passes a value through lowercased ON PURPOSE — "so a brand-specific mode survives
  // rather than being coerced into somebody else's vocabulary". A brand declaring
  // "Mopping" therefore does not resolve to the mop leg.
  //
  // That is the RIGHT failure direction and it is pinned here rather than fixed: no
  // chip is a missing convenience, whereas guessing which declared option means "mop"
  // would dispatch water at a floor on the strength of a substring. If a real adapter
  // ever declares such a spelling, the fix belongs in the shared fold's alias table,
  // where every caller gets it at once — not in a second rule here.
  const s = makeState({
    options: [
      { value: "Vacuuming", label: "Vacuuming" },
      { value: "Mopping", label: "Mopping" },
    ],
  });
  assert.equal(s.canVacThenMop(), false);
  assert.equal(s.captureVacThenMopAsDraftGroups(), "no_mop_mode");
  assert.deepEqual(s.draft(), [], "a spelling it could not read must build nothing at all");
});

test("[VTM-3] a vacuum-only robot refuses, and the chip is hidden", () => {
  const s = makeState({ options: VACUUM_ONLY });
  assert.equal(s.canVacThenMop(), false, "the chip must not render for a robot that cannot mop");
  assert.equal(s.captureVacThenMopAsDraftGroups(), "no_mop_mode");
  assert.deepEqual(s.draft(), [], "a refusal must not half-build the sequence");
});

test("[VTM-4] nothing enabled refuses with a different reason", () => {
  const s = makeState({ rooms: [{ id: 1, enabled: false }] });
  assert.equal(s.captureVacThenMopAsDraftGroups(), "no_rooms",
    "'enable some rooms' and 'this robot cannot mop' cannot share one sentence");
  assert.deepEqual(s.draft(), []);
});

test("[VTM-5] vacuum_mop is not a mop leg", () => {
  // The combined mode CONTAINS the word, so a substring test would pick it as the mop
  // leg and build "vacuum, then vacuum+mop" — which mops on the first pass too.
  const s = makeState({ options: NO_MOP_ONLY_COMBINED });
  assert.equal(s._declaredCleanModeValue("mop"), null);
  assert.equal(s.canVacThenMop(), false);
  assert.equal(s.captureVacThenMopAsDraftGroups(), "no_mop_mode");
});

test("[VTM-6] existing draft steps are appended to, not replaced", () => {
  const existing = { type: "charge_wait", target_battery_percent: 80 };
  const s = makeState({ steps: [existing] });
  assert.equal(s.captureVacThenMopAsDraftGroups(), true);

  const steps = s.draft();
  assert.equal(steps.length, 3);
  assert.deepEqual(steps[0], existing, "the user's existing sequence was discarded");
});

test("[VTM-7] the two legs differ in clean_mode and nothing else", () => {
  // The card deliberately does NOT clear water/edge on the vacuum leg: the backend's
  // _protected_room_config does that for any non-mop mode, and its own docstring
  // records being the third copy of that predicate and missed by two fixes. A fourth
  // copy here is how the next one gets missed — so this pins that the card leaves the
  // rest of the room's settings alone.
  const s = makeState();
  s.captureVacThenMopAsDraftGroups();
  const [vac, mop] = s.draft();

  // Measured against the SOURCE rooms, not against each other. Both legs come from one
  // `leg()` helper, so any field it rewrites is rewritten identically in both and a
  // leg-to-leg comparison cannot see it — that version of this test passed while the
  // card cleared water on every leg.
  const source = { 3: { water_level: "High", fan_speed: "Max", clean_passes: 1 },
                   7: { water_level: "Low", fan_speed: "Quiet", clean_passes: 2 } };

  for (const group of [vac, mop]) {
    for (const room of group.rooms) {
      const want = source[room.room_id];
      assert.equal(room.water_level, want.water_level,
        `water on room ${room.room_id} was rewritten; the backend's _protected_room_config ` +
        `is what clears it for a non-mop mode, and a second copy here is how the next ` +
        `fix misses one of them`);
      assert.equal(room.fan_speed, want.fan_speed);
      assert.equal(room.clean_passes, want.clean_passes);
    }
  }

  // ...and the legs still differ ONLY in the mode.
  for (let i = 0; i < vac.rooms.length; i += 1) {
    const a = { ...vac.rooms[i] }; const b = { ...mop.rooms[i] };
    delete a.clean_mode; delete b.clean_mode;
    assert.deepEqual(a, b);
  }
});
