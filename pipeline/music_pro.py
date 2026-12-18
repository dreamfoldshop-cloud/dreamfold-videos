# Original upbeat ad track + SFX (pure synthesis, royalty-free).
# Usage: python3 pipeline/music_pro.py <seconds> <out.wav> <cuts_csv> <riser_at> [seed] [sfx]
#   cuts_csv: comma-separated cut times (s) -> whoosh on each; riser_at: time of offer reveal (riser before, impact on it)
import sys, wave
import numpy as np

dur = float(sys.argv[1]); out = sys.argv[2]
cuts = [float(x) for x in sys.argv[3].split(',') if x]
riser_at = float(sys.argv[4]); seed = int(sys.argv[5]) if len(sys.argv) > 5 else 1
sfx_only = len(sys.argv) > 6 and sys.argv[6] == 'sfx'  # no music bed: user adds a licensed trending sound in-app
rng = np.random.default_rng(seed)
sr = 44100; n = int(sr * dur); T = np.arange(n) / sr
bpm = 120; beat = 60 / bpm; bar = beat * 4
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
prog = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]  # Am F C G
mix = np.zeros(n)

def add(s0, sig, g=1.0):
    s0 = int(s0)
    if s0 >= n or s0 < 0: return
    L = min(n - s0, len(sig)); mix[s0:s0 + L] += g * sig[:L]

# pad (soft, sidechained by kick)
pad = np.zeros(n)
for i in range(int(dur / bar) + 1):
    s0 = int(i * bar * sr); L = int(bar * sr) + int(0.2 * sr); tt = np.arange(L) / sr
    env = np.minimum(1, tt / 0.15) * np.exp(-tt * 0.4)
    sig = sum(np.sin(2 * np.pi * hz(m) * (1 + d / 100) * tt) for m in prog[i % 4] for d in (-0.15, 0.15))
    if s0 < n: L2 = min(n - s0, L); pad[s0:s0 + L2] += 0.03 * (env * sig)[:L2]
duck = np.ones(n)
for k in range(int(dur / beat) + 1):
    s0 = int(k * beat * sr); L = min(n - s0, int(beat * sr))
    if L <= 0: break
    tt = np.arange(L) / sr; duck[s0:s0 + L] = 0.35 + 0.65 * np.minimum(1, tt / 0.18)
mix += pad * duck

intro = beat * 2  # first 2 beats: hook hit only, drums enter after
for k in range(int(dur / beat) + 1):
    t0 = k * beat
    if t0 >= dur: break
    i = int(t0 / bar)
    # kick every beat (after intro)
    if t0 >= intro or k == 0:
        L = int(0.3 * sr); tt = np.arange(L) / sr
        add(t0 * sr, np.sin(2 * np.pi * (45 * tt + 90 / 25 * (1 - np.exp(-tt * 25)))) * np.exp(-tt * 10), 0.55)
    # clap on 2 and 4
    if t0 >= intro and k % 2 == 1:
        L = int(0.18 * sr); tt = np.arange(L) / sr
        nz = rng.standard_normal(L); nz = np.convolve(nz, np.ones(4) / 4, 'same') - np.convolve(nz, np.ones(40) / 40, 'same')
        add(t0 * sr, nz * np.exp(-tt * 22), 0.22)
    # hats on 8ths
    for h in (0, 0.5):
        th = t0 + h * beat
        if th >= intro and th < dur:
            L = int(0.04 * sr); nz = rng.standard_normal(L); nz = nz - np.convolve(nz, np.ones(6) / 6, 'same')
            add(th * sr, nz * np.exp(-np.arange(L) / sr * 90), 0.07 if h == 0 else 0.1)
    # bass: root on 8ths
    if t0 >= intro:
        f = hz(prog[i % 4][0] - 24)
        for h in (0, 0.5):
            L = int(beat / 2 * sr * 0.9); tt = np.arange(L) / sr
            add((t0 + h * beat) * sr, (np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(4 * np.pi * f * tt)) * np.exp(-tt * 4), 0.16)
    # pluck arpeggio on 16ths
    if t0 >= intro:
        ch = prog[i % 4]
        for q in range(4):
            m = ch[(k * 4 + q) % 3] + 12 + (12 if q == 3 else 0)
            L = int(0.22 * sr); tt = np.arange(L) / sr; f = hz(m)
            sig = (np.sin(2 * np.pi * f * tt) + 0.4 * np.sin(4 * np.pi * f * tt) + 0.15 * np.sin(6 * np.pi * f * tt)) * np.exp(-tt * 18)
            add((t0 + q * beat / 4) * sr, sig, 0.045)

if sfx_only: mix[:] = 0
# hook impact at 0
L = int(0.8 * sr); tt = np.arange(L) / sr
add(0, np.sin(2 * np.pi * (38 * tt + 120 / 15 * (1 - np.exp(-tt * 15)))) * np.exp(-tt * 4), 0.6)
add(0, rng.standard_normal(L) * np.exp(-tt * 12), 0.08)
# whooshes on cuts
for c in cuts:
    L = int(0.3 * sr); tt = np.arange(L) / sr
    nz = rng.standard_normal(L)
    lp = np.convolve(nz, np.ones(12) / 12, 'same')
    env = np.sin(np.pi * np.minimum(1, tt / 0.3)) ** 2
    add((c - 0.2) * sr, lp * env, 0.18)
# riser before offer + impact
RL = 1.5; L = int(RL * sr); tt = np.arange(L) / sr
nz = rng.standard_normal(L); rise = (tt / RL) ** 2
sw = np.sin(2 * np.pi * (200 * tt + 400 * tt ** 2 / RL))
add((riser_at - RL) * sr, (0.10 * nz + 0.05 * sw) * rise, 1.0)
L = int(1.0 * sr); tt = np.arange(L) / sr
add(riser_at * sr, np.sin(2 * np.pi * (35 * tt + 140 / 12 * (1 - np.exp(-tt * 12)))) * np.exp(-tt * 3.5), 0.6)
# fade out
fo = int(0.6 * sr); mix[-fo:] *= np.linspace(1, 0, fo)
mix = np.tanh(mix * 1.2) / np.tanh(1.2)
mix /= max(1e-6, np.abs(mix).max()) / 0.9
st = np.stack([mix, mix], 1)
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr)
    w.writeframes((st * 32767).astype(np.int16).tobytes())
