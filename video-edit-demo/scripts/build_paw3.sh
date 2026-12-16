#!/usr/bin/env bash
# Paw palette edit v2: brighter grade, bright flash instead of a dark flicker, and effects tied to beats/actions.
# Hard cuts on the 120 BPM grid (2.0 3.5 5.0 7.0 s) and one dissolve at 9.0 s; title graphic static for the whole clip.
# v3: sources come from paw/sr/<seg>.mp4 (ESPCN x3 super-resolved by sr_segments.py) for a sharper picture.
# Usage: bash build_paw3.sh <raw.mp4> <out.mp4>   (needs paw/sr/*, paw/title.png, paw/bed.wav, paw/sfx.wav, paw/ov/*)
set -euo pipefail
S=/tmp/claude-0/s/693725438686/scratchpad
RAW="$1"; OUT="$2"
W=$S/work; P=$W/paw; O=$P/ov; mkdir -p $P/seg3

GRADE="eq=brightness=0.05:contrast=1.07:saturation=1.18:gamma=1.15"

# Per-segment move on a 2x upscale, zooming about a focus point (px,py as fractions of the frame).
# name src_in frames speed  zoom-expression (z)                                             px   py
SEGS=(
 "A 146.0 60 1   1+0.05*(1-pow(1-min(on/59,1),2))                                            0.72 0.45"  # slow push toward the palette
 "B 6.0   45 1   1+0.16*pow(max(0,1-on/14),2)                                                0.5  0.45"  # punch-out on the cut, then settle
 "C 14.5  45 2   1                                                                           0.5  0.5"   # flip at 2x, no extra move
 "D 35.5  60 1.6 1+0.10*exp(-pow((on-38)/5,2))                                               0.5  0.55"  # bump on the lid pop (6.25 s)
 "E 40.0  67 1   1+0.15*(0.5-0.5*cos(3.14159*min(on/66,1)))                                  0.5  0.58"  # slow push into the pans
 "F 131.2 150 1  1                                                                           0.5  0.5"   # clean result, no move
)
# Bright flashes (not dark dips): at the hook (0.5 s) and on the lid pop (6.25 s)
declare -A FLASH=( [A]="0.30*exp(-pow((n-15)/3,2))" [D]="0.22*exp(-pow((n-38)/2.5,2))" )

for s in "${SEGS[@]}"; do
  read -r n a fr sp z px py <<<"$s"
  pre=""; [[ -n "${FLASH[$n]:-}" ]] && pre="eq=brightness='${FLASH[$n]}':eval=frame,"
  zp="zoompan=z='$z':x='(iw-iw/zoom)*$px':y='(ih-ih/zoom)*$py':d=1:s=1080x1920:fps=30,"
  [[ "$z" == "1" ]] && zp=""
  ffmpeg -v error -y -i $P/sr/$n.mp4 -an -filter_complex \
    "setpts=(PTS-STARTPTS)/$sp,fps=30,scale=2160:3840:flags=lanczos,${zp}scale=1080:1920:flags=lanczos,${pre}format=yuv420p" \
    -frames:v $fr -c:v libx264 -crf 12 -preset fast $P/seg3/$n.mp4
done

ffmpeg -v error -y -i $P/seg3/A.mp4 -i $P/seg3/B.mp4 -i $P/seg3/C.mp4 -i $P/seg3/D.mp4 -i $P/seg3/E.mp4 \
  -filter_complex "[0][1][2][3][4]concat=n=5:v=1:a=0[v]" -map "[v]" -c:v libx264 -crf 12 -preset fast $P/seg3/v1.mp4
# 277 + 150 - 7 = 420 frames = 14.0 s; 7-frame dissolve starting at 9.0 s
ffmpeg -v error -y -i $P/seg3/v1.mp4 -i $P/seg3/F.mp4 \
  -filter_complex "[0][1]xfade=transition=fade:duration=0.2333:offset=9.0[v]" -map "[v]" -c:v libx264 -crf 12 -preset fast $P/seg3/joined.mp4

# overlay start times (s): burst 0.40  capB 2.00  capD 6.25  chips 7.25  label 9.50  cta 11.00
ffmpeg -v error -y -i $P/seg3/joined.mp4 -loop 1 -i $P/title.png \
  -framerate 30 -i $O/burst/%03d.png -framerate 30 -i $O/capB/%03d.png -framerate 30 -i $O/capD/%03d.png \
  -framerate 30 -i $O/chips/%03d.png -framerate 30 -i $O/label/%03d.png -framerate 30 -i $O/cta/%03d.png \
  -i $P/bed.wav -i $P/sfx.wav \
  -filter_complex "
  [0]${GRADE},hqdn3d=2:2:4:4,unsharp=5:5:1.0:5:5:0[g];
  [2]setpts=PTS-STARTPTS+0.40/TB[o1]; [3]setpts=PTS-STARTPTS+2.00/TB[o2]; [4]setpts=PTS-STARTPTS+6.25/TB[o3];
  [5]setpts=PTS-STARTPTS+7.25/TB[o4]; [6]setpts=PTS-STARTPTS+9.50/TB[o5]; [7]setpts=PTS-STARTPTS+11.00/TB[o6];
  [g][1]overlay=0:0:shortest=1[a0];
  [a0][o1]overlay=eof_action=pass[a1]; [a1][o2]overlay=eof_action=pass[a2]; [a2][o3]overlay=eof_action=pass[a3];
  [a3][o4]overlay=eof_action=pass[a4]; [a4][o5]overlay=eof_action=pass[a5]; [a5][o6]overlay=eof_action=pass,format=yuv420p[v];
  [8:a]volume=0.8[bed]; [9:a]volume=0.9[fx];
  [bed][fx]amix=inputs=2:duration=first:normalize=0,atrim=0:14,asetpts=PTS-STARTPTS,loudnorm=I=-14:TP=-2:LRA=11,alimiter=limit=0.8:level=disabled,aresample=44100[a]" \
  -map "[v]" -map "[a]" -t 14 -r 30 -c:v libx264 -crf 15 -preset slow -profile:v high -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:a aac -b:a 192k -movflags +faststart "$OUT"
echo "wrote $OUT"
