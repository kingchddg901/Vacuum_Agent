/**
 * Bundle the headless mount entry for Playwright.
 *   node harness/build.mjs   ->   harness/dist/mount.js (IIFE, browser)
 *
 * Same esbuild path as scripts/build-card.mjs, minus minification and
 * the deploy target. `__ASSET_VER__` is defined because the bundled
 * texture registry references it (cache-bust token in the real build).
 */
import * as esbuild from "esbuild";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { readdirSync } from "node:fs";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..");

/**
 * THE ANIMAL LIST IS DERIVED, NOT HAND-KEPT.
 *
 * `mount-entry.js` stubs `window.AnimalSVG` because src/renderers/rooms.js reads it
 * directly at render time. That stub used to carry a literal list, which is the shape
 * that always drifts: it listed five while seven shipped, then `46378b0d` added the
 * second fox and left it at seven, then `targ` (#91) reddened master on merge. Three
 * drifts, one cause -- a mirror a human (or a bot) has to remember to update.
 *
 * The bundle cannot read a directory, so the read happens HERE, at build time, and
 * reaches the browser through `define` exactly as `__ASSET_VER__` does. The animal
 * submission workflow writes a new module into this directory and the harness now
 * follows it with nothing to keep in step.
 *
 * THE DIRECTORY, NOT index.json -- the same side of the mirror
 * gallery-completeness.spec.mjs reads, and for its reason: the index is a second
 * mirror, and deriving from it would make the gate compare one mirror to the other.
 */
const animalIds = readdirSync(
  join(repo, "custom_components/eufy_vacuum/frontend/animal-svg/animals"),
)
  .filter((f) => f.endsWith(".js"))
  .map((f) => f.replace(/\.js$/, ""))
  .sort();

await esbuild.build({
  entryPoints: [join(here, "mount-entry.js")],
  bundle: true,
  format: "iife",
  platform: "browser",
  target: "es2020",
  // The lazily-loaded chunks (the animal-svg pack, the map host) import by their
  // SERVED /eufy_vacuum/frontend/ URL — a runtime load, not a bundle edge. Mirrors
  // scripts/build-card.mjs; without it the standalone dashboard card's dynamic
  // import of the map host fails to resolve and the whole harness bundle fails.
  external: ["/eufy_vacuum/frontend/*"],
  define: {
    __ASSET_VER__: JSON.stringify("harness"),
    __ANIMAL_IDS__: JSON.stringify(animalIds),
  },
  outfile: join(here, "dist", "mount.js"),
  absWorkingDir: repo,
  logLevel: "info",
});

console.log(`built harness/dist/mount.js (${animalIds.length} animals)`);
