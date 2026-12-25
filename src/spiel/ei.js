import * as THREE from 'three';
import { Ei as EiDing } from '../welt/dinge.js';
import { klemme, naehern, weich, zufall, kurve } from '../mathe.js';
import { TUPFEN, SCHALE } from './fund.js';
const v = new THREE.Vector3(), w = new THREE.Vector3(), HELL = ['#fdf3d8', '#e9f7e6', '#38a89e', '#fa9a52'];
/** Das Ei: streicheln, wackeln, klopfen, schlüpfen */
export class Ei {
  constructor(sp) { this.sp = sp; }
  start() {
    const sp = this.sp, d = sp.dino, zw = (this.zw = sp.zweites); this.hell = zw ? SCHALE : HELL; d.farbe(sp.profil.farbe, null); d.farbeAb(); d.extra = 0.62; sp.groesse(0); d.setzePosition(0, 0, 0.15); d.haltung('liegt', 50); d.objekt.visible = false; d.pflege.fill(0); d.pflegeZeigen(); this.ei?.objekt.removeFromParent(); this.hut?.removeFromParent(); this.hut = null;
    this.ei = new EiDing(zw ? TUPFEN : undefined); sp.szene.add(this.ei.objekt); this.ei.objekt.position.set(0, d.boden(0, 0) + 0.02, 0); this.u = 0; this.klopfT = 3; this.stand = 0; this.geschluepft = false; this.reibe = 0;
    sp.nest.visible = true; sp.nest.position.set(0, d.boden(0, 0), 0); sp.nest.scale.setScalar(0.92); sp.matsch.visible = false; sp.loecher([0, 0, 0.9], null, [0, 0.5, 1.5]); sp.w.himmel.setze(0); sp.w.radius = zw ? 5.5 : 2.6; sp.kindSetze(1.12, 0.42, -0.75); sp.kind.haltung('steht'); sp.kindSchaut = null; this.schau = new THREE.Vector3(0, 0.75, 0);
    sp.kamera.soll(zw ? { x: 0.05, y: 0.72, z: 0, ab: 4.9, hoch: 0.15, gier: 0.12 } : { x: 0.22, y: 0.52, z: 0, ab: 4.1, hoch: 0.19, gier: 0.12 }); sp.kamera.sofort(); sp.ton.musik.spiele('wiese'); sp.ton.schleife('wind', 0.1); sp.ton.dinoVorrat(0); const self = this;
    if (zw) { sp.abl.starte((function* () { yield 0.9; sp.kind.haltung('zeigt'); sp.kindSchaut = self.schau; yield sp.sag('ei2_nest', { unterbrich: true }) + 0.5; sp.kind.haltung('steht'); sp.kindSchaut = null; if (self.u < 0.1) { sp.sag('ei_streicheln'); self.zeigeHand(); } })()); return; }
    sp.abl.starte((function* () { yield 0.8; sp.kind.haltung('winkt'); yield sp.sag('start_hallo') + 0.6; sp.kind.haltung('zeigt'); sp.kindSchaut = self.schau; yield sp.sag('ei_schau') + 0.5; sp.kind.haltung('steht'); sp.kindSchaut = null; if (self.u < 0.1) { sp.sag('ei_streicheln'); self.zeigeHand(); } })());
  }
  zeigeHand() { const sp = this.sp, p = {}; sp.ui.hand((t) => { v.set(Math.sin(t * 3.4) * 0.3, 0.72 + 0.1 * Math.cos(t * 3.4), 0.4); sp.aufBild(v, p); p.druck = 0.6; return p; }, 5.5); }
  hinweis() { if (this.geschluepft) { if (this.hut) { this.sp.ui.hand((t) => { this.sp.aufBild(this.sp.dino.kopfWelt, (this.hp ??= {})); this.hp.druck = Math.max(0, Math.sin(t * 5)); return this.hp; }, 4); return true; } return false; } this.sp.sag('ei_streicheln'); this.zeigeHand(); return true; }
  amEi(f) { const r = f.ray, o = r.origin, d = r.direction; v.set(0, 0.6, 0).sub(o); const t = v.dot(d); w.copy(o).addScaledVector(d, t); const e = Math.hypot(w.x, w.z), y = w.y - 0.58; return e * e / 0.3 + y * y / 0.46 < 1 ? w : null; }
  runter(f) {
    const sp = this.sp; if (this.geschluepft) { const h = sp.dino.treffer(f.ray); if (h) this.hutAb(); else if (this.zw && sp.gross.treffer(f.ray)) { sp.zwerg.pusten(); sp.dino.yFeder.v = 1.2; if (this.hut) this.hutAb(); } return; }
    const p = this.amEi(f); if (p) { this.ei.stups(-0.7 - p.y * 0.4, (p.x > 0 ? -1 : 1) * 1.3); this.ei.beule = 1; sp.ton.spiel('tipp', { laut: 0.5, rate: 0.9 }); this.mehr(0.035); this.warm(p); } else this.anders(f);
  }
  anders(f) { const sp = this.sp; if (this.zw && sp.gross.treffer(f.ray)) { sp.zwerg.pusten(); this.ei.stups(-1.6, 0.8); sp.ton.dino('summ', 2, { laut: 0.4 }); return; } if (sp.boden(v)) { sp.sterne(4, v.addScaledVector(f.ray.direction, -0.2), 0.08); sp.ton.spiel('plopp', { laut: 0.25, rate: zufall(0.9, 1.4) }); this.ei?.stups(0.25, zufall(-0.4, 0.4)); } }
  zieh(f, weg) { if (this.geschluepft) return; const p = this.amEi(f); if (!p) return; this.ei.stups(f.dy * 0.0028, -f.dx * 0.0042); this.mehr(weg / 5200); this.reibe += weg; if (this.reibe > 90) { this.reibe = 0; this.warm(p); if (Math.random() < 0.3) this.sp.ton.dino('schnurr', 0, { laut: 0.14, rate: 1.25 }); } }
  warm(p) { const sp = this.sp; v.copy(p).addScaledVector(sp.finger.ray.direction, -0.55); sp.funken.stoss(1, v.x, v.y, v.z, { bild: 'herz', farbe: ['#ff8fa3', '#ffb84d', '#ff5d7a'], gr: 0.13, leben: 1.2, v: [0, 0.5, 0], streu: 0.2, zieh: 0.6, wachs: 0.5 }); }
  mehr(x) { if (this.u >= 1) return; const a = this.u, sp = this.sp; this.u = Math.min(1, a + x); for (const [i, s] of [0.16, 0.36, 0.56, 0.78].entries()) if (a < s && this.u >= s) { this.klopfe(2 + (i > 1)); if (i > 0) { sp.ton.spiel('knack', { laut: 0.55 }); this.splitter(5); } if (i === 0) sp.sag('ei_klopf_1'); if (i === 1) sp.sag('ei_klopf_2'); if (i === 2) sp.sag('ei_risse'); if (i === 1 || i === 3) sp.kind.haltung('staunt'); sp.zwerg.reagiere('klopf'); } if (this.u >= 1) this.schluepfe(); }
  klopfe(n) { const self = this, sp = this.sp; sp.abl.starte((function* () { for (let i = 0; i < n && !self.geschluepft; i++) { self.ei.stups(zufall(-1.6, 1.6), zufall(-1, 1) < 0 ? -2.4 : 2.4); self.ei.beule = 1; sp.ton.spiel('klopf', { laut: 0.7, rate: 0.9 + i * 0.05 }); yield 0.24; } if (self.u > 0.3) sp.ton.dino('piep', 0, { laut: 0.22, rate: 0.95 }); })()); this.klopfT = zufall(3, 4.6) - this.u * 1.6; }
  splitter(n) { const s = this.sp; s.funken.stoss(n, 0, 0.85, 0.25, { bild: 'kruemel', farbe: this.hell, gr: 0.07, leben: 1.1, v: [0, 1.3, 0.5], streu: 1.1, g: 6, dreh: 8, landet: s.dino.boden }, 0.25); }
  schluepfe() {
    const sp = this.sp, d = sp.dino, self = this, ei = this.ei; this.geschluepft = true; sp.ui.hand(null); sp.finger.taste = null;
    sp.abl.starte((function* () {
      sp.kindSchaut = self.schau; sp.kind.haltung('staunt'); sp.kamera.soll({ x: self.zw ? 0 : 0.12, y: self.zw ? 0.66 : 0.55, z: 0, ab: self.zw ? 4.3 : 3.5, hoch: self.zw ? 0.14 : 0.17, gier: 0.1, tempo: 2 });
      for (let i = 0; i < 9; i++) { ei.stups(zufall(-1, 1) * (1 + i * 0.3), (i & 1 ? 1 : -1) * (1.6 + i * 0.32)); ei.beule = 0.8; ei.u.uGlut.value = i / 9; if (i % 2 === 0) sp.ton.spiel('klopf', { laut: 0.6, rate: 1 + i * 0.03 }); if (i % 3 === 1) { sp.ton.spiel('knack', { laut: 0.5 }); self.splitter(4); } yield 0.15; }
      yield 0.35; sp.ton.spiel('platzen', { laut: 0.9 }); sp.ton.spiel('funkeln', { laut: 0.5, verz: 0.15 }); ei.oeffnen(); ei.wx.x = ei.wz.x = ei.wx.v = ei.wz.v = 0; d.objekt.visible = true; d.haltung('liegt', 40); d.wach = 1; self.splitter(26); v.set(0, 0.85, 0); sp.sterne(18, v, 0.13); sp.w.radius = self.zw ? 5.5 : 2.8; sp.zwerg.reagiere('da');
      // Deckel fliegt hoch, das Baby reckt sich, der Deckel landet als Hut auf dem Kopf
      const de = ei.deckel; d.haltung('steht', 3); d.schau(sp.kamera.c.position, 0.8); d.tu('blinzeln'); sp.ton.spiel('wurf', { laut: 0.35, rate: 1.3 }); let gelandet = false;
      const m = new THREE.Object3D(); sp.szene.add(m);
      yield* sp.abl.gleite(1.25, (u) => { d.extra = 0.62 + 0.14 * weich(0, 1, u); d.setzeGroesse(0); de.position.y = 1.15 * 4 * u * (1 - u) * 0.95; de.rotation.set(u * 6.283, 0, Math.sin(u * 3.14) * 0.5); de.scale.setScalar(1 - 0.36 * weich(0.1, 0.9, u)); d.kopfHalter.getWorldPosition(v); const z = weich(0.45, 1, u); de.position.x = v.x * z; de.position.z = (v.z - 0.02) * z; de.position.y += (v.y + 0.02 - 0.7 * 0.64 - de.position.y + 0.9 * (1 - u)) * z; if (u > 0.93 && !gelandet) { gelandet = true; sp.ton.spiel('klopf', { laut: 0.6, rate: 0.75 }); d.yFeder.v = -2.6; } });
      m.removeFromParent(); de.removeFromParent(); self.hut = de; d.kopfHalter.add(de); const s = 0.64 / (d.bau.s * d.bau.ko); de.scale.setScalar(s); de.rotation.set(-0.12, 0, 0.14); de.position.set(0, 0.36 - 0.7 * s + 0.02, 0.02);
      d.tu('stupsen'); yield 0.35; sp.ton.dino('piep2', 0); d.wedeln = 0.9; yield 0.7; sp.kind.haltung('jubelt'); sp.kindSchaut = null; sp.sag(self.zw ? 'ei2_da' : 'ei_geschluepft', { unterbrich: true }); sp.herzen(6); d.tu('freuen'); sp.ton.dino('freude', 0); yield 1.6;
      // Schale zerfällt, Baby tapst heraus
      sp.ton.spiel('knack', { laut: 0.6 }); self.splitter(18); yield* sp.abl.gleite(0.5, (u) => { ei.schale.scale.set(1 + u * 0.25, 1 - u * 0.98, 1 + u * 0.25); d.extra = 0.76 + 0.24 * u; d.setzeGroesse(0); }); ei.schale.visible = false; sp.kind.haltung('steht');
      const lauf = sp.laufe(0.35, 0.95, { tempo: 0.55 }); yield* lauf; yield* sp.drehe(0.35); sp.kamera.soll({ x: self.zw ? 0.2 : 0.45, y: 0.62, z: 0.8, ab: self.zw ? 4.2 : 3.6, hoch: 0.15, gier: 0.16, tempo: 1.6 }); sp.zwerg.reagiere('freu'); d.tu('niesen', { staerke: 0.5, tempo: 1.4 }); yield 0.75; sp.ton.dino('nies', 0, { laut: 0.35, rate: 1.2 }); yield 0.7;
      if (self.hut) { sp.sag('ei_hut'); d.tu('staunen'); d.schau(v.copy(d.kopfWelt).add(w.set(0, 2, 0.4)), 1); } let zeit = 0; self.beule = 0; yield () => (zeit += sp.dt) > 7 || !self.hut; if (self.hut) self.hutAb(); yield 1.7; if (self.zw) sp.stand.klein.z = 'farbe'; else sp.stand.stufe = 'farbe'; sp.sichern(); sp.setze('farbe');
    })());
  }
  hutAb() { const sp = this.sp, d = sp.dino, h = this.hut, hell = this.hell; if (!h) return; this.hut = null; sp.ui.hand(null); sp.szene.attach(h); const x0 = h.position.x, y0 = h.position.y, z0 = h.position.z; sp.ton.spiel('plopp', { laut: 0.6 }); d.tu('stupsen'); sp.ton.dino('piep2', 0); d.schau(sp.kamera.c.position, 1); const b = d.boden; sp.abl.starte((function* () { yield* sp.abl.gleite(0.8, (u) => { h.position.set(x0 - 1.0 * u, y0 + 2.4 * u - 3.1 * u * u - u * (y0 - 0.02) * u * 0.4, z0 + 0.1 * u); h.rotation.z += 0.09; h.position.y = Math.max(h.position.y, b(h.position.x, h.position.z) - 0.35); }); sp.ton.spiel('klopf', { laut: 0.4 }); sp.funken.stoss(8, h.position.x, 0.2, h.position.z, { bild: 'kruemel', farbe: hell, gr: 0.06, leben: 0.8, v: [0, 1, 0], streu: 0.8, g: 6 }, 0.1); yield* sp.abl.gleite(0.35, (u) => h.scale.multiplyScalar(1 - 0.35 * u)); h.removeFromParent(); })()); }
  update(dt) {
    const sp = this.sp; this.ei.update(dt); this.ei.u.uRiss.value = naehern(this.ei.u.uRiss.value, this.u * 1.02, 5, dt); if (!this.geschluepft) this.ei.u.uGlut.value = naehern(this.ei.u.uGlut.value, 0.2 + this.u * 0.16 + (sp.finger.da ? 0.22 : 0) + 0.06 * Math.sin(sp.t * 3), 5, dt);
    if (!this.geschluepft) { this.klopfT -= dt; if (this.klopfT < 0 && this.u > 0.1) this.klopfe(1 + (Math.random() < 0.5)); if (sp.kind.name === 'staunt' && sp.redetNoch < 0) sp.kind.haltung('steht'); }
  }
  falter() { const q = this.sp.fz, t = this.sp.t * 0.5; q.set(Math.sin(t) * 1.1, 1.25 + 0.2 * Math.sin(t * 2.3), 0.3 + Math.cos(t * 1.3) * 0.5); return true; }
  ende() { this.ei.objekt.removeFromParent(); this.hut?.removeFromParent(); this.hut = null; this.sp.dino.extra = 1; this.sp.groesse(0); this.sp.dino.objekt.visible = true; this.sp.kindSchaut = null; }
}
