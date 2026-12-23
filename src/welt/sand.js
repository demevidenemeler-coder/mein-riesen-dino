import * as THREE from 'three';
import { std } from './dinge.js';
import { klemme, mische, weich, saatZufall } from '../mathe.js';
import { rauschen } from '../dino/haut.js';
import { fbm } from './gelaende.js';
// Sandhaufen aus einem Höhengitter: der Finger schiebt Sand weg, steile Kanten rutschen nach. Maße in Haufeneinheiten, y = 0 ist der Boden
export const RX = 1.75, RZ = 1.1, HH = 0.72;
const NX = 66, NZ = 44, BX = RX * 2.08, BZ = RZ * 2.1, WX = BX / (NX - 1), WZ = BZ / (NZ - 1), N = NX * NZ;
const HELL = new THREE.Color('#f3dca4'), FEUCHT = new THREE.Color('#c39a5c');
const rand = (x, z) => { const a = Math.atan2(z / RZ, x / RX); return Math.hypot(x / RX, z / RZ) * (1 + 0.035 * Math.sin(a * 3 + 1) + 0.025 * Math.sin(a * 7)); };
/** Sandmaterial mit feiner Körnung */
export function sandMaterial() {
  const m = std({ vertexColors: true, roughness: 1 }); m.onBeforeCompile = (s) => { s.uniforms.uKorn = { value: rauschen() }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKo=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKo; uniform sampler2D uKorn;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat k1=texture2D(uKorn,vKo.xz*1.7).r, k2=texture2D(uKorn,vKo.xz*9.0+vKo.y*3.0).g; diffuseColor.rgb*=0.90+0.10*k1+0.13*k2; diffuseColor.rgb+=vec3(0.10,0.085,0.05)*smoothstep(0.70,0.78,k2);'); }; m.customProgramCacheKey = () => 'sand'; return m;
}
export class Sandhaufen {
  constructor() {
    this.h = new Float32Array(N); this.voll = new Float32Array(N); this.grund = new Float32Array(N); this.r = new Float32Array(N); this.pos = new Float32Array(N * 3); this.nor = new Float32Array(N * 3); this.far = new Float32Array(N * 3); const idx = [];
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, x = i * WX - BX / 2, z = j * WZ - BZ / 2, r = (this.r[k] = rand(x, z)); this.grund[k] = r < 1 ? 0.055 * (1 - r ** 10) + 0.012 * fbm(x * 5, z * 5) : -0.07 * klemme((r - 1) * 12, 0, 1); this.voll[k] = r < 1 ? Math.max(this.grund[k], HH * Math.pow(1 - r * r, 0.95) * (0.84 + 0.32 * fbm(x * 1.9 + 4, z * 1.9))) : this.grund[k]; this.h[k] = this.voll[k]; this.pos[3 * k] = x; this.pos[3 * k + 2] = z; if (i < NX - 1 && j < NZ - 1) idx.push(k, k + NX, k + 1, k + 1, k + NX, k + NX + 1); }
    const g = (this.g = new THREE.BufferGeometry()); for (const [n, a] of [['position', this.pos], ['normal', this.nor], ['color', this.far]]) g.setAttribute(n, new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.2, 0), 2.3);
    this.netz = new THREE.Mesh(g, sandMaterial()); this.netz.castShadow = this.netz.receiveShadow = true; this.rutscht = 0; this.neu = true; this.zeichne();
  }
  _k(x, z) { const u = klemme((x + BX / 2) / WX, 0, NX - 1.001), v = klemme((z + BZ / 2) / WZ, 0, NZ - 1.001); return [u | 0, v | 0, u - (u | 0), v - (v | 0)]; }
  hoehe(x, z) { const [i, j, a, b] = this._k(x, z), k = j * NX + i, h = this.h; return mische(mische(h[k], h[k + 1], a), mische(h[k + NX], h[k + NX + 1], a), b); }
  drin(x, z, r = 0.95) { return rand(x, z) < r; }
  /** Sand an einer Stelle wegnehmen; ein Teil landet in Schieberichtung davor. Liefert die weggenommene Menge */
  grabe(x, z, dx, dz, kraft, R) {
    const l = Math.hypot(dx, dz), qx = l > 1e-4 ? x + (dx / l) * R * 1.5 : x, qz = l > 1e-4 ? z + (dz / l) * R * 1.5 : z, h = this.h, R2 = R * R; let weg = 0, ge = 0;
    const jeder = (X, Z, f) => { const [i, j] = this._k(X, Z), a = Math.ceil((R * 1.9) / WX), b = Math.ceil((R * 1.9) / WZ); for (let q = Math.max(1, j - b); q <= Math.min(NZ - 2, j + b); q++) for (let p = Math.max(1, i - a); p <= Math.min(NX - 2, i + a); p++) { const k = q * NX + p, d2 = (this.pos[3 * k] - X) ** 2 + (this.pos[3 * k + 2] - Z) ** 2; f(k, Math.exp(-d2 / R2)); } };
    jeder(x, z, (k, g) => { if (this.r[k] >= 1) return; const n = Math.min(h[k] - this.grund[k], kraft * g); h[k] -= n; weg += n; }); if (weg > 0.001 && l > 1e-4) { jeder(qx, qz, (k, g) => { ge += g; }); const m = (weg * 0.38) / Math.max(1, ge); jeder(qx, qz, (k, g) => { if (this.r[k] < 0.97) h[k] = Math.min(h[k] + m * g, this.voll[k] + 0.12 * Math.min(1, 3 * (1 - this.r[k]))); }); }
    this.neu = true; this.rutscht = 0.5; return weg;
  }
  /** zu steile Stellen rutschen nach */
  _rutsch() { const h = this.h, t = 0.052; for (const [d, w] of [[1, WX], [NX, WZ]]) { const m = t * (w / WX); for (let k = NX; k < N - NX; k++) { if (this.r[k] >= 1 || this.r[k + d] >= 1) continue; const e = h[k] - h[k + d]; if (e > m) { const q = Math.min((e - m) * 0.32, h[k] - this.grund[k]); h[k] -= q; h[k + d] += q; } else if (e < -m) { const q = Math.min((-e - m) * 0.32, h[k + d] - this.grund[k + d]); h[k + d] -= q; h[k] += q; } } } }
  /** Haufen wieder aufschieben, u = 0…1 je Schritt */
  fuelle(u) { for (let k = 0; k < N; k++) this.h[k] += (this.voll[k] - this.h[k]) * u; this.neu = true; }
  /** Strahl (Haufeneinheiten) gegen den Sand */
  strahl(o, d, out) { let t = Math.max(0, (1.0 - o.y) / d.y); for (let i = 0; i < 220; i++, t += 0.022) { const x = o.x + d.x * t, z = o.z + d.z * t, y = o.y + d.y * t; if (y < Math.max(0, this.hoehe(x, z)) && Math.abs(x) < BX / 2 && Math.abs(z) < BZ / 2) { out.set(x, y, z); return this.drin(x, z, 1.02); } if (y < 0) { out.set(x, 0, z); return false; } } return false; }
  update(dt) { if (this.rutscht > 0) { this.rutscht -= dt; this._rutsch(); this.neu = true; } if (this.neu) this.zeichne(); }
  zeichne() {
    this.neu = false; const { h, pos, nor, far, r } = this; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, a = (h[k - (i > 0)] - h[k + (i < NX - 1)]) / (2 * WX), b = (h[k - (j > 0 ? NX : 0)] - h[k + (j < NZ - 1 ? NX : 0)]) / (2 * WZ), l = 1 / Math.hypot(a, 1, b); pos[3 * k + 1] = h[k]; nor[3 * k] = a * l; nor[3 * k + 1] = l; nor[3 * k + 2] = b * l; const t = weich(0.03, 0.42, this.voll[k] - h[k]) * 0.85 * weich(1, 0.8, r[k]); far[3 * k] = mische(HELL.r, FEUCHT.r, t); far[3 * k + 1] = mische(HELL.g, FEUCHT.g, t); far[3 * k + 2] = mische(HELL.b, FEUCHT.b, t); }
    for (const n of ['position', 'normal', 'color']) this.g.attributes[n].needsUpdate = true;
  }
}
