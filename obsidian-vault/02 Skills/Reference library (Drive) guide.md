---
title: คลัง Reference (Google Drive) — วิธีใช้
type: skill
status: done
created: 2026-12-14
updated: 2026-12-14
tags: [skill, presentation, reference]
source: GitHub presentation-references/skill-backup/pro-presentation-design-th/references/REFERENCE_LIBRARY.md
---

> [!info] สำเนาเต็มจาก skill backup — ภาพรวม: [[pro-presentation-design-th]]

---

# คลัง Reference (Google Drive) — วิธีค้นหาและใช้

**ที่เก็บหลัก:** Google Drive › `Presentation Reference Library` (id `1O1Tg8Kp5ReD4KN5IqYFp_1KzR2qtT7ce`)
โฟลเดอร์ย่อยแยกตามสไตล์: 01_Corporate Modern · 02_Consulting Style · 03_Premium Luxury · 04_Editorial Design · 05_Future Technology · 06_Keynote Minimal · 07_Sustainability · 08_Financial Institutional · 09_Swiss Modernist · 10_Cinematic · 11_Academic Professional · 12_Startup Pitch
เอกสารเดิมในคลังเป็น Google Doc ชื่อ `Deck Reference — <ชื่อ>` / `... Gallery`

## รายการที่เพิ่มเมื่อ 2026-12-13
| ที่เก็บ | id | เนื้อหา |
|---|---|---|
| `11_Academic Professional/AI Teaching Students — Reference` | `1ntYyqcN5vfkfoITsZOpg8tJen5waboSx` | deck เขียนด้วยโค้ด 12 สไลด์ (pptx+pdf+contact sheet) + บันทึก Canva deck `DAHdj-DSLUU` |
| `Canva Templates (ผู้ใช้อัปโหลด 2026-12-13)` | `1fr3Pz-QkJQCNzObx8nUVtua2SnViszDh` | เทมเพลต Canva 9 ไฟล์ (บางไฟล์ย่อภาพ) + contact sheet + เอกสารวิเคราะห์ `00_วิเคราะห์ Reference…` |

เอกสารวิเคราะห์ฉบับเต็มอยู่ใน `references/CANVA_TEMPLATES_ANALYSIS.md` (เปิดอ่านเมื่อต้องเลือก pattern)

## ขั้นตอนใช้งาน (ก่อนสร้างเดคใหม่) — เป็นด่านบังคับ ห้ามข้าม
**ต้องทำ 1–2 แล้ว "ดูภาพจริง" + ส่งบรีฟให้ผู้ใช้ก่อนสร้างเต็ม:** ดาวน์โหลด contact sheet/preview ของ reference ที่เลือก (`download_file_content` → บันทึกในโฟลเดอร์งาน) แล้วเปิดด้วย Read เป็นภาพ; บรีฟ = ดูชิ้นไหน · หลักการที่เอา · ส่วนที่ต่างจากต้นฉบับ. เปิดภาพไม่ได้ → บอกว่ายังไม่ได้ดูภาพ.
1. ถามหัวข้อ/ผู้ฟัง/สไตล์ → `search_files` ใน Drive: `'<folderId>' in ancestors` เลือกโฟลเดอร์สไตล์ที่ใกล้ที่สุด + เปิด `00_วิเคราะห์ Reference…`
2. เลือก 1–2 reference แล้วดึง **หลักการ** (เฟรมคงที่, รูปทรงหลัก, ระบบสี, ลำดับขั้นข้อมูล, ประเภทสไลด์) — **สร้างใหม่ ห้ามคัดลอก/แทนข้อความลงเทมเพลตแล้วอ้างว่าออกแบบเอง** (ผู้ใช้ติงเรื่อง "copy มาเหมือนเป๊ะ")
3. ปรับให้เข้ากับเนื้อหา/แบรนด์ผู้ใช้ (สี ฟอนต์ อารมณ์) ตาม design system ของสกิลนี้
4. หลังเดคเสร็จและผู้ใช้สั่ง "ทำเป็น reference": เก็บ pptx (≤7 MB; เกินให้ `scripts/shrink_pptx.js`) + contact sheet + บันทึกสั้น (แนวคิด/สี/ฟอนต์/ประเภทสไลด์/ข้อจำกัด) ลงโฟลเดอร์สไตล์ที่เหมาะสม

## ข้อจำกัดที่เจอจริง
- Canva MCP ค้นได้เฉพาะ design/brand template ในบัญชีผู้ใช้ — **ค้นคลังเทมเพลตสาธารณะของ Canva ไม่ได้**; ให้ผู้ใช้กด "Customize this template" แล้วส่งลิงก์ หรือส่งไฟล์ pptx มาแทน
- `export-design` ให้ลิงก์ที่ `export-download.canva.com` ซึ่งเครือข่ายเครื่อง cloud บล็อกเป็นค่าเริ่มต้น (ต้องผู้ใช้อนุมัติเพิ่มโฮสต์ที่หน้าต่างอนุมัติ)
- `create-design` ของ Canva ใช้เครดิต AI → `quota_exceeded` แล้วหยุด ไม่ลองซ้ำ
- Drive connector อัปโหลดได้ ≤ ~7 MB ต่อไฟล์
- Render บน Linux ไม่มีฟอนต์ Canva/Leelawadee → ภาพ render เป็นฟอนต์ทดแทน (ดู `scripts/fonts.conf.example`); ไม่ได้เปิดใน PowerPoint จริง
