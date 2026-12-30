// Regression test -- the passes note said something only the S6 had been measured
// to do, off a flag declared brand-wide.
//
// `dispatch.passes_is_global` (adapters/roborock/adapter.py:1112) is a statement
// about the COMMAND Vacuum Agent sends: `app_segment_clean` carries one `repeat`
// for the whole batch, so the engine collapses the selected rooms to the MAX. That
// is true on every Roborock, because we send that command on every Roborock.
//
// The note rendered off it said something else: "Passes are controlled globally in
// the robot's own app -- the per-room value here may be overridden." That was a
// DEVICE claim, measured live on ivy (an S6, which reports
// isCustomCleanModeCountSupported:false and really does ignore a per-segment
// repeat) and then shown to every Roborock owner -- including the S7 (a15) and S8
// (a70) this repo also catalogues, which python-roborock names as carrying a
// per-segment `repeat` in the customize-clean-mode table. Nothing anywhere
// referenced this note, so the drift between the flag's documented meaning and the
// sentence shown to users went unseen.
//
// Run: node --test src/renderers/room-editor-passes-note.test.mjs

import { test } from "node:test";
import assert from "node:assert/strict";

import { applyRoomEditorRenderer } from "./room-editor.js";
import { en as enCatalog } from "../i18n/en.js";

const NOTE_KEY = "room_editor.passes_global_note";

function makeCard() {
  const proto = {};
  applyRoomEditorRenderer(proto);
  const card = Object.create(proto);
  // Resolve through the REAL English catalogue so these assert the shipped
  // sentence, not a fixture that encodes what the test author expected.
  card.t = (key, params) => {
    const entry = enCatalog[key];
    if (entry && typeof entry === "object") {
      return String(entry.other ?? entry.one ?? key).replace("{count}", params?.count ?? "");
    }
    return entry === undefined ? key : String(entry);
  };
  card.tRaw = card.t;
  return card;
}

const FIELDS = { clean_passes: 2 };

test("[RE-PASSES-1] the global note states the whole-run max-wins rule, not a claim about the robot's app", () => {
  const note = enCatalog[NOTE_KEY];
  assert.equal(typeof note, "string", `${NOTE_KEY} must be a plain string`);

  // What it MUST say: one value, whole run, highest wins.
  assert.match(
    note,
    /whole run/i,
    `the note must say the value applies to the whole run; got: "${note}"`
  );
  assert.match(
    note,
    /highest/i,
    `the note must say the highest value is the one used; got: "${note}"`
  );

  // What it must NOT say: that the robot or its app owns the limitation. These
  // two patterns are the retired sentence -- restoring it turns this red.
  assert.doesNotMatch(
    note,
    /own app/i,
    `the note attributes passes to the robot's own app, which is an S6-only finding stated off a brand-wide flag; got: "${note}"`
  );
  assert.doesNotMatch(
    note,
    /controlled globally/i,
    `the note claims passes are "controlled globally" by the device; the limitation is the command VA sends, not the robot; got: "${note}"`
  );
});

test("[RE-PASSES-2] the note renders only when passes is global", () => {
  const card = makeCard();
  const noteText = enCatalog[NOTE_KEY];

  const whenGlobal = card._renderPassesField(FIELDS, 3, true);
  assert.ok(
    whenGlobal.includes(noteText),
    "the note must render when passes_is_global is true"
  );

  const whenPerRoom = card._renderPassesField(FIELDS, 3, false);
  assert.ok(
    !whenPerRoom.includes(noteText),
    "the note must NOT render for a brand whose passes are per-room on the wire (Eufy/Dreame)"
  );

  // Guard the guard: both renders must still produce the chips, so a future
  // change that returns "" for one branch cannot satisfy the absence assertion.
  for (const [label, html] of [["global", whenGlobal], ["per-room", whenPerRoom]]) {
    assert.ok(
      html.includes('data-field="clean_passes"'),
      `${label} render dropped the passes chips entirely`
    );
  }
});
