#!/usr/bin/env python3
"""Build a Thai academic-style .docx from a small JSON outline (used by the doc-builder subagent).

Usage:  python3 docx_build.py outline.json out.docx

outline.json:
{
  "title": "รายงาน ...",
  "subtitle": "วิชา ... (optional)",
  "cover_lines": ["จัดทำโดย [[กรอก: ชื่อ-นามสกุล]]", "รหัสนักศึกษา [[กรอก: รหัสนักศึกษา]]"],
  "sections": [
    {"heading": "1. บทนำ", "level": 1,
     "paragraphs": ["..."], "bullets": ["..."], "numbered": ["..."],
     "table": {"header": ["หัวข้อ", "รายละเอียด"], "rows": [["a", "b"]]}}
  ],
  "references": ["..."]
}

Personal data must be left as placeholders written [[กรอก: ...]]; they are highlighted yellow in the output.
Font: TH Sarabun New 16 pt body (falls back to whatever Word has), margins 1.5"/1" (Thai university style).
"""
import json
import re
import sys

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_COLOR_INDEX
from docx.oxml.ns import qn
from docx.shared import Inches, Pt

FONT = "TH Sarabun New"
PLACEHOLDER_RE = re.compile(r"(\[\[[^\]]+\]\])")


def set_font(run, size=16, bold=False):
    run.font.name = FONT
    run.font.size = Pt(size)
    run.bold = bold
    rpr = run._element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = rpr.makeelement(qn("w:rFonts"), {})
        rpr.append(rfonts)
    for attr in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
        rfonts.set(qn(attr), FONT)
    # complex-script size (Thai uses cs)
    szcs = rpr.find(qn("w:szCs"))
    if szcs is None:
        szcs = rpr.makeelement(qn("w:szCs"), {})
        rpr.append(szcs)
    szcs.set(qn("w:val"), str(size * 2))


def add_text(par, text, size=16, bold=False):
    for part in PLACEHOLDER_RE.split(text):
        if not part:
            continue
        run = par.add_run(part)
        set_font(run, size, bold)
        if PLACEHOLDER_RE.fullmatch(part):
            run.font.highlight_color = WD_COLOR_INDEX.YELLOW


def para(doc, text, size=16, bold=False, align=None, indent_first=True, style=None):
    p = doc.add_paragraph(style=style) if style else doc.add_paragraph()
    if align is not None:
        p.alignment = align
    if indent_first and style is None and align is None:
        p.paragraph_format.first_line_indent = Inches(0.5)
        p.alignment = WD_ALIGN_PARAGRAPH.THAI_JUSTIFY
    p.paragraph_format.space_after = Pt(0)
    add_text(p, text, size, bold)
    return p


def build(outline, out_path):
    doc = Document()
    for s in doc.sections:
        s.left_margin = Inches(1.5)
        s.top_margin = Inches(1.5)
        s.right_margin = Inches(1)
        s.bottom_margin = Inches(1)
    normal = doc.styles["Normal"]
    normal.font.name = FONT
    normal.font.size = Pt(16)

    para(doc, outline.get("title", "เอกสาร"), size=20, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, indent_first=False)
    if outline.get("subtitle"):
        para(doc, outline["subtitle"], size=18, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, indent_first=False)
    for line in outline.get("cover_lines", []):
        para(doc, line, align=WD_ALIGN_PARAGRAPH.CENTER, indent_first=False)
    if outline.get("cover_lines"):
        doc.add_page_break()

    for sec in outline.get("sections", []):
        level = int(sec.get("level", 1))
        para(doc, sec.get("heading", ""), size=18 if level == 1 else 16, bold=True,
             align=WD_ALIGN_PARAGRAPH.LEFT, indent_first=False)
        for t in sec.get("paragraphs", []):
            para(doc, t)
        for t in sec.get("bullets", []):
            para(doc, t, style="List Bullet", indent_first=False)
        for t in sec.get("numbered", []):
            para(doc, t, style="List Number", indent_first=False)
        tbl = sec.get("table")
        if tbl:
            header = tbl.get("header", [])
            rows = tbl.get("rows", [])
            ncols = max([len(header)] + [len(r) for r in rows]) if (header or rows) else 0
            if ncols:
                table = doc.add_table(rows=0, cols=ncols)
                table.style = "Table Grid"
                for i, r in enumerate(([header] if header else []) + rows):
                    cells = table.add_row().cells
                    for j in range(ncols):
                        cells[j].text = ""
                        add_text(cells[j].paragraphs[0], str(r[j]) if j < len(r) else "", 16, bold=(i == 0 and bool(header)))

    refs = outline.get("references") or []
    if refs:
        para(doc, "บรรณานุกรม", size=18, bold=True, align=WD_ALIGN_PARAGRAPH.LEFT, indent_first=False)
        for r in refs:
            p = para(doc, r, indent_first=False, align=WD_ALIGN_PARAGRAPH.LEFT)
            p.paragraph_format.left_indent = Inches(0.5)
            p.paragraph_format.first_line_indent = Inches(-0.5)

    doc.save(out_path)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print(__doc__)
        sys.exit(2)
    with open(sys.argv[1], encoding="utf-8") as f:
        build(json.load(f), sys.argv[2])
    print(f"BUILT {sys.argv[2]}")
