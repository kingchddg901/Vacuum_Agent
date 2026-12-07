#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Every Cases number in docs/testing/ still matches the file it describes.

WHY THIS IS A CI GATE AND NOT A DOC-COMMIT RULE, by the same reasoning tests.yml already
states for check_generated_docs.py: a Cases number goes stale because someone ADDED A TEST
-- a code change, in a different file from the doc -- and correcting it carries no
editorial judgement at all. The author of the test has no reason to look at the table, and
nothing told them to.

MEASURED 2026-12-07, the run that prompted this: 18 of the table's rows were wrong, and
most had been wrong for a long time. `progress-and-format.test.mjs` was documented as 6
cases and held 12. `steps-order.test.mjs` said 20 and held 26. The suite line said 1,418
and the suite was 1,419. Nothing could see any of it, because the only thing that reads
those numbers is a person comparing them by hand.

WHAT THIS MEASURES, precisely, so nobody reads more into a green run: the count of lines
matching `^test(` in each file named by a table row. That is the same rule the table has
always used, and when this gate was written it agreed exactly with what `npm run
test:units` reports (1,419 across 155 files). It is NOT a claim that the suite passes, and
a file that registers cases some other way -- a loop, a describe block, test.each -- would
be counted wrong by BOTH the doc and this gate, identically and silently. If that ever
starts happening, this gate is the wrong instrument and should be replaced by one that
reads the runner's own summary.

SECOND QUESTION, PROMOTED 2026-12-07: every test file in scope is DESCRIBED somewhere.
This shipped as an advisory note because 30 files had no mention, and a gate that is red
on arrival teaches nothing. Those 30 were written up the same day and the set reached
zero, so coverage of the roster is now a hard failure — see the comment at the check.

Dependency-free: it reads files and nothing else, so it rides in the docs job without
npm ci or pip, exactly like check_doc_citations.py.

It is NOT a check that the tables RENDER. A row moved to the wrong side of a blank line
still matches ROW and still agrees with its file, so this gate stays green over a table
markdown has already stopped reading as a table. That is check_doc_tables.py's question,
and two of those breaks were live when this one was written.

Exit 0 clean, 1 on any mismatch, any row naming a file that does not exist, or any test
file in scope that no doc mentions.
"""
from __future__ import annotations

import io
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs" / "testing"

# | `name.test.mjs` | 12 | prose… |
# THE SLASH IS LOAD-BEARING. Without it this skipped all 18 path-prefixed rows --
# 13% of the table -- and still printed "clean", which is the exact shape of a gate
# passing over a set it never looked at. The table uses a prefix precisely where a
# bare basename WOULD be ambiguous (two setup-reconciliation.test.mjs, two
# setup-adopt-room.test.mjs), so the rows it missed were the ones needing it most.
ROW = re.compile(r"^\|\s*`([A-Za-z0-9._/-]+\.(?:test|spec)\.mjs)`\s*\|\s*(\d+)\s*\|", re.M)
SUITE = re.compile(r"\*\*([\d,]+) cases across ([\d,]+) files\*\*")

# Any backticked file name ANYWHERE in the prose, not only at the head of a table row.
# This is what answers "is this file described somewhere", and it is deliberately the
# same character class as ROW so the two halves of this gate cannot disagree about what
# a name looks like.
TOKEN = re.compile(r"`([A-Za-z0-9._/-]+\.(?:test|spec)\.mjs)`")

SEARCH_GLOBS = (
    "src/**/*.test.mjs",
    "harness/**/*.spec.mjs",
    "harness/lib/*.test.mjs",
    "scripts/*.test.mjs",
)


def test_files() -> dict[str, tuple[int, str]]:
    """basename -> (case count, repo-relative path)."""
    found: dict[str, tuple[int, str]] = {}
    for glob in SEARCH_GLOBS:
        for p in ROOT.glob(glob):
            # __screenshots__ holds a DIRECTORY named like a spec (Playwright's snapshot
            # folder), so this is a real entry that is not a file -- not defensive noise.
            if not p.is_file() or "node_modules" in p.as_posix() or "__screenshots__" in p.as_posix():
                continue
            text = io.open(p, encoding="utf-8").read()
            found[p.relative_to(ROOT).as_posix()] = len(re.findall(r"^test\(", text, re.M))
    return found


def resolve(name: str, actual: dict[str, int]) -> tuple[str | None, list[str]]:
    """A row names a file by basename or by a path suffix. Return (path, candidates).

    AMBIGUITY IS A FAILURE, NOT A GUESS. Keying by basename alone silently resolved
    `setup-reconciliation.test.mjs` to whichever of the two files happened to win a dict,
    so the gate's verdict on that row was arbitrary while reading as checked.
    """
    hits = [p for p in actual if p == name or p.endswith("/" + name)]
    return (hits[0] if len(hits) == 1 else None), hits


def main() -> int:
    actual = test_files()
    if not actual:
        print("check_test_doc_counts: found NO test files — the globs have gone stale, "
              "which would make every check below vacuously green. Refusing.")
        return 1

    docs = sorted(DOCS.rglob("*.md"))
    if not docs:
        print(f"check_test_doc_counts: no docs under {DOCS.relative_to(ROOT)} — refusing "
              "to report clean on an empty search.")
        return 1

    wrong: list[str] = []
    missing: list[str] = []
    rows = 0
    checked = 0

    for doc in docs:
        rel = doc.relative_to(ROOT).as_posix()
        text = io.open(doc, encoding="utf-8").read()
        for m in ROW.finditer(text):
            name, claimed = m.group(1), int(m.group(2))
            rows += 1
            path, hits = resolve(name, actual)
            if not hits:
                missing.append(f"  {rel}: row for `{name}`, which is not on disk")
                continue
            if path is None:
                missing.append(f"  {rel}: `{name}` matches {len(hits)} files "
                               f"({', '.join(hits)}) — the row cannot be checked as "
                               "written. Prefix it with enough path to be unique, as the "
                               "table already does for bindings/setup-reconciliation.")
                continue
            checked += 1
            real = actual[path]
            if real != claimed:
                wrong.append(f"  {rel}: `{name}` documented as {claimed}, file has {real}")

    # The suite line is the same measurement aggregated, so it is checked the same way.
    suite_bad: list[str] = []
    src_files = [p for p in ROOT.glob("src/**/*.test.mjs")
                 if p.is_file() and "node_modules" not in p.as_posix()]
    src_cases = sum(len(re.findall(r"^test\(", io.open(p, encoding="utf-8").read(), re.M))
                    for p in src_files)
    for doc in docs:
        rel = doc.relative_to(ROOT).as_posix()
        for m in SUITE.finditer(io.open(doc, encoding="utf-8").read()):
            c = int(m.group(1).replace(",", ""))
            f = int(m.group(2).replace(",", ""))
            if (c, f) != (src_cases, len(src_files)):
                suite_bad.append(f"  {rel}: suite line says {c:,} cases across {f} files, "
                                 f"measured {src_cases:,} across {len(src_files)}")

    # EVERY TEST FILE IN SCOPE IS DESCRIBED SOMEWHERE. This shipped as an advisory note
    # ("failing on it would make this gate red on arrival and tell you nothing") because
    # 30 files had no mention at all. Those 30 were written up on 2026-12-07 and the set
    # reached ZERO, so the note becomes the ratchet it was always waiting to be: adding a
    # test file nobody describes, or deleting the row that describes one, is now red.
    #
    # IT NO LONGER ASKS BY SUBSTRING. The note used `basename not in <all doc text>`,
    # under which `gallery-html.test.mjs` read as documented purely because it is a
    # substring of `animal-gallery-html.test.mjs`. Harmless while the answer was advisory;
    # a hole in the gate the moment it fails. It now resolves backticked tokens through
    # the SAME resolve() the rows use. Both rules happened to agree at 30 on the day of
    # the switch, so this closed a latent hole rather than a live one.
    #
    # A MENTION IS ENOUGH, not a row with a number: two harness specs are described in
    # render-harness.md's `| Spec | Asserts | Runs |` table, which has no Cases column on
    # purpose — one of them registers its 6 cases from a single looped `test(` call, so
    # any number this gate could check for it would be 0 and would MISLEAD.
    covered: set[str] = set()
    for doc in docs:
        for name in set(TOKEN.findall(io.open(doc, encoding="utf-8").read())):
            path, _ = resolve(name, actual)
            if path is not None:
                covered.add(path)
    undocumented = sorted(set(actual) - covered)

    if wrong or missing or suite_bad or undocumented:
        print("check_test_doc_counts: FAIL\n")
        if undocumented:
            print(f"{len(undocumented)} test file(s) that no doc under "
                  f"{DOCS.relative_to(ROOT)} mentions:")
            print("\n".join(f"  {p}" for p in undocumented))
            print("  Add a row to the table for that area, or — if the file's cases "
                  "cannot be counted by the `^test(` rule — a prose mention, which this "
                  "gate accepts and will not attach a false number to.\n")
        if wrong:
            print(f"{len(wrong)} row(s) whose Cases number no longer matches the file:")
            print("\n".join(wrong) + "\n")
        if missing:
            print(f"{len(missing)} row(s) naming a file that does not exist:")
            print("\n".join(missing) + "\n")
        if suite_bad:
            print("suite total:")
            print("\n".join(suite_bad) + "\n")
        print("Fix the DOC, not the test. These numbers describe the suite; they are not "
              "a target for it.")
        return 1

    # PRINT WHAT WAS MEASURED, not only the answer: "clean over 117 of 135" and "clean
    # over 135 of 135" read identically otherwise, and the first one is how this gate
    # shipped its first version.
    print(f"check_test_doc_counts: clean — {checked} of {rows} row(s) across "
          f"{len(docs)} doc(s) checked and matching; suite line agrees at "
          f"{src_cases:,} cases across {len(src_files)} files; all "
          f"{len(actual)} test file(s) in scope are described.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
