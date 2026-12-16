# ตัวอย่างตัดต่อคลิปรีวิวลิปแนวตั้งด้วย ffmpeg

Pipeline ตัดต่อคลิปสั้น 9:16 สำหรับรีวิวความงาม

- จัดลำดับให้ hook มาก่อน: เปิดด้วยผลลัพธ์ แล้วค่อยตัดกลับมาที่ขั้นตอน
- เร่งความเร็วช่วงเปิดตัวสินค้า และใส่ punch-in หรือซูมช้า ๆ ด้วย `zoompan`
- ข้อความไทยวาดด้วย Chromium (Playwright) เป็น PNG โปร่งใส ให้สระและวรรณยุกต์วางถูกตำแหน่ง ใช้ฟอนต์ Kanit (OFL)
- ใส่เสียงวูชสังเคราะห์ตรงจุดตัด และปรับความดังเป็น −14 LUFS
- ข้ามทรานซิชันเสียที่ซ่อนอยู่ในต้นฉบับ: ตรวจด้วยการดูเฟรมทีละเฟรมก่อนเลือกจุดตัด

## เวอร์ชัน

### v2 (baseline)
- `scripts/render_overlays.js` / `scripts/build.sh`
- Kanit pill-box overlays, ซูม zoompan, เสียงวูช

### v3 (AI-slop fix)
- `scripts/render_overlays_v3.js` / `scripts/build_v3.sh`
- ตัดจุดให้ตรงจังหวะเพลง (accent grid ~1.35s), เปลี่ยนฟอนต์เป็น Mitr ให้ตรงสไตล์ครีเอเตอร์
- ตรวจด้วย AI-slop audit → `AI_SLOP_AUDIT.md`

### v4 (creative effects)
- `scripts/render_overlays_v4.js` / `scripts/build_v4.sh`
- Zoom-out reveal ตอนเปิด (1.12× → 1.0× ease-out)
- Warm light leak flash ตรงจังหวะ accent ใน C (output ~4.1s)
- White camera flash ที่จุดตัด D→E (output ~7.8s)
- Colour swatch label "โทนชมพูอมน้ำตาล" พร้อม sparkles (output ~8.2s)
- SFX สังเคราะห์ (shimmer + chime) ผูกกับเอฟเฟกต์

### Paw palette (คลิปดิบ 3 นาที → 14 วินาที, สไตล์ช่อง @_.suthida)
- `scripts/build_paw.sh <raw.mp4> <out.mp4>`, `scripts/render_overlay_paw.js`, `scripts/music_paw.py`
- สไตล์มาจากการดูคลิปจริงของช่อง 3 คลิป: ฮุกเป็นภาพผลลัพธ์ + ไฟกะพริบมืดวาบ, ฮาร์ดคัต 1.5-2 วินาที, ดิสโซลฟ์ 1 จุด, กราฟิกชื่อสินค้ากลางบนนิ่งตลอดคลิป (ไม่มีแอนิเมชัน), สติกเกอร์สินค้า + วงกลมสวอทช์, เพลงล้วนไม่มี SFX
- เพลงรองพื้น 120 BPM สังเคราะห์ด้วย numpy (ชั่วคราว ควรเปลี่ยนเป็นเสียงที่กำลังนิยมตอนโพสต์); ทุกจุดตัดอยู่บนบีต
- ชื่อแบรนด์อ่านไม่ได้จากตลับ จึงใช้ชื่อแบบอธิบายสินค้า แก้ได้ที่ค่า `TEXT` ใน `render_overlay_paw.js`

สคริปต์ใช้พาธของเซสชันที่สร้างมัน ถ้าจะใช้กับคลิปอื่นให้แก้ `S`, `V` และตาราง `SEGS`

ไฟล์วิดีโอและภาพที่ render แล้วไม่ได้เก็บใน repo เพราะต้นฉบับเป็นคลิปของบุคคลอื่น
