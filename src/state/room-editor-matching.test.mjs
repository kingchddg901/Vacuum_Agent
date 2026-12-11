// Unit tests for the room-editor mixin's pure snap-back-to-preset logic + the
// adapter-driven option-list builder. The editor should NOT stay "custom" when
// the 6 comparable fields land exactly on a known preset (via the clean-mode
// canonicalizer that collapses vacuum_mop spellings); an adapter that declares no options for a role hides the picker.
//
// Coverage targets (src/state/room-editor.js):
//   RE  matchingEditorProfileName / _editorFieldsMatchProfile / _buildComparableProfileFields
//       -> 6-field preset match: snap-back vs stay-custom, carpet-masked mop fields
//   ORD _buildOptionListForRole -> empty adapter -> [] (hide), dedupe by lc value, append current
//   THM _canonicalCleanModeCompare / _canonicalCleanModeDisplay / isMopMode
//       -> collapse vacuum_mop / "Vacuum and mop" / vacuum / mop
//       -> [THM-4] is the REPLICA RNY1AHMD cross-site gate: these folds are the
//          THIRD site of the clean-mode vocabulary and must agree with the owner's
//          mirror in src/clean-mode.js on every spelling the owner declares
//   RAC isEditorRoomCarpet -> carpet===true, else floorType carpet / carpet_* / carpet-*
//   INT applyEditorProfile -> a profile's clean_intensity is stored VERBATIM
//       (the profile<->select bridge is gone; only the adapter renames, for the wire)
// Run: node --test src/state/room-editor-matching.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyRoomEditorState } from "./room-editor.js";
import { CLEAN_MODE_DISPLAY_ALIASES, canonicalCleanMode } from "../clean-mode.js";

function makeCard(over = {}) {
  const proto = {};
  applyRoomEditorState(proto);
  const card = Object.create(proto);
  // Sensible defaults; individual tests override the pieces they exercise.
  card._activeRoom = null;
  card.activeEditorRoom = () => card._activeRoom;
  card._fields = null;
  card.editorFields = () => card._fields;
  card._adapterOptions = {};
  card.adapterOptionsFor = (role) => card._adapterOptions[role] ?? [];
  card._profiles = {};
  card.availableEditorProfiles = () => card._profiles;
  Object.assign(card, over);
  return card;
}

/* =========================================================
   THM — clean-mode canonicalization + isMopMode
   ========================================================= */

/* The vacuum+mop spellings this file asserts over. DERIVED from the owner's own
   alias table and from what the adapters actually ship — NOT hand-typed.

   A hand-typed list is exactly how THM-1 and THM-2 stayed green while the fold
   under test missed four inputs. The ten cases they carried between them did not
   contain a single `&`, and `&` is the one character the old separator class
   `[\s+_-]` did not strip — so "Vacuum & Mop", the label BOTH adapters declare in
   `CLEAN_MODE_OPTIONS`, folded to "vacuum&mop" and compared unequal to the token.
   A test whose name says "every spelling" must get the set from the declaration,
   or its name is the only thing that is complete. */
const VACUUM_MOP_SPELLINGS = [
  // Every alias the owner declares for this target, whatever it grows to hold.
  ...Object.entries(CLEAN_MODE_DISPLAY_ALIASES)
    .filter(([, target]) => target === "vacuum_mop")
    .map(([spelling]) => spelling),
  "Vacuum & Mop",       // adapters/{roborock,dreame}/vocabulary.py CLEAN_MODE_OPTIONS label
  "Vac & Mop",          // i18n en.js external_jobs.mode_vacuum_mop — the wizard chip
  // Shape coverage the declarations do not supply: casing, padding, other separators.
  "vacuum_mop", "vacuum mop", "VACUUM+MOP", "vacuum-and-mop", "  vacuum   mop  ",
];

test("[THM-1] _canonicalCleanModeDisplay collapses every vacuum+mop spelling to one label", () => {
  const c = makeCard();
  for (const raw of VACUUM_MOP_SPELLINGS) {
    assert.equal(c._canonicalCleanModeDisplay(raw), "Vacuum and mop", `display(${raw})`);
  }
  assert.equal(c._canonicalCleanModeDisplay("VACUUM"), "Vacuum");
  assert.equal(c._canonicalCleanModeDisplay("mop"), "Mop");
  // Unknown modes pass through trimmed but with original casing (not lowered).
  assert.equal(c._canonicalCleanModeDisplay("  SmartRun  "), "SmartRun");
  // Nullish -> "" (raw of null/undefined trims to empty and is not a known mode).
  assert.equal(c._canonicalCleanModeDisplay(null), "");
  assert.equal(c._canonicalCleanModeDisplay(undefined), "");
});

test("[THM-2] _canonicalCleanModeCompare folds all vacuum+mop spellings to vacuum_mop", () => {
  const c = makeCard();
  for (const raw of VACUUM_MOP_SPELLINGS) {
    assert.equal(c._canonicalCleanModeCompare(raw), "vacuum_mop", `compare(${raw})`);
  }
  assert.equal(c._canonicalCleanModeCompare("Vacuum"), "vacuum");
  assert.equal(c._canonicalCleanModeCompare("MOP"), "mop");
  // An UNRECOGNISED brand mode keeps the separator-insensitive squash, so "foo bar"
  // and "foo_bar" still read as one option in the dedupe. This is the ONE behaviour
  // the delegation below deliberately does NOT hand to the owner (which lowercases
  // but leaves separators alone), which makes this assertion load-bearing: delete the
  // `squash` fallback and only this line goes red.
  assert.equal(c._canonicalCleanModeCompare("Auto Clean"), "autoclean");
  assert.equal(c._canonicalCleanModeCompare(null), "");
});

test("[THM-4] the editor fold AGREES with the anchored owner on every declared spelling", () => {
  // REPLICA RNY1AHMD, the cross-site gate. `profiles/room_profiles.py::canonical_clean_mode`
  // is the primary; `src/clean-mode.js` mirrors it; these editor folds are the THIRD site
  // and had their own idea of the vocabulary. Nothing canonicalises clean_mode on SAVE —
  // every backend call site folds at READ time — so a stored value is whatever was written,
  // and three sites answering differently is the ISSUE #48 class of defect.
  //
  // The input set is the owner's own declarations plus the canonical tokens: add an alias
  // to clean-mode.js and this test covers it without being edited. Add a FOURTH canonical
  // token and this is what tells you the editor has not followed.
  const c = makeCard();
  const CANONICAL = new Set(["vacuum", "mop", "vacuum_mop"]);
  // Deduped: the alias keys appear in VACUUM_MOP_SPELLINGS too, and a doubled input
  // both inflates the denominator and prints each divergence twice.
  const inputs = [...new Set([...CANONICAL, ...Object.keys(CLEAN_MODE_DISPLAY_ALIASES), ...VACUUM_MOP_SPELLINGS])];

  // ACCUMULATE, don't assert per input. A bare assert in the loop aborts on the
  // first mismatch and names one spelling, which is the difference between "fix
  // this one" and "your fold disagrees on four things" -- and the four were the
  // whole finding. Measured: before the delegation this listed "vacuum & mop",
  // "vac & mop", "vacmop" and "Vacuum & Mop" together.
  const diverged = [];
  let agreed = 0;
  for (const raw of inputs) {
    const owner = canonicalCleanMode(raw);
    if (!CANONICAL.has(owner)) continue;   // unknown modes are the fallback's business
    const editor = c._canonicalCleanModeCompare(raw);
    if (editor === owner) agreed += 1;
    else diverged.push(`${JSON.stringify(raw)}: owner=${owner} editor=${editor}`);
  }

  assert.deepEqual(diverged, [], `the editor fold disagrees with canonicalCleanMode on:\n  ${diverged.join("\n  ")}`);
  // The denominator, so an empty or filtered-away input set cannot read as a pass.
  assert.equal(agreed, inputs.length, `expected every declared input to be known vocabulary, agreed on ${agreed}/${inputs.length}`);
});

test("[THM-3] isMopMode true for mop + vacuum_mop + wash, false for vacuum-only", () => {
  const c = makeCard();
  assert.equal(c.isMopMode("Vacuum and mop"), true);   // -> vacuum_mop, includes "mop"
  assert.equal(c.isMopMode("mop"), true);
  assert.equal(c.isMopMode("Mop only"), true);          // -> "moponly", includes "mop"
  assert.equal(c.isMopMode("wash"), true);              // includes "wash"
  assert.equal(c.isMopMode("Vacuum"), false);
  assert.equal(c.isMopMode(""), false);
  assert.equal(c.isMopMode(null), false);
});

/* =========================================================
   INT — a profile's intensity reaches the field UNTRANSLATED
   ========================================================= */

const INTENSITY_PROFILES = {
  p_quick:  { clean_mode: "vacuum", clean_intensity: "Quick",  clean_passes: 1 },
  p_narrow: { clean_mode: "vacuum", clean_intensity: "Narrow", clean_passes: 1 },
  p_deep:   { clean_mode: "vacuum", clean_intensity: "Deep",   clean_passes: 1 },
  p_none:   { clean_mode: "vacuum", clean_passes: 1 },
};

function intensityCard() {
  // applyEditorProfile resolves through getEditorProfileDefinition -> roomProfileDefinition,
  // not availableEditorProfiles, so stub that seam.
  const c = makeCard({
    _profiles: INTENSITY_PROFILES,
    roomProfileDefinition: (name) => INTENSITY_PROFILES[name] ?? null,
  });
  c._roomEditorFields = {};
  c._activeRoom = { carpet: false, floorType: "tile" };
  return c;
}

test("[INT-1] applying a profile stores its clean_intensity verbatim", () => {
  // There used to be a bridge mapping profile Quick/Narrow/Deep onto the editor
  // values Quick/Normal/Narrow, from when the editor drove upstream's cleaning-
  // intensity SELECT entity. The editor now renders the ADAPTER's declared
  // clean_intensity_options — the same vocabulary the profiles are written in — so
  // the bridge had stopped translating between vocabularies and started rewriting
  // Deep into Narrow: a different, equally valid option in one vocabulary. The
  // editor lit the wrong chip and the densest preset dispatched as the Eufy app's
  // Medium.
  //
  // Renaming for the wire belongs to the adapter's value_map alone, pinned by
  // tests/adapters/eufy/test_intensity_wire_mapping.py. Nothing card-side renames.
  const c = intensityCard();
  for (const [name, profile] of Object.entries(INTENSITY_PROFILES)) {
    if (profile.clean_intensity === undefined) continue;
    c.applyEditorProfile(name);
    assert.equal(
      c._roomEditorFields.clean_intensity,
      profile.clean_intensity,
      `${name} declares ${profile.clean_intensity} and must store it unchanged`,
    );
  }
});

test("[INT-2] the three declared intensities stay DISTINCT through a profile apply", () => {
  // The guard against satisfying INT-1 with something that flattens the axis: a
  // transform returning a constant, or dropping the field, passes a single-value
  // assertion. Collapsing any two of these IS the original defect — it is what made
  // one density unreachable.
  const c = intensityCard();
  const stored = ["p_quick", "p_narrow", "p_deep"].map((name) => {
    c.applyEditorProfile(name);
    return c._roomEditorFields.clean_intensity;
  });
  assert.equal(new Set(stored).size, 3, `collision: ${JSON.stringify(stored)}`);
});

test("[INT-3] a profile declaring no intensity stores null, not a coerced value", () => {
  // Roborock declares no clean_intensity axis at all. Absent must stay absent —
  // writing "" or a default is how an axis a brand does not have acquires a value.
  const c = intensityCard();
  c.applyEditorProfile("p_none");
  assert.equal(c._roomEditorFields.clean_intensity, null);
});

/* =========================================================
   RAC — carpet detection precedence
   ========================================================= */

test("[RAC-1] isEditorRoomCarpet: pre-computed boolean wins over floorType", () => {
  const c = makeCard();
  c._activeRoom = { carpet: true, floorType: "hardwood" };   // boolean beats the string
  assert.equal(c.isEditorRoomCarpet(), true);
  // No active room -> false (guarded).
  c._activeRoom = null;
  assert.equal(c.isEditorRoomCarpet(), false);
});

test("[RAC-2] isEditorRoomCarpet: floorType 'carpet' + every pile variant prefix matches", () => {
  const c = makeCard();
  const carpetLike = ["carpet", "CARPET", "carpet_low", "carpet_high_pile", "carpet-low", "Carpet-High"];
  for (const ft of carpetLike) {
    c._activeRoom = { carpet: false, floorType: ft };
    assert.equal(c.isEditorRoomCarpet(), true, `floorType=${ft}`);
  }
  // Non-carpet floors -> false. "carpetish" is the key trap: it CONTAINS "carpet"
  // but is not "carpet" and has no "carpet_"/"carpet-" separator, so it must NOT match.
  for (const ft of ["hardwood", "tile", "", "not_carpet", "carpetish", "carpeting"]) {
    c._activeRoom = { carpet: false, floorType: ft };
    assert.equal(c.isEditorRoomCarpet(), false, `floorType=${ft}`);
  }
});

/* =========================================================
   RE — _buildComparableProfileFields + preset matching
   ========================================================= */

// A canonical vacuum_quick preset (profile vocabulary).
const VACUUM_QUICK = {
  clean_mode: "vacuum", fan_speed: "Standard", water_level: null,
  clean_intensity: "Quick", clean_passes: 1, edge_mopping: false,
};
// A mopping preset that exercises the mop-only fields.
const MOP_DEEP = {
  clean_mode: "vacuum_mop", fan_speed: "Max", water_level: "High",
  clean_intensity: "Deep", clean_passes: 2, edge_mopping: true,
};

test("[RE-1] _buildComparableProfileFields canonicalizes the MODE and carries the rest verbatim", () => {
  const c = makeCard();
  c._activeRoom = { carpet: false, floorType: "tile" };   // not carpet -> mop fields live
  const cmp = c._buildComparableProfileFields(MOP_DEEP);
  assert.deepEqual(cmp, {
    clean_mode: "Vacuum and mop",   // display-canonicalized
    fan_speed: "Max",
    water_level: "High",            // kept because mopActive
    clean_intensity: "Deep",        // carried verbatim — nothing card-side renames it
    clean_passes: 2,                // Number()-coerced
    edge_mopping: true,
  });
});

test("[RE-2] _buildComparableProfileFields masks water_level + edge_mopping on a carpet room", () => {
  const c = makeCard();
  c._activeRoom = { carpet: true, floorType: "carpet" };   // carpet -> mop fields forced off
  const cmp = c._buildComparableProfileFields(MOP_DEEP);
  assert.equal(cmp.water_level, null);
  assert.equal(cmp.edge_mopping, false);
  // clean_mode label itself is NOT downgraded, only the water/edge fields.
  assert.equal(cmp.clean_mode, "Vacuum and mop");
});

test("[RE-3] _buildComparableProfileFields defaults: missing clean_mode->Vacuum, passes->1", () => {
  const c = makeCard();
  c._activeRoom = { carpet: false, floorType: "tile" };
  const cmp = c._buildComparableProfileFields({});   // empty profile
  assert.equal(cmp.clean_mode, "Vacuum");            // ?? "vacuum" -> display "Vacuum"
  assert.equal(cmp.clean_passes, 1);                 // Number(?? 1)
  assert.equal(cmp.fan_speed, null);
  assert.equal(cmp.clean_intensity, null);           // profile intensity null -> editor null
  // Vacuum-only -> mop fields off even off-carpet.
  assert.equal(cmp.water_level, null);
  assert.equal(cmp.edge_mopping, false);
});

test("[RE-4] _editorFieldsMatchProfile: exact 6-field match returns true, one diverging field false", () => {
  const c = makeCard();
  c._activeRoom = { carpet: false, floorType: "tile" };
  // Editor fields exactly equal to the comparable form of MOP_DEEP.
  const matching = {
    clean_mode: "Vacuum and mop", fan_speed: "Max", water_level: "High",
    clean_intensity: "Deep", clean_passes: 2, edge_mopping: true,
  };
  assert.equal(c._editorFieldsMatchProfile(matching, MOP_DEEP), true);
  // Flip a single field -> no longer a match.
  assert.equal(c._editorFieldsMatchProfile({ ...matching, fan_speed: "Standard" }, MOP_DEEP), false);
  assert.equal(c._editorFieldsMatchProfile({ ...matching, clean_intensity: "Quick" }, MOP_DEEP), false);
  // Null guards.
  assert.equal(c._editorFieldsMatchProfile(null, MOP_DEEP), false);
  assert.equal(c._editorFieldsMatchProfile(matching, null), false);
});

test("[RE-5] _editorFieldsMatchProfile normalizes spelling + numeric-string across the seam", () => {
  const c = makeCard();
  c._activeRoom = { carpet: false, floorType: "tile" };
  // A field carrying the raw "vacuum_mop" and a string "2" still matches the display/Number form.
  const fields = {
    clean_mode: "vacuum_mop",        // compare-normalizes to same bucket as "Vacuum and mop"
    fan_speed: "Max", water_level: "High",
    clean_intensity: "deep",         // case-insensitive against the profile value
    clean_passes: "2",               // numeric string -> 2
    edge_mopping: "true",            // string "true" -> boolean true
  };
  assert.equal(c._editorFieldsMatchProfile(fields, MOP_DEEP), true);
});

test("[RE-6] matchingEditorProfileName: snaps back to the matching preset, else null (custom)", () => {
  const c = makeCard();
  c._activeRoom = { carpet: false, floorType: "tile" };
  c._profiles = { vacuum_quick: VACUUM_QUICK, mop_deep: MOP_DEEP };
  // Fields landing exactly on vacuum_quick -> that name (snap-back).
  const quickFields = {
    clean_mode: "Vacuum", fan_speed: "Standard", water_level: null,
    clean_intensity: "Quick", clean_passes: 1, edge_mopping: false,
  };
  assert.equal(c.matchingEditorProfileName(quickFields), "vacuum_quick");
  // Fields on mop_deep -> that name.
  const deepFields = {
    clean_mode: "Vacuum and mop", fan_speed: "Max", water_level: "High",
    clean_intensity: "Deep", clean_passes: 2, edge_mopping: true,
  };
  assert.equal(c.matchingEditorProfileName(deepFields), "mop_deep");
  // A divergent value (Normal intensity is preset-less) -> stay custom (null).
  assert.equal(c.matchingEditorProfileName({ ...quickFields, clean_intensity: "Deep" }), null);
});

test("[RE-7] matchingEditorProfileName falls back to editorFields() when no arg + null when none set", () => {
  const c = makeCard();
  c._activeRoom = { carpet: false, floorType: "tile" };
  c._profiles = { vacuum_quick: VACUUM_QUICK };
  c._fields = {
    clean_mode: "Vacuum", fan_speed: "Standard", water_level: null,
    clean_intensity: "Quick", clean_passes: 1, edge_mopping: false,
  };
  assert.equal(c.matchingEditorProfileName(), "vacuum_quick");   // pulled from editorFields()
  // No fields at all -> null (guarded before iterating profiles).
  c._fields = null;
  assert.equal(c.matchingEditorProfileName(), null);
});

test("[RE-8] carpet room snaps a mop preset back via the carpet-masked comparable, not the raw preset", () => {
  const c = makeCard();
  c._activeRoom = { carpet: true, floorType: "carpet_low_pile" };
  c._profiles = { mop_deep: MOP_DEEP };
  // On carpet the comparable drops water_level/edge_mopping, so the editor fields that
  // ALSO have them masked (as the carpet UX forces) still match the preset.
  const carpetMaskedFields = {
    clean_mode: "Vacuum and mop", fan_speed: "Max",
    water_level: null, clean_intensity: "Deep",
    clean_passes: 2, edge_mopping: false,
  };
  assert.equal(c.matchingEditorProfileName(carpetMaskedFields), "mop_deep");
  // The un-masked (off-carpet) field set would NOT match here, since carpet masks the comparable.
  const unmasked = { ...carpetMaskedFields, water_level: "High", edge_mopping: true };
  assert.equal(c.matchingEditorProfileName(unmasked), null);
});

/* =========================================================
   ORD — _buildOptionListForRole
   ========================================================= */

test("[ORD-1] empty adapter options -> [] so the row is hidden (no legacy resurrection)", () => {
  const c = makeCard();
  c._adapterOptions = { clean_mode: [] };
  // Even with a saved current value, an empty adapter list stays empty (hide-the-picker contract).
  c._fields = { clean_mode: "Vacuum" };
  assert.deepEqual(c._buildOptionListForRole("clean_mode", "clean_mode"), []);
  // Unknown role (adapterOptionsFor -> []) also hides.
  assert.deepEqual(c._buildOptionListForRole("nope", "nope"), []);
});

test("[ORD-2] dedupes adapter options by lowercase value, keeping first label + skipping blanks", () => {
  const c = makeCard();
  c._adapterOptions = {
    fan_speed: [
      { value: "Standard", label: "Standard" },
      { value: "standard", label: "DUPLICATE" },   // same lc value -> dropped
      { value: "  ", label: "blank" },              // blank value -> skipped
      { value: "Max", label: "Max Power" },
    ],
  };
  c._fields = { fan_speed: "Max" };   // current already present -> not re-appended
  const out = c._buildOptionListForRole("fan_speed", "fan_speed");
  assert.deepEqual(out, [
    { value: "Standard", label: "Standard" },
    { value: "Max", label: "Max Power" },
  ]);
});

test("[ORD-3] appends the CURRENT room's saved value as a legacy fallback when the adapter omits it", () => {
  const c = makeCard();
  c._adapterOptions = { fan_speed: [{ value: "gentle", label: "Gentle" }, { value: "turbo", label: "Turbo" }] };
  c._fields = { fan_speed: "Standard" };   // not in the adapter list -> appended value-as-label
  const out = c._buildOptionListForRole("fan_speed", "fan_speed");
  assert.deepEqual(out[out.length - 1], { value: "Standard", label: "Standard" });
  assert.equal(out.length, 3);
  // A current value that IS already declared (case-insensitively) is NOT duplicated.
  c._fields = { fan_speed: "TURBO" };
  const out2 = c._buildOptionListForRole("fan_speed", "fan_speed");
  assert.equal(out2.length, 2);
  // Missing/blank current value -> nothing appended.
  c._fields = { fan_speed: "" };
  assert.equal(c._buildOptionListForRole("fan_speed", "fan_speed").length, 2);
  c._fields = null;
  assert.equal(c._buildOptionListForRole("fan_speed", "fan_speed").length, 2);
});

test("[ORD-4] label defaults to value when the adapter option omits a label", () => {
  const c = makeCard();
  c._adapterOptions = { clean_intensity: [{ value: "Quick" }, { value: "Narrow", label: null }] };
  c._fields = {};
  const out = c._buildOptionListForRole("clean_intensity", "clean_intensity");
  assert.deepEqual(out, [
    { value: "Quick", label: "Quick" },
    { value: "Narrow", label: "Narrow" },   // null label -> String(value)
  ]);
});

/* =========================================================
   SMOP — settable-mop gating: observe-only tank (Roborock S6) vs
   settable mop (Roborock S7+, supports_water_control) vs Eufy.
   ========================================================= */

function mopCard(snapshot, over = {}) {
  return makeCard({
    dashboardSnapshot: () => snapshot,
    isEditorRoomCarpet: () => false,
    waterLevelOptions: () => [{ value: "off" }, { value: "high" }],
    editorFields: () => ({ clean_mode: "vacuum" }),
    ...over,
  });
}

test("[SMOP-1] supportsSettableMop mirrors supports_water_control (default false)", () => {
  assert.equal(mopCard({ supports_water_control: true }).supportsSettableMop(), true);
  assert.equal(mopCard({ supports_water_control: false }).supportsSettableMop(), false);
  assert.equal(mopCard({}).supportsSettableMop(), false);
  assert.equal(makeCard({ dashboardSnapshot: () => null }).supportsSettableMop(), false);
});

test("[SMOP-2] observe-only mop (S6): water gated on the physical tank, not clean_mode", () => {
  // Tank attached, not settable, clean_mode vacuum -> water shows (the tank drives it).
  assert.equal(mopCard({ mop_active: true, supports_water_control: false }).showWaterLevel(), true);
  // Tank detached -> water hidden even though options exist.
  assert.equal(mopCard({ mop_active: false, supports_water_control: false }).showWaterLevel(), false);
});

test("[SMOP-3] settable mop (S7): water follows clean_mode, NOT the tank sensor", () => {
  // Tank attached but clean_mode vacuum -> water hidden (a dry pass), unlike observe-only.
  const vac = mopCard({ mop_active: true, supports_water_control: true },
    { editorFields: () => ({ clean_mode: "vacuum" }) });
  assert.equal(vac.showWaterLevel(), false);
  // clean_mode vacuum_mop -> water shown regardless of the tank flag.
  const mop = mopCard({ mop_active: true, supports_water_control: true },
    { editorFields: () => ({ clean_mode: "vacuum_mop" }) });
  assert.equal(mop.showWaterLevel(), true);
});
