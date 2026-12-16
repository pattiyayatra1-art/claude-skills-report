"""Synthesised placeholder bed: 120 BPM (beat 0.5 s, bar 2 s), C-major pop loop, 14.0 s, stereo 44.1 kHz.
Free and royalty-free because it is generated here; swap for a trending TikTok sound when posting."""
import numpy as np, wave, sys

SR = 44100
BPM = 120
BEAT = 60 / BPM
DUR = 14.0
N = int(SR * (DUR + 0.5))
rng = np.random.default_rng(7)
mix = np.zeros(N)

def add(sig, t0, gain=1.0):
    i = int(t0 * SR)
    if i >= N: return
    j = min(N, i + len(sig))
    mix[i:j] += sig[: j - i] * gain

t = lambda d: np.arange(int(SR * d)) / SR
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)

def kick():
    x = t(0.30)
    f = 45 + 110 * np.exp(-x * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 9)

def clap():
    x = t(0.20)
    n = rng.standard_normal(len(x))
    n = n - np.convolve(n, np.ones(8) / 8, mode='same')   # crude high-pass
    env = np.exp(-x * 24) + 0.6 * np.exp(-(x - 0.012).clip(0) * 40) * (x > 0.012)
    return n * env * 0.55

def hat(open_=False):
    x = t(0.18 if open_ else 0.05)
    n = rng.standard_normal(len(x))
    n = n - np.convolve(n, np.ones(4) / 4, mode='same')
    return n * np.exp(-x * (18 if open_ else 70)) * 0.25

def epiano(m, d=1.9):
    x = t(d); f = mtof(m)
    s = np.sin(2 * np.pi * f * x) + 0.35 * np.sin(2 * np.pi * 2 * f * x) * np.exp(-x * 5) + 0.12 * np.sin(2 * np.pi * 3 * f * x) * np.exp(-x * 9)
    a = np.minimum(1, x / 0.008)
    return s * a * np.exp(-x * 2.2)

def bell(m, d=0.9):
    x = t(d); f = mtof(m)
    s = np.sin(2 * np.pi * f * x) + 0.5 * np.sin(2 * np.pi * 2.76 * f * x) * np.exp(-x * 10)
    return s * np.minimum(1, x / 0.003) * np.exp(-x * 4.5)

def bass(m, d=0.42):
    x = t(d); f = mtof(m)
    s = np.sin(2 * np.pi * f * x) + 0.25 * np.sin(4 * np.pi * f * x)
    return s * np.minimum(1, x / 0.005) * np.exp(-x * 3.2)

# Cmaj7 - Am7 - Fmaj7 - G6, one chord per bar
CH = [([60, 64, 67, 71], 36), ([57, 60, 64, 67], 33), ([53, 57, 60, 64], 29), ([55, 59, 62, 64], 31)]
SCALE = [72, 74, 76, 79, 81, 84]  # C pentatonic, upper octave
MEL = [  # (beat within the bar, scale idx) two-bar phrase, repeated
    [(0.0, 4), (1.0, 3), (1.5, 2), (2.5, 3), (3.0, 4)],
    [(0.0, 2), (1.0, 3), (2.0, 4), (2.5, 5), (3.5, 4)],
]
bars = int(np.ceil(DUR / (4 * BEAT)))
for b in range(bars + 1):
    t0 = b * 4 * BEAT
    chord, root = CH[b % 4]
    for m in chord: add(epiano(m), t0, 0.075)
    for beat, off in [(0, 0), (1.5, 0), (2.5, 7), (3.5, 0)]:
        add(bass(root + off), t0 + beat * BEAT, 0.55)
    for beat in (0, 2): add(kick(), t0 + beat * BEAT, 0.9)
    add(kick(), t0 + 3.5 * BEAT, 0.5)
    for beat in (1, 3): add(clap(), t0 + beat * BEAT, 0.6)
    for e in range(8): add(hat(e == 7), t0 + e * BEAT / 2, 0.55 if e % 2 else 0.8)
    if b >= 1:   # melody enters after the hook bar
        for beat, idx in MEL[b % 2]: add(bell(SCALE[idx]), t0 + beat * BEAT, 0.11)

mix = mix[: int(SR * DUR)]
fade = int(SR * 0.9)
mix[-fade:] *= np.linspace(1, 0, fade) ** 1.5
mix = np.tanh(mix * 1.4) / np.tanh(1.4)
# gentle stereo: slight haas delay on a copy
L = mix; R = np.roll(mix, 22) * 0.98
st = np.stack([L, R], 1)
st = st / np.abs(st).max() * 0.85
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype('<i2').tobytes())
print('wrote', sys.argv[1], len(st) / SR, 's')
