// Usage: node photo_get.js <candidates.json> <index> <outFile.jpg>   Downloads the 1280px thumb (1600/1920 get 400/429 on Wikimedia) + writes <out>.credit.txt
const fs = require('fs'); const [j, i, out] = process.argv.slice(2); const c = JSON.parse(fs.readFileSync(j))[+i];
(async () => {
  const r = await fetch(c.thumb, { headers: { 'User-Agent': 'deck-research/1.0 (presentation image search)' } });
  if (!r.ok) { console.error('HTTP ' + r.status); process.exit(2); }
  fs.writeFileSync(out, Buffer.from(await r.arrayBuffer()));
  fs.writeFileSync(out + '.credit.txt', `ภาพ: ${c.artist || 'ไม่ระบุ'} / Wikimedia Commons · ${c.license}\n${c.page}\n`); console.log(out, c.license);
})();
