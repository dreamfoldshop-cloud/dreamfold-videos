# Original arrangement of "Jingle Bells" (J. L. Pierpont, 1857 — public domain), pure synthesis, royalty-free.
# Problem part (0 -> drop): dark drone + clock ticks + riser. Drop: impact, then bells, sleigh bells, beat, bass.
# Usage: python3 pipeline/music_xmas.py <seconds> <out.wav> <cuts_csv> <drop_at>
import sys, wave
import numpy as np

dur = float(sys.argv[1]); out = sys.argv[2]
cuts = [float(x) for x in sys.argv[3].split(',') if x]; drop = float(sys.argv[4])
rng = np.random.default_rng(7)
sr = 44100; n = int(sr * dur)
bpm = 120; beat = 60 / bpm; bar = beat * 4
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
mix = np.zeros(n)

def add(t0, sig, g=1.0):
    s0 = int(t0 * sr)
    if s0 >= n or s0 < 0: return
    L = min(n - s0, len(sig)); mix[s0:s0 + L] += g * sig[:L]

def tt(sec): return np.arange(int(sec * sr)) / sr

# ---- problem part: drone + ticks ----
if drop > 0:
    t = tt(drop + 0.3)
    env = np.minimum(1, t / 0.4) * np.minimum(1, np.maximum(0, (drop + 0.3 - t) / 0.3))
    trem = 0.75 + 0.25 * np.sin(2 * np.pi * 0.5 * t)
    drone = sum(np.sin(2 * np.pi * hz(m) * (1 + d / 100) * t) for m in (45, 52, 48) for d in (-0.2, 0.2))
    add(0, drone * env * trem, 0.05)
    for k in range(int(drop / beat)):
        c = tt(0.03); add(k * beat, np.sin(2 * np.pi * (2400 if k % 2 else 1800) * c) * np.exp(-c * 200), 0.12)
    # heartbeat-like low thumps on bars
    for k in range(int(drop / bar) + 1):
        for off, g in ((0, 0.35), (0.28, 0.22)):
            c = tt(0.25); add(k * bar + off, np.sin(2 * np.pi * (40 + 40 * np.exp(-c * 20)) * c) * np.exp(-c * 14), g)
    # riser into drop
    RL = min(1.5, drop); r = tt(RL); rise = (r / RL) ** 2
    add(drop - RL, (0.09 * rng.standard_normal(len(r)) + 0.05 * np.sin(2 * np.pi * (220 * r + 500 * r ** 2 / RL))) * rise)
# hook impact at 0
c = tt(0.8); add(0, np.sin(2 * np.pi * (36 * c + 110 / 15 * (1 - np.exp(-c * 15)))) * np.exp(-c * 4), 0.55)

# ---- solution: Jingle Bells ----
E, G, C, D, F = 76, 79, 72, 74, 77
A = [(E,1),(E,1),(E,2),(E,1),(E,1),(E,2),(E,1),(G,1),(C,1.5),(D,.5),(E,4)]
mel = A + [(F,1),(F,1),(F,1.5),(F,.5),(F,1),(E,1),(E,1),(E,.5),(E,.5),(E,1),(D,1),(D,1),(E,1),(D,2),(G,2)] \
        + A + [(F,1),(F,1),(F,1.5),(F,.5),(F,1),(E,1),(E,1),(E,.5),(E,.5),(G,1),(G,1),(F,1),(D,1),(C,4)]
chords = ['C','C','C','C','F','C','D','G','C','C','C','C','F','C','G','C']
CH = {'C': [48, 52, 55], 'F': [53, 57, 60], 'G': [55, 59, 62], 'D': [50, 54, 57]}

def bell(m, L):
    t = tt(L); f = hz(m)
    return (np.sin(2*np.pi*f*t)*np.exp(-t*3) + 0.5*np.sin(2*np.pi*f*2*t)*np.exp(-t*5)
            + 0.25*np.sin(2*np.pi*f*2.76*t)*np.exp(-t*9) + 0.12*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*14))

pos = drop
for m, b in mel:
    if pos >= dur: break
    add(pos, bell(m, min(1.6, b * beat + 0.8)), 0.16)
    add(pos, bell(m - 12, min(1.2, b * beat + 0.5)), 0.06)
    pos += b * beat

nb = int((dur - drop) / beat) + 1
for k in range(nb):
    t0 = drop + k * beat
    if t0 >= dur: break
    ch = CH[chords[(k // 4) % 16]]
    # kick
    c = tt(0.3); add(t0, np.sin(2*np.pi*(45*c + 90/25*(1-np.exp(-c*25)))) * np.exp(-c*10), 0.5)
    # clap on 2 & 4
    if k % 2 == 1:
        L = int(0.18 * sr); nz = rng.standard_normal(L); nz = np.convolve(nz, np.ones(4)/4, 'same') - np.convolve(nz, np.ones(40)/40, 'same')
        add(t0, nz * np.exp(-np.arange(L)/sr*22), 0.2)
    # sleigh bells on 8ths (shake = cluster of tiny high bursts)
    for h in (0, 0.5):
        L = int(0.09 * sr); nz = rng.standard_normal(L); nz = nz - np.convolve(nz, np.ones(3)/3, 'same')
        jing = sum(np.sin(2*np.pi*fq*np.arange(L)/sr) for fq in (6200, 7400, 8900)) * 0.15
        envj = np.exp(-np.arange(L)/sr*45) * (1 + 0.5*np.sin(2*np.pi*55*np.arange(L)/sr))
        add(t0 + h * beat, (nz * 0.6 + jing) * envj, 0.09 if h == 0 else 0.12)
    # bass: root, bouncy 8ths
    f = hz(ch[0] - 12)
    for h in (0, 0.5):
        c = tt(beat / 2 * 0.9); add(t0 + h * beat, (np.sin(2*np.pi*f*c) + 0.3*np.sin(4*np.pi*f*c)) * np.exp(-c*5), 0.15)
    # piano-ish offbeat chord stabs
    c = tt(0.22)
    stab = sum(np.sin(2*np.pi*hz(m+12)*c) + 0.3*np.sin(4*np.pi*hz(m+12)*c) for m in ch) * np.exp(-c*12)
    add(t0 + 0.5 * beat, stab, 0.035)

# drop impact + cymbal-ish swell
c = tt(1.2); add(drop, np.sin(2*np.pi*(34*c + 140/12*(1-np.exp(-c*12)))) * np.exp(-c*3.5), 0.6)
L = int(1.5 * sr); nz = rng.standard_normal(L); nz = nz - np.convolve(nz, np.ones(5)/5, 'same')
add(drop, nz * np.exp(-np.arange(L)/sr*2.5), 0.07)
# whooshes on cuts
for cu in cuts:
    L = int(0.3 * sr); nz = np.convolve(rng.standard_normal(L), np.ones(12)/12, 'same')
    add(cu - 0.2, nz * np.sin(np.pi * np.arange(L) / L) ** 2, 0.16)

fo = int(0.6 * sr); mix[-fo:] *= np.linspace(1, 0, fo)
mix = np.tanh(mix * 1.2) / np.tanh(1.2); mix /= max(1e-6, np.abs(mix).max()) / 0.9
st = np.stack([mix, mix], 1)
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((st * 32767).astype(np.int16).tobytes())
