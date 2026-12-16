#!/usr/bin/env bash
# v3 re-edit after the AI-slop audit: cuts land on the music's accents (every ~1.35 s),
# no synthetic push-ins (the creator's handheld motion carries it), one hard punch-in only,
# no stock whooshes, no colour/sharpen changes, overlays in the creator's own title style.
set -euo pipefail
S=/tmp/claude-0/s/693725438686/scratchpad
V="/root/.claude/uploads/01d70260-8679-52c0-a084-9117a86e7c22/fcef76de-8500fb1db916a4046b5a8e8f72f1206c.mp4"
W=$S/work; O=$S/ov3; mkdir -p $W/seg3

# Accent grid measured from the track: 1.11 2.46 3.80 5.15 6.50 7.85 9.19 10.54 (s).
# name src_in frames speed punch cx cy   -> cuts at frames 33,114,195,236,316 = 1.10 3.80 6.50 7.87 10.53 s
SEGS=(
 "A 12.18 33 1   1.00 0.5  0.5"   # hook: the finished swatch (clean shot after the source's slide transition)
 "B 0.20  81 1.5 1.00 0.5  0.5"   # product intro at 1.5x (2x looked twitchy); ends 4.25, before the dip starts fading at 4.27
 "C 4.77  81 1   1.00 0.5  0.5"   # application, from the first fully-bright frame after the dip (4.77)
 "D 7.47  41 1   1.22 0.36 0.58"  # the one punch-in: hard, no ramp, on the swatch being laid down
 "E 8.837 80 1   1.00 0.5  0.5"   # reveal, last frame 11.47, before the slide transition starts at 11.53
 "F 12.20 32 1   1.00 0.5  0.5"   # final hold (same shot as the hook, so the replay loops)
)

LIST=$W/seg3/list.txt; : > $LIST
for s in "${SEGS[@]}"; do
  read -r n a fr sp z cx cy <<<"$s"
  ffmpeg -v error -y -ss $a -i "$V" -an -filter_complex "
    setpts=(PTS-STARTPTS)/$sp,fps=30,
    crop=w=trunc(iw/$z/2)*2:h=trunc(ih/$z/2)*2:x=(iw-iw/$z)*$cx:y=(ih-ih/$z)*$cy,
    scale=1080:1920:flags=lanczos,format=yuv420p" \
    -frames:v $fr -c:v libx264 -crf 12 -preset fast $W/seg3/$n.mp4
  echo "file '$W/seg3/$n.mp4'" >> $LIST
done
ffmpeg -v error -y -f concat -safe 0 -i $LIST -c copy $W/seg3/joined.mp4
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $W/seg3/joined.mp4)
FO=$(python3 -c "print(round($D-0.5,2))")
echo "timeline duration: $D"

ffmpeg -v error -y -i $W/seg3/joined.mp4 -i "$V" \
  -framerate 30 -i $O/hook/%03d.png -framerate 30 -i $O/cta/%03d.png \
  -filter_complex "
  [3]setpts=PTS-STARTPTS+9.2/TB[ct];
  [0][2]overlay=eof_action=pass[v1];
  [v1][ct]overlay=eof_action=pass,format=yuv420p[v];
  [1:a]atrim=0:$D,asetpts=PTS-STARTPTS,afade=t=out:st=$FO:d=0.5,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100[a]" \
  -map "[v]" -map "[a]" -t $D -r 30 -c:v libx264 -crf 18 -preset slow -profile:v high -pix_fmt yuv420p \
  -c:a aac -b:a 192k -movflags +faststart "$1"
echo "wrote $1"
