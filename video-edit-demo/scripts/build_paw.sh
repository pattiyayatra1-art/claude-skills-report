#!/usr/bin/env bash
# Edit of the raw paw-palette take in the style observed on the channel (@_.suthida):
# finished-result hook with a lighting flicker, hard cuts on the beat, one dissolve, static top-centre title
# for the whole clip, music-only audio, ends on the continuous result shot (no jump cut).
# Usage: bash build_paw.sh <raw.mp4> <out.mp4>
set -euo pipefail
S=/tmp/claude-0/s/693725438686/scratchpad
RAW="$1"; OUT="$2"
W=$S/work; P=$W/paw; mkdir -p $P/seg

# name  src_in  frames speed   (30 fps; cuts at 2.0 3.5 5.0 7.0 s, dissolve at 9.0 s = beats at 120 BPM)
SEGS=(
 "A 146.0 60 1"     # hook: finished swatches beside the palette (flicker added below)
 "B 6.0   45 1"     # closed paw palette in hand
 "C 14.5  45 2"     # flip to the back, 2x
 "D 35.5  60 1.6"   # lid opening, 1.6x
 "E 40.0  67 1"     # open palette, five pans (7 extra frames feed the dissolve)
 "F 131.2 150 1"    # one continuous take: palette comes in beside the arm, blush wash, settles on the result
)
FLICK="eq=brightness='-0.5*max(0,1-abs(n-15)/6)':eval=frame,"   # dim-and-snap-back at 0.5 s, like the channel's hook
for s in "${SEGS[@]}"; do
  read -r n a fr sp <<<"$s"
  pre=""; [[ $n == A ]] && pre=$FLICK
  ffmpeg -v error -y -ss $a -i "$RAW" -an -filter_complex \
    "setpts=(PTS-STARTPTS)/$sp,fps=30,scale=1080:1920:flags=lanczos,${pre}format=yuv420p" \
    -frames:v $fr -c:v libx264 -crf 12 -preset fast $P/seg/$n.mp4
done

ffmpeg -v error -y -i $P/seg/A.mp4 -i $P/seg/B.mp4 -i $P/seg/C.mp4 -i $P/seg/D.mp4 -i $P/seg/E.mp4 \
  -filter_complex "[0][1][2][3][4]concat=n=5:v=1:a=0[v1]" -map "[v1]" -c:v libx264 -crf 12 -preset fast $P/seg/v1.mp4
cp $P/seg/F.mp4 $P/seg/v2.mp4
# 277 + 150 - 7 = 420 frames = 14.0 s; dissolve of 7 frames starting at 9.0 s
ffmpeg -v error -y -i $P/seg/v1.mp4 -i $P/seg/v2.mp4 \
  -filter_complex "[0][1]xfade=transition=fade:duration=0.2333:offset=9.0[v]" -map "[v]" -c:v libx264 -crf 12 -preset fast $P/seg/joined.mp4

ffmpeg -v error -y -i $P/seg/joined.mp4 -loop 1 -i $P/title.png -i $P/bed.wav \
  -filter_complex "[0][1]overlay=0:0:shortest=1,format=yuv420p[v];[2:a]atrim=0:14,asetpts=PTS-STARTPTS,loudnorm=I=-14:TP=-2:LRA=11,alimiter=limit=0.8:level=disabled,aresample=44100[a]" \
  -map "[v]" -map "[a]" -t 14 -r 30 -c:v libx264 -crf 18 -preset slow -profile:v high -pix_fmt yuv420p \
  -c:a aac -b:a 192k -movflags +faststart "$OUT"
echo "wrote $OUT"
