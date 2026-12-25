import * as THREE from 'three';
import { ZAHNZAHL } from '../dino/zaehne.js';
import { buerste, becher } from '../welt/baden.js';
import { probe } from '../ton/musik.js';
import { klemme, naehern, mische, zufall } from '../mathe.js';
const v = new THREE.Vector3(), w = new THREE.Vector3(), n = new THREE.Vector3(), LEITER = [60, 62, 64, 67, 69, 72, 74, 76, 79, 84], REIHE = [6, 0, 1, 2, 3, 4, 5, 9, 8, 7], WASSER = ['#d8f3ff', '#a8ddf5', '#ffffff'];
/** Zähne putzen nach dem Duschen: schrubben, gurgeln, Wasserfontäne, blitzblank */
export class Putzen {
  constructor(sp) { this.sp = sp; this.b = buerste(); this.becher = becher(); for (const o of [this.b, this.becher]) { o.visible = false; sp.szene.add(o); } this.an = false; this.z = new THREE.Vector3(); this.phase = null; }
  *spiel() {
    const sp = this.sp, d = sp.dino, Z = d.zaehne, g = Math.round(d.groesse), self = this; this.an = true; this.phase = 'mund'; this.sauber = 0; this.neu = false; this.hilfT = 0; this.da = 0; this.mund = 0.35; this.kDa = false; this.schrubb = 0; this.nT = 0; this.m = d.bau.s * d.bau.ko; this.b.userData.farbe(sp.stand.baeder); sp.ruhe = 0; Z.schmutzig(); sp.ui.hand(null);
    d.haltung('steht', 5); d.wedeln = 0.35; sp.sag('zaehne', { unterbrich: true }); this._kamera(1.5); yield 0.7; this.mund = 1; sp.ton.dino('gaehn', g, { laut: 0.35, rate: 1.15 }); yield 0.7; this.phase = 'putzen'; sp.ton.spiel('plopp', { laut: 0.4 }); this.z.copy(this._ruhe(w)); this.b.position.copy(this.z).x += 1.2 * this.m; this.zeig(); let t = 0;
    while (this.sauber < ZAHNZAHL && t < 60) { yield 0; t += sp.dt; }
    // alles sauber: Bürste weg, gurgeln
    this.phase = 'fertig'; sp.ui.hand(null); for (let i = 0; i < ZAHNZAHL; i++) if (Z.dreck[i] > 0) { Z.dreck[i] = 0; Z.schaum[i] = 1; } sp.ton.spiel('funkeln', { laut: 0.4 }); yield Math.max(0.5, sp.sag('zaehne_fertig', { unterbrich: true }) + 0.1); this.phase = 'trinken'; sp.sag('zaehne_gurgeln', { unterbrich: true }); sp.ton.spiel('plopp', { laut: 0.35 }); this.trink = 0; this.mund = 0.55; yield 0.8; yield* sp.abl.gleite(1.0, (u) => { self.trink = u; }); sp.ton.spiel('schluck', { laut: 0.4, rate: [1.35, 1.05, 0.8][g] }); this.phase = 'gurgeln'; this.mund = 0; this.dick = 1; this._kamera(1.75, 0.1); t = 0; let bl = 0, k = 0;
    while (t < 1.9) { yield 0; t += sp.dt; this.gurgel(bl -= sp.dt) && (bl = zufall(0.06, 0.1)); }
    this.phase = 'backen'; this.platsch = false; sp.ruhe = 0; sp.sag('zaehne_tipp', { unterbrich: true }); this.zeigBacken(); t = 0; while (!this.platsch && t < 7) { yield 0; t += sp.dt; if ((k -= sp.dt) < 0) { k = 0.1; if (Math.sin(t * 2.4) > 0) this.gurgel(-1); } }
    // Fontäne
    this.phase = 'fontaene'; sp.ui.hand(null); this.dick = 0; this.mund = 0.45; sp.ton.spiel('platsch', { laut: 0.6, rate: 1.25 }); sp.ton.schleife('regen', 0.3); d.tu('ruelpsen', { staerke: 0.5 }); t = 0; let nass = false; const s = this.m;
    while (t < 1.7) { yield 0; t += sp.dt; d.maulPunkt(v); n.set(Math.sin(d.gier), 0, Math.cos(d.gier)); const st = t < 1.3 ? 4 : 1; for (let i = 0; i < st; i++) sp.funken.neu(v.x + zufall(-0.04, 0.04) * s, v.y + 0.02 * s, v.z + 0.06 * s, { bild: 'tropfen', farbe: WASSER, gr: zufall(0.05, 0.1) * s, leben: 1.1, v: [n.x * 0.9 * s + zufall(-0.55, 0.55) * s, zufall(2.3, 3.1) * s, n.z * 0.9 * s], streu: 0.25 * s, g: 5.2 * s, zieh: 0.1, dreh: 2 }); for (let i = 0; i < ZAHNZAHL; i++) Z.schaum[i] = Math.max(0, Z.schaum[i] - sp.dt * 1.2); if (t > 0.65 && !nass) { nass = true; sp.ui.nass(26); sp.ton.spiel('platsch', { laut: 0.3, rate: 1.7 }); sp.sag('zaehne_fontaene', { unterbrich: true }); } }
    sp.ton.schleife('regen', 0); this.mund = 0; sp.ton.dino('lach', g, { laut: 0.6 }); yield Math.max(0.6, sp.redetNoch);
    // Zähne zeigen: einer nach dem anderen blitzt
    this.phase = 'zeigen'; Z.schaum.fill(0); this._kamera(1.25); this.mund = 0.8; yield 0.5; for (const [j, i] of REIHE.entries()) { this.blitz(i, j); if (j === 3) sp.sag('zaehne_blank', { unterbrich: true }); yield 0.13; } sp.ton.spiel('zauber', { laut: 0.35 }); yield 1.3; sp.herzen(3); this.weg();
  }
  /** Bild auf das Maul; Kinder und Geschwisterchen bleiben am Rand */
  _kamera(nah, hoch = 0) { this.nah = nah; this.hoch = hoch; }
  _folge(dt) { const sp = this.sp, s = this.m, M = sp.dino.maulPunkt(v), k = (this.km ??= {}); if (!this.kDa) { this.kDa = true; (this.kM ??= new THREE.Vector3()).copy(M); } this.kM.lerp(M, 1 - Math.exp(-2.4 * dt)); Object.assign(k, { x: this.kM.x, y: this.kM.y + (0.1 + 0.12 * (this.nah - 1.2)) * s, z: this.kM.z, ab: this.nah * 1.32 * s, hoch: -0.02 + this.hoch, gier: 0, tempo: 2 }); sp.kamera.soll(k); }
  _ruhe(o) { this.sp.dino.maulPunkt(o); o.x += 0.42 * this.m; o.y += 0.02 * this.m; o.z += 0.12 * this.m; return o; }
  /** Ebene vor den Zähnen, der Kamera zugewandt */
  _finger(o) { const sp = this.sp, r = sp.finger.ray; sp.dino.zaehne.ort(3, n); w.subVectors(sp.kamera.c.position, n).normalize(); const k = r.direction.dot(w); if (Math.abs(k) < 0.05) return false; const t = v.copy(n).sub(r.origin).dot(w) / k; if (t < 0) return false; o.copy(r.origin).addScaledVector(r.direction, t); return true; }
  runter(f) { if (this.phase === 'putzen') { this.zieh(f, 0, true); return; } if (this.phase === 'backen') { this.platsch = true; return; } if (this.phase === 'gurgeln' || this.phase === 'trinken') { this.sp.dino.tu('kichern', { staerke: 0.3 }); return; } v.copy(f.ray.origin).addScaledVector(f.ray.direction, 1.2 * this.m); this.sp.sterne(3, v, 0.05 * this.m, { g: 0 }); this.sp.ton.spiel('plopp', { laut: 0.2 }); }
  zieh(f, weg, tipp = false) {
    if (this.phase !== 'putzen' || !this._finger(this.z)) return; const m = this.m; for (const a of 'xy') { const M = n[a]; this.z[a] = klemme(this.z[a], M - 0.75 * m, M + 0.75 * m); } if (tipp) { this.schrubb = 0.5; this._schrubben(this.z, 0.5); this.klang(); } else if (weg > 0.5) { this.schrubb = 0.25; this._schrubben(this.z, weg / 420); this.klang(); }
  }
  klang() { const sp = this.sp; if (sp.t - (this.kT ?? -9) < 0.17) return; this.kT = sp.t; sp.ton.spiel(Math.random() < 0.15 ? 'quietsch' : 'schaum', { laut: 0.4, rate: zufall(1.25, 1.7) }); if (Math.random() < 0.12) sp.ton.dino('summ', Math.round(sp.dino.groesse), { laut: 0.35 }); }
  /** putzt die nächsten Zähne; großzügig, damit kleine Finger immer etwas treffen */
  _schrubben(p, k) {
    const sp = this.sp, Z = sp.dino.zaehne, m = this.m; let nah = -1, nd = 0.3 * m; for (let i = 0; i < ZAHNZAHL; i++) { Z.ort(i, w); const a = Math.hypot(w.x - p.x, w.y - p.y); if (a < 0.075 * m) this._putz(i, k); else if (Z.dreck[i] > 0 && a < nd) { nd = a; nah = i; } } if (nah >= 0) this._putz(nah, k * 0.6);
    if (Math.random() < 0.35 && nd < 0.3 * m) { v.copy(p); v.z += 0.05 * m; sp.funken.stoss(1, v.x, v.y, v.z, { bild: 'blase', farbe: ['#ffffff', '#e4f6ff', '#ffe8fa'], gr: 0.07 * m, leben: 1.6, v: [0, 0.18 * m, 0.05 * m], streu: 0.2 * m, g: -0.1 * m, zieh: 1, dreh: 1 }, 0.05 * m); }
  }
  _putz(i, k) { const Z = this.sp.dino.zaehne; Z.wackel[i] = Math.max(Z.wackel[i], 0.35); if (Z.dreck[i] <= 0) { Z.schaum[i] = Math.min(1, Z.schaum[i] + k * 0.4); return; } Z.dreck[i] -= k; Z.schaum[i] = Math.min(1, Z.schaum[i] + k * 0.9); if (Z.dreck[i] > 0) return; Z.dreck[i] = 0; this.blitz(i, this.sauber++); const sp = this.sp; if (this.sauber === 2) sp.sag('zaehne_1'); else if (this.sauber === 6) { sp.sag('zaehne_2'); } else if (this.sauber === 4) sp.dino.wedeln = 1; }
  blitz(i, j) { const sp = this.sp, Z = sp.dino.zaehne, a = probe('marimba', LEITER[klemme(j, 0, 9)]); Z.wackel[i] = 1; sp.ton.spiel(a.auftrag, { laut: 0.5, rate: a.rate, streu: 0, hall: 0.25 }); Z.ort(i, v); w.subVectors(sp.kamera.c.position, v).normalize(); v.addScaledVector(w, 0.05 * this.m); sp.sterne(3, v, 0.075 * this.m, { g: 0, leben: 0.8, streu: 0.25 * this.m }); }
  gurgel(bl) { if (bl > 0) return false; const sp = this.sp, d = sp.dino; sp.ton.spiel('blubb', { laut: 0.32, rate: zufall(0.42, 0.72) }); if (Math.random() < 0.12) sp.ton.dino('summ', Math.round(d.groesse), { laut: 0.3, rate: 0.9 }); d.maulPunkt(v); if (Math.random() < 0.7) sp.funken.stoss(1, v.x + zufall(-0.12, 0.12) * this.m, v.y + 0.02 * this.m, v.z + 0.08 * this.m, { bild: 'blase', farbe: WASSER, gr: zufall(0.06, 0.12) * this.m, leben: 1.3, v: [0, 0.4 * this.m, 0.1 * this.m], streu: 0.15 * this.m, g: -0.15 * this.m }); return true; }
  update(dt) {
    const sp = this.sp, d = sp.dino; if (!this.an) return; this._folge(dt); d.mundHalt = naehern(d.mundHalt, this.mund, 7, dt); const pr = this.phase === 'gurgeln' || this.phase === 'backen'; d.backen = naehern(d.backen, this.dick ? 1 + (pr ? 0.12 * Math.sin(sp.t * 23) : 0) : 0, this.dick ? 6 : 14, dt); this.schrubb = Math.max(0, this.schrubb - dt);
    w.copy(sp.kamera.c.position); if (pr) w.y += 1.5 * this.m; d.schau(w, 1); const B = this.b, m = this.m, an = this.phase === 'putzen';
    if (an) { if (!sp.finger.da && !this.schrubb) this._ruhe(this.z); if (!sp.finger.da && sp.ruhe > 8) this._selbst(dt); }
    const zu = an ? 1 : 0; this.da = naehern(this.da, zu, 9, dt); B.visible = this.da > 0.02; if (B.visible) { B.position.x = naehern(B.position.x, this.z.x, 17, dt); B.position.y = naehern(B.position.y, this.z.y, 17, dt); B.position.z = naehern(B.position.z, this.z.z + 0.045 * m, 17, dt); const r = this.schrubb > 0 ? 1 : 0; B.rotation.order = 'ZYX'; B.rotation.set(1.05, -0.12 + 0.1 * r * Math.sin(sp.t * 27), -0.98 + 0.05 * Math.sin(sp.t * 2.1) + 0.07 * r * Math.sin(sp.t * 31)); B.position.x += r * 0.022 * m * Math.sin(sp.t * 34); B.scale.setScalar(0.56 * m * this.da); }
    const C = this.becher, tr = this.phase === 'trinken'; C.visible = tr; if (tr) { d.maulPunkt(C.position); const u = this.trink; C.position.x += mische(0.6, 0.24, Math.min(1, u * 2)) * m; C.position.y += mische(-0.16, 0.0, Math.min(1, u * 2)) * m; C.position.z += 0.1 * m; C.rotation.set(0, 0, 1.25 * klemme(u * 2 - 0.6)); C.scale.setScalar(0.27 * m); }
  }
  /** Hilfe, wenn lange nichts passiert */
  _selbst(dt) { const Z = this.sp.dino.zaehne, i = REIHE.find((q) => Z.dreck[q] > 0); if (i === undefined) return; Z.ort(i, this.z); this.z.x += 0.03 * this.m * Math.sin(this.sp.t * 9); this.schrubb = 0.2; this._schrubben(v.copy(this.z).clone(), dt * 0.8); this.klang(); }
  zeig() { const sp = this.sp, Z = sp.dino.zaehne; sp.ui.hand((t) => { Z.ort(0, v); Z.ort(5, w); v.lerp(w, 0.5 + 0.5 * Math.sin(t * 2.6)); const p = sp.aufBild(v, (this.hp ??= {})); p.y += Math.sin(t * 9) * 10; p.druck = 0.8; return p; }, 5.5); }
  zeigBacken() { const sp = this.sp; sp.ui.hand((t) => { sp.dino.maulPunkt(v); v.x += 0.2 * this.m; v.y += 0.03 * this.m; const p = sp.aufBild(v, (this.hp ??= {})); p.druck = klemme(Math.sin(t * 5) * 1.5); return p; }, 5); }
  hinweis() { if (this.phase === 'putzen') { if (this.sp.redetNoch < 0) this.sp.sag('zaehne_1'); this.zeig(); return true; } if (this.phase === 'backen') { this.zeigBacken(); return true; } return true; }
  weg() { const d = this.sp.dino; if (!this.an) return; this.an = false; this.phase = null; this.dick = 0; this.b.visible = this.becher.visible = false; d.mundHalt = d.backen = 0; d.zaehne.sauber(); this.sp.ton.schleife('regen', 0); }
}
