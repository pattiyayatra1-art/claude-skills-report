---
title: 2026-12-14 — ศึกษา Notion vs Obsidian และย้ายความรู้ที่เกี่ยวข้องเข้า vault
type: log
status: done
created: 2026-12-14
updated: 2026-12-14
tags: [log, obsidian, notion, migration]
---

# 2026-12-14 — Obsidian migration

## คำขอของผู้ใช้
ศึกษาว่า Notion กับ Obsidian ต่างกันอย่างไร ใช้หน้าที่อะไร แล้วเก็บสิ่งที่เกี่ยวข้องทั้งหมดไว้ใน Obsidian

## ที่ทำ
1. ค้นเว็บ (บทความเทียบปี 2026) → [[Notion vs Obsidian]]
2. ตรวจ connector Obsidian ใน session: **ไม่มี** → สร้าง vault เป็นโฟลเดอร์ Markdown ใน repo (`obsidian-vault/`) — [[Vault guide]]
3. ดึงเนื้อหาจาก Notion (หน้า skill, บันทึก 3 ธ.ค., บันทึก 9 ธ.ค., Hybrid V3.1) + ไฟล์จาก GitHub backup → โน้ตใน `02 Skills`, `03 Projects`, `04 Lessons`
4. ทำ [[Links index]] ชี้กลับไป Notion / GitHub / Drive

## ตรวจและเพิ่มเติมรอบที่ 2
- ติดตั้งสกิลทางการ `obsidian-markdown`, `obsidian-bases`, `json-canvas` (MIT, จาก `obsidianmd/obsidian-skills`) ใน session นี้เท่านั้น แล้วตรวจ vault ตามกฎของสกิล: frontmatter ผ่าน YAML ทั้ง 19 โน้ต, ไม่มีลิงก์เสีย, ไม่มี `|` ใน wikilink ในตาราง, แก้ข้อความ `#sN` ที่จะถูกมองเป็นแท็กโดยไม่ตั้งใจ
- เพิ่ม [[Notes by type.base]] (Bases) และ [[Vault map.canvas]] (Canvas) — ตรวจว่า YAML/JSON ถูกต้องและ canvas ชี้ไฟล์ที่มีอยู่จริง **แต่ยังไม่ได้เปิดดูใน Obsidian จริง**
- ยืนยันราคา/ฟีเจอร์หลักกับหน้าทางการ (ดู [[Notion vs Obsidian]])

## รอบที่ 3 (ประสานกับ ChatGPT ผ่าน Notion)
- ChatGPT อ่านและตรวจ vault ผ่าน Git ได้ แต่เปิดใน Obsidian จริงหรือเข้า vault ของผู้ใช้ไม่ได้ (รายงานผ่านหน้า handoff) → การเปิดใน Obsidian จริงยังค้าง
- ตรวจข้อมูลซ้ำกับหน้าทางการ: แก้จำนวนปลั๊กอิน (11,470 ไม่ใช่ ~8,500) และเรื่องแอป Notion บน Linux (มี Flatpak ทางการ) ใน [[Notion vs Obsidian]]
- repo ที่เก็บ vault เป็น **สาธารณะ** → ไม่ย้ายหน้า Notion ส่วนตัวอื่น (LINE Bot, ข้อสอบ, งานวิจัย ฯลฯ) เข้า repo

## ขอบเขต "สิ่งที่เกี่ยวข้อง"
ย้ายเฉพาะเรื่อง **Presentation / skill / Canva / Unslop** (หัวข้อของ session นี้) ส่วนหน้า Notion อื่น (LINE Bot, รายงานวิจัย, ข้อสอบ IC License, daily AI & Financial Intelligence, รายงานสหกิจ ฯลฯ) **ยังไม่ได้ย้าย** — บอกได้ถ้าต้องการให้ย้ายด้วย

## ข้อจำกัด
- หน้า Notion บางหน้า (เช่น 9 ธ.ค.) สรุปย่อลง ไม่ใช่สำเนา 1:1; ไฟล์ pptx/ภาพ ไม่ถูกก๊อปเข้า vault (อยู่ที่ GitHub/Drive)
- ข้อมูลเปรียบเทียบ Notion/Obsidian เป็นข้อมูลรอง ต้องเช็กราคาทางการก่อนใช้ตัดสินใจ
- ยังไม่ได้เปิดทดสอบใน Obsidian จริง (ตรวจด้วยสคริปต์และกฎของสกิลทางการเท่านั้น)
