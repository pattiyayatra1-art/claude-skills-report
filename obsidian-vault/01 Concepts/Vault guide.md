---
title: Vault guide — วิธีใช้ vault นี้
type: concept
status: done
created: 2026-12-14
updated: 2026-12-14
tags: [obsidian, vault, guide]
---

# Vault guide

## วิธีเปิด
1. โคลน/ดาวน์โหลด repo `pattiyayatra1-art/claude-skills-report` (branch `claude/happy-thompson-rq7gr0`) หรือก๊อปเฉพาะโฟลเดอร์ `obsidian-vault/`
2. เปิด Obsidian → *Open folder as vault* → เลือกโฟลเดอร์ `obsidian-vault`
3. เริ่มที่ [[Home]]

> [!note] ทำไมเป็นโฟลเดอร์ในรีโป
> Obsidian ไม่มีตัวเชื่อมให้ใช้ใน session คลาวด์นี้ vault จึงสร้างเป็นไฟล์ Markdown ตรง ๆ (นี่คือรูปแบบที่ Obsidian ใช้อยู่แล้ว) ถ้าต้องการให้ไฟล์อยู่ในเครื่องของคุณโดยตรง ต้องอนุญาตให้ session เชื่อมโฟลเดอร์ในเครื่องก่อน

> [!warning] เปิดทั้งโฟลเดอร์เป็น vault
> ไฟล์ `Vault map.canvas` และ `Notes by type.base` อ้างพาธจาก **รากของ vault** เปิดโฟลเดอร์ `obsidian-vault` เป็น vault โดยตรง ถ้าเอาไปวางเป็นโฟลเดอร์ย่อยใน vault เดิม Canvas จะหาไฟล์ไม่เจอ (ต้องแก้พาธ `file` ใน `.canvas` ให้ขึ้นต้นด้วยชื่อโฟลเดอร์ย่อย และจำกัด filter ของ `.base` ด้วย `file.inFolder("ชื่อโฟลเดอร์")`) — ข้อสังเกตนี้มาจาก ChatGPT ผมตรวจโครงสร้างไฟล์แล้วเห็นว่าถูกต้อง

## โครงสร้าง
| โฟลเดอร์ | เก็บอะไร |
| --- | --- |
| `00 Home` | หน้าแรก/แผนที่ ([[Home]]) |
| `01 Concepts` | หลักการ/ความรู้ทั่วไป เช่น [[Notion vs Obsidian]] |
| `02 Skills` | สกิลและ workflow |
| `03 Projects` | งานแต่ละชิ้น |
| `04 Lessons` | บทเรียนรวม |
| `05 Links` | ลิงก์/ไอดีไปยัง Notion, GitHub, Drive |
| `06 Log` | บันทึกตามวัน |

## Properties (frontmatter) ที่ใช้
- `type`: concept / skill / project / lesson / links / log / index
- `status`: done / active / draft
- `created`, `updated`: วันที่ (ค.ศ. YYYY-MM-DD)
- `tags`: ใช้ tag ภาษาอังกฤษตัวเล็ก เช่น `presentation`, `skill`
- `source`: ที่มาหลัก (Notion / GitHub / Drive)

## กติกา
- หนึ่งเรื่อง = หนึ่งโน้ต (อัปเดตโน้ตเดิม ไม่สร้างซ้ำ)
- ลิงก์ด้วย `[[ชื่อโน้ต]]`
- ตัวเลข/ข้อเท็จจริงต้องมีที่มา — ถ้าไม่ได้ตรวจ ให้เขียนว่าไม่ได้ตรวจ
- Notion และ vault นี้ไม่ซิงก์กันเอง: เมื่อมีความคืบหน้า ให้แก้ทั้งสองที่หรือเลือกที่เดียวเป็นแหล่งความจริง (ดู [[Notion vs Obsidian]])
- Tip: เปิด Bases/Dataview-style view จาก properties ด้านบนเพื่อดูรายการโปรเจกต์ตาม `status`
