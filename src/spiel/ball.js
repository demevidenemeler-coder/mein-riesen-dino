import * as THREE from 'three';
import { baelle, BAELLE } from '../welt/dinge.js';
import { klemme, naehern, zufall } from '../mathe.js';
import { hoehe } from '../welt/gelaende.js';
import { probe } from '../ton/musik.js';
const KLANG = { wasser: ['ball', 1, 1], fuss: ['ball', 0.8, 1.1], luft: ['plopp', 0.75, 0.5], flummi: ['boing', 1.35, 0.6] };
const KUNST = ['dreh', 'serie', 'hoch'];
const v = new THREE.Vector3(), w = new THREE.Vector3(), achse = new THREE.Vector3(), q = new THREE.Quaternion();
/** Der Ball auf der Wiese: antippen, der Dino köpft ihn zurück, manchmal spielt das Kind mit */
export class BallSpiel {
  constructor(sp) { this.sp = sp; this.o = baelle(); this.sorte = 'wasser'; this.o.visible = false; sp.szene.add(this.o); this.z = 'liegt'; this.von = new THREE.Vector3(); this.v = new THREE.Vector3(); this.p = this.o.position; this.t = 0; this.da = 0; this.an = false; this.platt = 0; this.nr = 0; this.kunstNr = 0; this.kn = 0; }
  start() { const s = this.sp.dino.bau.s; this.s = s; this.welcher(this.sp.stand.ballart); this.an = true; this.z = 'liegt'; this.weiche = 0; this.ort(this.p); this.v.set(0, 0, 0); }
  /** Wasserball, Fußball, Luftballon oder Flummi */
  welcher(i) { const s = this.s, a = (this.sorte = BAELLE[i % 4]); this.o.userData.zeig(i % 4); this.r = (0.17 * s + 0.12) * (a === 'flummi' ? 0.78 : a === 'luft' ? 1.18 : 1); this.leicht = a === 'luft'; if (this.leicht) this.o.quaternion.set(0, 0, 0, 1); this.neu = false; }
  /** nach einem Kunststück verwandelt sich der Ball */
  tausch() { const sp = this.sp, st = sp.stand; st.ballart = (st.ballart + 1) % 4; sp.sichern(); this.welcher(st.ballart); this.da = 0.05; sp.ton.spiel('zauber', { laut: 0.35 }); sp.ton.spiel('plopp', { laut: 0.4 }); sp.sterne(12, this.p, 0.1 * this.s + 0.04); if (sp.redetNoch < 0) sp.sag('ballneu_' + this.sorte); }
  ende() { this.an = false; this.z = 'liegt'; this.v.set(0, 0, 0); }
  weg() { this.an = false; this.da = 0; this.o.visible = false; }
  ort(out) { const s = this.s, x = -1.5 * s - 0.2 - (this.weiche ?? 0), z = 0.75 * s; return out.set(x, hoehe(x, z) + this.r, z); }
  /** läuft in jeder Stufe: weich auftauchen und verschwinden */
  zeigen(dt) { this.da = naehern(this.da, this.an ? 1 : 0, 9, dt); this.o.visible = this.da > 0.02; if (!this.o.visible) return; this.platt = naehern(this.platt, 0, 9, dt); const r = this.r * this.da; this.o.scale.set(r * (1 + this.platt * 0.5), r * (1 - this.platt), r * (1 + this.platt * 0.5)); }
  getroffen(ray) { if (!this.an) return false; w.subVectors(this.p, ray.origin); const t = w.dot(ray.direction); return t > 0 && w.addScaledVector(ray.direction, -t).length() < this.r * 1.35 + 0.05 * this.s; }
  schubs(f) { const sp = this.sp; if (this.z === 'hin') return; if (this.z === 'kunst') { this.ton(0.4, 1.5); this.schwung = 1; sp.sterne(4, this.p, 0.09 * this.s + 0.03); return; } this.ton(0.7, 1.1); sp.sterne(4, this.p, 0.09 * this.s + 0.03); this.platt = 0.3; this.zumDino(0.85); this.nr++; if (this.nr === 3) sp.stufe.getan?.('ball'); }
  ton(laut, rate = 1) { const [k, r, l] = KLANG[this.sorte]; this.sp.ton.spiel(k, { laut: laut * l, rate: rate * r * [1.35, 1.1, 0.75][Math.round(klemme(this.sp.dino.groesse, 0, 2))], seite: this.sp.seite(this.p) }); }
  zumDino(d) { this.z = 'hin'; this.t = 0; this.d = d * (this.s > 1.4 ? 1.25 : 1) * (this.leicht ? 1.5 : 1); this.von.copy(this.p); this.hoch = (0.55 + 0.25 * Math.random()) * this.s + 0.15; this.genickt = false; }
  /** Wurf mit Schwerkraft, der nach zeit Sekunden am Ziel ankommt */
  wurf(ziel, zeit) { this.z = 'frei'; this.g = (6.5 * Math.sqrt(this.s) + 2) * (this.leicht ? 0.28 : 1); if (this.leicht) zeit *= 1.7; this.v.subVectors(ziel, this.p).divideScalar(zeit); this.v.y += 0.5 * this.g * zeit; this.ruhig = 0; }
  update(dt) {
    const sp = this.sp, d = sp.dino, p = this.p, s = this.s, k = sp.kind; w.copy(p);
    if (this.z === 'hin' || this.z === 'zumKind') {
      this.t += dt; const u = Math.min(1, this.t / this.d), dino = this.z === 'hin'; if (dino) d.kopfHalter.localToWorld(v.set(0, 0.5, 0.3)); else { v.copy(k.objekt.position); v.y += 1.25; }
      if (dino && this.sp.stufe.aufRuecken) d.g('ruecken').getWorldPosition(v).y += 0.55 * s; else if (dino) v.y += this.r * 0.8;
      p.lerpVectors(this.von, v, u); p.y += this.hoch * 4 * u * (1 - u); if (dino) { d.schau(p, 1); sp.stufe.schauT = 0.6; } if (dino && !this.genickt && this.d - this.t < 0.27 / d._at()) { this.genickt = true; if (!d.tut('niesen') && !sp.stufe.aufRuecken) d.tu('koepfen'); }
      if (u >= 1) dino ? this.beimDino() : this.beimKind();
    } else if (this.z === 'kunst') this._kunst(dt);
    else if (this.z === 'gefangen') { p.copy(k.objekt.position); p.y += 1.3; this.t += dt; if (this.t > 0.34) { this.ton(0.45, 1.2); this.zumDino(0.95); } }
    else if (this.z === 'frei') {
      this.v.y -= this.g * dt; p.addScaledVector(this.v, dt); const b = hoehe(p.x, p.z) + this.r; if (p.y < b) { p.y = b; if (this.neu) this.tausch(); if (this.v.y < -0.5 * Math.sqrt(s)) { this.ton(klemme(-this.v.y / 9, 0.08, 0.5), 0.9); this.platt = klemme(-this.v.y * 0.05, 0, 0.28); } this.v.y = Math.abs(this.v.y) * (this.sorte === 'flummi' ? 0.8 : this.leicht ? 0.3 : 0.52); this.v.x *= 0.72; this.v.z *= 0.72; if (this.v.y < 0.35 * Math.sqrt(s)) { this.v.y = 0; this.ruhig = 1; } }
      if (this.ruhig) this.z = 'liegt';
    } else { this.ort(v); p.x = naehern(p.x, v.x, 1.1, dt); p.z = naehern(p.z, v.z, 1.1, dt); p.y = this.leicht ? naehern(p.y, hoehe(p.x, p.z) + this.r * (1.7 + 0.28 * Math.sin(sp.t * 1.5)), 2.5, dt) : hoehe(p.x, p.z) + this.r; }
    if (this.z === 'kunst') return;
    // Rollen passend zum Weg
    if (this.leicht) { this.o.quaternion.slerp(q.setFromAxisAngle(achse.set(0, 0, 1), 0.16 * Math.sin(sp.t * 1.9) - klemme((p.x - w.x) / Math.max(dt, 1e-3) / s, -1, 1) * 0.35), 1 - Math.exp(-5 * dt)); return; } const dx = p.x - w.x, dz = p.z - w.z, l = Math.hypot(dx, dz); if (l > 1e-5) { achse.set(dz / l, 0, -dx / l); this.o.quaternion.premultiply(q.setFromAxisAngle(achse, l / this.r * (this.z === 'liegt' || this.ruhig ? 1 : 0.55))); }
  }
  beimDino() {
    const sp = this.sp, d = sp.dino, g = d.groesse, s = this.s; this.ton(0.8); this.platt = 0.3; d.yFeder.v = -0.6; sp.funken.stoss(5, this.p.x, this.p.y - this.r, this.p.z, { bild: 'stern', farbe: ['#ffe066', '#ffffff'], gr: 0.13 * s + 0.03, leben: 0.6, streu: 1.1 * s, zieh: 2, dreh: 3 }); d.wedeln = 1; sp.stufe.wedT = 1.5;
    if (sp.stufe.aufRuecken) { sp.stufe.aufRuecken = 1.8; sp.ton.dino('lach', g); } else if (Math.random() < 0.6) sp.ton.dino(Math.random() < 0.5 ? 'freude' : 'piep2', g, { laut: 0.5 });
    if (this.nr % 3 === 1 && sp.redetNoch < 0) sp.sag('ball');
    if (this.nr % 3 === 0 && this.kunstNr !== this.nr && !sp.stufe.aufRuecken && !sp.stufe.beschaeftigt) { this.kunstNr = this.nr; this.kunst(KUNST[this.kn++ % 3]); return; }
    if (this.zuletztKind) { this.zuletztKind = false; } else if (this.nr > 1 && Math.random() < 0.5 && sp.kind.name !== 'zeigt') { this.zuletztKind = true; this.z = 'zumKind'; this.t = 0; this.d = 0.8; this.von.copy(this.p); this.hoch = 0.5 * s + 0.2; if (sp.redetNoch < 0) sp.sag('ball_kind'); return; }
    this.ort(v); v.x += zufall(-0.3, 0.3) * s; v.z += zufall(0, 0.35) * s; this.wurf(v, 0.95 * Math.sqrt(Math.sqrt(s)) + 0.1);
  }
  // ---- Kunststücke: auf der Nase drehen, mehrmals köpfen, ganz hoch hinaus ----
  kunst(art) { this.z = 'kunst'; this.art = art; this.t = 0; this.n = 0; this.schwung = 0; this.von.copy(this.p); const sp = this.sp; sp.stufe.schauZiel = null; const s = this.s, g = klemme(sp.dino.groesse / 2); sp.heimKamera({ y: hoehe(0, 0) + (1.25 + 0.4 * g) * s, ab: (8.6 + 1.7 * g) * s, tempo: 2.6 }); if (art === 'hoch') { sp.ton.spiel('hui', { laut: 0.45, rate: 1.1 }); sp.dino.yFeder.v = 3 * sp.dino.tempo; sp.kind.haltung('staunt'); } if (sp.redetNoch < 0.6) sp.sag('ball_' + art, { unterbrich: true }); }
  _klang(i) { const a = probe('marimba', [60, 62, 64, 67, 69, 72, 74, 76, 79][i % 9]); this.sp.ton.spiel(a.auftrag, { laut: 0.5, rate: a.rate, streu: 0, hall: 0.25 }); }
  _kunst(dt) {
    const sp = this.sp, d = sp.dino, s = this.s, p = this.p, h = sp.stufe, k = sp.kind; this.t += dt; const t = this.t; h.schauT = 0.6; const kopf = () => { d.kopfHalter.localToWorld(v.set(0, 0.5, 0.3)); v.y += this.r * 0.8; return v; }, stern = (n) => sp.funken.stoss(n, p.x, p.y - this.r * 0.5, p.z, { bild: 'stern', farbe: ['#ffe066', '#ffffff', '#ff9ec4', '#9fe3ff'], gr: 0.13 * s + 0.03, leben: 0.7, streu: 1.2 * s, zieh: 2, dreh: 3 });
    if (h.aufRuecken || h.beschaeftigt) { this._fertig(); return; }
    if (this.art === 'dreh') { // auf der Nase balancieren, der Ball dreht sich wie ein Kreisel
      this.schwung = naehern(this.schwung, 0, 0.8, dt); d.nasenPunkt(v); v.y += this.r * 0.93; v.x += 0.09 * s * Math.sin(t * 5); p.lerp(v, 1 - Math.exp(-16 * dt)); q.setFromAxisAngle(achse.set(0, 1, 0), dt * (11 + 14 * this.schwung)); this.o.quaternion.premultiply(q); d.schau(w.copy(p).setY(p.y + 0.4 * s), 1); d.wedeln = 1; h.wedT = 1; if (t > this.n * 0.3) { this._klang(this.n); if (this.n % 2) stern(2); this.n++; } if (t > 2.7) { d.yFeder.v = 1.6; this.ton(0.6, 1.2); stern(8); sp.ton.dino('freude', d.groesse); this._fertig(); }
    } else if (this.art === 'serie') { // fünfmal hintereinander köpfen, jedes Mal ein Ton höher
      const D = 0.52 * Math.sqrt(Math.sqrt(s)) + 0.04, u = Math.min(1, t / D); kopf(); p.lerpVectors(this.von, v, u); p.y += (0.34 + 0.07 * this.n) * s * 4 * u * (1 - u); q.setFromAxisAngle(achse.set(1, 0, 0), dt * 7); this.o.quaternion.premultiply(q); d.schau(p, 1); if (!this.nick && D - t < 0.2) { this.nick = true; d.yFeder.v = 1.5 * d.tempo; if (this.n % 2 === 0) d.tu('koepfen', { tempo: 1.4 }); }
      if (u >= 1) { this.nick = false; this.t = 0; this.von.copy(p); this.platt = 0.28; this.ton(0.6, 1 + 0.07 * this.n); this._klang(this.n); this._klang(this.n + 2); stern(3); if (++this.n >= 5) { stern(10); sp.ton.dino('lach', d.groesse); if (k.akt === null) k.huepf(2); this._fertig(); } }
    } else { // so hoch, dass er oben aus dem Bild fliegt
      const D = 2.5, H = (6.4 + 0.4 * (2 - d.groesse)) * s, u = Math.min(1, t / D); kopf(); p.lerpVectors(this.von, v, u); p.y += H * 4 * u * (1 - u); q.setFromAxisAngle(achse.set(1, 0, 0.4).normalize(), dt * 9); this.o.quaternion.premultiply(q); d.schau(w.copy(p).setY(Math.min(p.y, d.kopfWelt.y + 4 * s)), 1); if (u > 0.55 && !this.n) { this.n = 1; sp.ton.dino('frage', d.groesse, { laut: 0.6 }); }
      if (u >= 1) { d.yFeder.v = -1.8; this.platt = 0.45; this.ton(1, 0.8); stern(14); sp.kamera.schuettel(0.25 + 0.2 * d.groesse); d.tu('koepfen'); sp.ton.dino('freude', d.groesse); k.haltung('jubelt'); sp.abl.starte((function* () { yield 1.3; if (k.name === 'jubelt') k.haltung('steht'); })()); this._fertig(); }
    }
  }
  _fertig() { this.neu = true; const s = this.s, k = this.sp.kind; this.sp.heimKamera({ tempo: 1.3 }); if (k.name === 'staunt') k.haltung('steht'); this.nick = false; this.ort(v); v.x += zufall(-0.3, 0.3) * s; v.z += zufall(0, 0.35) * s; this.wurf(v, 0.95 * Math.sqrt(Math.sqrt(s)) + 0.1); }
  beimKind() { const k = this.sp.kind; this.ton(0.5, 1.2); this.platt = 0.2; this.z = 'gefangen'; this.t = 0; k.wirf(); }
  zeig() { const sp = this.sp; sp.ui.hand((t) => { const p = sp.aufBild(this.p, (this.hp ??= {})); p.druck = klemme(Math.sin(t * 5) * 1.5); return p; }, 5); }
}
