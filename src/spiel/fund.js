import * as THREE from 'three';
import { Ei } from '../welt/dinge.js';
import { hoehe, LICHTUNG as L } from '../welt/gelaende.js';
import { wind } from '../welt/pflanzen.js';
import { klemme, weich, zufall, mische, winkel } from '../mathe.js';
import { rutschbahn } from './rutschbahn.js';
const v = new THREE.Vector3(), w = new THREE.Vector3(), q0 = new THREE.Quaternion(), G = 1.75, VOR = 7.4, TIPPS = 3; // Größe des Eis, Abstand des Riesen vom Nest
export const TUPFEN = ['#ef86ad', '#a78be6'], SCHALE = ['#fdf3d8', '#f6e9fb', '#ef86ad', '#a78be6']; // das zweite Ei sieht anders aus als das erste
/** Ausritt: Auf einer Lichtung liegt ein zweites Ei. Der Riese schnuppert, nimmt es auf den Rücken und trägt es heim */
export class Fund {
  constructor(ritt) { this.r = ritt; this.sp = ritt.sp; this.z = 'weg'; this.l = Array.from({ length: 12 }, () => new THREE.Vector3()); this.sitz = new THREE.Vector3(); }
  _bau() {
    if (this.ei) return; const sp = this.sp, n = () => { const m = new THREE.Mesh(sp.nest.geometry, sp.nest.material); m.castShadow = m.receiveShadow = true; sp.szene.add(m); return m; }; this.ei = new Ei(TUPFEN); this.ei.objekt.scale.setScalar(G); sp.szene.add(this.ei.objekt); this.nest = n(); this.nest.scale.setScalar(G * 1.12); this.nest.position.set(L.x, hoehe(L.x, L.z), L.z); this.korb = n(); this.korb.scale.setScalar(G * 0.78);
  }
  start() { this.z = this.sp.stand.klein ? 'weg' : 'liegt'; if (this.z === 'weg') { if (this.ei) this._zeige(false, false, false); return; } this._bau(); this._zeige(true, true, false); this.ei.objekt.position.set(L.x, this.nest.position.y + 0.1, L.z); this.ei.objekt.quaternion.identity(); this.ei.u.uRiss.value = 0; this.klopfT = 3; this.funkT = 0; this.tipps = 0; }
  _zeige(ei, nest, korb) { this.ei.objekt.visible = ei; this.nest.visible = nest; this.korb.visible = korb; }
  weit() { const d = this.sp.dino.pos; return Math.hypot(d.x - L.x, d.z - L.z); }
  getroffen(ray) { if (this.z === 'weg') return false; w.copy(this.ei.objekt.position); w.y += 0.56 * G; w.sub(ray.origin); const t = w.dot(ray.direction); return t > 0 && w.addScaledVector(ray.direction, -t).length() < Math.max(1.25 * G, t * 0.05); }
  /** Klopfen von innen */
  klopf(n = 2, laut = 0.7) { const sp = this.sp, self = this; sp.abl.starte((function* () { for (let i = 0; i < n; i++) { self.ei.stups(zufall(-1.4, 1.4), i % 2 ? 2.2 : -2.2); self.ei.beule = 1; sp.ton.spiel('klopf', { laut, rate: 0.85 + i * 0.05, hall: 0.3, seite: sp.seite(self.ei.objekt.position) }); yield 0.24; } })()); }
  sterne(n, gr = 0.4) { v.copy(this.ei.objekt.position); v.y += G * 1.1; this.sp.sterne(n, v, gr, { v: [0, 1.6, 0], g: 0.4, leben: 1.7, streu: 2.2 }); }
  ruf() { const sp = this.sp, g = this.r.gesagt; this.klopf(3, 0.6); this.sterne(9, 0.6); if (g.fund_ruf) return; g.fund_ruf = sp.t; sp.abl.starte((function* () { yield 1.1; const z = sp.sag('fund_ruf'); yield z + 0.4; sp.sag('affen_folgen'); })()); }
  update(dt) {
    if (this.z === 'weg') return; const sp = this.sp, r = this.r; this.ei.update(dt); const e = this.weit(), nah = this.nest.visible && e < 45; wind.uLoch.value[0].set(...(nah ? [L.x, L.z, 1.05 * G] : this.loch ??= wind.uLoch.value[0].toArray()));
    this.klopfT -= dt; if (this.klopfT < 0) { this.klopfT = zufall(4, 7.5); const k = this.z === 'traegt' ? 0.45 : klemme(0.75 - e / 90, 0, 0.6); if (k > 0.05 && r.modus !== 'heim') this.klopf(2, k); }
    if (this.z === 'liegt') { this.funkT -= dt; if (this.funkT < 0) { this.funkT = 0.55; if (e < 100) this.sterne(1, klemme(e / 60, 0.34, 0.8)); } }
    if (r.modus === 'fund' && (this.selbstT -= dt) < 0) this._tipp();
  }
  /** zeigt auf das Ei */
  zeig() { const sp = this.sp; sp.ui.hand((t) => { if (this.r.modus !== 'fund') return null; v.copy(this.ei.objekt.position); v.y += 0.5 * G; const p = sp.aufBild(v, (this.hp ??= {})); p.druck = klemme(Math.sin(t * 5) * 1.5); return p; }, 6); }
  zeigHeim() { const sp = this.sp; sp.sag('fund_heim', { unterbrich: true }); sp.ui.ruft('heim'); sp.ui.hand((t) => { const p = sp.ui.tasteMitte('heim', (this.hp ??= {})); if (!p) return null; p.druck = klemme(Math.sin(t * 5) * 1.5); return p; }, 5); }
  /** Der Riese entdeckt das Nest */
  los() {
    const sp = this.sp, r = this.r, d = sp.dino, self = this, a = Math.atan2(L.x - d.pos.x, L.z - d.pos.z), se = winkel(sp.kamera.p.gier - a) < 0 ? -1 : 1, si = Math.sin(a), co = Math.cos(a); r.modus = 'hin'; r.hatZiel = false; r.baum = null; sp.ui.hand(null); this.klopfT = 9;
    sp.abl.starte((function* () {
      sp.sag('fund_da', { unterbrich: true }); sp.kind.haltung('zeigt'); d.schau(self.ei.objekt.position, 1); d.tu('staunen'); sp.ton.dino('frage', 2); sp.kamera.soll({ x: L.x - si * 5.2, y: hoehe(L.x, L.z) + 3.3, z: L.z - co * 5.2, ab: 21, hoch: 0.1, gier: a + se * 1.2, fov: 38, tempo: 1.1 }); sp.w.radius = 12;
      yield* sp.laufe(L.x - si * VOR, L.z - co * VOR, { nah: 0.12, gier: a, tempo: 0.85 }); d.haltung('schnueffelt', 1.8); d.schau(null, 0); sp.kind.haltung('sitzt'); yield 1.5; sp.ton.spiel('wurf', { laut: 0.25, rate: 0.6 }); self.ei.stups(1.2, 0); yield 0.5; self.klopf(3); d.tu('blinzeln'); yield 0.9; d.tu('staunen', { staerke: 0.6 }); sp.ton.dino('piep2', 2, { laut: 0.6 }); sp.kind.haltung('staunt'); r.modus = 'fund'; self.selbstT = 9; sp.ruhe = 0; sp.sag('fund_tipp', { unterbrich: true }); self.zeig(); yield 2.4; if (r.modus === 'fund') sp.kind.haltung('sitzt');
    })());
  }
  tippe(f) { const sp = this.sp; if (this.getroffen(f.ray)) { this._tipp(); return; } const h = sp.dino.treffer(f.ray); if (h) { sp.herzen(2, h.punkt); this._tipp(); } else if (sp.boden(v)) { sp.sterne(4, v, 0.3); sp.ton.spiel('plopp', { laut: 0.3 }); } }
  _tipp() { const sp = this.sp, n = ++this.tipps; this.selbstT = 6; sp.ui.hand(null); this.klopf(1 + n); v.copy(this.ei.objekt.position); v.y += G; sp.herzen(3, v); this.sterne(6); sp.dino.tu(n % 2 ? 'stupsen' : 'blinzeln'); if (n < TIPPS) sp.ton.dino('piep', 0, { laut: 0.3, verz: 0.75, rate: 0.95 }); else this.huckepack(); }
  sitzPunkt(o) { return this.sp.dino.g('ruecken').localToWorld(o.set(0, 0.47, -0.16)); }
  huckepack() {
    const sp = this.sp, r = this.r, d = sp.dino, o = this.ei.objekt, self = this, k = new THREE.CatmullRomCurve3([], false, 'centripetal'); r.modus = 'trag'; sp.abl.starte((function* () {
      yield 0.5; sp.sag('fund_mit', { unterbrich: true }); d.haltung('buckt', 2.4); d.tu('nicken', { staerke: 0.4 }); yield 1.3; // Kopf herunter, das Ei hüpft hinauf
      const von = o.position.clone(); sp.ton.spiel('huepf', { laut: 0.6, rate: 0.8 }); yield* sp.abl.gleite(0.7, (u) => { rutschbahn(d, self.l); o.position.lerpVectors(von, self.l[0], u); o.position.y += 4 * u * (1 - u) * 1.9; o.rotation.set(0, 0, Math.sin(u * Math.PI) * 0.35); }); d.yFeder.v = -0.9; self.ei.stups(2, 1.5); sp.ton.spiel('plopp', { laut: 0.5, rate: 0.7 }); d.tu('blinzeln'); sp.kind.haltung('jubelt'); d.haltung('steht', 1.7); yield* sp.abl.gleite(0.75, () => { rutschbahn(d, self.l); o.position.copy(self.l[0]); });
      let da = false; sp.ton.spiel('hui', { laut: 0.55, rate: 1.05 }); sp.ton.dino('lach', 2, { laut: 0.6 }); sp.kindSchaut = o.position; yield* sp.abl.gleite(1.6, (u) => { rutschbahn(d, self.l, 0.3); k.points = self.l; const e = weich(0, 1, u) * 0.4 + u * u * 0.6; k.getPoint(mische(0.02, 7 / 11, e), o.position); self.sitzPunkt(v); const z = weich(0.72, 1, u); o.position.lerp(v, z); o.position.y += Math.sin(klemme((u - 0.72) / 0.28) * Math.PI) * 1.1; o.rotation.set(0.35 * Math.sin(u * 9) * (1 - z), 0, 0.3 * Math.sin(u * 7) * (1 - z)); if (u > 0.55 && !da) { da = true; sp.kind.huepf(1); self.korb.visible = true; } if (da) self._korb(weich(0.55, 0.9, u)); });
      self.z = 'traegt'; o.quaternion.identity(); self.ei.stups(1.5, -2.5); d.yFeder.v = -0.7; sp.ton.spiel('decke', { laut: 0.5 }); sp.ton.spiel('funkeln', { laut: 0.5 }); self.sterne(16, 0.5); sp.kindSchaut = null; sp.stand.klein = { z: 'ei', farbe: sp.stand.farbe === 'gelb' ? 'orange' : 'gelb', muster: 'punkte', groesse: 0 }; sp.sichern(); sp.herzen(5); yield 0.7; d.tu('bruellen', { staerke: 0.7 }); sp.ton.dino('gruss', 2); yield 1.2;
      r.kg = winkel(sp.kamera.p.gier); r.halt = 3; r.hatZiel = false; r.modus = 'frei'; sp.ruhe = 0; self.zeigHeim(); yield 1.6; sp.kind.haltung('sitzt');
    })());
  }
  _korb(g = 1) { const d = this.sp.dino; this.sitzPunkt(this.korb.position); d.g('ruecken').getWorldQuaternion(this.korb.quaternion); this.korb.scale.setScalar(G * 0.78 * Math.max(0.01, g)); }
  /** nach dem Dino: Ei und Körbchen sitzen auf dem Rücken */
  nach(dt) { if (this.z !== 'traegt') return; const o = this.ei.objekt; this._korb(); o.position.copy(this.korb.position); o.quaternion.slerp(q0.copy(this.korb.quaternion), 1 - Math.exp(-7 * dt)); }
  ende() { if (this.loch) { wind.uLoch.value[0].fromArray(this.loch); this.loch = null; } if (this.ei) this._zeige(false, false, false); this.z = 'weg'; this.sp.kindSchaut = null; }
}
