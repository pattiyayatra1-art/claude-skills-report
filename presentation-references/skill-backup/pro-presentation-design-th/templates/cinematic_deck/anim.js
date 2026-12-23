// raw .pptx -> .pptx with the transition and the auto-playing entrance plan written in spec.js. Usage: node anim.js raw.pptx deck.pptx
let JSZip; try { JSZip = require('jszip'); } catch (e) { JSZip = require(require.resolve('jszip', { paths: [require.resolve('pptxgenjs')] })); }
const fs = require('fs');

// ---------- transitions (one per slide, no repeats) ----------
const MC = 'http://schemas.openxmlformats.org/markup-compatibility/2006';
const P14 = 'http://schemas.microsoft.com/office/powerpoint/2010/main';
const P159 = 'http://schemas.microsoft.com/office/powerpoint/2015/09/main';
const base = (inner, spd = 'slow') => `<p:transition spd="${spd}">${inner}</p:transition>`;
const p14 = (inner, dur = 1400) => `<mc:AlternateContent xmlns:mc="${MC}"><mc:Choice xmlns:p14="${P14}" Requires="p14"><p:transition spd="slow" p14:dur="${dur}">${inner}</p:transition></mc:Choice><mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>`;
const morph = (dur = 1800) => `<mc:AlternateContent xmlns:mc="${MC}"><mc:Choice xmlns:p159="${P159}" xmlns:p14="${P14}" Requires="p159"><p:transition spd="slow" p14:dur="${dur}"><p159:morph option="byObject"/></p:transition></mc:Choice><mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>`;
const TRANSITIONS = {
  1: ['Fade', base('<p:fade/>')],
  2: ['Push (ขึ้น)', base('<p:push dir="u"/>')],
  3: ['Wipe (ขวา)', base('<p:wipe dir="r"/>')],
  4: ['Prism', p14('<p14:prism/>')],
  5: ['Morph', morph()],
  6: ['Split (แนวตั้ง)', base('<p:split orient="vert" dir="out"/>')],
  7: ['Pull (ซ้าย)', base('<p:pull dir="l"/>')],
  8: ['Pan (ขึ้น)', p14('<p14:pan dir="u"/>')],
  9: ['Conveyor', p14('<p14:conveyor dir="l"/>')],
  10: ['Zoom', base('<p:zoom/>')],
  11: ['Gallery', p14('<p14:gallery dir="l"/>')],
  12: ['Fly Through', p14('<p14:flythrough/>')]
};

TRANSITIONS[13] = ['Doors', p14('<p14:doors dir="vert"/>')]; TRANSITIONS[14] = ['Reveal', p14('<p14:reveal/>')]; TRANSITIONS[15] = ['Fade ผ่านดำ', base('<p:fade thruBlk="1"/>')]; TRANSITIONS[16] = ['Circle', base('<p:circle/>')];

// ---------- entrance effects ----------
let ID = 0; const nid = () => ++ID;
const tgt = (spid) => `<p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl>`;
const filt = (f, spid, dur) => `<p:animEffect transition="in" filter="${f}"><p:cBhvr><p:cTn id="${nid()}" dur="${dur}"/>${tgt(spid)}</p:cBhvr></p:animEffect>`;
const prop = (attr, from, to, spid, dur) => `<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base"><p:cTn id="${nid()}" dur="${dur}" decel="100000" fill="hold"/>${tgt(spid)}<p:attrNameLst><p:attrName>${attr}</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst><p:tav tm="0"><p:val><p:strVal val="${from}"/></p:val></p:tav><p:tav tm="100000"><p:val><p:strVal val="${to}"/></p:val></p:tav></p:tavLst></p:anim>`;
const FX = {
  fade: [10, 0, (s, d) => filt('fade', s, d)],
  wipeR: [22, 8, (s, d) => filt('wipe(left)', s, d)],
  wipeL: [22, 2, (s, d) => filt('wipe(right)', s, d)],
  wipeUp: [22, 4, (s, d) => filt('wipe(down)', s, d)],
  wipeDn: [22, 1, (s, d) => filt('wipe(up)', s, d)],
  rise: [2, 4, (s, d) => prop('ppt_y', '1+#ppt_h/2', '#ppt_y', s, d)],
  flyL: [2, 8, (s, d) => prop('ppt_x', '0-#ppt_w/2', '#ppt_x', s, d)],
  float: [42, 0, (s, d) => filt('fade', s, d) + prop('ppt_y', '#ppt_y+0.08', '#ppt_y', s, d)],
  letters: [42, 0, (s, d) => filt('fade', s, d) + prop('ppt_y', '#ppt_y+0.12', '#ppt_y', s, d)],
  slideL: [47, 0, (s, d) => filt('fade', s, d) + prop('ppt_x', '#ppt_x-0.08', '#ppt_x', s, d)],
  slideR: [47, 0, (s, d) => filt('fade', s, d) + prop('ppt_x', '#ppt_x+0.08', '#ppt_x', s, d)],
  zoom: [53, 16, (s, d) => filt('fade', s, d) + prop('ppt_w', '0', '#ppt_w', s, d) + prop('ppt_h', '0', '#ppt_h', s, d)],
  circle: [6, 32, (s, d) => filt('circle(in)', s, d)],
  wheel: [21, 1, (s, d) => filt('wheel(1)', s, d)],
  blinds: [3, 10, (s, d) => filt('blinds(horizontal)', s, d)],
  split: [16, 21, (s, d) => filt('barn(inVertical)', s, d)],
  dissolve: [9, 0, (s, d) => filt('dissolve', s, d)],
  strips: [18, 12, (s, d) => filt('strips(downRight)', s, d)],
  grow: [23, 16, (s, d) => prop('ppt_w', '0.12*#ppt_w', '#ppt_w', s, d) + prop('ppt_h', '0.12*#ppt_h', '#ppt_h', s, d) + prop('ppt_y', '1-0.06*#ppt_h', '#ppt_y', s, d)],
  box: [4, 16, (s, d) => filt('box(in)', s, d)]
};
// digits: hold on the first figure, then roll n steps of p inches and settle
const roll = (n, p) => [2, 4, (s, d) => { const a = n * p / 7.5, e = t => t < .25 ? 1 : Math.pow(1 - (t - .25) / .75, 3), ks = [0, .25, .3, .36, .43, .5, .58, .67, .78, .9, 1];
  return `<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base"><p:cTn id="${nid()}" dur="${d}" fill="hold"/>${tgt(s)}<p:attrNameLst><p:attrName>ppt_y</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst>` + ks.map(t => `<p:tav tm="${Math.round(t * 1e5)}"><p:val><p:strVal val="#ppt_y${t === 1 ? '' : '+' + (a * e(t)).toFixed(5)}"/></p:val></p:tav>`).join('') + '</p:tavLst></p:anim>'; }];
const shift = (k) => [47, 0, (s, d) => prop('ppt_x', '#ppt_x' + (k < 0 ? '-' : '+') + (Math.abs(k) / 13333).toFixed(5), '#ppt_x', s, d)];
function effectPar(spid, fx, at, dur) {
  const [pid, sub, beh] = FX[fx] || (/^roll/.test(fx) ? roll(...fx.slice(4).split('@').map(Number)) : shift(+fx.slice(5)));
  return `<p:par><p:cTn id="${nid()}" fill="hold"><p:stCondLst><p:cond delay="${at}"/></p:stCondLst><p:childTnLst>`
    + `<p:par><p:cTn id="${nid()}" presetID="${pid}" presetClass="entr" presetSubtype="${sub}" fill="hold" grpId="0" nodeType="withEffect"><p:stCondLst><p:cond delay="0"/></p:stCondLst>${fx === 'letters' ? '<p:iterate type="lt"><p:tmAbs val="70"/></p:iterate>' : ''}<p:childTnLst>`
    + `<p:set><p:cBhvr><p:cTn id="${nid()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>${tgt(spid)}<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>`
    + beh(spid, dur) + `</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>`;
}

// ---------- plan from spec.js: photo worlds first, then every item in its own time ----------
const { S } = require('./spec'), q = n => '^' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', PLAN = {}, MAP = {};
S.forEach((d, i) => { const w = d.w, P = []; MAP[i + 1] = d.tr; if (!TRANSITIONS[d.tr]) throw new Error('unknown transition on slide ' + (i + 1));
  if (w && !w.bars && !w.front && !w.second && !d.items.some(e => e.k === 's')) P.push(['^World$', 'kb105', 0, 0, 9000]);   // slow push in; not where something is registered to the photo
  if (w && w.second) P.push(['^World half$', 'wipeL', 1300, 0, 1100]); if (w && w.bars) w.bars.forEach((_, j) => P.push([q('Bar ' + (j + 1)), 'wipeUp', 500 + j * 220, 0, 800]));
  d.items.forEach(e => { if (e.k === 's') { let m = 0; e.s.forEach((st, j) => P.push(Array.isArray(st) ? [q(`${e.name} digit ${j}`), `roll${st.length - 1}@${e.p}`, e.at, 0, e.dur + m++ * 350] : [q(`${e.name} mark ${j}`), 'fade', e.at, 0, 200])); } else if (e.fx) P.push([q(e.name), e.fx[0], e.fx[1], e.stag || 0, e.fx[2]]); }); PLAN[i + 1] = P; });
if (require.main === module) (async () => {
  const [inF, outF] = process.argv.slice(2);
  const z = await JSZip.loadAsync(fs.readFileSync(inF));
  const report = [];
  for (let n = 1; z.file(`ppt/slides/slide${n}.xml`); n++) {
    const p = `ppt/slides/slide${n}.xml`;
    let x = await z.file(p).async('string');
    // 1) make every cNvPr id unique (pptxgenjs reuses id 25 for the slide-number placeholder)
    const seen = new Set(); let maxId = Math.max(...[...x.matchAll(/<p:cNvPr id="(\d+)"/g)].map(m => +m[1]));
    x = x.replace(/<p:cNvPr id="(\d+)"/g, (m, id) => { if (seen.has(id)) { const nidv = ++maxId; seen.add(String(nidv)); return `<p:cNvPr id="${nidv}"`; } seen.add(id); return m; });
    x = x.replace(/<p:sp>(?:(?!<\/p:sp>)[\s\S])*?<p:ph[^>]*type="title"/g, m => m.replace(/(<p:cNvPr id="\d+" name=")[^"]*/, '$1Title text'));
    // 2) map names -> ids (document order) and shape kinds
    const shapes = [...x.matchAll(/<p:(sp|pic|graphicFrame)>[\s\S]*?<p:cNvPr id="(\d+)" name="([^"]*)"/g)].map(m => ({ kind: m[1], id: m[2], name: m[3] }));
    // 3) build timing
    ID = 2; const pars = []; const used = new Set(); const bld = [];
    const K = n;
    for (const [rs, fx, at, stag, dur] of PLAN[K]) {
      const hit = shapes.filter(s => new RegExp(rs).test(s.name) && !used.has(s.id)); if (!hit.length) throw new Error(`S${n}: nothing matches ${rs}`);
      hit.forEach((s, k) => {
        used.add(s.id);
        if (/^kb/.test(fx)) { const by = +fx.slice(2) * 1000; pars.push(`<p:par><p:cTn id="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:par><p:cTn id="1" presetID="6" presetClass="emph" presetSubtype="0" fill="hold" nodeType="withEffect"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:animScale><p:cBhvr><p:cTn id="1" dur="${dur}" decel="40000" fill="hold"/>${tgt(s.id)}</p:cBhvr><p:by x="${by}" y="${by}"/></p:animScale></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>`); return; }
        pars.push(effectPar(s.id, fx, at + k * stag, dur));
        if (s.kind === 'sp') bld.push(`<p:bldP spid="${s.id}" grpId="0" animBg="1"/>`);
        if (s.kind === 'graphicFrame') bld.push(`<p:bldGraphic spid="${s.id}" grpId="0"><p:bldAsOne/></p:bldGraphic>`);
      });
    }
    ID = 2; // ids restart inside builder already; recompute final ids sequentially for safety
    let timing = '';
    if (pars.length) {
      let body = pars.join('');
      let k = 3; body = body.replace(/<p:cTn id="\d+"/g, () => `<p:cTn id="${k++}"`);
      timing = `<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>`
        + `<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>`
        + `<p:par><p:cTn id="${k++}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>`
        + body + `</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn>`
        + `<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>`
        + `<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>`
        + `</p:childTnLst></p:cTn></p:par></p:tnLst>${bld.length ? `<p:bldLst>${bld.join('')}</p:bldLst>` : ''}</p:timing>`;
    }
    const [tName, tXml] = TRANSITIONS[MAP[K]];
    x = x.replace(/<p:transition[\s\S]*?<\/p:transition>|<mc:AlternateContent[\s\S]*?<\/mc:AlternateContent>|<p:timing>[\s\S]*?<\/p:timing>/g, '');
    x = x.replace('</p:clrMapOvr>', '</p:clrMapOvr>' + tXml + timing);
    z.file(p, x);
    report.push(`S${n}: transition=${tName}, animated=${used.size}`);
  }
  fs.writeFileSync(outF, await z.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
  console.log(report.join('\n'));
})().catch(e => { console.error(e); process.exit(1); });


