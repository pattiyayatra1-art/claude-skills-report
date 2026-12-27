# เลือกระบบออนไลน์

อ่านเมื่อค่าเริ่มต้น (PeerJS ไม่มีเซิร์ฟเวอร์) ไม่พอ ราคาและโควตาเปลี่ยนได้ เปิดหน้าต้นทางตรวจก่อนบอกผู้ใช้ และขออนุญาตก่อนใช้ของที่เสียเงิน

| ทางเลือก | เหมาะเมื่อ | ข้อควรรู้ | ตรวจที่ |
|---|---|---|---|
| PeerJS (ใช้ใน starter) | เพื่อนกัน 2–4 คน งบศูนย์ | เซิร์ฟเวอร์จับคู่เป็นของส่วนรวม ไม่มีรับประกัน เจ้าของห้องออก ห้องปิด | https://peerjs.com/client/faq |
| Supabase Realtime | ห้องแชต เกมผลัดกันเล่น ต้องเก็บคะแนน | ฟรีมีเพดานคนพร้อมกันและจำนวนข้อความ | https://supabase.com/docs/guides/realtime/limits |
| Firebase Realtime Database | เกมผลัดกันเล่น | ฟรีมีเพดานการเชื่อมต่อพร้อมกัน | https://firebase.google.com/pricing |
| Cloudflare Durable Objects | ต้องการเซิร์ฟเวอร์กลางจริง กันโกง หลายคน | ต้องเขียนและดูแลฝั่งเซิร์ฟเวอร์ | https://developers.cloudflare.com/durable-objects/platform/pricing |
| Colyseus | เกมสดหลายห้อง มีเซิร์ฟเวอร์ | เปิดเซิร์ฟเวอร์เองหรือเช่า | https://colyseus.io/pricing |
| Playroom Kit | อยากได้ห้องสำเร็จรูป | ฟรีจำกัดผู้เล่นต่อวัน | https://docs.joinplayroom.com/billing |

ถ้าผู้ใช้อยากกดสร้างเองบนมือถือโดยไม่ยุ่งกับโค้ด ให้แนะนำ Roblox Build (https://en.help.roblox.com/hc/en-us/articles/51824773718932-Creating-with-Build) หรือ Rosebud (https://rosebud.ai/docs/game-sdk/multiplayer) แทน Skill นี้

เกมที่ผลมีมูลค่าจริงไม่ควรใช้แบบเจ้าของห้องคำนวณ เพราะเจ้าของห้องแก้ผลได้
