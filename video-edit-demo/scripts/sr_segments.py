"""Super-resolve only the source ranges the edit uses (ESPCN x3: 360x640 -> 1080x1920, free, runs on CPU).
Each segment becomes paw/sr/<name>.mp4 at 30 fps, 1080x1920, tagged bt709 (source is untagged SD-size, i.e. bt601).
Usage: python3 sr_segments.py <raw.mp4>"""
import cv2, subprocess, sys, math, os
import numpy as np

RAW = sys.argv[1]
OUT = '/tmp/claude-0/s/693725438686/scratchpad/work/paw/sr'
MODEL = '/tmp/claude-0/s/693725438686/scratchpad/sr/ESPCN_x3.pb'
os.makedirs(OUT, exist_ok=True)

# name, src_in (s), output frames, speed  -- must match SEGS in build_paw3.sh
SEGS = [('A', 146.0, 60, 1), ('B', 6.0, 45, 1), ('C', 14.5, 45, 2), ('D', 35.5, 60, 1.6), ('E', 40.0, 67, 1), ('F', 131.2, 150, 1)]

sr = cv2.dnn_superres.DnnSuperResImpl_create()
sr.readModel(MODEL)
sr.setModel('espcn', 3)
FB = 360 * 640 * 3
for name, t0, fr, sp in SEGS:
    need = math.ceil(fr * sp) + 2
    dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', str(t0), '-i', RAW, '-frames:v', str(need), '-an',
                            '-vf', 'scale=in_color_matrix=bt709:in_range=tv:out_range=pc', '-pix_fmt', 'bgr24', '-f', 'rawvideo', '-'],
                           stdout=subprocess.PIPE)
    enc = subprocess.Popen(
        ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '1080x1920', '-framerate', '30', '-i', '-',
         '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p',
         '-c:v', 'libx264', '-crf', '10', '-preset', 'fast', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
         f'{OUT}/{name}.mp4'], stdin=subprocess.PIPE)
    for _ in range(need):
        buf = dec.stdout.read(FB)
        if len(buf) < FB: break
        img = np.frombuffer(buf, np.uint8).reshape(640, 360, 3)
        enc.stdin.write(sr.upsample(img).tobytes())
    enc.stdin.close(); enc.wait(); dec.stdout.close(); dec.wait()
    print(name, need, 'frames done')
