# presentation-tools — ชุดเครื่องมือสร้างเดค (skill pro-presentation-design-th)

สำเนาที่ใช้งานได้บน Linux (10 ธ.ค. 2569) เก็บใน repo เพื่อไม่ให้หายเมื่อเครื่องถูกล้าง
ติดตั้ง: `npm i pptxgenjs sharp react react-dom react-icons pdfjs-dist@3.11.174 @napi-rs/canvas @xmldom/xmldom`
รัน: `NODE_PATH=<work>/node_modules:$(npm root -g) node <script>` (Playwright/Chromium อยู่ใน global)
ต้องมี: LibreOffice (`soffice`), poppler (`pdftoppm`, `pdftotext`), ฟอนต์ไทย (Kanit, Sarabun, Trirong, IBM Plex Sans Thai)

## จากชุดเดิมของ skill (แก้ให้รันบน Linux แล้ว: render.js ใช้ `soffice` หรือ env SOFFICE)
render.js, sheet.js, compare.js, check.js, inspect.js, names.js, palette.js, animate.js, animcheck.js, layers.js, cut.js, recon.js, serve.js, illus.js, find_apply_theme.js, build_deck_example.js, web_player_index.html

## เขียนใหม่ (ชุดเดิมสูญหาย)
- grade.js — ปรับโทนภาพทั้งชุดเป็นสูตรเดียว (tone/strength/bright/sat/contrast/width)
- oldnew.js — บอร์ดเทียบภาพเก่า | ใหม่ (ตรวจหลังเปลี่ยนธีม)
- photo_search.js / photo_get.js / photo_sheets.js — ค้น/ดาวน์โหลดภาพเปิดจาก Wikimedia (ยิงครั้งเดียว กัน 429, thumb 1280px) + เครดิต + contact sheet ดูภาพก่อนเลือก
- gen_art.js — SVG→PNG: waffle(100 จุด), ring(%), flow(เส้นไหล), contour(เส้นชั้นความสูง), dots
- slides_preview.js — พรีวิว deck แบบ Claude Slides (project/deck.json + deck.css + slides/*.html) เป็น PNG ด้วย Chromium ก่อนเผยแพร่
- pdftext.js — ดึงข้อความจาก PDF (pdftotext) ไว้ตรวจตัวเลขกับต้นฉบับ

## ยังไม่มี
mapgen.js (แผนที่ ต้องมีข้อมูลรูปร่างประเทศ), template สไตล์ aurelia/darksignal/secondlook, ppt_render.ps1 (ต้อง Windows+PowerPoint)
