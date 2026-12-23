#!/bin/bash
# bash run.sh [folder with node_modules: pptxgenjs sharp jszip @xmldom/xmldom] -> deck.pptx, r/*.png, view.jpg
cd "$(dirname "$0")" || exit 1; export NODE_PATH=${1:-$PWD/node_modules}; SC=${SCRIPTS:-../../scripts}
fc-list | grep -qi trirong && fc-list | grep -qi anuphan || echo "WARNING: Trirong/Anuphan not installed, the pictures below use other fonts (run fonts.sh)"
[ -d img ] || node make_images.js || exit 1
node build.js raw.pptx >/dev/null && node anim.js raw.pptx deck.pptx || exit 1
rm -rf r; mkdir r; soffice --headless --convert-to pdf --outdir r deck.pptx >/dev/null 2>&1; pdftoppm -r 80 -png r/deck.pdf r/s
node $SC/animcheck.js deck.pptx; node $SC/check.js deck.pptx 2>&1 | grep parseErrors; node test.js deck.pptx
command -v montage >/dev/null && montage r/s-*.png -tile 3x -geometry 900x+8+8 -background '#7a8582' view.jpg
