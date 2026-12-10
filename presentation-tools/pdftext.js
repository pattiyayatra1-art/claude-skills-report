// Usage: node pdftext.js file.pdf [firstPage] [lastPage]  -> text (poppler pdftotext -layout). Use to VERIFY numbers against source PDFs.
const { execFileSync } = require('child_process'); const [f, a, b] = process.argv.slice(2);
const args = ['-layout', ...(a ? ['-f', a] : []), ...(b ? ['-l', b] : []), f, '-'];
process.stdout.write(execFileSync('pdftotext', args, { maxBuffer: 64e6 }));
