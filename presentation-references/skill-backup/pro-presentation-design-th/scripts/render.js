// Usage: node render.js deck.pptx outDir [scale]
// PPTX -> PDF (LibreOffice) -> PNG per slide (pdfjs + napi canvas)
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { createCanvas } = require('@napi-rs/canvas');

class NodeCanvasFactory {
  create(w, h) { const canvas = createCanvas(w, h); return { canvas, context: canvas.getContext('2d') }; }
  reset(cc, w, h) { cc.canvas.width = w; cc.canvas.height = h; }
  destroy(cc) { cc.canvas.width = 0; cc.canvas.height = 0; }
}

(async () => {
  const pptx = path.resolve(process.argv[2]);
  const outDir = path.resolve(process.argv[3]);
  const scale = parseFloat(process.argv[4] || '1.5');
  fs.mkdirSync(outDir, { recursive: true });
  for (const f of fs.readdirSync(outDir)) if (/^slide-\d+\.png$/.test(f)) fs.unlinkSync(path.join(outDir, f));
  execFileSync('C:\\Program Files\\LibreOffice\\program\\soffice.com',
    ['--headless', '--convert-to', 'pdf', '--outdir', outDir, pptx],
    { timeout: 240000, stdio: 'inherit' });
  const pdfPath = path.join(outDir, path.basename(pptx, '.pptx') + '.pdf');
  const pdfjs = require('pdfjs-dist/legacy/build/pdf.js');
  const factory = new NodeCanvasFactory();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(fs.readFileSync(pdfPath)), canvasFactory: factory, useSystemFonts: true }).promise;
  const pad = String(doc.numPages).length;
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const vp = page.getViewport({ scale });
    const cc = factory.create(Math.ceil(vp.width), Math.ceil(vp.height));
    cc.context.fillStyle = '#ffffff'; cc.context.fillRect(0, 0, cc.canvas.width, cc.canvas.height);
    await page.render({ canvasContext: cc.context, viewport: vp, canvasFactory: factory }).promise;
    const file = path.join(outDir, `slide-${String(n).padStart(Math.max(pad, 2), '0')}.png`);
    fs.writeFileSync(file, cc.canvas.toBuffer('image/png'));
    console.log(file);
  }
  console.log('pages:', doc.numPages);
})().catch(e => { console.error(e); process.exit(1); });
