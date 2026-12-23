import Arbeiter from './werk.js?worker&inline';
import { berechne } from './werk.js';
import { SR } from './synth.js';
import { Musik, STUECKE, probe } from './musik.js';
import { klemme, zufall, saatZufall } from '../mathe.js';
import ZEILEN from '../../stimme/zeilen.json';
// Aufnahmen: Datei stimme/<id>.mp3 (oder .wav/.ogg/.m4a) ablegen, neu bauen, fertig.
const AUFNAHMEN = Object.fromEntries(Object.entries(import.meta.glob('../../stimme/*.{mp3,wav,ogg,m4a}', { eager: true, query: '?url', import: 'default' })).map(([p, u]) => [p.split('/').pop().replace(/\.\w+$/, ''), u]));

export class Ton {
  constructor(regler) {
    this.regler = regler; this.roh = new Map(); this.puffer = new Map(); this.offen = new Set(); this.c = null; this.musik = new Musik(this); this.schl = {}; this.zuletzt = {}; this.redet = 0; this.beiReden = null; this.stimmen = [];
    try { this.w = new Arbeiter(); this.w.onmessage = (e) => { this.roh.set(e.data[0], e.data[1]); this.offen.delete(e.data[0]); }; this.w.onerror = () => { this.w = null; this.nachholen(); }; } catch { this.w = null; }
    this.liste = [];
    for (const k of ['klopf', 'tipp', 'plopp', 'knack', 'platzen', 'funkeln', 'stern', 'schritt0', 'wurf', 'schnapp', 'schmatz', 'schluck', 'huepf']) this.hole(['k', k]); for (const d of ['piep', 'piep2', 'frage', 'freude', 'lach', 'schnurr', 'gruss']) this.hole(['d', d, 0]);
    for (const e of STUECKE.wiese.e) this.hole(probe(e[1], e[2]).auftrag); for (const k of ['wind', 'wellen']) this.hole(['l', k]);
    const st = () => { this.stimmen = window.speechSynthesis?.getVoices?.() ?? []; }; st(); window.speechSynthesis?.addEventListener?.('voiceschanged', st);
  }
  nachholen() { const o = [...this.offen]; this.offen.clear(); this.liste = o.map((k) => k.split('|')).map(([a, b, c]) => [a, b, c === undefined ? undefined : +c]); }
  hole(a) { const k = a.join('|'); if (this.roh.has(k) || this.offen.has(k)) return; this.offen.add(k); if (this.w) this.w.postMessage(a); else this.liste.push(a); }
  fertig(a) { const k = a.join('|'); let p = this.puffer.get(k); if (p) return p; const r = this.roh.get(k); if (!r) { this.hole(a); return null; } p = new AudioBuffer({ length: r.length, numberOfChannels: 1, sampleRate: SR }); p.copyToChannel(r, 0); this.puffer.set(k, p); return p; }
  /** muss in einer Berührung aufgerufen werden */
  starten() {
    if (this.c) { if (this.c.state !== 'running') this.c.resume(); return; }
    const c = (this.c = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' })); this.haupt = c.createGain(); const komp = c.createDynamicsCompressor(); komp.threshold.value = -14; komp.ratio.value = 5; komp.attack.value = 0.004; komp.release.value = 0.22; this.haupt.connect(komp); komp.connect(c.destination); this.messer = c.createAnalyser(); komp.connect(this.messer);
    this.musikRegler = c.createGain(); this.musikRegler.connect(this.haupt); this.musikBus = c.createGain(); this.musikBus.connect(this.musikRegler); this.klangBus = c.createGain(); this.klangBus.connect(this.haupt); this.stimmBus = c.createGain(); this.stimmBus.connect(this.haupt); this.umBus = c.createGain(); this.umBus.connect(this.haupt);
    const hall = c.createConvolver(), n = c.sampleRate * 1.7 | 0, ir = c.createBuffer(2, n, c.sampleRate), z = saatZufall(3); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { const t = i / n; l += ((z() * 2 - 1) - l) * (0.75 - 0.6 * t); d[i] = l * Math.pow(1 - t, 2.6) * Math.min(1, i / 300); } } hall.buffer = ir; this.hall = c.createGain(); this.hall.gain.value = 0.5; this.hall.connect(hall); hall.connect(this.haupt); const mh = c.createGain(); mh.gain.value = 0.16; this.musikRegler.connect(mh); mh.connect(hall);
    c.resume(); this.anwenden(); const m = this.musik.name; if (m) { this.musik.name = null; this.musik.spiele(m); } for (const [k, v] of Object.entries(this.wunsch ?? {})) this.schleife(k, v); this.sprachAufwecken();
  }
  sprachAufwecken() { try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch { /* keine Sprachausgabe */ } }
  anwenden() { if (!this.c) return; const r = this.regler, t = this.c.currentTime; this.haupt.gain.setTargetAtTime(r.gesamt * r.gesamt * 1.05, t, 0.05); this.musikRegler.gain.setTargetAtTime(r.musik * r.musik * 1.1, t, 0.05); this.stimmBus.gain.setTargetAtTime(r.stimme, t, 0.05); }
  pause(an) { if (!this.c) return; if (an) { this.c.suspend(); try { speechSynthesis.cancel(); } catch { /* egal */ } this.redet = 0; } else this.c.resume(); }
  spiel(a, { laut = 1, rate = 1, streu = 0.05, hall = 0.12, seite = 0, verz = 0 } = {}) {
    if (typeof a === 'string') a = ['k', a]; const c = this.c; if (!c || c.state !== 'running') { this.hole(a); return null; } const p = this.fertig(a); if (!p) { if (verz < 1) setTimeout(() => this.puffer.has(a.join('|')) || (this.roh.has(a.join('|')) && this.spiel(a, { laut, rate, streu, hall, seite, verz: 2 })), 180); return null; }
    const q = c.createBufferSource(), g = c.createGain(), t = c.currentTime + (verz < 1.9 ? verz : 0); q.buffer = p; q.playbackRate.value = rate * (1 + zufall(-streu, streu)); g.gain.value = laut; q.connect(g); let out = g; if (seite && c.createStereoPanner) { out = c.createStereoPanner(); out.pan.value = klemme(seite, -0.8, 0.8); g.connect(out); } out.connect(this.klangBus); if (hall) { const h = c.createGain(); h.gain.value = hall; out.connect(h); h.connect(this.hall); } q.start(t); return { q, g, d: p.duration / q.playbackRate.value };
  }
  dino(name, groesse, o = {}) { const g = Math.round(klemme(groesse, 0, 2)); return this.spiel(['d', name, g], { laut: [0.62, 0.72, 0.9][g], hall: [0.12, 0.2, 0.4][g], streu: 0.06, ...o }); }
  dinoVorrat(g) { for (const n of ['piep', 'piep2', 'frage', 'freude', 'lach', 'schnurr', 'gruss', 'summ', 'gaehn', 'schnarch', 'niesAn', 'nies', 'bruell']) this.hole(['d', n, Math.round(g)]); this.hole(['k', 'schritt' + Math.round(g)]); }
  schleife(name, laut) { (this.wunsch ??= {})[name] = laut; const c = this.c; if (!c) { this.hole(['l', name]); return; } let s = this.schl[name]; if (!s) { if (laut <= 0) return; const p = this.fertig(['l', name]); if (!p) { this.warten = true; return; } const q = c.createBufferSource(), g = c.createGain(); q.buffer = p; q.loop = true; g.gain.value = 0; q.connect(g); g.connect(this.umBus); q.start(); s = this.schl[name] = { q, g }; } s.g.gain.setTargetAtTime(laut, c.currentTime, 0.35); }
  takt() {
    if (!this.w && this.liste.length) { const a = this.liste.shift(); this.roh.set(a.filter((x) => x !== undefined).join('|'), berechne(a)); this.offen.delete(a.filter((x) => x !== undefined).join('|')); }
    this.musik.takt(); if (this.warten) { this.warten = false; for (const [k, v] of Object.entries(this.wunsch)) if (v > 0 && !this.schl[k]) this.schleife(k, v); }
    if (this.musikBus) { const z = this.redet > performance.now() ? 0.42 : 1; if (z !== this.duck) { this.duck = z; this.musikBus.gain.setTargetAtTime(z, this.c.currentTime, 0.15); } }
  }

  // ---- Sprechen ----
  /** id oder Gruppe („fang“ → fang_1 … fang_4). Liefert die geschätzte Dauer in Sekunden. */
  sag(id, { unterbrich = false } = {}) {
    if (!ZEILEN[id]) { const l = Object.keys(ZEILEN).filter((k) => k.startsWith(id + '_') && /_\d$/.test(k)); if (!l.length) return 0; const o = l.filter((k) => k !== this.zuletzt[id]); const w = o[(Math.random() * o.length) | 0] ?? l[0]; this.zuletzt[id] = w; id = w; }
    const jetzt = performance.now(); if (this.redet > jetzt && !unterbrich) return 0; this.letzte = id; this.stillSein(); const text = ZEILEN[id], c = this.c; if (!c || c.state !== 'running' || this.regler.stimme <= 0.01) return 0;
    const melde = (s) => { this.redet = performance.now() + s * 1000; this.beiReden?.(s, id); return s; };
    if (AUFNAHMEN[id]) { this.auf ??= {}; const los = (b) => { const q = c.createBufferSource(); q.buffer = b; q.connect(this.stimmBus); q.start(); this.jetztRedet = q; melde(b.duration); }; if (this.auf[id]) { los(this.auf[id]); return this.auf[id].duration; } fetch(AUFNAHMEN[id]).then((r) => r.arrayBuffer()).then((b) => c.decodeAudioData(b)).then((b) => { this.auf[id] = b; if (this.letzte === id) los(b); }).catch(() => {}); return melde(0.45 + text.length * 0.056); } // beim ersten Mal geschätzt, danach genau
    const v = this.deutscheStimme();
    if (v) { const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.pitch = 1.55; u.rate = 1.02; u.volume = klemme(this.regler.stimme * this.regler.gesamt * 1.1); const s = 0.5 + text.length * 0.068; u.onend = () => { this.redet = Math.min(this.redet, performance.now() + 80); this.beiReden?.(0.05, id); }; speechSynthesis.speak(u); return melde(s); }
    const a = ['p', text, text.length], p = this.fertig(a); const los = (b) => { const q = c.createBufferSource(), g = c.createGain(); q.buffer = b; g.gain.value = 0.34; q.connect(g); g.connect(this.stimmBus); q.start(); this.jetztRedet = q; return melde(b.duration); }; if (p) return los(p); setTimeout(() => { const b = this.fertig(a); if (b && this.letzte === id) los(b); }, 140); return melde(1.2);
  }
  stimmenLage() { const n = Object.keys(AUFNAHMEN).filter((k) => ZEILEN[k]).length, z = Object.keys(ZEILEN).length; return n >= z ? 'Alle Sätze sind als Aufnahme da.' : `${n ? n + ' von ' + z + ' Sätzen sind aufgenommen. ' : ''}${this.stimmen.some((v) => /^de/i.test(v.lang)) ? 'Dieses Gerät hat eine deutsche Stimme.' : 'Dieses Gerät hat keine deutsche Stimme, deshalb plappert das Kind.'}`; }
  deutscheStimme() { if (this.regler.ersatz === 'aus') return null; const d = this.stimmen.filter((v) => /^de/i.test(v.lang)); return d.find((v) => /kind|child|female|frau|katja|anna|petra|marlene|google/i.test(v.name)) ?? d[0] ?? null; }
  stillSein() { try { this.jetztRedet?.stop(); } catch { /* schon aus */ } this.jetztRedet = null; if (this.redet > performance.now()) try { speechSynthesis.cancel(); } catch { /* egal */ } this.redet = 0; }
}
export { ZEILEN, AUFNAHMEN };
