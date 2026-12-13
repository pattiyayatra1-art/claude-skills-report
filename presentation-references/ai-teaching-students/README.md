# Reference deck: การสอนนักศึกษาให้ใช้ AI

**ใช้เป็นต้นแบบการจัดวาง (reference) เท่านั้น — ไม่ใช่เนื้อหาสำเร็จรูป.** สร้างใหม่ด้วยโค้ด (pptxgenjs) ตามสกิล `pro-presentation-design-th`
โดยถอดหลักการจากเทมเพลต Canva (ไม่ลอกหน้าตา) 12 สไลด์ ฟอนต์ Leelawadee UI พาเลต 5 สี (Navy/Green/Teal/Amber/Coral)

| # | ประเภท | รูปแบบการจัดวาง |
|---|--------|-----------------|
| 1 | Cover (มืด) | วงแหวนเรืองแสง + ภาพประกอบแล็ปท็อปด้านขวา + ชิปสามหัวข้อ |
| 2 | Executive summary | การ์ด 4 แถวไอคอนข้าวหลามตัด + แผง navy มุมโค้ง |
| 3 | Divider | แผงเฉียง + เส้นนีออน + เลขส่วนใหญ่ + รายการหัวข้อ |
| 4 | Problem | แผง navy (วงกลมซ้อน) + 3 การ์ดพร้อมแถบสี |
| 5 | Key insight (มืด) | ข้อความยักษ์ + 3 การ์ดกระจกขอบสี |
| 6 | Comparison | สองคอลัมน์สี + ป้ายหัวข้อกลาง |
| 7 | Process A | วงกลมเลขบนเส้นประ + กล่องตัวอย่าง |
| 8 | Process B | บล็อกขั้นบันไดไต่ระดับ + ชิปกิจกรรม |
| 9 | Data viz | แท่ง native (shape) + แผงสรุป |
| 10 | Timeline (มืด) | เส้นเรืองแสง + การ์ดสลับบน/ล่าง |
| 11 | Risks / Recommendation | 4 คอลัมน์หัวสี ความเสี่ยง/วิธีรับมือ + แถบสรุป |
| 12 | Closing | bookend: ภาพประกอบซ้าย ข้อความขวา |

## สร้างใหม่ (Linux)
```
npm i pptxgenjs sharp react react-dom react-icons
NODE_PATH=$PWD/node_modules node source/build.js deck.pptx
# render ตรวจ: ใช้ fonts.conf (alias Leelawadee UI -> Noto Sans + Noto Sans Thai)
./source/render.sh deck.pptx out && NODE_PATH=$PWD/node_modules node source/sheet.js out out/sheet.png 3
```

## บทเรียน
- ตัวเลขหลายหลัก/`%` ในกล่องแคบอาจตัดบรรทัด → ใช้ `wrap:false` + กล่องกว้างพอ
- ใช้ Noto Sans เป็นตัวแทน Leelawadee ตอน render (ตัวเลขของ Noto Sans Thai เว้นช่องกว้างผิดปกติ)
- ภาพประกอบใช้ SVG วาดด้วยโค้ด (ไม่มีภาพถ่าย เพราะเครดิต Canva หมด)
- การ์ดบน/ล่างที่สลับกัน ต้องไม่ให้เส้นก้านทะลุป้ายหัวการ์ด

## ข้อจำกัดที่ตรวจสอบจริง
- Render ด้วย LibreOffice + ฟอนต์ทดแทน; **ยังไม่ได้เปิดใน PowerPoint จริง**; ไม่ได้ใส่ animation/transition
- ตัวเลขร้อยละในสไลด์ 9 และจำนวนสัปดาห์ในสไลด์ 10 เป็นตัวอย่างข้อเสนอ ไม่ใช่ข้อมูลจริง
