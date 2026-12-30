#!/usr/bin/env node
/**
 * Is `src/cards/map-host-barrels.js` CLOSED under everything that calls into it?
 *
 * The map host imports four trimmed barrels instead of the four `index.js` ones, which
 * halves its lazily-loaded bundle (1165 KB -> 611 KB, measured 2026-12-30). The barrels
 * are prototype-composed -- every module does `proto.foo = function` onto one shared
 * prototype -- so a call from a kept module into a method defined in a DROPPED one is
 * an ordinary `this.foo()`: esbuild keeps no record of it, an import grep cannot see
 * it, and the failure is a runtime TypeError in a bundle only some users load.
 *
 * THIS CHECK IS COMPLETE, NOT BEST-EFFORT, and for one measured reason: there is no
 * dynamic dispatch left in the kept set. The whole frontend has exactly three sites --
 * renderers/theme-preview.js `this[entry.method](...)` and two in
 * bindings/base-station.js `this.card._actions[method]()` -- and all three live in
 * modules the map host does not keep. Every remaining call out of a kept module is a
 * visible `this.X(` token, so resolving all of them settles the question. The DYNAMIC
 * DISPATCH guard below fails if a fourth one ever appears in a kept module, because
 * that is the assumption this whole gate rests on.
 *
 * Two call sources, and the second is the one that matters:
 *   1. the kept modules themselves -- `this.X(`
 *   2. THE HOST ELEMENT -- `this._state.X(`, `this._actions.X(`, `this._bindings.X(`,
 *      `this._renderers.X(` and the `const state = this._state` alias it uses.
 *
 * Source 2 is not optional. The set derived from the host's five RENDERER entry points
 * was wrong: it also calls `_state.pushToast(...)`, which lives in state/toasts.js and
 * is reachable from no renderer. Without this half, the first toast the map host raised
 * would have thrown -- a path no render test exercises.
 *
 * The kept-module list is read OUT OF the barrel file's own imports, so there is no
 * second list here to drift from the real one.
 *
 * Exit 0 = closed. Exit 1 = a call with nothing behind it, named with its owner.
 */
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BARREL = "src/cards/map-host-barrels.js";
const HOST = "src/cards/vacuum-map-host.js";
const DIRS = ["renderers", "state", "bindings", "actions"];

const read = (p) => readFileSync(join(ROOT, p), "utf8");
const problems = [];

/* ---- which modules the barrel actually keeps, from its own imports ---- */
const barrelSrc = read(BARREL);
const kept = new Map(DIRS.map((d) => [d, new Set()]));
for (const m of barrelSrc.matchAll(/from\s+"\.\.\/(renderers|state|bindings|actions)\/([\w.-]+\.js)"/g)) {
  if (m[2] !== "shell.js") kept.get(m[1]).add(m[2]);
}

/* ---- every prototype method, and who defines it ---- */
const definedBy = new Map();               // "dir:method" -> [modules]
const shellMethods = new Map();            // dir -> Set(class-level methods)
for (const dir of DIRS) {
  for (const f of readdirSync(join(ROOT, "src", dir))) {
    if (!f.endsWith(".js") || f.includes(".test.")) continue;
    for (const m of read(`src/${dir}/${f}`).matchAll(/\b(?:proto|prototype)\.([A-Za-z_$][\w$]*)\s*=/g)) {
      const key = `${dir}:${m[1]}`;
      if (!definedBy.has(key)) definedBy.set(key, []);
      definedBy.get(key).push(f);
    }
  }
  const shell = read(`src/${dir}/shell.js`);
  const body = shell.slice(shell.indexOf("export class"));
  shellMethods.set(dir, new Set(
    [...body.matchAll(/^\s{2}(?:async\s+)?([A-Za-z_$][\w$]*)\s*\(/gm)].map((m) => m[1])));
}
const resolves = (dir, name) => {
  if (shellMethods.get(dir).has(name)) return true;
  const owners = definedBy.get(`${dir}:${name}`);
  return !owners || owners.some((o) => kept.get(dir).has(o));
};
const ownersOf = (dir, name) => (definedBy.get(`${dir}:${name}`) || []).join(", ");

/* ---- GUARD: the no-dynamic-dispatch assumption this gate rests on ---- */
const DYN = /\bthis\s*\??\.\s*(?:card\s*\??\.\s*)?_?(?:actions|state|renderers|bindings)?\s*\??\[[^\]]+\]\s*\(|\bthis\s*\??\[[^\]]+\]\s*\(/g;
for (const dir of DIRS) {
  for (const f of kept.get(dir)) {
    for (const m of read(`src/${dir}/${f}`).matchAll(DYN)) {
      problems.push(`DYNAMIC DISPATCH in a kept module: src/${dir}/${f} -> ${m[0].trim()}\n`
        + "      This gate is only complete while the kept set dispatches statically.");
    }
  }
}

/* ---- source 1: the kept modules' own calls ---- */
for (const dir of DIRS) {
  for (const f of kept.get(dir)) {
    for (const m of read(`src/${dir}/${f}`).matchAll(/\bthis\s*(?:\?\.|\.)\s*([A-Za-z_$][\w$]*)\s*(?:\?\.)?\s*\(/g)) {
      if (resolves(dir, m[1])) continue;
      problems.push(`src/${dir}/${f} calls this.${m[1]}() -- defined only in `
        + `${ownersOf(dir, m[1])}, which ${BARREL} does not keep`);
    }
  }
}

/* ---- source 2: the host element's calls on its collaborators ---- */
const hostSrc = read(HOST);
const LAYER = { _state: "state", _actions: "actions", _bindings: "bindings", _renderers: "renderers" };
for (const m of hostSrc.matchAll(
    /\b_(state|actions|bindings|renderers)\s*(?:\?\.|\.)\s*([A-Za-z_$][\w$]*)\s*(?:\?\.)?\s*\(/g)) {
  const dir = LAYER[`_${m[1]}`];
  if (resolves(dir, m[2])) continue;
  problems.push(`${HOST} calls _${m[1]}.${m[2]}() -- defined only in `
    + `${ownersOf(dir, m[2])}, which ${BARREL} does not keep`);
}
// the `const state = this._state` alias the render path uses
for (const m of hostSrc.matchAll(/\bstate\s*(?:\?\.|\.)\s*([A-Za-z_$][\w$]*)\s*(?:\?\.)?\s*\(/g)) {
  if (resolves("state", m[1])) continue;
  problems.push(`${HOST} calls state.${m[1]}() -- defined only in `
    + `${ownersOf("state", m[1])}, which ${BARREL} does not keep`);
}
// and the renderer methods it reaches through the `r` alias
for (const m of hostSrc.matchAll(/\br\s*(?:\?\.|\.)\s*([A-Za-z_$][\w$]*)\s*(?:\?\.)?\s*\(/g)) {
  if (resolves("renderers", m[1])) continue;
  problems.push(`${HOST} calls r.${m[1]}() -- defined only in `
    + `${ownersOf("renderers", m[1])}, which ${BARREL} does not keep`);
}

const uniq = [...new Set(problems)];
const total = [...kept.values()].reduce((n, s) => n + s.size, 0);
if (!uniq.length) {
  console.log(`OK: the map-host barrels are closed -- ${total} kept module(s) across `
    + `${DIRS.length} layers, and every call into them resolves.`);
  process.exit(0);
}
console.log(`BARREL CLOSURE BROKEN -- ${uniq.length} problem(s):\n`);
for (const p of uniq) console.log(`  ${p}`);
console.log(`\nFix: add the owning module to ${BARREL} (and its import), or stop calling the `
  + "method from the map host. Never widen this by deleting the check -- the failure it "
  + "prevents is a TypeError in a lazily-loaded bundle, for the users who have show_map on.");
process.exit(1);
