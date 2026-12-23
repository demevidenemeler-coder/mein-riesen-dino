import * as THREE from 'three';
import { ball } from '../welt/dinge.js';
import { klemme, naehern, zufall } from '../mathe.js';
import { hoehe } from '../welt/gelaende.js';
const v = new THREE.Vector3(), w = new THREE.Vector3(), achse = new THREE.Vector3(), q = new THREE.Quaternion();
/** Der Ball auf der Wiese: antippen, der Dino köpft ihn zurück, manchmal spielt das Kind mit */
export class BallSpiel {
  constructor(sp) { this.sp = sp; this.o = ball(); this.o.visible = false; sp.szene.add(this.o); this.z = 'liegt'; this.von = new THREE.Vector3(); this.v = new THREE.Vector3(); this.p = this.o.position; this.t = 0; this.da = 0; this.an = false; this.platt = 0; this.nr = 0; }
  start() { const s = this.sp.dino.bau.s; this.s = s; this.r = 0.17 * s + 0.12; this.an = true; this.z = 'liegt'; this.weiche = 0; this.ort(this.p); this.v.set(0, 0, 0); }
  ende() { this.an = false; this.z = 'liegt'; this.v.set(0, 0, 0); }
  weg() { this.an = false; this.da = 0; this.o.visible = false; }
  ort(out) { const s = this.s, x = -1.5 * s - 0.2 - (this.weiche ?? 0), z = 0.75 * s; return out.set(x, hoehe(x, z) + this.r, z); }
  /** läuft in jeder Stufe: weich auftauchen und verschwinden */
  zeigen(dt) { this.da = naehern(this.da, this.an ? 1 : 0, 9, dt); this.o.visible = this.da > 0.02; if (!this.o.visible) return; this.platt = naehern(this.platt, 0, 9, dt); const r = this.r * this.da; this.o.scale.set(r * (1 + this.platt * 0.5), r * (1 - this.platt), r * (1 + this.platt * 0.5)); }
  getroffen(ray) { if (!this.an) return false; w.subVectors(this.p, ray.origin); const t = w.dot(ray.direction); return t > 0 && w.addScaledVector(ray.direction, -t).length() < this.r * 1.35 + 0.05 * this.s; }
  schubs(f) { const sp = this.sp; if (this.z === 'hin') return; this.ton(0.7, 1.1); sp.sterne(4, this.p, 0.09 * this.s + 0.03); this.platt = 0.3; this.zumDino(0.85); this.nr++; if (this.nr === 3) sp.stufe.getan?.('ball'); }
  ton(laut, rate = 1) { this.sp.ton.spiel('ball', { laut, rate: rate * [1.35, 1.1, 0.75][Math.round(klemme(this.sp.dino.groesse, 0, 2))], seite: this.sp.seite(this.p) }); }
  zumDino(d) { this.z = 'hin'; this.t = 0; this.d = d * (this.s > 2 ? 1.25 : 1); this.von.copy(this.p); this.hoch = (0.55 + 0.25 * Math.random()) * this.s + 0.15; this.genickt = false; }
  /** Wurf mit Schwerkraft, der nach zeit Sekunden am Ziel ankommt */
  wurf(ziel, zeit) { this.z = 'frei'; this.g = 6.5 * Math.sqrt(this.s) + 2; this.v.subVectors(ziel, this.p).divideScalar(zeit); this.v.y += 0.5 * this.g * zeit; this.ruhig = 0; }
  update(dt) {
    const sp = this.sp, d = sp.dino, p = this.p, s = this.s, k = sp.kind; w.copy(p);
    if (this.z === 'hin' || this.z === 'zumKind') {
      this.t += dt; const u = Math.min(1, this.t / this.d), dino = this.z === 'hin'; if (dino) d.kopfHalter.localToWorld(v.set(0, 0.5, 0.3)); else { v.copy(k.objekt.position); v.y += 1.25; }
      if (dino && this.sp.stufe.aufRuecken) d.g('ruecken').getWorldPosition(v).y += 0.55 * s; else if (dino) v.y += this.r * 0.8;
      p.lerpVectors(this.von, v, u); p.y += this.hoch * 4 * u * (1 - u); if (dino) { d.schau(p, 1); sp.stufe.schauT = 0.6; } if (dino && !this.genickt && this.d - this.t < 0.27 / d._at()) { this.genickt = true; if (!d.tut('niesen') && !sp.stufe.aufRuecken) d.tu('koepfen'); }
      if (u >= 1) dino ? this.beimDino() : this.beimKind();
    } else if (this.z === 'gefangen') { p.copy(k.objekt.position); p.y += 1.3; this.t += dt; if (this.t > 0.34) { this.ton(0.45, 1.2); this.zumDino(0.95); } }
    else if (this.z === 'frei') {
      this.v.y -= this.g * dt; p.addScaledVector(this.v, dt); const b = hoehe(p.x, p.z) + this.r; if (p.y < b) { p.y = b; if (this.v.y < -0.5 * Math.sqrt(s)) { this.ton(klemme(-this.v.y / 9, 0.08, 0.5), 0.9); this.platt = klemme(-this.v.y * 0.05, 0, 0.28); } this.v.y = Math.abs(this.v.y) * 0.52; this.v.x *= 0.72; this.v.z *= 0.72; if (this.v.y < 0.35 * Math.sqrt(s)) { this.v.y = 0; this.ruhig = 1; } }
      if (this.ruhig) this.z = 'liegt';
    } else { this.ort(v); p.x = naehern(p.x, v.x, 1.1, dt); p.z = naehern(p.z, v.z, 1.1, dt); p.y = hoehe(p.x, p.z) + this.r; }
    // Rollen passend zum Weg
    const dx = p.x - w.x, dz = p.z - w.z, l = Math.hypot(dx, dz); if (l > 1e-5) { achse.set(dz / l, 0, -dx / l); this.o.quaternion.premultiply(q.setFromAxisAngle(achse, l / this.r * (this.z === 'liegt' || this.ruhig ? 1 : 0.55))); }
  }
  beimDino() {
    const sp = this.sp, d = sp.dino, g = d.groesse, s = this.s; this.ton(0.8); this.platt = 0.3; d.yFeder.v = -0.6; sp.funken.stoss(5, this.p.x, this.p.y - this.r, this.p.z, { bild: 'stern', farbe: ['#ffe066', '#ffffff'], gr: 0.13 * s + 0.03, leben: 0.6, streu: 1.1 * s, zieh: 2, dreh: 3 }); d.wedeln = 1; sp.stufe.wedT = 1.5;
    if (sp.stufe.aufRuecken) { sp.stufe.aufRuecken = 1.8; sp.ton.dino('lach', g); } else if (Math.random() < 0.6) sp.ton.dino(Math.random() < 0.5 ? 'freude' : 'piep2', g, { laut: 0.5 });
    if (this.nr % 3 === 1 && sp.redetNoch < 0) sp.sag('ball');
    if (this.zuletztKind) { this.zuletztKind = false; } else if (this.nr > 1 && Math.random() < 0.5 && sp.kind.name !== 'zeigt') { this.zuletztKind = true; this.z = 'zumKind'; this.t = 0; this.d = 0.8; this.von.copy(this.p); this.hoch = 0.5 * s + 0.2; if (sp.redetNoch < 0) sp.sag('ball_kind'); return; }
    this.ort(v); v.x += zufall(-0.3, 0.3) * s; v.z += zufall(0, 0.35) * s; this.wurf(v, 0.95 * Math.sqrt(Math.sqrt(s)) + 0.1);
  }
  beimKind() { const k = this.sp.kind; this.ton(0.5, 1.2); this.platt = 0.2; this.z = 'gefangen'; this.t = 0; k.wirf(); }
  zeig() { const sp = this.sp; sp.ui.hand((t) => { const p = sp.aufBild(this.p, (this.hp ??= {})); p.druck = klemme(Math.sin(t * 5) * 1.5); return p; }, 5); }
}
