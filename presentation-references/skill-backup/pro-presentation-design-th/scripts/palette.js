// Render the deck palette swatch to deliverables/palette.png
const sharp = require('sharp');
const P = [['Midnight Navy', '0E2A47', 'สีหลัก · พื้นมืด แผง ตัวอักษร'], ['Electric Green', '19C37D', 'โอกาส · ข้อเสนอ · ปัจจุบัน'],
  ['Teal', '13A8B8', 'ข้อมูลทั่วไป · บริบทโลก'], ['Amber', 'F5A524', 'เวลา · เงื่อนไขที่ต้องจับตา'], ['Coral', 'EF5B5B', 'สัญญาณลบ · ภัยคุกคาม']];
let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="420"><rect width="1500" height="420" fill="#FFFFFF"/>';
P.forEach((p, i) => {
  const x = 30 + i * 292;
  svg += `<rect x="${x}" y="30" width="272" height="230" rx="18" fill="#${p[1]}"/>`
    + `<text x="${x}" y="300" font-family="Leelawadee UI" font-size="26" font-weight="bold" fill="#0E2A47">${p[0]}</text>`
    + `<text x="${x}" y="336" font-family="Consolas" font-size="22" fill="#5B6B78">#${p[1]}</text>`
    + `<text x="${x}" y="376" font-family="Leelawadee UI" font-size="20" fill="#0E2A47">${p[2]}</text>`;
});
svg += '</svg>';
sharp(Buffer.from(svg)).png().toFile('../deliverables/palette.png').then(() => console.log('ok'));
