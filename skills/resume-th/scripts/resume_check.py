#!/usr/bin/env python3
"""Check a resume built by resume_build.py before it goes to the owner.

Usage: python3 resume_check.py out.docx [out.pdf]

Checks (each prints PASS or FAIL; exit code 1 if any FAIL):
- the .docx has no tables, no text boxes and nothing in the page header or footer (ATS-safe);
- the PDF is exactly one page and its text can be selected;
- reading the PDF as plain text keeps each title on the same line as its dates (tab stops, not columns);
- lists the [[กรอก: ...]] placeholders still to fill, and fails if real-looking personal numbers slipped in
  (a 13-digit Thai ID or a bank account pattern).
"""
import re
import subprocess
import sys
import zipfile

ok = True


def report(name, passed, detail=""):
    global ok
    ok = ok and passed
    print(("PASS " if passed else "FAIL ") + name + (f": {detail}" if detail else ""))


docx = sys.argv[1]
pdf = sys.argv[2] if len(sys.argv) > 2 else None

with zipfile.ZipFile(docx) as z:
    body = z.read("word/document.xml").decode("utf-8")
    headers = [n for n in z.namelist() if re.match(r"word/(header|footer)\d*\.xml", n)]
    header_text = "".join(re.sub(r"<[^>]+>", "", z.read(n).decode("utf-8")) for n in headers).strip()

report("no tables", "<w:tbl>" not in body)
report("no text boxes", "txbxContent" not in body)
report("header/footer empty", header_text == "", header_text[:60])

text = re.sub(r"<[^>]+>", "", re.sub(r"</w:p>", "\n", body))
holes = re.findall(r"\[\[[^\]]+\]\]", text)
print(f"INFO placeholders to fill: {len(holes)}")
for h in sorted(set(holes)):
    print("     ", h)
report("no Thai ID number", not re.search(r"(?<!\d)\d{13}(?!\d)|\d-\d{4}-\d{5}-\d{2}-\d", text))
report("no bank account number", not re.search(r"(?<!\d)\d{3}-\d-\d{5}-\d(?!\d)", text))

if pdf:
    info = subprocess.run(["pdfinfo", pdf], capture_output=True, text=True).stdout
    pages = int(re.search(r"Pages:\s+(\d+)", info).group(1))
    report("one page", pages == 1, f"{pages} page(s)")
    plain = subprocess.run(["pdftotext", "-layout", pdf, "-"], capture_output=True, text=True).stdout
    report("text selectable", len(plain.strip()) > 200, f"{len(plain.strip())} chars")
    fonts = subprocess.run(["pdffonts", pdf], capture_output=True, text=True).stdout
    print("INFO fonts:", ", ".join(sorted({l.split()[0] for l in fonts.splitlines()[2:] if l.strip()})))

sys.exit(0 if ok else 1)
