"""Spricht alle Sätze aus stimme/zeilen.json mit einer Piper-Stimme ein.
Aufruf: python tools/stimme.py <modell.onnx> <zielordner> [Höhe] [Name …]
Höhe: 1.0 = wie aufgenommen, 1.2 = höher und kindlicher. Vorhandene Aufnahmen anderer Endung (.wav, .ogg, .m4a) bleiben unberührt."""
import json, pathlib, re, subprocess, sys, tempfile, wave
import numpy as np
from piper_tts import PiperVoice, SynthesisConfig

WURZEL = pathlib.Path(__file__).resolve().parent.parent
modell, ziel, hoch, namen = sys.argv[1], pathlib.Path(sys.argv[2]), float(sys.argv[3]) if len(sys.argv) > 3 else 1.0, sys.argv[4:]
zeilen = json.loads((WURZEL / 'stimme/zeilen.json').read_text())
aussprache = {}  # für Wörter, die falsch klingen: {'geschrieben': 'gesprochen'}, Lautschrift in [[ ]]
p = WURZEL / 'stimme/aussprache.json'
if p.exists():
    aussprache = json.loads(p.read_text())
stimme = PiperVoice.load(modell); SR = stimme.config.sample_rate; ziel.mkdir(parents=True, exist_ok=True)

laute = stimme.phonemize; stimme.phonemize = lambda t: [[' ' if c == '‿' else c for c in satz] for satz in laute(t)]

def sprich(text):
    for a, b in aussprache.items():
        text = text.replace(a, b)
    text = re.sub(r'\]\]([.,!?]*)\s*', r'\1‿]]', text)  # Satzzeichen und Leerzeichen mit in die Lautschrift, sonst kleben die Wörter zusammen
    # langsamer sprechen und schneller abspielen: höher, aber gleiches Tempo
    st = [c.audio_float_array for c in stimme.synthesize(text, SynthesisConfig(length_scale=1.06 * hoch, noise_scale=0.55, noise_w_scale=0.45))]
    pause = np.zeros(int(0.10 * SR * hoch), np.float32); x = np.concatenate([y for s in st for y in (s, pause)][:-1])
    if hoch != 1.0:
        n = int(len(x) / hoch); F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x)); F[f > 0.49 / hoch] = 0  # nichts über die neue Grenze falten
        x = np.interp(np.arange(n) * hoch, np.arange(len(x)), np.fft.irfft(F, len(x)))
    fe = int(0.01 * SR); e = np.sqrt(np.convolve(x * x, np.ones(fe) / fe, 'same')); laut = np.where(e > 0.012 * max(e.max(), 1e-6) + 1e-4)[0]
    x = x[max(0, laut[0] - int(0.03 * SR)):laut[-1] + int(0.09 * SR)].copy(); k = int(0.012 * SR); x[:k] *= np.linspace(0, 1, k); x[-3 * k:] *= np.linspace(1, 0, 3 * k)
    r = np.sqrt(np.mean(x[np.abs(x) > 0.02 * np.abs(x).max()] ** 2)); x = np.tanh(x * 0.17 / r * 0.9) / 0.9  # gleich laut
    return x * min(1, 0.95 / np.abs(x).max())

for name, text in zeilen.items():
    if namen and name not in namen:
        continue
    x = sprich(text)
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        with wave.open(t.name, 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
        subprocess.run(['gst-launch-1.0', '-q', 'filesrc', f'location={t.name}', '!', 'wavparse', '!', 'audioconvert', '!', 'lamemp3enc', 'target=bitrate', 'bitrate=48', 'cbr=true', 'mono=true', '!', 'filesink', f'location={ziel / (name + ".mp3")}'], check=True)
    print(f'{name}\t{len(x) / SR:.2f}\t{text}')
