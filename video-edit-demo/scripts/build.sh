#!/usr/bin/env bash
# Re-edit of the Timephoria #06 swatch clip: hook-first order, tighter pacing,
# punch-ins, Thai overlays, whoosh SFX, loudness-normalised music bed. 1080x1920 @30.
set -euo pipefail
S=/tmp/claude-0/s/693725438686/scratchpad
V="/root/.claude/uploads/01d70260-8679-52c0-a084-9117a86e7c22/fcef76de-8500fb1db916a4046b5a8e8f72f1206c.mp4"
W=$S/work; O=$S/ov; mkdir -p $W/seg

# name  src_in src_out speed z0   z1   cx   cy    (cx,cy = zoom focus, fraction of frame)
SEGS=(
 "A 12.25 13.25 1 1.00 1.10 0.47 0.52" # hook: payoff preview (clean shot after the source's slide transition)
 "B 0.6  4.3  2 1.00 1.06 0.50 0.50"   # product intro, 2x
 "C 4.9  7.4  1 1.05 1.05 0.45 0.58"   # application (skips the 4.5s dip-to-dark)
 "D 7.4  9.6  1 1.25 1.25 0.36 0.58"   # punch-in on the swatch being laid down
 "E 9.6  11.6 1 1.00 1.10 0.45 0.55"   # reveal (stops before the source's messy 11.65-12.15 slide transition)
 "F 12.2 13.25 1 1.10 1.20 0.47 0.52"  # final swatch hold + CTA (hard cut over that transition)
)

LIST=$W/seg/list.txt; : > $LIST
for s in "${SEGS[@]}"; do
  read -r n a b sp z0 z1 cx cy <<<"$s"
  N=$(python3 -c "print(round(($b-$a)/$sp*30))")
  ffmpeg -v error -y -ss $a -to $b -i "$V" -an -filter_complex "
    setpts=(PTS-STARTPTS)/$sp,fps=30,
    scale=2160:3840:flags=lanczos,
    zoompan=z='$z0+($z1-$z0)*on/max(1,$N-1)':
      x='max(0,min(iw-iw/zoom,iw*$cx-iw/zoom/2))':
      y='max(0,min(ih-ih/zoom,ih*$cy-ih/zoom/2))':d=1:s=1080x1920:fps=30,
    eq=contrast=1.03,unsharp=5:5:0.4,format=yuv420p" \
    -frames:v $N -c:v libx264 -crf 12 -preset fast $W/seg/$n.mp4
  echo "file '$W/seg/$n.mp4'" >> $LIST
done
ffmpeg -v error -y -f concat -safe 0 -i $LIST -c copy $W/seg/joined.mp4
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $W/seg/joined.mp4)
echo "timeline duration: $D"

# Whoosh SFX (synthesised filtered pink noise, free) for the cuts
ffmpeg -v error -y -f lavfi -i "anoisesrc=color=pink:d=0.32:a=0.9:r=44100" \
  -af "highpass=f=700,lowpass=f=7000,afade=t=in:d=0.22:curve=exp,afade=t=out:st=0.22:d=0.10,volume=0.30,aformat=channel_layouts=stereo" $W/whoosh.wav

FO=$(python3 -c "print(round($D-0.6,2))")
ffmpeg -v error -y -i $W/seg/joined.mp4 -i "$V" -i $W/whoosh.wav \
  -loop 1 -t $D -i $O/hook.png -loop 1 -t $D -i $O/step.png \
  -loop 1 -t $D -i $O/chip.png -loop 1 -t $D -i $O/cta.png \
  -filter_complex "
  [3]format=rgba,fade=t=out:st=2.70:d=0.15:alpha=1[hk];
  [4]format=rgba,fade=t=in:st=2.95:d=0.15:alpha=1,fade=t=out:st=7.25:d=0.15:alpha=1[st];
  [5]format=rgba,fade=t=in:st=7.80:d=0.20:alpha=1[ch];
  [6]format=rgba,fade=t=in:st=9.55:d=0.20:alpha=1[ct];
  [0][hk]overlay=enable='lt(t,2.86)'[v1];
  [v1][st]overlay=enable='between(t,2.95,7.41)'[v2];
  [v2][ch]overlay=enable='gte(t,7.80)'[v3];
  [v3][ct]overlay=enable='gte(t,9.55)',format=yuv420p[v];
  [1:a]atrim=0:$D,asetpts=PTS-STARTPTS,afade=t=out:st=$FO:d=0.6[bed];
  [2]asplit=5[w1][w2][w3][w4][w5];
  [w1]adelay=780|780[x1];[w2]adelay=2630|2630[x2];[w3]adelay=5130|5130[x3];[w4]adelay=7330|7330[x4];[w5]adelay=9330|9330[x5];
  [bed][x1][x2][x3][x4][x5]amix=inputs=6:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100[a]" \
  -map "[v]" -map "[a]" -t $D -r 30 -c:v libx264 -crf 18 -preset slow -profile:v high -pix_fmt yuv420p \
  -c:a aac -b:a 192k -movflags +faststart "$1"
echo "wrote $1"
