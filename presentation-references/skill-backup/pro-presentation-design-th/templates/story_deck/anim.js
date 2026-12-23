// Post-process a pptxgenjs deck: fix duplicate shape ids, add a unique transition per slide and
// auto-playing entrance animations (staggered) targeted by shape name (objectName).
// Also adds the internal links (items with `to`). Usage: node anim.js in.pptx out.pptx
const { S } = require('./spec'), esc = n => '^' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$';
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

// the last ones
TRANSITIONS[17]=['Cover',base('<p:cover dir="l"/>')];TRANSITIONS[18]=['Split horizontal',base('<p:split orient="horz" dir="in"/>')];TRANSITIONS[19]=['Push left',base('<p:push dir="l"/>')];TRANSITIONS[13] = ['Doors', p14('<p14:doors dir="vert"/>')]; TRANSITIONS[14] = ['Reveal', p14('<p14:reveal/>')]; TRANSITIONS[15] = ['Fade ผ่านดำ', base('<p:fade thruBlk="1"/>')]; TRANSITIONS[16] = ['Circle', base('<p:circle/>')];

// ---------- entrance effects ----------
let ID = 0; const nid = () => ++ID;
const tgt = (spid) => { const [i, c] = String(spid).split('@'); return `<p:tgtEl>${c === undefined ? `<p:spTgt spid="${i}"/>` : `<p:spTgt spid="${i}"><p:graphicEl><a:chart seriesIdx="-3" categoryIdx="${c === 'g' ? -3 : c}" bldStep="${c === 'g' ? 'gridLegend' : 'category'}"/></p:graphicEl></p:spTgt>`}</p:tgtEl>`; };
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
const shift = (k) => [47, 0, (s, d) => prop('ppt_x', '#ppt_x' + (k < 0 ? '-' : '+') + (Math.abs(k) / 13333).toFixed(5), '#ppt_x', s, d)];
function effectPar(spid, fx, at, dur) {
  const [pid, sub, beh] = FX[fx] || shift(+fx.slice(5));
  return `<p:par><p:cTn id="${nid()}" fill="hold"><p:stCondLst><p:cond delay="${at}"/></p:stCondLst><p:childTnLst>`
    + `<p:par><p:cTn id="${nid()}" presetID="${pid}" presetClass="entr" presetSubtype="${sub}" fill="hold" grpId="0" nodeType="withEffect"><p:stCondLst><p:cond delay="0"/></p:stCondLst>${fx === 'letters' ? '<p:iterate type="lt"><p:tmAbs val="70"/></p:iterate>' : ''}<p:childTnLst>`
    + `<p:set><p:cBhvr><p:cTn id="${nid()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>${tgt(spid)}<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>`
    + beh(spid, dur) + `</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>`;
}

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
    // 2) map names -> ids (document order) and shape kinds
    const shapes = [...x.matchAll(/<p:(sp|pic|graphicFrame)>[\s\S]*?<p:cNvPr id="(\d+)" name="([^"]*)"/g)].map(m => ({ kind: m[1], id: m[2], name: m[3] }));
    // 3) build timing
    ID = 2; const pars = []; const used = new Set(); const bld = [];
    
    for (const [rs, fx, at, stag, dur] of S[n - 1].items.filter(e => e.fx).map(e => [esc(e.name), e.fx[0], e.fx[1], e.fx[3] || 0, e.fx[2]])) {
      const hit = shapes.filter(s => new RegExp(rs).test(s.name) && !used.has(s.id)); if (!hit.length) throw new Error(`S${n}: nothing matches ${rs}`);
      hit.forEach((s, k) => {
        used.add(s.id);
        if (/^kb/.test(fx)) { const by = +fx.slice(2) * 1000; pars.push(`<p:par><p:cTn id="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:par><p:cTn id="1" presetID="6" presetClass="emph" presetSubtype="0" fill="hold" nodeType="withEffect"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:animScale><p:cBhvr><p:cTn id="1" dur="${dur}" decel="40000" fill="hold"/>${tgt(s.id)}</p:cBhvr><p:by x="${by}" y="${by}"/></p:animScale></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>`); return; }
        if (fx === 'bars') { pars.push(effectPar(s.id + '@g', 'fade', at, 400)); S[n - 1].items.find(e => e.name === s.name).v.forEach((_, c) => pars.push(effectPar(s.id + '@' + c, 'wipeUp', at + 150 + c * stag, dur))); bld.push(`<p:bldGraphic spid="${s.id}" grpId="0"><p:bldSub><a:bldChart bld="category"/></p:bldSub></p:bldGraphic>`); return; }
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
    const [tName, tXml] = TRANSITIONS[S[n - 1].tr];
    x = x.replace(/<p:transition[\s\S]*?<\/p:transition>|<mc:AlternateContent[\s\S]*?<\/mc:AlternateContent>|<p:timing>[\s\S]*?<\/p:timing>/g, '');
    x = x.replace('</p:clrMapOvr>', '</p:clrMapOvr>' + tXml + timing);
    const rp = `ppt/slides/_rels/slide${n}.xml.rels`; let rels = await z.file(rp).async('string');
    for (const e of S[n - 1].items.filter(e => e.to)) { if (!S[e.to - 1]) throw new Error('No slide ' + e.to); const id = 'rIdL' + e.to;
      rels = rels.replace('</Relationships>', `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slide${e.to}.xml"/></Relationships>`);
      x = x.replace(new RegExp(`(<p:cNvPr id="\\d+" name="${e.name}"[^>]*?)(/>|>\\s*</p:cNvPr>)`), `$1><a:hlinkClick r:id="${id}" action="ppaction://hlinksldjump"/></p:cNvPr>`); }
    z.file(rp, rels); z.file(p, x);
    report.push(`S${n}: transition=${tName}, animated=${used.size}`);
  }
  fs.writeFileSync(outF, await z.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
  console.log(report.join('\n'));
})().catch(e => { console.error(e); process.exit(1); });


