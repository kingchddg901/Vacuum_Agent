// The map host's TRIMMED barrels, checked against the real classes.
//
// WHAT IT IS FOR. src/cards/vacuum-map-host.js imports four barrels built from 18 of
// the 104 renderer/state/binding/action modules instead of the four full index.js ones.
// That halves the bundle it lazily loads (1165 KB -> 611 KB), and the whole saving
// rests on nothing it calls having been dropped.
//
// WHY THIS EXISTS BESIDE scripts/check-barrel-closure.mjs. That gate parses source and
// resolves every call statically, which is sound here (no dynamic dispatch survives in
// the kept set) but is still a claim about text. This one CONSTRUCTS the classes and
// asks the prototypes, so it fails if a module stops exporting what it exported, if an
// apply function stops attaching a method, or if the shell inheritance breaks -- none of
// which the text check can see. The harness cannot cover this: its card fixtures are
// room/dashboard/profile, and the map host is reached only by a runtime URL import that
// the harness does not serve, so these two checks are the whole safety net.
//
// THE LIST BELOW IS THE HOST'S OWN CALLS, read out of vacuum-map-host.js rather than
// retyped, so it cannot drift from what the element actually does. Deriving it by hand
// is what went wrong first time: `_state.pushToast` was missed, state/toasts.js was
// dropped, and the first toast the map raised would have thrown.
//
// Run: node --test src/cards/map-host-barrels.test.mjs

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  MapHostRenderers, MapHostState, MapHostBindings, MapHostActions,
} from "./map-host-barrels.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const HOST = readFileSync(join(HERE, "vacuum-map-host.js"), "utf8");

/** Every `<alias>.name(` the host calls, grouped by the layer the alias names. */
function hostCalls() {
  const out = { renderers: new Set(), state: new Set(), bindings: new Set(), actions: new Set() };
  for (const m of HOST.matchAll(
      /\b_(state|actions|bindings|renderers)\s*(?:\?\.|\.)\s*([A-Za-z_$][\w$]*)\s*(?:\?\.)?\s*\(/g))
    out[m[1]].add(m[2]);
  // the two local aliases the render path uses: `const r = this._renderers`, `const state = this._state`
  for (const m of HOST.matchAll(/\br\s*(?:\?\.|\.)\s*([A-Za-z_$][\w$]*)\s*(?:\?\.)?\s*\(/g))
    out.renderers.add(m[1]);
  for (const m of HOST.matchAll(/\bstate\s*(?:\?\.|\.)\s*([A-Za-z_$][\w$]*)\s*(?:\?\.)?\s*\(/g))
    out.state.add(m[1]);
  return out;
}

const PROTO = {
  renderers: MapHostRenderers.prototype,
  state: MapHostState.prototype,
  bindings: MapHostBindings.prototype,
  actions: MapHostActions.prototype,
};

test("[MHB-1] every method the map host calls exists on the trimmed prototype", () => {
  const calls = hostCalls();
  // The host must actually be calling things, or this passes on an empty set -- the
  // shape of green that means the probe stopped working rather than the code being fine.
  const total = Object.values(calls).reduce((n, s) => n + s.size, 0);
  assert.ok(total >= 20, `read only ${total} call(s) out of vacuum-map-host.js; the regex is broken`);

  const missing = [];
  for (const [layer, names] of Object.entries(calls))
    for (const name of names)
      if (typeof PROTO[layer][name] !== "function") missing.push(`${layer}.${name}`);
  assert.deepEqual(missing, [], `the map host calls these and the trimmed barrels do not define them: ${missing.join(", ")}`);
});

test("[MHB-2] the five renderer entry points and the two binding ones resolve", () => {
  for (const m of ["renderMapRoomView", "_renderZonePanel", "_renderMapLayersPanel",
                   "_renderMapAnimalControls", "t"])
    assert.equal(typeof MapHostRenderers.prototype[m], "function", `renderers.${m}`);
  for (const m of ["_bindMap", "_teardownMapResize"])
    assert.equal(typeof MapHostBindings.prototype[m], "function", `bindings.${m}`);
});

test("[MHB-3] the shells carry the class-level methods the host relies on", () => {
  // `sync` is a CLASS method on each index.js class, not a prototype method attached by
  // a module -- so it only survives because the shells were extracted rather than the
  // class bodies copied. The host calls it on state and actions every HA update.
  assert.equal(typeof MapHostState.prototype.sync, "function");
  assert.equal(typeof MapHostActions.prototype.sync, "function");
  assert.equal(typeof MapHostRenderers.prototype.sync, "function");
  // bindings keeps `t` (bindings/map.js calls it 13 times) and must NOT keep bindEvents:
  // that fans out to 22 subsystem binders this barrel deliberately drops, so a barrel
  // carrying it would own a method that throws on first use.
  assert.equal(typeof MapHostBindings.prototype.t, "function");
  assert.equal(typeof MapHostBindings.prototype.bindEvents, "undefined");
});

test("[MHB-4] the trim is real -- dropped surfaces are absent", () => {
  // If these ever come back, the barrel has quietly re-widened and the 554 KB with it.
  for (const m of ["renderRoomsView", "renderMetricsView", "renderMaintenanceView",
                   "renderSetupView", "renderThemeView"])
    assert.equal(typeof MapHostRenderers.prototype[m], "undefined",
      `${m} is back on the map-host renderers; the barrel has re-widened`);
  assert.equal(typeof MapHostBindings.prototype._bindThemeEditor, "undefined");
});
