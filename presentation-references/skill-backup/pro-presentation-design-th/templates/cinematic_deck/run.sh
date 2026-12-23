#!/bin/bash
# bash run.sh <folder with node_modules: pptxgenjs sharp jszip>  -> deck.pptx, r/*.png, pub/, st/*.jpg
cd "$(dirname "$0")" || exit 1; M=${1:-$PWD/node_modules}; SC=${SCRIPTS:-../../scripts}
[ -d img ] || NODE_PATH=$M node make_demo.js || exit 1
pptx() { export NODE_PATH=$M; node build.js raw.pptx && node anim.js raw.pptx deck.pptx || return 1; rm -rf r; mkdir r; soffice --headless --convert-to pdf --outdir r deck.pptx >/dev/null 2>&1; pdftoppm -r 80 -png r/deck.pdf r/s; node $SC/animcheck.js deck.pptx; node $SC/check.js deck.pptx 2>&1 | grep parseErrors; }
web() { node web.js && node test.js; }   # Playwright comes from the default NODE_PATH
pptx & P=$!; web; W=$?; wait $P && exit $W
