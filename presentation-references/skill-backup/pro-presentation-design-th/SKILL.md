---
name: pro-presentation-design-th
description: ใช้เมื่อสร้างเดคนำเสนอระดับมืออาชีพ/ผู้บริหาร (โดยเฉพาะภาษาไทย) เป็น .pptx สไตล์เอเจนซี — ภาพเต็มหน้า+รูปทรงแบรนด์, พื้นหลังเรืองแสง/ลายเส้นอินโฟกราฟิก, พาเลต 5 สีมีความหมาย, ภาพถ่ายจาก Canva, animation+transition ไม่ซ้ำกันทุกหน้า, ลิงก์เว็บที่ตัวหนังสือ/กราฟิกขยับได้, ตรวจภาพ render ทุกหน้าและเทียบกับงานต้นแบบ
---

## ⓪ เริ่มงานใหม่ (อ่านก่อน)
0. **ด่านบังคับ: ดู reference ก่อนสร้างทุกเดค (ห้ามข้าม — ห้ามเริ่มเขียนสไลด์/โค้ด/เปิด Canva ก่อนผ่านครบ 4 ข้อ)**
   a. เปิดคลัง Google Drive › Presentation Reference Library → `references/REFERENCE_LIBRARY.md` แล้ว**อ่านเอกสารวิเคราะห์** (`references/CANVA_TEMPLATES_ANALYSIS.md` / Doc `00_วิเคราะห์ Reference…`)
   b. เลือก reference 2–3 ชิ้นที่เข้ากับหัวข้อ/ผู้ฟัง/อารมณ์
   c. **ดูภาพตัวอย่างจริงด้วยตา**: ดาวน์โหลด contact sheet / preview PNG-PDF ของชิ้นที่เลือกจาก Drive แล้วเปิดด้วย Read (ภาพ) — อ่านจากคำบรรยายอย่างเดียวไม่นับ
   d. เขียน **"บรีฟ reference"** สั้นๆ: ดูชิ้นไหน (ดูภาพจริงหรือไม่) · หลักการที่เอา (เฟรม/รูปทรง/สี/ฟอนต์/ลำดับข้อมูล/ประเภทสไลด์) · ส่วนที่จะต่างจากต้นฉบับ → **ส่งให้ผู้ใช้เห็นก่อนสร้างเต็ม**
   - ดาวน์โหลด/เปิดภาพไม่ได้ (เครือข่ายบล็อก ฯลฯ) → บอกผู้ใช้ตรงๆ ว่า "ยังไม่ได้ดูภาพ" ห้ามอ้างว่าดูแล้ว
   - สร้างเดคใหม่โดยปรับ**หลักการ** ไม่คัดลอกเทมเพลต
0.5. **ด่าน Unslop (ลดความเป็น AI) — ก่อนออกแบบ:** อ่าน `references/UNSLOP_FOR_SLIDES.md` แล้วเขียน **Direction 5 บรรทัด** (Product/Character/World/Moments/Signature — ห้ามคำ clean/modern/sleek/minimal/premium) จากเนื้อหาจริงของเดค ส่งให้ผู้ใช้พร้อมบรีฟ reference; หลัง render รอบแรกต้อง **audit ตามตารางสัญญาณ AI ด้วยภาพจริงทุกหน้า** แล้วแก้ก่อนส่ง (ต้นฉบับ: github.com/heydamir/unslop, CC BY 4.0 — คงเครดิต)
1. โฟลเดอร์งานใหม่ → `npm init -y && npm i pptxgenjs sharp react react-dom react-icons pdfjs-dist@3.11.174 @napi-rs/canvas @xmldom/xmldom`
2. คัดลอก `scripts/*` + `templates/build_deck_example.js` มาไว้ในโฟลเดอร์เดียวกัน (template ใช้ `./illus.js`, `./find_apply_theme.js`)
3. ตั้ง `NODE_PATH=<งาน>/node_modules` ทุกครั้งที่รัน node; `node find_apply_theme.js` ต้องพบไฟล์ (ไม่พบ → ตั้ง env `APPLY_THEME`)
4. แก้ template: THEME/HEX (พาเลตตามหัวข้อ), ข้อความ/ข้อมูล, ภาพ (`photos_raw/*.png` จาก Canva), objectName ทุกองค์ประกอบ
5. animation: เดคใหม่ไม่ต้องเขียน PLANS — `animate.js` ใช้แผนอัตโนมัติ (สลับ effect ทุกหน้า); เขียน PLANS เองเมื่ออยากคุมลำดับละเอียด (`names.js` ดูชื่อ)

## ⓪.1 Checklist บรีฟต้นฉบับของผู้ใช้ (ต้องครบทุกข้อ ห้ามอ้างว่าทำถ้ายังไม่ทำ)
- [ ] ขั้น 1 ศึกษาต้นแบบ ≥20 ชิ้น (Behance, Dribbble, PowerPointBoy, SlideModel, McKinsey, BCG, Apple, Microsoft ฯลฯ) พร้อมลิงก์+เหตุผล+ระบุว่าดูภาพจริงหรือไม่
- [ ] ขั้น 2 ถอดรหัส: Layout/Grid, Hierarchy, Typography, Color, White space, Composition, Alignment, Balance, Image, Data viz, Storytelling, Animation/Morph
- [ ] ขั้น 3 Design System: สี, ตัวอักษร, ขนาด, ระยะ/ขอบ, Grid, ภาพ, กราฟ/ตาราง, รูปแบบจัดวาง, มาตรฐาน Animation
- [ ] ขั้น 4 สไลด์ 12 ประเภท: Cover, Executive Summary, Section Divider, Problem, Key Insight, Data Viz, Comparison, Process, Timeline, Recommendation, Financial, Closing
- [ ] ขั้น 5 งานจริง 12 สไลด์ผู้บริหาร: วิเคราะห์ผู้ฟัง → ตรวจข้อมูล → Storyline → Reference → Art direction → Design system → Wireframe → จัดวาง → ภาพ → สร้าง → ตรวจ → ส่งมอบ
- [ ] ขั้น 6 เทียบ Side-by-Side กับต้นแบบ (compare.js) + ข้อบกพร่องตรงไปตรงมา
- [ ] ขั้น 7 คะแนน 100 (เกณฑ์ข้อ 9) เป้า ≥95 มีหลักฐาน ไม่ผ่านต้องแก้ซ้ำ
- [ ] ขั้น 8 วงจร Research→Analyze→Design→Render→Compare→Critique→Improve→Validate ≥3 รอบ ดูภาพ render ทุกหน้าทุกรอบ
- [ ] ขั้น 9 คลังความรู้: อัปเดต Skill นี้ + TRAINING_REPORT
- [ ] **ด่าน reference (ก่อนออกแบบ):** อ่านเอกสารวิเคราะห์ + เปิดดูภาพ contact sheet/preview ของ reference 2–3 ชิ้นจริง + ส่ง "บรีฟ reference" ให้ผู้ใช้ก่อนสร้างเต็ม (ไม่ได้ดูภาพ → ต้องบอกตรงๆ); หลังเสร็จ ถ้าผู้ใช้สั่ง ให้เก็บเดคเป็น reference ใน Drive
- [ ] **ด่าน Unslop:** เขียน Direction 5 บรรทัดก่อนออกแบบ + audit สัญญาณ AI จากภาพ render ทุกหน้า + Template check ก่อนส่ง (`references/UNSLOP_FOR_SLIDES.md`); ไม่ได้ทำ → ห้ามอ้างว่าทำ
- [ ] ข้อจำกัดเครื่องมือ (ไม่มี PowerPoint/Python, เครดิต Canva หมด, เปิดลิงก์ที่ต้องล็อกอินไม่ได้) รายงานตามจริง

## ⓪.2 ความชอบของผู้ใช้ (จาก feedback จริง 14+ รอบ — ทำตั้งแต่รอบแรก)
- งานต้อง "สร้างสรรค์ ระดับเอเจนซี" ไม่ใช่แบบที่ปรึกษาเรียบๆ; เทียบกับงานต้นแบบที่ผู้ใช้ส่งมาเสมอ
- **ลำดับความสำคัญ (13 ธ.ค. 2569):** ผู้ใช้ติเดคว่า "ดู AI เกินไป" → กฎ Unslop (`references/UNSLOP_FOR_SLIDES.md`) **มีผลเหนือ** ข้อ "สดใสและเต็ม" และพาเลต 4–5 สีด้านล่าง ในเรื่องแสงฟุ้ง/เรืองแสง/ลายพื้นผิว/ภาพประกอบเติมช่องว่าง/หลายสีเน้น/transition หวือหวา เว้นแต่ผู้ใช้ขอแบบนั้นโดยตรงในงานนั้น
- **สดใสและเต็ม** (ใช้เมื่อผู้ใช้ขอสไตล์สด/เอเจนซี และไม่ขัดกับ Unslop): ไม่มีพื้นหลังโล่ง — แสงฟุ้งไล่สี, ลายเส้นอินโฟกราฟิกเกี่ยวกับหัวข้อ, เรืองแสง, ลายพื้นผิวในแผงมืด, ลายน้ำในการ์ด, ภาพประกอบในช่องว่าง
- **พาเลต 4–5 สี** มีความหมาย ใช้ทั้งเดค
- **ภาพถ่ายจริงที่สวยเท่านั้น** (ข้อ 5.1; Commons Featured/Quality หรือ Canva) โทนเดียวกับพาเลต + ภาพประกอบง่ายๆ ที่เกี่ยวกับหัวข้อ
- **ตัวหนังสือใหญ่**: หัวเรื่อง 36pt+, เนื้อหา 15–18pt; ตัวเลข/เลขส่วนต้องมองเห็นชัด (ห้ามจางจนอ่านไม่ออก)
- **เคลื่อนไหว**: transition ไม่ซ้ำทุกหน้า + องค์ประกอบทยอยเข้า; ทำลิงก์เว็บให้ดูได้ทันที
- ตอบสั้นเมื่อถูกถามสั้น; รายงานข้อจำกัดตามจริง

# Professional Presentation Design (TH) — สูตรที่ผ่านการใช้งานจริง (ธ.ค. 2569)

ผลลัพธ์อ้างอิง: เดค "EV ไทย" 12 หน้า (13 รอบปรับ) — ดู `references/TRAINING_REPORT.md` และ `templates/build_deck_example.js`

## 0. ตั้งค่าเครื่องมือ (ครั้งแรก)
- LibreOffice (`winget install TheDocumentFoundation.LibreOffice` — ขออนุญาตผู้ใช้ก่อน) ใช้ `soffice.com` + โปรไฟล์ปกติ
- โฟลเดอร์งาน: `npm init -y && npm i pptxgenjs sharp react react-dom react-icons pdfjs-dist@3.11.174 @napi-rs/canvas @xmldom/xmldom`
- คัดลอก `scripts/*` ไปโฟลเดอร์งาน; รัน node ด้วย `NODE_PATH=<work>/node_modules` (จำเป็นสำหรับ apply_theme.js ของ pptx skill)
- ไม่มี Python → ใช้ `check.js` แทน validate.py และบอกผู้ใช้ตามจริง

## 1. Workflow (ห้ามข้ามขั้น)
1. ผู้ฟัง + การตัดสินใจที่ต้องการ (1 บรรทัด) → เขียน action title ทั้งเดคก่อนออกแบบ (Pyramid: คำตอบ→หลักฐาน→ข้อเสนอ→ขออนุมัติ)
1.5. Direction 5 บรรทัดตาม Unslop (`references/UNSLOP_FOR_SLIDES.md`) → ส่งให้ผู้ใช้พร้อมบรีฟ reference
2. ข้อมูล: แหล่งปฐมภูมิก่อน; ทุกตัวเลขมี source บนสไลด์; แหล่งขัดกัน → ใช้ชุดเดียวในกราฟและระบุความต่าง; ตัวเลขคำนวณเอง/สมมติฐาน ติดป้าย
3. ต้นแบบ: ขอ/หา 2–3 งานอ้างอิง → `inspect.js` ดูว่าเป็นองค์ประกอบหรือภาพทั้งหน้า → ถอดหลักการ (ไม่ลอกเนื้อหา)
4. Design system (ข้อ 2) → layouts (`defineSlideMaster`) → สร้างด้วย pptxgenjs (template)
5. Render → **ดูภาพทุกหน้า** (`render.js` + `sheet.js`) → **audit สัญญาณ AI ตาม UNSLOP_FOR_SLIDES.md** (ลิสต์สัญญาณ+หน้าที่พบ) → แก้ → ซ้ำจนไม่มีข้อบกพร่อง; ก่อนส่งทำ Template check (เปลี่ยนชื่อหัวข้อแล้วยังใช้ได้ไหม?)
6. เทียบ Side-by-Side กับต้นแบบ (`node compare.js <slidesDir> out.png pairs.json`) → ให้คะแนน 100 พร้อมหลักฐาน ไม่ปัดคะแนน
7. `animate.js` ใส่ transition/animation (ถ้าใช้โหมด Unslop/สงบ ใช้ `animate_calm.js` แทน: float เดียว + Fade/Push/Wipe/Split) → `animcheck.js` + แปลง odp ยืนยันว่าอ่านได้ → ส่งมอบ pptx + pdf

## 2. Design system ที่ใช้ได้ผล
- **พาเลต 5 สีมีความหมาย** (คงที่ทั้งเดค): Navy `0E2A47` หลัก/พื้นมืด · Green `19C37D` โอกาส/ปัจจุบัน · Teal `13A8B8` ข้อมูลทั่วไป · Amber `F5A524` เวลา/เงื่อนไข · Coral `EF5B5B` สัญญาณลบ; ตัวเลขบนพื้นขาวใช้เฉดเข้ม (deep `0B7A54`, tealDark `0B7285`, amberDark `A15F00`, coralDark `C0392B`); การ์ดใช้ tint (`D6F2F5`, `D8F6E7`, `FFEBCB`)
- **ฟอนต์**: Leelawadee UI ตระกูลเดียว (Thai+Latin, ใส่ fontFace ทุก run)
- **ขนาด**: หัวเรื่อง 36pt สองสี (วลีนำสีแบรนด์ + ส่วนที่เหลือ navy) ≤ ~42 ตัวอักษร/บรรทัด; ตัวเลขเด่น 26–66pt; เนื้อหา 15–18pt (ใช้ตาราง BUMP ใน helper T); ที่มา 10pt; ป้ายหมวด 11pt
- **Grid**: 13.33×7.5", ขอบ 0.6", ป้ายหมวด y0.2, title y0.58, เนื้อหา 1.75–6.4, แถบสรุป y5.85, ที่มา y6.58, footer y7.02
- **ป้ายหมวด** มุมซ้ายบน: กรอบเลข + "EV ไทย · ชื่อส่วน" (เลขตรงกับหน้า Divider)
- **จุดสี 4 จุด** มุมขวาบนทุกหน้าเนื้อหา (y0.16 เหนือแนว title)

## 2.1 บทเรียนเรื่องสี (ผู้ใช้ติง "สีดูเป็น AI", 2026-12-17)
- **ห้ามชุดสี AI สำเร็จรูป:** navy/กรมท่า + cyan-teal + ฟ้า + ส้ม (แดชบอร์ด fintech), ม่วง-ชมพู gradient, นีออนบนพื้นมืด — พาเลตข้อ 2 ข้างบนเป็นของเดค EV เดิม ไม่ใช่ค่าเริ่มต้นของทุกเดค
- **สคริปต์:** `scripts/palettes.example.js` (พาเลตตัวอย่าง + คีย์มาตรฐาน; คัดลอกเป็น `palettes.js`) · `node scripts/palette_compare.js --pals CHAMPAGNE,GRAPHITE,INK --slides 1,3,4 [--assets "node theme_assets.js"] --build "node build.js" --out palette_board.jpg` (build.js อ่าน env `PAL` + รับชื่อไฟล์ผลลัพธ์เป็น argv[2]; ~7 วินาที/พาเลต) · `node scripts/grain_bg.js <hex> bg.jpg [amp]` พื้นเรียบ+เกรน
- **ก่อนเลือกพาเลต ให้ render เทียบ ≥3 แบบจริง** (เก็บสีไว้ใน `palettes.js` แล้ว build ด้วย env `PAL=...`) ทำบอร์ดเทียบหน้าเด่น 3 หน้า × ทุกพาเลต แล้วถามตัวเอง "ถ้าตัดโลโก้ออก ดูเหมือนเดคที่ AI ทำทั่วไปไหม" เลือกพร้อมเหตุผล และส่งบอร์ดเทียบให้ผู้ใช้ดู
- **สูตรพื้นมืดที่ผ่าน:** พื้นดำอมอุ่น (เช่น `161412`) + ตัวอักษรสีงาช้าง (`F1ECE4`) แทนขาวล้วน/น้ำเงินเย็น; สีหลักใช้วัสดุ/โทนหม่น (ทองแชมเปญ `D6B57A`, แพลทินัม `C9D0D8`, หยก, เทาเหล็ก) แทนสีอิ่มตัวสูง; ทุกสีมีเฉดเข้ม (เติมหัวตาราง) + เฉดอ่อน (เส้น/ตัวอักษร)
- **สีเน้นสีเดียว มีความหมายเดียว:** เช่น ส้มอมแดง = Downside/ค่าคำนวณ/ข้อควรระวัง — ห้ามใช้สีเน้นตกแต่งป้ายหัวมุมหรือหัวข้อ (ป้ายหัวมุมใช้สีตัวอักษรปกติ)
- **พื้นผิวแทนลูกเล่น:** เกรนฟิล์มบาง (±4 ระดับ) แทนเส้นตาราง/อนุภาค/แสงฟุ้ง; กราฟ/เกจเส้นเรียบ ไม่เรืองแสง
- **ภาพถ่ายคงสีธรรมชาติ:** ลดอิ่มตัวเล็กน้อย (0.82–0.9) + soft-light โทนพื้นบางๆ — ห้ามย้อมทั้งภาพเป็นสีพาเลตจนหม่น; ความเข้มเพื่ออ่านข้อความใช้ gradient สีพื้นเฉพาะส่วน
- เมื่อผู้ใช้ขอ "ไม่ให้ดูเป็น AI" ข้อนี้มาก่อนความชอบ "แสงฟุ้ง/เรืองแสง" ในข้อ ⓪.2

## 3. Layout recipes (ห้ามใช้ซ้ำในเดคเดียว)
ปก: ภาพถ่ายเต็มหน้า + วงกลม navy ทับซ้าย + วงแหวนเรืองแสง/เส้นวงจร + ป้ายวันที่ + แถว KPI 3 ช่อง · สรุปผู้บริหาร: 4 แถวไอคอนข้าวหลามตัด+ตัวเลข / แผง navy ขอบโค้งเต็มความสูง (ข้อเสนอ+ปุ่ม+ขั้นตอนย่อ+ภาพ) · โจทย์: แผงภาพถ่าย+overlay+ข้อความ / 3 metric ไอคอนวงกลม · Insight (พื้นมืด): ตัวเลขยักษ์ + 100-grid + หลักฐาน 3 แถว + กล่องข้อสรุปเขียว · Divider: ภาพเต็มหน้า + แผง navy ขอบเฉียง+เส้นนีออน + รายการหัวข้อในส่วน + เลขส่วนสี teal · กราฟ: ไล่สีแท่งตามความหมาย + ลูกศรโค้งเรืองแสง+ป้าย + แผงล้นขอบที่มีวงกลมตัวเลขต่อเส้นประ + แถบสรุป · เปรียบเทียบ: หัวตารางสองสี + ไอคอนมุมซ้าย + กล่องอัปเดต · Process: วงแหวนสี่สี+badge+เส้นประลูกศร / การ์ดโอกาส+ลายน้ำ · Timeline: ถนน navy+เส้นประ+รถ "วันนี้" + ฉากข้างทางลายเส้น + แถบหน้าต่างเวลา · การเงิน: กราฟ 13 แท่ง + การ์ดภาพแบต+overlay + แถบเทียบภูมิภาค · ข้อเสนอ: 3 การ์ด tint สามสี+ข้าวหลามตัด+ลายน้ำ + แถบขออนุมัติภาพถ่าย+ชิป 3 ระยะ · ปิด: bookend คู่กับปก (ภาพ+แผงเฉียง+takeaway)

## 4. พื้นหลังสร้างสรรค์ (`scripts/illus.js`, SVG→PNG ด้วย sharp)
- `bgLight2()` หน้าสว่าง: ไล่สี mint→sky→sunrise + แสงฟุ้ง 4 จุด + ลายรังผึ้ง + เครือข่ายหมุดจุดชาร์จ (แถบบนสุด) + จุดลายตาราง + ลายเส้นรถยักษ์จาง + เส้นตึก + กังหันลม + ถนนเส้นประมีรถ + เส้นพลังงานเรืองแสง → ใส่เป็น `background:{data}` ของ layout
- `bgDark2()` หน้ามืด: radial gradient + อนุภาคแสง + องค์ประกอบชุดเดียวกันโทนนีออน
- `darkTexture(maxX, clipSvg)` / `panelTexRight()` ลายพื้นผิวในแผงมืด — **ต้อง clip ตามรูปทรงแผงจริง** (ellipse/polygon) ไม่งั้นล้นทับภาพเป็นกรอบสี่เหลี่ยม
- `coverGlow()` วงแหวนเรืองแสง+เส้นวงจรบนปก · `diagGlow(xTop,xBottom)` เส้นนีออนตามขอบเฉียง · `growthArrow()` ลูกศรโค้งเรืองแสงบนกราฟ · `lineArt(kind)` เสาชาร์จ/กังหัน/โรงงาน/รถ สำหรับเติมพื้นที่ว่าง
- เทคนิคเรืองแสง: path เส้นกว้าง + `feGaussianBlur` ซ้อนใต้เส้นคม + จุดโหนดขาว
- กฎวาง: องค์ประกอบพื้นหลังต้องอยู่นอกแนว title (y<0.5") และนอกแนว source/footer (ล่างสุด) — ตรวจจากภาพทุกครั้ง

## 5. ภาพถ่าย (Canva) — pipeline ที่ใช้ได้
1. `generate-image` ทีละภาพ prompt คุมโทน "cinematic dark navy-teal grading with green accents, no text, no logos" (ใส่คำขอผู้ใช้นำหน้า) → ได้ media id
2. `create-design` format "Presentation (16:9)" + `references:[media ids]` brief "one photo per page full-bleed, no text"
3. `export-design` png 1920×1080 → ดาวน์โหลดลงโฟลเดอร์แยก (ขออนุญาตผู้ใช้ก่อน) → แปลง jpeg q86 ก่อนฝัง
- เครดิตหมด (`quota_exceeded`) → หยุด ไม่ลองซ้ำ แจ้งผู้ใช้; ภาพ AI = ประกอบอารมณ์ ระบุในรายงาน
- `addImage({sizing:{type:'cover',w,h}})` สำหรับครอปในแผง; overlay navy transparency 12–25 ให้ข้อความอ่านได้

## 5.1 กฎคุณภาพภาพถ่าย (บังคับ — ผู้ใช้ย้ำ "ต้องเป็นภาพสวยๆ เท่านั้น", 2026-12-17)
- **สวยก่อน ตรงหัวข้อทีหลัง:** คัดเฉพาะภาพระดับโบรชัวร์/นิตยสาร — แสงดี (golden/blue hour หรือแสงนุ่ม), จุดเด่นเดียว องค์ประกอบชัด, คม กว้าง ≥1920px, ไม่มีลายน้ำ/ข้อความ/โลโก้/หน้าคนชัด
- **ห้าม** ภาพสารคดีธรรมดา (หน้าร้านถ่ายมือถือ, กองวัสดุ, ภาพมืด/เบลอ/เอียง, แสงฟลูออเรสเซนต์) แม้ตรงหัวข้อ → ใช้ภาพเชิงอารมณ์ที่สื่อหัวข้อแทน (เมืองยามค่ำ, ปั้นจั่นตอนพระอาทิตย์ตก, ห้องตกแต่งสวย, คลังสินค้าเป็นระเบียบ)
- **แหล่งฟรี:** Wikimedia Commons เริ่มที่ Featured pictures / Quality images / Valued images; ตรวจ license (CC0/CC BY/CC BY-SA) แล้วใส่เครดิต "ผู้ถ่าย/Wikimedia Commons, license" บนสไลด์ทุกภาพ
- **ดาวน์โหลด:** Commons API มักตอบ 429 → หาไฟล์ด้วย web search แล้วโหลดผ่าน `https://thumb.wikimedia.org/wikipedia/commons/thumb/{md5[0]}/{md5[0:2]}/{ชื่อไฟล์ urlencode}/{W}px-{ชื่อไฟล์}` (md5 ของชื่อไฟล์ที่แทนช่องว่างด้วย `_`; W = 1280/1920/3840) ใส่ User-Agent ที่บอกตัวตน; ตรวจ HTTP 200 + ขนาดภาพจริง
- **ปรับโทน:** soft-light tint + vignette ให้เข้าพาเลตแต่ภาพยังสวย — ห้าม duotone/ทับสีทึบจนภาพแบน; ข้อความบนภาพใช้ gradient เข้มเฉพาะบริเวณที่วางข้อความ
- **ตรวจก่อนใช้:** ทำ contact sheet ดูทุกภาพ แล้วถามตัวเอง "ใส่ในโบรชัวร์ธนาคาร/นิตยสารได้ไหม" ไม่ได้ = หาใหม่ ไม่ต้องรอผู้ใช้ติ
- Canva `generate-image` ใช้ได้เมื่อมีเครดิต (ระบุในรายงานว่าเป็นภาพ AI)

## 5.2 บทเรียนจากเดคเสนอสินเชื่อ (ผู้ใช้เลือกเอง, 2026-12-17)
- **ภาพเต็มขอบชนะภาพในกรอบ:** หน้าที่ผู้ใช้ชมคือภาพเต็มความสูงชิดขอบขวา (y 0→7.5) + คอลัมน์ข้อความซ้าย + แถบดำวิ่งไปชนภาพ; ภาพทับ master → วาด header/footer/เลขหน้าเองในคอลัมน์ข้อความ (สไลด์ไม่ใช้ master)
- **ปรับเฉพาะจุด ไม่รื้อทั้งเดค:** เมื่อทำสไตล์ใหม่แล้วผู้ใช้ชอบบางหน้า ให้คงเดคที่ผู้ใช้ชอบเดิมแล้วย้ายเฉพาะองค์ประกอบที่ชม; หลังเสนอสไตล์ใหม่ถามว่า "ชอบหน้าไหน" ก่อนรื้อทั้งชุด
- **ตัวหนังสือน้อย/ภาพนำ** อยู่ในสกิลแล้ว (Unslop + hero number) — ทำตั้งแต่รอบแรก ไม่ต้องรอผู้ใช้เตือน
- **Reference ใน Drive:** แกลเลอรีที่เป็น Google Doc → `download_file_content` (exportMimeType application/pdf) → `pdfimages -j -png` ได้ภาพครบ; ไฟล์ใหญ่เกิน export ไม่ได้ → ข้าม
- **ตรวจขั้นสุดท้าย "ถูกต้อง 100%":** (1) ดึงข้อความทุกสไลด์+notes จาก pptx (2) เทียบทุกตัวเลขกับไฟล์ที่ผู้ใช้ส่ง (memo/storyboard) และหน้า PDF ต้นฉบับ (3) คำนวณทุกสูตรซ้ำด้วยสคริปต์ (4) ตัวเลขที่ไม่อยู่ในไฟล์ผู้ใช้และตรวจไม่ได้ → แทนด้วยตัวเลขจากไฟล์ผู้ใช้ (5) ตรวจถ้อยคำที่ทำให้เข้าใจผิด เช่น "+30/ปี" (จริงคือปีแรก) หรือ "เงินสด X หลัง CAPEX" (จริงคือเงินสดปลายปี) (6) ใส่สิ่งที่ storyboard กำหนดให้ครบ (เช่น เกรด, เงื่อนไขเงินกู้) แล้ว render ดูใหม่ทุกหน้า

## 6. Animation (`scripts/animate.js` — post-process XML หลัง build)
- แก้ cNvPr id ซ้ำก่อน (pptxgenjs ใช้ id 25 ให้ Slide Number ซ้ำกับ shape อื่น)
- Transition ไม่ซ้ำทุกหน้า: base (`fade, push, wipe, split, pull, zoom`) + p14 ใน `mc:AlternateContent` มี Fallback fade (`prism, pan, conveyor, gallery, flythrough`) + Morph (`p159:morph`, ต้อง PowerPoint 2019/365)
- Entrance เล่นอัตโนมัติหลังเข้าสไลด์ (click-group onBegin + delay สะสม) เลือกเป้าด้วย **objectName** → ตั้ง objectName ทุกองค์ประกอบตอน build
- Effect library: fade, wipeR, wipeUp, float, slideL/R, zoom, circle, wheel, blinds, split, dissolve, strips, box — แต่ละหน้าใช้ชุดต่างกัน, stagger 200–380ms, dur 600ms
- เดคใหม่: แผนอัตโนมัติ (`planFor`) ทำงานเองเมื่อ PLANS ไม่ตรงชื่อ (บังคับด้วย env `ANIM_AUTO=1`); transition วนซ้ำทุก 12 หน้า; เขียน PLANS เองเมื่อต้องการคุมลำดับ (`names.js` แสดง id:name)
- ตรวจ: `animcheck.js` (id ไม่ซ้ำ, spid มีจริง, ลำดับ cSld→clrMapOvr→transition→timing) + `soffice --convert-to odp` แล้วนับ `anim:par` — **พรีวิวการเคลื่อนไหวจริงไม่ได้ใน LibreOffice/PDF ต้องให้ผู้ใช้เปิดใน PowerPoint**

## 7. Gotchas (เจอจริง)
- Placeholder ต้อง `align:'left'`; ไทยต้อง fontFace ทุก run; ห้าม `charSpacing` กับข้อความไทย (ถ่างเป็นตัวๆ)
- LibreOffice ตัดคำไทยกลางคำ → ใช้ `\n` กำหนดจุดขึ้นบรรทัด, NBSP ใน "EV 3.5" / "31 ธ.ค."; ขยายฟอนต์แล้วต้อง render ใหม่หาคำกำพร้า
- master background ใช้ `{data}` (ภาพ) หรือ hex — อย่าใส่ scheme color
- AI วาดตัวเลขในภาพผิดได้ (เคสต้นแบบ Solar: +337,918 ไม่ตรงสมมติฐาน) → ข้อความ/ตัวเลข/กราฟต้องเป็น native เสมอ
- ไฟล์อ้างอิงทั้งหน้าเป็นภาพ = แก้ไม่ได้ → แนวทาง Hybrid: AI ทำภาพ, PowerPoint ทำข้อความ

## 8. Quality checklist (ดูจากภาพ render ทุกหน้า)
- [ ] ไม่ล้น/ไม่ตัดกลางคำ/ไม่มีคำกำพร้า · [ ] องค์ประกอบตกแต่งไม่ทับ title/ตัวเลข/source · [ ] ไม่มีหน้าโล่ง (แผงมืดมีลายพื้นผิว, การ์ดมีลายน้ำ, กราฟมี annotation)
- [ ] สีตรงความหมายทุกหน้า · [ ] layout ไม่ซ้ำ · [ ] ทุกตัวเลขมี source; ความเห็นติดป้าย "ข้อสรุปของผู้จัดทำ"
- [ ] Unslop: ไม่มี gradient/แสงฟุ้ง/ไอคอนวงกลมหลายสี/pill ทุกใบ/หัวเรื่องสองสี/คำโฆษณา · สีเน้น 1 สี · กราฟหลัก 1 อัน · Template check ผ่าน
- [ ] check.js ผ่าน · [ ] animcheck ผ่าน + transition ไม่ซ้ำ · [ ] บอร์ดเทียบต้นแบบแนบในรายงาน

## 9. Scoring
Visual 20 · Layout 15 · Typography 10 · Color 10 · Image 10 · Storytelling 15 · Data 10 · Professional 10 — เขียนหลักฐานทุกหมวด; ไม่ได้เปิดใน PowerPoint จริง → Professional ≤ 8

## 10. ลิงก์เว็บแบบเคลื่อนไหว (Artifact) — ตัวหนังสือ/กราฟิกขยับได้
1. `node scripts/layers.js deck.pptx layers` → สร้าง var_00..var_K (ขั้นที่ k แสดงเฉพาะ k กลุ่มแรกตาม PLANS ใน animate.js; ซ่อนด้วย `hidden="1"` + ล้าง `<a:t>` เพราะ LibreOffice ไม่ซ่อน placeholder ด้วย hidden อย่างเดียว)
2. Render ทุก var ที่ scale 2 (1920×1080) — รันเบื้องหลัง (~17 ไฟล์ ≈ หลายนาที)
3. `node scripts/cut.js layers <web>` → base.jpg (พื้นหลังล้วน) + ชิ้นส่วน WebP โปร่ง (diff ระหว่างขั้น → alpha, ครอป bbox) + deck.json (ตำแหน่ง %, effect, เวลา)
4. `node recon.js <webDir> layers` ยืนยันว่าประกอบกลับ = ต้นฉบับ (mean diff ≈ 1–2, แสดง OK)
5. หน้าเว็บ `templates/web_player_index.html`: transition 12 แบบ (WAAPI) + Ken Burns ทั้งฉาก + แสงวาบ + ชิ้นส่วนเข้าตาม effect/เวลา + ปุ่ม ‹ ↻ Auto › เต็มจอ, คีย์บอร์ด, ปัด, deep link #sN, reduced-motion
6. ทดสอบในเครื่อง: `.claude/launch.json` รัน `node serve.js <webDir> 8765` แล้ว preview_start (ลิงก์ claude.ai ต้องล็อกอิน ทดสอบตรงไม่ได้) — ระวังแคช ใส่ `?v=n`
7. เผยแพร่: Artifact publish พร้อม `files` map (ทุก base/webp/deck.json; ลบไฟล์เก่าด้วย null) ≤ 255 ไฟล์ต่อครั้ง
- กับดัก: `.loading[hidden]{display:none}` ต้องประกาศเอง (CSS display ทับ attribute hidden); composite แล้ว resize ใน pipeline sharp เดียวกันไม่ได้

## 11. คลัง Reference + สร้างใหม่แบบ "ปรับตามหลักการ" (เพิ่ม 2026-12-13)
- **คลัง:** Google Drive › `Presentation Reference Library` (โฟลเดอร์ 01–12 ตามสไตล์) — รายละเอียด/ไอดี/ขั้นตอน: `references/REFERENCE_LIBRARY.md`; วิเคราะห์ Canva 9 เทมเพลต (สี/ฟอนต์/เลย์เอาต์/กราฟิก/แนวคิด + ตาราง pattern): `references/CANVA_TEMPLATES_ANALYSIS.md`
- **หลักสำคัญ:** reference = แหล่งหลักการ ไม่ใช่แม่แบบให้แทนข้อความ. ห้าม `copy-design` + แทนข้อความแล้วเรียกว่าออกแบบใหม่ (ผู้ใช้ติง "copy มาเหมือนเป๊ะ"). ทำได้เฉพาะเมื่อผู้ใช้ขอแบบนั้นชัดเจน และต้องบอกว่าหน้าตาเหมือนต้นฉบับ
- **Pattern ที่ถอดจาก reference (ใช้เป็นตัวเลือกเลย์เอาต์):** เฟรมคงที่ (แถบ/มุมสี+โลโก้มุมเดิม) · รูปทรงหลักเดียวต่อเดค (หกเหลี่ยม/เฉียง/วงกลมครอป/ขอบมน) · เฉดเดียว 3–5 ระดับ + 1 accent · สลับหน้ามืด/สว่างเพื่อจังหวะ · ตัวเลข/ตัวอักษรยักษ์เป็น hero · หัวข้อไทย + คำบรรยายอังกฤษ · KPI การ์ด 3–4 ใบ · เชฟรอน/Q1–Q4 · Venn · Gantt · เปรียบเทียบแย่ vs ดี · ภาพขาวดำ/โทนเดียวให้เข้าพาเลต
- **Canva ใช้ไม่ได้ (เครดิตหมด/ค้นคลังสาธารณะไม่ได้):** เขียนเดคด้วยโค้ด (pptxgenjs) + ภาพประกอบ SVG ตัวอย่างเต็ม: `templates/ai_teaching_example/` (12 สไลด์ 12 layout) ห้ามแต่งภาพถ่าย/ข้อมูลเอง
- **Render บน Linux (ไม่มี PowerPoint/Windows):** `apt-get update && apt-get install -y fonts-noto-core fonts-thai-tlwg` → วาง `scripts/fonts.conf.example` เป็น `~/.config/fontconfig/fonts.conf` (alias Leelawadee UI → Noto Sans + Noto Sans Thai) → `scripts/render_linux.sh deck.pptx outdir` (soffice→pdf→pdftoppm) → `node scripts/sheet_linux.js outdir sheet.png 3` แล้วดูภาพทุกหน้า. ฟอนต์ใน pptx ยังเป็น Leelawadee UI
- **บทเรียนจากรอบนี้:** ตัวเลข/% ในกล่องแคบตัดบรรทัดได้ → `wrap:false` + กล่องกว้างพอ; ก้านไทม์ไลน์สลับบน/ล่างต้องไม่ทะลุป้ายการ์ด; ขั้นบันไดต้องเว้นที่ให้ชิปล่างไม่ชนข้อความ; Noto Sans Thai เว้นช่องตัวเลขกว้างผิดปกติ → ใช้ Noto Sans นำหน้าใน alias
- **เก็บเดคเป็น reference:** pptx ≤ ~7 MB ต่อไฟล์ผ่าน Drive connector (เกิน → `node scripts/shrink_pptx.js in.pptx out.pptx` (ต้อง `npm i jszip sharp`) ย่อภาพ ข้อความ/เลย์เอาต์ไม่เปลี่ยน — ตรวจ render ก่อนอัปโหลด และติดป้าย "ย่อภาพ")
