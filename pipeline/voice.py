# Usage: python3 pipeline/voice.py <voice.onnx> <script.json> <workdir> [es|pt]
# script.json: {"name": "...", "segments": [{"scene": "...", "say": "...", ...}, ...]}
# Writes <workdir>/voice.wav and <workdir>/timings.json
import json, wave, sys, os, warnings
warnings.filterwarnings('ignore')
import numpy as np
from piper import PiperVoice, SynthesisConfig

model, script, work = sys.argv[1], sys.argv[2], sys.argv[3]
LANG = sys.argv[4] if len(sys.argv) > 4 else 'es'
REP = {
 'es': [('Dreamfold One', 'Drímfold Uan'), ('Dreamfold', 'Drímfold'), ('Bluetooth', 'blútuz'), ('standby', 'estambái'), ('podcast', 'pódcast'), ('3D', 'tres de')],
 'pt': [('Dreamfold One', 'Drímfold Uân'), ('Dreamfold', 'Drímfold'), ('Bluetooth', 'blutúf'), ('standby', 'stand-bai'), ('podcast', 'pódcast'), ('3D', 'três dê')],
}[LANG]
V = PiperVoice.load(model)
cfg = SynthesisConfig(length_scale=0.92, noise_scale=0.6, noise_w_scale=0.8)
S = json.load(open(script))
sr = V.config.sample_rate
os.makedirs(work, exist_ok=True)
t = 0.35
audio = np.zeros(int(sr * 0.35), np.int16)
segs = []
for seg in S['segments']:
    sp = seg['say']
    for a, b in REP:
        sp = sp.replace(a, b)
    a = np.concatenate([c.audio_int16_array for c in V.synthesize(sp, syn_config=cfg)])
    d = len(a) / sr
    segs.append({**seg, 'text': seg.get('caption', seg['say']), 'start': round(t, 3), 'dur': round(d, 3)})
    audio = np.concatenate([audio, a, np.zeros(int(sr * 0.3), np.int16)])
    t += d + 0.3
audio = np.concatenate([audio, np.zeros(int(sr * 2.0), np.int16)])
with wave.open(f'{work}/voice.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(audio.tobytes())
json.dump({'name': S['name'], 'lang': LANG, 'total': round(len(audio) / sr, 3), 'segs': segs},
          open(f'{work}/timings.json', 'w'), ensure_ascii=False, indent=1)
print(S['name'], round(len(audio) / sr, 2), 's')
