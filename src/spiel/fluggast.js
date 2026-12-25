import * as THREE from 'three';
import { Band, REGENBOGEN, komet, sternzug, sternwal } from '../welt/mondtiere.js';
import { klemme, mische, naehern, weich, winkel, zufall, waehle } from '../mathe.js';
import { Y } from '../welt/mond.js';
import { midi } from '../ton/musik.js';
// Wer unterwegs zum Mond vorbeikommt: bei jedem Flug jemand anderes – Komet, Sternenzug oder Weltraumwal
const v = new THREE.Vector3(), w = new THREE.Vector3(), M = 6, NB = 46, KT = ['C5', 'E5', 'G5', 'C6'].map(midi), KOMMT = 22, GEHT = 37;
export const FLUGGAESTE = ['komet', 'zug', 'wal'];
export class Fluggast {
  constructor(r) { this.r = r; }
  *bauen(g) {
    this.ko = komet(); g.add(this.ko); yield; this.schweif = new Band(NB, ['#ff8fd0', '#fff0a8', '#ffffff', '#8fe6ff', '#8f9bff']); g.add(this.schweif.m); const z = sternzug(); yield; this.zug = [z.lok, ...z.wagen]; g.add(...this.zug); this.gleis = new Band(NB, REGENBOGEN, false); g.add(this.gleis.m); yield; this.wal = sternwal(); this.wal.scale.setScalar(0.92); g.add(this.wal); yield; this.H = Array.from({ length: NB }, () => [0, 0]); this.start(0);
  }
  start(i) { this.art = FLUGGAESTE[i % 3]; this.da = this.weg = false; this.t = 0; this.los = 0; this.hoch = 0; this.oft = 0; this.x = -26; this.kr = 0; for (const o of [this.ko, this.schweif.m, ...this.zug, this.gleis.m, this.wal]) o.visible = false; }
  ende() { this.start(0); }
  /** Zugstrecke: Höhe über x */
  _bahn(x) { return this.zy + 0.75 * Math.sin(x * 0.42 + this.t * 0.7); }
  tipp(ray) {
    const r = this.r, sp = r.sp; if (!this.da) return false;
    if (this.art === 'komet') { if (!r.trifft(ray, this.ko.position, 1.7)) return false; this.los = 4.2; this.kr = 9; sp.ton.spiel('hui', { laut: 0.5, rate: 1.2, seite: r.seite(this.ko.position) }); sp.ton.spiel('zauber', { laut: 0.45 }); r.sterne(14, this.ko.position, 0.28); this.regen(6, 9); r.fund('komet', 'flug_komet2'); r.freu('freude'); r.salto = 6.2832; return true; }
    if (this.art === 'zug') { const i = this.zug.findIndex((o) => r.trifft(ray, v.copy(o.position).setY(o.position.y + 0.9), 1.15)); if (i < 0) return false; if (!i) { sp.ton.spiel('tuut', { laut: 0.5, rate: 1.25 }); this.dampf(12); } else { sp.ton.spiel('quieklach', { laut: 0.45, rate: 1 + i * 0.1 }); r.ton(KT[i], 0.5); } for (const o of this.zug.slice(1)) o.userData.v = zufall(4.2, 5.4); if (this.oft++ % 2 === 0) this.regen(4, 8); r.fund('zug', 'flug_zug2'); r.freu('lach'); return true; }
    if (!r.trifft(ray, this.wal.position, 3.9)) return false; if (this.hoch > 0) return true; this.hoch = 1.6; sp.ton.spiel('wal', { laut: 0.6, rate: 1.35, hall: 0.6 }); sp.ton.spiel('spritz', { laut: 0.4, rate: 1.2 }); this.regen(7, 7); r.fund('wal', 'flug_wal2'); r.freu('freude'); return true;
  }
  /** neue Sterne zum Fangen */
  regen(n, x) { const r = this.r; for (let i = 0; i < n; i++) { const s = r.sl.find((q) => q.z === 'aus'); if (!s) return; s.z = 'fliegt'; s.g = 0; s.t = i; s.p.set(x + i * 0.95, klemme(M + Math.sin(i * 1.4 + this.t) * 2.6, M - 4.4, M + 4.6), 0.2); } }
  dampf(n) { const o = this.zug[0]; this.r.sp.funken.stoss(n, o.position.x + 0.75, o.position.y + 2.1 + Y, o.position.z, { bild: 'stern', farbe: ['#ffe27a', '#ffffff', '#ffb0d8'], gr: 0.42, leben: 1.6, streu: 0.8, v: [-2.2, 1.6, 0], dreh: 2, zieh: 0.8 }, 0.2); }
  update(dt, T) {
    const r = this.r, sp = r.sp; if (!this.da && !this.weg && T > KOMMT && T < GEHT - 4 && r.phase === 'flug') { this.da = true; this.t = 0; sp.sag('flug_' + this.art, { unterbrich: true }); sp.ton.dino('frage', r.g, { verz: 0.6 }); if (this.art === 'komet') { this.ko.position.set(17, M + 6, -1.4); this.H.forEach((q) => { q[0] = 17; q[1] = M + 6; }); sp.ton.spiel('hui', { laut: 0.45, rate: 0.8, seite: 0.7 }); } if (this.art === 'zug') { this.x = -14; this.zy = r.rp.y > M ? M - 3.4 : M + 1.2; sp.ton.spiel('tuut', { laut: 0.4, rate: 1.25, seite: -0.7 }); } if (this.art === 'wal') { this.x = -27; this.wy = r.rp.y > M ? M - 3.1 : M + 4.0; sp.ton.spiel('wal', { laut: 0.55, hall: 0.7, seite: -0.6 }); } }
    if (!this.da) return; this.t += dt; const t = this.t, geht = T > GEHT || r.phase !== 'flug';
    if (this.art === 'komet') {
      const p = this.ko.position, H = this.H; this.los -= dt; if (geht || t > 15) { p.x += dt * 13; p.y += dt * 4; this.ko.rotation.z = naehern(this.ko.rotation.z, 0.3, 3, dt); } else { const a = t * 1.05 + 0.6, k = this.los > 0; w.set(r.rp.x + (k ? 4.6 + 1.8 * Math.cos(t * 4.2) : 6.8 + 3.3 * Math.cos(a)), klemme((k ? r.rp.y : M) + (k ? 2.6 : 3.3) * Math.sin(k ? t * 4.2 : a), M - 4.2, M + 4.4), k ? -0.6 : -1.6); p.lerp(w, 1 - Math.exp(-(k ? 5 : 2) * dt)); }
      this.kr = naehern(this.kr, 0, 1.2, dt); const g = this.ko.userData.k; g.rotation.y = this.kr > 0.4 ? g.rotation.y + this.kr * dt : naehern(winkel(g.rotation.y), klemme((r.rp.x - p.x) * 0.1, -0.7, 0.7), 4, dt); this.ko.scale.setScalar(0.82 * (1 + 0.04 * Math.sin(t * 5)));
      this.nT = (this.nT ?? 0) + dt; while (this.nT > 0.03) { this.nT -= 0.03; const e = H.pop(); e[0] = p.x; e[1] = p.y; H.unshift(e); for (const q of H) { q[0] -= 0.22; } } H[0][0] = p.x; H[0][1] = p.y; this.schweif.stell(H, p.z - 0.35, (u) => mische(1.35, 0.15, u) * (1 + 0.12 * Math.sin(t * 9 - u * 14)), (u) => 0.8 * (1 - u) ** 1.4); if (Math.random() < 0.5) { const q = H[(Math.random() * 26) | 0]; sp.funken.neu(q[0], q[1] + zufall(-0.4, 0.4) + Y, p.z, { bild: 'funke', farbe: ['#fff6c8', '#ffb0e0', '#a8ecff'], gr: 0.34, leben: 0.9, streu: 0.5, v: [-2, 0, 0] }); } if (this.los > 0 && Math.random() < 0.7) { r.sitz(v, zufall(-4, 2.5), zufall(-1, 1.6)); sp.funken.neu(v.x, v.y + Y, 0.8, { bild: waehle(['stern', 'funke']), farbe: ['#ffe27a', '#ff9fd8', '#9fe8ff'], gr: 0.3, leben: 0.9, streu: 0.8, v: [-3, 0, 0] }); }
      this.ko.visible = this.schweif.m.visible = true; if (p.x > 30) this._schluss();
    } else if (this.art === 'zug') {
      const zx = geht || t > 14 ? 60 : 5.6; this.x += klemme((zx - this.x) * 1.1, 0.25, 9) * dt; this.gleis.m.visible = true; const z = -3.2; this.zug.forEach((o, i) => { const x = this.x - (i ? 0.35 + i * 1.86 : 0), y = this._bahn(x), s = (this._bahn(x + 0.3) - this._bahn(x - 0.3)) / 0.6; o.visible = x < 22; o.position.set(x, y, z); o.rotation.z = Math.atan(s); o.scale.setScalar(1); if (i) { const q = o.userData; q.v = (q.v ?? 0) - 13 * dt; q.h = Math.max(0, (q.h ?? 0) + q.v * dt); if (!q.h) q.v = Math.max(0, q.v); q.u.position.y = 0.78 + q.h; q.u.rotation.y = 0.5 + 0.25 * Math.sin(t * 2 + i) + (q.h > 0.1 ? q.h * 4 : 0); q.u.userData.k.rotation.z = 0.08 * Math.sin(t * 5 + i * 2); } });
      const P = this.H; for (let i = 0; i < NB; i++) { P[i][0] = this.x + 1.9 - i * 0.62; P[i][1] = this._bahn(P[i][0]) - 0.12; } this.gleis.stell(P, z - 0.1, () => 0.95, (u) => 0.85 * Math.min(1, u * 14) * weich(1, 0.35, u)); if (Math.random() < 0.12) this.dampf(1); if ((this.tk = (this.tk ?? 0) - dt) < 0) { this.tk = 0.42; if (this.x < 14) sp.ton.spiel(['s', 'holz'], { laut: 0.1, rate: this.tg ? 0.8 : 1, seite: 0.2 }); this.tg = !this.tg; } if (this.x > 24) this._schluss();
    } else {
      this.x += dt * (geht || t > 14 ? 9 : 0.7 + 7.5 * weich(8, -5, this.x)); this.wy = naehern(this.wy, r.rp.y > M ? M - 3.1 : M + 4.0, 0.5, dt); const o = this.wal, p = o.position; o.visible = true; p.set(this.x, this.wy + 0.7 * Math.sin(t * 0.55), -10); o.rotation.set(0, 1.571 - 0.32, 0); o.rotation.order = 'YXZ'; o.rotation.x = -0.09 * Math.cos(t * 0.55); o.userData.u.uWal.value += dt * 2.1; if ((this.hoch -= dt) > 0) { sp.funken.stoss(2, p.x + 1.9, p.y + 2.0 + Y, p.z + 0.4, { bild: 'stern', farbe: ['#ffe27a', '#ffffff', '#9fe8ff', '#ffb0e0'], gr: 0.62, leben: 1.9, streu: 1.5, v: [zufall(-1, 2.6), 6.4, 1.4], g: 1.1, dreh: 3 }, 0.15); } if (Math.random() < 0.15) sp.funken.neu(p.x + zufall(-5, 4), p.y + zufall(-1, 2) + Y, p.z + 2, { bild: 'funke', farbe: ['#c9d4ff', '#fff6c8'], gr: 0.5, leben: 1.4, streu: 0.4 }); if (this.x > 27) this._schluss();
    }
  }
  _schluss() { this.da = false; this.weg = true; for (const o of [this.ko, this.schweif.m, ...this.zug, this.gleis.m, this.wal]) o.visible = false; }
}
