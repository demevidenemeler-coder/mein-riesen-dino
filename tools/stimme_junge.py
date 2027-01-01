"""Spricht Sätze aus stimme/zeilen.json mit der Stimme „Junge 2“ (freies Modell Qwen3-TTS VoiceDesign, läuft auf der Grafikkarte).
Aufruf: python tools/stimme_junge.py <modellordner> <zielordner> <Startzahl> [Name …]
Jede Startzahl ergibt eine andere Fassung. Die Stimme bleibt gleich, weil das Modell weiterspricht, was tools/junge/vorlage.wav begonnen hat."""
import json, pathlib, subprocess, sys, tempfile
import numpy as np, soundfile as sf, torch
torch.backends.cudnn.enabled = False  # AMD: sonst wird jede neue Länge einzeln übersetzt (30 s je Satz)
from qwen_tts import Qwen3TTSModel

W = pathlib.Path(__file__).resolve().parent.parent
modell, ziel, zahl, namen = sys.argv[1], pathlib.Path(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
zeilen = json.loads((W / 'stimme/zeilen.json').read_text()); stimmung = json.loads((W / 'tools/junge/stimmung.json').read_text()); ziel.mkdir(parents=True, exist_ok=True)
KIND = 'Ein fünfjähriger Junge mit heller, klarer Kinderstimme, sehr lebendige Satzmelodie, spricht deutlich und akzentfreies Hochdeutsch. '
ART = dict(froh='Er ist fröhlich und begeistert und lacht beim Sprechen.', staunen='Er staunt mit großen Augen und ist ganz aufgeregt.', jubel='Er jubelt laut vor Freude und ist völlig begeistert.',
           kichern='Er kichert und muss beim Sprechen lachen.', frage='Er fragt neugierig und freut sich auf die Antwort.', sanft='Er spricht ganz lieb und zärtlich, weil er den Dino so mag.', fluestern='Er flüstert leise und geheimnisvoll.')
m = Qwen3TTSModel.from_pretrained(modell, device_map='cuda:0', dtype=torch.bfloat16, attn_implementation='sdpa'); st = m.model.speech_tokenizer
m.model.generate_speaker_prompt = lambda p: [None] * len(p['ref_code'])  # nur die Vorlage, kein Stimm-Abdruck (den kennt dieses Modell nicht)
x, sr = sf.read(W / 'tools/junge/vorlage.wav'); TEXT = 'Da bist du ja wieder! Unser Dino freut sich so! Hihi, er ist ja so kitzelig! Oh, schau mal! Da liegt noch ein Ei!'
def vorlage(y, t):
    with torch.inference_mode(): return st.encode(y.astype('float32'), sr=sr).audio_codes[0], t
LAUT, LEISE = vorlage(x[:int(9.7 * sr)], TEXT), vorlage(x, TEXT + ' Pssst. Schlaf gut, kleiner Dino.')

def sprich(ks):
    n = len(ks); v = [LEISE if stimmung.get(k) == 'fluestern' else LAUT for k in ks]; tok = m._tokenize_texts
    p = dict(ref_code=[a for a, _ in v], ref_spk_embedding=[None] * n, x_vector_only_mode=[False] * n, icl_mode=[True] * n)
    with torch.no_grad():
        codes, _ = m.model.generate(input_ids=tok([m._build_assistant_text(zeilen[k]) for k in ks]), ref_ids=[tok([m._build_ref_text(t)])[0] for _, t in v], voice_clone_prompt=p,
            instruct_ids=[tok([m._build_instruct_text(KIND + ART[stimmung.get(k, 'froh')])])[0] for k in ks], languages=['German'] * n, non_streaming_mode=True,
            **m._merge_generate_kwargs(max_new_tokens=int(28 + 1.5 * max(len(zeilen[k]) for k in ks)), temperature=0.85, subtalker_temperature=0.85))
        for c, (a, _) in zip(codes, v):
            r = a.to(c.device)[-25:]; w, R = st.decode([{'audio_codes': torch.cat([r, c])}]); yield w[0][len(r) * 1920:], R

def speichern(k, x, R):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / R); x = np.fft.irfft(F / (1 + (90 / np.maximum(f, 1)) ** 6), len(x))  # Brummen weg
    fe = int(0.01 * R); e = np.sqrt(np.convolve(x * x, np.ones(fe) / fe, 'same')); l = np.where(e > 0.02 * e.max())[0]; x = x[max(0, l[0] - int(0.04 * R)):l[-1] + int(0.12 * R)].copy()
    n = int(0.012 * R); x[:n] *= np.linspace(0, 1, n); x[-4 * n:] *= np.linspace(1, 0, 4 * n); r = np.sqrt(np.mean(x[np.abs(x) > 0.02 * np.abs(x).max()] ** 2)); x = np.tanh(x * 0.17 / r * 0.9) / 0.9; x *= min(1, 0.95 / np.abs(x).max())
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        sf.write(t.name, x, R, subtype='PCM_16')
        subprocess.run(['gst-launch-1.0', '-q', 'filesrc', f'location={t.name}', '!', 'wavparse', '!', 'audioconvert', '!', 'lamemp3enc', 'target=bitrate', 'bitrate=48', 'cbr=true', 'mono=true', '!', 'filesink', f'location={ziel / (k + ".mp3")}'], check=True)

liste = sorted((k for k in zeilen if not namen or k in namen), key=lambda k: len(zeilen[k]))
for i in range(0, len(liste), 32):
    ks = liste[i:i + 32]; torch.manual_seed(1000 * zahl + i)
    for k, (x, R) in zip(ks, sprich(ks)): speichern(k, x, R)
    print(min(i + 32, len(liste)), 'von', len(liste), flush=True)
