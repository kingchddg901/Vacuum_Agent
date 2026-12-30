/**
 * WAVE 3 — VISUAL REGRESSION
 * Render the real card and diff against committed baselines.
 *
 * This is the unit that closes the frontend host-boundary gap the
 * backend tests can't reach (z-index, shadow DOM, layout, flood).
 *
 * Baselines are Linux, generated in the pinned Playwright image
 * (mcr.microsoft.com/playwright:v1.60.0-noble) so they match CI byte
 * for byte. On any other platform the render differs (fonts / AA), so
 * these tests are gated to CI or an explicit VISUAL=1 opt-in (run
 * inside that image). Smoke + completeness still run everywhere.
 *
 * TWO WAYS TO GET A GREEN REPIN THAT IS WRONG:
 *
 * 1. DROPPING THE BUILD STEP. Running only the playwright half repins against whatever
 *    harness/dist/mount.js was built LAST, so a card change you just made is absent:
 *    every test passes, ZERO baselines change, and the baseline now disagrees with the
 *    code while looking freshly pinned. If a card change produced no diffs, suspect this
 *    before believing it.
 *
 * 2. ON A WINDOWS HOST, the `npm install` below rewrites the MOUNTED node_modules with
 *    Linux binaries, and the host's own build then fails esbuild's platform check.
 *    Safer split there — build with the host toolchain, render in the image (only the
 *    RENDER has to be Linux, not the bundling):
 *
 *      node harness/build.mjs                        # on the host
 *      docker run --rm -v <repo>:/work -w /work -e VISUAL=1  *        mcr.microsoft.com/playwright:v1.60.0-noble  *        sh -c "npx playwright test -c harness/playwright.config.mjs visual --update-snapshots"
 *
 * To (re)generate baselines, see harness/README.md:
 *   docker run ... mcr.microsoft.com/playwright:v1.60.0-noble \
 *     bash -lc "npm install && node harness/build.mjs && \
 *       VISUAL=1 npx playwright test -c harness/playwright.config.mjs visual --update-snapshots"
 */
import { test, expect } from "@playwright/test";
import { mountHarness, renderTab, VIEW_ORDER } from "../lib/mount-page.mjs";

const RUN = Boolean(process.env.CI) || Boolean(process.env.VISUAL);

// Mirror of the gallery entry ids in harness/fixtures/gallery.js. The
// "ids in sync" test below fails if these drift, so this stays honest.
const GALLERY_IDS = [
  // The floor-materials board (every FLOOR_TEXTURE_REGISTRY material, textures ON).
  // Its baseline is the FIRST render in this repo's history where the mask PNGs are
  // actually reachable -- serveFloorTextures in lib/mount-page.mjs routes them from
  // the shipped textures/ dir. Before that every floor render was untextured, which
  // is the same failure the rooms-opendyslexic note below describes for the typeface:
  // a case that cannot show its subject cannot catch anything about it.
  "floor-materials",
  "rooms-active",
  "rooms-cyrillic",
  // "This run's settings" -- the global Custom panel (2026-12-30). Added WITH its
  // fixture, not after it: the panel had already shipped across three commits with no
  // shot anywhere that could render it, so every repin since had been pinning a card
  // section that was absent from the image. See the fixture's own note.
  "rooms-global-settings",
  // Added with the OpenDyslexic gallery case (dd2ec11, 2026-08-04) and never
  // listed here, so the drift guard has been red ever since — unseen, because
  // nothing was pushed and CI never ran it. Its baseline is generated AFTER the
  // typeface was fixed to actually apply (c465ba7); a baseline taken on 08-04
  // would have frozen the broken render, where the case showed the default face.
  "rooms-opendyslexic",
  "review-badges",
  "external-jobs",
  "external-wizard-step1",
  "external-wizard-step2",
  "metrics-overview",
  "maintenance",
  "room-rules",
  "run-profiles-unsupported-break",
  // Setup → System (2026-08-14). Added for the i18n/RTL/escaping gates and
  // caught here by the drift guard on the same push, exactly as the
  // rooms-opendyslexic note above warns: these tests are CI-only (RUN gates on
  // process.env.CI), so a local `npm run test:harness` skips them and reports
  // green on a gallery that no longer matches this list.
  "setup-system",
  "dot-cleaning",
  "dot-returning",
  "dot-paused",
  "dot-error",
  "dot-docked",
  "dot-charging",
  "dot-offline",
  "dot-unavailable",
  "dot-idle",
];

test.describe("visual regression", () => {
  test.beforeEach(() => {
    test.skip(!RUN, "Linux-only baselines; run in CI or VISUAL=1 inside the Playwright image");
  });

  // Drift guard: the hardcoded GALLERY_IDS must match the live registry.
  test("gallery ids in sync", async ({ page }) => {
    await mountHarness(page);
    const ids = await page.evaluate(() => window.__evcc.gallery.map((g) => g.id));
    expect([...ids].sort()).toEqual([...GALLERY_IDS].sort());
  });

  // Per-tab structural baselines (stub state — empty/default branches).
  for (const view of VIEW_ORDER) {
    test(`tab ${view}`, async ({ page }) => {
      await mountHarness(page);
      const res = await renderTab(page, view, { freeze: true, width: 520 });
      expect(res.ok, res.error).toBe(true);
      await expect(page.locator("#evcc-host")).toHaveScreenshot(`tab-${view}.png`);
    });
  }

  // All-states galleries — the high-value colored-state baselines.
  for (const id of GALLERY_IDS) {
    test(`gallery ${id}`, async ({ page }) => {
      await mountHarness(page);
      // Modal fixtures mount their own host; headless defaults to light, which
      // flips the modal's light-hardening on while the card stays dark. Emulate
      // dark for modal shots so the modal matches the card.
      const isModal = await page.evaluate(
        (gid) => Boolean((window.__evcc.gallery.find((g) => g.id === gid) || {}).modal),
        id,
      );
      await page.emulateMedia({ colorScheme: isModal ? "dark" : "light" });
      const res = await page.evaluate(
        ([gid]) => window.__evcc.renderGallery(gid, { freeze: true, width: 520 }),
        [id],
      );
      expect(res.ok, `${id}: ${res.error}`).toBe(true);
      const target = res.clip ? page.locator(res.clip).first() : page.locator("#evcc-host");
      await expect(target).toHaveScreenshot(`gallery-${id}.png`);
    });
  }
});
