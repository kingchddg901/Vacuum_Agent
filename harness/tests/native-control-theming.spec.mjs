/**
 * NATIVE FORM CONTROLS MUST NOT IGNORE THE THEME
 *
 * A native `<input type=range|checkbox|radio>` paints its track, thumb and tick from
 * ONE property: `accent-color`. Declare nothing and the UA picks its own blue, which
 * is the same blue in every theme -- so the control is not mis-themed, it is outside
 * the theme entirely. `check-styles.mjs` cannot see this class of gap by construction:
 * it asserts that every `--evcc-*` reference RESOLVES and that no colour is
 * un-tokenized, and a control with no rule at all references nothing and declares no
 * colour. It passes, loudly, on a control that has never been themed.
 *
 * That is not hypothetical. `.evcc-map-furnished-rotate-slider` -- the Map
 * Configuration tab's "Fine trim" rotation range -- shipped UA-blue on an otherwise
 * near-black card for the whole life of the control, through every theme, and was
 * found by eye while authoring a gallery theme rather than by any gate. A sweep of
 * `src/renderers/` at that point found FOUR more native controls in the same state
 * (the map layer-visibility ticks, the room editor's `.evcc-range-slider`, the two
 * run-profile toggles and the theme editor's shadow `inset` tick). This spec is the
 * gate that was missing.
 *
 * WHY A RENDERED-CARD GATE RATHER THAN A SOURCE GREP. The question is whether the
 * cascade REACHES the control, and only three of the five fixes name the control
 * directly -- the other two are `<parent> input` descendant rules. A grep for
 * "is there an accent-color rule whose selector contains this class" answers a
 * different question and would pass on a rule that never applies. `getComputedStyle`
 * on the real element in the real shadow root is the only oracle that cannot be
 * satisfied by a rule in the wrong place.
 *
 * [NCT-1] SAMPLE CHECK. The sweep finds native controls at all. A render that
 *         produced none would make [NCT-2] vacuous, and "found nothing" reads
 *         identically to "all themed" in the pass column.
 * [NCT-2] Every native control that does NOT paint its own parts computes a real
 *         `accent-color`, never the UA's `auto`.
 * [NCT-3] THE ALLOWLIST PROVES ITSELF. An entry is only honest if that control really
 *         does paint its own track and thumb; otherwise the allowlist is an off switch
 *         for exactly the defect this file exists to catch. Each entry is checked
 *         against the SHIPPED stylesheet for a custom thumb in both engines.
 *
 * ⚠ WHAT THIS GATE CANNOT SEE, stated so a later reader does not mistake green for
 *   coverage. Only the controls that RENDER are measured, and under the harness's stub
 *   that is the fine-trim range plus the theme editor's own sliders. The map layers
 *   panel, the room-editor modal, the run-profile editor and the shadow-layer list need
 *   fixture state no entry point here supplies, so their four fixes are verified by
 *   code reading and by `check-styles` importing cleanly -- NOT by this spec. Widening
 *   the fixtures would widen this gate; do not read the current green as covering them.
 */
import { test, expect } from "@playwright/test";
import { mountHarness } from "../lib/mount-page.mjs";

/**
 * Classes whose control paints its OWN track and thumb, so `accent-color` is moot.
 *
 * `-webkit-appearance: none` on the thumb takes the control off the accent-color path
 * completely; these then draw from `--evcc-accent` by hand (a `box-shadow` ring on the
 * thumb). [NCT-3] holds each entry to that claim rather than trusting it.
 */
const CUSTOM_PAINTED = ["token-alpha-input", "token-colormix-ratio-input", "token-input--slider"];

/** The UA's "nothing was declared" computed value. Measured, not assumed. */
const UNSET = "auto";

async function sweep(page) {
  await mountHarness(page);
  return page.evaluate(({ customPainted }) => {
    const api = window.__evcc;
    const host = () => document.getElementById("evcc-host");
    const viewRoot = () => host()?.shadowRoot?.querySelector("[data-evcc-view-root]");
    const SEL = "input[type=range],input[type=checkbox],input[type=radio]";

    const found = [];
    const collect = (where) => {
      for (const el of viewRoot()?.querySelectorAll(SEL) ?? []) {
        found.push({
          where,
          type: el.type,
          cls: el.className || "(none)",
          parent: el.parentElement?.className || "",
          accent: getComputedStyle(el).accentColor,
        });
      }
      // main.js renders modals at BODY level, outside the view root.
      for (const el of document.querySelectorAll(`#evcc-modal-host ${SEL}`)) {
        found.push({
          where: `${where}+modal`,
          type: el.type,
          cls: el.className || "(none)",
          parent: el.parentElement?.className || "",
          accent: getComputedStyle(el).accentColor,
        });
      }
    };

    const views = ["rooms", "maintenance", "base_station", "metrics",
                   "learning_review", "room_rules", "theme", "map_config"];
    for (const v of views) {
      try { api.render(v, { width: 1200 }); collect(v); } catch { /* smoke.spec owns throws */ }
    }
    // The plain stub renders the Theme view's BODY empty (see smoke.spec.mjs), so the
    // editor's own controls only exist on this entry point.
    try { api.renderThemeEditor(null, { width: 1400 }); collect("themeEditor"); } catch { /* ditto */ }

    // The SHIPPED stylesheet, read back off the shadow root -- the same text the
    // browser is resolving against, not a re-read of src/.
    const css = [...(host()?.shadowRoot?.querySelectorAll("style") ?? [])]
      .map((s) => s.textContent).join("\n");

    const allowlistEvidence = customPainted.map((cls) => ({
      cls,
      webkitThumb: css.includes(`.${cls}::-webkit-slider-thumb`),
      mozThumb: css.includes(`.${cls}::-moz-range-thumb`),
      present: css.includes(`.${cls}`),
    }));

    return { found, allowlistEvidence, cssLength: css.length };
  }, { customPainted: CUSTOM_PAINTED });
}

test.describe("native form controls follow the theme", () => {
  test("[NCT-1..3] every native control the card renders reads the card's accent", async ({ page }) => {
    const { found, allowlistEvidence, cssLength } = await sweep(page);

    // [NCT-1] -- asserted FIRST, because every verdict below is vacuous without it.
    expect(cssLength, "no stylesheet reached the shadow root").toBeGreaterThan(1000);
    expect(found.length, "the sweep rendered no native form controls at all").toBeGreaterThan(0);

    // [NCT-3] -- an allowlist entry with no floor is an off switch. Check it before
    // using it to excuse anything.
    for (const e of allowlistEvidence) {
      expect(e.present, `.${e.cls} is allowlisted as custom-painted but has no rule at all`).toBe(true);
      expect(
        e.webkitThumb && e.mozThumb,
        `.${e.cls} is allowlisted as painting its own thumb, but the shipped CSS defines ` +
        `::-webkit-slider-thumb=${e.webkitThumb} ::-moz-range-thumb=${e.mozThumb}. ` +
        `Either it does paint its own parts (fix the selector) or it does not and the ` +
        `entry is hiding an unthemed control -- give it accent-color instead.`,
      ).toBe(true);
    }

    // [NCT-2] -- the gate proper.
    const excused = (c) => CUSTOM_PAINTED.some((k) => c.cls.split(/\s+/).includes(k));
    const unthemed = found.filter((c) => c.accent === UNSET && !excused(c));
    const shown = [...new Map(
      unthemed.map((c) => [`${c.cls}|${c.parent}`, c]),
    ).values()];

    expect(
      shown.map((c) => `${c.where}: <input type=${c.type} class="${c.cls}"> inside .${c.parent} -> accent-color:${c.accent}`),
      "native control(s) with no accent-color: these paint UA blue in EVERY theme. " +
      "Give each an accent-color: var(--evcc-accent, <the file's fallback>) rule, or -- " +
      "if it genuinely paints its own track AND thumb -- add it to CUSTOM_PAINTED, which " +
      "[NCT-3] will then hold to that claim.",
    ).toEqual([]);
  });
});
