"""Low-level synthesised SFX layer (free), each tied to an on-screen event of the paw-palette edit.
Times are output seconds: 0.5 flash+sparkles, 2.0 caption pop, 4.5-6.25 riser into the lid pop, 6.25 lid pop,
7.25..8.25 five colour chips (ascending notes), 9.5 swatch pill, 11.0 CTA."""
import numpy as np, wave, sys

SR = 44100
DUR = 14.0
N = int(SR * DUR)
out = np.zeros(N)
rng = np.random.default_rng(3)
t = lambda d: np.arange(int(SR * d)) / SR

def add(sig, t0, g=1.0):
    i = int(t0 * SR)
    j = min(N, i + len(sig))
    if i < N: out[i:j] += sig[: j - i] * g

def bell(f, d=0.7):
    x = t(d)
    s = np.sin(2 * np.pi * f * x) + 0.45 * np.sin(2 * np.pi * 2.76 * f * x) * np.exp(-x * 9) + 0.2 * np.sin(2 * np.pi * 5.4 * f * x) * np.exp(-x * 16)
    return s * np.minimum(1, x / 0.003) * np.exp(-x * 5)

def sparkle(t0, g=0.5):
    for k, f in enumerate([2093, 2637, 3136, 3951, 4186]):
        add(bell(f, 0.45), t0 + k * 0.045, g * 0.5)

def pop(t0, f0=700, f1=220, g=0.6):
    x = t(0.12)
    f = f1 + (f0 - f1) * np.exp(-x * 45)
    add(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 30), t0, g)

def riser(t0, d):
    x = t(d)
    n = rng.standard_normal(len(x))
    n = n - np.convolve(n, np.ones(6) / 6, mode='same')     # high-passed noise
    env = (x / d) ** 2.2
    tone = np.sin(2 * np.pi * np.cumsum(300 + 1500 * (x / d) ** 2) / SR) * 0.25
    add((n * 0.5 + tone) * env, t0, 0.35)

def impact(t0, g=0.8):
    x = t(0.5)
    add(np.sin(2 * np.pi * np.cumsum(50 + 90 * np.exp(-x * 25)) / SR) * np.exp(-x * 7), t0, g)
    add(bell(1568, 0.8), t0, 0.35)

sparkle(0.5)
pop(2.0)
riser(4.5, 1.75)
impact(6.25)
for k, f in enumerate([1047, 1175, 1319, 1568, 1760]):    # C6 D6 E6 G6 A6, one per chip
    add(bell(f, 0.5), 7.25 + 0.25 * k, 0.4)
    pop(7.25 + 0.25 * k, 900, 300, 0.25)
pop(9.5, 600, 220, 0.5); add(bell(1319, 0.6), 9.5, 0.3)
pop(11.0, 700, 250, 0.55); sparkle(11.1, 0.3)

out = np.tanh(out * 1.2) / np.tanh(1.2)
out = out / max(1e-9, np.abs(out).max()) * 0.8
st = np.stack([out, np.roll(out, 15)], 1)
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype('<i2').tobytes())
print('wrote', sys.argv[1])
