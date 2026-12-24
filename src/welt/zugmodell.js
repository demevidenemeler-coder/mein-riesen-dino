import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { std, tint, zus, tier } from './dinge.js';
import { gleis } from './gleis.js';
import { weich } from '../mathe.js';
// Holzspielzeug-Zug mit Gesicht. Maße in Zugeinheiten, y = 0 ist die Schienenoberkante, vorn ist +z
const C = (h) => new THREE.Color(h), DUNKEL = C('#22303a');
const farbig = (g, f, tief = 0.14) => { const c = C(f), d = c.clone().multiplyScalar(0.72); return tint(g, (o, x, y, z, nx, ny) => o.copy(c).lerp(d, weich(0.2, -0.9, ny) * (tief / 0.14) * 0.8)); };
const kiste = (b, h, l, r, x, y, z, f) => farbig(new RoundedBoxGeometry(b, h, l, 2, r).translate(x, y, z), f);
const rohr = (r1, r2, h, x, y, z, f, laengs = false, n = 24) => { const g = new THREE.CylinderGeometry(r1, r2, h, n, 1); if (laengs) g.rotateX(Math.PI / 2); return farbig(g.translate(x, y, z), f); };
const kugel = (r, x, y, z, f, sx = 1, sy = 1, sz = 1, n = 16) => farbig(new THREE.SphereGeometry(r, n, Math.round(n * 0.7)).scale(sx, sy, sz).translate(x, y, z), f);
const ring = (r, d, x, y, z, f) => farbig(new THREE.TorusGeometry(r, d, 6, 24).translate(x, y, z), f);
const HOLZ = std({ vertexColors: true, roughness: 0.42 });
const netz = (l) => { const m = new THREE.Mesh(zus(l), HOLZ); m.castShadow = m.receiveShadow = true; return m; };
export const RAD = 0.36;
export function lok() {
  const rot = '#e9473c', gold = '#ffc24a', blau = '#2f9aa0', creme = '#fff0d2', l = [
    kiste(1.28, 0.3, 3.1, 0.12, 0, 0.6, 0, '#2c5d6b'), rohr(0.62, 0.62, 1.7, 0, 1.3, 0.42, rot, true), ring(0.625, 0.055, 0, 1.3, -0.1, gold), ring(0.625, 0.055, 0, 1.3, 0.62, gold), ring(0.6, 0.085, 0, 1.3, 1.27, gold), kugel(0.6, 0, 1.3, 1.26, creme, 1, 1, 0.34, 22),
    rohr(0.27, 0.17, 0.62, 0, 2.12, 0.78, '#2c5d6b'), farbig(new THREE.TorusGeometry(0.25, 0.065, 8, 24).rotateX(Math.PI / 2).translate(0, 2.43, 0.78), gold), kugel(0.27, 0, 1.9, 0.12, gold, 1, 0.9, 1),
    kiste(1.36, 1.5, 1.12, 0.16, 0, 1.45, -0.98, blau), kiste(1.66, 0.2, 1.46, 0.1, 0, 2.27, -0.98, gold), kiste(1.24, 0.42, 0.5, 0.14, 0, 0.42, 1.62, gold), kiste(1.4, 0.56, 0.72, 0.13, 0, 1.31, -0.98, creme),
    kugel(0.145, 0.42, 0.98, 1.52, gold), kugel(0.145, -0.42, 0.98, 1.52, gold),
    // Gesicht
    kugel(0.1, 0.215, 1.4, 1.437, '#22303a', 1, 1.35, 0.45, 16), kugel(0.1, -0.215, 1.4, 1.437, '#22303a', 1, 1.35, 0.45, 16), kugel(0.032, 0.185, 1.46, 1.478, '#ffffff', 1, 1, 0.6, 8), kugel(0.032, -0.245, 1.46, 1.478, '#ffffff', 1, 1, 0.6, 8), kugel(0.105, 0.39, 1.2, 1.385, '#ff9fae', 1, 0.62, 0.35, 14), kugel(0.105, -0.39, 1.2, 1.385, '#ff9fae', 1, 0.62, 0.35, 14),
  ];
  const mund = new THREE.TorusGeometry(0.13, 0.026, 7, 18, 2.3); mund.rotateZ(-Math.PI / 2 - 1.15); mund.translate(0, 1.25, 1.463); l.push(farbig(mund, '#22303a'));
  for (const s of [1, -1]) { l.push(kiste(0.05, 0.56, 0.62, 0.02, s * 0.675, 1.62, -0.98, '#bfeaf4')); l.push(kiste(0.06, 0.1, 2.5, 0.03, s * 0.7, 0.42, 0.05, gold)); } return netz(l);
}
function wagen(f, rand, letzter) {
  const l = [kiste(1.24, 0.24, 2.3, 0.1, 0, 0.58, 0, '#2c5d6b'), kiste(1.38, 0.8, 2.24, 0.2, 0, 1.06, 0, f), kiste(1.46, 0.16, 2.32, 0.08, 0, 1.45, 0, rand), kiste(1.14, 0.06, 2.0, 0.02, 0, 1.52, 0, '#6b4a32'), rohr(0.07, 0.07, 0.5, 0, 0.6, 1.32, '#22303a', true, 10)];
  for (const s of [1, -1]) for (const z of [-0.62, 0, 0.62]) l.push(kugel(0.17, s * 0.69, 1.03, z, rand, 0.25, 1, 1, 8)); if (letzter) { l.push(kiste(1.2, 0.74, 0.34, 0.16, 0, 1.06, -1.24, '#ff8fa3'), kugel(0.16, 0, 1.06, -1.4, '#fff0d2', 1, 1, 0.4, 14)); } return netz(l);
}
/** liefert die Wagen von vorn nach hinten: {o, hinten} mit Abstand zur Lokmitte */
export function zugBauen() {
  const l = [{ o: new THREE.Group(), ab: 0 }, { o: new THREE.Group(), ab: 3.0 }, { o: new THREE.Group(), ab: 5.6 }, { o: new THREE.Group(), ab: 8.2 }]; l[0].o.add(lok()); l[1].o.add(wagen('#ffc53d', '#fff0d2')); l[2].o.add(wagen('#35b6b4', '#fff0d2')); l[3].o.add(wagen('#9a6fd0', '#ffe9a8', true));
  const gast = []; const setz = (i, art, s, z, dreh) => { const m = tier(art, true); m.scale.setScalar(s); m.position.set(0, 1.5, z); m.rotation.y = dreh; m.castShadow = false; l[i].o.add(m); gast.push(m); }; setz(2, 'ente', 1.75, 0.3, 0.45); setz(2, 'kueken', 1.25, -0.72, -0.3); setz(3, 'kueken', 1.5, 0.45, 0.5); setz(3, 'kueken', 1.25, -0.5, -0.5);
  // Räder: gemeinsam gezeichnet und gedreht
  const g = zus([rohr(RAD, RAD, 0.16, 0, 0, 0, '#ffc24a', false, 22), rohr(RAD * 0.74, RAD * 0.74, 0.19, 0, 0, 0, '#e9473c', false, 20), kugel(0.1, 0, 0.1, 0, '#fff0d2', 1, 0.6, 1, 10), ...[0, 1, 2, 3].map((i) => farbig(new THREE.BoxGeometry(0.08, 0.215, RAD * 1.35).rotateY((i * Math.PI) / 4), '#ffd98a'))]); g.rotateZ(-Math.PI / 2);
  const orte = []; for (const z of [1.02, 0.1, -0.95]) orte.push([0, z]); for (let i = 1; i < 4; i++) orte.push([i, 0.68], [i, -0.68]); const r = new THREE.InstancedMesh(g, HOLZ, orte.length * 2); r.castShadow = true; r.frustumCulled = false; r.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return { wagen: l, gast, raeder: r, orte };
}
/** Schienen und Schwellen als ein Netz */
export function schienen(Z) {
  const { n, x, y, z } = gleis, pos = [], nor = [], col = [], idx = [], c = new THREE.Color(), sp = 0.52 * Z, b = 0.055 * Z, h = 0.3, o = 0.12, v = (px, py, pz, nx, ny, nz, f) => { pos.push(px, py, pz); nor.push(nx, ny, nz); col.push(f.r, f.g, f.b); return pos.length / 3 - 1; }, st = C('#8d97a5'), hell = C('#dfe6ee'), holz = C('#8a5a3a'), hdkl = C('#6e452b');
  const quer = (i) => { const a = (i - 1 + n) % n, e = (i + 1) % n, dx = x[e] - x[a], dz = z[e] - z[a], l = Math.hypot(dx, dz); return [dz / l, -dx / l]; };
  for (const s of [1, -1]) { const st0 = pos.length / 3; for (let i = 0; i <= n; i += 2) { const k = i % n, [qx, qz] = quer(k), mx = x[k] + qx * sp * s, mz = z[k] + qz * sp * s, Y = y[k]; v(mx - qx * b, Y + o, mz - qz * b, -qx, 0, -qz, st); v(mx - qx * b, Y + h, mz - qz * b, -qx, 0.4, -qz, st); v(mx - qx * b, Y + h, mz - qz * b, 0, 1, 0, hell); v(mx + qx * b, Y + h, mz + qz * b, 0, 1, 0, hell); v(mx + qx * b, Y + h, mz + qz * b, qx, 0.4, qz, st); v(mx + qx * b, Y + o, mz + qz * b, qx, 0, qz, st); }
    const m = n / 2; for (let i = 0; i < m; i++) for (const [p, q] of [[0, 1], [2, 3], [4, 5]]) { const a = st0 + i * 6 + p, e = st0 + i * 6 + q, a2 = a + 6, e2 = e + 6; idx.push(a, a2, e, e, a2, e2); } }
  const anz = Math.round(gleis.laenge / 1.35); for (let i = 0; i < anz; i++) { const k = Math.floor((i / anz) * n), [qx, qz] = quer(k), tx = -qz, tz = qx, hl = 0.98 * Z, hb = 0.2, f = i % 3 ? holz : hdkl, X = x[k], Y = y[k], Zz = z[k]; const e = (a, d) => [X + qx * hl * a + tx * hb * d, Zz + qz * hl * a + tz * hb * d]; const [p, q, r, s] = [e(-1, -1), e(1, -1), e(1, 1), e(-1, 1)], yo = Y + 0.15, yu = Y - 0.1;
    const a = v(p[0], yo, p[1], 0, 1, 0, f); v(q[0], yo, q[1], 0, 1, 0, f); v(r[0], yo, r[1], 0, 1, 0, f); v(s[0], yo, s[1], 0, 1, 0, f); idx.push(a, a + 2, a + 1, a, a + 3, a + 2); c.copy(f).multiplyScalar(0.75); for (const [u, w, nx, nz] of [[p, q, -tx, -tz], [q, r, qx, qz], [r, s, tx, tz], [s, p, -qx, -qz]]) { const j = v(u[0], yo, u[1], nx, 0, nz, c); v(w[0], yo, w[1], nx, 0, nz, c); v(w[0], yu, w[1], nx, 0, nz, c); v(u[0], yu, u[1], nx, 0, nz, c); idx.push(j, j + 1, j + 2, j, j + 2, j + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
}
