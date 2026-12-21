#!/usr/bin/env python3
"""Build a one-page Thai resume (.docx, and .pdf when LibreOffice is present) from a JSON file.

Usage:
    python3 resume_build.py resume.json out.docx [--pdf]

Layout follows the research in ../references/research.md:
- A4, one column, no tables, no text boxes, nothing in the page header or footer (ATS-safe);
- dates and places aligned with a right tab stop, not a hidden table;
- section headings as bold paragraphs with a thin bottom rule;
- TH Sarabun New (Thai government/university standard), body 14 pt, name 26 pt;
- optional photo box floating top-right (Thai employers usually expect a photo; the box can be deleted);
- every [[กรอก: ...]] placeholder is highlighted yellow so the owner sees what to fill in.

resume.json:
{
  "name": "[[กรอก: ชื่อ-นามสกุล]]",
  "headline": "นักศึกษาสาขาวิชาการเงิน ...",
  "contact": ["โทร [[กรอก: เบอร์]]", "อีเมล [[กรอก: อีเมล]]"],
  "photo": true,
  "summary": "two or three lines",
  "sections": [
    {"heading": "การศึกษา",
     "entries": [{"org": "...", "org_right": "กรุงเทพฯ", "title": "...", "title_right": "2566 – ปัจจุบัน",
                  "bullets": ["..."]}]},
    {"heading": "ทักษะ", "lines": [["ภาษา", "ไทย (ภาษาแม่), อังกฤษ ..."]]}
  ]
}
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_COLOR_INDEX, WD_TAB_ALIGNMENT
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls, qn
from docx.shared import Inches, Pt, RGBColor

FONT = "TH Sarabun New"
BODY = 14
PLACEHOLDER_RE = re.compile(r"(\[\[[^\]]+\]\])")
PAGE_W, PAGE_H = Inches(8.27), Inches(11.69)
MARGIN = Inches(0.6)
TEXT_W = PAGE_W - 2 * MARGIN
ACCENT = RGBColor(0x1F, 0x3A, 0x5F)  # dark navy: one quiet accent colour, per the research


def set_font(run, size=BODY, bold=False, color=None):
    run.font.name = FONT
    run.font.size = Pt(size)
    run.bold = bold
    if color is not None:
        run.font.color.rgb = color
    rpr = run._element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = rpr.makeelement(qn("w:rFonts"), {})
        rpr.insert(0, rfonts)
    for attr in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
        rfonts.set(qn(attr), FONT)
    if bold:
        rpr.append(rpr.makeelement(qn("w:bCs"), {}))
    szcs = rpr.makeelement(qn("w:szCs"), {qn("w:val"): str(int(size * 2))})
    rpr.append(szcs)


def add_text(par, text, size=BODY, bold=False, color=None):
    for part in PLACEHOLDER_RE.split(text):
        if not part:
            continue
        run = par.add_run(part)
        set_font(run, size, bold, color)
        if PLACEHOLDER_RE.fullmatch(part):
            run.font.highlight_color = WD_COLOR_INDEX.YELLOW


def tight(par, before=0, after=0, line=None):
    """Thai fonts carry a tall line gap; an exact 1.45x line keeps one page without clipping vowels."""
    pf = par.paragraph_format
    pf.space_before = Pt(before)
    pf.space_after = Pt(after)
    pf.line_spacing = Pt(line if line else BODY * 1.4)


def right_tab(par):
    par.paragraph_format.tab_stops.add_tab_stop(TEXT_W, WD_TAB_ALIGNMENT.RIGHT)


def bottom_rule(par, color="1F3A5F"):
    ppr = par._p.get_or_add_pPr()
    ppr.append(parse_xml(
        f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="6" w:space="1" w:color="{color}"/></w:pBdr>'))


def photo_placeholder(path):
    """Draw a 1 x 1.3 inch dashed box that says where the photo goes."""
    from PIL import Image, ImageDraw, ImageFont
    w, h = 300, 390
    img = Image.new("RGB", (w, h), "white")
    d = ImageDraw.Draw(img)
    for x in range(0, w, 16):
        d.line([(x, 0), (x + 8, 0)], fill=(120, 120, 120), width=3)
        d.line([(x, h - 2), (x + 8, h - 2)], fill=(120, 120, 120), width=3)
    for y in range(0, h, 16):
        d.line([(0, y), (0, y + 8)], fill=(120, 120, 120), width=3)
        d.line([(w - 2, y), (w - 2, y + 8)], fill=(120, 120, 120), width=3)
    font = None
    for f in ("/usr/share/fonts/truetype/tlwg/Laksaman.ttf", "/usr/share/fonts/opentype/tlwg/Loma.otf"):
        if os.path.exists(f):
            font = ImageFont.truetype(f, 44)
            break
    for i, line in enumerate(["ติดรูปถ่าย", "หน้าตรง", "แต่งกายสุภาพ"]):
        box = d.textbbox((0, 0), line, font=font)
        d.text(((w - (box[2] - box[0])) / 2, 120 + i * 56), line, fill=(110, 110, 110), font=font)
    img.save(path)


def float_right(run_inline_parent, width, height):
    """Turn the last inline picture in the paragraph into a square-wrapped picture anchored top-right."""
    inline = run_inline_parent._p.findall(".//" + qn("wp:inline"))[-1]
    extent = inline.find(qn("wp:extent"))
    docpr = inline.find(qn("wp:docPr"))
    graphic = inline.find(qn("a:graphic"))
    anchor = parse_xml(
        f'<wp:anchor {nsdecls("wp", "a", "pic", "r")} distT="0" distB="0" distL="114300" distR="0" '
        f'simplePos="0" relativeHeight="251659264" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="0">'
        f'<wp:simplePos x="0" y="0"/>'
        f'<wp:positionH relativeFrom="margin"><wp:align>right</wp:align></wp:positionH>'
        f'<wp:positionV relativeFrom="margin"><wp:posOffset>0</wp:posOffset></wp:positionV>'
        f'<wp:extent cx="{extent.get("cx")}" cy="{extent.get("cy")}"/>'
        f'<wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapSquare wrapText="left"/>'
        f'<wp:docPr id="{docpr.get("id")}" name="Photo"/><wp:cNvGraphicFramePr/></wp:anchor>')
    anchor.append(graphic)
    inline.getparent().replace(inline, anchor)


def build(data, out):
    doc = Document()
    sec = doc.sections[0]
    sec.page_width, sec.page_height = PAGE_W, PAGE_H
    sec.left_margin = sec.right_margin = sec.top_margin = sec.bottom_margin = MARGIN
    style = doc.styles["Normal"]
    style.font.name = FONT
    style.font.size = Pt(BODY)

    # Name (with the optional photo floating to its right)
    p = doc.paragraphs[0] if doc.paragraphs else doc.add_paragraph()
    tight(p, after=0, line=36)
    add_text(p, data["name"], size=26, bold=True, color=ACCENT)
    if data.get("photo"):
        tmp = tempfile.mkdtemp()
        img = os.path.join(tmp, "photo.png")
        photo_placeholder(img)
        p.add_run().add_picture(img, width=Inches(1.0), height=Inches(1.3))
        float_right(p, Inches(1.0), Inches(1.3))
        shutil.rmtree(tmp, ignore_errors=True)
    if data.get("headline"):
        p = doc.add_paragraph()
        tight(p, after=1, line=23)
        add_text(p, data["headline"], size=16, bold=True)
    if data.get("contact"):
        p = doc.add_paragraph()
        tight(p, after=2)
        add_text(p, "  |  ".join(data["contact"]), size=BODY)
    if data.get("summary"):
        p = doc.add_paragraph()
        tight(p, before=3, after=1)
        add_text(p, data["summary"])

    for section in data.get("sections", []):
        h = doc.add_paragraph()
        tight(h, before=5, after=2, line=23)
        add_text(h, section["heading"].upper(), size=16, bold=True, color=ACCENT)
        bottom_rule(h)
        for e in section.get("entries", []):
            if e.get("org"):
                p = doc.add_paragraph()
                tight(p, before=1)
                right_tab(p)
                add_text(p, e["org"], bold=True)
                if e.get("org_right"):
                    p.add_run("\t")
                    add_text(p, e["org_right"])
            if e.get("title"):
                p = doc.add_paragraph()
                tight(p)
                right_tab(p)
                add_text(p, e["title"])
                if e.get("title_right"):
                    p.add_run("\t")
                    add_text(p, e["title_right"])
            for b in e.get("bullets", []):
                p = doc.add_paragraph(style="List Bullet")
                tight(p)
                p.paragraph_format.left_indent = Inches(0.28)
                add_text(p, b)
        for label, text in section.get("lines", []):
            p = doc.add_paragraph()
            tight(p)
            add_text(p, label + ": ", bold=True)
            add_text(p, text)
        for para in section.get("paragraphs", []):
            p = doc.add_paragraph()
            tight(p)
            add_text(p, para)

    doc.save(out)


def to_pdf(docx_path):
    soffice = shutil.which("soffice") or shutil.which("libreoffice")
    if not soffice:
        print("PDF skipped: LibreOffice not installed", file=sys.stderr)
        return None
    outdir = os.path.dirname(os.path.abspath(docx_path))
    subprocess.run([soffice, "--headless", "--convert-to", "pdf", "--outdir", outdir, docx_path],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=180)
    pdf = os.path.splitext(os.path.abspath(docx_path))[0] + ".pdf"
    return pdf if os.path.exists(pdf) else None


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    with open(sys.argv[1], encoding="utf-8") as fh:
        build(json.load(fh), sys.argv[2])
    print("docx:", sys.argv[2])
    if "--pdf" in sys.argv[3:]:
        print("pdf:", to_pdf(sys.argv[2]))
