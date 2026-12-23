// Alle Klänge des Spiels werden hier berechnet. Keine fremden Aufnahmen.
import { saatZufall } from '../mathe.js';
export const SR = 32000;
const { sin, exp, PI, min, max, abs, tanh, floor, pow } = Math, ZP = 2 * PI;
let rnd = saatZufall(99); const rau = () => rnd() * 2 - 1;
const buf = (d) => new Float32Array(Math.ceil(d * SR));
export function linie(k, t) { const n = k.length; if (typeof k === 'number') return k; if (t <= k[0]) return k[1]; for (let i = 2; i < n; i += 2) if (t < k[i]) { const u = (t - k[i - 2]) / (k[i] - k[i - 2]); return k[i - 1] + (k[i + 1] - k[i - 1]) * u; } return k[n - 1]; }
const huell = (t, d, an, ab) => min(1, t / an) * min(1, (d - t) / ab);
class Filter { // Zustandsfilter (Tief/Band/Hoch)
  constructor() { this.a = 0; this.b = 0; }
  stell(f, q) { const g = Math.tan(PI * min(0.45, f / SR)); this.g = g; this.k = 1 / q; this.a1 = 1 / (1 + g * (g + this.k)); this.a2 = g * this.a1; this.a3 = g * this.a2; return this; }
  lauf(x) { const v3 = x - this.b, v1 = this.a1 * this.a + this.a2 * v3, v2 = this.b + this.a2 * this.a + this.a3 * v3; this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b; this.bp = v1 * this.k; this.tp = v2; this.hp = x - this.k * v1 - v2; return this; }
}
export function normal(b, spitze = 0.9) { let m = 0; for (const v of b) m = max(m, abs(v)); if (m > 0) for (let i = 0; i < b.length; i++) b[i] *= spitze / m; return b; }

/** Kehle: Stimmband-Quelle durch bewegliche Formanten. Alle Kurven über t = 0…1 */
export function kehle({ d, f, fo, laut = [0, 0, 0.1, 1, 0.8, 0.8, 1, 0], rauh = 0, atem = 0.05, trem, vib = [5.5, 0.01], q = 7, sub = 0, weich = 5 }) {
  const b = buf(d), F = fo.map(() => new Filter()), tief = new Filter(), n = b.length; let ph = 0, ph2 = 0, jit = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, u = i / n; let hz = linie(f, u) * (1 + vib[1] * sin(ZP * vib[0] * t)); if (i % 64 === 0) jit = rau(); hz *= 1 + jit * rauh * 0.09;
    const dp = hz / SR; ph += dp; if (ph >= 1) ph -= 1; ph2 += dp * 0.5; if (ph2 >= 1) ph2 -= 1;
    if (i % 32 === 0) { F.forEach((x, k) => x.stell(linie(fo[k], u), q * (k ? 1.3 : 1))); tief.stell(min(9000, hz * weich + 300), 0.7); }
    let s = 2 * ph - 1; if (ph < dp) { const x = ph / dp; s -= x + x - x * x - 1; } else if (ph > 1 - dp) { const x = (ph - 1) / dp; s -= x * x + x + x + 1; }
    if (sub) s += sub * (sin(ZP * ph2) + 0.4 * sin(ZP * 2 * ph2 + 1)); s = tief.lauf(s * 0.8 + rau() * atem).tp;
    if (rauh) s *= 1 - rauh * 0.55 * (0.5 + 0.5 * sin(ZP * 27 * t + 2 * sin(ZP * 7.3 * t)));
    let o = s * 0.22; for (let k = 0; k < F.length; k++) o += F[k].lauf(s).bp * [1, 0.62, 0.34][k];
    if (trem) o *= 1 - trem[1] * (0.5 + 0.5 * sin(ZP * trem[0] * t)); b[i] = tanh(o * 1.3) * linie(laut, u);
  }
  return normal(b);
}
const fk = (k, s) => (typeof k === 'number' ? k * s : k.map((v, i) => (i & 1 ? v * s : v)));

/** Dino-Laute je Größe (0 Baby, 1 Pferd, 2 Riese): tiefer, langsamer, rauer */
export function dinoLaut(name, g) {
  const T = [1, 0.5, 0.235][g], R = [1, 0.74, 0.5][g], D = [1, 1.25, 1.75][g], ra = [0, 0.22, 0.5][g], su = [0, 0.25, 0.7][g];
  const r = (o) => kehle({ ...o, d: o.d * D, f: fk(o.f, T), fo: o.fo.map((k) => fk(k, R)), rauh: (o.rauh ?? 0) + ra * (o.r ?? 1), sub: su, weich: [5, 7, 10][g] });
  switch (name) {
    case 'piep': return r({ d: 0.42, f: [0, 480, 0.25, 820, 0.6, 760, 1, 560], fo: [[0, 850, 0.4, 1250, 1, 800], [0, 2300, 0.4, 2900, 1, 2200], 4200], laut: [0, 0, 0.08, 1, 0.55, 0.9, 1, 0] });
    case 'piep2': return kette([r({ d: 0.2, f: [0, 520, 1, 780], fo: [[0, 800, 1, 1200], 2600, 4200] }), 0.05, r({ d: 0.34, f: [0, 640, 0.4, 980, 1, 700], fo: [[0, 900, 0.4, 1350, 1, 900], 2800, 4300] })]);
    case 'frage': return r({ d: 0.5, f: [0, 430, 0.35, 410, 1, 760], fo: [[0, 620, 1, 1100], [0, 1500, 1, 2500], 3800], laut: [0, 0, 0.12, 0.8, 0.8, 1, 1, 0] });
    case 'freude': return kette([r({ d: 0.24, f: [0, 560, 1, 900], fo: [[0, 900, 1, 1350], 2800, 4300] }), 0.03, r({ d: 0.24, f: [0, 620, 1, 1010], fo: [[0, 950, 1, 1400], 2900, 4300] }), 0.03, r({ d: 0.62, f: [0, 700, 0.3, 1120, 0.7, 930, 1, 640], fo: [[0, 1000, 0.3, 1500, 1, 850], 2900, 4400], vib: [8, 0.03] })]);
    case 'schnurr': { const b = r({ d: 2.0, f: [0, 235, 0.3, 262, 0.7, 250, 1, 225], fo: [[0, 420, 0.5, 520, 1, 420], 1250, 2600], laut: [0, 0, 0.2, 0.9, 0.7, 1, 1, 0], trem: [[24, 19, 14][g], 0.75], atem: 0.12, r: 0.3, q: 4 }); return b; }
    case 'summ': return r({ d: 1.3, f: [0, 330, 0.25, 395, 0.5, 370, 0.75, 440, 1, 392], fo: [[0, 480, 0.5, 620, 1, 480], 1300, 2500], laut: [0, 0, 0.12, 0.9, 0.85, 0.8, 1, 0], q: 4, r: 0.3, vib: [5, 0.018] });
    case 'lach': { const l = []; for (let i = 0; i < 7; i++) l.push(r({ d: 0.125 + (i === 6 ? 0.1 : 0), f: [0, 760 - i * 28 + (i % 2) * 60, 1, 560 - i * 20], fo: [[0, 1150, 1, 900], 2600, 4100], atem: 0.22, laut: [0, 0, 0.12, 1, 0.6, 0.5, 1, 0] }), [0.05, 0.045, 0.045][g]); return kette(l); }
    case 'gaehn': return r({ d: 1.7, f: [0, 380, 0.3, 560, 0.6, 470, 1, 250], fo: [[0, 500, 0.35, 1150, 0.7, 900, 1, 450], [0, 1300, 0.4, 2000, 1, 1100], 3400], atem: 0.3, laut: [0, 0, 0.25, 0.9, 0.7, 0.8, 1, 0] });
    case 'schnarch': return kette([r({ d: 1.1, f: [0, 95, 0.5, 118, 1, 100], fo: [[0, 420, 0.6, 640, 1, 500], 1350, 2500], atem: 0.7, trem: [[27, 21, 15][g], 0.9], laut: [0, 0, 0.35, 0.8, 0.8, 0.7, 1, 0], q: 3, r: 0 }), 0.35, r({ d: 0.9, f: [0, 330, 1, 210], fo: [[0, 650, 1, 380], 1500, 3000], atem: 1.1, laut: [0, 0, 0.2, 0.32, 1, 0], q: 2, r: 0 })]);
    case 'niesAn': return r({ d: 1.0, f: [0, 420, 0.3, 480, 0.35, 440, 0.6, 560, 0.65, 520, 1, 760], fo: [[0, 700, 1, 1300], 2300, 3900], atem: 1.0, laut: [0, 0, 0.12, 0.5, 0.3, 0.1, 0.42, 0.6, 0.6, 0.12, 0.72, 0.8, 0.96, 1, 1, 0], q: 3 });
    case 'nies': { const b = r({ d: 0.5, f: [0, 880, 0.15, 620, 1, 300], fo: [[0, 1500, 0.3, 1000, 1, 600], [0, 3400, 1, 1800], 5000], atem: 1.6, laut: [0, 1, 0.12, 1, 0.4, 0.45, 1, 0], q: 2.5 }); return b; }
    case 'bruell': return g === 0 ? r({ d: 1.0, f: [0, 420, 0.25, 700, 0.6, 650, 1, 380], fo: [[0, 700, 0.3, 1350, 1, 700], 2500, 4000], rauh: 0.35, laut: [0, 0, 0.12, 1, 0.7, 0.9, 1, 0] }) : r({ d: 1.35, f: [0, 300, 0.2, 520, 0.55, 470, 1, 240], fo: [[0, 520, 0.25, 1250, 0.7, 1000, 1, 480], [0, 1300, 0.3, 2100, 1, 1200], 3300], rauh: 0.3, atem: 0.35, laut: [0, 0, 0.1, 0.9, 0.3, 1, 0.75, 0.85, 1, 0], vib: [6.5, 0.02] });
    case 'baeuer': return r({ d: 0.5, f: [0, 210, 0.3, 175, 1, 130], fo: [[0, 520, 0.5, 800, 1, 480], 1350, 2700], rauh: 0.7, atem: 0.15, laut: [0, 0, 0.1, 1, 0.7, 0.9, 1, 0], q: 5 });
    case 'gruss': return r({ d: 0.95, f: [0, 390, 0.2, 520, 0.5, 500, 0.7, 640, 1, 520], fo: [[0, 600, 0.3, 1050, 0.6, 850, 1, 650], [0, 1500, 0.4, 2300, 1, 1500], 3700], laut: [0, 0, 0.1, 1, 0.8, 0.9, 1, 0] });
  }
}
export function kette(l) { let n = 0; for (const x of l) n += typeof x === 'number' ? floor(x * SR) : x.length; const o = new Float32Array(max(1, n)); let p = 0; for (const x of l) if (typeof x === 'number') p += floor(x * SR); else { o.set(x, max(0, p)); p += x.length; } return o; }
const misch = (l) => { const o = new Float32Array(max(...l.map(([b, t = 0]) => b.length + floor(t * SR)))); for (const [b, t = 0, a = 1] of l) { const s = floor(t * SR); for (let i = 0; i < b.length; i++) o[i + s] += b[i] * a; } return o; };
const rauschB = (d, f, q, art = 'bp', h = (t) => exp(-t * 8)) => { const b = buf(d), F = new Filter(); for (let i = 0; i < b.length; i++) { const t = i / SR; if (i % 32 === 0) F.stell(max(30, linie(f, t / d)), q); b[i] = F.lauf(rau())[art] * h(t); } return b; };
const ton = (d, f, h = (t) => exp(-t * 8), fm = 0, fr = 1) => { const b = buf(d); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; p += (ZP * linie(f, t / d)) / SR; b[i] = sin(p + fm * sin(p * fr) * h(t)) * h(t); } return b; };
const an = (t, a = 0.004) => min(1, t / a);

export const KLAENGE = {
  schritt0: () => normal(misch([[ton(0.12, [0, 190, 1, 90], (t) => an(t) * exp(-t * 38))], [rauschB(0.1, 1500, 0.8, 'bp', (t) => an(t) * exp(-t * 60)), 0, 0.35]]), 0.7),
  schritt1: () => normal(misch([[ton(0.3, [0, 120, 0.3, 62, 1, 48], (t) => an(t) * exp(-t * 17))], [rauschB(0.22, [0, 900, 1, 300], 0.7, 'tp', (t) => an(t) * exp(-t * 26)), 0, 0.5]]), 0.9),
  schritt2: () => normal(misch([[ton(0.4, [0, 230, 0.3, 125, 1, 95], (t) => an(t, 0.004) * exp(-t * 12), 0.9, 0.5), 0, 0.55], [ton(0.95, [0, 88, 0.12, 46, 1, 34], (t) => an(t, 0.006) * exp(-t * 5.5))], [rauschB(1.0, [0, 420, 0.3, 160, 1, 90], 0.8, 'tp', (t) => an(t) * exp(-t * 6)), 0, 1.1], [rauschB(0.6, [0, 2200, 1, 700], 0.8, 'bp', (t) => an(t, 0.02) * exp(-t * 10) * 0.5), 0.03, 0.35]]), 0.95),
  klopf: () => normal(misch([[ton(0.12, [0, 620, 1, 480], (t) => an(t, 0.001) * exp(-t * 55), 1.2, 2.7)], [ton(0.1, 1450, (t) => exp(-t * 90)), 0, 0.4], [rauschB(0.04, 2500, 1, 'bp', (t) => exp(-t * 140)), 0, 0.6]])),
  knack: () => { const l = []; for (let i = 0; i < 9; i++) l.push([rauschB(0.05, 1800 + rnd() * 3500, 2.5, 'bp', (t) => exp(-t * (90 + rnd() * 90))), rnd() * 0.2, 0.4 + rnd()]); l.push([ton(0.08, [0, 900, 1, 300], (t) => exp(-t * 60)), 0, 0.5]); return normal(misch(l)); },
  platzen: () => { const l = []; for (let i = 0; i < 26; i++) l.push([rauschB(0.07, 1300 + rnd() * 4500, 2, 'bp', (t) => exp(-t * (50 + rnd() * 70))), pow(rnd(), 1.7) * 0.6, 0.3 + rnd()]); l.push([rauschB(0.4, [0, 2500, 1, 500], 0.7, 'bp', (t) => exp(-t * 11)), 0, 1.3], [ton(0.25, [0, 260, 1, 80], (t) => exp(-t * 16)), 0, 1]); return normal(misch(l)); },
  plopp: () => normal(ton(0.13, [0, 340, 0.5, 780, 1, 1050], (t) => an(t, 0.004) * exp(-t * 30)), 0.8),
  tipp: () => normal(misch([[ton(0.16, [0, 620, 0.2, 520, 1, 500], (t) => an(t, 0.002) * exp(-t * 34), 0.6, 3)], [ton(0.1, 1560, (t) => exp(-t * 70)), 0, 0.25]]), 0.7),
  ball: () => normal(misch([[ton(0.24, [0, 270, 0.3, 195, 1, 172], (t) => an(t, 0.003) * exp(-t * 19), 0.7, 2.1)], [rauschB(0.04, 1200, 0.9, 'bp', (t) => exp(-t * 90)), 0, 0.3]]), 0.7),
  wurf: () => normal(rauschB(0.42, [0, 500, 0.5, 1700, 1, 700], 1.6, 'bp', (t) => pow(sin(PI * min(1, t / 0.42)), 1.5)), 0.6),
  schnapp: () => normal(misch([[ton(0.07, [0, 420, 1, 190], (t) => an(t, 0.002) * exp(-t * 50))], [rauschB(0.05, 1500, 1, 'bp', (t) => exp(-t * 100)), 0, 0.8]]), 0.9),
  schmatz: () => { const l = []; for (let i = 0; i < 4; i++) { const t0 = i * 0.27 + rnd() * 0.02; for (let k = 0; k < 7; k++) l.push([rauschB(0.05, 900 + rnd() * 2600, 2.2, 'bp', (t) => an(t, 0.002) * exp(-t * 70)), t0 + rnd() * 0.07, 0.6 * rnd() + 0.2]); l.push([rauschB(0.12, [0, 500, 1, 1500], 2.5, 'bp', (t) => an(t, 0.01) * exp(-t * 30)), t0 + 0.09, 0.8], [ton(0.07, [0, 240, 1, 520], (t) => an(t, 0.004) * exp(-t * 45)), t0 + 0.1, 0.45]); } return normal(misch(l), 0.8); },
  schluck: () => normal(misch([[ton(0.12, [0, 420, 1, 180], (t) => an(t) * exp(-t * 22))], [ton(0.13, [0, 170, 1, 460], (t) => an(t) * exp(-t * 26)), 0.13, 0.9]]), 0.7),
  matsch: () => { const l = []; for (let i = 0; i < 7; i++) l.push([ton(0.1, [0, 130 + rnd() * 160, 1, 300 + rnd() * 420], (t) => an(t, 0.008) * exp(-t * 34)), rnd() * 0.26, 0.4 + rnd() * 0.5]); l.push([rauschB(0.4, [0, 380, 0.5, 1100, 1, 300], 1.8, 'bp', (t) => an(t, 0.02) * exp(-t * 10)), 0, 1.2]); return normal(misch(l), 0.85); },
  quietsch: () => normal(kehle({ d: 0.16, f: [0, 900, 0.5, 1500, 1, 1150], fo: [1500, 2900, 4200], q: 6, laut: [0, 0, 0.2, 0.8, 1, 0], atem: 0.3 }), 0.35),
  schaum: () => { const l = [[rauschB(0.34, 5200, 0.9, 'bp', (t) => pow(sin(PI * min(1, t / 0.34)), 1.2)), 0, 0.5]]; for (let i = 0; i < 12; i++) l.push([ton(0.03, [0, 900 + rnd() * 1600, 1, 1800 + rnd() * 2000], (t) => exp(-t * 120)), rnd() * 0.3, 0.28 * rnd()]); return normal(misch(l), 0.45); },
  blubb: () => normal(ton(0.11, [0, 300 + rnd() * 250, 1, 900 + rnd() * 500], (t) => an(t, 0.006) * exp(-t * 30)), 0.6),
  platsch: () => { const l = [[rauschB(0.9, [0, 1100, 0.15, 2600, 1, 900], 0.6, 'bp', (t) => an(t, 0.008) * exp(-t * 6)), 0, 1.2], [ton(0.22, [0, 160, 1, 60], (t) => an(t) * exp(-t * 14)), 0, 0.8]]; for (let i = 0; i < 14; i++) l.push([ton(0.06, [0, 500 + rnd() * 900, 1, 1100 + rnd() * 1400], (t) => an(t, 0.004) * exp(-t * 50)), 0.1 + rnd() * 0.6, 0.18 * rnd()]); return normal(misch(l), 0.85); },
  schuettel: () => { const b = buf(1.9), F = new Filter(); for (let i = 0; i < b.length; i++) { const t = i / SR; if (i % 32 === 0) F.stell(1200 + 900 * sin(ZP * 9.9 * t), 0.9); b[i] = F.lauf(rau()).bp * pow(abs(sin(PI * 9.9 * t)), 2) * huell(t, 1.9, 0.2, 0.6); } return normal(b, 0.6); },
  decke: () => normal(rauschB(0.9, [0, 800, 0.4, 2400, 1, 600], 0.7, 'bp', (t) => pow(sin(PI * min(1, t / 0.9)), 2) * (0.7 + 0.3 * sin(t * 60))), 0.35),
  funkeln: () => { const l = []; [1568, 1976, 2349, 2637, 3136, 3951].forEach((f, i) => l.push([ton(0.9, f, (t) => an(t, 0.002) * exp(-t * 5.5), 0.5, 3.5), i * 0.055, 0.5])); return normal(misch(l), 0.5); },
  stern: () => normal(misch([[ton(0.8, 1319, (t) => an(t, 0.002) * exp(-t * 6), 0.7, 3.5)], [ton(0.8, 1976, (t) => an(t, 0.002) * exp(-t * 6), 0.5, 3.5), 0.09, 0.8]]), 0.45),
  wachsen: () => { const l = [[ton(3.0, [0, 65, 1, 131], (t) => huell(t, 3, 1.2, 0.9)), 0, 0.8], [rauschB(3, [0, 300, 0.8, 3600, 1, 1200], 1.2, 'bp', (t) => huell(t, 3, 2, 0.6)), 0, 0.5]]; const n = [349, 440, 523, 587, 698, 880, 1047, 1175, 1397, 1760, 2093]; n.forEach((f, i) => l.push([ton(1.4, f, (t) => an(t, 0.004) * exp(-t * 3), 0.8, 2), 0.25 + i * 0.2, 0.3 + i * 0.02])); return normal(misch(l), 0.75); },
  feuer: () => normal(misch([[rauschB(0.7, [0, 1800, 1, 400], 0.7, 'bp', (t) => an(t, 0.01) * exp(-t * 6))], [ton(0.4, [0, 110, 1, 50], (t) => exp(-t * 8)), 0, 0.8], ...Array.from({ length: 16 }, () => [rauschB(0.02, 3000 + rnd() * 3000, 3, 'bp', (t) => exp(-t * 200)), rnd() * 0.65, 0.5 * rnd()])]), 0.8),
  affe: () => kette([0, 1, 2, 3].flatMap((i) => [kehle({ d: 0.13 + (i === 3 ? 0.08 : 0), f: i % 2 ? [0, 520, 0.5, 900, 1, 760] : [0, 420, 0.5, 560, 1, 500], fo: i % 2 ? [[0, 800, 1, 1250], 2100, 3600] : [[0, 480, 1, 560], 1100, 3000], atem: 0.15, q: 6 }), 0.055])),
  hui: () => { const b = kehle({ d: 1.5, f: [0, 620, 0.18, 1180, 0.6, 1040, 1, 640], fo: [[0, 500, 0.2, 780, 1, 520], [0, 2300, 0.3, 2900, 1, 2300], 3900], vib: [9, 0.025], atem: 0.12, q: 7 }), f = ton(1.5, [0, 1500, 0.15, 1750, 1, 520], (t) => huell(t, 1.5, 0.1, 0.4)); return normal(misch([[b, 0, 0.8], [f, 0, 0.3]]), 0.75); },
  quak: () => kette([0, 1].flatMap((i) => [kehle({ d: 0.17, f: [0, 270 - i * 20, 0.3, 300, 1, 220], fo: [[0, 900, 0.4, 1250, 1, 850], 2100, 3300], rauh: 0.4, atem: 0.2, q: 5, weich: 14 }), 0.06])),
  vogel: () => { const l = [], n = 2 + floor(rnd() * 4), g = 2300 + rnd() * 1500; for (let i = 0; i < n; i++) { const a = g * (0.85 + rnd() * 0.45); l.push(normal(ton(0.09 + rnd() * 0.08, [0, a, 0.4, a * (1.1 + rnd() * 0.35), 1, a * 0.9], (t) => an(t, 0.012) * exp(-t * 14)), 0.5), 0.04 + rnd() * 0.07); } return kette(l); },
  tuut: () => { const l = []; for (const [t0, d] of [[0, 0.24], [0.32, 0.85]]) { const h = (t) => an(t, 0.035) * min(1, (d - t) / 0.12) * (t > d ? 0 : 1), z = (f) => [0, f * 0.94, 0.12, f, 0.85, f, 1, f * 0.95]; for (const [f, a] of [[466, 0.8], [587, 0.7], [698, 0.6], [932, 0.22]]) l.push([ton(d, z(f), h, 0.55, 2.0), t0, a]); l.push([rauschB(d, 2100, 1.3, 'bp', h), t0, 0.4]); } return normal(misch(l), 0.62); },
  schluerf: () => { const l = [[rauschB(0.5, [0, 500, 0.7, 1900, 1, 2600], 2.4, 'bp', (t) => an(t, 0.05) * min(1, (0.5 - t) / 0.08)), 0, 0.8]]; for (let i = 0; i < 9; i++) l.push([ton(0.07, [0, 260 + i * 38, 1, 520 + i * 60], (t) => an(t, 0.006) * exp(-t * 32)), i * 0.052, 0.55]); return normal(misch(l), 0.65); },
  spritz: () => normal(misch([[rauschB(0.9, [0, 700, 0.12, 3200, 1, 1500], 0.6, 'bp', (t) => an(t, 0.012) * exp(-t * 3.2)), 0, 1], [ton(0.2, [0, 130, 1, 420], (t) => an(t) * exp(-t * 15)), 0, 0.7]]), 0.7),
  dampf: () => normal(misch([[rauschB(0.2, [0, 1500, 1, 700], 0.8, 'bp', (t) => an(t, 0.008) * exp(-t * 17))], [rauschB(0.2, 260, 0.9, 'bp', (t) => an(t, 0.01) * exp(-t * 20)), 0, 0.9]]), 0.6),
  knirsch: () => { const l = []; for (let i = 0; i < 26; i++) { const t = pow(rnd(), 1.3) * 0.17; l.push([rauschB(0.035, 1700 + rnd() * 3600, 2.6, 'bp', (t) => an(t, 0.002) * exp(-t * 110)), t, (0.35 + 0.65 * rnd()) * (1 - t * 3.2)]); } l.push([rauschB(0.2, [0, 900, 0.5, 1500, 1, 700], 1.1, 'bp', (t) => an(t, 0.02) * exp(-t * 15)), 0, 0.9]); return normal(misch(l), 0.55); },
  schneeball: () => normal(misch([[rauschB(0.26, [0, 2300, 0.4, 1100, 1, 500], 0.7, 'bp', (t) => an(t, 0.003) * exp(-t * 19)), 0, 1.2], [ton(0.13, [0, 210, 1, 85], (t) => an(t, 0.002) * exp(-t * 32)), 0, 0.8], ...Array.from({ length: 9 }, () => [rauschB(0.03, 2200 + rnd() * 2500, 2.5, 'bp', (t) => exp(-t * 120)), 0.04 + rnd() * 0.2, 0.35 * rnd()])]), 0.8),
  puff: () => normal(misch([[rauschB(0.8, [0, 1600, 0.2, 2600, 1, 700], 0.5, 'bp', (t) => an(t, 0.01) * exp(-t * 6)), 0, 1.1], [ton(0.24, [0, 170, 1, 62], (t) => an(t) * exp(-t * 15)), 0, 0.9], ...Array.from({ length: 16 }, () => [rauschB(0.03, 1800 + rnd() * 3200, 2.5, 'bp', (t) => exp(-t * 100)), 0.08 + rnd() * 0.5, 0.4 * rnd()])]), 0.8),
  zauber: () => { const l = []; [784, 988, 1175, 1568, 1976, 2349, 1976, 2637].forEach((f, i) => l.push([ton(1.0, f, (t) => an(t, 0.003) * exp(-t * 4.5), 0.35, 3), i * 0.075, 0.45])); return normal(misch(l), 0.45); },
  sand: () => { const l = [[rauschB(0.3, [0, 1500, 0.4, 3200, 1, 1300], 0.7, 'bp', (t) => pow(sin(PI * min(1, t / 0.3)), 1.3)), 0, 1]]; for (let i = 0; i < 22; i++) l.push([rauschB(0.02, 3200 + rnd() * 3600, 2.2, 'bp', (t) => exp(-t * 190)), rnd() * 0.26, 0.3 + 0.5 * rnd()]); return normal(misch(l), 0.5); },
  rauscht: () => normal(rauschB(3.0, [0, 380, 0.3, 1500, 0.55, 700, 0.8, 1700, 1, 420], 0.8, 'bp', (t) => huell(t, 3, 0.7, 0.9) * (0.45 + 0.55 * pow(sin(PI * t / 1.5), 2))), 0.55),
  bimmel: () => { const l = []; [0, 0.34, 0.68, 1.02].forEach((t0, i) => { const f = i & 1 ? 1175 : 1319; l.push([ton(1.3, f, (t) => an(t, 0.002) * exp(-t * 3.6), 0.6, 2.76), t0, 0.6], [ton(0.7, f * 2.76, (t) => exp(-t * 8)), t0, 0.18]); }); return normal(misch(l), 0.55); },
  puste: () => normal(misch([[rauschB(0.62, [0, 420, 0.25, 1500, 1, 700], 0.8, 'bp', (t) => an(t, 0.05) * min(1, max(0, 0.62 - t) / 0.2)), 0, 1], [rauschB(0.5, 5200, 0.6, 'bp', (t) => an(t, 0.06) * exp(-t * 6)), 0, 0.3]]), 0.6),
  pfft: () => { const b = kehle({ d: 1.9, f: [0, 210, 0.15, 290, 0.5, 240, 0.8, 170, 1, 95], fo: [[0, 520, 0.5, 700, 1, 380], 1250, 2700], rauh: 0.9, atem: 0.5, trem: [31, 0.85], laut: [0, 0, 0.03, 1, 0.6, 0.85, 0.9, 0.45, 1, 0], q: 3 }), r = rauschB(1.9, [0, 2600, 1, 1100], 0.7, 'bp', (t) => an(t, 0.02) * max(0, 1 - t / 1.9) * (0.6 + 0.4 * sin(ZP * 31 * t))); return normal(misch([[b, 0, 1], [r, 0, 0.7]]), 0.7); },
  quiek: () => normal(kehle({ d: 0.26, f: [0, 700, 0.4, 1260, 1, 1050], fo: [[0, 900, 0.5, 1500, 1, 1200], 2900, 4300], atem: 0.12, q: 6, laut: [0, 0, 0.12, 1, 0.6, 0.8, 1, 0] }), 0.6),
  quieklach: () => normal(kette([0, 1, 2, 3].flatMap((i) => [kehle({ d: 0.1 + (i === 3 ? 0.06 : 0), f: [0, 1150 - i * 45, 1, 860 - i * 30], fo: [[0, 1450, 1, 1100], 2900, 4300], atem: 0.2, q: 6, laut: [0, 0, 0.12, 1, 0.6, 0.5, 1, 0] }), 0.045])), 0.6),
  quiekoh: () => normal(kehle({ d: 0.55, f: [0, 760, 0.3, 980, 0.6, 900, 1, 560], fo: [[0, 620, 0.3, 820, 1, 480], [0, 1300, 1, 1000], 3400], vib: [9, 0.03], atem: 0.1, q: 6, laut: [0, 0, 0.1, 1, 0.7, 0.9, 1, 0] }), 0.6),
  singt: () => normal(kehle({ d: 0.34, f: [0, 495, 0.12, 523.25, 1, 523.25], fo: [[0, 620, 0.25, 980, 1, 860], [0, 1500, 0.3, 1750, 1, 1600], 3300], vib: [6.5, 0.012], atem: 0.05, q: 5, laut: [0, 0, 0.08, 1, 0.55, 0.75, 1, 0] }), 0.6),
  klecks: () => { const l = [[rauschB(0.2, [0, 1500, 0.4, 900, 1, 380], 0.9, 'bp', (t) => an(t, 0.003) * exp(-t * 21)), 0, 1], [ton(0.12, [0, 420, 1, 150], (t) => an(t, 0.003) * exp(-t * 30)), 0, 0.8]]; for (let i = 0; i < 5; i++) l.push([ton(0.05, [0, 500 + rnd() * 500, 1, 1000 + rnd() * 700], (t) => an(t, 0.003) * exp(-t * 70)), 0.05 + rnd() * 0.16, 0.3 * rnd() + 0.1]); return normal(misch(l), 0.6); },
  boing: () => normal(misch([[ton(0.75, [0, 150, 0.08, 330, 0.25, 235, 0.45, 285, 0.7, 250, 1, 262], (t) => an(t, 0.004) * exp(-t * 6) * (0.75 + 0.25 * sin(ZP * 15 * t)), 1.1, 1)], [ton(0.2, [0, 420, 1, 760], (t) => an(t, 0.004) * exp(-t * 24)), 0, 0.35]]), 0.7),
  muschel: () => { const l = [[rauschB(0.5, [0, 500, 1, 1700], 2.2, 'bp', (t) => an(t, 0.05) * exp(-t * 5) * (0.6 + 0.4 * sin(ZP * 26 * t))), 0, 0.5], [ton(0.12, [0, 300, 1, 190], (t) => an(t, 0.002) * exp(-t * 30), 0.6, 2.3), 0, 0.6]]; for (let i = 0; i < 7; i++) l.push([ton(0.07, [0, 420 + rnd() * 300, 1, 900 + rnd() * 700], (t) => an(t, 0.005) * exp(-t * 45)), 0.08 + rnd() * 0.4, 0.35]); return normal(misch(l), 0.6); },
  wal: () => { const teil = (d, f, a) => { const h = (t) => huell(t, d, 0.35, 0.7) * (0.85 + 0.15 * sin(ZP * 4.6 * t)); return misch([[ton(d, f, h, 0.35, 1), 0, a], [ton(d, fk(f, 2.003), h), 0, a * 0.32], [ton(d, fk(f, 3.01), h), 0, a * 0.1], [ton(d, fk(f, 0.5), h), 0, a * 0.5]]); }; return normal(misch([[teil(1.7, [0, 175, 0.4, 262, 0.75, 247, 1, 196], 1)], [teil(1.3, [0, 294, 0.35, 440, 1, 330], 0.75), 1.55], [teil(2.1, [0, 330, 0.25, 392, 0.6, 262, 1, 165], 0.95), 2.7]]), 0.75); },
  huepf: () => normal(ton(0.22, [0, 260, 1, 620], (t) => an(t, 0.01) * exp(-t * 11), 0.8, 1), 0.5),
  glocke: () => normal(misch([[ton(2.2, 523.25, (t) => an(t, 0.003) * exp(-t * 2), 0.5, 3)], [ton(2.2, 784, (t) => an(t, 0.003) * exp(-t * 2.4), 0.4, 3), 0.12, 0.7], [ton(2.2, 1046.5, (t) => an(t, 0.003) * exp(-t * 2.7), 0.4, 3), 0.24, 0.6]]), 0.6),
};
/** Endlos-Klänge (nahtlos überblendet) */
function schleife(d, f) { const x = 0.5, b = f(d + x), n = floor(d * SR), k = floor(x * SR), o = b.slice(0, n); for (let i = 0; i < k; i++) { const u = i / k; o[i] = b[i] * Math.sqrt(u) + b[n + i] * Math.sqrt(1 - u); } return o; }
export const SCHLEIFEN = {
  unterwasser: () => normal(schleife(8, (d) => { const b = buf(d), F = new Filter(); for (let i = 0; i < b.length; i++) { const t = i / SR; if (i % 64 === 0) F.stell(190 + 70 * sin(ZP * t * 0.25) + 40 * sin(ZP * t * 0.6), 0.8); b[i] = F.lauf(rau()).tp * (0.75 + 0.25 * sin(ZP * t * 0.375)); } const l = [[normal(b, 0.7)]]; for (let i = 0; i < 26; i++) { const g = 260 + rnd() * 520; l.push([ton(0.09, [0, g, 1, g * 2.1], (t) => an(t, 0.008) * exp(-t * 34)), rnd() * (d - 0.2), 0.05 + 0.16 * rnd()]); } return misch(l).slice(0, floor(d * SR)); }), 0.5),
  regen: () => normal(schleife(3, (d) => { const l = [[rauschB(d, 3800, 0.5, 'bp', () => 0.5)], [rauschB(d, 900, 0.6, 'bp', () => 0.35)]]; for (let i = 0; i < 130; i++) l.push([ton(0.03, [0, 1500 + rnd() * 2500, 1, 900 + rnd() * 1200], (t) => exp(-t * 130)), rnd() * (d - 0.05), 0.35 * rnd()]); return misch(l).slice(0, floor(d * SR)); }), 0.6),
  schnee: () => normal(schleife(9, (d) => { const l = [[rauschB(d, 5200, 0.6, 'bp', (t) => 0.05 + 0.03 * sin(ZP * t * 0.22))]], f = [1397, 1760, 2093, 2349, 2794, 3520]; for (let i = 0; i < 17; i++) l.push([ton(1.3, f[floor(rnd() * 6)], (t) => an(t, 0.004) * exp(-t * 4), 0.3, 3), 0.1 + rnd() * (d - 1.6), 0.10 + 0.22 * rnd()]); return misch(l).slice(0, floor(d * SR)); }), 0.4),
  strahl: () => normal(schleife(2.5, (d) => { const b = buf(d), F = new Filter(), H = new Filter(); for (let i = 0; i < b.length; i++) { const t = i / SR; if (i % 32 === 0) { F.stell(1500 + 260 * sin(ZP * 2.8 * t) + 160 * sin(ZP * 6.4 * t), 0.7); H.stell(4200, 0.5); } const r = rau(); b[i] = F.lauf(r).bp * 0.8 + H.lauf(r).bp * 0.32; } const l = [[b]]; for (let i = 0; i < 60; i++) l.push([ton(0.05, [0, 500 + rnd() * 700, 1, 900 + rnd() * 900], (t) => exp(-t * 70)), rnd() * (d - 0.08), 0.22 * rnd()]); return misch(l).slice(0, b.length); }), 0.6),
  wind: () => normal(schleife(7, (d) => { const b = buf(d), F = new Filter(); for (let i = 0; i < b.length; i++) { const t = i / SR; if (i % 64 === 0) F.stell(420 + 180 * sin(ZP * t * 0.21) + 90 * sin(ZP * t * 0.53), 0.7); b[i] = F.lauf(rau()).bp * (0.6 + 0.4 * sin(ZP * t * 0.17 + 1)); } return b; }), 0.5),
  grillen: () => normal(schleife(4, (d) => { const b = buf(d); for (let i = 0; i < b.length; i++) { const t = i / SR; const a = max(0, sin(ZP * 21 * t)) * (sin(ZP * 0.75 * t) > -0.1 ? 1 : 0), c = max(0, sin(ZP * 16.5 * t + 1)) * (sin(ZP * 0.5 * t + 2) > 0.1 ? 1 : 0); b[i] = sin(ZP * 4350 * t) * a * a * 0.5 + sin(ZP * 3720 * t) * c * c * 0.4; } return b; }), 0.3),
  wellen: () => normal(schleife(8, (d) => { const b = buf(d), F = new Filter(); for (let i = 0; i < b.length; i++) { const t = i / SR, w = pow(0.5 + 0.5 * sin(ZP * t * 0.25), 2); if (i % 64 === 0) F.stell(500 + 1500 * w, 0.6); b[i] = F.lauf(rau()).bp * (0.18 + 0.82 * w); } return b; }), 0.5),
};
/** Kindliches Fantasie-Geplapper als Ersatz, wenn weder Aufnahme noch deutsche Stimme da ist */
const VOKAL = { a: [980, 1550, 3300], e: [620, 2500, 3400], i: [420, 3000, 3800], o: [600, 1000, 3100], u: [430, 950, 3000], ä: [800, 2100, 3300], ö: [560, 1750, 3000], ü: [420, 2200, 3100] };
export function geplapper(text, saat = 1) {
  const z = saatZufall(saat), silben = (text.toLowerCase().match(/[^aeiouäöü]*[aeiouäöü]+/g) ?? ['a']).slice(0, 13), l = []; const frage = text.includes('?'), ruf = text.includes('!'); let vorher = VOKAL.a;
  silben.forEach((s, i) => { const u = i / max(1, silben.length - 1), v = VOKAL[s.match(/[aeiouäöü]/)[0]], h = 325 + 55 * sin(u * 4 + z() * 2) + (ruf ? 40 : 0) + (frage ? u * u * 170 : -u * 45), d = 0.11 + z() * 0.05 + (i === silben.length - 1 ? 0.09 : 0); if (/[.,!?]/.test(s)) l.push(0.13); else if (/^[ptkbdg]/.test(s)) l.push(0.028); if (/^(s|sch|z|f|ch)/.test(s)) { const k = rauschB(0.055, 4200, 0.8, 'bp', (t) => sin(PI * min(1, t / 0.055))); for (let q = 0; q < k.length; q++) k[q] *= 0.28; l.push(k); } l.push(kehle({ d, f: [0, h * 0.96, 0.4, h * 1.06, 1, h], fo: v.map((f, k) => [0, (vorher[k] + f) / 2, 0.35, f, 1, f]), laut: [0, 0, 0.14, 1, 0.75, 0.85, 1, 0.12], atem: 0.12, q: 5.5, weich: 7, vib: [6, 0.008] })); vorher = v; });
  return normal(kette(l), 0.7);
}

// ---- Instrumente für die Musik ----
export const INSTRUMENTE = {
  kalimba: (f) => normal(misch([[ton(1.8, f, (t) => an(t, 0.002) * exp(-t * 3.2))], [ton(0.5, f * 2.01, (t) => exp(-t * 9)), 0, 0.22], [ton(0.16, f * 5.4, (t) => exp(-t * 34)), 0, 0.16], [rauschB(0.03, 1800, 1, 'bp', (t) => exp(-t * 140)), 0, 0.22]]), 0.8),
  marimba: (f) => normal(misch([[ton(1.0, f, (t) => an(t, 0.002) * exp(-t * 5.5))], [ton(0.3, f * 3.93, (t) => exp(-t * 18)), 0, 0.2], [ton(0.07, f * 9.2, (t) => exp(-t * 70)), 0, 0.1]]), 0.8),
  spieluhr: (f) => normal(misch([[ton(2.6, f, (t) => an(t, 0.002) * exp(-t * 2.1))], [ton(1.2, f * 2.99, (t) => exp(-t * 5)), 0, 0.18], [ton(0.7, f * 5.96, (t) => exp(-t * 9)), 0, 0.08]]), 0.7),
  zupf: (f) => { const N = floor(SR / f), z = new Float32Array(N), b = buf(1.7); for (let i = 0; i < N; i++) z[i] = rau(); for (let r = 0; r < 3; r++) for (let i = 0; i < N; i++) z[i] = (z[i] + z[(i + 1) % N]) / 2; let p = 0; const fr = SR / f - N; let al = 0; for (let i = 0; i < b.length; i++) { const y = z[p], q = z[(p + 1) % N]; const m = (y * (1 - fr * 0.5) + q * (1 + fr * 0.5)) * 0.4975; z[p] = m; b[i] = y * an(i / SR, 0.002) * min(1, (1.7 - i / SR) / 0.3); p = (p + 1) % N; } return normal(b, 0.75); },
  bass: (f) => normal(misch([[ton(1.0, f, (t) => an(t, 0.006) * exp(-t * 3.4), 0.7, 1)], [ton(0.4, f * 2, (t) => an(t, 0.004) * exp(-t * 9)), 0, 0.3]]), 0.85),
  floete: (f) => { const d = 1.6, b = buf(d), F = new Filter().stell(min(9000, f * 2), 2); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; p += (ZP * f * (1 + 0.0055 * sin(ZP * 5.1 * t) * min(1, t * 2.2) - 0.02 * exp(-t * 45))) / SR; b[i] = (sin(p) + 0.22 * sin(2 * p) + 0.07 * sin(3 * p) + F.lauf(rau()).bp * 0.14) * huell(t, d, 0.05, 0.35); } return normal(b, 0.6); },
  flaeche: (f) => { const d = 5, b = buf(d), F = new Filter().stell(min(2200, 500 + f * 2.2), 0.6), v = [0.996, 1, 1.0045], p = [0, 0.3, 0.7]; for (let i = 0; i < b.length; i++) { const t = i / SR; let s = 0; for (let k = 0; k < 3; k++) { p[k] = (p[k] + (f * v[k]) / SR) % 1; s += 2 * abs(2 * p[k] - 1) - 1 + 0.35 * (2 * p[k] - 1); } b[i] = F.lauf(s).tp * huell(t, d, 1.1, 1.6); } return normal(b, 0.5); },
  horn: (f) => { const d = 1.5, b = buf(d), F = new Filter(); let p = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; p = (p + (f * (1 + 0.004 * sin(ZP * 4.6 * t) * min(1, t * 2))) / SR) % 1; if (i % 32 === 0) F.stell(f * (1.4 + 2.4 * min(1, t * 7) * exp(-t * 0.8)), 0.8); b[i] = F.lauf(2 * p - 1).tp * huell(t, d, 0.06, 0.4); } return normal(b, 0.6); },
};
export const SCHLAGWERK = {
  trommel: () => normal(misch([[ton(0.5, [0, 118, 0.2, 74, 1, 66], (t) => an(t, 0.003) * exp(-t * 9))], [rauschB(0.08, 700, 0.8, 'bp', (t) => exp(-t * 50)), 0, 0.3]]), 0.8),
  rahmen: () => normal(misch([[ton(0.25, [0, 235, 1, 175], (t) => an(t, 0.002) * exp(-t * 18))], [rauschB(0.12, 1900, 0.9, 'bp', (t) => exp(-t * 32)), 0, 0.4]]), 0.6),
  rassel: () => normal(rauschB(0.075, 6800, 1.1, 'bp', (t) => an(t, 0.018) * exp(-t * 46)), 0.4),
  holz: () => normal(misch([[ton(0.09, 1040, (t) => an(t, 0.001) * exp(-t * 48))], [ton(0.05, 1660, (t) => exp(-t * 80)), 0, 0.3]]), 0.5),
};
