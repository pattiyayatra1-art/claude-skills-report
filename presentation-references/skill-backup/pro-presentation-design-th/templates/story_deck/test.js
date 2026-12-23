// Structure checks that a picture cannot show. node test.js deck.pptx
let JSZip; try { JSZip = require('jszip') } catch (e) { JSZip = require(require.resolve('jszip', { paths: [require.resolve('pptxgenjs')] })) }
const fs = require('fs'), { S, W, H } = require('./spec'); let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m) };
(async () => { const z = await JSZip.loadAsync(fs.readFileSync(process.argv[2])), get = f => z.file(f).async('string');
  ok(S.every(s => s.items.filter(e => e.title).length === 1), 'one title per slide'); ok(S.every(s => new Set(s.items.map(e => e.name)).size === s.items.length), 'item names are unique on each slide');
  ok(new Set(S.map(s => s.tr)).size === S.length, 'transitions do not repeat'); ok(/^ขอบคุณ/.test([].concat(S[S.length - 1].items.find(e => e.title).t).join('')), 'thank-you slide is last');
  const off = S.flatMap((s, i) => s.items.filter(e => e.k === 't' && (e.x < 0 || e.x + e.w > W + .01 || e.y + e.h > H)).map(e => `${i + 1}:${e.name}`)); ok(!off.length, 'text boxes stay on the slide ' + off);
  const small = S.flatMap((s, i) => s.items.filter(e => e.k === 't' && e.fs < 14 && !/^(Source|Page number)$/.test(e.name)).map(e => `${i + 1}:${e.name}`)); ok(!small.length, 'text is 14 pt or larger ' + small);
  for (const [i, s] of S.entries()) for (const e of s.items.filter(e => e.to)) { const x = await get(`ppt/slides/slide${i + 1}.xml`), r = await get(`ppt/slides/_rels/slide${i + 1}.xml.rels`), m = x.match(new RegExp(`name="${e.name}"[^>]*><a:hlinkClick r:id="([^"]+)"`)); ok(m && r.includes(`Id="${m[1]}"`) && r.includes(`Target="slide${e.to}.xml"`), `link "${e.t.map(q => q[0]).join('')}" -> slide ${e.to}`) }
  const secs = S.reduce((a, s) => a + ((s.notes.match(/"([^"]*)"/) || [, ''])[1].length) / 14, 0); console.log(`talk time about ${Math.round(secs)} s at 14 Thai characters per second`); process.exit(bad ? 1 : 0) })();
