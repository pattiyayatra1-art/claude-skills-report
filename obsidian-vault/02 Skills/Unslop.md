---
title: Unslop — สกิลลดความเป็น AI ใน UI/สไลด์
type: skill
status: done
created: 2026-12-14
updated: 2026-12-14
tags: [skill, unslop, design, ai-tells]
source: https://github.com/heydamir/unslop
license: CC BY 4.0
---

# Unslop

- **คืออะไร**: สกิลสาธารณะของ Damir Sokolovsky (@heydamir) เปลี่ยน UI ที่ "ดูเป็น AI" (ไล่สีม่วง, glow, gradient text, อีโมจิเป็นป้าย, "New ✨", บล็อบเงา ฯลฯ) ให้มีบุคลิกเฉพาะ โดยหา Direction จากตัวผลิตภัณฑ์ก่อน แล้วแก้ตามลำดับ: spacing → color → icons → copy → type → layout → details → visuals → motion
- **ต้นฉบับ**: github.com/heydamir/unslop (commit 896748a ที่อ่าน) — สัญญาอนุญาต **CC BY 4.0** ต้องคงเครดิต
- **ติดตั้ง**: `claude plugin install unslop --marketplace heydamir/unslop` (ใน session นี้ติดตั้งแบบ cp ไป `~/.claude/skills/unslop` — อยู่เฉพาะเครื่อง session)
- **ที่มาของการใช้**: ผู้ใช้เห็นคลิป Instagram → ขอให้ติดตั้งสกิลตรวจ AI เพื่อลดความ "AI" ของสไลด์ (13 ธ.ค. 2569)
- **ฉบับสำหรับสไลด์**: [[Unslop for slides]] — Direction 5 บรรทัด (Product / Character / World / Moments / Signature) + ตาราง "สัญญาณ AI → วิธีแก้"
- **ผลลัพธ์**: เดค [[Supalai annual report deck]] v1 → v2 (พื้นเรียบ ตัวเลขเป็นพระเอก ledger แทนการ์ด สีเน้นเดียว)

## ข้อจำกัด
- ต้นฉบับออกแบบสำหรับ UI เว็บ/แอป — ฉบับสไลด์เป็นการดัดแปลงหลักการ
- ใช้ตรวจจากภาพ render (ฟอนต์จริงอาจต่าง) และยังไม่ได้ทดสอบกับผู้ชมจริง

เกี่ยวข้อง: [[pro-presentation-design-th]] · [[Presentation design lessons]]
