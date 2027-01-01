import * as THREE from 'three';
import { GAESTE, TUCH, knaeuel, turban } from '../welt/badewelt.js';
import { Blasen } from '../welt/blasen.js';
import { probe } from '../ton/musik.js';
import { klemme, naehern, mische, weich, zufall } from '../mathe.js';
import { hoehe } from '../welt/gelaende.js';
const v = new THREE.Vector3(), w = new THREE.Vector3(), n = new THREE.Vector3(), TON = [72, 76, 79, 84, 88], WASSER = ['#d8f3ff', '#a8ddf5', '#ffffff'];
/** zwei Badetiere stehen neben dem Holzrost, bei jedem Bad andere: Wal, Frosch, Krake, Schildkröte */
export class Badegaeste {
  constructor(bad) { this.bad = bad; this.sp = bad.sp; this.l = GAESTE.map((f, i) => { const o = f(); o.visible = false; this.sp.szene.add(o); return { i, o, da: 0, platz: -1, q: 0, u: 1, n: 0, p: new THREE.Vector3(), gier: 0, hoch: 0 }; }); this.ziel = 0; }
  start(nr) { this.ziel = 0; for (const e of this.l) { Object.assign(e, { da: 0, platz: -1, q: 0, u: 1, n: 0, hoch: 0 }); e.o.visible = false; } this.l[nr % 4].platz = 0; this.l[(nr + 1) % 4].platz = 1; }
  weg() { this.ziel = 0; for (const e of this.l) { e.da = 0; e.o.visible = false; } }
  get da() { return this.l.filter((e) => e.platz >= 0); }
  _ort(e, o) { const d = this.sp.dino, s = d.bau.s; o.set((e.platz ? 2.85 : 2.2) * s, 0, (e.platz ? 1.25 : 0.1) * s); o.y = hoehe(o.x, o.z) + (e.i === 3 ? 0.12 : 0.06) * s; return o; }
  mass() { const d = this.sp.dino; return (0.62 - 0.04 * klemme(d.groesse / 2)) * d.bau.s; }
  tippe(ray) {
    const sp = this.sp, d = sp.dino, r = this.mass(); let b = null, bd = 1e9; for (const e of this.da) { if (e.da < 0.5) continue; v.copy(e.p); v.y += 0.5 * r; w.subVectors(v, ray.origin); const t = w.dot(ray.direction); if (t > 0 && t < bd && w.addScaledVector(ray.direction, -t).length() < 0.78 * r) { bd = t; b = e; } } if (!b) return false; if (b.u < 0.75) return true;
    b.u = 0; b.q = 1; b.n++; b.t = 0; const seite = sp.seite(b.p), g = d.groesse; if (b.n === 1 && sp.redetNoch < 0.3) sp.sag('gast_' + b.i); d.schau(b.p, 1); d.tu(b.n % 2 ? 'kichern' : 'staunen', { staerke: 0.7 }); sp.ton.dino(b.n % 2 ? 'lach' : 'frage', g, { laut: 0.4, verz: 0.35 });
    if (b.i === 0) { sp.ton.spiel('spritz', { laut: 0.5, rate: 1.1, seite }); sp.ton.spiel('wal', { laut: 0.3, rate: 2.1, seite }); } else if (b.i === 1) { sp.ton.spiel('quak', { laut: 0.5, rate: zufall(0.95, 1.15), seite }); sp.ton.spiel('huepf', { laut: 0.4, seite }); } else if (b.i === 2) sp.ton.spiel('puste', { laut: 0.35, rate: 1.3, seite }); else sp.ton.spiel('hui', { laut: 0.4, rate: 1.2, seite }); return true;
  }
  update(dt) {
    const sp = this.sp, s = sp.dino.bau.s, r = this.mass(); for (const e of this.l) {
      e.da = naehern(e.da, e.platz >= 0 ? this.ziel : 0, 7 - 2 * e.platz, dt); const o = e.o; o.visible = e.da > 0.02; if (!o.visible) continue; this._ort(e, e.p); const d0 = e.i === 1 ? 0.8 : e.i === 3 ? 1.5 : 1.3, alt = e.u; e.u = Math.min(1, e.u + dt / d0); e.q = naehern(e.q, 0, 4, dt); const u = e.u, an = u < 1; let hoch = 0, rx = 0, ry = 0, rz = 0.05 * Math.sin(sp.t * 2.1 + e.i), ein = 0;
      if (e.i === 0 && an) { e.t += dt * 90; while (e.t > 1) { e.t--; if (u > 0.75) continue; const k = weich(0, 0.2, u) * weich(0.78, 0.5, u); sp.funken.neu(e.p.x + zufall(-0.04, 0.04) * r, e.p.y + 0.95 * r, e.p.z, { bild: 'tropfen', farbe: WASSER, gr: zufall(0.07, 0.13) * r + 0.01, leben: 1.3, v: [-1.15 * s * k + zufall(-0.25, 0.25) * s, (2.4 + 1.3 * k) * s, zufall(-0.1, 0.4) * s], streu: 0.2 * s, g: 5.2 * s, zieh: 0, dreh: 1 }); } rx = -0.16 * Math.sin(u * Math.PI); }
      if (e.i === 1) { hoch = 4 * u * (1 - u) * 1.5 * s; rx = an && e.n % 2 === 0 ? -6.283 * weich(0.1, 0.9, u) : -0.3 * Math.sin(u * 6.283); if (alt < 1 && !an) { e.q = 1; sp.ton.spiel('plopp', { laut: 0.3, rate: 0.8 }); } o.userData.kehle.scale.setScalar(0.45 + 0.35 * Math.max(0, Math.sin(sp.t * 2.6)) + e.q); o.userData.hinten.rotation.x = an ? 0.9 * Math.sin(u * Math.PI) : 0; }
      if (e.i === 2) { ry = 6.283 * weich(0, 1, u) * (e.n ? 1 : 0); hoch = Math.sin(u * Math.PI) * 0.35 * s; if (an) { const k = Math.floor(u * 6), m = Math.floor(alt * 6); if (k > m && k < 6) { v.set(e.p.x + Math.sin(u * 9) * 0.5 * r, e.p.y + hoch + 0.8 * r, e.p.z + Math.cos(u * 9) * 0.5 * r); w.set(zufall(-0.9, 0.3) * s, zufall(0.5, 1.1) * s, zufall(0, 0.6) * s); this.bad.blasen.neu(v, w, zufall(0.13, 0.22) * s); sp.ton.spiel('blubb', { laut: 0.25, rate: zufall(1.1, 1.7) }); } } }
      if (e.i === 3) { ein = an ? weich(0, 0.12, u) * weich(1, 0.85, u) : 0; ry = 18.85 * weich(0, 1, Math.sin(u * 1.5708)) * (e.n ? 1 : 0); hoch = 0.12 * s * Math.sin(u * Math.PI); o.userData.kopf.scale.setScalar(1 - 0.75 * ein); o.userData.kopf.position.z = 0.42 - 0.3 * ein + 0.02 * Math.sin(sp.t * 1.9); o.userData.beine.scale.setScalar(1 - 0.4 * ein); }
      e.p.y += hoch + e.hoch; const k = r * e.da, q = 0.24 * e.q * Math.cos(sp.t * 24); o.position.copy(e.p); o.scale.set(k * (1 + q), k * (1 - q), k * (1 + q)); o.rotation.set(rx, Math.atan2(sp.kamera.c.position.x - e.p.x, sp.kamera.c.position.z - e.p.z) - 0.35 + ry, rz);
    }
  }
}
/** Abtrocknen: ein Handtuch von der Leine aussuchen, rubbeln, zum Schluss sitzt es als Turban auf dem Kopf */
export class Trocknen {
  constructor(bad) { this.bad = bad; this.sp = bad.sp; this.i = -1; this.k = 0; this.z = new THREE.Vector3(); this.tb = null; this.ku = null; this.tk = 0; this.tv = 0; this.tz = 0; }
  get tuecher() { return this.bad.platz.tuecher; }
  start() { this.weg(); this.i = -1; }
  weg() { for (const e of ['ku', 'tb']) if (this[e]) { this[e].removeFromParent(); this[e].traverse((o) => o.geometry?.dispose()); this[e] = null; } this.k = this.tk = this.tv = this.tz = 0; this.tuecher.forEach((g) => { g.visible = true; g.scale.setScalar(1); }); this.an = null; }
  *spiel() {
    const sp = this.sp, d = sp.dino, s = d.bau.s, bad = this.bad, P = d.pflege, self = this; bad.phase = 'tuchwahl'; this.an = 'wahl'; this.i = -1; sp.ruhe = 0; sp.kind.haltung('zeigt'); sp.sag('tuch', { unterbrich: true }); yield 0.6; if (this.i < 0) this.zeig(); let t = 0; while (this.i < 0 && t < 10) { yield 0; t += sp.dt; } if (this.i < 0) this.nimm((Math.random() * 4) | 0);
    sp.ui.hand(null); sp.kind.haltung('steht'); bad.phase = 'tuch'; this.an = 'rubbeln'; sp.ruhe = 0; yield 0.5; sp.sag('tuch_rubbel', { unterbrich: true }); if (!sp.finger.da) bad.zeigReiben(); t = 0; while (t < 32) { yield 0; t += sp.dt; if (this.nass() < 0.2) break; }
    bad.phase = 'turban'; sp.ui.hand(null); for (let i = 0; i < d.NP; i++) P[2 * i + 1] = 0; d.pflegeZeigen(); this.an = 'turban'; this.tb = turban(this.i); this.tb.scale.setScalar(0.001); d.kopfHalter.add(this.tb); this.tz = 1; this.tv = 6; this.tk = 0.2; sp.ton.spiel('plopp', { laut: 0.55 }); sp.ton.spiel('zauber', { laut: 0.3 }); d.kopfHalter.localToWorld(v.set(0, 0.7, 0.2)); sp.sterne(12, v, 0.16 * s); d.yFeder.v = -0.9; d.tu('staunen'); sp.ton.dino('frage', Math.round(d.groesse)); const z = sp.sag('tuch_fertig', { unterbrich: true }); if (sp.kind.akt === null) sp.kind.huepf(1); yield Math.max(2.4, z + 0.3); self.an = 'fertig';
  }
  /** vor den Seifenblasen kommt der Turban wieder auf die Leine */
  absetzen() { if (!this.tb) return; const s = this.sp.dino.bau.s; this.sp.dino.kopfHalter.localToWorld(v.set(0, 0.7, 0)); this.sp.sterne(8, v, 0.14 * s); this.sp.ton.spiel('plopp', { laut: 0.4 }); this.weg(); }
  nass() { const bad = this.bad, P = this.sp.dino.pflege; let m = 0; for (let i = 0; i < bad.sicht.length; i++) if (bad.sicht[i]) m += P[2 * i + 1]; return m / bad.anz; }
  nimm(i) { const sp = this.sp; if (this.i >= 0) return; this.i = i; const g = this.tuecher[i]; g.getWorldPosition(v); g.visible = false; this.ku = knaeuel(i); this.ku.position.copy(v); this.k = 0.3; sp.szene.add(this.ku); sp.ui.hand(null); sp.ton.spiel('plopp', { laut: 0.45 }); sp.ton.spiel('rascheln', { laut: 0.4 }); sp.sterne(7, v, 0.13 * sp.dino.bau.s); sp.dino.schau(v, 1); this.ruhe(this.z); }
  ruhe(o) { const d = this.sp.dino, s = d.bau.s; return o.set(d.pos.x + 1.1 * s, d.pos.y + (0.95 + 0.06 * Math.sin(this.sp.t * 2)) * s, d.pos.z + 1.6 * s); }
  _schirm(i) { const g = this.tuecher[i]; g.getWorldPosition(v); v.y -= 0.35 * this.sp.dino.bau.s; return this.sp.aufBild(v, (this.hp ??= {})); }
  /** jeder Tipp in die Nähe der Leine nimmt das nächste Handtuch, daneben gibt es nicht */
  runter(f) { if (this.an === 'wahl') { let b = 0, bd = 1e9; for (let i = 0; i < 4; i++) { const p = this._schirm(i), a = Math.hypot(p.x - f.x, (p.y - f.y) * 0.5); if (a < bd) { bd = a; b = i; } } if (bd < 0.28 * this.sp.breite) this.nimm(b); return; } if (this.an === 'rubbeln') this.zieh(f, 0, true); }
  zieh(f, weg, tipp = false) { if (this.an !== 'rubbeln') return; const sp = this.sp, d = sp.dino, s = d.bau.s, h = d.treffer(f.ray, 1.05); if (!h) { sp.fingerPunkt(this.z, 0.9 * s); return; } this.z.copy(h.punkt); this.reibe(h.punkt, tipp ? 0.34 : weg / 300, tipp ? 1.4 : 1.1); if ((tipp || weg > 1) && sp.t - (this.kT ?? -9) > 0.24) { this.kT = sp.t; this.klang(h.teil); } }
  klang(teil) { const sp = this.sp, d = sp.dino, s = d.bau.s, z = this.z; sp.ton.spiel('reibe', { laut: 0.35, rate: zufall(1, 1.4) }); sp.funken.stoss(2, z.x, z.y, z.z + 0.15 * s, { bild: Math.random() < 0.5 ? 'stern' : 'tropfen', farbe: ['#fff3b0', '#ffffff', '#c8f0ff'], gr: 0.13 * s, leben: 0.9, v: [0, 0.8 * s, 0.2 * s], streu: 1.1 * s, g: 2 * s, dreh: 2 }, 0.2 * s); if (Math.random() < 0.2) { d.tu('kichern', { staerke: 0.6 }); sp.ton.dino(teil === 'bauch' ? 'lach' : 'summ', d.groesse, { laut: 0.4 }); } }
  reibe(p, k, weit) { const d = this.sp.dino, r = 0.5 * weit * d.bau.s, P = d.pflege; for (let i = 0; i < d.NP; i++) { d.hautPunkt(i, w); const a = w.distanceTo(p) / r; if (a < 1) P[2 * i + 1] = Math.max(0, P[2 * i + 1] - k * (1 - a * a) * 1.6); } d.pflegeZeigen(); }
  update(dt) {
    const sp = this.sp, d = sp.dino, s = d.bau.s; if (this.an === 'wahl') this.tuecher.forEach((g, i) => g.scale.setScalar(1 + 0.12 * Math.max(0, Math.sin(sp.t * 4 - i * 0.9))));
    if (this.ku) { const o = this.ku; if (!sp.finger.da) { this.ruhe(this.z); if (this.an === 'rubbeln' && sp.ruhe > 8) this._selbst(dt); } this.k = naehern(this.k, this.an === 'rubbeln' || this.an === 'wahl' ? 1 : 0, 7, dt); w.subVectors(sp.kamera.c.position, this.z).normalize(); v.copy(this.z).addScaledVector(w, 0.1 * s); o.position.lerp(v, 1 - Math.exp(-(this.an === 'wahl' ? 6 : 15) * dt)); const r = sp.finger.da ? 1 : 0.2; o.rotation.set(0.5 + 0.2 * r * Math.sin(sp.t * 15), 0.3 * r * Math.sin(sp.t * 11), 0.35 * r * Math.sin(sp.t * 17)); o.scale.setScalar(0.34 * s * this.k + 0.001); o.visible = this.k > 0.03; if (this.an === 'rubbeln') d.schau(o.position, 1); }
    if (this.tb) { const m = Math.max(1, Math.ceil(dt / 0.012)), h = dt / m; for (let i = 0; i < m; i++) { this.tv += ((this.tz - this.tk) * 190 - this.tv * 11) * h; this.tk += this.tv * h; } this.tb.scale.setScalar(Math.max(0.001, this.tk)); }
  }
  /** Hilfe: das Handtuch sucht selbst die nasseste Stelle */
  _selbst(dt) { const d = this.sp.dino, P = d.pflege; let b = -1, q = 0; for (let i = 0; i < d.NP; i++) if (this.bad.sicht[i] && P[2 * i + 1] > q) { q = P[2 * i + 1]; b = i; } if (b < 0) return; d.hautPunkt(b, v, n); (this.hz ??= new THREE.Vector3().copy(v)).lerp(v, 1 - Math.exp(-7 * dt)); this.z.copy(this.hz); this.reibe(n.copy(v), dt * 2.2, 1.2); if (this.sp.t - (this.kT ?? -9) > 0.4) { this.kT = this.sp.t; this.klang(); } }
  zeig() { const sp = this.sp; sp.ui.hand((t) => { const p = this._schirm([0, 3, 1, 2][((t / 1.4) | 0) % 4]); p.druck = klemme(Math.sin(t * 4.5) * 1.5); return p; }, 5.5); }
  hinweis() { if (this.an === 'wahl') { this.sp.sag('tuch'); this.zeig(); } else if (this.an === 'rubbeln') { this.sp.sag('tuch_rubbel'); this.bad.zeigReiben(); } return true; }
}
/** die Riesen-Seifenblase: der Dino schwebt darin, bis sie nach ein paar Tippern platzt; die Badetiere schweben mit */
export class Riesenblase {
  constructor(bad) { this.bad = bad; this.sp = bad.sp; this.B = new Blasen(this.sp.szene, 3, 1.25, 56); this.an = false; this.y = 0; }
  _setze(i, x, y, z, r) { const q = this.B.l[i]; q.an = r > 0.01; q.p.set(x, y, z); q.v.set(0, 0, 0); q.r = r; q.t = 1 + this.sp.t * 0.4; q.d = 1e9; }
  *spiel() {
    const sp = this.sp, d = sp.dino, bad = this.bad, s = d.bau.s, g = klemme(d.groesse / 2), self = this, gi = Math.round(d.groesse), R = mische(1.42, 2.3, g) * s, M = mische(1.12, 1.85, g) * s, x0 = d.pos.x, z0 = d.pos.z, H = mische(0.95, 1.15, g) * s; bad.phase = 'riese'; this.an = true; this.n = 0; this.w = this.w1 = 0; this.y = 0; this.R = 0; this.h = 0; sp.ruhe = 0; sp.ui.hand(null);
    const gast = bad.gaeste.da, y0 = hoehe(x0, z0); d.boden = () => y0 + self.y; d.schau(sp.kamera.c.position, 1); sp.kind.haltung('staunt'); sp.sag('riesenblase', { unterbrich: true }); sp.ton.spiel('puste', { laut: 0.5, rate: 0.75 }); sp.ton.spiel('wachsen', { laut: 0.35 }); d.tu('staunen'); sp.heimKamera({ x: 0.35 * s, y: y0 + M + 0.55 * s, ab: mische(10.2, 13.2, g) * s, tempo: 1.1 });
    let t = 0, k = 0; while (t < 1.7) { yield 0; t += sp.dt; k = weich(0, 1, t / 1.7); this.R = R * k; this.Y = mische(0.35 * s, M, k); this._zeig(x0, y0, z0, gast, k); }
    sp.ton.spiel('boing', { laut: 0.35, rate: 1.3 }); d.haltung('schwebt', 3); sp.ton.dino('freude', gi, { verz: 0.5 }); sp.kind.haltung('jubelt'); t = 0; let sag = 0; sp.ton.schleife('gleiten', 0.12);
    while (t < 17) { yield 0; const dt = sp.dt; t += dt; this.h = naehern(this.h, H + this.n * 0.14 * s, 0.9, dt); this.w1 += (-this.w * 150 - this.w1 * 5) * dt; this.w += this.w1 * dt; this.y = this.h + 0.09 * s * Math.sin(t * 1.5) * Math.min(1, t); d.pos.y = d.hoeheG = y0 + this.y; d.zappeln = naehern(d.zappeln, 0.35, 2, dt); this._zeig(x0, y0, z0, gast, 1); if (!sag && t > 1.5) { sag = 1; sp.sag('riesenblase_hoch', { unterbrich: true }); } if (sag === 1 && t > 4.2 && this.n < 2) { sag = 2; if (sp.redetNoch < 0) sp.sag('riesenblase_tipp'); this.zeig(); } if (this.n >= 5 && t > 3) break; }
    // platzt
    sp.ui.hand(null); sp.ton.schleife('gleiten', 0); this._weg(); sp.ton.spiel('platzen', { laut: 0.5, rate: 0.85 }); sp.ton.spiel('platsch', { laut: 0.45, rate: 1.2 }); for (let i = 0; i < 46; i++) { const a = zufall(0, 6.28), b = zufall(-1, 1), c = Math.sqrt(1 - b * b); n.set(Math.sin(a) * c, b, Math.cos(a) * c); sp.funken.neu(x0 + n.x * R, y0 + this.y + M + n.y * R, z0 + n.z * R, { bild: i % 4 ? 'tropfen' : ['herz', 'stern', 'note'][(i >> 2) % 3], farbe: i % 4 ? ['#c8f0ff', '#ffffff', '#ffc8ee'] : ['#ff7fa0', '#ffd23f', '#a883ff'], gr: (i % 4 ? 0.13 : 0.22) * s, leben: 1.4, v: [n.x * 1.5 * s, n.y * 1.5 * s + 0.6 * s, n.z * 1.5 * s], g: 3.5 * s, zieh: 0.8, dreh: 2 }); }
    d.haltung('steht', 9); d.zappeln = 0; const von = this.y, gh = gast.map((e) => e.hoch); let fall = 0, vy = 0; while (this.y > 0) { yield 0; vy += 9 * s * sp.dt; this.y = Math.max(0, this.y - vy * sp.dt); d.pos.y = d.hoeheG = y0 + this.y; fall = 1 - this.y / von; gast.forEach((e, i) => { e.hoch = gh[i] * (1 - fall); }); } for (const e of gast) { e.hoch = 0; e.q = 1; }
    this.halt(); d.yFeder.v = -1.8; sp.kamera.schuettel(0.1 + 0.25 * g); sp.ton.spiel('plumms', { laut: 0.5, rate: [1.3, 1, 0.8][gi] }); sp.ton.dino('lach', gi, { laut: 0.7, verz: 0.15 }); sp.sag('riesenblase_platsch', { unterbrich: true }); sp.kind.huepf(1); sp.herzen(4); yield 2.0;
  }
  _zeig(x, y0, z, gast, k) { const s = this.sp.dino.bau.s, t = this.sp.t; this._setze(0, x, y0 + this.y + this.Y, z + 0.15 * s, this.R * (1 + this.w)); gast.forEach((e, i) => { if (i > 1) return; const r = this.bad.gaeste.mass(); e.hoch = naehern(e.hoch, k >= 1 ? (0.9 + 0.35 * i) * s + 0.12 * s * Math.sin(t * 1.7 + i * 2) : 0, 1.1, this.sp.dt); this._setze(i + 1, e.p.x, e.p.y + 0.5 * r, e.p.z, 0.84 * r * k * Math.min(1, e.da)); }); }
  runter(f) { const sp = this.sp, q = this.B.l[0]; if (!q.an || this.R < 0.5 * sp.dino.bau.s) return; w.subVectors(q.p, f.ray.origin); const t = w.dot(f.ray.direction); w.addScaledVector(f.ray.direction, -t); if (w.length() > this.R * 1.25) { sp.ton.spiel('plopp', { laut: 0.2 }); return; } if (sp.t - (this.tT ?? -9) < 0.25) return; this.tT = sp.t; sp.ui.hand(null); const a = probe('marimba', TON[Math.min(4, this.n)]); this.n++; this.w1 += 1.1; sp.ton.spiel(a.auftrag, { laut: 0.55, rate: a.rate, streu: 0, hall: 0.3 }); sp.ton.spiel('boing', { laut: 0.25, rate: 1.1 + 0.1 * this.n }); v.copy(q.p).addScaledVector(w.normalize(), 0.1).addScaledVector(f.ray.direction, -this.R); sp.sterne(6, v, 0.13 * sp.dino.bau.s, { g: 0 }); sp.dino.tu(this.n % 2 ? 'kichern' : 'freuen', { staerke: 0.5 }); sp.ton.dino('lach', Math.round(sp.dino.groesse), { laut: 0.5 }); }
  zeig() { const sp = this.sp; sp.ui.hand((t) => { const p = sp.aufBild(this.B.l[0].p, (this.hp ??= {})); p.x += 60; p.druck = klemme(Math.sin(t * 5) * 1.5); return p; }, 5); }
  hinweis() { this.zeig(); return true; }
  _weg() { this.B.weg(); }
  halt() { if (!this.an) return; const d = this.sp.dino; this.an = false; this.y = 0; d.boden = hoehe; d.pos.y = d.hoeheG = hoehe(d.pos.x, d.pos.z); d.zappeln = 0; d.haltung('steht', 9); this.sp.ton.schleife('gleiten', 0); for (const e of this.bad.gaeste.l) e.hoch = 0; this._weg(); }
  update(dt) { if (this.an) this.B.update(dt, 0, null); }
}
export const TUECHER = TUCH.length;
