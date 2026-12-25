import * as THREE from 'three';
import { RF } from '../dino/dino.js';
import { klemme, naehern, mische, weich, zufall, winkel } from '../mathe.js';
import { hoehe } from '../welt/gelaende.js';
import { flocken } from '../welt/schnee.js';
import { KUGELN, SchneeDino, kugelNetz, wurfNetz, moehre } from '../welt/schneedino.js';
import { muetze, schal } from '../welt/huete.js';
const v = new THREE.Vector3(), w = new THREE.Vector3(), n = new THREE.Vector3(), achse = new THREE.Vector3(), q = new THREE.Quaternion();
const PULVER = ['#ffffff', '#f2f8ff', '#dcebfb'];
/** Schneetag: Flocken, Schneekugeln rollen, daraus einen Schnee-Dino bauen, Schneebälle werfen */
export class Schnee {
  constructor(sp) {
    this.sp = sp; this.da = 0; this.soll = 0; this.fl = flocken(); sp.szene.add(this.fl); this.dicht = 0; this.dichtZ = 0; this.phase = 'aus'; this.nr = 0; this.flaum = 0; this.flaumK = 0;
    const o = (this.kugel = { o: kugelNetz(), p: null, r: 0.1, v: new THREE.Vector3(), z: 'weg', hell: 0 }); o.p = o.o.position; o.o.visible = false; sp.szene.add(o.o);
    this.sd = new SchneeDino(); sp.szene.add(this.sd.objekt); this.baelle = Array.from({ length: 5 }, () => { const m = wurfNetz(); m.visible = false; sp.szene.add(m); return { o: m, an: false, von: new THREE.Vector3(), zu: new THREE.Vector3(), t: 0, d: 1 }; });
    this.moe = moehre(); this.moe.visible = false; sp.szene.add(this.moe); this.kleider = []; this._kleider(); this.klN = 0; this.kx = this.kz = 0; this.kWeg = 0; this.kSeite = 1; this.still = 0; this.wurfNr = 0; this.treffer = 0; this.ziel = new THREE.Vector3(); this.rollT = 0; this.spurW = 0; this.hx = [0, 0];
  }
  /** Mütze und Schal für Kind, Geschwisterchen und den Großen */
  _kleider() {
    const k = this.sp.kind.k, kl = (eltern, o, gr = 1) => { const g = new THREE.Group(); g.add(o); g.visible = false; eltern.add(g); this.kleider.push({ g, x: 0, v: 0, gr }); return g; };
    const m = muetze('#e8483f', '#fff4dc'); m.position.set(0, 0.226, -0.022); m.rotation.x = -0.26; m.scale.setScalar(0.9); kl(k.kopf, m); const s = schal(0.078, 0.03, '#e8483f', '#fff4dc'); s.position.set(0, 0.152, 0.006); kl(k.brust, s);
    const h = this.sp.gross.g('hals1'), gs = schal(0.235, 0.075, '#2f9aa0', '#fff4dc', 0.85); this.halsRuhe = [0, 0.27, 0.215]; gs.position.set(...this.halsRuhe); gs.rotation.x = 0.62; this.grSchal = gs; kl(h, gs);
  }
  _zwergMuetze() { if (this.zm || !this.sp.zwerg.d) return; const g = new THREE.Group(), i = muetze('#ffb13d', '#fff4dc'); i.position.set(0, 0.475, 0.07); i.rotation.set(-0.16, 0, 0.1); g.add(i); g.visible = false; this.sp.zwerg.d.kopfHalter.add(g); this.zm = g; this.kleider.push({ g, x: 0, v: 0, gr: 1 }); }
  get liegt() { return this.soll > 0 && this.da > 0.5; }
  get s() { return this.sp.gross.bau.s; }
  get U() { return 0.5 * this.s + 0.2; }
  get spielt() { return this.sp.stufeName === 'heim' && this.liegt && this.phase !== 'aus'; }
  /** hier entsteht der Schnee-Dino: [x, z, Blickrichtung] */
  bauplatz() { const g = Math.round(this.sp.gross.groesse); return [[-0.98, 0.36, 0.42], [3.3, 1.2, -0.42], [7.1 * RF, 2.3 * RF, -0.4]][g]; }
  /** Grenzen zum Rollen für Radius r: [xMin, xMax, zMin, zMax] */
  feld(r) { const s = this.s, g = Math.round(this.sp.gross.groesse); return [-1.95 * s, (g === 2 ? 2.4 : 2.0) * s, this.sp.platz().kind[1] + 0.2 + r, Math.max(2.15 * s, this.sp.platz().kind[1] + 0.35 + r)]; }
  // ---- Wetterlage ----
  beginne() { this.sp.pfuetzen.weg(); this.soll = 1; this.dichtZ = 1; this.sd.nochmal(); this.nr = 0; this.phase = 'schneit'; this.klN = 0; this._zwergMuetze(); this.sp.stufen.heim.ball.weg(); this.sp.buddel.weg(); this.sp.mal.an = this.sp.bahn.an = this.sp.beet.an = this.sp.feier.an = this.sp.ofen.an = this.sp.auto.an = this.sp.muschel.an = false; this.sp.ton.hole(['l', 'schnee']); this.flaumZ = 0.85; }
  anziehen() { this.klN = 1; const k = this.sp.kind.objekt.position; v.set(k.x, k.y + 1.15, k.z); this.sp.sterne(8, v, 0.1, { g: 0 }); this.sp.ton.spiel('plopp', { laut: 0.5, rate: 1.2 }); this.sp.ton.spiel('funkeln', { laut: 0.25 }); }
  /** nach dem Schneien: die erste Kugel ploppt aus dem Boden */
  los() { this.sp.ton.schleife('schnee', 0); this.dichtZ = 0.2; this.phase = 'rollt'; this.sp.rodel.start(); this.sp.rodel.wackel = 1; this.sp.ton.spiel('bimmel', { laut: 0.35 }); this.neueKugel(); this.sp.ton.musik.spiele('winter'); }
  /** Schnee schmilzt; mampf: der Große bekommt die Möhre */
  taue(mampf = true) {
    if (this.soll === 0) return; const sp = this.sp, self = this, hatte = this.sd.n >= 6; this.soll = 0; sp.rodel.an = false; this.dichtZ = 0; this.flaumZ = 0; this.klN = 0; this.phase = 'taut'; this.kugelWeg(); sp.ton.schleife('schnee', 0); if (sp.ton.musik.name === 'winter') sp.ton.musik.spiele('wiese');
    if (!this.sd.objekt.visible) return; this.sd.wach = false; sp.abl.starte((function* () { yield 1.6; if (hatte && mampf && sp.stufeName === 'heim') self.moehreWeg(); yield* sp.abl.gleite(4, (u) => (self.sd.taut = u * u * (3 - 2 * u))); self.sd.nochmal(); self.phase = 'aus'; })());
  }
  moehreWeg() { // die Möhre springt aus der Pfütze ins Maul
    const sp = this.sp, d = sp.dino, o = this.moe, s = this.s, self = this; this.sd.kopf.getWorldPosition(v); const von = v.clone(); o.visible = true; sp.ton.spiel('wurf', { laut: 0.5 }); sp.abl.starte((function* () { let schn = false; yield* sp.abl.gleite(1.15, (u) => { d.maulPunkt(w); o.position.lerpVectors(von, w, u); o.position.y += 4 * u * (1 - u) * 1.1 * s; o.rotation.set(u * 9, 0, u * 5); o.scale.setScalar(mische(0.42 * self.U, 0.34 * s * d.bau.ko, u)); d.schau(o.position, 1); d.mundHalt = 0.6 * weich(0.3, 0.75, u); if (!schn && u > 0.7) { schn = true; d.tu('schnappen'); } });
      o.visible = false; d.mundHalt = 0; sp.ton.spiel('schnapp', { laut: 0.7 }); sp.ton.spiel('knack', { laut: 0.4, rate: 1.3 }); sp.funken.stoss(12, w.x, w.y, w.z, { bild: 'kruemel', farbe: ['#ff8a2a', '#ffa550', '#59b04a'], gr: 0.09 * s, leben: 0.8, v: [0, 0.9 * s, 0.4 * s], streu: 1.0 * s, g: 5 * s, dreh: 7 }, 0.05 * s); d.tu('kauen'); sp.ton.spiel('schmatz', { laut: 0.6 }); sp.sag('schnee_moehre'); yield 1.3; sp.herzen(3); })());
  }
  /** alles sofort weg (neues Spiel) */
  aus() { this.sp.rodel?.weg(); this.soll = this.da = this.dicht = this.dichtZ = 0; this.flaum = this.flaumK = this.flaumZ = 0; this.klN = 0; this.kugelWeg(true); this.sd.nochmal(); this.moe.visible = false; this.phase = 'aus'; for (const b of this.baelle) { b.an = false; b.o.visible = false; } this.sp.w.winter(0); }
  /** Stufenwechsel */
  stufe(name) { this.kugelWeg(true); this.moe.visible = false; this.halte = false; for (const b of this.baelle) { b.an = false; b.o.visible = false; } this.sp.ton.schleife('schnee', 0); if (this.soll === 0) { if (this.phase === 'taut') { this.sd.nochmal(); this.phase = 'aus'; } return; } this.sp.wetter.warte = Math.max(this.sp.wetter.warte, 150); if (this.phase === 'schneit') { this.phase = 'rollt'; this.dichtZ = 0.2; this.klN = 1; } if (this.phase === 'fertigen') { while (this.sd.n < 7) { this.sd.zeig(); } this.sd.wach = true; this.phase = 'fertig'; } this.platzNeu(); if (name === 'heim') { this.kugelT = 1.2; if (this.sp.ton.musik.name === 'wiese') this.sp.ton.musik.spiele('winter'); } }
  platzNeu() { const [x, z, g] = this.bauplatz(), o = this.sd.objekt; o.position.set(x, hoehe(x, z) - 0.03 * this.U, z); o.rotation.set(0, g, 0); o.scale.setScalar(this.U); }
  // ---- Kugel ----
  R(i = Math.min(this.nr, 2)) { return KUGELN[i][3] * this.U; }
  neueKugel() { if (!this.spielt) return; const k = this.kugel, sp = this.sp; k.r = k.r0 = 0.42 * this.R(0); k.weg = 0; const f = this.feld(k.r), g = Math.round(sp.gross.groesse), x = g === 0 ? mische(f[0], f[1], 0.62) : mische(f[0], f[1], sp.zwerg.lebt ? (sp.zwerg.d.pos.x < 0.6 ? 0.6 : 0.2) : zufall(0.2, 0.36)), z = mische(f[2], f[3], 0.55); k.p.set(x, hoehe(x, z) + k.r, z); k.v.set(0, 0, 0); k.z = 'frei'; k.da = 0; k.daV = 5; k.o.visible = true; this.still = 0; this.platzNeu(); sp.ton.spiel('plopp', { laut: 0.45, rate: 0.9 }); this.pulver(8, k.p, k.r); }
  kugelWeg(hart) { const k = this.kugel; k.z = 'weg'; this.halte = false; this.kugelT = 0; if (hart) { k.da = 0; k.o.visible = false; } }
  pulver(z, p, r, o = {}) { this.sp.funken.stoss(z, p.x, p.y, p.z, { bild: 'staub', farbe: PULVER, gr: 0.55 * r, leben: 0.75, v: [0, 1.4 * r, 0], streu: 2.6 * r, g: 3 * r, zieh: 2, wachs: 0.9, a: 0.75, ...o }, 0.4 * r); }
  brocken(z, p, r, st = 1) { this.sp.funken.stoss(z, p.x, p.y, p.z, { bild: 'kruemel', farbe: PULVER, gr: 0.34 * r, leben: 0.9, v: [0, 3.2 * r * st, 0], streu: 4.4 * r * st, g: 11 * r, dreh: 6 }, 0.4 * r); }
  amBild(p, r, mind = 46) { const a = this.sp.aufBild(p, (this.hp1 ??= {})), f = this.sp.finger; v.copy(p); v.y += r; const b = this.sp.aufBild(v, (this.hp2 ??= {})); return a.vorn && Math.hypot(a.x - f.x, a.y - f.y) < Math.max(mind, Math.abs(b.y - a.y) * 1.25); }
  sdMitte(o) { const p = this.sd.objekt.position; return o.set(p.x, p.y + [0.8, 1.2, 1.5, 1.4][Math.min(3, this.sd.n)] * this.U, p.z); }
  /** Finger auf Kugel oder Schnee-Dino? */
  runter(f) {
    if (!this.spielt) return false; const k = this.kugel, sp = this.sp; if (this.sd.objekt.visible && this.sd.n >= 3 && this.amBild(this.sdMitte(w), 1.1 * this.U)) { this.tippSd(); return true; }
    if (k.z === 'frei' && this.amBild(k.p, k.r)) { this.halte = true; this.schub = 0; this.still = 0; this.beruehrt = true; k.stauch = 0.12; sp.ton.spiel('knirsch', { laut: 0.4, rate: 1.2 }); this.greifZ(f, this.griff = new THREE.Vector3()); this.griff.sub(k.p); sp.stufe.schauT = 1; return true; } return k.z === 'faehrt' && this.amBild(k.p, k.r);
  }
  greifZ(f, o) { const r = f.ray, y = this.kugel.p.y, t = (y - r.origin.y) / Math.min(-0.015, r.direction.y); o.copy(r.origin).addScaledVector(r.direction, Math.min(t, 90)); return o; }
  zieh() { if (this.halte) this.sp.gross.schau(this.kugel.p, 1); }
  hoch(f) { if (!this.halte) return; this.halte = false; const k = this.kugel; if (k.z !== 'frei') return; if (f.weg < 26) { const F = this.feld(k.r), mx = (F[0] + F[1]) / 2, ri = k.p.x < mx ? 1 : -1, s = this.s; k.v.set(ri * zufall(2.2, 2.9) * this.U, 0, zufall(-1, 1) * this.U); this.sp.ton.spiel('schneeball', { laut: 0.3, rate: 1.2 }); this.pulver(5, k.p, k.r); void s; } else if (k.v.length() > 4 * this.U) k.v.setLength(4 * this.U); }
  /** Kugel fertig gerollt */
  voll() {
    const k = this.kugel, sp = this.sp, self = this; this.halte = false; if (this.phase === 'fertig') { this.kopfball(); return; } k.z = 'faehrt'; const i = this.nr, U = this.U, sdo = this.sd.objekt; sp.ton.spiel('stern', { laut: 0.5, rate: 1 + 0.12 * i }); sp.sterne(9, k.p, 0.2 * U + 0.04); if (sp.kind.akt === null) sp.kind.huepf(2); sp.sag(['schnee_gross_1', 'schnee_gross_2', 'schnee_kopf'][i], { unterbrich: true }); sp.gross.schau(k.p, 1);
    sp.abl.starte((function* () {
      yield 0.35; const [bx, bz] = self.bauplatz(), kz = sp.kind.objekt.position.z, vor = bx > 0 ? Math.max(bz + 1.6 * U, kz + k.r + 0.3) : bz + 1.5 * U, sei = bx > 0 ? bx - 0.5 * U : bx + 0.35 * U; for (const [x, z] of [[mische(k.p.x, sei, 0.5), vor], [sei, vor]]) { let t = 0; while (t < 6) { const dx = x - k.p.x, dz = z - k.p.z, e = Math.hypot(dx, dz); if (e < 0.25 * U) break; const T = 4.2 * U; k.v.x = naehern(k.v.x, (dx / e) * T, 6, sp.dt); k.v.z = naehern(k.v.z, (dz / e) * T, 6, sp.dt); t += sp.dt; yield 0; } }
      const von = k.p.clone(), K = KUGELN[i], zu = v.set(K[0], K[1], K[2]).multiplyScalar(U).applyAxisAngle(w.set(0, 1, 0), sdo.rotation.y).add(sdo.position).clone(); k.z = 'springt'; sp.ton.spiel('huepf', { laut: 0.5, rate: 0.9 - 0.05 * i }); sp.gross.schau(zu, 1); yield* sp.abl.gleite(0.55, (u) => { k.p.lerpVectors(von, zu, u); k.p.y += 4 * u * (1 - u) * (0.75 + 0.3 * i) * U; achse.set(1, 0, 0.3).normalize(); k.o.quaternion.premultiply(q.setFromAxisAngle(achse, sp.dt * 9)); });
      k.z = 'weg'; k.o.visible = false; k.da = 0; self.sd.zeig(true); sp.ton.spiel('schneeball', { laut: 0.8, rate: 0.8 + 0.12 * i }); self.pulver(12, zu, K[3] * U); if (Math.round(sp.gross.groesse) === 2) sp.kamera.schuettel(0.15); sp.gross.yFeder.v = 0.8; self.nr++; if (sp.zwerg.lebt) sp.zwerg.d.tu('freuen');
      if (self.nr < 3) { yield 0.9; if (self.nr === 1 && sp.redetNoch < 0) sp.sag('schnee_noch'); yield 0.5; self.neueKugel(); } else yield* self.schmuecken();
    })());
  }
  /** vier Tipps: Füße und Schwanz, Gesicht, Möhren, Mütze und Schal */
  *schmuecken() { const sp = this.sp; this.phase = 'fertigen'; this.warteT = 0; yield 0.8; sp.sag('schnee_tipp'); this.zeigSd(); while (this.sd.n < 7) { const m = this.sd.n; this.warteT = 0; yield () => this.sd.n !== m || (this.warteT += sp.dt) > 9; if (this.sd.n === m) this.naechstesTeil(); yield 0.15; } yield 0.7; yield* this.lebt(); }
  naechstesTeil() { const sp = this.sp, i = this.sd.n; if (!this.sd.zeig()) return; sp.ui.hand(null); const U = this.U, p = this.sdMitte(w).clone(); sp.ton.spiel(i === 3 ? 'schneeball' : 'plopp', { laut: 0.6, rate: 0.85 + 0.12 * (i - 3) }); sp.ton.spiel('stern', { laut: 0.35, rate: [1, 1.125, 1.25, 1.5][i - 3], streu: 0 }); sp.sterne(8, p, 0.2 * U + 0.03, { streu: 2.4 * U }); this.pulver(6, p, 0.5 * U); if (sp.kind.akt === null) sp.kind.huepf(1); if (i === 5 && sp.redetNoch < 0) sp.sag('schnee_schmuck'); }
  *lebt() {
    const sp = this.sp, d = sp.gross, h = sp.stufe, U = this.U; yield () => !h.beschaeftigt; h.beschaeftigt = true; sp.kind.haltung('jubelt'); sp.ton.spiel('glocke', { laut: 0.4 }); sp.sag('schnee_fertig', { unterbrich: true }); this.sdMitte(w); sp.sterne(18, w, 0.24 * U + 0.03, { streu: 3.4 * U, g: 0 }); yield 1.9; this.sd.winke(3.2); sp.ton.spiel('zauber', { laut: 0.5 }); sp.kind.haltung('staunt'); d.schau(this.sd.kopf.getWorldPosition(n), 1); h.schauT = 5; h.schauZiel = null; d.tu('staunen'); sp.ton.dino('frage', d.groesse); for (let i = 0; i < 6; i++) { yield 0.42; sp.ton.spiel('knirsch', { laut: 0.35, rate: 1.3 }); this.sdMitte(w); w.y = this.sd.objekt.position.y + 0.1 * U; this.pulver(4, w, 0.6 * U); if (i === 1) sp.sag('schnee_lebt', { unterbrich: true }); if (i === 3) { d.tu(d.groesse < 1.5 ? 'freuen' : 'nicken'); sp.ton.dino('freude', d.groesse); } } sp.kind.haltung('jubelt'); d.wedeln = 1; h.wedT = 3; yield 1.4; sp.kind.haltung('steht'); h.beschaeftigt = false; this.phase = 'fertig'; yield 2; if (sp.redetNoch < 0) sp.sag('schnee_ball_hinweis'); yield 1.5; this.neueKugel();
  }
  tippSd() { const sp = this.sp; if (this.phase === 'fertigen' && this.sd.n < 7) { this.naechstesTeil(); return; } if (this.phase !== 'fertig') return; const U = this.U; if (this.sd.wink > 0.8) return; this.sd.winke(2.0); sp.ton.spiel('zauber', { laut: 0.35, rate: zufall(0.95, 1.15) }); sp.herzen(2, this.sdMitte(w)); this.pulver(6, this.sdMitte(w), 0.6 * U); sp.gross.schau(w, 1); sp.stufe.schauT = 1.5; if (Math.random() < 0.5 && sp.redetNoch < 0) sp.sag('schnee_winkt'); }
  zeigSd() { const sp = this.sp; sp.ui.hand((t) => { if (this.phase !== 'fertigen') return null; const p = sp.aufBild(this.sdMitte(v), (this.hp ??= {})); p.druck = klemme(Math.sin(t * 5) * 1.5); return p; }, 6); }
  zeigKugel() { const sp = this.sp, k = this.kugel; sp.ui.hand((t) => { if (k.z !== 'frei') return null; const F = this.feld(k.r), u = (t % 2.2) / 2.2, ri = k.p.x < (F[0] + F[1]) / 2 ? 1 : -1; v.copy(k.p); v.x += ri * weich(0.25, 0.9, u) * 2.6 * this.U; const p = sp.aufBild(v, (this.hp ??= {})); p.druck = u > 0.12 && u < 0.92 ? 1 : 0; return p; }, 5.5); }
  /** liefert true, wenn das Kind gerade etwas zum Schnee zu sagen hat */
  hinweis(nr) { if (!this.spielt) return false; const sp = this.sp; if (this.phase === 'fertigen') { sp.sag('schnee_tipp'); this.zeigSd(); return true; } if (this.phase === 'rollt' && this.kugel.z === 'frei') { sp.sag('schnee_rollen'); this.zeigKugel(); if (nr > 0 || this.beruehrt) sp.zwerg.hilft?.(); return true; } if (this.phase === 'fertig' && nr % 4 === 0 && nr > 0) { sp.sag('schnee_ball_hinweis'); this.wirfAuf(null); return true; } return false; }
  /** fertige Kugeln köpft der Große: Schneewolke! */
  kopfball() {
    const sp = this.sp, d = sp.gross, k = this.kugel, self = this, U = this.U; k.z = 'springt'; sp.sag('schnee_kopfball', { unterbrich: true }); sp.ton.spiel('wurf', { laut: 0.5 }); const von = k.p.clone(); let nick = false; sp.abl.starte((function* () {
      yield* sp.abl.gleite(0.95, (u) => { d.kopfHalter.localToWorld(v.set(0, 0.5, 0.35)); v.y += k.r * 0.6; k.p.lerpVectors(von, v, u); k.p.y += 4 * u * (1 - u) * (0.8 * self.s); d.schau(k.p, 1); sp.stufe.schauT = 0.6; if (!nick && 0.95 * (1 - u) < 0.27 / d._at()) { nick = true; d.tu('koepfen'); } });
      self.platz(k.p, k.r); k.z = 'weg'; k.o.visible = false; k.da = 0; self.flaum = Math.max(self.flaum, 0.8); self.flaumZ = 0.8; if (Math.round(d.groesse) === 2) sp.kamera.schuettel(0.4); sp.ui.schnee(6); sp.kind.haltung('jubelt'); yield 0.7; sp.ton.dino('lach', d.groesse); d.tu('kichern'); yield 1.3; sp.kind.haltung('steht'); if (!sp.stufe.beschaeftigt && !sp.stufe.aufRuecken) yield* self.schuettel(d); yield 1.5; self.neueKugel();
    })());
  }
  platz(p, r) { this.brocken(26, p, r, 1.1); this.pulver(18, p, r * 1.3, { leben: 1.1, streu: 4.5 * r }); this.sp.ton.spiel('puff', { laut: 0.8, rate: 0.9, seite: this.sp.seite(p) }); }
  /** Schnee aus dem Rücken schütteln */
  *schuettel(d, klein = false) { const sp = this.sp, s = d.bau.s, da = d.tu('schuetteln', { tempo: klein ? 1.25 : 1 }); if (klein) sp.zwerg.gesehen.add(d); sp.ton.spiel('schuettel', { laut: klein ? 0.4 : 0.7, rate: klein ? 1.4 : [1.15, 1, 0.8][Math.round(d.groesse)] }); let t = 0; while (t < da) { yield 0; t += sp.dt; if (t / da < 0.75) for (let i = 0; i < 2; i++) { d.hautPunkt((Math.random() * d.NP) | 0, v, n); if (n.y < -0.1) continue; sp.funken.neu(v.x, v.y, v.z, { bild: i ? 'kruemel' : 'staub', farbe: PULVER, gr: (i ? 0.1 : 0.24) * s + 0.01, leben: 0.9, v: [n.x * 3 * s, n.y * 1.6 * s + 1.1 * s, n.z * 3 * s], streu: 0.8 * s, g: 5 * s, dreh: 3, a: i ? 1 : 0.7 }); } if (klein) this.flaumK *= Math.exp(-sp.dt * 2); else { this.flaum *= Math.exp(-sp.dt * 2); this.flaumZ = 0; } this.wisch(d, sp.dt * 0.25); } }
  // ---- Schneebälle ----
  /** wohin der Finger zeigt; null = auf den Großen */
  wirfAuf(p) {
    const sp = this.sp, k = sp.kind; if (!this.spielt || k.akt?.n === 'wurf') return !!this.spielt; const b = this.baelle.find((x) => !x.an); if (!b) return true; this.wurfNr++; const aufD = !p || this.wurfNr % 2 === 0, zw = aufD && sp.zwerg.lebt && !sp.zwerg.beim && this.wurfNr % 6 === 0; k.wirf(); b.an = true; b.t = -0.34; b.wer = zw ? sp.zwerg.d : aufD ? sp.gross : null; b.r = 0.055 + 0.035 * this.s; if (p) b.zu.copy(p); sp.kindGier = Math.atan2((b.wer ? b.wer.pos.x : p.x) - k.objekt.position.x, (b.wer ? b.wer.pos.z : p.z) - k.objekt.position.z) * 0.8; this.dreh = 1.3;
    if (b.wer) this.trefferPunkt(b); return true;
  }
  /** ein gut sichtbarer Hautpunkt, der zum Kind oder zur Kamera zeigt */
  trefferPunkt(b) { const d = b.wer, c = this.sp.kamera.c.position; let best = -9; for (let i = 0; i < 46; i++) { const j = (Math.random() * d.NP) | 0; d.hautPunkt(j, v, n); w.subVectors(c, v).normalize(); const g = n.dot(w) + 0.35 * weich(0.6, 2.2, d.ruhePunkte[j].p[1]) - (d.ruhePunkte[j].p[2] > 1.55 ? 0.5 : 0) + Math.random() * 0.5 - (n.dot(w) < 0.35 ? 3 : 0); if (g > best) { best = g; b.i = j; } } }
  klecks(d, i, r) { const l = d.material.userData.u.uKlecks.value, k = (d.klNr = ((d.klNr ?? -1) + 1) % 6), p = d.ruhePunkte[i].p; l[k].set(p[0], p[1], p[2], r); }
  wisch(d, t) { for (const l of d.material.userData.u.uKlecks.value) if (l.w > 0) l.w = Math.max(0, l.w - t); }
  _baelle(dt) {
    const sp = this.sp; for (const b of this.baelle) { if (!b.an) continue; b.t += dt; if (b.t < 0) { continue; } if (!b.o.visible) { b.o.visible = true; b.o.scale.setScalar(b.r); if (b.rache) b.von.copy(b.start); else sp.kind.k.handR.getWorldPosition(b.von); if (b.wer) b.wer.hautPunkt(b.i, b.zu); b.d = b.rache ? 0.75 : klemme(0.35 + b.von.distanceTo(b.zu) / (7 * this.s + 5), 0.4, 1.0); sp.ton.spiel('wurf', { laut: 0.4, rate: b.rache ? 0.8 : 1.4 }); }
      if (b.wer) b.wer.hautPunkt(b.i, b.zu, n); if (b.rache) b.zu.copy(sp.kamera.c.position); const u = Math.min(1, b.t / b.d); b.o.position.lerpVectors(b.von, b.zu, u); b.o.position.y += 4 * u * (1 - u) * (b.rache ? 0.1 : 0.16) * b.von.distanceTo(b.zu); b.o.rotation.x += dt * 9; if (b.wer) b.wer.schau(b.o.position, 1);
      if (u < (b.rache ? 0.9 : 1)) continue; b.an = false; b.o.visible = false; if (b.rache) { b.rache = false; sp.ui.schnee(15); sp.ton.spiel('schneeball', { laut: 1, rate: 0.7 }); sp.ton.spiel('puff', { laut: 0.6 }); sp.kind.haltung('jubelt'); sp.sag('schnee_rache', { unterbrich: true }); sp.abl.starte((function* () { yield 0.6; sp.gross.tu('kichern'); sp.ton.dino('lach', sp.gross.groesse); yield 1.8; sp.kind.haltung('steht'); })()); continue; }
      sp.ton.spiel('schneeball', { laut: 0.6, rate: zufall(0.9, 1.2), seite: sp.seite(b.zu) }); this.brocken(9, b.zu, b.r * 1.6); this.pulver(6, b.zu, b.r * 2.2); if (!b.wer) { w.copy(b.zu); if (w.y < hoehe(w.x, w.z) + 0.3) sp.w.spuren.druck(w.x, w.z, b.r * 2.4, 0.8); continue; }
      const d = b.wer, gr = d === sp.gross; this.klecks(d, b.i, (gr ? 0.2 : 0.26) + (Math.round(d.groesse) === 0 ? 0.06 : 0)); d.yFeder.v = gr ? 1 : 2; this.treffer++; if (gr) { if (sp.stufe) sp.stufe.schauT = 1; if (!sp.stufe.beschaeftigt && !sp.stufe.aufRuecken) { d.tu(this.treffer % 2 ? 'blinzeln' : 'kichern'); if (this.treffer % 2 === 0) sp.ton.dino('lach', d.groesse, { laut: 0.5 }); else sp.ton.dino('piep2', d.groesse); if (this.treffer % 4 === 0) this.rache(); else if (sp.redetNoch < 0 && this.treffer % 3 === 1) sp.sag('schnee_ball'); } } else { sp.zwerg.mach(sp.zwerg.getroffen()); if (sp.redetNoch < 0) sp.sag('schnee_ball'); }
    }
  }
  /** der Große wirft zurück, mitten auf die Scheibe */
  rache() { const sp = this.sp, d = sp.gross, self = this, h = sp.stufe, s = this.s; h.beschaeftigt = true; sp.abl.starte((function* () { yield 0.5; d.schau(sp.kamera.c.position, 1); h.schauT = 3; h.schauZiel = 'du'; d.haltung('schnueffelt', 4); yield 0.55; const b = self.baelle.find((x) => !x.an); d.maulPunkt(v); v.y = hoehe(v.x, v.z) + 0.1; self.pulver(8, v, 0.3 * s); sp.ton.spiel('knirsch', { laut: 0.5, rate: 0.8 }); yield 0.35; d.haltung('steht', 5); yield 0.3; d.tu('koepfen'); yield 0.22 / d._at(); if (b) { d.kopfHalter.localToWorld(v.set(0, 0.35, 0.75)); b.an = true; b.wer = null; b.rache = true; (b.start ??= new THREE.Vector3()).copy(v); b.r = 0.17 * s; b.t = 0; b.o.visible = false; } yield 1; h.beschaeftigt = false; })()); }
  // ---- Bild für Bild ----
  update(dt) {
    const sp = this.sp, d = sp.gross, s = this.s, name = sp.stufeName, W = sp.w, k = this.kugel;
    if (this.da !== this.soll) { const t = this.soll > this.da ? dt / 9 : -dt / 6.5; this.da = klemme(this.da + t); W.winter(this.da); if (this.da === 0) for (const x of [d, sp.zwerg.d]) if (x) this.wisch(x, 1); }
    // Flocken
    this.dicht = naehern(this.dicht, this.dichtZ, 1.4, dt); this.fl.visible = this.dicht > 0.01; if (this.fl.visible) { const u = this.fl.userData.u, p = sp.kamera.p, m = klemme(p.ab / 26, 0.13, 1); u.t.value += dt; u.menge.value = this.dicht; u.s.value = 2.75 * m; u.hell.value = 0.4 + 0.6 * W.himmel.hell; u.mitte.value.set(p.z.x, hoehe(p.z.x, p.z.z) - 0.1, p.z.z + 2.4 * m); u.raum.value.set(30 * m, 17 * m, 21 * m); }
    W.spuren.update(dt, d.pos.x, d.pos.z, this.da > 0 ? 0.002 + 0.05 * this.dicht * (this.dichtZ > 0.5 ? 1 : 0) : 0);
    // Schnee auf dem Rücken
    if (this.da > 0 || this.flaum > 0.004) { this.flaum = naehern(this.flaum, Math.min(this.flaumZ ?? 0, this.da), 0.35, dt); this.flaumK = naehern(this.flaumK, Math.min(this.flaumZ ?? 0, this.da), 0.3, dt); this.wisch(d, dt * 0.007); if (sp.zwerg.d) this.wisch(sp.zwerg.d, dt * 0.008); } else this.flaum = this.flaumK = 0; d.material.userData.u.uFlaum.value = this.flaum; if (sp.zwerg.d) sp.zwerg.d.material.userData.u.uFlaum.value = this.flaumK;
    // Kleider wachsen mit einem Plopp an
    for (const c of this.kleider) { const z = this.klN && !(c.g === this.zm && sp.zweites) ? 1 : 0; if (!z && !c.g.visible) continue; c.v += ((z - c.x) * 190 - c.v * 15) * dt; c.x += c.v * dt; c.g.visible = c.x > 0.03; c.g.scale.setScalar(Math.max(0.01, c.x) * c.gr); if (!z && !c.g.visible) c.x = c.v = 0; }
    // Fußspuren des Kindes
    if (this.da > 0.35) { const p = sp.kind.objekt.position, dx = p.x - this.kx, dz = p.z - this.kz, e = Math.hypot(dx, dz); if (e > 2) { this.kx = p.x; this.kz = p.z; } else if (e > 0.26) { this.kx = p.x; this.kz = p.z; if (p.y < hoehe(p.x, p.z) + 0.3) { this.kSeite *= -1; W.spuren.druck(p.x - (dz / e) * 0.07 * this.kSeite, p.z + (dx / e) * 0.07 * this.kSeite, 0.08, 0.85); sp.ton.spiel('knirsch', { laut: 0.13, rate: 1.5 }); } } }
    // Schnee-Dino
    const zeig = name === 'heim' || name === 'ritt' || name === 'schlaf'; if (this.sd.n) { this.sd.objekt.visible = zeig; if (zeig) { this.sd.update(dt, sp.kamera.c.position); if (name === 'ritt' && this.soll) this.weicht(dt); } }
    if (this.dreh > 0 && (this.dreh -= dt) <= 0 && name === 'heim') sp.kindGier = -0.62;
    this._baelle(dt); if (name !== 'heim') { k.o.visible = false; return; }
    if (this.phase === 'schneit' && this.da > 0.4 && this.dicht > 0.5) sp.ton.schleife('schnee', 0.12); if (this.kugelT > 0 && (this.kugelT -= dt) <= 0 && this.liegt && (this.phase === 'rollt' || this.phase === 'fertig')) this.neueKugel(); this._kugel(dt);
  }
  /** beim Ausritt hüpft der Schnee-Dino aus dem Weg */
  weicht(dt) { const o = this.sd.objekt.position, d = this.sp.gross; for (const [x, z, r] of [[d.pos.x, d.pos.z, 1.5 * this.s], [d.pos.x + Math.sin(d.gier) * 1.6 * this.s, d.pos.z + Math.cos(d.gier) * 1.6 * this.s, 1.1 * this.s]]) { const dx = o.x - x, dz = o.z - z, e = Math.hypot(dx, dz) || 1, soll = r + 1.1 * this.U; if (e < soll) { const t = Math.min(soll - e, dt * 7); o.x += (dx / e) * t; o.z += (dz / e) * t; o.y = hoehe(o.x, o.z) - 0.03 * this.U; if (this.sd.wink < 0.4) { this.sd.winke(1.2); this.sp.ton.spiel('zauber', { laut: 0.3 }); } } } }
  _kugel(dt) {
    const sp = this.sp, k = this.kugel, U = this.U, f = sp.finger; if (k.z === 'weg') { if (k.o.visible && !this.liegt) { k.da = naehern(k.da, 0, 4, dt); k.o.scale.setScalar(Math.max(0.001, k.r * k.da)); if (k.da < 0.04) k.o.visible = false; } return; }
    k.daV += ((1 - k.da) * 160 - k.daV * 13) * dt; k.da += k.daV * dt; k.stauch = naehern(k.stauch ?? 0, 0, 8, dt); const q1 = k.r * Math.max(0.02, k.da); k.o.scale.set(q1 * (1 + k.stauch * 0.4), q1 * (1 - k.stauch), q1 * (1 + k.stauch * 0.4)); if (k.z === 'springt') return;
    if (!this.halte && k.z === 'frei' && f.da && sp.stufe.amSchnee && k.da > 0.8 && this.amBild(k.p, k.r)) { this.halte = this.beruehrt = true; (this.griff ??= new THREE.Vector3()).set(0, 0, 0); } // weiterwischen nimmt die nächste Kugel gleich mit
    if (this.halte) { if (!f.da) this.halte = false; this.greifZ(f, w).sub(this.griff); const F = this.feld(k.r); w.x = klemme(w.x, F[0], F[1]); w.z = klemme(w.z, F[2], F[3]); const dx = w.x - k.p.x, dz = w.z - k.p.z, e = Math.hypot(dx, dz), T = Math.min(e * 9, 9 * U); if (e > 1e-4) { k.v.x = naehern(k.v.x, (dx / e) * T, 14, dt); k.v.z = naehern(k.v.z, (dz / e) * T, 14, dt); } sp.gross.schau(k.p, 1); sp.stufe.schauT = 0.8; sp.kindSchaut = k.p; }
    else if (k.z === 'frei') { const b = Math.exp(-1.6 * dt); k.v.x *= b; k.v.z *= b; const F = this.feld(k.r); if (k.p.x < F[0]) k.v.x = Math.abs(k.v.x) + U * dt * 4; if (k.p.x > F[1]) k.v.x = -Math.abs(k.v.x) - U * dt * 4; if (k.p.z < F[2]) k.v.z = Math.abs(k.v.z) + U * dt * 4; if (k.p.z > F[3]) k.v.z = -Math.abs(k.v.z) - U * dt * 4; if (sp.kindSchaut === k.p) sp.kindSchaut = null; }
    const dx = k.v.x * dt, dz = k.v.z * dt, l = Math.hypot(dx, dz); k.p.x += dx; k.p.z += dz; k.p.y = hoehe(k.p.x, k.p.z) + k.r * 0.95; if (l < 1e-5) return; achse.set(dz / l, 0, -dx / l); k.o.quaternion.premultiply(q.setFromAxisAngle(achse, l / k.r));
    const R = this.R(); if (k.z === 'frei') { k.weg += l; k.r = mische(k.r0, R, klemme(k.weg / (9.5 * U)) ** 0.8); } this.spurW += l; if (this.spurW > 0.13 * U) { this.spurW = 0; sp.w.spuren.druck(k.p.x, k.p.z, k.r * 0.62, 0.9); } this.rollT -= l; if (this.rollT < 0) { this.rollT = 0.62 * U; sp.ton.spiel('knirsch', { laut: 0.34, rate: zufall(0.85, 1.1) * mische(1.25, 0.85, k.r / R), streu: 0.12, seite: sp.seite(k.p) }); v.copy(k.p); v.y -= k.r * 0.8; this.pulver(2, v, k.r * 0.5); }
    // das Geschwisterchen weicht aus
    const z = sp.zwerg.d; if (sp.zwerg.modus === 'heim' && !sp.zwerg.beim && z.objekt.visible) { const ax = z.pos.x - k.p.x, az = z.pos.z - k.p.z, e = Math.hypot(ax, az) || 1, so = k.r + 0.85 * z.bau.s; if (e < so) { const t = Math.min(so - e, 6 * dt); z.pos.x += (ax / e) * t; z.pos.z += (az / e) * t; if (sp.t - (this.lachT ?? 0) > 2) { this.lachT = sp.t; sp.zwerg.laut('lach', { laut: 0.35 }); z.yFeder.v = 2.4; } } }
    if (k.z === 'frei' && k.r >= R * 0.998) this.voll();
  }
}
