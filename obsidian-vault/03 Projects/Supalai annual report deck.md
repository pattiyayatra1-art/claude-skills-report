---
title: เดคสรุปรายงานประจำปี Supalai ปี 2568 (v1 → v2 unslop)
type: project
status: done
created: 2026-12-14
updated: 2026-12-14
tags: [project, presentation, supalai, annual-report, unslop]
source: Notion (หน้า pro-presentation-design-th) + GitHub unslop-for-slides
---

# เดคสรุปรายงานประจำปี Supalai FY2568

## สถานะ
- **v1** (13 ธ.ค. 2569): สร้างแล้วส่งผู้ใช้ — ผู้ใช้ติว่า **"ดู AI เกินไป"** (พื้นไล่สี+แสงฟุ้ง, ภาพตึกเรืองแสง, การ์ดมุมโค้งเท่ากัน+ไอคอนวงกลมหลายสี, pill % ทุกใบ, หัวเรื่องสองสี, ตัวเลขนีออน, คำโฆษณา)
- **v2 (unslop)**: สร้างใหม่ 12 สไลด์ ส่งผู้ใช้แล้ว — `Supalai_AnnualReport2568_Summary_v2_unslop.pptx` (109,467 ไบต์)
- ยังไม่ได้เปิดใน PowerPoint จริง (render ด้วย LibreOffice ฟอนต์ Caladea/Noto ทดแทน)

## Direction ของ v2 (คัดจากหัวไฟล์ `build.js` — ตาม [[Unslop for slides]])
- **Product**: สรุปรายงานประจำปีของผู้พัฒนาอสังหาฯ ไทย สำหรับผู้บริหาร/นักลงทุน
- **Character**: เรียบ แม่นยำ อบอุ่นเล็กน้อย (เหมือนรายงานประจำปีที่พิมพ์)
- **World**: กระดาษ หมึก แบบก่อสร้าง (accent เดียว = สีอิฐ วัสดุของงานก่อสร้าง)
- **Moments**: ตัวเลขใหญ่แบบสิ่งพิมพ์ + กราฟที่ใช้สีเน้นเพียงจุดเดียว
- **Signature**: เส้นบอกขนาด (dimension line) แบบแปลนสถาปัตย์

## ดีไซน์
- Palette: paper `F7F4EE` · ink `1F1B16` · accent brick `B4452A` · neutral `C9C0B1`
- ฟอนต์: Cambria สำหรับตัวเลข + Leelawadee UI สำหรับไทย
- Transition แบบ calm: Fade / Push / Wipe / Split + float entrance (`animate_calm.js`)
- โครง 12 สไลด์: ปก (ink) → สรุปผู้บริหาร (ledger) → ตัวเลข hero → กราฟ 5 ปี → พรีเซล + แท่งสัดส่วน → โครงการเปิดใหม่ → ออสเตรเลีย → ความแข็งแกร่งการเงิน → backlog → เงินปันผล → เป้าปี 2569 → ปิด + แหล่งที่มา
- ข้อมูลมาจากเอกสารบริษัท/ตลท. (ระบุในหน้า 12 ของเดค); ค่าที่คำนวณเองติดป้าย "คำนวณโดยผู้จัดทำ" — **ไม่ได้ตรวจตัวเลขซ้ำกับต้นฉบับในรอบทำ Obsidian นี้ (โน้ตนี้ไม่ได้ทวนตัวเลขรายหน้า)**

## การตรวจ (ทำแล้ว)
- render ≥3 รอบ ดูภาพทุกหน้า แก้ label ห่อบรรทัด/ชนกัน/หัวเรื่องตกบรรทัด
- `animcheck.js` ทั้ง 12 สไลด์ผ่าน (dupShapeIds=0, dupCTnIds=0, spidMissing=0, orderOK=true)
- `check.js`: xmlParts 80, parseErrors 0, slides 12

## บทเรียน
ดู [[Presentation design lessons]] (หัวข้อ Unslop และ render/ฟอนต์)

## ไฟล์
- GitHub: `presentation-references/unslop-for-slides/templates/unslop_annual_report_example/build.js`
- ไฟล์ pptx ส่งผ่านแชต (ไม่อยู่ใน repo)
- ลิงก์: [[Links index]] · เกี่ยวข้อง [[Unslop]] · [[pro-presentation-design-th]]
