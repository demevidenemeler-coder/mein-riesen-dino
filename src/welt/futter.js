import * as THREE from 'three';
import { std, tint, zus, melone, eis } from './dinge.js';
import { beere } from './gartenland.js';
import { weich, mische } from '../mathe.js';
// Obst und Eissorten zum Abwechseln: gleiche Größe wie die Melone, Mitte im Ursprung
const C = (h) => new THREE.Color(h), GLANZ = std({ vertexColors: true, roughness: 0.34 });
const netz = (l) => { const m = new THREE.Mesh(zus(l), GLANZ), o = new THREE.Group(); m.castShadow = true; o.add(m); return o; };
function apfel() {
  const p = [[0.001, -0.7], [0.16, -0.82], [0.4, -0.88], [0.7, -0.72], [0.95, -0.28], [1.03, 0.14], [0.96, 0.5], [0.74, 0.77], [0.46, 0.86], [0.22, 0.78], [0.08, 0.62], [0.001, 0.56]].map((q) => new THREE.Vector2(...q)), g = new THREE.LatheGeometry(new THREE.SplineCurve(p).getPoints(34).map((q) => q.set(Math.max(0.0005, q.x), q.y)), 40), rot = C('#e8262f'), gelb = C('#ffcf4d'), gruen = C('#a9cf4a');
  const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), y = q.getY(i), k = 1 + 0.035 * Math.cos(Math.atan2(z, x) * 5) * weich(0.5, -0.8, y); q.setXYZ(i, x * k, y, z * k); } g.computeVertexNormals();
  tint(g, (c, x, y, z) => { const a = Math.atan2(z, x), r = Math.hypot(x, z); c.copy(rot).lerp(gelb, 0.75 * weich(0.35, 1, Math.cos(a - 1.1)) * weich(1, 0, Math.abs(y - 0.1)) + 0.1 * Math.max(0, Math.sin(a * 23 + y * 2))).lerp(gruen, weich(0.42, 0.12, r) * 0.9); });
  const st = new THREE.CapsuleGeometry(0.055, 0.42, 4, 8).rotateZ(-0.25).translate(0.05, 0.92, 0), b = new THREE.SphereGeometry(0.34, 18, 12).scale(1, 0.16, 0.5), bp = b.attributes.position; for (let i = 0; i < bp.count; i++) { const u = bp.getX(i) / 0.34; bp.setZ(i, bp.getZ(i) * (1 - 0.55 * weich(-0.1, 1, u))); bp.setY(i, bp.getY(i) + 0.12 * (1 - u * u)); } b.computeVertexNormals(); b.rotateZ(0.35).translate(0.42, 1.06, 0.03);
  return netz([g, tint(st, (c) => c.set('#7a4e26')), tint(b, (c, x, y, z) => c.set(Math.abs(z - 0.03) < 0.03 ? '#a4dd6b' : '#58b344'))]);
}
function banane() {
  const k = new THREE.CatmullRomCurve3([[-1.12, 0.62, 0], [-0.82, 0.12, 0], [-0.3, -0.3, 0], [0.32, -0.34, 0], [0.86, 0.04, 0], [1.14, 0.56, 0]].map((q) => new THREE.Vector3(...q))), N = 40, M = 20, g = new THREE.TubeGeometry(k, N, 1, M), p = g.attributes.position, c = new THREE.Vector3(), us = [];
  for (let i = 0; i <= N; i++) { const u = i / N; k.getPointAt(u, c); const r = i === 0 || i === N ? 0.001 : mische(0.085, 0.4, weich(0.03, 0.27, u) * weich(1.0, 0.72, u)); for (let j = 0; j <= M; j++) { const q = i * (M + 1) + j, a = (j / M) * 6.283, f = r * (1 + 0.05 * Math.cos(a * 5)); p.setXYZ(q, c.x + (p.getX(q) - c.x) * f, c.y + (p.getY(q) - c.y) * f, c.z + (p.getZ(q) - c.z) * f); us.push([u, a]); } } g.computeVertexNormals();
  let n = 0; const gelb = C('#ffd52e'), hell = C('#fff08a'), gr = C('#b7cf4a'), br = C('#5e4020'); tint(g, (o) => { const [u, a] = us[n++]; o.copy(gelb).lerp(hell, 0.35 * weich(0.6, 1, Math.cos(a * 5))).lerp(gr, 0.7 * weich(0.2, 0.05, u)).lerp(br, Math.max(weich(0.045, 0.02, u), weich(0.955, 0.98, u))); }); return netz([g]);
}
/** Obst der Reihe nach: Bild auf der Taste, Krümel, Saft und was das Kind dazu sagt */
export const OBST = [
  { bild: 'melone', form: melone, farbe: ['#ff5a5f', '#ff7a78', '#ff5a5f', '#5cb85c', '#d9f2c0'], saft: ['#ff8a8a', '#ffb3b3'], satz: 'fang' },
  { bild: 'banane', form: banane, farbe: ['#fff3c0', '#ffe98a', '#fff8dc', '#ffd52e'], saft: ['#fff3c0', '#ffe98a'], satz: 'obst_banane' },
  { bild: 'erdbeere', form: () => { const o = new THREE.Group(), b = beere(0.95); b.position.y = 0.08; o.add(b); return o; }, farbe: ['#ff3d4a', '#ff7a80', '#ffd0c8', '#6cbb4c'], saft: ['#ff5a64', '#ff9aa0'], satz: 'obst_erdbeere' },
  { bild: 'apfel', form: apfel, farbe: ['#fff6d8', '#f6ecb8', '#e8262f', '#fff6d8'], saft: ['#fff1b0', '#ffffff'], satz: 'obst_apfel' },
];
export const EISE = [
  { bild: 'eis', k: undefined, farbe: ['#ff8fb4', '#8fdcb4', '#fff1c4', '#e9b063', '#ffffff'], flocken: ['#ffffff', '#ffffff', '#e2f4ff', '#c6e8ff'], satz: 'eis_lecker' },
  { bild: 'eis-schoko', k: [['#7a4a2b', '#a06a42'], ['#e9c48f', '#fbe3bd'], ['#5e3520', '#8a5636']], farbe: ['#7a4a2b', '#a06a42', '#e9c48f', '#5e3520', '#e9b063'], flocken: ['#ffffff', '#f3dcc0', '#b98560', '#ffffff'], satz: 'eis_schoko' },
  { bild: 'eis-blau', k: [['#5f7fe8', '#9db6ff'], ['#a77be6', '#d3b8ff'], ['#58c8ee', '#b8ecff']], farbe: ['#5f7fe8', '#a77be6', '#58c8ee', '#d3b8ff', '#e9b063'], flocken: ['#cfe0ff', '#b8ecff', '#d9c6ff', '#ffffff'], satz: 'eis_blau' },
  { bild: 'eis-zitrone', k: [['#ffd934', '#fff08a'], ['#ff9f43', '#ffcb8a'], ['#b8e04a', '#e2f7a0']], farbe: ['#ffd934', '#ff9f43', '#b8e04a', '#fff08a', '#e9b063'], flocken: ['#fff6b8', '#ffffff', '#ffe08a', '#ffffff'], satz: 'eis_zitrone' },
];
for (const e of EISE) e.form = () => eis(e.k);
/** Halter mit allen Sorten; userData.zeig(i) schaltet um */
export function sorten(l) { const v = l.map((q) => q.form()); return () => { const o = new THREE.Group(), k = v.map((x) => { const c = x.clone(); c.visible = false; o.add(c); return c; }); k[0].visible = true; o.userData.zeig = (i) => k.forEach((c, j) => (c.visible = j === i)); return o; }; }
