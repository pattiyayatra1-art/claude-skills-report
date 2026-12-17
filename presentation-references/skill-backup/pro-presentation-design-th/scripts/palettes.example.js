// ตัวอย่างพาเลตสำหรับเทียบ (คัดลอกเป็น palettes.js ในโฟลเดอร์งาน แล้วใน build.js: const C = require('./palettes')[process.env.PAL || 'CHAMPAGNE'])
// คีย์: bg พื้น · panel แผง · panel2 หัวตารางกลาง · line เส้น · text ตัวอักษร · sub ตัวรอง · foot footer · white หัวเรื่อง
//       a/aL = สีหลักตัวที่ 1 (เฉดเข้มเติมพื้น / เฉดอ่อนเส้น+ตัวอักษร) · b/bL = สีหลักตัวที่ 2 · sig/sigL/sigBg = สีเน้นสีเดียว (ความหมายเดียว)
// NAVY = ตัวอย่างชุดสี "ดูเป็น AI" ไว้เทียบเท่านั้น (ข้อ 2.1) — อย่าใช้เป็นค่าเริ่มต้น
module.exports = {
  NAVY:      { name: 'ห้ามใช้: Navy/Teal/Blue/Orange (AI cliché)', bg: '0A1C30', panel: '0F2742', panel2: '163A5C', line: '2C4C6C', text: 'E8EEF4', sub: 'A9BCCF', foot: '8FA6BC', white: 'FFFFFF', a: '0E8A8C', aL: '3FD0CB', b: '2A62A8', bL: '7FB0F0', sig: 'E07B1A', sigL: 'FFB46B', sigBg: '3A2611', grid: true },
  CHAMPAGNE: { name: 'Warm black · Champagne/Platinum · Persimmon', bg: '161412', panel: '201D1A', panel2: '2E2A26', line: '423C35', text: 'F1ECE4', sub: 'ADA599', foot: '8E877C', white: 'FBF7F0', a: '86683A', aL: 'D6B57A', b: '5B626B', bL: 'C9D0D8', sig: 'DD5F36', sigL: 'FF9673', sigBg: '30211A' },
  GRAPHITE:  { name: 'Graphite · Jade/Steel · Vermilion', bg: '131517', panel: '1C1F22', panel2: '2A2E32', line: '3A3F44', text: 'ECE8E1', sub: 'A7A39C', foot: '8A8781', white: 'F7F4EF', a: '2E765D', aL: '86C9AB', b: '3D5A8C', bL: 'A3BAE4', sig: 'D9502F', sigL: 'FF8E6E', sigBg: '3A1C14' },
  INK:       { name: 'Ink · Sage/Lavender · Saffron', bg: '101418', panel: '181D23', panel2: '252C35', line: '363E48', text: 'EEEAE2', sub: 'A4A7AB', foot: '878A8E', white: 'F8F5F0', a: '3C7563', aL: '93C6B2', b: '53588F', bL: 'B8BCEB', sig: 'E0962A', sigL: 'F7BE62', sigBg: '3A2A12' },
};
