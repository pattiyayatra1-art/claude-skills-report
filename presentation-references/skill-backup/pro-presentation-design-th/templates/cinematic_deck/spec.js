// One description of the whole deck (inches on a 13.333 x 7.5 slide, points, milliseconds).
// build.js makes the .pptx from it, web.js the scroll page. Replace the demo slides below; every figure here is made up.
const C = require('./palettes').PINE, W = 13.333, H = 7.5, M = 0.7, CW = W - 2 * M, S = []; let s;
const slide = (o) => S.push(s = Object.assign({ items: [] }, o)), add = (o) => { s.items.push(o); return o; };
// fx: [powerpoint effect, start, duration, web effect if different, web start if different]
const T = (name, t, x, y, w, h, fs, fx, o) => add(Object.assign({ k: 't', name, t, x, y, w, h, fs, fx, col: C.ink }, o));
const TT = (t, x, y, w, h, fs, fx, o) => T('Title text', t, x, y, w, h, fs, fx, Object.assign({ title: 1, b: 1 }, o));   // one per slide
const R = (name, x, y, w, h, col, fx) => add({ k: 'r', name, x, y, w, h, col, fx });
const L = (name, x, y, w, h, col, wt, fx) => add({ k: 'l', name, x, y, w, h, col, wt, fx });
const I = (name, f, x, y, w, h, alt, fx) => add({ k: 'i', name, f, x, y, w, h, alt, fx });
const table = (name, rows, x, y, w, colW, rowH, fs, fx, o) => add(Object.assign({ k: 'tb', name, rows, x, y, w, colW, rowH, fs, fx }, o));   // first row = header, a cell in [brackets] is bold
// figure that rolls like an odometer from one value to another: reel('ICR', '8.50', '5.10', x, y, ...)
const down = (a, b, loop) => { const r = [a]; let d = a; do { d = (d + 9) % 10; r.push(d); } while (d !== b || (loop && r.length < 6)); return r; };
const reel = (name, from, to, x, y, fs, col, at, dur) => { let j = 0; const p = +(fs / 68).toFixed(2), cw = +(fs / 115).toFixed(2); return add({ k: 's', name, from, to, x, y, p, cw, dot: +(fs / 268).toFixed(2), fs, col, at, dur, s: [...to].map((c, i) => /\d/.test(c) ? down(+from[i], +c, j++ > 0) : c) }); };
const foot = (n, col, o = {}) => { if (o.src) T('Source', o.src, M, 6.8, CW, 0.24, 9.5, ['fade', o.at || 1500, 400], { col }); T('Footer', 'ชื่อเดค', M, 7.04, CW - 0.6, 0.22, 9, null, { col }); T('Page number', String(n), W - M - 0.5, 7.04, 0.5, 0.22, 9, null, { col, al: 'right' }); };

// w = the photo world behind the text. Board size 1333 x 750 (h: taller board for a crane shot).
//   from / to: [focus x, focus y, zoom], ms: when the move happens · dim: second graded copy that fades in (rev: fades out)
//   front: cut-out in front of the `mid` texts · second: photo that slides into the right half · bars: the photo is cut into these bars
//   water: polygon of a water surface that ripples (needs dim)
// enter + q: how the camera gets here. portal = flies into opening q [x, y, w, h] of the PREVIOUS scene's board; circle, house, sheet, page need no opening

// 1 — cover: big names stand behind the roof
slide({ bg: C.d2, tr: 1, title: 'หน้าปก', notes: 'พูด: "..."', w: { img: 'sky.jpg', alt: 'ท้องฟ้ายามค่ำ', from: [667, 367, 1.09], to: [667, 367, 1.06], ms: [0, 3200], front: { img: 'house_front.png', alt: 'บ้านเปิดไฟ หลังคาบังตัวหนังสือบางส่วน' } } });
T('Big A', 'บ้าน', M - 0.1, 1.95, 6, 2.6, 142, ['rise', 300, 1500, 'behind'], { b: 1, col: C.on, va: 'middle', mid: 1 }); T('Big B', 'ร้าน', 7, 1.95, 5.6, 2.6, 142, ['rise', 650, 1500, 'behind'], { b: 1, col: C.a, va: 'middle', al: 'right', mid: 1 });
TT('ชื่อเรื่องของเดค', M, 0.6, 7, 0.75, 38, ['wipeR', 1500, 900, 'words'], { col: C.on });
T('Presenter', 'ชื่อผู้นำเสนอ', M, 6.42, 5, 0.42, 21, ['slideL', 2300, 600], { col: C.on, b: 1 });

// 2 — through the lit door: the answer first
slide({ bg: C.d2, tr: 12, title: 'ข้อสรุป', notes: 'พูด: "..."', enter: 'portal', q: [330, 470, 110, 200], w: { img: 'room.jpg', alt: 'ห้องที่มีหน้าต่างบานใหญ่', dim: { img: 'room_dim.jpg', ms: [100, 1300] }, from: [667, 390, 1.03], to: [667, 365, 1.1] } });
TT([['เดินหน้า', C.on], ['เป็นสองระยะ', C.a, 1, 0, 50]], M, 1.1, 6, 3.3, 112, ['wipeR', 500, 1200, 'words'], { ls: 1.25 });
[['120', 'ตัวเลขตัวอย่าง'], ['3 ปี', 'ตัวเลขตัวอย่าง'], ['4%', 'ตัวเลขตัวอย่าง']].forEach(([n, l], j) => { T('Fact ' + (j + 1), n, M + j * 2.8, 4.9, 2.6, 0.75, 40, ['float', 1400 + j * 160, 700, 'letters'], { b: 1, col: C.on, va: 'middle' }); T('Fact label ' + (j + 1), l, M + j * 2.8, 5.66, 2.6, 0.32, 15, ['fade', 1600 + j * 160, 500], { col: C.on }); });
foot(1, C.onS, { src: 'ที่มา: ใส่แหล่งข้อมูลและเครดิตภาพ', at: 2300 });

// 3 — crane down a tall photo, then the second photo slides into the right half
slide({ bg: C.d2, tr: 6, title: 'เปรียบเทียบสองราย', notes: 'พูด: "..."', enter: 'portal', q: [560, 110, 210, 330], w: { img: 'shelves.jpg', alt: 'ชั้นวางสินค้าสูง', h: 2000, from: [667, 420, 1.6], to: [667, 1560, 1.03], ms: [-900, 2700], shade: [1900, 3000], second: { img: 'room.jpg', alt: 'ห้องตัวอย่าง', ms: [3300, 4500] } } });
[['รายที่ 1', '12,345', M, 2700, 900], ['รายที่ 2', '6,789', 7.2, 4700, 2200]].forEach(([k, v, x, t, tp], j) => { const F = (fx, d, dur, web) => [fx, tp + d, dur, web, t + d];
  (j ? (...q) => T('Head 2', ...q) : TT)(k, x, 2.9, 5.4, 0.7, 34, F('wipeR', 0, 800, 'words'), { b: 1, col: C.on }); T(k + ' value', v, x - 0.04, 3.7, 5.6, 1.3, 88, F('float', 350, 800, 'letters'), { b: 1, col: C.a, va: 'middle' }); T(k + ' label', 'ตัวเลขตัวอย่าง', x, 5.0, 5.4, 0.34, 17, F('fade', 700, 500), { col: C.on }); });
foot(2, C.onS);

// 4 — the photo is cut into the bars of the chart (heights in true proportion)
{ const v = [100, 80, 60], bars = v.map((q, i) => [M + 4.6 + i * 2.5, 6.2 - 4.2 * q / 100, 2.2, 4.2 * q / 100]);
  slide({ bg: C.d2, tr: 7, title: 'สามปีย้อนหลัง', notes: 'พูด: "..."', enter: 'portal', q: [900, 110, 210, 330], w: { img: 'site.jpg', alt: 'อาคารในรูปแท่งกราฟ', bars } });
  TT('กำไรลดลง', M, 0.6, 4.4, 0.6, 26, ['wipeR', 100, 800, 'words', 2300], { col: C.on }); T('Hero', '−40%', M - 0.04, 1.2, 4.4, 1.4, 84, ['float', 300, 800, 'letters', 2500], { b: 1, col: C.a, va: 'middle' });
  bars.forEach((b, i) => { T('Value ' + (i + 1), String(v[i]), b[0], b[1] - 0.45, b[2], 0.38, 20, ['fade', 900 + i * 220, 400, 0, 3300 + i * 150], { b: 1, col: C.on, al: 'center' }); T('Year ' + (i + 1), 'ปี ' + (i + 1), b[0], 6.28, b[2], 0.32, 15, ['fade', 500, 400, 0, 2900], { col: C.onS, al: 'center' }); }); foot(3, C.onS); }

// 5 — the lights go down while the figure rolls
slide({ bg: C.d2, tr: 15, title: 'กรณีแย่', notes: 'พูด: "..."', enter: 'portal', q: [1030, 442, 220, 178], w: { img: 'house.jpg', alt: 'บ้านหรี่ไฟ', dim: { img: 'house_dim.jpg', ms: [300, 2300], max: .94 }, from: [667, 375, 1.1], to: [667, 375, 1.03], water: [[0, 640], [1334, 640], [1334, 750], [0, 750]] } });
reel('Ratio', '8.50', '5.10', M - 0.1, 2.5, 150, C.a, 500, 2800);
TT('กรณีแย่ก็ยังผ่าน', M, 0.6, 11, 0.7, 34, ['wipeR', 300, 1000, 'words', 1300], { col: C.on }); T('Base', 'เริ่มจาก 8.50 (ตัวเลขตัวอย่าง)', M, 4.95, 6, 0.4, 18, ['fade', 1400, 600], { col: C.on }); foot(4, C.onS);

// 6 — plain page for tables: a sheet of paper slides over the scene
slide({ bg: C.p, tr: 9, title: 'ภาคผนวก', notes: 'ไว้ตอบคำถาม', enter: 'sheet' });
TT('ตารางประกอบ', M, 0.6, 10, 0.7, 30, ['wipeR', 0, 800, 'words']); table('Table', [['รายการ', 'ปี 1', 'ปี 2', 'ปี 3'], [['กำไร'], '100', '80', '60'], [['อัตราส่วน'], '8.50', '6.90', '5.10']], M, 1.7, CW, [5.33, 2.2, 2.2, 2.2], 0.6, 16, ['wipeDn', 300, 1200], { right: 1 }); foot(5, C.sub);

// 7 — last slide: outside again, the lights come back
slide({ bg: C.d2, tr: 13, title: 'ขอบคุณ', notes: 'พูด: "..."', enter: 'house', w: { img: 'house.jpg', alt: 'บ้านเปิดไฟ', dim: { img: 'house_dim.jpg', ms: [-400, 1300], rev: 1 }, from: [667, 375, 1.03], to: [667, 375, 1.09], water: [[0, 640], [1334, 640], [1334, 750], [0, 750]] } });
TT('ขอบคุณครับ', M - 0.06, 0.9, CW, 2.1, 112, ['wipeR', 700, 1600, 'words', 1500], { col: C.on });

S.forEach((q) => { q.T = Math.max(...q.items.map(e => e.k === 's' ? e.at + e.dur + 700 : e.fx ? (e.fx[4] || e.fx[1]) + e.fx[2] : 0)) + 100; if (q.items.filter(e => e.title).length !== 1) throw new Error('needs exactly one TT: ' + q.title); });
module.exports = { S, C, W, H, name: 'ชื่อเดค', about: 'Short, truthful English description of the page, under 600 characters.' };
