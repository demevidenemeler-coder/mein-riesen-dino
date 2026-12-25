import * as THREE from 'three';
import { std, Falter } from './dinge.js';
import { farbig, kugel } from './riff.js';
import { netz, rund, kasten, wiegen, blumeG } from './bahnland.js';
import { mische, klemme } from '../mathe.js';
const v = new THREE.Vector3(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(), HOCH = new THREE.Vector3(0, 1, 0);
/** Plätze auf dem Wagen: x, y, z, Neigung um z und x */
export const PLATZ = [[-0.66, 0.86, 0.24, 0.12, 0.1], [0.04, 0.84, 0.28, -0.1, 0.1], [0.7, 0.86, 0.2, -0.15, 0.1], [-0.36, 0.92, -0.26, 0.5, -0.15], [0.36, 0.94, -0.28, -0.45, -0.15], [0.02, 1.22, -0.06, 0.15, 0.05]];
const RR = 0.33;
/** Bollerwagen, vorn ist +x; userData: rad (vier Räder), deichsel */
export function bollerwagen() {
  const o = new THREE.Group(), kiste = new THREE.Group(), rot = '#e8564a', dk = '#c23f3a', holz = '#d99f62', l = [rund(2.3, 0.1, 1.16, 0.04, 0, 0.5, 0, holz)]; o.add(kiste);
  for (const s of [1, -1]) { for (const y of [0.64, 0.86]) l.push(rund(2.36, 0.17, 0.07, 0.03, 0, y, s * 0.58, y < 0.7 ? dk : rot)); for (const x of [-0.95, -0.32, 0.32, 0.95]) l.push(kasten(0.1, 0.5, 0.05, x, 0.75, s * 0.63, '#fff0d0')); }
  for (const s of [1, -1]) for (const y of [0.64, 0.86]) l.push(rund(0.07, 0.17, 1.12, 0.03, s * 1.16, y, 0, y < 0.7 ? dk : rot)); for (const x of [-0.72, 0.72]) l.push(farbig(new THREE.CylinderGeometry(0.05, 0.05, 1.42, 10).rotateX(Math.PI / 2).translate(x, RR, 0), '#8a5a34'), kasten(0.16, 0.2, 0.9, x, 0.4, 0, '#a8713f')); kiste.add(netz(l));
  const heu = []; for (let i = 0; i < 9; i++) heu.push(kugel(0.3, -0.92 + i * 0.23, 0.58, (i % 3 - 1) * 0.28, i & 1 ? '#f3d06a' : '#e6ba4c', 1.2, 0.42, 1, 9)); { const h = netz(heu); h.castShadow = false; kiste.add(h); }
  const rg = [farbig(new THREE.TorusGeometry(RR - 0.05, 0.05, 7, 22), '#5b4650'), farbig(new THREE.TorusGeometry(RR - 0.1, 0.028, 5, 22), '#ffd23f'), farbig(new THREE.CylinderGeometry(0.085, 0.085, 0.12, 14).rotateX(Math.PI / 2), '#ffd23f')]; for (let i = 0; i < 4; i++) rg.push(kasten(0.055, (RR - 0.08) * 2, 0.045, 0, 0, 0, '#ffd23f').rotateZ(i * 0.7854)); const r0 = netz(rg), rad = []; for (const [x, z] of [[0.72, 0.72], [-0.72, 0.72], [0.72, -0.72], [-0.72, -0.72]]) { const r = r0.clone(); r.position.set(x, RR, z); o.add(r); rad.push(r); }
  const de = new THREE.Group(); de.position.set(1.16, 0.46, 0); de.add(netz([farbig(new THREE.CylinderGeometry(0.035, 0.045, 1.0, 9).rotateZ(-Math.PI / 2).translate(0.5, 0, 0), holz), farbig(new THREE.CapsuleGeometry(0.045, 0.34, 4, 9).rotateX(Math.PI / 2).translate(1.0, 0, 0), rot)])); o.add(de); o.userData = { rad, deichsel: de, kasten: kiste, RR }; return o;
}
/** Nachbau einer reifen Frucht für den Wagen, mit eigener Farbe */
export function nachbau(o, farbe) { const u = o.userData, i = o.children.indexOf(u.b); o.userData = {}; const k = o.children.map((x) => x.userData); o.children.forEach((x) => { x.userData = {}; }); const c = o.clone(); o.userData = u; o.children.forEach((x, j) => { x.userData = k[j]; }); if (i >= 0) { const m = (c.children[i].material = c.children[i].material.clone()); m.color.set(farbe); } c.visible = false; return c; }
/** Blumen, die überall dort wachsen, wo der Dino hinspritzt; dazu kommen Schmetterlinge */
export class Blumenwiese {
  constructor(boden) {
    this.boden = boden; this.o = new THREE.Group(); this.N = 20; this.M = ['#ff8fb4', '#ffd84a', '#c9a4ff', '#ffffff', '#ff9d6b'].map((f) => { const m = new THREE.InstancedMesh(blumeG(f), wiegen(std({ vertexColors: true, roughness: 0.7 }), 0.2), this.N); m.frustumCulled = false; m.receiveShadow = true; m.count = 0; this.o.add(m); return m; }); this.l = []; this.nr = 0;
    this.falter = ['#ff8fc4', '#7fd0ff', '#ffe066'].map((f) => { const q = new Falter(f, 0.2); q.objekt.visible = false; this.o.add(q.objekt); return q; });
  }
  leeren() { this.l.length = 0; this.nr = 0; for (const m of this.M) m.count = 0; for (const f of this.falter) f.objekt.visible = false; }
  /** neue Blume bei x, z; falsch, wenn dort schon eine steht (die wippt dann) */
  pflanze(x, z) { for (const b of this.l) if (!b.aus && Math.abs(b.x - x) < 0.42 && Math.abs(b.z - z) < 0.36) { if (b.t > 1) b.w = 1; return false; } const nr = this.nr++, a = nr % 5, i = Math.floor(nr / 5) % this.N, m = this.M[a]; let b = this.l.find((q) => q.a === a && q.i === i); if (!b) this.l.push((b = { a, i })); Object.assign(b, { x, z, t: 0, w: 0, aus: 0, gr: 1.55 + 0.75 * ((nr * 0.618) % 1), d: 0.9 * (((nr * 0.38) % 1) - 0.5) }); m.count = Math.max(m.count, i + 1); return true; }
  /** Platz machen: Blumen um x, z verschwinden */
  weg(x, z, rx, rz = rx) { let n = 0; for (const b of this.l) if (!b.aus && Math.hypot((b.x - x) / rx, (b.z - z) / rz) < 1) { b.aus = 1; b.t = 0; n++; } return n; }
  update(dt, t) {
    for (let i = this.l.length - 1; i >= 0; i--) { const b = this.l[i]; if (!b.aus) continue; if ((b.aus -= dt * 4) <= 0) { this.M[b.a].setMatrixAt(b.i, m4.makeScale(0, 0, 0)); this.M[b.a].instanceMatrix.needsUpdate = true; this.l.splice(i, 1); } else { this.M[b.a].setMatrixAt(b.i, m4.compose(v.set(b.x, this.boden(b.x, b.z), b.z), q4.setFromAxisAngle(HOCH, b.d), s3.setScalar(b.gr * b.aus))); this.M[b.a].instanceMatrix.needsUpdate = true; } }
    for (const b of this.l) { if (b.aus || (b.t >= 1.2 && b.w <= 0)) continue; b.t += dt; b.w = Math.max(0, b.w - dt * 1.8); const u = klemme(b.t / 0.9, 0, 1), s = b.gr * (1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2), k = 0.22 * Math.sin(b.w * 9.4) * b.w; this.M[b.a].setMatrixAt(b.i, m4.compose(v.set(b.x, this.boden(b.x, b.z) - 0.02, b.z), q4.setFromAxisAngle(HOCH, b.d), s3.set(Math.max(0.001, s * (1 - k)), Math.max(0.001, s * (1 + k)), Math.max(0.001, s * (1 - k))))); this.M[b.a].instanceMatrix.needsUpdate = true; }
    this.falter.forEach((f, i) => { const da = this.l.length > 0 && this.nr >= [4, 12, 22][i], o = f.objekt; if (!da) { o.visible = false; return; } const b = this.l[(Math.floor(t / 5 + i * 0.4) * 7 + i * 5) % this.l.length], x = b.x + 0.7 * Math.sin(t * 1.3 + i * 2), z = b.z + 0.4 * Math.cos(t * 1.1 + i), y = this.boden(b.x, b.z) + 1.15 + 0.3 * Math.sin(t * 1.9 + i * 3); if (!o.visible) { o.visible = true; o.position.set(x + 4, y + 3, z); } const k = 1 - Math.exp(-1.6 * dt), dx = x - o.position.x, dz = z - o.position.z; o.position.x += dx * k; o.position.y = mische(o.position.y, y, k); o.position.z += dz * k; if (Math.hypot(dx, dz) > 0.1) o.rotation.y = Math.atan2(dx, dz); f.update(dt); });
  }
}
