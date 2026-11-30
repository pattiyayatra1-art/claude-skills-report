# ศึกษาวิธีสร้างภาพของ GPT (GPT-4o → gpt-image-1 → gpt-image-2.x)

วันที่ค้นข้อมูล: 2026-11-30

> **หมายเหตุความน่าเชื่อถือ:** OpenAI ไม่เปิดเผยสถาปัตยกรรมภายในอย่างละเอียด
> ส่วนที่ระบุว่า "ยืนยันแล้ว" มาจากเอกสารทางการของ OpenAI ส่วนที่ระบุว่า "การคาดการณ์" มาจากงานวิเคราะห์ภายนอก ไม่ใช่ข้อมูลทางการ

## 1. หลักการทำงาน

### ยืนยันแล้ว (เอกสารทางการ OpenAI)
- 4o image generation เป็น **autoregressive model ที่ฝังอยู่ใน GPT-4o โดยตรง** ต่างจาก DALL·E ที่เป็น diffusion model แยกต่างหาก
  ([System Card Addendum](https://deploymentsafety.openai.com/4o-native-image-generation/introduction))
- GPT-4o เป็น "autoregressive omni model" ฝึกแบบ end-to-end ข้ามข้อความ ภาพ เสียง ใช้โครงข่ายเดียวกันประมวลผลทุก modality
  ([GPT-4o System Card](https://arxiv.org/html/2410.21276))
- ภาพที่ OpenAI วาดเป็น easter egg บนกระดานในหน้าเปิดตัว ระบุแนวคิด:
  `tokens -> [transformer] -> [diffusion] -> pixels`
  พร้อมข้อความ "model compressed representations" และ "compose autoregressive prior with a powerful decoder"
  ([Introducing 4o Image Generation](https://openai.com/index/introducing-4o-image-generation))
- ข้อดีที่ OpenAI ระบุเอง: ใช้ความรู้โลกของ LLM ช่วยสร้างภาพ, เรนเดอร์ข้อความได้ดีมาก, in-context learning แบบ native, ใช้ post-training stack เดียวกัน
  ข้อเสียที่ระบุ: bit-rate ต่าง modality ไม่เท่ากัน และ compute ไม่ปรับตามความยาก
- ควบคุมวัตถุได้ราว 10–20 ชิ้นต่อภาพ (โมเดลอื่นมักได้ ~5–8) เพราะผูกคุณสมบัติกับวัตถุได้แน่นกว่า

### การคาดการณ์ (ไม่ใช่ข้อมูลทางการ)
- **ภาพถูกแปลงเป็น token**: transformer ทำนายลำดับ token ของภาพทีละตัวแบบเดียวกับข้อความ
  (P(z1..zN) = ∏ P(zi | z<i)) จากนั้น decoder แปลงกลับเป็นพิกเซล
  ไม่ทราบว่าเป็น token แบบ discrete (VQ-VAE) หรือ continuous
  ([heise](https://www.heise.de/en/background/Image-generator-from-GPT-4o-what-is-probably-behind-the-technical-breakthrough-10343544.html))
- **ตัวถอดรหัสน่าจะเป็น diffusion**: งานวัดผล GPT-ImgEval ฝึก classifier แยกภาพ diffusion กับ autoregressive
  ผลคือภาพของ GPT-4o ถูกจัดเป็น diffusion สม่ำเสมอ ซึ่งสอดคล้องกับ easter egg ข้างต้น
  ([GPT-ImgEval](https://arxiv.org/html/2504.02782v1))
- สมมติฐานอื่นที่ยังไม่ตัดทิ้ง: next-scale prediction (ภาพเบลอแล้วคมขึ้นเป็นขั้น ซึ่งตรงกับแอนิเมชันใน ChatGPT)

### เหตุผลที่ภาพ "สวยและใช้งานได้จริง"
1. **เข้าใจ prompt ลึกกว่า**: ตัวสร้างภาพคือ LLM เอง จึงใช้ความรู้โลก บริบทบทสนทนา และภาพอ้างอิงร่วมกันได้
2. **Autoregressive prior + diffusion decoder**: ส่วนแรกวางโครงสร้าง/ความหมาย/ข้อความ ส่วนหลังเติมรายละเอียดและความสมจริง
3. **Post-training เดียวกับ LLM**: ปรับให้ทำตามคำสั่งยาวและละเอียดได้
4. **ข้อมูลฝึก**: เว็บสาธารณะ ข้อมูลพาร์ตเนอร์ (เช่น Shutterstock) และ multimodal data ตามระบุใน System Card

## 2. วิวัฒนาการโมเดล (ตามเอกสาร API ปัจจุบัน)

| รุ่น | จุดเด่น/พารามิเตอร์ |
|---|---|
| gpt-image-1 (เม.ย. 2025) | เปิดใน API; quality low/medium/high/auto; `input_fidelity` |
| gpt-image-1.5 | text rendering, photorealism, reference edit ดีขึ้น |
| gpt-image-2 | ขนาดยืดหยุ่น, input fidelity สูงเสมอ, โปร่งใสแบบ preview |
| gpt-image-2.5 / 2.6 (Sunburst, Flare) | quality เพิ่ม `xhigh`/`max`, พารามิเตอร์ **`complexity`** (low/medium/high) ควบคุมปริมาณการวางแผนก่อนเรนเดอร์, ขนาดกำหนดเองถึง 4K, เอาต์พุต SVG |

- **Sunburst** = โมเดลหลัก เน้นรายละเอียดและความแม่นยำการแก้ไข / **Flare** = เร็วกว่า
- `quality` = รายละเอียดที่เรนเดอร์ (เช่น texture ตัวอักษรเล็ก) ส่วน `complexity` = การวางแผนองค์ประกอบ ปรับทีละตัวเมื่อเปรียบเทียบ
- ในเครื่องมือ Responses API โมเดลหลัก (เช่น gpt-5.5) จะ **เขียน prompt ใหม่ (revised prompt)** ให้อัตโนมัติก่อนส่งให้โมเดลภาพ
- ขนาดกำหนดเอง: กว้าง/สูงเป็นพหุคูณ 16, อัตราส่วน 1:3–3:1, ด้านละไม่เกิน 3840px, รวม 655,360–8,294,400 พิกเซล

แหล่ง: [Image generation guide](https://developers.openai.com/api/docs/guides/image-generation), [API reference](https://developers.openai.com/api/reference/resources/images/methods/generate)

## 3. เทคนิค prompt ที่ OpenAI แนะนำ

จาก [Image prompting guide](https://developers.openai.com/api/docs/guides/image-prompting):

1. **นิยามผลลัพธ์**: ระบุหัวเรื่อง การใช้งาน (โฆษณา, ไดอะแกรม) องค์ประกอบภาพ สัดส่วน; งานซับซ้อนให้แบ่งเป็นหัวข้อ scene → subject → details → constraints
2. **ข้อความในภาพ**: ใส่ข้อความที่ต้องการในเครื่องหมายคำพูด ระบุตำแหน่งและตัวอักษร สั่ง "render exactly once, no extra text" สะกดคำแปลกทีละตัวอักษร แล้วตรวจสอบ ใช้ quality medium/high สำหรับตัวเล็ก
3. **แยก "สิ่งที่เปลี่ยน" ออกจาก "สิ่งที่ต้องคงไว้"** ในงานแก้ไข: "change only X" + รายการที่ต้องรักษา (ใบหน้า, เรขาคณิต, แสง, ป้าย)
4. **ระบุบทบาทภาพอ้างอิงทีละภาพ**: image 1 = ฉาก, image 2 = ตัวละคร/สไตล์
5. **ปรับทีละอย่าง**: ส่งภาพผลลัพธ์เดิมกลับไปแก้ครั้งละหนึ่งจุด และย้ำข้อจำกัดสำคัญซ้ำ
6. **สำหรับสไลด์/แผนภูมิ**: เขียนเหมือนสเปกงาน ใส่ตัวเลขและป้ายจริง ใช้ landscape และ quality high
7. **ภาพถ่ายสมจริง** (จาก guide ของ 1.5): ใช้คำศัพท์กล้อง เลนส์ แสง ได้ผลกว่าคำกว้างๆ เช่น "8K ultra-detailed"
8. **ร่างเร็ว** ใช้ `quality=low` ก่อน แล้วค่อยเพิ่มสำหรับงานจริง
9. ในเครื่องมือ image_generation ใช้คำว่า draw/edit ได้ผลดีกว่า combine/merge

### ตัวอย่างโครง prompt
```
Scene: <ฉาก/สภาพแวดล้อม>
Subject: <ตัวแบบหลัก>
Details: <วัสดุ แสง กล้อง สี สไตล์>
Text: "<ข้อความจริง>" ตำแหน่ง/ฟอนต์ ... แสดงครั้งเดียว
Constraints: no watermark, no extra text, ห้ามเปลี่ยน ...
```

## 4. ข้อจำกัดของการศึกษานี้
- ไม่มีเอกสารทางการที่ระบุรายละเอียด tokenizer ขนาดโมเดล หรือข้อมูลฝึก จึงยืนยันกลไกภายในลึกกว่านี้ไม่ได้
- ข้อมูลรุ่น 2.5/2.6 มาจากหน้าเอกสารนักพัฒนา OpenAI ณ วันที่ค้น ไม่ได้ทดสอบสร้างภาพจริง

## 5. ข้อเสนอแนะการนำไปใช้
- ถ้าต้องการให้ Claude ช่วยเขียน prompt ภาพในโครงสร้างข้างต้น สร้างเป็น **Skill** ได้ (รออนุมัติก่อนสร้าง)
- ถ้าต้องการทดลองจริง ต้องมี OpenAI API key (ยังไม่มีในเซสชันนี้)
