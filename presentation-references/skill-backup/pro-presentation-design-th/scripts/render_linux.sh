#!/bin/bash
# usage: render.sh deck.pptx outdir   (Linux render: soffice -> pdf -> png + contact sheet)
set -e
D=$1; O=$2; rm -rf $O; mkdir -p $O
soffice --headless --convert-to pdf --outdir $O $D >/dev/null 2>&1
pdftoppm -r 80 -png $O/$(basename ${D%.pptx}).pdf $O/s
ls $O | head -30
