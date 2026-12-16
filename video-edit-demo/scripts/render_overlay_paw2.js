// Animated overlays for the paw-palette edit (v2). The title block stays static (channel signature);
// everything here is tied to a beat or an on-screen action and each uses a different entrance.
// Renders transparent 30 fps PNG sequences into work/paw/ov/<name>/NNN.png.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const S = '/tmp/claude-0/s/693725438686/scratchpad';
const P = path.join(S, 'work', 'paw');
const font = (w) => 'data:font/ttf;base64,' + fs.readFileSync(path.join(S, 'fonts', `Mitr-${w}.ttf`)).toString('base64');
const CH = JSON.parse(fs.readFileSync(path.join(P, 'chips.json'), 'utf8'));
const FPS = 30;
const FILL = '#FFF1EA', LINE = '#4A1621';

const ring = (r, c) => Array.from({ length: 24 }, (_, i) => {
  const a = (i / 24) * 2 * Math.PI;
  return `${(Math.cos(a) * r).toFixed(1)}px ${(Math.sin(a) * r).toFixed(1)}px 0 ${c}`;
}).join(',') + `,0 ${r + 4}px 10px rgba(40,10,16,.35)`;

const css = `
@font-face{font-family:M;font-weight:600;src:url('${font('SemiBold')}')}
html,body{margin:0;width:1080px;height:1920px;background:transparent;overflow:hidden;font-family:M}
.t{position:absolute;color:${FILL};font-weight:600;line-height:1.15;text-shadow:${ring(7, LINE)};white-space:nowrap}
.spark{position:absolute;filter:drop-shadow(2px 0 0 ${LINE}) drop-shadow(-2px 0 0 ${LINE}) drop-shadow(0 2px 0 ${LINE}) drop-shadow(0 -2px 0 ${LINE})}
.spark i{display:block;width:100%;height:100%;background:#FFE680;clip-path:polygon(50% 0,61% 39%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 39%)}
.dot{position:absolute;border-radius:50%;border:6px solid #fff;box-shadow:0 0 0 3px ${LINE},0 6px 14px rgba(40,10,16,.35)}
`;

// sparkle burst: stars fly out from (cx,cy) with a stagger
const burst = (cx, cy) => {
  const n = 11;
  let html = '', anim = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI + 0.3, r = 190 + (i % 3) * 75, s = 26 + (i % 4) * 9;
    const dx = Math.cos(a) * r, dy = Math.sin(a) * r;
    html += `<div class="spark" id="b${i}" style="left:${cx - s / 2}px;top:${cy - s / 2}px;width:${s}px;height:${s}px"><i></i></div>`;
    anim += `b${i}.animate([{opacity:0,transform:'translate(0,0) scale(.2) rotate(0deg)'},{opacity:1,offset:.25,transform:'translate(${dx * 0.55}px,${dy * 0.55}px) scale(1) rotate(60deg)'},{opacity:0,transform:'translate(${dx}px,${dy}px) scale(.2) rotate(140deg)'}],{delay:${i * 18},duration:620,easing:'cubic-bezier(.2,.7,.3,1)',fill:'both'});`;
  }
  return { html, anim };
};

const B = burst(800, 800);
const chipX = [200, 335, 470, 605, 740];
const chipKeys = ['gold', 'cream', 'rose', 'berry', 'pad'];

const items = {
  // 0.4 s: sparkle burst on the palette, with the bright flash
  burst: { dur: 0.9, html: B.html, anim: B.anim },

  // 2.0 s: pop with overshoot on the word (allowed for a payoff word), tilted like a creator sticker
  capB: {
    dur: 1.5,
    html: `<div id="c" class="t" style="left:80px;top:1230px;font-size:104px;transform-origin:20% 70%">น่ารักมากกก</div>
           <div class="spark" id="s" style="left:640px;top:1215px;width:34px;height:34px"><i></i></div>`,
    anim: `c.animate([{transform:'rotate(-5deg) scale(.4)',opacity:0},{transform:'rotate(-5deg) scale(1.12)',opacity:1,offset:.6},{transform:'rotate(-5deg) scale(1)',opacity:1}],{duration:340,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});
           c.animate([{opacity:1},{opacity:0}],{delay:1250,duration:200,easing:'ease-in',fill:'forwards'});
           s.animate([{opacity:0,transform:'scale(.2) rotate(0)'},{opacity:1,transform:'scale(1) rotate(45deg)'},{opacity:0,transform:'scale(.2) rotate(90deg)'}],{delay:200,duration:800,iterations:2,fill:'both'});`,
  },

  // 6.25 s: the lid pops open; text slides in from the right (a different entrance from the pop above)
  capD: {
    dur: 2.75,
    html: `<div id="c" class="t" style="left:70px;top:1230px;font-size:96px;transform:rotate(3deg)">เปิดมาเจอ <span style="color:#FFD3E0">5 สี</span></div>
           <div class="spark" id="s1" style="left:780px;top:1200px;width:30px;height:30px"><i></i></div>
           <div class="spark" id="s2" style="left:60px;top:1215px;width:20px;height:20px"><i></i></div>`,
    anim: `c.animate([{opacity:0,translate:'140px 0'},{opacity:1,translate:'0 0'}],{duration:380,easing:'cubic-bezier(.16,1,.3,1)',fill:'both'});
           c.animate([{opacity:1},{opacity:0}],{delay:2500,duration:250,easing:'ease-in',fill:'forwards'});
           for(const [el,d] of [[s1,250],[s2,520]]) el.animate([{opacity:0,transform:'scale(.2) rotate(0)'},{opacity:1,transform:'scale(1) rotate(45deg)'},{opacity:0,transform:'scale(.2) rotate(90deg)'}],{delay:d,duration:800,iterations:3,fill:'both'});`,
  },

  // 7.25 s: the five real pan colours, one pop per eighth-note, left to right as on the palette
  chips: {
    dur: 1.75,
    html: chipKeys.map((k, i) => `<div class="dot" id="d${i}" style="left:${chipX[i]}px;top:1370px;width:94px;height:94px;background:${CH[k]}"></div>`).join(''),
    anim: chipKeys.map((k, i) => `d${i}.animate([{transform:'scale(0)',opacity:0},{transform:'scale(1.25)',opacity:1,offset:.55},{transform:'scale(1)',opacity:1}],{delay:${i * 250},duration:260,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});
           d${i}.animate([{opacity:1},{opacity:0}],{delay:1500,duration:250,easing:'ease-in',fill:'forwards'});`).join(''),
  },

  // 9.5 s: pill that grows from its left edge over the arm swatches
  label: {
    dur: 1.5,
    html: `<div id="p" style="position:absolute;left:80px;top:1225px;padding:8px 38px 14px;border-radius:26px;background:rgba(231,106,141,.92);transform-origin:0 50%;box-shadow:0 6px 16px rgba(40,10,16,.3)">
             <span class="t" style="position:static;font-size:62px;text-shadow:${ring(4.5, '#8E2748')}">สวอทช์บนแขน</span></div>
           <div class="spark" id="s" style="left:560px;top:1205px;width:28px;height:28px"><i></i></div>`,
    anim: `p.animate([{transform:'rotate(-3deg) scaleX(.2)',opacity:0},{transform:'rotate(-3deg) scaleX(1)',opacity:1}],{duration:320,easing:'cubic-bezier(.16,1,.3,1)',fill:'both'});
           p.animate([{opacity:1},{opacity:0}],{delay:1250,duration:250,easing:'ease-in',fill:'forwards'});
           s.animate([{opacity:0,transform:'scale(.2)'},{opacity:1,transform:'scale(1) rotate(45deg)'},{opacity:0,transform:'scale(.2) rotate(90deg)'}],{delay:300,duration:800,iterations:2,fill:'both'});`,
  },

  // 11.0 s: call to action slides up and settles; stays to the end
  cta: {
    dur: 3.0,
    html: `<div id="c" class="t" style="left:80px;top:1300px;font-size:58px;transform:rotate(2deg)">อยากให้ลองสีไหนต่อ<br><span style="font-size:90px">เม้นบอกน้า</span></div>
           <div class="spark" id="s" style="left:610px;top:1425px;width:26px;height:26px"><i></i></div>`,
    anim: `c.animate([{opacity:0,translate:'0 50px'},{opacity:1,translate:'0 0'}],{duration:440,easing:'cubic-bezier(.16,1,.3,1)',fill:'both'});
           s.animate([{opacity:0,transform:'scale(.3)'},{opacity:1,transform:'scale(1) rotate(45deg)'},{opacity:0,transform:'scale(.3) rotate(90deg)'}],{delay:400,duration:900,iterations:3,fill:'both'});`,
  },
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const [name, it] of Object.entries(items)) {
    const dir = path.join(P, 'ov', name);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    await page.setContent(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${it.html}</body></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(`(()=>{${it.anim}; document.getAnimations().forEach(a=>a.pause());})()`);
    const n = Math.round(it.dur * FPS);
    for (let f = 0; f < n; f++) {
      await page.evaluate((t) => document.getAnimations().forEach((a) => (a.currentTime = t)), (f / FPS) * 1000);
      await page.screenshot({ path: path.join(dir, `${String(f).padStart(3, '0')}.png`), omitBackground: true });
    }
    console.log(name, n, 'frames');
  }
  await browser.close();
})();
