---
title: Hybrid Real Photo Graphic Pro V3.1 — AI Design First + Graphic Preservation
type: skill
status: active
created: 2026-12-14
updated: 2026-12-14
tags: [skill, presentation, real-photo, compositing]
source: Notion (หน้าย่อยของ pro-presentation-design-th, แก้ไขล่าสุด 10 ธ.ค. 2569)
---

# Hybrid Real Photo Graphic Pro V3.1

ใช้เมื่อผู้ใช้สั่ง "สร้าง presentation หัวข้อ … โดยใช้ภาพจริง" (Real Photo Replacement) — ไม่เปลี่ยนสกิลหลัก [[pro-presentation-design-th]] และไม่แทน workflow แบบ native editable slides. ค่าเริ่มต้น 16:9, PNG 1920×1080, ทำทีละหน้า, ส่งภาพ composite สำเร็จหนึ่งภาพต่อหน้า (ต้นแบบ AI เป็นงานระหว่างทาง)

## Workflow (ทำตามลำดับ)
1. **Research** — ผู้ฟัง/วัตถุประสงค์/ข้อมูลปฐมภูมิ ตรวจตัวเลข ชื่อ วันที่ หน่วย เก็บแหล่งอ้างอิง
2. **Storyboard** — ทุกหน้า: title, key message, ข้อความจริงบนภาพ, หลักฐาน, visual direction, source, เลขหน้า
3. **Real image selection** — ภาพผู้ใช้ก่อน → ภาพทางการ/แหล่งที่อนุญาต; ตรวจเนื้อหา สถานที่ ความละเอียด เครดิต ใบอนุญาต; ไม่ลบลายน้ำ; ทำ asset register
4. **Adaptive Visual Design** — ธีม/อารมณ์รายหน้า สกัดสีเด่น 4–5 สีจากภาพจริง
5. **Pre-generation gate** — ตรวจข้อความ/แหล่งข้อมูล/จำนวนช่องภาพเท่ากับ asset จริง
6. **AI Design First** — สร้างต้นแบบเต็มสไลด์ด้วย image generation (บันทึก original prototype ห้าม overwrite)
7. **Layout & mask analysis** — พิกัดช่องภาพ, trace polygon/Bézier, supersample alpha 3–4×, protect mask
8. **Real Photo Replacement** — Pillow/NumPy, crop/resize รักษาสัดส่วน, `scripts/replace_photos.py`
9. **Graphic Preservation V3.1** — เริ่มจากต้นแบบเดิมเสมอ ล็อกพิกเซลนอก mask
10. **Post-generation QC** — pixel difference ที่ native resolution (นอก mask = 0) + ตรวจด้วยตาทุกช่อง (ตัวเลข pixel อย่างเดียวไม่เท่ากับผ่าน)
11. **Output** — ส่งภาพ composite สุดท้ายหนึ่งภาพ, ระบุข้อจำกัดตรง ๆ
12. **Sequential** — "ต่อ" / "แก้" / "สถานะ" / "รวม" (รวม PPTX เมื่อครบ; ไม่อ้างว่าแก้ตัวอักษรแยกได้ใน image-only PPTX)

## Recovery
ภาพถูกปฏิเสธ → ไม่หลบเลี่ยง ใช้ asset ที่อนุญาต · นำเข้า asset ไม่ได้ → รายงาน blocker ไม่สร้างภาพจำลองแทนโดยไม่แจ้ง · สีชนกัน → สกัด palette จากภาพจริงใหม่ · กราฟิกเพี้ยน → trace mask ใหม่จาก original

## Benchmark (True Digital Park, ธ.ค. 2569)
สไลด์ 2 = Perfect (frameless เต็มภาพ) · สไลด์ 7 = อนุมัติแนว AI-first แล้วแทนด้วยภาพสถานที่จริง · สไลด์ 10 V3.1 ยืนยัน 743,034 พิกเซลที่ป้องกันไว้ไม่เปลี่ยน (100% นอก mask) แต่ soft transition ยังมีเศษรายละเอียด AI · สไลด์ 11 อนุมัติแนว graphic-preservation · สไลด์ปิด = Perfect แต่ **ไม่มีหลักฐาน provenance ของการ composite** → ถือเป็น visual reference เท่านั้น

## ใช้ helper
```bash
python scripts/replace_photos.py layout.json --output final.png --report qc.json
python scripts/replace_photos.py --self-test
```
โค้ดอยู่ที่ GitHub `pattiyayatra1-art/pro-presentation-design-th` (skills/hybrid-real-photo-graphic-pro-v3.1) — ต้องรันทดสอบในสภาพแวดล้อมจริงก่อนอ้างว่าผ่าน (ดู [[Links index]])
