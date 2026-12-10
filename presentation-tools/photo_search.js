// Usage: node photo_search.js "query" [limit=30] [outJson]
// Wikimedia Commons, ONE request (rate-limit friendly, UA set, 429 -> wait+retry up to 3x). Prints candidates with license/size/artist.
// Open-license only (PD, CC0, CC BY, CC BY-SA). Always read the file TITLE before use (wrong place/people/watermark).
const fs = require('fs');
const [q, limit = 30, outJson = 'photo_candidates.json'] = process.argv.slice(2);
const UA = 'deck-research/1.0 (presentation image search)';
const strip = s => (s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
(async () => {
  const u = new URL('https://commons.wikimedia.org/w/api.php');
  Object.entries({ action: 'query', generator: 'search', gsrsearch: q + ' filetype:bitmap', gsrnamespace: 6, gsrlimit: limit, prop: 'imageinfo', iiprop: 'url|size|extmetadata', iiurlwidth: 1280, format: 'json' }).forEach(([k, v]) => u.searchParams.set(k, v));
  for (let t = 0; t < 3; t++) {
    const r = await fetch(u, { headers: { 'User-Agent': UA } }); const txt = await r.text();
    if (r.ok && txt.startsWith('{')) {
      const pages = Object.values(JSON.parse(txt).query?.pages || {});
      const rows = pages.map(p => { const i = p.imageinfo[0], m = i.extmetadata || {}; return { title: p.title, w: i.width, h: i.height, license: strip(m.LicenseShortName?.value), artist: strip(m.Artist?.value).slice(0, 60), page: i.descriptionurl, thumb: i.thumburl, url: i.url }; })
        .filter(x => /^(Public domain|CC0|CC BY|CC BY-SA)/i.test(x.license || '')).sort((a, b) => b.w * b.h - a.w * a.h);
      fs.writeFileSync(outJson, JSON.stringify(rows, null, 1)); rows.forEach((x, i) => console.log(i, x.w + 'x' + x.h, x.license, '|', x.title.slice(5, 70), '|', x.artist)); return;
    }
    console.error('rate-limited/HTTP ' + r.status + ' - wait 60s'); await new Promise(r => setTimeout(r, 60000));
  }
  process.exit(2);
})();
