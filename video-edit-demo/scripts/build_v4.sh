#!/usr/bin/env bash
# v4: creative effects added while keeping accent-aligned cuts and the creator's style.
# New vs v3: zoom-out reveal on the hook, warm light leak on a beat accent, white flash
# at the D→E cut, colour swatch label with sparkles, synthesised SFX (shimmer + chime).
set -euo pipefail
S=/tmp/claude-0/s/693725438686/scratchpad
V="/root/.claude/uploads/01d70260-8679-52c0-a084-9117a86e7c22/fcef76de-8500fb1db916a4046b5a8e8f72f1206c.mp4"
W=$S/work; O=$S/ov4; mkdir -p $W/seg4

# Accent grid: 1.11 2.46 3.80 5.15 6.50 7.85 9.19 10.54 (s)
# Cuts land on accents at output: 1.10 3.80 6.50 7.87 10.53
# name  src_in  frames speed zoom   cx   cy
SEGS=(
 "A 12.18 33 1   ZOOM 0.5  0.5"   # hook: zoom-out reveal 1.12→1.0
 "B 0.20  81 1.5 1.00 0.5  0.5"   # intro at 1.5×
 "C 4.77  81 1   1.00 0.5  0.5"   # application
 "D 7.47  41 1   1.22 0.36 0.58"  # hard punch-in
 "E 8.837 80 1   1.00 0.5  0.5"   # reveal (last frame before slide transition)
 "F 12.20 32 1   1.00 0.5  0.5"   # hold / loop
)

LIST=$W/seg4/list.txt; : > "$LIST"
for s in "${SEGS[@]}"; do
  read -r n a fr sp z cx cy <<<"$s"
  if [[ "$z" == "ZOOM" ]]; then
    # Eased zoom-out from 1.12 to 1.0 over 33 frames (ease-out quadratic)
    ffmpeg -v error -y -ss "$a" -i "$V" -an -filter_complex \
      "setpts=PTS-STARTPTS,fps=30,zoompan=z='1.0+0.12*(1-min(on/32\,1))*(1-min(on/32\,1))':d=1:x='(iw-iw/zoom)/2':y='(ih-ih/zoom)/2':s=1080x1920:fps=30,format=yuv420p" \
      -frames:v "$fr" -c:v libx264 -crf 12 -preset fast "$W/seg4/$n.mp4"
  else
    ffmpeg -v error -y -ss "$a" -i "$V" -an -filter_complex \
      "setpts=(PTS-STARTPTS)/$sp,fps=30,crop=w=trunc(iw/$z/2)*2:h=trunc(ih/$z/2)*2:x=(iw-iw/$z)*$cx:y=(ih-ih/$z)*$cy,scale=1080:1920:flags=lanczos,format=yuv420p" \
      -frames:v "$fr" -c:v libx264 -crf 12 -preset fast "$W/seg4/$n.mp4"
  fi
  echo "file '$W/seg4/$n.mp4'" >> "$LIST"
done

ffmpeg -v error -y -f concat -safe 0 -i "$LIST" -c copy "$W/seg4/joined.mp4"
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$W/seg4/joined.mp4")
FO=$(python3 -c "print(round($D-0.5,2))")
echo "timeline duration: $D   fade-out at: $FO"

# Overlay timeline (output seconds):
#   hook    0.00  (93 frames, same as v3)
#   leak    4.10  (9 frames, accent in C at ~4.18)
#   flash   7.83  (6 frames, D→E cut at 7.87)
#   label   8.17  (60 frames, accent in E at ~8.22)
#   cta     9.20  (72 frames, same as v3)

ffmpeg -v error -y \
  -i "$W/seg4/joined.mp4" \
  -i "$V" \
  -framerate 30 -i "$O/hook/%03d.png" \
  -framerate 30 -i "$O/leak/%03d.png" \
  -framerate 30 -i "$O/flash/%03d.png" \
  -framerate 30 -i "$O/label/%03d.png" \
  -framerate 30 -i "$O/cta/%03d.png" \
  -filter_complex "
  [3]setpts=PTS-STARTPTS+4.10/TB[lk];
  [4]setpts=PTS-STARTPTS+7.83/TB[fl];
  [5]setpts=PTS-STARTPTS+8.17/TB[lb];
  [6]setpts=PTS-STARTPTS+9.20/TB[ct];
  [0][2]overlay=eof_action=pass[v1];
  [v1][lk]overlay=eof_action=pass[v2];
  [v2][fl]overlay=eof_action=pass[v3];
  [v3][lb]overlay=eof_action=pass[v4];
  [v4][ct]overlay=eof_action=pass,format=yuv420p[v];
  anoisesrc=c=pink:d=0.3:s=44100,highpass=f=3500,lowpass=f=11000,afade=t=in:d=0.08,afade=t=out:st=0.15:d=0.15,volume=0.07,adelay=4100|4100,apad[sfx1];
  aevalsrc='sin(2*PI*2093*t)*exp(-t*8)+0.5*sin(2*PI*3135*t)*exp(-t*10)':d=0.4:s=44100,afade=t=in:d=0.02,volume=0.05,adelay=8170|8170,apad[sfx2];
  [1:a]atrim=0:$D,asetpts=PTS-STARTPTS,afade=t=out:st=$FO:d=0.5[amain];
  [amain][sfx1][sfx2]amix=inputs=3:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100[a]" \
  -map "[v]" -map "[a]" -t "$D" -r 30 -c:v libx264 -crf 18 -preset slow -profile:v high -pix_fmt yuv420p \
  -c:a aac -b:a 192k -movflags +faststart "$1"
echo "wrote $1"
