# Generates an original, royalty-free soft lo-fi bed (no samples, pure synthesis).
# Usage: python3 pipeline/music.py <seconds> <out.wav> [seed]
import sys, wave
import numpy as np

dur = float(sys.argv[1]); out = sys.argv[2]; seed = int(sys.argv[3]) if len(sys.argv) > 3 else 1
rng = np.random.default_rng(seed)
sr = 44100; n = int(sr * dur); t = np.arange(n) / sr
bpm = 84; beat = 60 / bpm; bar = beat * 4
# chord progressions (MIDI), chosen by seed
progs = [[[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 65]],   # Am7 Fmaj7 Cmaj7 G7
         [[50, 53, 57, 60], [55, 59, 62, 65], [48, 52, 55, 59], [57, 60, 64, 67]],   # Dm7 G7 Cmaj7 Am7
         [[52, 55, 59, 62], [57, 60, 64, 67], [50, 53, 57, 60], [55, 59, 62, 66]]]   # Em7 Am7 Dm7 Gmaj7
prog = progs[seed % len(progs)]
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
mix = np.zeros(n)
# pads: detuned soft saw-ish (few harmonics), slow attack per bar
for i in range(int(dur / bar) + 1):
    s0 = int(i * bar * sr); s1 = min(n, int((i + 1) * bar * sr) + int(0.3 * sr))
    if s0 >= n: break
    tt = np.arange(s1 - s0) / sr
    env = np.minimum(1, tt / 0.6) * np.exp(-tt * 0.25)
    for m in prog[i % 4]:
        f = hz(m)
        for det in (-0.12, 0.12):
            ph = 2 * np.pi * f * (1 + det / 100) * tt
            mix[s0:s1] += 0.035 * env * (np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph))
    # bass root
    f = hz(prog[i % 4][0] - 12)
    mix[s0:s1] += 0.10 * env * np.sin(2 * np.pi * f * tt)
# soft kick on 1 and 3, rim/hat on off-beats
for k in range(int(dur / beat) + 1):
    s0 = int(k * beat * sr)
    if s0 >= n: break
    if k % 2 == 0:
        L = min(n - s0, int(0.35 * sr)); tt = np.arange(L) / sr
        mix[s0:s0 + L] += 0.35 * np.sin(2 * np.pi * (50 + 70 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 9)
    h0 = s0 + int(beat / 2 * sr)
    if h0 < n:
        L = min(n - h0, int(0.05 * sr)); tt = np.arange(L) / sr
        mix[h0:h0 + L] += 0.04 * rng.standard_normal(L) * np.exp(-tt * 80)
# vinyl-ish noise + gentle lowpass + fades
mix += 0.004 * rng.standard_normal(n)
k = np.ones(6) / 6; mix = np.convolve(mix, k, mode='same')
fade = int(0.8 * sr); mix[:fade] *= np.linspace(0, 1, fade); mix[-fade:] *= np.linspace(1, 0, fade)
mix = mix / (np.abs(mix).max() + 1e-9) * 0.7
st = np.stack([mix, np.roll(mix, int(0.012 * sr))], 1)
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((st * 32767).astype(np.int16).tobytes())
print('music', out, dur)
