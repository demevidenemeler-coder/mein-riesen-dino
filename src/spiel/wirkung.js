import * as THREE from 'three';
import { Blasen, ZFARBE } from '../welt/suppe.js';
import { klemme, winkel, mische, naehern, zufall, waehle } from '../mathe.js';
import { hoehe } from '../welt/gelaende.js';
const v = new THREE.Vector3(), w = new THREE.Vector3(), n = new THREE.Vector3();
const KLEIN = [0.55, 0.45, 0.32], GROSS = [1.75, 1.5, 1.2];
/** Was die Zaubersuppe mit dem Dino macht. Alle Wirkungen können gleichzeitig laufen; k = 1–3 (wie oft die Zutat im Topf war) */
export class Wirkung {
  constructor(sp) { this.sp = sp; this.an = {}; this.lift = 0; this.liftV = 0; this.gr = 1; this.grV = 0; this.bunt = 0; this.nacht = 0; this.glut = 0; this.blasen = new Blasen(sp.szene); this._schein(); this.boden = (x, z) => hoehe(x, z) + this.lift; }
  /** goldener Schein um den Dino und auf der Wiese */
  _schein() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [p, a] of [[0, 1], [0.25, 0.62], [0.55, 0.2], [0.8, 0.05], [1, 0]]) g.addColorStop(p, `rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c), o = { map: t, color: '#ffb23c', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false };
    this.hof = new THREE.Sprite(new THREE.SpriteMaterial(o)); this.fleck = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ ...o, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.hof.visible = this.fleck.visible = false; this.sp.szene.add(this.hof, this.fleck);
  }
  get d() { return this.sp.dino; }
  get laeuft() { return Object.keys(this.an).length > 0; }
  /** Stimme passend zur Größe: winzig piepst, riesig brummt */
  laut(name, o = {}) { return this.sp.ton.dino(name, this.d.groesse, { ...o, rate: (o.rate ?? 1) * klemme(Math.pow(this.gr, -0.75), 0.68, 1.9) }); }
  start(art, k = 1) {
    const sp = this.sp, d = this.d, q = (this.an[art] = { k, t: 0, n: 0 }), s = d.bau.s; d.hautPunkt(0, v); for (let i = 0; i < 26; i++) { d.hautPunkt((Math.random() * d.NP) | 0, v); sp.funken.neu(v.x, v.y, v.z, { bild: i % 3 ? 'stern' : 'funke', farbe: ZFARBE[art], gr: 0.26 * s, leben: 0.9, v: [0, 0.8 * s, 0], streu: 1.3 * s, zieh: 1.5, dreh: 3 }); } sp.ton.spiel('zauber', { laut: 0.35, rate: zufall(0.95, 1.1) });
    if (art === 'wolke') { d.boden = this.boden; d.haltung('schwebt', 4); sp.ton.spiel('hui', { laut: 0.4, rate: [1.3, 1.1, 0.9][Math.round(d.groesse)] }); d.wedeln = 1; }
    if (art === 'keks') { q.ziel = 'klein'; q.w = 3.4; this._boing(); }
    if (art === 'chili') q.w = 0.1; if (art === 'tropfen') q.w = 0.1; if (art === 'stern') sp.ton.spiel('funkeln', { laut: 0.4 }); if (art === 'lolli') sp.ton.spiel('funkeln', { laut: 0.3, rate: 0.8 });
  }
  _boing() { const q = this.an.keks, g = q.ziel === 'gross'; this.sp.ton.spiel('huepf', { laut: 0.6, rate: g ? 0.6 : 1.5 }); if (g) { this.sp.ton.spiel('wachsen', { laut: 0.18, rate: 2.4 }); if (this.d.groesse > 1.5) this.sp.kamera.schuettel(0.6); } }
  /** alles klingt ab; danach ist er wieder wie vorher */
  aus() { for (const a in this.an) if (a === 'wolke') this.d.haltung('steht', 5); this.an = {}; }
  /** sofort alles zurücksetzen */
  weg() {
    const d = this.sp.gross, u = d.material.userData.u; this.an = {}; this.lift = this.liftV = 0; this.bunt = this.glut = 0; u.uBunt.value = u.uLicht.value = 0; this.hof.visible = this.fleck.visible = false; if (d.boden === this.boden) d.boden = hoehe; if (this.gr !== 1) { this.gr = 1; this.grV = 0; d.extra = 1; d.setzeGroesse(d.groesse); } if (this.nacht > 0) { this.nacht = 0; this.sp.w.himmel.setze(0); this.sp.ton.schleife('grillen', 0); } this.blasen.weg(); d.gierV = 0; d.zappeln = 0; }
  // ---- Antippen ----
  /** true, wenn der Finger etwas getroffen hat */
  tippe(ray) {
    const sp = this.sp, d = this.d, s = d.bau.s; let b = null, bd = 1e9; for (const q of this.blasen.l) { if (!q.an) continue; w.subVectors(q.p, ray.origin); const t = w.dot(ray.direction); if (t > 0 && t < bd && w.addScaledVector(ray.direction, -t).length() < q.r * 1.35 + 0.05 * s) { bd = t; b = q; } } if (b) { this.platz(b, 1); return true; }
    const h = d.treffer(ray, 1.25); if (!h) return false; const a = this.an; sp.herzen(2, h.punkt); d.schau(sp.kamera.c.position, 1); if ((this.lachT ?? 0) <= 0) { this.lachT = 0.9; this.laut('lach', { laut: 0.55 }); if (!d.tut('niesen')) d.tu('kichern'); }
    if (a.wolke) { this.liftV += 1.5 * s; this.dreh = (this.dreh ?? 0) + (Math.random() < 0.5 ? -1 : 1) * 5.5; sp.ton.spiel('huepf', { laut: 0.35 }); }
    if (a.lolli) { a.lolli.schub = 1; } if (a.stern) { this.stoss = 1; sp.sterne(14, h.punkt, 0.22 * s, { g: -0.2 * s, leben: 1.6, streu: 2 * s }); sp.ton.spiel('stern', { laut: 0.4, rate: zufall(0.9, 1.5) }); }
    if (a.keks && a.keks.t > 0.8) { a.keks.ziel = a.keks.ziel === 'klein' ? 'gross' : 'klein'; a.keks.w = Math.max(a.keks.w, 2.6); a.keks.t = 0; this._boing(); } if (a.tropfen) this.blubb(2); if (a.chili) a.chili.w = Math.min(a.chili.w, 0.35); return true;
  }
  platz(q, laut = 0.5) { q.an = false; const sp = this.sp, p = q.p; sp.ton.spiel('plopp', { laut: 0.5 * laut + 0.1, rate: zufall(1, 1.7), seite: sp.seite(p) }); sp.funken.stoss(9, p.x, p.y, p.z, { bild: 'tropfen', farbe: ['#c8f0ff', '#ffffff', '#ffc8ee', '#fff3b0'], gr: 0.36 * q.r, leben: 0.55, streu: 4.5 * q.r, g: 9 * q.r, zieh: 1.5 }, 0.5 * q.r); if (laut > 0.9) sp.sterne(2, p, 0.5 * q.r, { g: 0 }); }
  blubb(m) { const d = this.d, s = d.bau.s, k = d.groesse > 1.5 ? 0.8 : 1; d.maulPunkt(v); d.kopfHalter.getWorldDirection(w); for (let i = 0; i < m; i++) { n.set(w.x * zufall(1.2, 2.6) * s + zufall(-0.5, 0.5) * s, zufall(0.1, 0.9) * s, w.z * zufall(1.2, 2.4) * s + zufall(-0.2, 0.5) * s); this.blasen.neu(v, n, zufall(0.13, 0.27) * s * k); } this.sp.ton.spiel('blubb', { laut: 0.5, rate: zufall(0.8, 1.3) }); }
  niesen() {
    const sp = this.sp, d = this.d, self = this, q = this.an.chili, da = d.tu('niesen', { tempo: 1.35 }), at = 1.35 * d._at(); this.laut('niesAn', { rate: 1.25 }); sp.abl.starte((function* () { yield 1.42 / at; if (!self.an.chili) return; sp.stufen.heim.funkenNiesen('feuer'); if (self.an.wolke) { self.liftV += 1.6 * d.bau.s; self.dreh = (self.dreh ?? 0) + 3; } if (q.k > 1) { yield 0.35; if (self.an.chili) sp.stufen.heim.funkenNiesen('feuer'); } })()); return da;
  }
  update(dt) {
    const sp = this.sp, d = this.d, a = this.an, u = d.material.userData.u, s0 = d.bau.s / this.gr, t = sp.t; this.lachT = (this.lachT ?? 0) - dt; for (const k in a) a[k].t += dt;
    // Schweben
    const hz = a.wolke ? (0.85 + 0.45 * a.wolke.k) * s0 * (this.gr < 0.8 ? 1.25 : 1) * [1, 1, 0.75][Math.round(d.groesse)] + Math.sin(t * 1.6) * 0.1 * s0 : 0; if (a.wolke || this.lift > 0) { this.liftV += ((hz - this.lift) * (a.wolke ? 5 : 9) - this.liftV * (a.wolke ? 2.6 : 2.2)) * dt; this.lift += this.liftV * dt; if (!a.wolke && this.lift <= 0.01 * s0) { if (d.boden === this.boden) { d.boden = hoehe; sp.ton.spiel('schritt' + Math.round(d.groesse), { laut: 0.7 }); d.yFeder.v = -1.4; sp.kamera.schuettel(0.2 + 0.3 * d.groesse); sp.funken.stoss(14, d.pos.x, d.pos.y + 0.1 * s0, d.pos.z, { bild: 'staub', farbe: '#eee0b4', gr: 0.4 * s0, leben: 0.9, v: [0, 0.3 * s0, 0], streu: 1.2 * s0, zieh: 2.4, wachs: 1.2, a: 0.45 }, 0.5 * s0); } this.lift = this.liftV = 0; } this.lift = Math.max(0, this.lift);
      this.dreh = naehern(this.dreh ?? 0, 0, 1.6, dt); if (a.wolke) { d.gierV = this.dreh + klemme(winkel(0.42 - d.gier), -1, 1) * (1 - klemme(Math.abs(this.dreh) / 2)) * 1.1 + Math.sin(t * 0.7) * 0.2; if (Math.random() < 5 * dt) { v.copy(d.pos); sp.funken.neu(v.x + zufall(-0.5, 0.5) * s0, v.y + zufall(-0.1, 0.2) * s0, v.z + zufall(-0.4, 0.4) * s0, { bild: 'staub', farbe: '#ffffff', gr: 0.5 * s0, leben: 1.3, v: [0, -0.5 * s0, 0], streu: 0.2 * s0, wachs: 0.8, a: 0.6 }); } } }
    d.zappeln = naehern(d.zappeln, a.wolke ? 0.55 : 0, 4, dt);
    // winzig und riesig
    const G = Math.round(d.groesse); if (a.keks) { const q = a.keks; if ((q.w -= dt) < 0) { q.ziel = q.ziel === 'klein' ? 'gross' : 'klein'; q.w = 3.6; q.t = 0; this._boing(); this.beiGroesse?.(q.ziel); } } const ziel = a.keks ? (a.keks.ziel === 'klein' ? KLEIN[G] / (1 + 0.12 * (a.keks.k - 1)) : GROSS[G] * (1 + 0.06 * (a.keks.k - 1))) : 1;
    if (Math.abs(this.gr - ziel) > 0.0015 || Math.abs(this.grV) > 0.004) { this.grV += ((ziel - this.gr) * 60 - this.grV * 7.5) * dt; this.gr = klemme(this.gr + this.grV * dt, 0.2, 2.6); d.extra = this.gr; d.setzeGroesse(d.groesse); } else if (this.gr !== ziel) { this.gr = ziel; this.grV = 0; d.extra = ziel; d.setzeGroesse(d.groesse); }
    // Regenbogen
    this.bunt = naehern(this.bunt, a.lolli ? 1 : 0, 3, dt); if (this.bunt < 0.004) this.bunt = 0; u.uBunt.value = this.bunt; if (a.lolli) { const q = a.lolli; q.schub = naehern(q.schub ?? 0, 0, 1.2, dt); u.uBuntT.value -= dt * (0.22 + 0.16 * q.k + 1.6 * q.schub); if (Math.random() < (3 + 3 * q.k) * dt) { d.hautPunkt((Math.random() * d.NP) | 0, v); sp.funken.neu(v.x, v.y, v.z, { bild: waehle(['stern', 'note', 'herz']), farbe: ['#ff4f5e', '#ff9a3c', '#ffd93c', '#4fc96a', '#3fa7f0', '#a066e0'], gr: 0.26 * d.bau.s, leben: 1.2, v: [0, 0.7 * d.bau.s, 0], streu: 0.5 * d.bau.s, zieh: 1, dreh: 2 }); } }
    // Stern: Es wird dunkel, und er leuchtet
    const nz = a.stern ? 1.9 : 0; if (this.nacht !== nz) { const alt = this.nacht; this.nacht += klemme(nz - this.nacht, -1.1 * dt, 1.1 * dt); if (Math.abs(this.nacht - nz) < 0.004) this.nacht = nz; sp.w.himmel.setze(this.nacht); if (alt < 1 !== this.nacht < 1) sp.ton.schleife('grillen', this.nacht >= 1 ? 0.16 : 0); }
    this.stoss = naehern(this.stoss ?? 0, 0, 2.5, dt); this.glut = naehern(this.glut, a.stern ? 0.62 + 0.1 * a.stern.k + 0.1 * Math.sin(t * 3.2) + 0.4 * this.stoss : 0, 3, dt); if (this.glut < 0.004) this.glut = 0; u.uLicht.value = this.glut * 0.62; this.hof.visible = this.fleck.visible = this.glut > 0; if (this.glut > 0) { const s = d.bau.s, k = this.glut * klemme(this.nacht / 1.2); this.hof.position.copy(d.pos); this.hof.position.y += 1.35 * s; w.subVectors(this.hof.position, sp.kamera.c.position).normalize(); this.hof.position.addScaledVector(w, 1.6 * s); this.hof.scale.setScalar(6.6 * s * (1 + 0.05 * Math.sin(t * 2.3))); this.hof.material.opacity = 0.5 * k; this.fleck.position.set(d.pos.x, hoehe(d.pos.x, d.pos.z) + 0.03 * s, d.pos.z); this.fleck.scale.setScalar(6 * s); this.fleck.material.opacity = 0.34 * k / (1 + this.lift / s); } if (a.stern) { const q = a.stern, s = d.bau.s; q.n -= dt; if (q.n < 0) { q.n = 0.055; for (let i = 0; i < 1 + q.k; i++) { const b = t * 1.9 + (i * 6.283) / (1 + q.k), r = 1.35 * s; sp.funken.neu(d.pos.x + Math.cos(b) * r, d.pos.y + (1.1 + 0.55 * Math.sin(t * 1.3 + i * 2)) * s, d.pos.z + Math.sin(b) * r, { bild: Math.random() < 0.4 ? 'stern' : 'funke', farbe: ['#fff3a8', '#ffd23c', '#ffffff'], gr: 0.24 * s, leben: 0.8, v: [0, 0.1 * s, 0], streu: 0.12 * s, zieh: 1, dreh: 2 }); } } }
    // Funken niesen
    if (a.chili && (a.chili.w -= dt) < 0) { a.chili.w = this.niesen() + zufall(1.2, 2) / a.chili.k; }
    // Seifenblasen
    if (a.tropfen && (a.tropfen.w -= dt) < 0) { const q = a.tropfen; q.w = zufall(1.0, 1.6) / (0.7 + 0.3 * q.k); if (!d.tut('niesen')) { d.tu('ruelpsen', { tempo: 1.7, staerke: 0.75 }); const self = this; sp.abl.starte((function* () { yield 0.3 / (1.7 * d._at()); if (self.an.tropfen) self.blubb(1 + q.k); })()); } }
    this.blasen.update(dt, 0.3 * s0, (q) => this.platz(q, 0.35));
  }
}
