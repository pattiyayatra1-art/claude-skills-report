#!/usr/bin/env python3
"""Self-check a drafted .docx before upload (used by the doc-builder subagent).

Usage:  python3 docx_check.py draft.docx [--expect-heading "บทนำ" ...] [--min-words 300]
Prints one JSON object: {"ok": bool, "problems": [...], "placeholders": [...], "words": n, "headings": [...]}
Exit 0 when ok, 1 when problems were found.

Checks: file opens; title present; expected headings present; no leftover drafting markers
(TODO, lorem, xxx, ???, {{ }}, "as an AI"); placeholders use the [[กรอก: ...]] form; no obvious personal data
patterns (13-digit Thai ID, phone numbers, e-mail) outside placeholders; minimum length.
"""
import argparse
import json
import re
import sys

from docx import Document

BAD_MARKERS = re.compile(r"\bTODO\b|lorem ipsum|\?\?\?|\bxxx\b|\{\{|\}\}|as an ai|ในฐานะ ?AI", re.I)
PLACEHOLDER = re.compile(r"\[\[กรอก:[^\]]+\]\]")
WRONG_PLACEHOLDER = re.compile(r"\[\[(?!กรอก:)[^\]]*\]\]|<กรอก[^>]*>|\(กรอก[^)]*\)")
PERSONAL = {
    "thai_id": re.compile(r"\b\d{1}-?\d{4}-?\d{5}-?\d{2}-?\d{1}\b"),
    "phone": re.compile(r"\b0\d{1,2}-?\d{3}-?\d{4}\b"),
    "email": re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+"),
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("path")
    ap.add_argument("--expect-heading", action="append", default=[])
    ap.add_argument("--min-words", type=int, default=150)
    a = ap.parse_args()

    problems = []
    try:
        doc = Document(a.path)
    except Exception as e:  # noqa: BLE001
        print(json.dumps({"ok": False, "problems": [f"cannot open: {e}"]}, ensure_ascii=False))
        sys.exit(1)

    texts = [p.text for p in doc.paragraphs]
    for t in doc.tables:
        for row in t.rows:
            for c in row.cells:
                texts.append(c.text)
    full = "\n".join(texts)
    headings = [p.text for p in doc.paragraphs if p.runs and all(r.bold for r in p.runs if r.text.strip()) and p.text.strip()]

    if not texts or not texts[0].strip():
        problems.append("first paragraph (title) is empty")
    for h in a.expect_heading:
        if not any(h in x for x in headings):
            problems.append(f"missing heading: {h}")
    for m in BAD_MARKERS.finditer(full):
        problems.append(f"drafting marker left: {m.group(0)!r}")
    for m in WRONG_PLACEHOLDER.finditer(full):
        problems.append(f"placeholder not in [[กรอก: ...]] form: {m.group(0)!r}")
    stripped = PLACEHOLDER.sub(" ", full)
    for name, rx in PERSONAL.items():
        if rx.search(stripped):
            problems.append(f"possible personal data ({name}) outside placeholders")
    # Thai has no spaces between words: approximate words as (latin words + thai chars / 6)
    latin = len(re.findall(r"[A-Za-z0-9]+", stripped))
    thai_chars = len(re.findall(r"[\u0E00-\u0E7F]", stripped))
    words = latin + thai_chars // 6
    if words < a.min_words:
        problems.append(f"too short: ~{words} words < {a.min_words}")

    out = {"ok": not problems, "problems": problems, "placeholders": sorted(set(PLACEHOLDER.findall(full))),
           "words": words, "headings": headings[:40]}
    print(json.dumps(out, ensure_ascii=False))
    sys.exit(0 if out["ok"] else 1)


if __name__ == "__main__":
    main()
