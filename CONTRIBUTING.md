# Contributing

Pull requests are welcome — including whole new brand adapters. This file is the short
version of how not to get caught out; the long versions live under
[`docs/`](https://kingchddg901.github.io/Vacuum_Agent/) and are linked from each section.

**On AI assistance:** this project is written with heavy AI help and has never pretended
otherwise, so a PR written that way is welcome on exactly the same terms as any other. One
practical note, because it is the difference between a smooth review and a slow one: an
assistant cannot infer the rules below from the code alone, and will confidently produce
work that violates them. Point it at this file and at the docs each section links. The
[§ Tests must be able to fail](#tests-must-be-able-to-fail) rule in particular is one that
no amount of reading the source will suggest on its own.

---

## Read the docs before you scope anything

This is the one that costs the most time when it is skipped. The render pipeline, map-data
shapes, id mappings, adapter contracts, the storage model and the card architecture are all
already documented. Every developer doc is reachable from
[`docs/dev/README.md`](docs/dev/README.md) — a gate (`scripts/check_docs_index.py`)
enforces that, so the index is never the stale part.

Start there, or run `grep -ril "<term>" docs/` before you open code. Frame your change as a
delta against what is written, and please do not raise a feasibility concern before
checking that no doc already answers it.

Two real examples of what re-deriving from code instead costs: the VA-render payload ships
`room_names` = `{rid: name}` (documented in
[`docs/dev/design/shipped/map-state-source.md`](docs/dev/design/shipped/map-state-source.md)),
and the room editor is a body-level modal bound in `bindModalHostEvents`, not in the shadow
root (documented in
[`docs/dev/frontend/event-binding-and-modal-host.md`](docs/dev/frontend/event-binding-and-modal-host.md)).
Both were worked out the hard way from source, by someone who had written the doc.

## The core is brand-agnostic

**Core owns KEYS, never a brand's WORDS.** No `if brand == "roborock"` in shared code, and
no brand name in a core identifier. A fallback that yields a brand word is itself the bug.

When a brand needs behaviour the core does not have, the answer is almost always to
*declare* something rather than branch on it. `adapters/config_schema.py` says this at the
point where it bites:

> Declaring the shape is the extension point; branching on a brand name is not.

Adding a value to a declared enum, and documenting it there, is the supported way through.
See the [porting guide](https://kingchddg901.github.io/Vacuum_Agent/docs/contributing/porting-guide/)
for the full adapter workflow, including sample dispatch configs for four brands.

## Tests must be able to fail

Every test here names the input that makes it red — grep `RED INPUT` and you will find it
in 36 files. A test that cannot fail is worse than no test, because silence does not read
as "uncovered", it reads as "covered".

So: **prove it bites.** Break the thing on purpose, watch your new test go red, put it
back. If you cannot name an input that reddens it, say so in the PR — that is useful
information, not a failing grade. Several guards in this repo were found to be dead
exactly this way, including one whose regex had silently collapsed and matched nothing.

A matching rule: a *new test file* must be mentioned somewhere under `docs/testing/` in the
same commit, and a gate enforces it.

## What CI actually runs

`npm test` is not the whole story. The JS side is **two** commands and the first is not
under `src/`:

```bash
node --test scripts/*.test.mjs harness/lib/*.test.mjs
npm run test:units
```

Use the npm script for the second one. It quotes `"src/**/*.test.mjs"` so *node* expands it
recursively; unquoted in bash, `**` matches one level only and silently drops the
top-level files.

The rest:

```bash
npm run check:styles        # no un-tokenised colours, every --evcc-* resolves
npm run check:i18n          # key parity, placeholders, plurals
python -m mkdocs build --strict
npx playwright test -c harness/playwright.config.mjs
scripts\test.bat --no-cov   # Python, Docker — needs Linux
```

If you touched a test file or anything under `docs/`, these two run in CI and are worth
running first — both are stdlib-only and sub-second:

```bash
python scripts/check_test_doc_counts.py   # every Cases number matches its file, and
                                          # every test file is described somewhere
python scripts/check_doc_tables.py        # every pipe row still renders as a table row
```

Add a test, and the first one goes red until the relevant table in `docs/testing/` names
it. That is the whole ask — a row with the file, its case count, and what it guards. If
the file registers its cases some other way (a loop, a `describe` block, `test.each`) the
`^test(` count would be wrong, so describe it in prose instead; the gate accepts a mention
and will not attach a false number to it.

**A text change can be a visual change.** `card-visual.yml` renders every tab and gallery
against committed baselines on any push touching `src/**`, so re-wording a string can fail
it. Regenerate baselines only after confirming the diffs are intended, in the pinned Docker
image, never on the host — see
[building and testing](https://kingchddg901.github.io/Vacuum_Agent/docs/contributing/building-and-testing/).

## Things that are generated, not edited

Editing these by hand is always wrong; a gate will catch most of them.

| Generated | Regenerate with |
|---|---|
| `custom_components/eufy_vacuum/frontend/*.js` | `npm run build:deploy` |
| `locales/en.reference.jsonc` | `npm run build:locale-reference` |
| `docs/dev/reference/THEME_TOKEN_*.md` | `node scripts/gen-theme-token-docs.mjs` |
| `docs/dev/reference/ADAPTER-CONFIG.generated.md` | `python scripts/gen_adapter_config_docs.py` |

The built frontend bundles **are** committed, so your PR should include them, rebuilt.

## Every user-facing string goes through i18n

At creation, not later. English lives in `src/i18n/en.js`; `npm run check:i18n` gates it.
British spelling for user-facing prose (`colour`, `grey`, `centre`) — with two deliberate
exceptions: *artifact* is the rendering term of art, and CSS type strings stay American
(`color`). Translations are data, not code: see
[translating](https://kingchddg901.github.io/Vacuum_Agent/docs/contributing/translating/).

## Values that exist in more than one place

Some constants genuinely cannot be shared — across the Python/JavaScript boundary, or
across a bundle boundary. Those are tracked in
[`docs/dev/00c-replicas.md`](docs/dev/00c-replicas.md) with an anchor, so a change to one
copy is visible to the others. If you add such a pair, register it; `python
scripts/doc_anchor.py --check` enforces that anchors declared in source have an entry.

## Opening a pull request

- Target `master`.
- Say what the change is for, and what you measured rather than assumed. "Tested on my own
  hardware" is worth more here than any amount of reasoning — several fixes in this repo
  exist because a contributor had a device nobody else did.
- Run the gates above first. If one is red for a reason you believe is unrelated, say so
  explicitly rather than leaving it.
- A change touching a persisted key, a new service, or existing user data is worth flagging
  in the PR body — those get a closer read.

Questions are fine before code: open an issue, or start in
[discussions](https://github.com/kingchddg901/Vacuum_Agent/discussions).
