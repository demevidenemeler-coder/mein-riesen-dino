import * as THREE from 'three';
import { hut, HUETE, Kiste } from '../welt/huete.js';
import { klemme, naehern, mische } from '../mathe.js';
import { hoehe } from '../welt/gelaende.js';
const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion();
/** Verkleidungskiste: antippen, ein Hut fliegt heraus und dem Dino auf den Kopf */
export class Verkleiden {
  constructor(sp) { this.sp = sp; this.kiste = new Kiste(); this.kiste.objekt.visible = false; sp.szene.add(this.kiste.objekt); this.huete = {}; this.auf = null; this.an = false; this.da = 0; this.flug = null; this.gr = 1; }
  _hole(name) { return (this.huete[name] ??= hut(name)); }
  /** sofort aufsetzen (oder null = nichts) */
  setze(name) { if (this.auf) this.sp.gross.kopfHalter.remove(this.huete[this.auf]); this.auf = name ?? null; if (name) { const o = this._hole(name); o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(1); this.sp.gross.kopfHalter.add(o); } }
  start() { const s = this.sp.dino.bau.s, o = this.kiste.objekt, x = -(1.0 + 0.33 * this.sp.dino.groesse) * s - 0.62, z = -1.75 * s - 0.35; this.gr = 0.74 * s + 0.25; o.position.set(x, hoehe(x, z) - 0.02, z); o.rotation.y = 0.3; this.an = true; this._flugWeg(); if (this.auf !== (this.sp.stand.hut ?? null)) this.setze(this.sp.stand.hut); }
  ende() { this._flugWeg(); }
  weg() { this.an = false; this.da = 0; this.kiste.objekt.visible = false; }
  _flugWeg() { if (!this.flug) return; this.sp.szene.remove(this.flug.o); if (this.flug.auf) this.setze(this.flug.name); this.flug = null; }
  zeigen(dt) { this.da = naehern(this.da, this.an ? 1 : 0, 9, dt); const o = this.kiste.objekt; o.visible = this.da > 0.02; if (!o.visible) return; o.scale.setScalar(this.gr * this.da); this.kiste.update(dt); if (this.flug) this._fliegt(dt); }
  getroffen(ray) { if (!this.an) return false; v.copy(this.kiste.objekt.position); v.y += 0.42 * this.gr; w.subVectors(v, ray.origin); const t = w.dot(ray.direction); return t > 0 && w.addScaledVector(ray.direction, -t).length() < 0.68 * this.gr; }
  tippe() {
    const sp = this.sp, st = sp.stand, d = sp.dino; if (this.flug) return; const i = st.hut ? HUETE.indexOf(st.hut) + 1 : 0, name = HUETE[i] ?? null; this.kiste.auf(1.5); sp.ton.spiel('knack', { laut: 0.3, rate: 0.7, seite: sp.seite(this.kiste.objekt.position) }); sp.ton.spiel('wurf', { laut: 0.4, verz: 0.1 }); d.schau(this.kiste.objekt.position, 1); sp.stufe.schauT = 1.4; v.copy(this.kiste.objekt.position); v.y += 0.6 * this.gr; sp.sterne(8, v, 0.13 * this.gr + 0.03, { v: [0, 1.6 * this.gr, 0], streu: 1.3 * this.gr });
    if (this.auf) { sp.ton.spiel('plopp', { laut: 0.35, verz: 0.15 }); d.kopfHalter.localToWorld(v.set(0, 0.5, 0.1)); sp.funken.stoss(7, v.x, v.y, v.z, { bild: 'staub', farbe: ['#ffffff', '#fff1c8'], gr: 0.3 * d.bau.s, leben: 0.6, streu: 0.8 * d.bau.s, zieh: 2, wachs: 1, a: 0.7 }); this.setze(null); }
    st.hut = name; sp.sichern(); if (!name) { sp.sag('hut_ohne', { unterbrich: true }); d.tu('nicken'); sp.ton.dino('piep2', d.groesse, { verz: 0.3 }); return; }
    const o = this._hole(name); sp.szene.add(o); this.flug = { o, name, t: 0, auf: true, von: this.kiste.objekt.position.clone().setY(this.kiste.objekt.position.y + 0.4 * this.gr) }; this._fliegt(0);
  }
  _fliegt(dt) {
    const sp = this.sp, d = sp.dino, f = this.flug, D = 0.85 * (d.groesse > 1.5 ? 1.2 : 1); f.t += dt; const u = Math.min(1, f.t / D), k = d.bau.s * d.bau.ko; d.kopfHalter.getWorldPosition(v); f.o.position.lerpVectors(f.von, v, u * u * (3 - 2 * u)); f.o.position.y += Math.sin(u * Math.PI) * 1.5 * d.bau.s + 0.9 * k * Math.sin(Math.min(1, u * 1.1) * Math.PI) * 0.4; d.kopfHalter.getWorldQuaternion(q); f.o.rotation.set(0, (1 - u) * 9, (1 - u) * 0.6); f.o.quaternion.premultiply(q); f.o.scale.setScalar(mische(0.35, 1, klemme(u * 1.5)) * k); d.schau(f.o.position, 1); sp.stufe.schauT = 0.8;
    if (u < 1) return; const name = f.name; sp.szene.remove(f.o); this.flug = null; this.setze(name); d.yFeder.v = -0.9; d.tu(name === 'brille' ? 'nicken' : 'staunen'); d.wedeln = 1; sp.stufe.wedT = 2; sp.ton.spiel('plopp', { laut: 0.6 }); sp.ton.spiel('funkeln', { laut: 0.32 }); sp.ton.dino(d.groesse < 1.5 ? 'freude' : 'gruss', d.groesse, { verz: 0.15 }); d.kopfHalter.localToWorld(v.set(0, 0.6, 0.1)); sp.sterne(10, v, 0.2 * d.bau.s + 0.02, { g: 0 }); sp.sag('hut_' + name, { unterbrich: true }); d.schau(sp.kamera.c.position, 1); sp.stufe.schauT = 2; sp.stufe.schauZiel = 'du'; if (sp.kind.akt === null) sp.kind.huepf(1);
  }
  zeig() { const sp = this.sp; this.kiste.auf(0.5); sp.ui.hand((t) => { v.copy(this.kiste.objekt.position); v.y += 0.4 * this.gr; const p = sp.aufBild(v, (this.hp ??= {})); p.druck = klemme(Math.sin(t * 5) * 1.5); return p; }, 5); }
}
