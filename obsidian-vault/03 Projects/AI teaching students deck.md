---
title: เดค reference — การสอนนักศึกษาให้ใช้ AI
type: project
status: done
created: 2026-12-14
updated: 2026-12-14
tags: [project, presentation, reference, ai-teaching]
source: GitHub presentation-references/ai-teaching-students + canva-ai-teaching-students
---

# เดค reference: การสอนนักศึกษาให้ใช้ AI

## เรื่องราว (ผู้ใช้ชี้แจงชัด)
- ผู้ใช้ **ไม่ได้ต้องการสร้างเดคนี้เป็นงานสำเร็จรูป** — ต้องการให้เก็บเดคที่สร้างจากเทมเพลต Canva เป็น **reference** สำหรับการสร้าง presentation ครั้งถัดไปด้วย Claude (สร้างใหม่ ปรับตามหลักการ)
- มี 2 เวอร์ชัน:
  1. **Canva deck** (ID `DAHdj-DSLUU`, 10 หน้า) — สร้างด้วย `copy-design` + แทนข้อความ → ผู้ใช้ติว่า "copy มาเหมือนเป๊ะ" → บทเรียนในสกิล: ห้ามทำแบบนี้ถ้าผู้ใช้ไม่ขอ
  2. **เดคเขียนด้วยโค้ด** (pptxgenjs, 12 สไลด์ 12 layout) — สร้างใหม่ตามหลักการ ใช้เป็น reference หลัก

## 12 layout ของเดคโค้ด
ปก (มืด) · สรุปผู้บริหาร · Divider · Problem · Key insight (มืด) · Comparison · Process A · Process B · Data viz (native shape) · Timeline (มืด) · Risks/Recommendation · Closing (bookend)

## ข้อจำกัดที่ตรวจจริง
- render ด้วย LibreOffice + ฟอนต์ทดแทน; ยังไม่ได้เปิดใน PowerPoint; ไม่มี animation
- ตัวเลขร้อยละ (สไลด์ 9) และจำนวนสัปดาห์ (สไลด์ 10) เป็นตัวอย่างข้อเสนอ ไม่ใช่ข้อมูลจริง
- ไฟล์ pptx ของ Canva deck `DAHdj-DSLUU` ยังไม่ได้เก็บ (โหลดจาก `export-download.canva.com` ไม่ได้ ผู้ใช้ไม่อนุญาตโฮสต์) — ผู้ใช้ดาวน์โหลดเองได้จาก Canva แล้วอัปโหลดมา

## ที่เก็บ
GitHub `presentation-references/ai-teaching-students/` (README, pptx, preview, source) · Google Drive `AI Teaching` reference folder ([[Links index]])

เกี่ยวข้อง: [[Canva templates analysis]] · [[pro-presentation-design-th]]
