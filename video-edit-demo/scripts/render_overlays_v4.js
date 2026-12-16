// v4 overlays: hook + warm light leak + white flash + colour label + CTA
// New effects tied to music accents and on-screen actions; sparkles and varied entrances.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const S = '/tmp/claude-0/s/693725438686/scratchpad';
const font = (w) => 'data:font/ttf;base64,' + fs.readFileSync(path.join(S, 'fonts', `Mitr-${w}.ttf`)).toString('base64');
const FILL = '#F7D0C6';
const LINE = '#4A1621';
const FPS = 30;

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
  // Hook text — pop-in with scale overshoot, tilted sticker style
  hook: {
    dur: 3.13,
    offset: 140,
    html: `
      <div id="h" class="t" style="left:70px;top:1250px;font-size:92px;transform-origin:20% 60%">สีจริงเป็นยังไงนะ?</div>
      <div class="spark" id="s1" style="left:905px;top:1230px"></div>
      <div class="spark" id="s2" style="left:60px;top:1395px;width:20px;height:20px"></div>`,
    anim: `
      h.animate([{transform:'rotate(-4deg) scale(.55)',opacity:0},{transform:'rotate(-4deg) scale(1.07)',opacity:1,offset:.6},{transform:'rotate(-4deg) scale(1)',opacity:1}],{duration:330,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});
      h.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 -14px'}],{delay:2980,duration:150,easing:'ease-in',fill:'forwards'});
      for(const[el,d]of[[s1,120],[s2,420]])el.animate([{opacity:0,transform:'scale(.3) rotate(0deg)'},{opacity:1,transform:'scale(1) rotate(45deg)'},{opacity:0,transform:'scale(.3) rotate(90deg)'}],{delay:d,duration:900,iterations:3,easing:'ease-in-out',fill:'both'});`,
  },

  // Warm light leak — radial glow from upper-right, fades in and out on a beat accent
  leak: {
    dur: 0.30, // 9 frames
    html: `<div id="lk" style="position:absolute;inset:0;background:radial-gradient(ellipse 70% 90% at 80% 25%,rgba(255,195,145,0.55) 0%,rgba(247,208,198,0.3) 25%,transparent 55%)"></div>`,
    anim: `lk.animate([{opacity:0},{opacity:1,offset:0.35},{opacity:1,offset:0.65},{opacity:0}],{duration:300,easing:'ease-in-out',fill:'both'});`,
  },

  // White flash — camera-flash reveal at D→E cut
  flash: {
    dur: 0.20, // 6 frames
    html: `<div id="fl" style="position:absolute;inset:0;background:white"></div>`,
    anim: `fl.animate([{opacity:0.85},{opacity:0}],{duration:200,easing:'cubic-bezier(.1,.7,.7,1)',fill:'both'});`,
  },

  // Colour label — swatch dot + shade name, pops in at the reveal accent
  label: {
    dur: 2.0, // 60 frames
    html: `
      <div id="lb" style="position:absolute;left:280px;top:770px;display:flex;align-items:center;gap:14px;transform-origin:left center">
        <div style="width:52px;height:52px;border-radius:50%;background:#BC7569;border:4px solid ${FILL};box-shadow:0 3px 12px rgba(0,0,0,0.3)"></div>
        <div class="t" style="position:static;font-size:46px">โทนชมพูอมน้ำตาล</div>
      </div>
      <div class="spark" id="s4" style="left:244px;top:752px;width:22px;height:22px"></div>
      <div class="spark" id="s5" style="left:730px;top:800px;width:18px;height:18px"></div>`,
    anim: `
      lb.animate([{transform:'scale(0) translateY(20px)',opacity:0},{transform:'scale(1.06) translateY(-2px)',opacity:1,offset:0.65},{transform:'scale(1) translateY(0)',opacity:1}],{duration:350,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});
      lb.animate([{opacity:1},{opacity:0}],{delay:1750,duration:250,easing:'ease-in',fill:'forwards'});
      s4.animate([{opacity:0,transform:'scale(.2) rotate(0deg)'},{opacity:1,transform:'scale(1) rotate(45deg)'},{opacity:0,transform:'scale(.2) rotate(90deg)'}],{delay:250,duration:700,iterations:2,easing:'ease-in-out',fill:'both'});
      s5.animate([{opacity:0,transform:'scale(.2) rotate(0deg)'},{opacity:1,transform:'scale(.8) rotate(45deg)'},{opacity:0,transform:'scale(.2) rotate(90deg)'}],{delay:450,duration:600,iterations:2,easing:'ease-in-out',fill:'both'});`,
  },

  // CTA — slides up with settle, different entrance from the hook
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
    const dir = path.join(S, 'ov4', name);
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
