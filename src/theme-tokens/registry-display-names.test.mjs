// Run: node --test src/theme-tokens/registry-display-names.test.mjs
//
// FTL / ANM — the two FRONTEND REGISTRIES whose names reached the user untranslated.
//
// Everything else in the census arrives from the backend. These two do not: the floor
// textures and the animal companions are declared in the card's own code and served
// assets, so no `*_label` field was ever involved and the surfaces simply printed the
// registry id. The theme editor's floor select showed "carpet-high"; the theme preview's
// animal column heading showed "cat" while the map view's picker beside it showed "Cat".
//
// The two completeness gates are the point of this file, because both display functions
// fall back rather than fail: a registry entry with no key renders a prettified id, which
// looks deliberate. A gate is the only thing that can tell "English by design" from
// "nobody added the key".
//
// Coverage:
//   [FTL-1] every floor type in the REGISTRY has a vocab.floor_type key in en.js
//   [FTL-2] the preview's curated ORDER covers the registry — a hand-written list cannot
//           be complete by construction, so completeness is gated instead
//   [FTL-3] both spellings of a floor name resolve to the same key
//   [FTL-4] an unkeyed floor type prettifies rather than echoing a dotted key
//   [ANM-1] the six SPECIES have keys; Mittens deliberately does not
//   [ANM-2] a memorial pet keeps its registry label — it is a name, not a word
//   [ANM-3] the registry label wins over a prettified id, and over nothing at all
//   [ANM-4] both renderers resolve one animal to ONE name (they used to disagree)
//   [DIV-1] one noun reads one way per PACK too — the older vocab.theme_group.* family
//           names the same animals and textures, so every surviving divergence between
//           the two families is declared with a reason or it is a defect

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { floorTypeNames, floorTypeLabelKey, floorTypeDisplayName } from "./floor-scope.js";
import { animalDisplayName } from "./animals.js";
import { registerLocale, translate } from "../i18n/index.js";
import { flattenLocale } from "../i18n/flatten.js";
import { en as enCatalog } from "../i18n/en.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, "..", "..");
const LOCALES = join(REPO, "custom_components", "eufy_vacuum", "frontend", "locales");
const ANIMALS = join(LOCALES, "..", "animal-svg", "animals");

function loadPack(code) {
  const nested = JSON.parse(readFileSync(join(LOCALES, `${code}.json`), "utf8"));
  const { flat } = flattenLocale(nested, enCatalog);
  registerLocale(code, flat, { status: "draft" });
  return flat;
}
const DE = loadPack("de");

/** The real vocab resolver, bound to a language — what both renderers hand in. */
const tVocabFor = (lang) => (field, value, fallback) => {
  const slug = String(value).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  const key = `vocab.${field}.${slug}`;
  const out = translate(lang, key, undefined, { raw: true });
  return out === key ? (fallback ?? String(value)) : out;
};

/* ------------------------------------------------------------------- floor textures */

test("[FTL-1] every floor type in the registry has a vocab.floor_type key", () => {
  // The gate the fallback makes necessary. floorTypeDisplayName prettifies an unkeyed
  // name, so a texture added to FLOOR_TEXTURE_REGISTRY without a key renders "Terrazzo"
  // in all 17 languages and looks exactly like a finished one.
  const missing = floorTypeNames().filter((name) => !(floorTypeLabelKey(name) in enCatalog));
  assert.deepEqual(missing, [], `floor types with no vocab key: ${missing.join(", ")}`);
  // Not vacuous: there are types to check, and the key really is derived from the name.
  assert.ok(floorTypeNames().length >= 7);
  assert.equal(floorTypeLabelKey("granite-light"), "vocab.floor_type.granite_light");
});

test("[FTL-2] the preview's curated order covers the registry", () => {
  // FLOOR_PREVIEW_ORDER is hand-written on purpose — the sequence is roughly hard to soft
  // and that is a look decision, not the registry's alphabetical sort. A hand-written list
  // cannot be complete by construction, so read it back out of the source and gate it.
  const src = readFileSync(join(HERE, "..", "renderers", "theme-preview.js"), "utf8");
  const block = src.match(/FLOOR_PREVIEW_ORDER\s*=\s*\[([^\]]*)\]/);
  assert.ok(block, "FLOOR_PREVIEW_ORDER not found — did it move or get renamed?");
  const listed = [...block[1].matchAll(/"([a-z0-9_]+)"/g)].map((m) => m[1]).sort();
  const registry = floorTypeNames().map((n) => n.replace(/-/g, "_")).sort();
  assert.deepEqual(listed, registry,
    "the preview grid and the registry disagree — a new floor type would be invisible there");
});

test("[FTL-3] both spellings of a floor name resolve to one key", () => {
  // The token namespace says `carpet-low`; a room's stored `floor_type` says `carpet_low`.
  // tVocab's slug rule folds both, which is what lets one key serve both surfaces.
  for (const [hyphen, underscore] of [["carpet-low", "carpet_low"], ["granite-light", "granite_light"]]) {
    assert.equal(floorTypeLabelKey(hyphen), floorTypeLabelKey(underscore));
    assert.equal(
      floorTypeDisplayName(hyphen, tVocabFor("de")),
      floorTypeDisplayName(underscore, tVocabFor("de")),
    );
  }
  assert.equal(floorTypeDisplayName("granite-light", tVocabFor("de")), DE["vocab.floor_type.granite_light"]);
  assert.notEqual(floorTypeDisplayName("carpet-high", tVocabFor("de")), "carpet-high");
});

test("[FTL-4] an unkeyed floor type prettifies rather than echoing a dotted key", () => {
  // The forward-compat leg. A dotted key on screen is worse than an English word.
  assert.equal(floorTypeDisplayName("terrazzo-dark", tVocabFor("de")), "Terrazzo Dark");
  assert.equal(floorTypeDisplayName("", tVocabFor("de")), "");
  assert.equal(floorTypeDisplayName(null, tVocabFor("de")), "");
  // With no translator at all it still answers — the preview renders before locales load.
  assert.equal(floorTypeDisplayName("carpet_high"), "Carpet High");
});

test("[FTL-5] every floor-name surface resolves through the helper", () => {
  // The call-site gate, and it was MISSING: ablating the theme editor's select back to
  // `<option value="${name}">${name}</option>` left [FTL-1..4] all green, because they test
  // the helper and the helper was still right. A correct helper with a wrong caller passes
  // every test about the helper — the same shape as sliderRow's translator slot.
  const sites = [
    ["renderers/theme.js", join(HERE, "..", "renderers", "theme.js")],
    ["renderers/theme-preview.js", join(HERE, "..", "renderers", "theme-preview.js")],
  ];
  for (const [name, path] of sites) {
    const src = readFileSync(path, "utf8");
    assert.ok(src.includes("floorTypeDisplayName("), `${name}: must resolve names through the helper`);
  }
  // And specifically: the select's option TEXT must not be the raw name again. That exact
  // expression is what shipped, and it is what the ablation restores.
  const themeSrc = readFileSync(join(HERE, "..", "renderers", "theme.js"), "utf8");
  assert.ok(
    !themeSrc.includes('<option value="${name}">${name}</option>'),
    "renderers/theme.js: the floor select is printing the raw registry name again",
  );
  assert.ok(
    /floorTypeNames\(\)[\s\S]{0,300}?floorTypeDisplayName\(/.test(themeSrc),
    "renderers/theme.js: the floor select must map its names through floorTypeDisplayName",
  );
});

/* ------------------------------------------------------------------------- animals */

/**
 * The shipped roster, read from the animals/ DIRECTORY.
 *
 * ⚠ NOT `animals/index.json`. That file is written at HA startup — `manifest.js` says the
 * integration "generates animals/index.json at startup from whatever .js files exist" — so
 * a first version of this read it, passed here, and failed CI with ENOENT.
 *
 * THAT REASON IS NOW OUT OF DATE and is kept because the conclusion survives it. The
 * index USED to be gitignored, which is why it existed on a box that had booted Home
 * Assistant and nowhere else. That ignore rule turned out to be the defect behind a dead
 * mascot after every card-only HACS update, and the index has been TRACKED since
 * 2026-10-29 (.gitignore 57-72 is now a comment block recording the removal). So reading
 * it here would no longer ENOENT on a runner — the directory is still the right side of
 * the mirror to read, for the reason below.
 *
 * `harness/tests/gallery-completeness.spec.mjs` had already hit this and written the reason
 * down. Reading that note first would have saved the red build — which is what
 * "scan the docs before scoping" is for.
 *
 * The directory is not a workaround for the missing file, it is the better read: the
 * generator at `__init__.py:201-203` is `sorted(f for f in os.listdir(animals_dir) if
 * f.endswith(".js"))`, so this applies the same rule to the same directory and agrees with
 * it by construction — including on a species added since the last HA restart, which a
 * stale index.json would miss. And it is tracked, so CI can see it.
 */
function registryAnimals() {
  return readdirSync(ANIMALS)
    .filter((f) => f.endsWith(".js"))
    .map((f) => f.replace(/\.js$/, ""))
    .sort();
}
/**
 * One animal's declared label, read from the SERVED roster file.
 *
 * Not JSON.parse: these are JS modules that call `AnimalSVG.register(...)`, the generated
 * ones wrapping a JSON-ish block. And not the `src/*.json` descriptors either — only five
 * of the seven have one, and none of those carries a `label`. The served file IS the roster
 * the browser reads, so it is the thing to read.
 *
 * MATCH BOTH DECLARATION STYLES, and that is the whole point of this function's history.
 * The six generated entries write `"label": "Cat"`; `snake.js` is hand-written and writes
 * `label: 'Snake'` — unquoted key, single-quoted value. A regex requiring double quotes on
 * both saw six labels and reported the seventh as absent, so [ANM-3] asserted that the
 * snake declares no label and [ANM-4] asserted that the roster exercises the no-label leg.
 * Both passed, and both were describing the blind spot rather than the roster.
 */
function registryLabel(id) {
  const src = readFileSync(join(ANIMALS, `${id}.js`), "utf8");
  const m = src.match(/["']?label["']?\s*:\s*["']([^"']*)["']/);
  return m ? m[1] : null;
}

/**
 * Animals that arrived through the gallery, read from the descriptors themselves.
 *
 * A community submission is named by its author and nothing mints a `vocab.animal.*`
 * key for it, so requiring one would make the submission pipeline unusable — the
 * generated module carries a `label` instead, and [ANM-3] is what proves a label beats
 * a prettified id. Derived rather than listed: this roster is designed to GROW, and a
 * literal list cannot admit the animals the pipeline exists to accept.
 */
function galleryAnimals() {
  const dir = join(REPO, "gallery", "animals");
  const out = new Set();
  for (const f of readdirSync(dir)) {
    if (!f.endsWith(".json")) continue;
    const env = JSON.parse(readFileSync(join(dir, f), "utf8"));
    const a = env && env.animal;
    if (a && a.source === "community") out.add(a.id);
  }
  return out;
}

/**
 * Gallery descriptors the project nonetheless SHIPS as a species, so they are held to
 * the key requirement anyway.
 *
 * `fox` was authored as the pipeline's own first end-to-end proof, before
 * `build-animal --first-party` existed to stamp `source: "core"` — so it sits in
 * gallery/ wearing a community stamp it only has for historical reasons. Dropping it
 * from the requirement on that technicality would silently stop guarding a name that
 * ships in every install. One declared exception with its reason, in the house style
 * of the DIV-1 list below.
 */
const SHIPPED_FROM_GALLERY = new Set(["fox"]);

test("[ANM-1] every shipped species has a key; Mittens and community animals need none", () => {
  const ids = registryAnimals();
  assert.ok(ids.length >= 7, `roster looks wrong: ${ids.join(", ")}`);
  const community = galleryAnimals();

  // Everything the project itself ships is a species noun and must be keyed. `snake`
  // has no descriptor at all (it is hand-written, type:'custom') so it falls in here
  // by not being a gallery animal, which is correct — it is still a shipped species.
  const mustBeKeyed = ids.filter(
    (a) => a !== "mittens" && (!community.has(a) || SHIPPED_FROM_GALLERY.has(a)),
  );
  const missing = mustBeKeyed.filter((a) => !(`vocab.animal.${a}` in enCatalog));
  assert.deepEqual(missing, [],
    `a shipped species with no key reads English everywhere: ${missing.join(", ")}`);

  // Guard the guard: if the derivation ever resolves to a near-empty set the assertion
  // above passes while checking nothing. The shipped species are cat, dog, fox, parrot,
  // raccoon and snake, so anything below six means the derivation broke, not that an
  // animal left.
  assert.ok(mustBeKeyed.length >= 6,
    `the keyed-species derivation collapsed to ${mustBeKeyed.length}: ${mustBeKeyed.join(", ")}`);

  // The memorial pet stays deliberately unkeyed — she is a name, not a word ([ANM-2]).
  assert.ok(!(`vocab.animal.mittens` in enCatalog),
    "Mittens must stay unkeyed; her registry label is what carries her name");
});

test("[ANM-2] a memorial pet keeps its registry label in every language", () => {
  // She is a proper noun, which is the whole reason the 🌈 Rainbow Bridge group exists.
  // Same exemption font.opendyslexic holds: a name is not a word.
  const label = registryLabel("mittens");
  assert.equal(label, "Mittens", "the registry label is what carries her name");
  for (const lang of ["de", "ja", "ar"]) {
    loadPack(lang);
    assert.equal(animalDisplayName("mittens", label, tVocabFor(lang)), "Mittens");
  }
});

test("[ANM-3] the registry label wins over a prettified id, and over nothing", () => {
  // A user-dropped animal rides this leg, which is why the label must stay reachable.
  assert.equal(animalDisplayName("sea_otter", "Sea Otter", tVocabFor("de")), "Sea Otter");
  // No label on record: the id is prettified rather than printed bare. A user-dropped
  // animal is the real case here — every SHIPPED entry declares a label ([ANM-4]), so this
  // leg has no exemplar in the roster and is only reachable synthetically.
  assert.equal(animalDisplayName("sea_otter", null, tVocabFor("de")), "Sea Otter");
  // `snake` DOES declare a label ("Snake", single-quoted) — the key still outranks it.
  assert.equal(registryLabel("snake"), "Snake");
  assert.equal(animalDisplayName("snake", registryLabel("snake"), tVocabFor("de")), DE["vocab.animal.snake"]);
  assert.equal(animalDisplayName("snake", null, tVocabFor("de")), DE["vocab.animal.snake"]);
  assert.equal(animalDisplayName("", null, tVocabFor("de")), "");
});

test("[ANM-4] neither renderer keeps its own copy of the name logic", () => {
  // They used to disagree — the map picker read the registry label and prettified a missing
  // one, the theme preview printed the bare lowercase id — and the only thing that keeps
  // them agreeing is that there is one function. So this asserts THAT, not that the
  // function equals itself: an earlier draft called animalDisplayName twice and compared
  // the results, which is true of any function and proves nothing.
  const sites = [
    ["renderers/map.js", join(HERE, "..", "renderers", "map.js")],
    ["renderers/theme-preview.js", join(HERE, "..", "renderers", "theme-preview.js")],
  ];
  for (const [name, path] of sites) {
    const src = readFileSync(path, "utf8");
    assert.ok(src.includes("animalDisplayName("), `${name}: must resolve names through the helper`);
    // The shape of the old local copy: uppercase the first character of the id and spread
    // underscores. If it comes back, the two surfaces can drift again.
    assert.ok(
      !/charAt\(0\)\.toUpperCase\(\)/.test(src.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "")),
      `${name}: a local prettifier is back — that is how the two drifted apart`,
    );
  }
  // EVERY shipped entry declares a label, which is the invariant worth holding: a new
  // animal added without one falls to the prettified id on whichever surface has no key
  // for it yet. This replaces an assertion that the roster also exercised the NO-label
  // leg — it does not, and it never did; `registryLabel`'s regex could not see the one
  // entry that writes its label differently. That leg is covered synthetically in [ANM-3],
  // where it belongs, because its real case is a user-dropped animal rather than a shipped one.
  const ids = registryAnimals();
  const unlabelled = ids.filter((a) => !registryLabel(a));
  assert.deepEqual(unlabelled, [],
    `every roster entry must declare a label; these do not: ${unlabelled.join(", ")}`);
});

test("[ANM-5] a registry label cannot break out of the map picker's option", () => {
  // The map picker interpolated the registry label into innerHTML RAW. Animals are
  // user-droppable, so that label is untrusted; routing it through tVocab closed it,
  // because vocab() escapes the FALLBACK arm as well as a catalog hit. This pins the
  // property rather than the route, so an equivalent fix elsewhere still passes.
  const escaping = (field, value, fallback) => {
    const out = tVocabFor("de")(field, value, fallback);
    return out === fallback
      ? String(fallback).replace(/&/g, "&amp;").replace(/</g, "&lt;")
        .replace(/>/g, "&gt;").replace(/"/g, "&quot;")
      : out;
  };
  const hostile = '"><script>x</script>';
  const out = animalDisplayName("sea_otter", hostile, escaping);
  assert.ok(!out.includes("<script"), "a dropped label must not reach innerHTML as markup");
  assert.ok(!out.includes('">'), "and must not close the attribute it sits in");
});

/* ------------------------------------------------- one noun, two key families */

/**
 * Nouns that BOTH key families name, and therefore can read two ways in one pack.
 *
 * The newer families label the theme tab's floor-scope SELECT, the map's animal picker
 * and the preview's animal column heading; `vocab.theme_group.*` labels the theme
 * editor's GROUP HEADINGS for the same nouns, in the same tab. Nothing forces the two
 * to agree, and nothing noticed when they did not: the values were translated
 * independently, a pack at a time.
 *
 * `granite_light` against `..._granite` is the one irregular pair, and it is irregular
 * in en.js too — the key named for the texture versus the key named for the group.
 */
const NOUN_PAIRS = [
  ...["cat", "dog", "fox", "parrot", "raccoon", "snake"].map((n) =>
    [`vocab.animal.${n}`, `vocab.theme_group.animal_companion_${n}`]),
  ...["tile", "wood", "marble", "concrete", "carpet_low", "carpet_high"].map((n) =>
    [`vocab.floor_type.${n}`, `vocab.theme_group.floor_textures_${n}`]),
  ["vocab.floor_type.granite_light", "vocab.theme_group.floor_textures_granite"],
];

/**
 * Divergences judged DELIBERATE, one entry per `<pack> <new key>`. Reviewed per language
 * in 2.5.3; two kinds, both left exactly as they are:
 *
 *   INFLECTION — one word in two grammatical forms, which a select option and a category
 *     heading legitimately take differently (de "Teppich Hoch" / "Teppich niedrig",
 *     cs "Dlažba" / "Dlaždice", id "Burung beo" / "Burung Beo").
 *   THE NEWER VALUE IS THE BETTER ONE — so the edit belongs on the OLDER key, which is a
 *     string users already read, and not in the release that happened to notice
 *     (ko "라쿤" for the raccoon rather than "너구리", which is the raccoon DOG).
 *
 * Anything NOT listed is a defect: two different WORDS for one thing on one screen. That
 * is what this release fixed in he/ru (a transliteration beside the pack's own word) and
 * in it/ru/tr (two nouns for one carpet, plus an English word order).
 *
 * A stale entry is a failure too. Converge a pair and its line here must go, or the list
 * becomes a record of what was once true — which is how the ratchet files rot.
 */
const DELIBERATE = new Set([
  "ar vocab.animal.cat", "ru vocab.animal.cat",
  "ko vocab.animal.dog", "ru vocab.animal.dog",
  "id vocab.animal.parrot", "ko vocab.animal.raccoon",
  "cs vocab.floor_type.tile", "he vocab.floor_type.tile",
  "it vocab.floor_type.tile", "pl vocab.floor_type.tile",
  "ko vocab.floor_type.wood",
  "ar vocab.floor_type.carpet_low", "cs vocab.floor_type.carpet_low",
  "de vocab.floor_type.carpet_low", "es vocab.floor_type.carpet_low",
  "pt vocab.floor_type.carpet_low",
  "ar vocab.floor_type.carpet_high", "cs vocab.floor_type.carpet_high",
  "de vocab.floor_type.carpet_high", "es vocab.floor_type.carpet_high",
  "pt vocab.floor_type.carpet_high",
]);

test("[DIV-1] one noun reads one way per pack, unless the divergence is declared", () => {
  const codes = readdirSync(LOCALES)
    .filter((f) => f.endsWith(".json") && f !== "index.json")
    .map((f) => f.replace(/\.json$/, ""))
    .sort();

  const actual = new Set();
  let compared = 0;
  for (const code of codes) {
    const flat = loadPack(code);
    for (const [newKey, olderKey] of NOUN_PAIRS) {
      const a = flat[newKey];
      const b = flat[olderKey];
      if (a === undefined || b === undefined) continue;
      compared += 1;
      if (a !== b) actual.add(`${code} ${newKey}`);
    }
  }

  // NOT VACUOUS, and this guard is the point: if flattenLocale stopped resolving either
  // family, every pair would be skipped, `actual` would be empty and the assertions below
  // would pass over nothing at all.
  assert.ok(codes.length >= 15, `only ${codes.length} packs found — the roster looks wrong`);
  assert.ok(NOUN_PAIRS.length >= 13, "the pair list has shrunk; a noun stopped being checked");
  assert.ok(compared >= codes.length * 10,
    `only ${compared} pairs resolved across ${codes.length} packs — the keys are not being read`);

  const undeclared = [...actual].filter((x) => !DELIBERATE.has(x)).sort();
  assert.deepEqual(undeclared, [],
    `two different words for one noun, in one tab: ${undeclared.join(", ")} — ` +
    "align the NEW key to the word the pack already ships, or declare it in DELIBERATE with why");

  const stale = [...DELIBERATE].filter((x) => !actual.has(x)).sort();
  assert.deepEqual(stale, [],
    `declared deliberate but no longer divergent: ${stale.join(", ")} — remove the entries`);
});
