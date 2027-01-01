# Release checklist

Cutting a release = bump the version, land it on `master`, tag it, and publish a
GitHub release. It reads the version from `custom_components/eufy_vacuum/manifest.json`.

**`hacs.json` sets `zip_release` + `filename`, so HACS installs the
`eufy_vacuum.zip` release ASSET — not the directory contents of the tag.** A
release published without that asset cannot be installed at all, so the tag alone
is not a release. The asset is built and attached by the `release assets`
workflow; §5 is where you confirm it actually arrived.

> `scripts\deploy-live.ps1` hand-copies the working tree to the live HA for
> **test iteration** — that is *not* a release. A release is the tag + GitHub
> release below.

## 1. Pre-flight (on the release branch, before merge)

- [ ] Backend tests green — `scripts\test.bat --no-cov` (Docker; pytest-homeassistant needs Linux).
- [ ] i18n contract green — `npm run check:i18n` (key parity, placeholders, plurals, escape, draft-gate).
- [ ] Docs build clean — `python -m mkdocs build --strict` (the link gate).
- [ ] Card + reference rebuilt — `npm run build:deploy` regenerates the served bundle
      (`custom_components/eufy_vacuum/frontend/eufy-vacuum-command-center.js`) and
      `…/locales/en.reference.jsonc`. **Commit them** so the served bundle matches `src/`.
- [ ] CI green on the PR — `tests`, `node-test`, `Validate` (hassfest + HACS), `card visual regression`, `docs`.

## 2. Version + changelog

- [ ] Bump `custom_components/eufy_vacuum/manifest.json` → `"version": "X.Y.Z"`. **This is the only
      version HACS reads** — the npm `package.json` version is unrelated and stays as-is. It must
      equal the tag without the leading `v`; the release workflow fails the release if it does not.
      Cutting a stable tag off a tree whose manifest still says `-beta` is the specific mistake
      that guard exists for.
- [ ] `CHANGELOG.md` — add the `## [X.Y.Z] - YYYY-MM-DD` section (dated) directly under the
      preamble. This changelog carries no `[Unreleased]` section between releases; no release
      since 2.2.4 has, and the section is written at release time from the audited notes.
- [ ] Commit: `release: vX.Y.Z`.

## 3. Readiness audit — BEFORE the tag, every release

§1 asks *did the machinery run*. This asks *is what we are about to tell users true*, and it
is the step most likely to be skipped and least safe to skip. **Size is not an exemption, and
"this one is small" is the tell rather than the reason** (ruled 2026-10-09, after 2.2.5 looked
like three commits of tidy-up and the audit found an unbumped manifest plus two defects).

**It runs again if the release grows after the version commit.** On 2.7.1 the version commit
landed and then a whole further day of work went in — *"the tag has to wait we changed a lot
the audit runs again"* — and that second pass found a real code defect. The trigger is the
range changing, not the calendar.

**What it actually catches is freshly authored work, which is why a solo re-read cannot
replace it.** The pattern is not "the audit finds old bugs": on most releases every held
finding was authored hours or minutes earlier, by the same person writing the notes. On 2.2.5
the blocker was a change already committed, pushed, deployed to the live box and described as
safe — stripping mop fields from the room profiles to satisfy a contract test, which would
have dropped `water_level` and `clean_mode` from every stored room on every mopless Roborock.
The repo said so in two places and one of them had been read that same day.

- [ ] Enumerate the range first — `git log --oneline v<last>..HEAD`. The commit count is what
      tells you whether the draft notes could plausibly cover it.
- [ ] Run the **five dimensions** below in parallel, one read-only agent each, structured findings.
- [ ] Check dimension 4 against **both** i18n surfaces — they are not the same set, and
      `check-i18n.mjs` only covers one of them.
- [ ] **Triage: raise → adversarially verify each finding → drop the false positives → apply
      what holds.** The refutation rate is high and that is the point — typical passes run 13
      raised / 8 refuted, 33 / 2, 25 confirmed / 6 refuted. A dimension that reports everything
      as a problem is a broken dimension. Two dimensions *disagreeing* is useful signal: on
      2.6.0 a disagreement over a label fallback was settled by reachability, because the
      changed branch sat behind an early return and could not render. A finding may be
      **declined** on judgement — record the decline and the reason rather than dropping it
      silently.

### The five dimensions

| # | Dimension | What it does |
|---|---|---|
| 1 | **notes-accuracy** | Adversarially verify **every** claim in the draft notes against the code. Default to refuted when uncertain. |
| 2 | **notes-completeness** | A completeness critic over the whole range: user-facing changes missing from the notes. |
| 3 | **shipping-hygiene** | Debug logging, secrets, WIP markers, hardcoded paths — in the **added** diff only. |
| 4 | **i18n-parity** | `npm run check:i18n`, then confirm every new key exists in every pack, on both surfaces below. |
| 5 | **version-consistency** | Find every version-shaped string; decide what must bump and what must stay. |

### Dimension 4 has two surfaces, and they are not the same set

**Count the packs, never quote a number** — this said "7 locales" until there were 18, and a
stale figure in the prompt anchors the agent so it grades against the wrong denominator.

- **Card packs** — `custom_components/eufy_vacuum/frontend/locales/*.json`, excluding
  `index.json`. English is the *source*, `src/i18n/en.js`, and is not a pack. It is **not**
  `src/i18n/`, which holds only `en.js` and machinery since the debundle.
- **HA-side** — `custom_components/eufy_vacuum/translations/*.json`, including `en.json`.
  **`check-i18n.mjs` does not cover these**, and a new `translation_key` needs all of them
  updated by hand.

### Dimension 5: only one version file is a release version

`custom_components/eufy_vacuum/manifest.json` → `version`, per §2. Everything else is
independent and must **not** be touched: `package.json` is the card build, `hacs.json`'s
`homeassistant` is the HA floor, `adapters/eufy/const.py`'s `VERSION` is dead, and the
config-flow / storage / gallery schema versions are their own thing.

### Harness gotchas — each of these cost a cycle

1. **Get the draft notes to the agents as a FILE they Read** (path in the prompt), and have
   each one report the character count it saw. Passing the notes through a workflow `args`
   object arrived as literal `undefined`, so two dimensions graded a blank notes block and
   returned false-positive "feature MISSING" blockers. The char count turns a silent failure
   into a visible one; on 2.5.0 all five agents reported the same 3,779.
2. **Write the workflow script LF-only** (`open(..., newline="")`). Python's default text-mode
   write on Windows emits CRLF and the permission handler then refuses the call: *"script
   contains control characters that would be hidden in the approval dialog"*. A text-mode scan
   for control characters will **not** find them — it translates CRLF back to LF on read and
   reports zero. Scan the bytes.
3. **Do not build the script with a bash heredoc.** The JS is full of backticks, `${…}` and
   quotes; an unquoted heredoc expands them and a quoted one still failed with "unexpected
   EOF". Write it with a file-writing tool and run it.

### Two gaps the audit is the only thing standing in front of

Neither is enforced by CI, so nothing else will catch them:

- **No workflow references `build:deploy` or `build-card`**, so a release can ship a bundle
  that does not match `src/` — the card equivalent of `check_generated_docs`, still missing.
  §1 covers running it; the thing to know is that `npm run build` alone proves **nothing**: it
  writes to `dist/`, and only `--deploy` writes the tracked bundle, so `git status` is clean
  afterwards regardless. Both `eufy-vacuum-command-center.js` and `eufy-vacuum-map.js` carry
  the shared renderers, so one renderer edit moves two bundles — the map bundle moving is not
  evidence of unrelated drift.
- **`npm run check:i18n -- --strict-coverage` is not run by CI.** The permissive run gates the
  push and goes green while the strict mode — the one `docs/dev/frontend/i18n-system.md` names
  as the release gate — can sit red. It was red at 47 on 2.7.1 and had been since at least
  2.7.0.

### Why this step is not optional

**Sixteen consecutive releases, 2.2.4 → 2.8.1, where the audit caught work that had just been
authored.** `v1.6.0` was the original pass and sits outside the streak: the every-release
ruling came at 2.2.5, and the releases between 1.6.0 and 2.2.4 had no audit at all.

**Re-derive this count, never carry it forward** — it has rotted twice by being remembered
instead of measured. Derive it from `git tag --sort=-v:refname` plus the commit bodies in each
range, and **not from the release commit alone**: 2.3.0's is bare and its CHANGELOG never
mentions an audit, while 2.4.0's actively reads the wrong way ("four blockers, all
shipped-and-green at the time" sounds pre-existing). The range commits are what settle it.

| # | Tag | What the audit caught that was freshly authored |
|---|---|---|
| 1 | v2.2.4 | 2 of 3 blockers, plus a code defect: five built-in profiles writing a vocabulary the release had just replaced — the headline feature would have rendered blank |
| 2 | v2.2.5 | A change already committed, pushed, deployed and described as safe |
| 3 | v2.3.0 | The Add-room button shipped inside that very range could not work; a second pass then caught a third layer |
| 4 | v2.4.0 | Four blockers; one falsified a measurement stated a commit earlier |
| 5 | v2.4.1 | Nine false claims a commit wrote about its own fix, plus a smoke assertion structurally incapable of failing |
| 6 | v2.5.0 | A 2026.8+ registry method called bare against the 2025.6.0 floor — green suite, deployed, wrong for every older core |
| 7 | v2.5.1 | The release notes, four times (18 raised, 14 held) |
| 8 | v2.5.2 | A changelog sentence refuted, and the refutation surfaced a real second code defect |
| 9 | v2.5.3 | 20 of 37 held, then 12 of the 13 the per-dimension cap had left unverified |
| 10 | v2.5.4 | Every held finding but one was drift in the draft notes, authored hours earlier |
| 11 | v2.6.0 | 4 held, all four in the draft notes — the first release where the code came back clean |
| 12 | v2.6.1 | Seven documentation corrections; the first two would have shipped false documentation, including a services reference stating the inverse of the shipped refusal behaviour |
| 13 | v2.7.0 | 33 findings, 31 held, 0 blockers — every held finding in the draft notes, all authored minutes earlier |
| 14 | v2.7.1 | 25 confirmed / 6 refuted, including a real code defect that shipped that day: `theme_vars` refused underscores in a token name, so a user-authored material called `oak_wide` had editor controls no theme entry could name |
| 15 | v2.8.0 | A real code defect in work authored that day: a run refused at the read-back left the settings the device HAD accepted sitting on the robot — the apply writes every axis before reading any back, and the refusal aborts the start, so the job-finished restore never armed. The zone path had always restored-then-raised; the room path was the shorter copy. Plus eight notes corrections, including a module count neither re-derivation could reproduce. A SECOND PASS was required and earned its place: the range grew by seven commits — four community-form themes, an animal, and two fixes of mine. It found no wrong claim but six more corrections, the sharpest being a provenance claim ("came in through the community submission forms") that would have read to users as outside contributions when all six envelopes are authored in-house, and a profile-overwrite sentence stated universally when the code only preserves the two sequences a flat queue cannot spell |
| 16 | v2.8.1 | A hardware claim authored that day, refuted: the carpet leg was ordered last on the stated rationale that a station-equipped machine washes and dries the pad first, and that rationale had already reached the release notes, a docstring and the invariants doc. Nothing waits on the station — `_PHASE_SETTLE_SECONDS = 10` (45 only when the next room IS the dock room), no code reads `self_wash_base_status` as a gate, and a real drying cycle runs for hours. Two important notes defects with it: a Learning Review fix sat under **Fixed** when the diff touched no learning file and `global_settings` appears nowhere in `learning/` or `listeners/`, and the panel's new carpet note was described as matching the split when its mop predicate is run-level and the split is per-phase. Also held: the notes never said the fix reaches Dreame alone — it is the only brand declaring `dispatch.global_settings` (`adapters/dreame/adapter.py:408`), so the scope line was added before publishing. The second pass earned its place again: it confirmed both corrections and is what found the hardware claim |

Rows 12 and 13 close a gap the 2.7.1 release commit left open: it stated the streak as a floor
of eleven because those two had shipped after the record was written and their outcomes were
unverified. They are verified here — 2.6.1 from `73fd8ce9`, 2.7.0 from `f331d640`'s own body,
which numbers itself the thirteenth.

## 4. Merge + tag

- [ ] Merge the PR to `master` (keep the rebuilt-bundle / reference commit in the merge).
- [ ] Tag from `master`: `git tag vX.Y.Z && git push origin vX.Y.Z`.

## 5. Publish the GitHub release

- [ ] `gh release create vX.Y.Z --title "vX.Y.Z — <headline>" --notes-file <notes>`
      (or via the GitHub UI from the tag). Use the CHANGELOG section as the notes.
- [ ] **Every link in the notes must be an ABSOLUTE URL.** A relative link is correct in
      `CHANGELOG.md` — GitHub resolves it from the repo root — and broken the moment the
      same text becomes a release body, in *both* places users read it: on the release page
      it resolves against `/releases/tag/vX.Y.Z`, and in the **Marketplace/HACS panel it
      resolves against the user's own Home Assistant origin**, e.g.
      `http://homeassistant.local:8123/docs/...`. Nothing warns you; the link just 404s for
      everyone but you. Prefer a tag-pinned blob URL
      (`https://github.com/kingchddg901/Vacuum_Agent/blob/vX.Y.Z/docs/…`) so the notes keep
      pointing at the docs *as of that release*. Check before publishing with:

      ```
      grep -oE '\]\([^)]+\)' <notes> | grep -v http
      ```

      Silence is the pass. Caught in 2.7.0 *after* publishing, by the maintainer looking at
      the store page — the one surface where the breakage is most visible and least
      expected.
- [ ] **Pre-release?** Pass `--prerelease` (or tick *Set as a pre-release*) for any version with
      a `-beta`/`-rc` suffix. Without the flag it becomes *latest* for every HACS default-store
      user. The workflow now refuses to publish assets if the suffix and the flag disagree.
- [ ] The **`release assets`** workflow (`.github/workflows/release.yml`) must finish green. It
      asserts `manifest.json` matches the tag, then attaches:
      - **`eufy_vacuum.zip` — the install payload.** Confirm it is under **Assets**. If it is
        missing, nobody can install or update to this release; fix the workflow and re-run it
        rather than leaving the release published.
      - `en.reference.jsonc`, so translators can download the key reference.

## 6. Post-release

- [ ] The store offers the new version (a few minutes; users get the update banner). Spot-check a
      cold **Marketplace** install for a notable release — that exercises the zip asset, which is
      the only path real users take. On cores below 2026.11 the same store is HACS; on 2026.11+
      HACS cannot be installed, so a cold install there has to be done through the Marketplace.
- [ ] If the release adds languages or notable card UI, mention it in the
      [translate discussion](https://github.com/kingchddg901/Vacuum_Agent/discussions/25).

## Gotchas

- **The gates are branch-filtered, not PR-only.** `Tests` and `Validate` (hassfest + HACS) both
  trigger on `push: branches: [master]` as well as on `pull_request` (`tests.yml` / `validate.yml`
  lines 3-7), so a direct push to `master` — which is how this project releases — runs them. What
  bypasses them is pushing to a NON-master branch without opening a PR. `card visual regression` is
  additionally **path**-filtered (`src/**`, `harness/**`, `package.json`, `package-lock.json`), so a
  backend-only or docs-only release correctly shows it ABSENT from `gh run list` rather than
  pending — added is not run, and a missing path-filtered check is not a failure.
- HACS reads `manifest.json` `version` + `hacs.json` (`name`, `homeassistant` minimum). It does
  **not** read `package.json`.
- Card visual-regression baselines are generated in the pinned Playwright image; if a real UI
  change trips them, re-bless from the CI artifact (see `docs/dev/27-render-harness/`), don't
  hand-edit PNGs.
