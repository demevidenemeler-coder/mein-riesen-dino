// Die Tierband: Lieder zum Dazuschalten. Jedes Instrument hat seine eigene Stimme, alle laufen im selben Takt.
import { ak, lese, midi, probe } from './musik.js';
export const SPUREN = ['trommel', 'rassel', 'bass', 'klavier', 'gitarre', 'trompete', 'floete', 'mikro'];
/** Volkslieder (gemeinfrei) und zwei eigene: Takt, Akkorde je Takt, Melodie */
const NOTEN = [
  { n: 'enten', bpm: 116, h: 'C C F C F C G C G C C G', art: 'marsch', m: 'C5:1 D5:1 E5:1 F5:1 | G5:2 G5:2 | A5:1 A5:1 A5:1 A5:1 | G5:4 | A5:1 A5:1 A5:1 A5:1 | G5:4 | F5:1 F5:1 F5:1 F5:1 | E5:2 E5:2 | D5:1 D5:1 D5:1 D5:1 | C5:4 | -:4 | -:4' },
  { n: 'biene', bpm: 108, h: 'C G,C C,G C,G C G,C C G,C', art: 'swing', m: 'G5:1 F5:1 E5:2 | D5:.5 E5:.5 F5:.5 D5:.5 C5:2 | E5:.5 F5:.5 G5:.5 E5:.5 D5:.5 E5:.5 F5:.5 D5:.5 | E5:.5 F5:.5 G5:.5 E5:.5 D5:.5 E5:.5 F5:.5 D5:.5 | G5:1 F5:1 E5:2 | D5:.5 E5:.5 F5:.5 D5:.5 C5:2 | -:4 | -:4' },
  { n: 'stern', bpm: 112, h: 'C F,C F,C G,C C,F C,G C,F C,G C F,C F,C G,C', art: 'polka', m: 'C5:1 C5:1 G5:1 G5:1 | A5:1 A5:1 G5:2 | F5:1 F5:1 E5:1 E5:1 | D5:1 D5:1 C5:2 | G5:1 G5:1 F5:1 F5:1 | E5:1 E5:1 D5:2 | G5:1 G5:1 F5:1 F5:1 | E5:1 E5:1 D5:2 | C5:1 C5:1 G5:1 G5:1 | A5:1 A5:1 G5:2 | F5:1 F5:1 E5:1 E5:1 | D5:1 D5:1 C5:2' },
  { n: 'glocke', bpm: 112, h: 'C C C C C C C,G C,G C C', art: 'swing', kanon: 8, m: 'C5:1 D5:1 E5:1 C5:1 | C5:1 D5:1 E5:1 C5:1 | E5:1 F5:1 G5:2 | E5:1 F5:1 G5:2 | G5:.5 A5:.5 G5:.5 F5:.5 E5:1 C5:1 | G5:.5 A5:.5 G5:.5 F5:.5 E5:1 C5:1 | C5:1 G4:1 C5:2 | C5:1 G4:1 C5:2 | -:4 | -:4' },
  { n: 'hut', bpm: 124, h: 'C G C C,G C G C,G C G G C C C G C,G C', art: 'marsch', m: 'G5:1 E5:1 E5:2 | F5:1 D5:1 D5:2 | C5:1 D5:1 E5:1 F5:1 | G5:1 G5:1 G5:2 | G5:1 E5:1 E5:2 | F5:1 D5:1 D5:2 | C5:1 E5:1 G5:1 G5:1 | C5:4 | D5:1 D5:1 D5:1 D5:1 | D5:1 E5:1 F5:2 | E5:1 E5:1 E5:1 E5:1 | E5:1 F5:1 G5:2 | G5:1 E5:1 E5:2 | F5:1 D5:1 D5:2 | C5:1 E5:1 G5:1 G5:1 | C5:4' },
  { n: 'disco', bpm: 118, h: 'Am F C G Am F G G Am F C G F G C C', art: 'disco', m: 'A4:.5 C5:.5 E5:1 D5:.5 E5:1.5 | C5:.5 A4:.5 C5:1 A4:2 | G4:.5 C5:.5 E5:1 D5:.5 E5:.5 G5:1 | D5:1.5 E5:.5 D5:2 | A4:.5 C5:.5 E5:1 G5:.5 A5:1.5 | G5:.5 E5:.5 C5:1 A4:2 | B4:.5 D5:.5 G5:.5 D5:.5 B4:.5 D5:.5 G5:1 | -:2 G5:.5 A5:.5 G5:.5 E5:.5 | A5:1 A5:.5 G5:.5 E5:2 | A5:1 A5:.5 G5:.5 F5:2 | G5:1 G5:.5 E5:.5 C5:2 | D5:.5 E5:.5 D5:.5 B4:.5 G4:2 | A4:.5 C5:.5 F5:1 E5:.5 C5:1.5 | B4:.5 D5:.5 G5:1 F5:.5 D5:1.5 | C5:1 E5:1 G5:1 E5:1 | C6:2 -:2' },
  { n: 'rock', bpm: 138, h: 'C C C C F F C C G F C G', art: 'rock', m: 'C5:.5 E5:.5 G5:.5 A5:.5 G5:1 E5:1 | C5:.5 E5:.5 G5:.5 A5:.5 G5:2 | C6:1 A5:.5 G5:.5 E5:1 G5:1 | E5:.5 D5:.5 C5:1 C5:2 | F5:.5 A5:.5 C6:.5 A5:.5 F5:1 A5:1 | F5:.5 A5:.5 C6:.5 A5:.5 F5:2 | C5:.5 E5:.5 G5:.5 A5:.5 G5:1 E5:1 | E5:.5 D5:.5 C5:1 -:2 | G5:.5 B5:.5 D6:.5 B5:.5 G5:1 D5:1 | F5:.5 A5:.5 C6:.5 A5:.5 F5:1 C5:1 | E5:.5 G5:.5 A5:.5 G5:.5 C6:1 G5:1 | C5:1 -:1 G4:.5 A4:.5 B4:.5 D5:.5' },
];
const LEITER = [0, 2, 4, 5, 7, 9, 11], terz = (m) => { let k = m - 3; while (!LEITER.includes(((k % 12) + 12) % 12)) k--; return k; };
/** aus Akkorden und Melodie alle Stimmen setzen: [Schlag, Klang, Tonhöhe, Laut, Spur, Dauer] */
function setze(N) {
  const e = [], mel = lese(N.m), H = N.h.split(' '), L = H.length * 4, A = N.art, sw = A === 'swing' ? 0.12 : 0, T8 = (q) => q * 0.5 + (q & 1 ? sw : 0), teil = (t) => { const p = H[Math.min(H.length - 1, (t / 4) | 0)].split(','); return ak(p[Math.min(p.length - 1, ((t % 4) / (4 / p.length)) | 0)]); };
  for (const [t, m, d] of mel) { const u = t % 1 === 0.5 ? t + sw : t; e.push([u, 'trompete', m, 0.34, 'trompete.m', d * 0.92], [u, 'floete', m + 12, 0.34, 'floete.m', d * 0.95], [u, 'klavier', m + 12, 0.3, 'klavier.m'], [u, 'gitarre', m, 0.42, 'gitarre.m'], [u, 'stimme', m, 0.55, 'mikro.m', d], [u, 'floete', terz(m) + 12, 0.24, 'floete.z', d * 0.95], [u, 'trompete', terz(m) - 12, 0.24, 'trompete.z', d * 0.9]); if (N.kanon) { const k = (u + N.kanon) % L; if (u + N.kanon < L) e.push([k, 'floete', m + 12, 0.3, 'floete.k', d * 0.95], [k, 'trompete', m, 0.3, 'trompete.k', d * 0.92]); } }
  H.forEach((h, i) => {
    const p = h.split(','), T = i * 4, fuell = i % 4 === 3, letzt = i === H.length - 1;
    p.forEach((x, k) => { const [b, a] = ak(x), l = 4 / p.length, t = T + k * l;
      if (A === 'disco') for (let q = 0; q < l * 2; q++) e.push([t + q / 2, 'bass', q & 1 ? b + 12 : b, q & 1 ? 0.5 : 0.62, 'bass']); else if (A === 'rock') [0, 4, 7, 9, 10, 9, 7, 4].slice(0, l * 2).forEach((s, q) => e.push([t + q / 2, 'bass', b + (s === 10 ? 12 : s), q & 1 ? 0.48 : 0.62, 'bass'])); else for (let q = 0; q < l; q++) e.push([t + q, 'bass', q & 1 ? (b + 7 > 50 ? b - 5 : b + 7) : b, q & 1 ? 0.46 : 0.66, 'bass']);
      for (let q = 0; q < l; q++) { if (A === 'polka' || A === 'marsch') a.forEach((m) => e.push([t + q + 0.5, 'klavier', m + 12, 0.19, 'klavier'])); else if (A === 'disco') a.forEach((m) => e.push([t + q + 0.5, 'klavier', m + 12, 0.2, 'klavier'], ...(q % 2 ? [[t + q + 0.75, 'klavier', m + 12, 0.13, 'klavier']] : []))); else if (A === 'rock') a.forEach((m) => e.push([t + q, 'klavier', m + 12, 0.16, 'klavier'], [t + q + 0.5, 'klavier', m + 12, 0.2, 'klavier'])); else [0, 1, 2, 1].slice(0, 2).forEach((s, j) => e.push([t + q + T8(j), 'klavier', a[(s + q) % 3] + 12, 0.27, 'klavier'])); }
      for (let q = 0; q < l * 2; q++) { const ab = q % 2 === 0, la = [0.3, 0, 0.24, 0.2, 0.28, 0.16, 0.24, 0.2][q % 8]; if (la) (ab ? a : [...a].reverse()).forEach((m, j) => e.push([t + T8(q) + j * 0.03, 'gitarre', m + (ab ? 0 : 12), la * 0.85, 'gitarre'])); }
    });
    // Schlagzeug
    const K = { marsch: [0, 2], swing: [0, 2, 3.5 + sw], polka: [0, 2], disco: [0, 1, 2, 3], rock: [0, 1.5, 2, 2.5] }[A], S = A === 'polka' ? [1, 3] : A === 'marsch' ? [1, 3, 3.5] : [1, 3]; for (const q of K) e.push([T + q, 'bum', 0, 0.85, 'trommel']); for (const q of S) e.push([T + q, 'snare', 0, q % 1 ? 0.28 : 0.5, 'trommel']); for (let q = 0; q < 8; q++) e.push([T + T8(q), 'hihat', 0, A === 'disco' ? (q & 1 ? 0.4 : 0.16) : q & 1 ? 0.16 : 0.28, 'trommel']); if (i % 8 === 0) e.push([T, 'becken', 0, 0.42, 'trommel']); if (fuell || letzt) for (const [q, l] of [[2.5, 0.3], [2.75, 0.26], [3, 0.4], [3.25, 0.3], [3.5, 0.44], [3.75, 0.5]]) e.push([T + q, 'snare', 0, l * 0.8, 'trommel']);
    for (let q = 0; q < 8; q++) e.push([T + T8(q), 'rassel', 0, q & 1 ? 0.5 : 0.26, 'rassel']); e.push([T + 1, 'klatsch', 0, 0.42, 'rassel'], [T + 3, 'klatsch', 0, 0.42, 'rassel']);
    // Einwürfe der Bläser, wenn jemand anders die Melodie hat
    const [, a] = ak(p[p.length - 1]); if (i % 2) { e.push([T + 2, 'trompete', a[1] + 12, 0.26, 'trompete.f', 0.4], [T + 2.5, 'trompete', a[2] + 12, 0.26, 'trompete.f', 0.4], [T + 3, 'trompete', a[0] + 24, 0.3, 'trompete.f', 0.9]); } else [0, 1, 2, 1].forEach((s, j) => e.push([T + 2 + j * 0.5, 'floete', a[s] + 24, 0.2, 'floete.f', 0.45]));
    { const [, c] = ak(p[0]); c.forEach((m) => e.push([T, 'flaeche', m, 0.1, 'grund', 4])); e.push([T, 'holz', 0, 0.12, 'grund'], [T + 1, 'holz', 0, 0.07, 'grund'], [T + 2, 'holz', 0, 0.1, 'grund'], [T + 3, 'holz', 0, 0.07, 'grund']); }
  });
  e.sort((a, b) => a[0] - b[0]); return { n: N.n, bpm: N.bpm, laenge: L, e, kanon: !!N.kanon, teil, takte: H.length };
}
export const LIEDER = NOTEN.map(setze);
/** Tierstimmen: alle sind auf G gestimmt, so singt jedes Tier die richtigen Töne */
const auftrag = (e, laut) => (e[1] === 'stimme' ? { auftrag: ['k', laut ?? 'miau'], rate: 2 ** ((e[2] - 79) / 12) } : probe(e[1] === 'gitarre' ? 'zupf' : e[1], e[2]));
export class Bandmusik {
  /** beiNote(spur, tonhöhe, laut, klang) kommt genau dann, wenn der Ton zu hören ist */
  constructor(sp, beiNote) { this.sp = sp; this.beiNote = beiNote; this.an = {}; this.wer = {}; this.rolle = {}; this.lied = 0; this.zeit = 0; this.voll = 1; this.q = []; }
  /** je mehr mitspielen, desto leiser jeder einzelne: so bleibt die ganze Band angenehm */
  get laut() { return 1.3 - 0.09 * Object.keys(this.an).length; }
  get S() { return LIEDER[this.lied]; }
  get schlag() { return ((this.zeit - this.t0) * this.S.bpm) / 60; }
  lade(i) { const S = LIEDER[i], ton = this.sp.ton; for (const e of S.e) if (e[1] !== 'stimme') ton.hole(auftrag(e).auftrag); }
  start(lied) { const c = this.sp.ton.c; this.stop(); this.lied = lied; this.lade(lied); this.zeit = this._uhr(0, true); this.t0 = this.zeit + 0.35; this.i = 0; this.q.length = 0; this.laeuft = true; if (c) { this.g = c.createGain(); this.g.gain.value = this.laut; this.g.connect(this.sp.ton.musikBus); } this.rollen(); }
  stop() { const c = this.sp.ton.c; if (this.g && c) { const g = this.g; g.gain.setTargetAtTime(0, c.currentTime, 0.06); setTimeout(() => g.disconnect(), 700); this.g = null; } this.laeuft = false; this.q.length = 0; }
  /** Uhr: solange der Ton läuft, zählt dessen Zeit, sonst die Spielzeit */
  _uhr(dt, neu) { const c = this.sp.ton.c, hoer = c && c.state === 'running' && !this.sp.hand; if (hoer) { if (this.art !== 'ton' && !neu) this.t0 += c.currentTime - this.zeit; this.art = 'ton'; return c.currentTime; } if (this.art === 'ton' && !neu) this.t0 += 0; this.art = 'spiel'; return this.zeit + dt; }
  /** wer spielt die Melodie, wer begleitet */
  rollen() { const a = this.an, S = this.S, r = {}; const vorn = ['mikro', 'trompete', 'floete', 'klavier', 'gitarre'].filter((x) => a[x]); const m = vorn[0]; for (const x of SPUREN) if (a[x]) r[x] = new Set([x]); if (m && (m === 'mikro' || m === 'trompete' || m === 'floete')) r[m] = new Set([m + '.m']); else if (m === 'klavier') r[m].add('klavier.m'); else if (m === 'gitarre') r[m].add('gitarre.m'); let zweite = false; for (const x of ['trompete', 'floete']) if (a[x] && x !== m) { r[x] = new Set([S.kanon && !zweite ? x + '.k' : zweite ? x + '.f' : x === 'floete' ? 'floete.z' : 'trompete.z']); if (!zweite && !S.kanon) r[x].add(x + '.f'); zweite = true; } this.rolle = r; if (this.g) this.g.gain.setTargetAtTime(this.laut, this.sp.ton.c.currentTime, 0.2); this.hoert = new Set(Object.values(r).flatMap((s) => [...s])); if (!Object.keys(r).length) this.hoert.add('grund'); }
  setze(spur, wer) { if (wer) { this.an[spur] = 1; this.wer[spur] = wer; } else { delete this.an[spur]; delete this.wer[spur]; } this.rollen(); }
  update(dt) {
    if (!this.laeuft) return; const alt = this.zeit; this.zeit = this._uhr(dt); const S = this.S, b = 60 / S.bpm; if (this.zeit - alt > 1) { const n = Math.floor((this.zeit - this.t0) / (S.laenge * b)); if (n > 0) this.t0 += n * S.laenge * b; this.i = 0; while (this.i < S.e.length && this.t0 + S.e[this.i][0] * b < this.zeit) this.i++; this.q.length = 0; } // nach einer Pause wieder einsteigen
    for (let n = 0; n < 400; n++) { if (this.i >= S.e.length) { this.i = 0; this.t0 += S.laenge * b; } const e = S.e[this.i], t = this.t0 + e[0] * b; if (t > this.zeit + 0.16) break; this.i++; if (!this.hoert.has(e[4])) continue; const sp = e[4].split('.')[0]; if (this.solo && sp !== this.solo && sp !== 'trommel' && sp !== 'rassel' && sp !== 'bass') continue; this._ton(e, t, this.solo && sp !== this.solo ? 0.5 : 1, b); if (sp !== 'grund') this.q.push([t, sp, e[2], e[3], e[1]]); }
    while (this.q.length && this.q[0][0] <= this.zeit) { const [, s, m, l, k] = this.q.shift(); this.beiNote(s, m, l, k); }
  }
  _ton(e, t, k, b) { const ton = this.sp.ton, c = ton.c; if (!c || c.state !== 'running' || !this.g) return; const { auftrag: a, rate } = auftrag(e, this.wer.mikro), p = ton.fertig(a); if (!p) return; const q = c.createBufferSource(), g = c.createGain(), T = Math.max(c.currentTime, c.currentTime + t - this.zeit), la = e[3] * k * (0.92 + Math.random() * 0.16); q.buffer = p; q.playbackRate.value = rate; g.gain.setValueAtTime(la, T); if (e[5]) { const en = T + e[5] * b; g.gain.setValueAtTime(la, en); g.gain.linearRampToValueAtTime(0, en + 0.1); } q.connect(g); g.connect(this.g); q.start(T); if (e[5]) q.stop(T + e[5] * b + 0.13); }
  /** ein Solo-Lauf, passend zum gerade klingenden Akkord */
  lauf(spur, nr = 0) {
    const ton = this.sp.ton, b = 60 / this.S.bpm, [bs, a] = this.S.teil(((this.schlag % this.S.laenge) + this.S.laenge) % this.S.laenge), L = [a[0], a[1], a[2], a[0] + 12, a[1] + 12, a[2] + 12], M = [[0, 1, 2, 3, 4, 3, 5], [3, 2, 3, 4, 5, 4, 3], [5, 4, 3, 2, 1, 2, 3], [0, 2, 1, 3, 2, 4, 5]][nr % 4], o = []; const w = this.wer.mikro;
    if (spur === 'trommel') [['snare', 0], ['snare', 0.25], ['bum', 0.5], ['snare', 0.75], ['snare', 1], ['bum', 1.25], ['snare', 1.5], ['becken', 2]].forEach(([k, t]) => o.push([t, ['s', k], 1, 0.6])); else if (spur === 'rassel') for (let i = 0; i < 8; i++) o.push([i * 0.25, ['s', i % 4 === 3 ? 'klatsch' : 'rassel'], 1, 0.55]); else if (spur === 'bass') [0, 7, 12, 10, 12, 7, 0].forEach((s, i) => { const p = probe('bass', bs + (s === 10 ? 9 : s)); o.push([i * 0.25, p.auftrag, p.rate, 0.7]); }); else M.forEach((s, i) => { const m = L[s] + (spur === 'trompete' ? 12 : spur === 'mikro' ? 12 : 12), k = spur === 'mikro' ? auftrag([0, 'stimme', m], w) : probe(spur === 'gitarre' ? 'zupf' : spur, m + (spur === 'floete' ? 12 : 0)); o.push([i * 0.25, k.auftrag, k.rate, { trompete: 0.3, floete: 0.34, klavier: 0.42, gitarre: 0.5, mikro: 0.55 }[spur], 0.28]); });
    for (const [t, auf, rate, laut] of o) ton.spiel(auf, { laut, rate, streu: 0, verz: t * b, hall: 0.1 }); return o.map((x) => x[0] * b);
  }
}
/** Tonhöhen der bunten Klangstäbe: passt zu jedem Lied */
export const STAB = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6'].map(midi);
