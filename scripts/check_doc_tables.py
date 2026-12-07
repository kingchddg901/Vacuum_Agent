#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Every pipe row under docs/ actually renders as a table row.

THE DEFECT THIS EXISTS FOR, measured 2026-12-07 while adding rows to two tables: a single
blank line had been left in the middle of the `src/cards/` table in
`docs/testing/frontend/unit-tests.md`, and another in the middle of the UAC table in
`docs/testing/subsystems/09-maintenance.md`. Markdown ends a table at a blank line, so the
rows BELOW each blank -- two in the first case, five in the second -- stopped being table
rows and rendered as a run of literal `| UAC-13/14 | ... |` prose.

WHY NOTHING COULD SEE IT:

- `mkdocs build --strict` is clean on both. It validates links and nav, not table shape;
  a stray pipe row is legal paragraph text.
- `check_test_doc_counts.py` is clean on both, and would stay clean: its row regex matches
  `^| `name` | 12 |` wherever that text appears, so a row it has moved to the wrong side of
  a blank line still parses, still resolves and still agrees. A gate reading the SOURCE
  cannot notice that the RENDERER disagrees with it.
- Nobody reads the built site page by page. The 09-maintenance break was old.

THE PREDICATE, and why it is this one rather than "no blank line inside a table": a blank
line between two pipe rows is perfectly legal when the second one OPENS A NEW TABLE --
`docs/dev/00c-replicas.md:116` does exactly that, two tables back to back, each with its
own header. A naive blank-line rule calls that a defect. So the question is asked from the
other side, which is also the broader one: walking each file, every pipe row must either
open a table (its next line is a delimiter row like `|---|---|`) or sit inside one already
open. That single rule catches the split tables AND any table whose header was lost some
other way, with no false positive on stacked tables.

Deliberately NOT checked: cell counts against the header. GitHub and mkdocs both tolerate a
ragged row by padding or truncating it, so it renders AS A TABLE -- a different question
with a much weaker symptom, and folding it in here would make a green run mean less.

Dependency-free, reads files and nothing else, so it rides in the docs job alongside
check_test_doc_counts.py and check_doc_citations.py.

Exit 0 clean, 1 on any orphan row.
"""
from __future__ import annotations

import io
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"

# `|---|---|`, `| --- | ---: |`, `|:--|--:|` — at least one dash, nothing but the
# delimiter alphabet. This is what tells a HEADER row from a body row, so the whole gate
# rests on it; a stricter form would start calling real headers orphans.
DELIM = re.compile(r"^\s*\|[\s:|-]*-[\s:|-]*\|?\s*$")


def is_row(line: str) -> bool:
    """A line markdown would read as a table row.

    THE INDENT IS LOAD-BEARING, and it is CommonMark's rule, not a tweak to dodge one
    file: four or more leading spaces is an indented code block, so a `|` there is code.
    `lstrip()` alone reported `|| (result.started === false …)` — a JS short-circuit six
    spaces deep inside an unfenced code sample in
    `docs/dev/maintenance/highly-aggressive-audit.md` — as an orphaned table row. One
    false positive in a gate this small is enough to get the gate ignored.
    """
    stripped = line.lstrip(" ")
    return stripped.startswith("|") and len(line) - len(stripped) < 4


def orphans(text: str) -> list[tuple[int, str]]:
    """Return (1-based line number, line) for every pipe row outside a table."""
    lines = text.splitlines()
    out: list[tuple[int, str]] = []
    in_table = False
    in_fence = False
    for i, line in enumerate(lines):
        # A pipe row inside a fenced code block is sample text, not a table.
        if line.lstrip().startswith("```") or line.lstrip().startswith("~~~"):
            in_fence = not in_fence
            in_table = False
            continue
        if in_fence:
            continue
        if not is_row(line):
            in_table = False
            continue
        if DELIM.match(line):
            # A delimiter is only reached legally from its header, which already
            # opened the table on the line above.
            if not in_table:
                out.append((i + 1, line))
            continue
        if in_table:
            continue
        # This row must be a header: the next line has to be the delimiter.
        if i + 1 < len(lines) and DELIM.match(lines[i + 1]):
            # AND THE TABLE MUST BE ABLE TO START HERE. A header+delimiter is not enough:
            # a table directly under a paragraph or a blockquote line, with no blank line
            # between, is a LAZY CONTINUATION of that block — markdown folds the header
            # into it and every row below renders as literal `| … |` text.
            #
            # This clause exists because the first version of this gate, which stopped at
            # the delimiter, certified a fix that did not work. Re-heading two interrupted
            # tables on 2026-12-07 put `| Source module | …` directly beneath a
            # blockquote's last line; the gate went green and the built page still showed
            # thirteen rows as prose. What caught it was reading the RENDERED HTML — the
            # source predicate cannot see this, which is the whole reason the rendered
            # check is worth doing once rather than trusting the gate that just passed.
            # THE OPENER SET IS MEASURED, not reasoned. Run against python-markdown with
            # the `tables` extension — the renderer mkdocs uses here — on 2026-12-07:
            #
            #   after a blank line ............. TABLE
            #   after a heading (`## S`) ....... TABLE
            #   after a `---` rule ............. TABLE
            #   after an HTML block `<div>…` ... TABLE
            #   after a paragraph line ......... PROSE   <- the defect
            #   after a blockquote line ........ PROSE   <- the defect
            #
            # The HTML row is why this list is measured: the first draft wrote `</` from
            # reasoning, the bite test caught it as a FALSE POSITIVE, and the renderer
            # settled it. A gate that nags about markdown which renders correctly gets
            # switched off. The measurement is recorded here rather than pinned as a test
            # because this script is deliberately dependency-free so it can ride in the
            # docs job with no pip install; `markdown` is not available to it.
            prev = lines[i - 1] if i else ""
            opener = (not i or prev.strip() == "" or prev.lstrip().startswith("#")
                      or prev.strip() in ("---", "***", "___")
                      or prev.lstrip().startswith("<"))
            if opener:
                in_table = True
                continue
        out.append((i + 1, line))
    return out


def main() -> int:
    docs = sorted(DOCS.rglob("*.md"))
    if not docs:
        print(f"check_doc_tables: no docs under {DOCS.relative_to(ROOT)} — refusing to "
              "report clean on an empty search.")
        return 1

    problems: list[str] = []
    rows = 0
    for doc in docs:
        rel = doc.relative_to(ROOT).as_posix()
        text = io.open(doc, encoding="utf-8").read()
        rows += sum(1 for line in text.splitlines() if is_row(line))
        for n, line in orphans(text):
            problems.append(f"  {rel}:{n}: {line.strip()[:90]}")

    if problems:
        print("check_doc_tables: FAIL\n")
        print(f"{len(problems)} pipe row(s) that will NOT render as a table row — each is "
              "outside any open table, which almost always means a blank line was left "
              "above it, inside the table it belongs to:\n")
        print("\n".join(problems) + "\n")
        print("Delete the blank line, or give the orphaned rows their own header and "
              "`|---|` delimiter if a second table was intended.")
        return 1

    # PRINT THE DENOMINATOR. "clean" over 0 rows and over 2,000 read identically.
    print(f"check_doc_tables: clean — {rows:,} pipe row(s) across {len(docs)} doc(s) all "
          "render inside a table.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
