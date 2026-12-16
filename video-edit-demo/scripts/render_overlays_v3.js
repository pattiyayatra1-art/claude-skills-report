// v3 overlays in the creator's own title style: rounded loopless Thai (Mitr), pastel peach fill,
// dark plum outline, no boxes, small sparkles; each text gets its own entrance. Rendered as
// transparent 30 fps PNG sequences so Chromium does the Thai shaping and the easing.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const S = '/tmp/claude-0/s/693725438686/scratchpad';
const font = (w) => 'data:font/ttf;base64,' + fs.readFileSync(path.join(S, 'fonts', `Mitr-${w}.ttf`)).toString('base64');
const FILL = '#F7D0C6';   // ~ the burned-in title's peach fill (#F1C5BC), a touch lighter
const LINE = '#4A1621';   // ~ the title's plum outline (#581E2A)
const FPS = 30;

// Outline built from a ring of shadows: reliable on HTML text, keeps Thai marks intact.
const ring = (r, c) => Array.from({ length: 24 }, (_, i) => {
  const a = (i / 24) * 2 * Math.PI;
  return `${(Math.cos(a) * r).toFixed(1)}px ${(Math.sin(a) * r).toFixed(1)}px 0 ${c}`;
}).join(',') + `,0 ${r + 4}px 10px rgba(40,10,16,.35)`;

const css = `
@font-face{font-family:M;font-weight:500;src:url('${font('Medium')}')}
@font-face{font-family:M;font-weight:600;src:url('${font('SemiBold')}')}
html,body{margin:0;width:1080px;height:1920px;background:transparent;overflow:hidden;font-family:M}
.t{position:absolute;color:${FILL};font-weight:600;line-height:1.15;text-shadow:${ring(7, LINE)};white-space:nowrap}
.spark{position:absolute;width:30px;height:30px;background:#fff;
  clip-path:polygon(50% 0,61% 39%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 39%)}
`;

const items = {
  // Hook: pops in on the first frame (scale overshoot only on the word, as visual-style allows),
  // tilted a little like a creator sticker, off-centre; leaves before the 3.13 s beat.
  hook: {
    dur: 3.13,
    offset: 140, // frame 0 lands mid-pop, so the hook is readable on the first frame
    html: `
      <div id="h" class="t" style="left:70px;top:1250px;font-size:92px;transform-origin:20% 60%">สีจริงเป็นยังไงนะ?</div>
      <div class="spark" id="s1" style="left:905px;top:1230px"></div>
      <div class="spark" id="s2" style="left:60px;top:1395px;width:20px;height:20px"></div>`,
    anim: `
      h.animate([{transform:'rotate(-4deg) scale(.55)',opacity:0},{transform:'rotate(-4deg) scale(1.07)',opacity:1,offset:.6},{transform:'rotate(-4deg) scale(1)',opacity:1}],{duration:330,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});
      h.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 -14px'}],{delay:2980,duration:150,easing:'ease-in',fill:'forwards'});
      for (const [el,d] of [[s1,120],[s2,420]]) el.animate([{opacity:0,transform:'scale(.3) rotate(0deg)'},{opacity:1,transform:'scale(1) rotate(45deg)'},{opacity:0,transform:'scale(.3) rotate(90deg)'}],{delay:d,duration:900,iterations:3,easing:'ease-in-out',fill:'both'});`,
  },
  // CTA: a different entrance (slides up and settles), in the creator's own voice, no exit (ends the video).
  cta: {
    dur: 2.43,
    html: `
      <div id="c" class="t" style="left:80px;top:1325px;font-size:58px;transform:rotate(2deg)">อยากให้ปาดสีไหนต่อ<br><span style="font-size:86px">เม้นบอกน้า</span></div>
      <div class="spark" id="s3" style="left:560px;top:1440px;width:24px;height:24px"></div>`,
    anim: `
      c.animate([{opacity:0,translate:'0 46px'},{opacity:1,translate:'0 0'}],{duration:420,easing:'cubic-bezier(.16,1,.3,1)',fill:'both'});
      s3.animate([{opacity:0,transform:'scale(.3)'},{opacity:1,transform:'scale(1) rotate(45deg)'},{opacity:0,transform:'scale(.3) rotate(90deg)'}],{delay:350,duration:900,iterations:2,easing:'ease-in-out',fill:'both'});`,
  },
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const [name, it] of Object.entries(items)) {
    const dir = path.join(S, 'ov3', name);
    fs.mkdirSync(dir, { recursive: true });
    await page.setContent(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${it.html}</body></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(`(()=>{${it.anim}; document.getAnimations().forEach(a=>a.pause());})()`);
    const n = Math.round(it.dur * FPS);
    for (let f = 0; f < n; f++) {
      const ms = (f / FPS) * 1000 + (it.offset || 0);
      await page.evaluate((t) => document.getAnimations().forEach((a) => (a.currentTime = t)), ms);
      await page.screenshot({ path: path.join(dir, `${String(f).padStart(3, '0')}.png`), omitBackground: true });
    }
    const loaded = await page.evaluate(() => document.fonts.check('600 40px M'));
    console.log(name, n, 'frames, font loaded:', loaded);
  }
  await browser.close();
})();
