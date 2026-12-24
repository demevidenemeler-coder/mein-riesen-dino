import * as THREE from 'three';
import { pfuetze, frosch } from '../welt/pfuetze.js';
import { klemme, naehern, mische, winkel, zufall, waehle } from '../mathe.js';
import { hoehe } from '../welt/gelaende.js';
import { wind } from '../welt/pflanzen.js';
import { midi, probe } from '../ton/musik.js';
const v = new THREE.Vector3(), w = new THREE.Vector3(), n = new THREE.Vector3();
// [x, z, Radius] je Größe: drei Pfützen für den Dino, dann eine fürs Kind, dann eine fürs Geschwisterchen
const ORTE = [[[-0.88, 0.66, 0.31], [-0.26, 0.9, 0.36], [0.36, 0.74, 0.28], [1.3, 0.92, 0.27]], [[-1.65, 1.35, 0.62], [-0.38, 1.95, 0.74], [0.8, 1.6, 0.54], [2.1, 1.45, 0.36]], [[-4.3, 4.2, 1.65], [-0.6, 5.2, 2.0], [2.9, 4.6, 1.55], [6.0, 3.5, 0.5], [-7.4, 5.2, 0.95]]];
const LIEDER = [['F5 G5 A5 Bb5 C6 C6', 'D6 D6 D6 D6 C6', 'D6 D6 D6 D6 C6', 'Bb5 Bb5 Bb5 Bb5 A5 A5', 'C6 C6 C6 C6 F5'], ['C6 A5 A5 Bb5 G5 G5', 'F5 G5 A5 Bb5 C6 C6 C6', 'C6 A5 A5 Bb5 G5 G5', 'G5 G5 G5 G5 G5 A5 Bb5', 'F5 A5 C6 C6 F5'], ['F5 G5 A5 F5 F5 G5 A5 F5', 'A5 Bb5 C6 A5 Bb5 C6', 'C6 D6 C6 Bb5 A5 F5', 'C6 D6 C6 Bb5 A5 F5', 'F5 C5 F5 F5 C5 F5']].map((l) => l.map((z) => z.split(' ').map(midi))); // „Alle meine Entchen“, „Hänschen klein“, „Bruder Jakob“: bei jedem Platsch eine Zeile
let LIED = LIEDER[0];
const TROPF = ['#e6f8ff', '#a9ddf3', '#ffffff', '#8fcbe8'];
/** Nach dem Regen stehen Pfützen auf der Wiese: hineinhüpfen! In ihnen wohnt ein Frosch */
export class Pfuetzen {
  constructor(sp) { this.sp = sp; this.l = Array.from({ length: 5 }, (_, i) => { const p = pfuetze(sp.w.himmel, i); sp.szene.add(p.m); return p; }); this.fr = frosch(); this.fr.visible = false; sp.szene.add(this.fr); this.f = { z: 'weg', i: 0, t: 0, quak: 0, tipp: 0, gier: 0, salto: 0 }; this.an = false; this.fuell = this.ziel = 0; this.spielt = false; this.wunsch = -1; this.n = 0; this.rest = 0; this.regen = 0; this.g = -1; }
  get anzahl() { return this.g === 2 && this.sp.zwerg.lebt ? 5 : 4; }
  get da() { return this.an && this.fuell > 0.55 && this.sp.stufeName === 'heim'; }
  /** der Regen füllt sie */
  regnet() { const sp = this.sp, g = (this.g = Math.round(sp.gross.groesse)); this.an = true; this.fuell = 0; this.ziel = 1; this.rest = 130; this.n = 0; this.spielt = false; this.fWeg(); LIED = LIEDER[sp.stand.huepflied % LIEDER.length]; sp.stand.huepflied++; sp.sichern(); ORTE[g].forEach((o, i) => this.l[i].auf(...o)); for (const x of ['platsch', 'spritz', 'quak', 'huepf', 'blubb', 'quieklach', 'boing']) sp.ton.hole(['k', x]); for (const z of LIED) for (const m of z) for (const i of ['spieluhr', 'marimba']) sp.ton.hole(probe(i, m).auftrag); }
  weg() { this.an = false; this.fuell = this.ziel = 0; this.halt(); this.fWeg(); this._zeig(); }
  fWeg() { this.f.z = 'weg'; this.fr.visible = false; }
  /** die Wiese wird verlassen */
  halt() { if (!this.spielt) return; const d = this.sp.gross; this.spielt = false; this.wunsch = -1; d.boden = hoehe; d.hoeheG = d.pos.y = hoehe(d.pos.x, d.pos.z); }
  start() { if (this.g !== Math.round(this.sp.gross.groesse) || this.sp.schnee.soll) this.weg(); }
  _zeig() { const da = this.an && this.sp.stufeName === 'heim'; for (const [i, p] of this.l.entries()) { const f = i < this.anzahl ? this.fuell * (p.schwund ?? 1) : 0; p.m.visible = da && f > 0.02; p.u.fuell.value = f * 0.93; const q = wind.uPfuetze.value[i]; if (p.m.visible) q.set(p.x, p.z, p.r * f * 0.9); else q.z = 0.01; } }
  // ---- Bild für Bild ----
  zeigen(dt) {
    if (!this.an && !this.l[0].m.visible) return; const sp = this.sp, heim = sp.stufeName === 'heim', regnet = sp.wetter.phase === 'regnet'; this.regen = naehern(this.regen, regnet ? 1 : 0, 2, dt);
    if (this.an) { if (!regnet && !this.spielt && (this.rest -= dt) < 0) this.ziel = 0; if (sp.w.himmel.zeit > 1.2 && sp.w.himmel.zeit < 3) this.ziel = 0; this.fuell = this.ziel > this.fuell ? Math.min(this.ziel, this.fuell + dt * 0.12) : Math.max(this.ziel, this.fuell - dt * 0.09); if (this.ziel === 0 && this.fuell <= 0) this.an = false; }
    if (heim && !this.ziel && this.f.z === 'sitzt') this.fGeht(); this._zeig(); for (const p of this.l) { p.u.hell.value = sp.w.himmel.hell; p.u.regen.value = this.regen; } this._frosch(dt, heim);
  }
  /** steht p in einer Pfütze? */
  in(x, z) { if (!this.da) return null; for (let i = 0; i < this.anzahl; i++) { const p = this.l[i], a = (x - p.x) / p.r, b = (z - p.z) / (p.r * 0.86); if (a * a + b * b < (this.fuell * 0.85) ** 2) return p; } return null; }
  tritt(q, s, g) { const p = this.in(q.x, q.z); if (!p) return false; p.ring(q.x, q.z, 0.8); this.sp.ton.spiel('platsch', { laut: 0.22, rate: [1.7, 1.35, 1.05][g], seite: this.sp.seite(q), streu: 0.12 }); this.spritz(8, q.x, p.y, q.z, 0.2 * s, 0.8 * s); return true; }
  spritz(k, x, y, z, r, s) { for (let i = 0; i < k; i++) { const a = zufall(0, 6.283), q = r * zufall(0.5, 1); this.sp.funken.neu(x + Math.cos(a) * q, y + 0.05 * s, z + Math.sin(a) * q * 0.8, { bild: 'tropfen', farbe: TROPF, gr: zufall(0.1, 0.21) * s + 0.012, leben: 1.0, v: [Math.cos(a) * zufall(0.5, 1.9) * s, zufall(1.6, 4.0) * s, Math.sin(a) * zufall(0.4, 1.4) * s], g: 7.5 * s, zieh: 0.25, dreh: 1, landet: hoehe }); } }
  // ---- Antippen ----
  getroffen(ray) {
    if (!this.da) return null; const sp = this.sp, f = sp.finger; if (this.fr.visible && this.f.z !== 'geht') { v.copy(this.fr.position); v.y += 0.45 * this.fr.scale.x; const p = sp.aufBild(v, (this.hp1 ??= {})), r = Math.max(46, (this.fr.scale.x / sp.kamera.p.ab) * 1300 * 0.7); if (p.vorn && Math.hypot(p.x - f.x, p.y - f.y) < r) return 'frosch'; }
    let best = null, be = 1; for (let i = 0; i < 3; i++) { const p = this.l[i]; v.set(p.x, p.y, p.z); const a = sp.aufBild(v, (this.hp1 ??= {})); v.x += p.r; const b = sp.aufBild(v, (this.hp2 ??= {})), rx = Math.max(58, (b.x - a.x) * 1.05), ry = Math.max(40, rx * 0.36), e = ((f.x - a.x) / rx) ** 2 + ((f.y - a.y) / ry) ** 2; if (e < be) { be = e; best = i; } } void ray; return best;
  }
  /** true, wenn der Tipp verbraucht ist */
  tippe(was) {
    const sp = this.sp, h = sp.stufe; if (was === 'frosch') { this.fTipp(); return true; } const p = this.l[was]; p.ring(p.x, p.z, 0.6); if (this.spielt) { this.wunsch = was; return true; } if (h.beschaeftigt) { sp.ton.spiel('plopp', { laut: 0.3, rate: 1.4 }); this.spritz(5, p.x, p.y, p.z, 0.1 * p.r, 0.5 * p.r); return true; } this.wunsch = was; if (h.aufRuecken) h.aufstehen(); this.lauf = sp.abl.starte(this._spiel()); return true;
  }
  kamera() { const sp = this.sp, s = sp.gross.bau.s, k = klemme(sp.gross.groesse / 2); sp.heimKamera({ x: 0.12 * s, y: hoehe(0, 0) + mische(0.72, 1.12, k) * s, z: 0.7 * s, ab: mische(8.4, 10.4, k) * s, hoch: mische(0.27, 0.17, k), tempo: 1.5 }); }
  /** Sprung des Großen nach (x, z) */
  *satz(x, z, gier, T, hoch) {
    const sp = this.sp, d = sp.gross, s = d.bau.s, x0 = d.pos.x, z0 = d.pos.z, g0 = d.gier, y0 = hoehe(x0, z0), y1 = hoehe(x, z); d.v = d.gierV = 0; d.haltung('steht', 8); d.yFeder.v = -1.7; yield 0.16 / Math.max(0.6, d.tempo); d.yFeder.v = 2.6; sp.ton.spiel('huepf', { laut: 0.5, rate: [1.25, 1, 0.7][Math.round(d.groesse)] }); let y = y0; const eb = () => y; d.boden = eb;
    yield* sp.abl.gleite(T, (u) => { const e = u; d.pos.x = mische(x0, x, e); d.pos.z = mische(z0, z, e); y = mische(y0, y1, e) + 4 * u * (1 - u) * hoch; d.pos.y = d.hoeheG = y; d.gier = g0 + winkel(gier - g0) * klemme(u * 1.6); for (const f of d.fuss) { d._neutral(f, f.p); f.t = 1; f.heb = 0; f.korr = f.akt = false; } d.neigung = -0.16 * Math.cos(u * 3.14); }); d.neigung = 0; d.boden = hoehe; d.yFeder.v = -2.4; void s;
  }
  /** Bauchplatscher: Wasserkrone, Ringe, eine Zeile vom Lied */
  platsch(i, st = 1) {
    const sp = this.sp, d = sp.gross, g = this.g, s = d.bau.s, p = this.l[i], P = d.pflege; p.ring(p.x, p.z, 1.3); p.ring(p.x + 0.2 * p.r, p.z, 0.9); p.schwund = Math.max(0.72, (p.schwund ?? 1) - 0.05); this.spritz(Math.round(64 * st), p.x, p.y, p.z, 0.75 * p.r, [1.0, 1.0, 0.92][g] * s * st); for (let k = 0; k < 16; k++) { const a = k * 0.393, c = Math.cos(a), b = Math.sin(a); sp.funken.neu(p.x + c * p.r * 0.7, p.y + 0.12 * s, p.z + b * p.r * 0.6, { bild: 'staub', farbe: ['#ffffff', '#e4f6ff'], gr: 0.42 * s, leben: 0.65, v: [c * 1.5 * s, 1.7 * s, b * 1.0 * s], streu: 0.25 * s, zieh: 2.2, g: 2.5 * s, wachs: 1.1, a: 0.7 }); }
    sp.ton.spiel('platsch', { laut: 0.75, rate: [1.3, 1, 0.72][g], hall: 0.2, seite: sp.seite(d.pos) }); sp.ton.spiel('spritz', { laut: 0.4, rate: [1.25, 1, 0.8][g], verz: 0.06 }); sp.ui.nass([9, 14, 22][g] * st); if (g) sp.kamera.schuettel([0, 0.25, 0.6][g] * st);
    for (let k = 0; k < d.NP; k++) { d.hautPunkt(k, v, n); const t = klemme(1 - (v.y - d.hoeheG) / (1.5 * s)); P[2 * k + 1] = Math.min(0.9, P[2 * k + 1] + 0.5 * t); } d.pflegeZeigen(); const z = LIED[this.n % LIED.length]; z.forEach((m, k) => { for (const [ins, l] of [['spieluhr', 0.42], ['marimba', 0.3]]) { const q = probe(ins, m); sp.ton.spiel(q.auftrag, { laut: l, rate: q.rate, hall: 0.3, streu: 0, verz: 0.12 + k * 0.23 }); } });
  }
  kindHuepft(k = 3) { const sp = this.sp, p = this.l[3], o = sp.kind.objekt.position, self = this; sp.kind.huepf(k); if (Math.hypot(o.x - p.x, o.z - p.z) > p.r * 0.7) return; sp.abl.starte((function* () { for (let i = 0; i < k; i++) { yield 0.42; p.ring(p.x, p.z, 0.8); self.spritz(12, p.x, p.y, p.z, 0.2, 0.62); sp.ton.spiel('platsch', { laut: 0.28, rate: 1.7 + 0.1 * i }); } })()); }
  kleinHuepft() { // das Geschwisterchen hat seine eigene Pfütze
    const sp = this.sp, Z = sp.zwerg, p = this.l[4], self = this; if (this.anzahl < 5 || Z.modus !== 'heim' || Z.beim) return; Z.mach((function* () {
      Z.beim = true; const d = Z.d; d.wedeln = 1; Z.laut('freude'); yield* Z.geh(p.x + 1.9, p.z + 0.2, { tempo: 1.6, nah: 0.4 }); for (let i = 0; i < 4 && self.da; i++) { yield* Z.sprung(new THREE.Vector3(p.x, p.y, p.z), 0.5, 1.1, 0.6 + 0.5 * i); Z.frei(); d.yFeder.v = -2; p.ring(p.x, p.z, 1.2); self.spritz(20, p.x, p.y, p.z, 0.5, 1.15); sp.ton.spiel('platsch', { laut: 0.4, rate: 1.35, seite: sp.seite(d.pos) }); if (i % 2 === 0) Z.laut('lach'); yield 0.35; if (self.alle) { yield () => !self.alle; } } if (sp.redetNoch < 0) sp.sag('pfuetze_klein'); yield* Z.schuettle();
    })());
  }
  *_spiel() {
    const sp = this.sp, h = sp.stufe, d = sp.gross, g = this.g, s = d.bau.s, self = this, T = [0.5, 0.6, 0.82][g], H = [0.7, 0.62, 0.5][g] * s; this.spielt = true; h.beschaeftigt = true; h.schauZiel = 'du'; sp.ui.hand(null); this.kamera(); sp.kind.haltung('jubelt'); d.schau(sp.kamera.c.position, 0.6); h.getan('pfuetze'); let letzter = -1, kindDa = false; this.rest = Math.max(this.rest, 45);
    const kx = sp.kind.objekt.position.x, kz = sp.kind.objekt.position.z, kindHin = () => { if (kindDa) return; kindDa = true; const p = self.l[3]; sp.abl.starte((function* () { yield* sp.kindGeht(p.x, p.z, -0.5, 2.2); self.kindHuepft(4); yield 1.7; sp.kind.haltung('jubelt'); })()); };
    while (true) {
      const i = this.wunsch; this.wunsch = -1; const p = this.l[i]; h.beschaeftigt = true; d.haltung('steht', 6); if (this.f.z === 'sitzt' && this.f.i === i) this.fHuepf((i + 1) % 3, 1.6); const ab = Math.hypot(p.x - d.pos.x, p.z - d.pos.z), nochmal = i === letzter, gier = nochmal ? d.gier + (this.n & 1 ? 0.5 : -0.5) : klemme((p.x - d.pos.x) * 0.5, -0.55, 0.75); d.schau(v.set(p.x, p.y, p.z), 0.8); yield* this.satz(p.x, p.z - 0.12 * s, gier, nochmal ? T * 1.05 : T * mische(0.9, 1.25, klemme(ab / (3 * s))), H * (nochmal ? 1.35 : 1)); this.platsch(i); this.n++; letzter = i; this.rest = Math.max(this.rest, 45);
      d.schau(sp.kamera.c.position, 1); h.schauT = 2; h.schauZiel = 'du'; if (this.n === 1) sp.sag('pfuetze_platsch', { unterbrich: true }); else if (this.n === 3) sp.sag('pfuetze_noch'); yield 0.3; sp.ton.dino(this.n % 2 ? 'lach' : 'freude', g); d.tu(this.n % 2 || g === 2 ? 'kichern' : 'freuen'); d.wedeln = 1;
      if (this.n === 1) { sp.kind.huepf(2); } if (this.n === 2) { this.fKommt((i + 1) % 3); kindHin(); this.kleinHuepft(); } if (this.n > 2 && kindDa && this.n % 2 === 0) this.kindHuepft(2);
      if (this.n >= LIED.length) { yield 1.1; yield* this._finale(i); break; }
      let t = 0; yield () => this.wunsch >= 0 || (t += sp.dt) > 7 || (t > 0.8 && h.danach); if (this.wunsch < 0) break; h.beschaeftigt = true;
    }
    this.wunsch = -1; if (this.f.z === 'kopf') this.fHuepf(waehle([0, 1, 2]), 1.2); d.haltung('steht', 6); yield* this.satz(0, 0, 0.42, T * 1.2, H); this.staub(); d.tut?.('schuetteln') || (yield* sp.wetter.schuettel()); if (Math.hypot(sp.kind.objekt.position.x - kx, sp.kind.objekt.position.z - kz) > 0.1) sp.abl.starte(sp.kindGeht(kx, kz, -0.62, 1.8)); sp.kind.haltung('steht'); this.spielt = false; this.n = 0; h.beschaeftigt = false; h.schauT = 1; sp.heimKamera({ tempo: 1 });
  }
  staub() { const sp = this.sp, d = sp.gross, s = d.bau.s; sp.ton.spiel('schritt' + this.g, { laut: 0.5 }); sp.funken.stoss(8, d.pos.x, d.pos.y + 0.1 * s, d.pos.z, { bild: 'tropfen', farbe: TROPF, gr: 0.09 * s, leben: 0.7, v: [0, 1.2 * s, 0], streu: 1.2 * s, g: 6 * s }, 0.3 * s); }
  /** alle springen gleichzeitig */
  *_finale(i) {
    const sp = this.sp, d = sp.gross, g = this.g, s = d.bau.s, p = this.l[i], self = this; this.alle = true; yield Math.max(0.9, sp.sag('pfuetze_alle', { unterbrich: true }) - 0.2); for (const k of [0, 1, 2]) { sp.ton.spiel('klopf', { laut: 0.35, rate: 1 + 0.15 * k }); d.yFeder.v = -1; yield 0.28; } sp.kind.haltung('jubelt'); sp.kind.huepf(1); if (this.anzahl > 4 && sp.zwerg.modus === 'heim') { sp.zwerg.d.yFeder.v = 4; sp.zwerg.laut('freude'); } yield* this.satz(p.x, p.z - 0.12 * s, d.gier + 6.2832 * (g < 2 ? 1 : 0) || 0, [0.75, 0.85, 1.05][g], [1.15, 1.0, 0.85][g] * s);
    d.gier = winkel(d.gier); this.n = 4; this.platsch(i, 1.35); this.n = 5; const s2 = [0.9, 1, 0.75][g] * s; for (let k = 0; k < this.anzahl; k++) if (k !== i) { const q = this.l[k]; q.ring(q.x, q.z, 1.3); this.spritz(k < 3 ? 13 : 10, q.x, q.y, q.z, 0.6 * q.r, k < 3 ? s2 : 0.7); } sp.ui.nass(26); sp.ton.spiel('fanfare', { laut: 0.3, verz: 0.2 }); if (this.f.z === 'sitzt') this.fKopf(); this.alle = false; v.set(p.x, p.y + 1.3 * s, p.z); sp.sterne(14, v, 0.16 * s + 0.04); yield 0.9; sp.sag('pfuetze_nass', { unterbrich: true }); d.tu('kichern'); sp.ton.dino('lach', g); sp.herzen(3); yield 2.6; void self;
  }
  // ---- Frosch ----
  get fGr() { return [0.2, 0.32, 0.72][Math.max(0, this.g)]; }
  _fOrt(i, o) { const p = this.l[i]; return o.set(p.x + (i === 1 ? 0.5 : -0.42) * p.r, p.y + 0.02, p.z + 0.38 * p.r); }
  fKommt(i) { const f = this.f, sp = this.sp; if (f.z !== 'weg') return; f.i = i; f.z = 'springt'; f.t = 0; f.d = 0.7; f.hoch = 1.6; this._fOrt(i, (f.nach ??= new THREE.Vector3())); (f.von ??= new THREE.Vector3()).copy(f.nach); f.von.y -= this.fGr; f.salto = 1; this.fr.visible = true; const p = this.l[i]; p.ring(f.nach.x, f.nach.z, 1); this.spritz(14, f.nach.x, p.y, f.nach.z, 0.3 * this.fGr, 1.4 * this.fGr); sp.ton.spiel('blubb', { laut: 0.5 }); const self = this; sp.abl.starte((function* () { yield 0.8; self.fQuak(); sp.gross.schau(self.fr.position, 1); if (sp.stufe) sp.stufe.schauT = 1; yield 0.2; sp.sag('frosch_da'); })()); }
  fHuepf(i, hoch = 1.4) { const f = this.f; f.i = i; f.z = 'springt'; f.t = 0; f.von.copy(this.fr.position); this._fOrt(i, f.nach); f.d = klemme(0.4 + f.von.distanceTo(f.nach) / (9 * this.fGr + 1), 0.45, 0.85); f.hoch = hoch; f.salto = Math.random() < 0.4 ? 1 : 0; this.sp.ton.spiel('boing', { laut: 0.3, rate: [1.6, 1.4, 1.15][this.g], seite: this.sp.seite(this.fr.position) }); }
  fKopf() { const f = this.f; f.z = 'zumKopf'; f.t = 0; f.d = 0.75; f.von.copy(this.fr.position); f.hoch = 1.6; f.salto = 1; f.kT = 0; this.sp.ton.spiel('boing', { laut: 0.35, rate: 1.2 }); }
  fGeht() { const f = this.f; f.z = 'geht'; f.t = 0; f.kT = 0; }
  fQuak(laut = 0.45) { const f = this.f; f.quak = 1; this.sp.ton.spiel('quak', { laut, rate: [1.5, 1.25, 0.95][Math.max(0, this.g)] * zufall(0.95, 1.08), seite: this.sp.seite(this.fr.position) }); }
  fTipp() { const f = this.f, sp = this.sp; if (f.z !== 'sitzt' && f.z !== 'kopf') return; f.tipp++; this.fQuak(0.55); sp.funken.stoss(4, this.fr.position.x, this.fr.position.y + this.fGr, this.fr.position.z, { bild: 'note', farbe: ['#5ccf6a', '#ffd23a', '#ff8fb0'], gr: 0.4 * this.fGr, leben: 1.2, v: [0, 1.6 * this.fGr, 0], streu: 1.2 * this.fGr, zieh: 0.8 }); sp.gross.schau(this.fr.position, 1); if (sp.stufe) sp.stufe.schauT = 1.2; if (f.z === 'kopf') { this.fHuepf(waehle([0, 1, 2]), 1.8); return; } if (f.tipp % 3 === 2 && !sp.stufe.aufRuecken) this.fKopf(); else this.fHuepf((f.i + 1 + (f.tipp & 1)) % 3); }
  _kopfOrt(o) { const d = this.sp.gross; return d.kopfHalter.localToWorld(o.set(0, this.sp.hut.auf && this.sp.hut.auf !== 'brille' ? 0.86 : 0.47, 0.12)); }
  _frosch(dt, heim) {
    const f = this.f, o = this.fr, U = o.userData, sp = this.sp, G = this.fGr; if (f.z === 'weg') return; o.visible = heim; if (!heim) { if (f.z !== 'sitzt') { f.z = 'sitzt'; this._fOrt(f.i, o.position); } return; } f.t += dt; let streck = 0, hock = 0, y = 0;
    const flug = (nach) => { const u = Math.min(1, f.t / f.d); o.position.lerpVectors(f.von, nach, u); y = 4 * u * (1 - u) * f.hoch * G; if (u < 1) o.position.y += y + (f.z === 'zumKopf' ? 4 * u * (1 - u) * 0.3 * sp.gross.bau.s : 0); const dx = nach.x - f.von.x, dz = nach.z - f.von.z; if (Math.hypot(dx, dz) > 0.2 * G) f.gierZ = Math.atan2(dx, dz); streck = Math.sin(Math.min(1, u * 1.15) * 3.14); U.k.rotation.x = f.salto ? -6.2832 * klemme((u - 0.12) / 0.75) : -0.5 * Math.cos(u * 3.14); return u >= 1; };
    if (f.z === 'springt') { if (flug(f.nach)) { f.z = 'sitzt'; f.t = 0; U.k.rotation.x = 0; f.wart = zufall(3, 6); const p = this.l[f.i]; p.ring(o.position.x, o.position.z, 0.9); if (this.ziel) this.spritz(9, o.position.x, p.y, o.position.z, 0.3 * G, 1.2 * G); sp.ton.spiel('platsch', { laut: 0.2, rate: 1.9, seite: sp.seite(o.position) }); f.gierZ = klemme(-o.position.x * 0.12, -0.5, 0.5) + 0.1; f.druck = 1; } }
    else if (f.z === 'zumKopf') { if (flug(this._kopfOrt(w))) { f.z = 'kopf'; f.t = 0; U.k.rotation.x = 0; f.druck = 1; sp.gross.yFeder.v = -0.8; sp.gross.tu('staunen'); sp.ton.dino('frage', this.g); if (sp.redetNoch < 0) sp.sag('frosch_kopf'); f.wart = 0.7; } }
    else if (f.z === 'kopf') { this._kopfOrt(o.position); f.gierZ = 0.15 + 0.3 * Math.sin(f.t * 0.7); if ((f.wart -= dt) < 0) { f.wart = 1.6; this.fQuak(0.4); if (f.t > 1) sp.gross.tu('blinzeln'); } if (f.t > 6) this.fHuepf(waehle([0, 1, 2]), 1.6); }
    else if (f.z === 'sitzt') { if ((f.wart = (f.wart ?? 3) - dt) < 0) { f.wart = zufall(4, 8); this.fQuak(0.22); } }
    else if (f.z === 'geht') { if ((f.kT -= dt) < 0) { f.kT = 0.62; f.von.copy(o.position); f.nach.set(o.position.x + 2.6 * G * (o.position.x > 0 ? 1 : -1), 0, o.position.z + 0.6 * G); f.nach.y = hoehe(f.nach.x, f.nach.z); f.t = 0; f.d = 0.42; f.hoch = 1.0; f.salto = 0; sp.ton.spiel('huepf', { laut: 0.12, rate: 1.8 }); } flug(f.nach); if (Math.abs(o.position.x) > 4.6 * sp.gross.bau.s + 1) { this.fWeg(); return; } }
    f.gier += winkel((f.gierZ ?? 0) - f.gier) * (1 - Math.exp(-9 * dt)); o.rotation.set(0, f.gier, 0); f.druck = naehern(f.druck ?? 0, 0, 9, dt); hock = f.druck * 0.3; f.quak = naehern(f.quak, 0, 4.5, dt); const at = 0.03 * Math.sin(sp.t * 5); o.scale.setScalar(G); U.k.scale.set(1 + hock * 0.5 - streck * 0.1, 1 - hock + at * 0.4 + streck * 0.1, 1 + streck * 0.12); U.kehle.scale.setScalar(0.45 + at + 1.15 * f.quak); U.hinten.rotation.x = 1.25 * streck; U.hinten.position.z = -0.2 - 0.25 * streck; const bl = (sp.t % 3.7) < 0.13 ? 1.03 : 0.6; U.lid.scale.setScalar(naehern(U.lid.scale.x, bl, 34, dt));
  }
  // ---- Hinweis ----
  zeig() { const sp = this.sp; this.kamera(); sp.ui.hand((t) => { const p = this.l[1]; if (!this.da || this.spielt) return null; const a = sp.aufBild(v.set(p.x, p.y, p.z), (this.hp ??= {})); a.druck = klemme(Math.sin(t * 5) * 1.5); return a; }, 6); const self = this; sp.abl.starte((function* () { yield 7; if (!self.spielt && !sp.stufe.beschaeftigt && !sp.wetter.dran) sp.heimKamera({ tempo: 0.8 }); })()); }
  hinweis(k) { if (!this.da || this.spielt || this.sp.wetter.dran || k % 3 !== 0) return false; this.sp.sag('pfuetze_hinweis'); this.zeig(); return true; }
}
