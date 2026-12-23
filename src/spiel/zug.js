import * as THREE from 'three';
import { zugBauen, schienen, RAD } from '../welt/zugmodell.js';
import { aufGleis, gleis } from '../welt/gleis.js';
import { Figur } from '../kind/figur.js';
import { klemme, naehern, zufall, winkel } from '../mathe.js';
export const Z = 1.7, S0 = 57.5, SCHUB = 22.5; // Maßstab, Stelle am Fuß des Bergs, Weg bis oben
const TEMPO = 5.2, HOCH = 0.3, p = {}, m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), w = new THREE.Vector3(), ACHSE = new THREE.Vector3(1, 0, 0), WEND = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
/** Kleine Bahn, die immer ihre Runde fährt. Am Berg bleibt sie stecken, wenn ein Riese in der Nähe helfen kann */
export class Zug {
  constructor(sp) {
    this.sp = sp; const b = zugBauen(); this.wagen = b.wagen; this.gast = b.gast; this.raeder = b.raeder; this.orte = b.orte; for (const g of b.wagen) { g.o.scale.setScalar(Z); g.o.rotation.order = 'YXZ'; sp.szene.add(g.o); } sp.szene.add(b.raeder, schienen(Z));
    const a = (this.affe = new Figur('affe')); a.objekt.scale.setScalar(1.45); a.objekt.position.set(0, 1.5, 0.1); a.objekt.rotation.y = 0.35; b.wagen[1].o.add(a.objekt); a.haltung('winkt'); a.blick = null;
    this.s = 118; this.v = TEMPO; this.z = 'faehrt'; this.stecken = false; this.dreh = 0; this.puff = 0; this.t = 0; this.hoch = new Float32Array(b.wagen.length); this.hv = new Float32Array(b.wagen.length); this.tutT = 5; this.setze();
  }
  get hinten() { return this.s - (this.wagen[3].ab + 1.42) * Z; }
  setze() {
    this.wagen.forEach((g, i) => { aufGleis(this.s - g.ab * Z, p); g.o.position.set(p.x, p.y + HOCH + this.hoch[i], p.z); g.o.rotation.set(-Math.asin(p.steig), p.gier, 0.012 * Math.sin(this.t * 9 + i * 1.7) * klemme(this.v / 3)); g.o.updateMatrix(); });
    let k = 0; for (const [i, z] of this.orte) for (let s = 1; s >= -1; s -= 2) { q.setFromAxisAngle(ACHSE, this.dreh); if (s < 0) q.multiply(WEND); v.set(s * 0.56, RAD, z); w.set(1, 1, 1); m.compose(v, q, w).premultiply(this.wagen[i].o.matrix); this.raeder.setMatrixAt(k++, m); } this.raeder.instanceMatrix.needsUpdate = true;
  }
  ort(o, i = 0) { return o.copy(this.wagen[i].o.position); }
  /** welcher Wagen liegt unter dem Finger? sonst -1 */
  /** steht ein Wagen an dieser Stelle? (Wasserstrahl) */
  getroffenBei(p, r) { return this.wagen.findIndex((g) => Math.hypot(g.o.position.x - p.x, g.o.position.z - p.z) < r); }
  getroffen(ray, gr = 2.5) { let b = -1, bt = 1e9; this.wagen.forEach((g, i) => { w.copy(g.o.position); w.y += 2; w.sub(ray.origin); const t = w.dot(ray.direction); if (t > 0 && t < bt && w.addScaledVector(ray.direction, -t).length() < Math.max(gr, t * 0.045)) { bt = t; b = i; } }); return b; }
  huepf(i, h = 4) { this.hv[i] = h; }
  tut(laut = 0.5, rate = 1) { const sp = this.sp, o = this.wagen[0].o.position, d = o.distanceTo(sp.kamera.c.position); sp.ton.spiel('tuut', { laut: laut * klemme(34 / d, 0.12, 1), rate, hall: 0.35, seite: sp.seite(o) }); this.wolke(5, 1.1); }
  wolke(n, gr = 0.8, f = ['#ffffff', '#f3f6f8', '#e9eef2']) { const l = this.wagen[0].o; v.set(0, 2.55, 0.78); l.localToWorld(v); this.sp.funken.stoss(n, v.x, v.y, v.z, { bild: 'staub', farbe: f, gr, leben: 1.7, v: [0, 2.3, 0], streu: 0.45, zieh: 1.1, wachs: 1.6, a: 0.75 }, 0.12); }
  /** Antippen, egal wo: tuten und hüpfen */
  freu(i) { const sp = this.sp; this.tut(0.55, zufall(0.95, 1.1)); this.wagen.forEach((_, k) => sp.abl.starte((function* (z) { yield Math.abs(k - i) * 0.09; z.huepf(k, 4.2); })(this))); this.affe.huepf(2); this.ort(v, i); v.y += 4; sp.herzen(3, v); }
  update(dt) {
    const sp = this.sp, d = sp.dino; this.t += dt; const nacht = sp.w.himmel.hell < 0.7, vorn = this.s; let ziel = this.z === 'faehrt' ? TEMPO : this.z === 'rollt' ? 9 : 0; if (nacht || sp.stufeName === 'ei' || sp.stufeName === 'farbe') ziel = 0;
    if (this.z === 'faehrt' && sp.stufeName === 'ritt') { aufGleis(this.s + 9, p); const dx = p.x - d.pos.x, dz = p.z - d.pos.z; if (dx * dx + dz * dz < 64) { ziel = 0; if ((this.tutT -= dt) < 0) { this.tutT = zufall(3, 5); this.tut(0.5, 1.12); } } }
    if (this.z === 'rollt' && (this.rollT -= dt) < 0) this.z = 'faehrt'; if (this.z !== 'schub') { this.v = naehern(this.v, ziel, ziel < this.v ? 2.2 : 0.9, dt); this.s += this.v * dt; } if (this.s > gleis.laenge) this.s -= gleis.laenge;
    if (this.z === 'faehrt' && this.stecken && vorn < S0 && this.s >= S0 - 3.5) { this.z = 'steckt'; this.v = 0; this.s0 = this.s; this.steckT = 0; }
    let rad = this.v * dt; if (this.z === 'steckt') { this.steckT += dt; const u = this.steckT % 2.6, an = u < 1.5 ? Math.sin((u / 1.5) * Math.PI) : 0; this.s0 = naehern(this.s0, S0, 1, dt); this.s = this.s0 + 0.55 * an; rad = an > 0.1 ? 7 * dt : 0; if (an > 0.3) this.puff += dt * 6; if (u < 1.5 && Math.floor(this.steckT / 2.6) !== this.schnaufNr) { this.schnaufNr = Math.floor(this.steckT / 2.6); this.klang('dampf', 0.4, 0.8); this.klang('dampf', 0.35, 0.85, 0.3); this.klang('dampf', 0.3, 0.9, 0.6); } }
    this.dreh += rad / (RAD * Z); this.puff += rad * 0.55; while (this.puff > 1) { this.puff--; const c = sp.kamera.c.position, o = this.wagen[0].o.position; if (c.distanceToSquared(o) < 8100) { this.wolke(1, this.z === 'steckt' ? 1 : 0.8, this.z === 'steckt' ? ['#c9d0d6', '#e3e8ec'] : undefined); if (this.z !== 'steckt') this.klang('dampf', 0.24, this.taktNr++ % 2 ? 1 : 0.92); } }
    for (let i = 0; i < this.hoch.length; i++) { this.hv[i] -= 22 * dt; this.hoch[i] += this.hv[i] * dt; if (this.hoch[i] < 0) { this.hoch[i] = 0; this.hv[i] = this.hv[i] < -2.5 ? -this.hv[i] * 0.25 : 0; } } for (let i = 0; i < this.gast.length; i++) { const g = this.gast[i], b = Math.sin(this.t * 5.4 + i * 1.9); g.position.y = 1.5 + 0.05 * Math.abs(b); g.rotation.z = 0.07 * b; this.schaue(g, i < 2 ? 2 : 3, 0.55 - 0.2 * (i % 2), dt); } this.schaue(this.affe.objekt, 1, 0.9, dt);
    if (this.wagen[1].o.position.distanceToSquared(sp.kamera.c.position) < 8100) this.affe.update(dt); this.setze();
  }
  /** Fahrgäste drehen sich zum Betrachter */
  schaue(o, i, k, dt) { const c = this.sp.kamera.c.position, g = this.wagen[i].o; o.rotation.y += winkel(k * winkel(Math.atan2(c.x - g.position.x, c.z - g.position.z) - g.rotation.y) - o.rotation.y) * (1 - Math.exp(-3 * dt)); }
  taktNr = 0;
  klang(n, laut, rate = 1, verz = 0) { const sp = this.sp, o = this.wagen[0].o.position, d = o.distanceTo(sp.kamera.c.position); if (d < 75) sp.ton.spiel(n, { laut: laut * klemme(30 / d, 0.15, 1), rate, verz, seite: sp.seite(o), hall: 0.15 }); }
}
