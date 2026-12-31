# Render Harness Tests (frontend)

A separate test track from the Python suite: JS/Playwright tests that render the
**real card** headless and gate it for crashes, visual regressions, colorblind
distinguishability, and theme-intake safety. Architecture lives in
[frontend/render-harness](../../dev/frontend/render-harness.md); this is how to run it.

The harness is where the **rendered card** is tested — the Python suite stops
at the backend contract; these pick up at the shadow-DOM boundary. (A small
set of pure-JS tooling units — the gallery-submission bot and the gallery-HTML
builder — are tested separately with `node --test`; see [CI](#ci).)

---

## TL;DR

- **Run the gates:** `npm run test:harness` (builds the bundle, runs all specs).
- **Visual baselines are Linux**, generated and checked in one pinned Playwright
  image. On any other OS the render differs, so the visual specs **skip** unless
  `CI` or `VISUAL=1` — everything else runs anywhere.
- **First time:** `npm install` then `npx playwright install chromium`.
- **Regenerate a baseline** after an intended visual change → run the visual gate
  in the pinned Docker image with `--update-snapshots` (below). Never re-bake
  baselines on the host.

---

## The gates

| Spec | Asserts | Runs |
|---|---|---|
| `smoke.spec.mjs` | every tab renders from the stub without throwing (the pure-renderer contract) | everywhere |
| `gallery-completeness.spec.mjs` | every semantic-color token has a gallery entry (or a reasoned allowlist) | everywhere |
| `visual.spec.mjs` | each tab + gallery matches its committed baseline | CI / `VISUAL=1` only |
| `card-preview.spec.mjs` | the theme editor's **Dashboard Cards** preview mounts a REAL `eufy-room-card` and tracks the editor. Four cells, because one green is not evidence: the group mounts a populated card; another group gets no slot; no rooms gets no pane at all; and a token the card READS reaches it. That last one is the point — the preview originally tracked only the two FRAME tokens, which are deliberately undeclared and therefore the only kind that inherits, and was blind to the other 425, which `foundationTokens` declares inside the card's own shadow root. Two `applyDynamicTheme` targets fix it and neither is redundant: one covers the keystroke path (the 15 controls apply without re-rendering), one the render path (`applyThemeToCard` runs at the top of `_render`, ~118 lines before the mount re-parents, so the card is detached when it fires). Removing either reddens exactly one test | everywhere (also in `card-visual` CI) |
| `card-density.spec.mjs` | the **Dashboard Cards** density tokens inherit from the panel — Chris's 2026-11-16 ruling, "key by the card it works on with inheritance setting from the panel", written as `var(--evcc-card-<thing>, var(--evcc-<panel equivalent>, <literal>))`. All three rungs are separate tests because each fails differently and the MIDDLE one is invisible to its neighbours: drop the panel rung and both `[CDN-1]` (the default still paints) and `[CDN-3]` (the card token still wins) stay green. Plus `[CDN-4]`, that the action glow reaches all three primary actions — only the profile card shipped a halo, so a fix touching just that card would move one of three with every test green | everywhere (also in `card-visual` CI) |
| `theme-token-inputs.spec.mjs` | the token editor's free-text boxes say what they want — issue #83. The reporter found rows reading "Section Padding · Default" and asked what they did; the honest answer was that `placeholder="Default"` states that an empty box uses the default and **nothing** about the format, the units, or that blank *inherits* rather than zeroes. `[TIN-1]`/`[TIN-2]` assert the length and shadow examples, and **`[TIN-3]` is the one that matters most and the easiest to leave out** — a fix that gave EVERY free-text box the length hint would satisfy both of those completely while telling someone editing a gradient that it wants `12px 16px`, which is the whole reason `lengths` exists as a type. `[TIN-4]` is the sticky line stating these are not HA theme variables, the half of #83 that no token could answer. `[TIN-5]` asserts the Unsaved-only checkbox carries no Lit-style `?attr` binding: `?checked="${…}"` was the ONLY one in the entire renderer tree, and these renderers return HTML *strings* into `innerHTML` — measured against a real upgraded `ha-checkbox` on the live box, it leaves `.checked` false and the element carrying an attribute literally named `?checked`, so that box had never once rendered ticked | everywhere (also in `card-visual` CI) |
| `theme-shadow-layers.spec.mjs` | a `box-shadow` token renders as an editable LAYER LIST, driven by a value read off a live install — three layers, two blurs and a 1px ring. `[SHL-1]` asserts the ring (`blur 0`, `spread 1px`) stays distinct from the blurs, which is exactly the distinction a flat five-field control collapses. **`[SHL-3]` is the sharp edge and is invisible to every unit test**: no shadow part may carry `data-theme-token`, because that attribute means "my value IS the token's value" and the generic input handler would overwrite the whole shadow with a single length on the first blur. `[SHL-2]` pins that a `var()` reference keeps its plain text box rather than being rewritten into a literal, and `[SHL-4]` that Move-up is absent on the first layer and Move-down on the last. **`[SHL-5]` is the differential instrument, and it is the reason this spec exists at all rather than just the unit tests.** One theme on a live install sets 8 shadows and is the only theme that sets more than one — "Black One", 155 tokens. Those 8 strings are the population this control must not break, so `[SHL-5]` reads each into the fields and reads it back out through the SHIPPED formatter (reached in-page as `window.__evcc.formatShadow`; a Node-side import throws, because Playwright's loader treats a typeless `.js` as CJS — the same note sits beside `flattenLocale` in `mount-entry.js`). It asserts all 8 get the layer control rather than falling back, and that the measured `[1,1,1,2,2,2,2,3]` layer mix holds so the fixture cannot quietly become eight easy single-layer values. **Measured why this cannot be a unit test:** trimming the colour's alpha on render — a defect purely in the trip through the DOM — gives 2 failures here and **0** in `[SHV-*]`, because those feed the parser directly and never touch the DOM. Five further ablations on `[SHL-1..4]`, all bite | everywhere (also in `card-visual` CI) |
| `native-control-theming.spec.mjs` | a native `<input type=range|checkbox|radio>` paints its track, thumb and tick from ONE property, `accent-color`, so declaring nothing leaves it the UA's blue in **every** theme — outside the theme rather than mis-themed. **`check-styles.mjs` cannot see this class of gap by construction**: it asserts that every `--evcc-*` reference RESOLVES and that no colour is un-tokenized, and a control with no rule at all references nothing and declares no colour, so it passes loudly. Added 2026-12-30 after `.evcc-map-furnished-rotate-slider` (Map Configuration → "Fine trim ±15°") was found UA-blue on a near-black card **by eye, while authoring a gallery theme** — it had never been themed, in any theme, since the control shipped. The sweep that followed found four more in the same state: the map layer-visibility ticks, the room editor's `.evcc-range-slider`, the two run-profile toggles and the theme editor's shadow `inset` tick. **It is a rendered-card gate, not a source grep, deliberately** — two of the five fixes are `<parent> input` descendant rules, and "is there an accent-color rule mentioning this class" is a different question that passes on a rule which never applies; `getComputedStyle` on the real element is the only oracle a misplaced rule cannot satisfy. `[NCT-1]` is the sample check, asserted first because "found no controls" and "all controls themed" are the same green. `[NCT-2]` is the gate: no rendered control may compute the UA's `auto`. **`[NCT-3]` is the one that stops this rotting** — the `CUSTOM_PAINTED` allowlist exists because the theme editor's own sliders take `-webkit-appearance:none` and draw their thumb from `--evcc-accent` by hand, which is legitimate; without a floor that list is simply an off switch for the defect this file exists to catch, so each entry is checked against the SHIPPED stylesheet for a custom thumb in **both** engines. Ablated both ways: dropping the fine-trim rule reddens `[NCT-2]` naming the class and `accent-color:auto`, and smuggling that same class into `CUSTOM_PAINTED` reddens `[NCT-3]` rather than excusing it. ⚠ **It measures only what RENDERS**, which under the stub is the fine-trim range plus the editor's own sliders — the other four fixes sit behind fixture state no entry point supplies and are verified by code reading, not by this spec. Do not read its green as covering them | everywhere (also in `card-visual` CI) |
| `cvd.spec.mjs` | the `cvd-safe` theme separates all 30 group pairs on the real card (ΔE2000 ≥ 15) + the 5-override cascade resolves | everywhere |
| `shape-marks.spec.mjs` | the six badge marks are distinguishable in flat grayscale at dot size | everywhere |
| `i18n-escaping.spec.mjs` | every POPULATED view x all 18 bundled locales: no HTML entity reaches the screen as literal text (a catalog string escaped twice). The populated set includes **`setup-system`** (added 2026-08-14), a fixture carrying one row per branch of `_renderSystemSubtab` — resolved-uncontested, contested-and-won with a rejected alternative, config-entry sweep, user override, and unresolved — so the localized, RTL and escaping gates cannot report coverage of halves that never rendered | everywhere |
| `intake.spec.mjs` | the ingest gate skips malformed / unknown-namespace exports and clamps every value | everywhere |
| `device-theme.spec.mjs` | per-device theme resolution: the real `VacuumCardState.effectiveActiveThemeId()` fallback chain keeps a device pin through a pre-load, resolves it once the library loads, and clears it only when genuinely stale | everywhere (also re-run in `card-visual` CI) |
| `tab-gating.spec.mjs` | capability tab gating: `renderHeader` hides the Base Station nav tab when `supportsBaseStation()` is false (the S6 no-dock case), default-shown otherwise (Eufy-safe) | everywhere |
| `i18n-locale.spec.mjs` | the renderers resolve the *user's* language: a tab rendered under a registered foreign catalog switches its strings (the rest of the harness only ever renders English); no-language still renders English | everywhere |
| `i18n-layout.spec.mjs` | a translated locale must not break the layout — **property**-based, not pixel-pinned: under a pseudo-lengthened catalog assert nothing escapes its box, at desktop @500px and mobile @390px. Plus two data-driven passes added 2026-08-07: a **real-German** sweep @390px (seeded via `flattenLocale(...).flat`, with the seed key-count asserted and one test pinning `Maintenance Overview`→`Wartungsübersicht`, so the describe cannot silently degrade into a second English run), and a **maintenance-CARDS** pass in en/de/nl/ru driven by the gallery fixture — because `renderTab`'s generic stub renders an EMPTY maintenance view, so the card grid had never been measured in any locale. The cards pass also asserts the **title box**, not just overflow: a starved flex item plus `overflow-wrap:anywhere` degrades into a vertical one-character-per-line column that overflows nothing, so `probeLayout` is blind to it by construction. **Form controls are excluded from `probeLayout`** (2026-08-14): a closed `<select>` reports its widest `<option>` as `scrollWidth`, which the UA paints in a popup layer and never inline, so the Setup → System row picker registered 14px of "overflow" while sitting 220px *inside* its cell. `probeBleed` already skipped them for the same reason. This cannot mask a real blowout — a control genuinely too wide makes its ANCESTORS overflow, and those are still measured, with `shellOverflow` as the aggregate backstop | everywhere |
| `incomplete-run-banner.spec.mjs` | the incomplete-run banner under a WIDE FONT and a LONG LOCALE, at 360px and 390px. Added 2026-08-24 from a phone report that arrived as two symptoms of one defect: in EN + OpenDyslexic the title starved into a word-per-line column beside the button; in FR + OpenDyslexic the same banner pushed the page wider than the viewport. `.evcc-incomplete-run-actions` is `flex-shrink:0` while the body was `flex:1; min-width:0`, so the actions took what they needed and the body absorbed the whole shortfall — starving if they fit, overflowing if they did not. Asserts BOTH symptoms, because fixing one is how this survives: line count for the starve (`probeLayout` is blind to it by construction), `probeLayout` for the overflow. **Introduced two dimensions this suite did not have.** (1) 360x772 — the real reporting device; 22 of the 24 mobile viewports in harness/tests were 390, an iPhone width. (2) OS FONT SCALE — the card sizes in rem and Android's slider reaches 1.3x on its largest non-accessibility setting. That second one is the whole story: at 1.0x the reported English frame does NOT reproduce at ANY width, and at 1.3x it lands on exactly the seven lines that were photographed. The gate pairs OpenDyslexic with 1.3x deliberately — the two settings are the same accessibility affordance, so that combination is a real user's default rather than a corner case. ⚠ **IT COULD NOT SEE ITS OWN SUBJECT UNTIL 2026-12-30.** The spec rendered and measured without awaiting `document.fonts.ready`, so the OpenDyslexic woff2 was still in flight and `probeLayout` read FALLBACK metrics — in a gate whose entire premise is that OpenDyslexic is ~1.66x Arial. Measured over 120 runs: **8 failed without the await, 100 with it**, every OpenDyslexic case failing 10/10 while only the two `en / default` controls passed. The green was the race; the ~7% that did fail were the runs where the face happened to land in time, which is why it read as a flake for weeks rather than as a gate reporting on a measurement it had not taken. `measure-locale-width.mjs` had awaited `fonts.ready` since it was written, for this exact reason. **The ten overflows it then exposed were real, and are now FIXED** — the defect this spec was filed about, still live years after the report. They were carried for exactly one commit as a `KNOWN_OVERFLOW` ratchet (a worklist, not an allowlist: red on one more culprit AND on one fewer) so that an honest gate was not also an unpushable one; that table is gone and the assertion is strict zero again. Four causes, none of them in the banner the spec is named after: the saved-zones caret had a square 1em BOX but a 22px GLYPH line box inside it, and `rotate(-90deg)` turned 6px of vertical spill into header width (6 of the 10 cases, locale-independent, and logged as cosmetic three times); `.evcc-incomplete-run-actions` is `flex-shrink:0`, which is right beside the body and wrong once wrapped onto its own line, at 397px inside 336px; `.evcc-chip` was `white-space: nowrap`, and a pill that cannot break its own label sets a floor no container can get under in a card shipping 18 locales; and the saved-zones badge is `flex:0 0 auto`, growing to 152px of a 308px header and starving the title to 115px, so the header wraps, with a flex-basis beside the wrap. That pair is worth a note: ablated against THIS gate the basis looked free (12 of 12 green without it) and was nearly dropped — but this gate only renders 360px mobile, which is below any sane basis and wraps either way. The basis earns its place at DESKTOP width, where `flex:1 1 auto` lets the header wrap when it should not and moves four gallery baselines. A null from a sample that cannot contain the effect is not a null. `shellOverflow` (-2 in all twelve cases) and the starve assertion were strict throughout. Deleting the await is now RED rather than green, which is the property that matters most: the blind version of this gate can no longer be restored by anyone trying to quiet a flake | everywhere |
| `dashboard-sequence-override.spec.mjs` | the STANDALONE dashboard card's sequence-override row: does it render, is it STYLED AT ALL, and does its verification box carry its own status token. Added 2026-08-24 after a pre-release audit found the `.soro-*` rules had lived in `src/styles/rooms.js` since the row shipped and could never apply — `vacuum-agent-dashboard` attaches its own shadow root and injects only `CARD_CSS`, so the panel's stylesheet cannot reach it. The row rendered as bare divs on that surface for its whole life, and TWO commits "fixed" its colours by editing the panel stylesheet, one of them saying so in its message. Nothing went red because `sequence-override.spec.mjs` mounts the PANEL, and `CARD_STATES` carries neither clean-order entity, so even existing card mounts rendered the row as an empty string. The crude assertion is the load-bearing one — an unstyled div computes `rgba(0, 0, 0, 0)`. Mounting this element for the first time also exposed two defects no review had: 21 calls to a non-existent `this.escapeHtml` (which threw and took the WHOLE CARD down for any V1 owner), and `_shouldRender` tracking neither clean-order entity, so the card never repainted after Apply | everywhere |
| `sequence-override.spec.mjs` | the Override Order row in all five states: it RENDERS at all, fits, and resolves the right semantic colour. Added 2026-08-24 after two defects reached a user's phone that no gate could reach, because **the row never rendered in the harness** — it needs a `switch.<vac>_clean_order_override` in `hass.states` or `findOverrideSwitch` returns null and the renderer returns `""`, and no fixture supplied one. So `i18n-layout` swept Rooms at 390/500px under pseudo-long and passed over an empty string. Two lessons are pinned in the spec itself: (1) the **colour** must be asserted as a RESOLVED rgb value against the document's own `--evcc-sem-*`, because the `is-<kind>` class was correct all along — no stylesheet consumed it, so asserting the class passes while a confirmed match paints in the theme accent; (2) the **fit** claim lives in the pseudo-long block, not the English one — with `flex-wrap` ablated, English at 390px overflows by ZERO (the buttons fit), so there the assertion is a declaration with nothing behind it, while pseudo-long measures +90..100px | everywhere |
| `i18n-rtl.spec.mjs` | an RTL locale must flip cleanly: each tab rendered under the **real Arabic and Hebrew catalogs** with the host stamped `dir="rtl"` (via `applyDir`, as `src/main.js` does) — same property-based probe as the pseudo-long gate (nothing escapes its box, no horizontal scroll), plus an assertion the host actually carries `dir="rtl"` so the gate can't pass by rendering LTR | everywhere |
| `real-frame.spec.mjs` | the card's **own** shell via `mountRealCard`, against which every other spec here is synthetic: they render stub state into the renderers and wrap it in `frameHtml()`, so `main.js`'s frame is never built and nothing `main.js` owns can be asserted. The file names **three bugs in one day** from that blind spot — a gallery case byte-identical to its plain twin, a semantic-token claim that could not be verified, and a layout probe shipped unproven — and records that the synthetic path stays the default, so these cases are deliberately few. `[RF-2]`: Lovelace can hand the card a box narrower or wider than the window, so the viewport is decided from the **card's** width, not `window.innerWidth` (390px card in a 1280px window = mobile; 1180px card in a 390px window = desktop). `[RF-4]` ties sticky chrome to the mobile shell alone — the desktop header is `position:relative` and there is no desktop bottom nav, so a misdetected viewport removes both with **nothing wrong in the CSS**. `[RF-6]`/`[RF-8]` isolate the footer fault: the mobile nav sits last in a `height:100%` flex column, correct only while the host gives a definite height, and `ha-panel-custom` gives its child none — the shell collapsed to 209px in a 780px viewport, which unpinned the nav *and* left the sticky header no scroll container (one cause, both reported symptoms), fixed by stamping `data-evcc-panel`; the height-less host is asserted to **still** collapse, so the dependency is documented rather than rediscovered. `[RF-9]` is the **only reachable consumer** of `data-evcc-view-error`, the ~60-character fallback `main.js` swallows a `renderView` throw into — long enough to satisfy any "did the view render something?" length check — and the file calls it the shape of the failure 2.4.0 shipped, when the whole Theme view threw on every render with the cause only in the console. | everywhere |
| `theme-mobile-layout.spec.mjs` | the **mobile layout gate** for the theme editor: three viewports × the `tokens`/`palette` sub-tabs. `e6bc1230` made the Theme view picking-only on mobile, so the Palette/Tokens editors were unreachable below 600px and no gate covered them there; making them reachable put a surface live at a width nothing measured. **Its first version could not tell broken from working**, and the file prints that measurement: `shellOverflow` read 0 at 390-broken, 500-working and 390-fixed alike, the alpha-shell culprit count read 454 in all three, and only right-edge bleed moved (30 → 0 → 0) — `.evcc-shell` is `overflow:hidden`, so content wider than the card is **clipped, not overflowed**, and the search box, preview copy and "Save Changes" were visibly sliced while every overflow-based number read clean. So it fails on `probeBleed`, keeping `probeLayout`'s per-element overflow as a second assertion minus a deliberately short `DELIBERATE_OVERHANG` (one entry, `token-alpha-shell`, whose `translateX(-50%)` bubble overhangs the rail by design) — and that second check is what caught `.evcc-chip-icon` resolving to 12.5px around a 20px glyph, every footer icon overflowing its own box and invisible because `overflow-x` is visible. It also **guards its own fixture**: the first version used `renderTab`, whose stub state supplies no theme data, so the editor body rendered empty, `probeLayout` reported a clean 388px shell and four cases passed having measured nothing — hence the assertions that the card entered the `mobile` viewport and that `scrollbox` and `tokenRows` are non-zero before any verdict is believed. The `720×344` case is landscape, added because every other case ran at height 900 and the short-viewport rules were therefore ungated by construction: the filter band cost a fixed 74px of a 116px pane on a real device while this suite stayed green. | everywhere |

`npm run test:harness` runs all of them (visual auto-skips off-CI). The i18n
strings + intake security gate are covered separately — see [i18n system](../../dev/frontend/i18n-system.md)
(`check:i18n` + the real-Chromium `scripts/sanitize-locale.test.mjs`).

---

## Running

```bash
# one-time setup
npm install
npx playwright install chromium

# all gates (visual skips locally)
npm run test:harness

# capture PNGs for eyeballing
npm run harness:shoot       # every tab, default bundle  -> harness/out/<bundle>/
npm run harness:gallery     # all-states galleries        -> harness/out/gallery/
npm run harness:preview     # theme exports in gallery/themes/ -> harness/out/preview/
npm run harness:cards       # the three standalone cards  -> docs/screenshots/card-*.png
npm run harness:readme      # the README panel shots      -> docs/screenshots/*.png

# the CVD separation matrix for any bundle
node harness/cvd/report.mjs            # default palette (fails — shows the problem)
node harness/cvd/report.mjs cvd-safe   # the shipped colorblind palette (passes)
```

`harness/out/` and `harness/dist/` are build artifacts (gitignored). Baselines
under `harness/tests/__screenshots__/` are committed.

---

## Hero shots — the standalone cards

```bash
npm run harness:cards
```

Renders the three standalone Lovelace cards and writes the committed hero shots.
Deterministic: the clock is frozen and animations zeroed by default (unlike the tab
shooters, where `--freeze` is opt-in), so re-running with nothing changed reproduces
the same bytes.

| Output | Shows |
|---|---|
| `docs/screenshots/card-room.png` | `eufy-room-card` — one room's cleaning-mode / suction / water / path / passes / edge-mopping chips with the saved values selected, plus Start |
| `docs/screenshots/card-dashboard.png` | `vacuum-agent-dashboard` — the vacuum header, all six rooms with two selected and one expanded to its settings, the saved-profile + app-scene launchers, Dock / Start |
| `docs/screenshots/card-profile.png` | `vacuum-agent-profile-card` — one saved routine's "Runs in this order" step manifest across two room groups, a charge-to-80% stop and a wait, plus Run |
| `harness/out/cards/` | the same three frames plus `_contact-sheet.png`, for reviewing them together |

Flags: `--bundle <name>` themes the cards from `harness/bundles/` exactly as it themes
the panel (they read the same `--evcc-*` tokens); `--scale` sets the device pixel ratio
(default 2); `--out <dir>` redirects the hero shots.

**This is a different mount path from everything above.** The tab shooters drive the
panel's *pure renderers* with a stub `state` accessor. The standalone cards can't be
driven that way — they are plain custom elements with `setConfig` + a `hass` setter,
and every value they show is read back out of `hass`. So `window.__evcc.mountCard()`
mounts the real element in the real document, against the stub hass in
`harness/fixtures/cards.js`, exactly as Lovelace does. What that fixture must supply
is the whole contract in `src/cards/_shared.js`:

- **room switches** — a `switch.*` entity is only a room if its attributes carry a
  matching `vacuum_entity_id` *and* a non-null `room_id`. Miss either and the card
  renders zero rooms.
- **the adapter option lists** — `clean_mode_options` / `fan_speed_options` /
  `water_level_options` / `clean_intensity_options`, carried on each switch. These
  are the chips. Omit them and the card still mounts, still looks structurally
  plausible, and every chip row is empty.
- **the two response-capable reads** — `get_dashboard_snapshot` and
  `get_saved_run_profiles`, answered by the fixture's canned payloads through a
  `callService(..., returnResponse=true)` stub.

Because a card that fails to mount looks like a small empty box — and passes any check
that only asserts a file exists — every shot is gated on what the live shadow tree
actually contains (chip count, active-chip count, room rows, manifest steps, rendered
height) **before** anything is written. A card that misses its floor is reported and
skipped, its previous PNG left untouched, and the run exits non-zero.

Two things the fixture does deliberately, worth knowing before editing it:

- **`clean_mode` appears in both spellings.** The room editor persists the display
  label `Vacuum and mop`; the adapter option value, the profile catalog and the
  framework use the token `vacuum_mop`. Kitchen holds the label and Office holds the
  token, so the shot exercises `canonicalCleanMode()` instead of the trivially-equal
  path — a token-only fixture would light the chip either way and prove nothing.
- **The dashboard card's map section is off**, via the card's own `show_map: false`
  config toggle (a real setting in its visual editor), not by understating the
  device's capability. The map body is a separately-served bundle
  (`/eufy_vacuum/frontend/eufy-vacuum-map.js`) that the harness has no route for.

---

## Panel shots — the README screenshots

```bash
npm run harness:readme
```

Renders the fifteen committed panel screenshots the README embeds — one full-tab
capture per view, at 920 CSS px and `deviceScaleFactor` 2, so each PNG lands ~1840px
wide. Deterministic on the same terms as the card shooter: the clock is frozen,
animations are zeroed, and no fixture derives from wall-clock or randomness, so
re-running with nothing changed reproduces the same bytes.

| Output | Shows |
|---|---|
| `rooms-cards.png` / `rooms-map.png` | the Rooms tab in both view modes — six room cards with learned ETAs and confidence, and the same six as selectable polygons on a floor plan |
| `maintenance.png` · `base-station.png` · `metrics.png` · `metrics-battery.png` · `learning-review.png` · `external-jobs.png` · `external-wizard-step[12].png` · `room-rules.png` · `setup.png` | one tab (or sub-tab, or modal step) each |
| `themes-presets.png` / `themes-palette.png` / `themes-tokens.png` | one view in three sub-states — the preset grid, the palette editor, the token editor |
| `harness/out/readme/` | the same frames plus `_contact-sheet.png`, for reviewing them together |

Flags: `--bundle <name>` themes the shots from `harness/bundles/`; `--width` / `--scale`
set the CSS width and device pixel ratio; `--only <id,id>` shoots a subset; `--dry-run`
writes only the review copies, leaving `docs/screenshots/` alone.

**Every shot is gated on its content, because the failure mode here is a screenshot
that looks fine.** `renderTab` with the default stub state renders the *empty* state:
`renderRoomsView` returns `.evcc-empty` the moment `getRoomsForActiveMap()` is falsy,
and the metrics, maintenance and review tabs each have their own "no data yet" branch.
Every one of those produces a PNG with the right chrome, the right active tab, the
right theme and nothing in it — and passes any check that asserts the file exists. So
each entry in `harness/fixtures/readme-shots.js` declares a floor, measured against the
live shadow tree **before** anything is written:

- **`selectors`** — minimum element counts for the things that *are* the view (six
  `.evcc-room-card`, four `.evcc-base-station-action-card`, three `.evcc-metrics-table`).
- **`text`** / **`notText`** — substrings that must, and must not, appear. `notText`
  exists because not every empty branch renders `.evcc-empty`: the battery tab prints
  "… — no single-bucket jobs yet" as ordinary table rows, so a fixture that named an
  attribute wrong produced a table that looked populated and said nothing.
- **`minHeight`**, zero `.evcc-empty` nodes, the claimed tab actually marked active,
  and no `undefined` / `NaN` / `[object Object]` in the rendered text.
- **overflow**, both axes. `<ha-card>` is `overflow: hidden`, so content the shell
  cannot fit is cropped out of the capture with no other symptom. Shots that declare a
  `height` are bounded panels whose view owns a scroll container, so for those only the
  horizontal axis is checked.

A shot that misses its floor is reported and skipped, its previous PNG left untouched,
and the run exits non-zero.

Three things about the fixtures, worth knowing before editing them:

- **Room names are synthetic, and that is the point.** These are published on a public
  repo, so every shot draws from one neutral list — Kitchen / Living Room / Bedroom /
  Office / Bathroom / Hallway — and the gate asserts those names are present, so a
  fixture that drifted to some other source of room names fails rather than ships. Same
  for entity ids, map names and file paths. The single real-home shot in
  `docs/screenshots` is `floor-texture-map.png`, kept deliberately because it shows no
  names.
- **The map backdrop is drawn, not photographed.** A real install serves the plan from
  Home Assistant; headless there is no such route. `readme-shots.js` emits an inline SVG
  data URI whose rooms are the same percent-coordinate polygons the segment overlay
  uses, square because `.evcc-map-container` is `aspect-ratio: 1` and
  `.evcc-map-image` is `object-fit: contain` — any other ratio letterboxes and the
  polygons drift off the walls.
- **Seven shots reuse the all-states gallery fixtures** rather than carrying a second
  copy that could drift from them. Where such a shot needs one accessor changed, it
  declares an `overlay` instead of editing the gallery entry, whose render is a
  committed visual baseline.

Two of the fifteen are driven by a **real `VacuumCardState`**, via the `real` layer in
`makeStubState` (resolution order: overrides → header essentials → real state →
recording null-object). The Themes tab reads `_ensureThemeState()` and
`resolvedTheme()`, which are an implementation — a mutable sub-tab/draft/facet object,
and several hundred resolved token values seeded from the room-fill palette and the
floor-texture registry. A hand-written stand-in for either would be a transcript that
drifts from the thing it transcribes, so the fixture builds the real object and seeds it
with the shipped library from `gallery/themes/`.

---

## Visual baselines — the Docker workflow

Visual regression only works if baselines are generated in the **same**
environment that gates them. That environment is the pinned image
`mcr.microsoft.com/playwright:v1.60.0-noble` — the same one CI uses. Run it via
PowerShell (the Bash tool mangles `--workdir`):

```powershell
# regenerate baselines after an INTENDED visual change
docker run --rm `
  -v "${PWD}:/work" -v evcc_harness_nm:/work/node_modules -w /work `
  mcr.microsoft.com/playwright:v1.60.0-noble `
  bash -lc "npm ci && node harness/build.mjs && VISUAL=1 npx playwright test -c harness/playwright.config.mjs visual --update-snapshots"
```

Drop `--update-snapshots` to **verify** against the committed baselines instead
(this is exactly what CI does). The `-v evcc_harness_nm:/work/node_modules`
anonymous-ish named volume keeps the container's Linux dependency binaries (esbuild,
Chromium) from clobbering the host's, and is reused across runs so only the first
pays `npm ci`.

To see what an edit changed: run **without** `--update-snapshots` first — the
failing screenshots are the blast radius — then re-run with it to accept.

---

## CI

| Workflow | Trigger | Does |
|---|---|---|
| `.github/workflows/card-visual.yml` | PR (any branch) or push **to `master`** touching `src/**`, `harness/**`, the shipped `locales/**`, the shipped `animal-svg/animals/**`, `package.json`, `package-lock.json`, or the workflow file | runs **every spec** in `harness/tests/` in the pinned image — not `visual` + `device-theme`, which is what this row used to say and what the workflow used to do: three named filters matched three of the then-seventeen spec files, and `smoke.spec.mjs` sat red for eight commits unnoticed. Uploads the diff report on failure |
| `.github/workflows/node-tests.yml` | PR or push **to `master`** touching `scripts/**`, `src/theme-tags/**`, `harness/lib/**`, the animal-svg frontend, gallery animals, or `package.json` | `node --test scripts/*.test.mjs harness/lib/*.test.mjs` in the **pinned Playwright image** — covers the Chromium-driven sanitiser gates (animal SVG **and** the locale intake `sanitize-locale.test.mjs`), the submission/PR-gate cores, and the gallery-HTML builder |
| `.github/workflows/theme-intake.yml` | `workflow_dispatch`, or push/PR to `gallery/themes/*.json`, `docs/**`, `mkdocs.yml`, or `harness/**` (push also on the workflow file) | four jobs (gallery / docs / publish / deploy): renders each theme export through the ingest gate **and** builds the MkDocs docs site (`mkdocs build --strict`); uploads PNG + docs artifacts (PR/dispatch) and **on push to master publishes both to the one GitHub Pages site — gallery at `/`, docs at `/docs`** — one-time: enable Pages → *GitHub Actions* source |
| `.github/workflows/theme-submission.yml` | a `theme-submission`-labelled issue is opened | validates a pasted export, renders its preview, and opens a reviewable PR with the preview inline ([frontend/render-harness §8](../../dev/frontend/render-harness.md#8-theme-submission-issue--pr)) — not a gate, no spec; one-time: a `theme-submission` label + "Allow Actions to create PRs" |

Both run in the pinned image, so local-Docker and CI agree byte-for-byte. They
require `package-lock.json` to be committed (for `npm ci`).

⚠ **A path filter can disarm a gate for exactly the change it guards.**
`gallery-completeness.spec.mjs` holds the harness's `AnimalSVG` stub to the shipped
`animal-svg/animals/` directory — so an animals-only commit is the one change that
gate exists to catch, and until 2026-12-28 it was the one change that could not
trigger it. `46378b0d` added a second fox and left the stub listing seven; the red
surfaced days later off an unrelated `harness/` edit. Both this and the `locales/**`
line above are the same correction: **if a spec reads a shipped directory, that
directory belongs in the trigger list**, even when the spec lives somewhere else.

`tests.yml` is the separate Python (pytest) gate. The Node test suites have their
own workflow, `node-tests.yml` (above): it runs **every** `scripts/*.test.mjs`
plus `harness/lib/*.test.mjs` in the pinned Playwright image — the
security-critical intake **sanitiser gates** (animal SVG via DOMPurify, and the
locale intake `sanitize-locale.test.mjs`) drive real Chromium, alongside the
gallery-submission bot core (`scripts/process-submission.mjs`) and the
gallery-HTML builder.

---

## Calibration knobs

Three values are spec, not defaults — tune them deliberately:

| Knob | Where | Current | Notes |
|---|---|---|---|
| diff threshold + budget | `harness/playwright.config.mjs` | `threshold 0.1`, `maxDiffPixels 60` | **absolute** pixel budget, not a ratio — a ratio hides small colored-region changes in a tall image |
| CVD pass criterion | `harness/cvd/report.mjs` (`FLOOR`) | ΔE2000 ≥ 15, 10 pairs × 3 sims | fix the palette, not the floor |
| fixture content | `harness/fixtures/gallery.js` | all colored branches per tab | a new state-token must get a gallery row or the completeness gate fails |
| card content floors | `harness/shoot-cards.mjs` (`GATES`) | per-card chip / room / step / height minima | raise them when a card gains a section; a floor low enough to cover all three cards catches none of them |
| panel-shot content floors | `harness/fixtures/readme-shots.js` (`gate`) | per-shot selector counts / required + forbidden text / height | each shot's floor lives next to its fixture; raise it when the tab gains a section, and check it still *fails* on an emptied fixture |

---

## Gotchas

- **Node can't import `src/*.js` directly.** Those are ESM-syntax `.js` files in a
  package with no `"type": "module"`, so Node reads them as CommonJS. They're only
  ever consumed by esbuild. Test code reaches src **through the bundle**
  (`window.__evcc.*`), never by importing it. The `harness/cvd/*.mjs` and
  `harness/bundles/*.mjs` files *are* `.mjs`, so those import fine Node-side.
- **Animations are frozen** in the harness (`freeze` flag + Playwright
  `animations: 'disabled'`) so the pulse/progress animations don't make diffs
  flaky.
- **The visual gate is structural.** It catches layout / z-index / missing-element
  regressions. Subtle small-region color changes are the **CVD gate's** job — a
  whole-image pixel budget intentionally won't flag them.
- **Everything renders from `src/`, never from the shipped bundle.**
  `harness/build.mjs` bundles the mount entry — panel *and* standalone cards — out of
  `src/`. Pointing any of it at `custom_components/eufy_vacuum/frontend/*.js` would
  render whatever was last deployed (that bundle only changes on
  `npm run build:deploy`) while every check stayed green.
- **A predicate that isn't declared on the stub renders its TRUE branch** — in
  every shot at once. See below.
- **Don't sweep the harness into an `eufy_vacuum` release.** `harness/`,
  `.github/workflows/*`, `gallery/`, and the `package.json` devDeps are tooling;
  only `src/`, `custom_components/`, and `tests/` ship.

### A predicate must not fall through to the stub's null-object

`makeStubState` answers any accessor a fixture did not declare with a recording
null-object: callable, indexable, coercible — and **truthy**. That is a sane default
for *“give me a value”* and exactly backwards for *“is this true?”*, so every
`if (state.somePredicate())` in a renderer takes the true branch, in every fixture,
silently.

It has cost coverage twice, in opposite directions:

| accessor | absorbed as | what the shots then showed |
|---|---|---|
| `isBrandDefaultSetting` | `true` | the card believed every per-room setting was at its brand default and **hid** the suction, path and water chips — three accepted baselines stopped covering any setting chip at all |
| `canVacThenMop` | `true` | the **Add vacuum, then mop** chip **appeared** in the run-profiles shot whether or not the fixture asked for it |

The second is the worse one, and the reason this is a gotcha rather than a
footnote: the chip would have gone on rendering with its capability gate
*deleted*. **A shot that renders an element unconditionally is not covering that
element** — it is a baseline that cannot go red for the thing it appears to watch.

So: declare predicates in `essentials` (in `harness/fixtures/stub-state.js`) with the
honest production answer for a flat fixture — which is `false` for both of these,
because a fixture room has no brand behind it and declares no clean modes — and let a
fixture that wants the true branch **opt in by name**, the way the run-profiles gallery
entry does with `canVacThenMop: () => true`. `harness/lib/stub-state-predicates.test.mjs`
(`SSP-*`) is what keeps that true; its `[SSP-4]` deliberately pins that *undeclared*
accessors still absorb truthy, so the gate cannot be passing merely because the stub
went false for everything.

Both were found the same way — **a committed screenshot changing size** — and neither
had a test until afterwards. If a baseline moves by a row's height after a change that
added a conditional, suspect this before repinning.

### Escaping state is invisible in the source, and that is the real hazard

`translate()` returns text that is ALREADY HTML-escaped (Trust Model B). Backend
strings and user-controlled names are RAW. Both flow through variables with
names like `attentionSummary`, and nothing at the sink can tell them apart:

```js
// SAFE — the trust decision is made where the value ORIGINATES
const summary = haveCount
  ? this.t("maintenance.attention_summary", { count })   // already escaped
  : this.escapeHtml(upkeep.attention_summary ?? "");      // untrusted -> escape here

// UNSAFE — one escape at the sink cannot serve both branches
const summary = haveCount ? this.t(...) : upkeep.attention_summary;
html += `<div>${this.escapeHtml(summary)}</div>`;         // double-escapes branch 1
```

Escaping at the sink double-escapes the translated branch (the user reads
`d&#39;entretien`) and removing it un-escapes the untrusted branch (an XSS
regression). Both were live in this file simultaneously, and the second was
introduced WHILE fixing the first — the entity gate went green on a change that
had quietly removed the protection.

So: **decide trust at the branch, never at the sink.** Where a variable can hold
either kind, say so in its name.

Neither direction is fully gated. `i18n-escaping.spec.mjs` catches
double-escaping; nothing yet asserts that a backend-sourced string reaching an
innerHTML sink was escaped. That gap is known, not covered.
