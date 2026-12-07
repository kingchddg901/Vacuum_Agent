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

Dependency-free: it reads files and nothing else, so it rides in the docs job without
npm ci or pip, exactly like check_doc_citations.py.

Exit 0 clean, 1 on any mismatch or any row naming a file that does not exist.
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

    if wrong or missing or suite_bad:
        print("check_test_doc_counts: FAIL\n")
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

    # Not a failure: files nobody has written a row for. Reported so the number is visible
    # rather than discovered, but failing on it would make this gate red on arrival and
    # tell you nothing about the thing it exists to catch.
    everything = "\n".join(io.open(d, encoding="utf-8").read() for d in docs)
    undocumented = sorted(p for p in actual if p.rsplit("/", 1)[-1] not in everything)

    # PRINT WHAT WAS MEASURED, not only the answer: "clean over 117 of 135" and "clean
    # over 135 of 135" read identically otherwise, and the first one is how this gate
    # shipped its first version.
    print(f"check_test_doc_counts: clean — {checked} of {rows} row(s) across "
          f"{len(docs)} doc(s) checked and matching; suite line agrees at "
          f"{src_cases:,} cases across {len(src_files)} files.")
    if undocumented:
        print(f"  note: {len(undocumented)} test file(s) are mentioned nowhere under "
              f"{DOCS.relative_to(ROOT)} — not checked by this gate, and not a failure.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
