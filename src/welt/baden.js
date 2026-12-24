import * as THREE from 'three';
import { std, tint, schaumStoff } from './dinge.js';
import { farbig, kugel, gitter, augen, mund, netz } from './riff.js';
import { weich } from '../mathe.js';
const C = (h) => new THREE.Color(h), V2 = (l) => l.map(([x, y]) => new THREE.Vector2(x, y));
const rohr = (a, b, h, x, y, z, f, n = 18) => farbig(new THREE.CylinderGeometry(a, b, h, n).translate(x, y, z), f, 0.76);
/** zwei Sätze Seifenflaschen, sie wechseln von Bad zu Bad */
export const SEIFEN = [['#ff7fb4', '#58bdf5', '#ffcf3a'], ['#74d65c', '#a883ff', '#ff9445']];
/** Seifenflasche mit Gesicht, Pumpe oben, Füße bei y = 0, etwa 1,3 hoch */
export function flasche(f) {
  const o = new THREE.Group(), leib = new THREE.LatheGeometry(V2([[0.001, 0], [0.3, 0], [0.37, 0.05], [0.4, 0.2], [0.41, 0.52], [0.37, 0.74], [0.25, 0.88], [0.15, 0.93], [0.14, 1.0], [0.001, 1.0]]), 36), hell = C(f).lerp(C('#ffffff'), 0.4);
  const l = [tint(leib, (c, x, y, z, nx) => c.set(f).lerp(hell, weich(0.1, 0.9, -nx) * 0.55).multiplyScalar(0.82 + 0.18 * weich(0, 0.3, y))), kugel(0.3, 0, 0.42, 0.2, '#fffaf2', 0.98, 0.94, 0.75, 28), ...augen(0.075, 0.105, 0.5, 0.4, 0.16), mund(0.07, 0.385, 0.425, '#b0485e', 2.3), kugel(0.045, 0.19, 0.4, 0.37, '#ffa9b8', 1, 0.7, 0.4, 10), kugel(0.045, -0.19, 0.4, 0.37, '#ffa9b8', 1, 0.7, 0.4, 10)];
  const p = netz([rohr(0.05, 0.05, 0.2, 0, 0.06, 0, '#e8edf2'), rohr(0.17, 0.19, 0.08, 0, -0.02, 0, '#ffffff', 24), kugel(0.15, 0, 0.18, 0, '#ffffff', 1, 0.5, 1, 20), farbig(new THREE.CapsuleGeometry(0.055, 0.2, 5, 12).rotateX(Math.PI / 2 - 0.12).translate(0, 0.18, 0.2), '#ffffff')]); p.position.y = 1.04; o.add(netz(l), p); o.userData = { pumpe: p, farbe: f }; return o;
}
/** Schaumfrisuren im Kopfmaß: Sahnehaube, Hasenohren, Irokese, Rauschebart */
const FR = [
  () => { const l = []; for (const [n, r, y, q] of [[9, 0.3, 0.46, 0.15], [7, 0.23, 0.62, 0.14], [5, 0.15, 0.78, 0.125], [3, 0.08, 0.92, 0.11]]) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + y * 5; l.push([Math.sin(a) * r, y + i * 0.012, 0.03 + Math.cos(a) * r, q]); } l.push([0, 0.52, 0.03, 0.26], [0, 0.72, 0.03, 0.18], [0.02, 1.03, 0.05, 0.1], [0.07, 1.14, 0.06, 0.065]); return l; },
  () => { const l = []; for (const s of [1, -1]) for (let i = 0; i < 8; i++) { const u = i / 7; l.push([s * (0.17 + 0.13 * u + 0.03 * Math.sin(u * 5)), 0.46 + u * 0.78, 0.02 - 0.1 * u * u, 0.13 + 0.05 * Math.sin(u * 3.1) - 0.03 * u]); if (i > 0 && i < 7) l.push([s * (0.17 + 0.13 * u) + s * 0.07, 0.46 + u * 0.78, 0.06 - 0.1 * u * u, 0.1]); } for (let i = 0; i < 6; i++) l.push([(i - 2.5) * 0.09, 0.47 + 0.03 * Math.cos(i * 2), 0.17 - 0.02 * Math.abs(i - 2.5), 0.095]); return l; },
  () => { const l = []; for (let i = 0; i < 9; i++) { const u = i / 8, z = 0.33 - u * 0.78, y = 0.42 - 0.34 * u ** 2.4; for (let k = 0; k < 4; k++) l.push([0.025 * Math.sin(i * 3 + k * 2), y + k * 0.115 * (1 - 0.35 * u), z - k * 0.05, 0.12 - k * 0.018]); } return l; },
  () => { const l = [[0.1, 0.5, 0.12, 0.1], [-0.08, 0.52, 0.1, 0.12], [0.01, 0.6, 0.08, 0.1]]; for (const s of [1, -1]) { for (let i = 0; i < 4; i++) l.push([s * (0.06 + i * 0.075), 0.07 + 0.018 * i * i, 0.68 - 0.035 * i - 0.01 * i * i, 0.08 - i * 0.009]); } for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - r; i++) { const u = i - (5 - r) / 2; l.push([u * 0.1, -0.13 - r * 0.12 - 0.01 * Math.abs(u), 0.47 + 0.03 * r - 0.03 * u * u, 0.105 - r * 0.012]); } return l; },
];
export const FRISUREN = FR.length;
export class Frisur {
  constructor() { this.o = new THREE.Group(); this.stoff = schaumStoff(); this.l = FR.map((f) => { const m = netz(f().map(([x, y, z, r]) => tint(new THREE.IcosahedronGeometry(r, 2).translate(x, y, z), (c) => c.set('#ffffff'))), this.stoff); m.visible = false; this.o.add(m); return m; }); this.i = -1; this.k = 0; this.v = 0; this.ziel = 0; }
  zeig(i, farbe) { this.i = i; this.l.forEach((m, k) => { m.visible = k === i; }); this.stoff.color.copy(farbe); this.k = 0.25; this.v = 5; this.ziel = 1; }
  weg() { this.i = -1; this.ziel = this.k = this.v = 0; this.l.forEach((m) => { m.visible = false; }); this.o.removeFromParent(); }
  update(dt) { if (this.i < 0) return; const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; for (let q = 0; q < n; q++) { this.v += ((this.ziel - this.k) * 190 - this.v * 11) * h; this.k += this.v * h; } const k = Math.max(0.001, this.k), w = klemmeW(this.v * 0.05); this.l[this.i].scale.set(k * (1 - w), k * (1 + w), k * (1 - w)); this.l[this.i].visible = k > 0.03; }
}
const klemmeW = (x) => Math.max(-0.22, Math.min(0.22, x));
/** Badeplatz: runder Holzrost mit Kieselrand und eine Wäscheleine mit Handtüchern; Maß 1 = Dino-Maß */
export class Badeplatz {
  constructor() {
    const o = (this.objekt = new THREE.Group()), l = [], R = 1.34; for (let i = 0; i < 13; i++) { const x = -1.2 + i * 0.2, z = Math.sqrt(R * R - x * x); l.push(farbig(new THREE.BoxGeometry(0.175, 0.05, 2 * z).translate(x, -0.012, -0.12), i & 1 ? '#d9a466' : '#e8bd84', 0.72)); }
    for (let i = 0; i < 30; i++) { const a = (i / 30) * 6.283, r = 0.1 + 0.035 * Math.sin(i * 5.3); l.push(kugel(r, Math.sin(a) * (R + 0.09), 0.01, -0.12 + Math.cos(a) * (R + 0.09), ['#dfe5ea', '#c9d3dc', '#f3efe6'][i % 3], 1.15, 0.62, 1, 12)); } const m = netz(l); m.receiveShadow = true; o.add(m);
    const le = (this.leine = new THREE.Group()), st = [], H = 1.72, B = 2.15; for (const s of [1, -1]) st.push(rohr(0.05, 0.065, H + 0.12, s * B, H / 2, 0, '#c98a4e', 14), kugel(0.095, s * B, H + 0.1, 0, s > 0 ? '#ff7fb4' : '#58bdf5')); const seil = Array.from({ length: 21 }, (_, i) => { const u = i / 20; return new THREE.Vector3((u * 2 - 1) * B, H - 0.02 - 0.2 * Math.sin(u * Math.PI), 0); }), ku = new THREE.CatmullRomCurve3(seil); st.push(farbig(new THREE.TubeGeometry(ku, 40, 0.014, 6), '#fff6e2')); le.add(netz(st)); le.position.set(0.1, 0, -2.25); le.rotation.y = 0.08;
    const tuch = (b, h, f) => tint(gitter(12, 14, (u, w) => [(0.5 - u) * b, -w * h, 0.035 * Math.sin(u * 9 + 1) * (0.25 + w)]), f), punkt = C('#ffffff'); this.tuecher = [[-1.55, 0.62, 0.86, (c, x, y) => c.set(Math.sin(y * 24) > 0 ? '#ff9cc4' : '#fff6fa')], [-0.72, 0.5, 0.62, (c, x, y) => c.set('#ffd84d').lerp(punkt, weich(0.55, 0.7, Math.sin(x * 26) * Math.sin(y * 26)))], [0.72, 0.52, 0.66, (c, x, y) => c.set('#8ee07a').lerp(punkt, weich(0.5, 0.65, Math.sin(x * 26) * Math.sin(y * 26)))], [1.5, 0.64, 0.9, (c, x) => c.set(Math.sin(x * 27) > 0 ? '#7cc9f7' : '#f4fbff')]].map(([x, b, h, f], i) => { const g = new THREE.Group(), q = netz([tuch(b, h, f), ...[1, -1].map((s) => farbig(new THREE.BoxGeometry(0.035, 0.12, 0.05).translate(s * b * 0.36, 0.01, 0), '#ff8a4a'))], this.stoff ??= std({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 })); ku.getPointAt((x + B) / (2 * B), g.position); g.rotation.order = 'YXZ'; g.add(q); g.userData.i = i; le.add(g); return g; }); o.add(le); o.visible = false; this.da = 0; this.ziel = 0;
  }
  update(dt, t, s, x, y, z) { this.da += (this.ziel - this.da) * (1 - Math.exp(-7 * dt)); const o = this.objekt; o.visible = this.da > 0.02; if (!o.visible) return; o.position.set(x, y + 0.02 * s, z); o.scale.setScalar(s * this.da); for (const g of this.tuecher) { const i = g.userData.i; g.rotation.x = 0.13 * Math.sin(t * 1.7 + i * 1.3) + 0.05 * Math.sin(t * 3.9 + i); g.rotation.z = 0.03 * Math.sin(t * 1.3 + i * 2); } }
}
