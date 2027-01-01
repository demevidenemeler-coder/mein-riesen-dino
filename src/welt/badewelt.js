import * as THREE from 'three';
import { std, tint } from './dinge.js';
import { farbig, kugel, augen, mund, netz } from './riff.js';
import { frosch } from './pfuetze.js';
import { bild } from './dinge.js';
import { weich, saatZufall } from '../mathe.js';
// Neues für die Badestube auf der Wiese: Badetiere, Duschen, Schwämme und der Handtuch-Turban
const C = (h) => new THREE.Color(h), GUMMI = std({ vertexColors: true, roughness: 0.28 }), MATT = std({ vertexColors: true, roughness: 0.75 });
const bogen = (pts, r0, r1, f, n = 24, seg = 12) => { const k = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(k, n, 1, seg), p = g.attributes.position, a = new THREE.Vector3(); for (let i = 0; i <= n; i++) { k.getPointAt(i / n, a); const r = r0 + (r1 - r0) * (i / n); for (let j = 0; j <= seg; j++) { const q = i * (seg + 1) + j; p.setXYZ(q, a.x + (p.getX(q) - a.x) * r, a.y + (p.getY(q) - a.y) * r, a.z + (p.getZ(q) - a.z) * r); } } g.computeVertexNormals(); return farbig(g, f, 0.74); };
const backen = (x, y, z, r = 0.06) => [1, -1].map((s) => kugel(r, s * x, y, z, '#ff9db0', 1, 0.7, 0.45, 10));

// ---- Badetiere aus Gummi, Blick nach +z, Füße bei y = 0, etwa 1 hoch ----
function wal() {
  const o = new THREE.Group(), B = '#4fa8e8', l = [kugel(0.5, 0, 0.42, 0.02, B, 1.05, 0.86, 1.2, 30), kugel(0.47, 0, 0.3, 0.08, '#eef8ff', 1.0, 0.72, 1.16, 26), kugel(0.1, 0, 0.84, -0.05, '#3585c4', 1, 0.3, 1, 14), ...augen(0.085, 0.27, 0.5, 0.5, 0.4), mund(0.2, 0.4, 0.6, '#2c5f8c', 1.7), ...backen(0.4, 0.37, 0.48, 0.07)];
  for (const s of [1, -1]) l.push(kugel(0.2, 0, 0, 0, '#3f97da', 1.3, 0.3, 0.7, 16).rotateZ(-s * 0.5).translate(s * 0.55, 0.22, 0.05)); o.add(netz(l, GUMMI));
  const q = new THREE.Group(), f = [bogen([[0, 0, 0.1], [0, 0.1, -0.15], [0, 0.34, -0.3]], 0.2, 0.08, B)]; for (const s of [1, -1]) f.push(kugel(0.2, 0, 0, 0, '#3f97da', 1.25, 0.36, 0.7, 16).rotateZ(s * 0.45).translate(s * 0.19, 0.42, -0.34)); q.add(netz(f, GUMMI)); q.position.set(0, 0.42, -0.48); o.add(q); o.userData = { schwanz: q }; return o;
}
function krake() {
  const o = new THREE.Group(), F = '#ff8fc0', l = [kugel(0.4, 0, 0.66, 0, F, 1, 1.05, 0.96, 28), kugel(0.33, 0, 0.36, 0, F, 1.1, 0.7, 1.05, 22), ...augen(0.095, 0.15, 0.64, 0.33, 0.25), mund(0.1, 0.47, 0.375, '#a33768', 2.2), ...backen(0.27, 0.5, 0.29)];
  for (const [x, y, z, r] of [[0.16, 0.98, 0.12, 0.06], [-0.13, 1.0, 0.1, 0.045], [-0.24, 0.9, -0.1, 0.07], [0.05, 1.05, -0.08, 0.05]]) l.push(kugel(r, x, y, z, '#ffd0e4', 1.2, 0.6, 1.2, 10));
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 6.283, s = Math.sin(a), c = Math.cos(a); l.push(bogen([[s * 0.16, 0.3, c * 0.16], [s * 0.36, 0.1, c * 0.36], [s * 0.54, 0.07, c * 0.54], [s * 0.64, 0.2, c * 0.64]], 0.13, 0.055, i & 1 ? F : '#ffa6cd', 14, 10), kugel(0.058, s * 0.64, 0.21, c * 0.64, '#ffd0e4', 1, 1, 1, 10)); } o.add(netz(l, GUMMI)); return o;
}
function kroete() {
  const o = new THREE.Group(), P = new THREE.SphereGeometry(0.5, 32, 18, 0, 6.3, 0, 1.62).scale(1, 0.86, 1.05).translate(0, 0.2, -0.04), G = '#8ed65a', l = [tint(P, (c, x, y, z) => { const k = Math.sin(Math.atan2(x, z) * 3) * Math.sin(y * 13); c.set('#ff9d3c').lerp(C('#ffcf6a'), weich(0.1, 0.35, k)).multiplyScalar(0.84 + 0.16 * weich(0.1, 0.5, y)); }), farbig(new THREE.TorusGeometry(0.49, 0.075, 10, 32).rotateX(Math.PI / 2).scale(1, 1, 1.05).translate(0, 0.2, -0.04), '#ffe3a0', 0.8), kugel(0.46, 0, 0.17, -0.04, '#fff0c4', 1, 0.3, 1.04, 20)]; o.add(netz(l, GUMMI));
  const k = new THREE.Group(); k.add(netz([kugel(0.25, 0, 0.16, 0.2, G, 1, 0.98, 1, 22), kugel(0.14, 0, 0.02, -0.02, G, 1, 1, 1.5, 14), ...augen(0.075, 0.11, 0.24, 0.39, 0.2), mund(0.09, 0.13, 0.435, '#3f7a2c', 2), ...backen(0.19, 0.11, 0.33, 0.045)], GUMMI)); k.position.set(0, 0.28, 0.42); o.add(k);
  const b = []; for (const s of [1, -1]) b.push(kugel(0.17, s * 0.46, 0.1, 0.3, G, 1.25, 0.5, 0.9, 14), kugel(0.15, s * 0.42, 0.1, -0.38, G, 1.1, 0.5, 1, 14)); b.push(kugel(0.07, 0, 0.16, -0.6, G, 0.8, 0.7, 1.6, 10)); const bn = netz(b, GUMMI); o.add(bn); o.userData = { kopf: k, beine: bn }; return o;
}
/** Wal (spritzt), Frosch (hüpft), Krake (bläst Blasen), Schildkröte (kreiselt) */
export const GAESTE = [wal, () => { const f = frosch(); f.children[0].scale.setScalar(0.92); return f; }, krake, kroete];

// ---- Duschen ----
/** Gießkanne mit Gesicht, Mitte im Ursprung, Brause unten links; userData.aus = wo das Wasser herauskommt */
function kanne() {
  const o = new THREE.Group(), F = '#ffc93c', l = [farbig(new THREE.CylinderGeometry(0.44, 0.54, 0.86, 36).translate(0.3, 0.1, 0), F, 0.78), farbig(new THREE.TorusGeometry(0.45, 0.05, 10, 36).rotateX(Math.PI / 2).translate(0.3, 0.53, 0), '#ff9a3d'), farbig(new THREE.TorusGeometry(0.54, 0.05, 10, 36).rotateX(Math.PI / 2).translate(0.3, -0.33, 0), '#ff9a3d'), farbig(new THREE.CircleGeometry(0.43, 30).rotateX(-Math.PI / 2).translate(0.3, 0.5, 0), '#8fdcff'), bogen([[0.72, 0.38, 0], [1.05, 0.42, 0], [1.1, 0.05, 0], [0.8, -0.2, 0]], 0.06, 0.06, '#ff9a3d'), bogen([[-0.02, -0.12, 0], [-0.4, 0.05, 0], [-0.72, 0.34, 0]], 0.17, 0.09, F), farbig(new THREE.CylinderGeometry(0.3, 0.1, 0.2, 26).rotateZ(1.15).translate(-0.82, 0.4, 0), '#ff9a3d')];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; l.push(kugel(0.032, 0, Math.cos(a) * 0.16, Math.sin(a) * 0.16, '#7c4a1e', 0.6, 1, 1, 8).rotateZ(-0.42).translate(-0.915, 0.445, 0)); }
  l.push(...[...augen(0.1, 0.17, 0.2, 0.44, 0.2), mund(0.12, 0.02, 0.5, '#9a5a12', 2.2), ...backen(0.28, 0.05, 0.43, 0.065)].map((g) => g.translate(0.3, 0, 0))); const k = netz(l, GUMMI); k.rotation.z = 0.95; const h = new THREE.Group(); h.add(k); o.add(h); h.scale.setScalar(1.15); return o;
}
/** kleiner Elefant auf einem Wölkchen, duscht mit dem Rüssel nach unten */
function elefant() {
  const o = new THREE.Group(), G = '#a9b9dc', H = '#c6d2ee', w = []; for (const [x, y, z, r] of [[0, -0.28, 0, 0.5], [-0.55, -0.34, 0.02, 0.38], [0.55, -0.33, 0.02, 0.4], [-0.95, -0.38, 0, 0.24], [0.97, -0.38, 0, 0.25], [0.2, -0.2, -0.25, 0.42]]) w.push(tint(new THREE.SphereGeometry(r, 22, 14).scale(1, 0.72, 0.85).translate(x, y, z), (c, X, Y, Z, nx, ny) => c.set('#b9d3ee').lerp(C('#ffffff'), weich(-0.6, 0.5, ny)))); o.add(netz(w, MATT));
  const l = [kugel(0.48, 0, 0.24, -0.16, G, 1, 0.9, 1, 26), kugel(0.42, 0, 0.62, 0.2, G, 1.05, 0.98, 0.92, 28), kugel(0.1, 0, 1.03, 0.14, G, 0.5, 1, 0.5, 10), ...augen(0.085, 0.17, 0.72, 0.53, 0.25), ...backen(0.3, 0.55, 0.47, 0.065), mund(0.1, 0.44, 0.53, '#5a668c', 2)]; for (const s of [1, -1]) l.push(kugel(0.15, s * 0.3, 0.02, 0.26, G, 1, 0.9, 1.1, 14), kugel(0.1, s * 0.3, 0.0, 0.37, '#eef2ff', 1, 0.7, 0.5, 10)); o.add(netz(l, GUMMI));
  const oh = [1, -1].map((s) => { const q = new THREE.Group(); q.add(netz([kugel(0.34, s * 0.27, 0, 0, G, 0.95, 1.12, 0.22, 20), kugel(0.25, s * 0.28, -0.01, 0.055, '#ffc2d4', 0.95, 1.1, 0.14, 16)], GUMMI)); q.position.set(s * 0.33, 0.68, 0.12); o.add(q); return q; });
  const r = new THREE.Group(); r.add(netz([bogen([[0, 0, 0], [0, -0.06, 0.22], [0, -0.3, 0.36], [0, -0.62, 0.36], [0, -0.78, 0.4]], 0.14, 0.085, G, 26, 14), farbig(new THREE.TorusGeometry(0.085, 0.03, 8, 18).rotateX(Math.PI / 2 - 0.3).translate(0, -0.79, 0.4), H)], GUMMI)); r.position.set(0, 0.58, 0.52); o.add(r); o.userData = { ohren: oh, ruessel: r }; return o;
}
export const DUSCHEN = [kanne, elefant];

// ---- Schwämme ----
/** Badeschwamm als Stern oder Herz, gleiches Maß wie der gelbe Schwamm */
export function formSchwamm(art) {
  const f = new THREE.Shape(); if (art === 'stern') for (let i = 0; i <= 10; i++) { const a = (i / 10) * 6.283, r = i % 2 ? 0.48 : 0.86; f[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } else { f.moveTo(0, -0.78); f.bezierCurveTo(-0.3, -0.5, -0.95, -0.15, -0.9, 0.32); f.bezierCurveTo(-0.86, 0.78, -0.2, 0.84, 0, 0.36); f.bezierCurveTo(0.2, 0.84, 0.86, 0.78, 0.9, 0.32); f.bezierCurveTo(0.95, -0.15, 0.3, -0.5, 0, -0.78); }
  const [a, b] = art === 'stern' ? ['#7fd6ff', '#4cb2e6'] : ['#ff9cc0', '#e8709c'], t = bild(256, 256, (x, n) => { x.fillStyle = a; x.fillRect(0, 0, n, n); const z = saatZufall(6); x.fillStyle = b; for (let i = 0; i < 60; i++) { x.beginPath(); x.ellipse(z() * n, z() * n, 3 + z() * 9, 3 + z() * 7, z() * 3, 0, 7); x.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.55, 0.55);
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.14, bevelSegments: 5, curveSegments: 14 }).translate(0, 0, -0.17).rotateX(-Math.PI / 2), o = new THREE.Group(); o.add(new THREE.Mesh(g, std({ map: t, roughness: 0.95 }))); const w = std({ color: '#ffffff', roughness: 0.25 }), z = saatZufall(8); for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1 + z() * 0.14, 12, 9), w); m.position.set((z() - 0.5) * 1.2, -0.34 + z() * 0.1, (z() - 0.5) * 1.1); o.add(m); } return o;
}

// ---- Handtuch ----
export const TUCH = [['#ff9cc4', '#fff6fa'], ['#ffd84d', '#ffffff'], ['#8ee07a', '#ffffff'], ['#7cc9f7', '#f4fbff']];
/** zusammengeknülltes Handtuch zum Rubbeln */
export function knaeuel(i) { const [a, b] = TUCH[i], g = new THREE.SphereGeometry(1, 48, 32), p = g.attributes.position, v = new THREE.Vector3(); for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k); const r = 1 + 0.13 * Math.sin(v.x * 7 + v.y * 4) * Math.cos(v.z * 6) + 0.07 * Math.sin(v.y * 13 + v.x * 3); p.setXYZ(k, v.x * r, v.y * r * 0.62, v.z * r * 0.85); } g.computeVertexNormals(); const o = new THREE.Group(); o.add(netz([tint(g, (c, x, y, z, nx, ny) => c.set(Math.sin(x * 11 + Math.sin(z * 4)) > 0 ? a : b).multiplyScalar(0.84 + 0.16 * weich(-0.7, 0.5, ny)))], MATT)); return o; }
/** Turban aus dem Handtuch, Kopfmaß wie die Schaumfrisuren */
export function turban(i) {
  const [a, b] = TUCH[i], l = [], o = new THREE.Group(); for (let k = 0; k < 5; k++) { const u = k / 4; l.push(farbig(new THREE.TorusGeometry(0.335 - 0.2 * u * u, 0.115 - 0.015 * u, 12, 40).rotateX(Math.PI / 2 + 0.16 * (k % 2 ? 1 : -1)).scale(1, 1, 1.02).translate(0, 0.45 + k * 0.095, 0.05), k & 1 ? b : a, 0.8)); }
  l.push(kugel(0.3, 0, 0.66, 0.05, a, 1, 0.72, 1, 24), bogen([[0, 0.84, 0.05], [0.05, 0.99, 0.0], [0.19, 1.05, -0.06], [0.28, 0.95, -0.12]], 0.13, 0.05, b, 18), kugel(0.11, 0, 0.53, 0.42, a, 1.15, 1, 0.7, 16), kugel(0.055, 0, 0.53, 0.5, '#ffdf5c', 1, 1, 0.6, 12)); o.add(netz(l, MATT)); return o;
}
