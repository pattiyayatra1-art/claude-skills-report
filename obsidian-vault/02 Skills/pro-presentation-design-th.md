---
title: pro-presentation-design-th — ภาพรวมสกิล
type: skill
status: active
created: 2026-12-14
updated: 2026-12-14
tags: [skill, presentation, pptx, thai]
source: Notion หน้า "pro-presentation-design-th" + GitHub skill-backup
---

# pro-presentation-design-th

สกิลสร้างเดคนำเสนอมืออาชีพ/ผู้บริหาร (ภาษาไทย) เป็น `.pptx` แก้ไขได้ — ฉบับเต็ม: [[pro-presentation-design-th SKILL (full)]]

## ด่านที่ต้องผ่านก่อนสร้างเดค (ตามที่ผู้ใช้กำหนด)
1. **ด่าน Reference** — ต้องอ่านเอกสาร reference **และดูภาพตัวอย่าง** ก่อนสร้างทุกครั้ง (ผู้ใช้ย้ำ 13 ธ.ค. 2569) แล้วสร้างใหม่ตาม "หลักการ" ไม่ใช่ `copy-design` + แทนข้อความ (ดู [[Canva templates analysis]], [[Reference library (Drive) guide]])
2. **ด่าน Unslop** (เพิ่ม 14 ธ.ค. 2569 ผู้ใช้อนุมัติ) — เขียน Direction 5 บรรทัด → audit "สัญญาณ AI" หลัง render รอบแรก → Template check ก่อนส่ง ดู [[Unslop for slides]]
3. อ่านความชอบ/ข้อที่ผู้ใช้เคยไม่โอเค (⓪.2–⓪.4 ใน SKILL.md) มาใช้คู่กันตั้งแต่รอบแรก

## Workflow ย่อ
ผู้ฟัง+การตัดสินใจ → action title ทั้งเดค → ข้อมูล+แหล่งที่มา → reference → Direction (Unslop) → design system → สร้างด้วย pptxgenjs → render ดูทุกหน้า → audit AI tells → แก้ → (เทียบต้นแบบ/ให้คะแนน) → `animate_calm.js` + `animcheck.js` → `check.js` → ส่ง pptx (+ pdf)

## เครื่องมือ/ไฟล์สำคัญ (ใน repo skill backup)
- `scripts/animate.js` · `scripts/animate_calm.js` (Fade/Push/Wipe/Split + float entrance) · `animcheck.js` · `check.js`
- `scripts/render_linux.sh`, `sheet_linux.js`, `fonts.conf.example` (render บน Linux)
- `scripts/shrink_pptx.js` (ย่อ pptx ให้ ≤ ~7 MB สำหรับ Drive connector)
- `templates/` — `build_deck_example.js`, `ai_teaching_example/`, `unslop_annual_report_example/`, aurelia/darksignal/secondlook ฯลฯ

## สถานะ/ข้อจำกัดที่ยังค้าง
- ยังไม่ได้เปิดเดคใน PowerPoint จริง (render ผ่าน LibreOffice + ฟอนต์ทดแทน)
- Skill อยู่ในสำเนาปลั๊กอินบนเครื่อง อาจถูกเขียนทับเมื่อปลั๊กอินซิงก์ → ใช้ GitHub backup + Notion เป็นสำเนาสำรอง ([[Links index]])
- กฎเหล็กข้อมูล: ไม่แต่งตัวเลข/แหล่งอ้างอิง; ตัวเลขที่คำนวณเองติดป้าย "(คำนวณ)"

## เกี่ยวข้อง
[[Hybrid Real Photo Graphic Pro V3.1]] · [[Presentation design lessons]] · [[Supalai annual report deck]] · [[Skill development log 3 Dec 2569]] · [[Training report]]
