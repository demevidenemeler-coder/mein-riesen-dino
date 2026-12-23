import * as THREE from 'three';
import { saatZufall, klemme, weich, mische } from '../mathe.js';
import { rauschen } from '../dino/haut.js';
import { gleis, gleisLegen } from './gleis.js';
import { schnee, SCHNEE_KOPF, schneeBoden } from './schnee.js';

export const GR = 300, N = 192, HALB = GR / 2; // Kantenlänge der Welt in Metern, Gitter
export const SEE = { x: -50, z: -46, r: 27, y: -0.75 };
export const FELSEN = { x: 66, z: -44 };
export const LICHTUNG = { x: 45, z: 26 }; // hier liegt das zweite Ei
export const WALD = { x: 62, z: -40, r: 48 };
const z0 = saatZufall(42), G = 64, gitter = Float32Array.from({ length: G * G }, z0);
function rausch(x, y) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => gitter[(((a % G) + G) % G) + G * (((b % G) + G) % G)]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; }
export const fbm = (x, y) => rausch(x, y) * 0.55 + rausch(x * 2.1 + 7, y * 2.1) * 0.29 + rausch(x * 4.3, y * 4.3 + 3) * 0.16;
const HUEGEL = [[6, -112, 17, 30], [48, -118, 21, 33], [-34, -122, 13, 26], [-96, -88, 16, 30], [108, -8, 12, 30], [-104, 10, 13, 32], [60, 62, 9, 34], [-50, 58, 8, 32], [4, 96, 12, 40], [-4, -78, 6, 17], [-7, -76, 6.5, 15]];
function formel(x, z) {
  const r = Math.hypot(x, z); let h = (fbm(x * 0.03 + 9, z * 0.03) - 0.5) * 7 * weich(22, 60, r) + (fbm(x * 0.11, z * 0.11) - 0.5) * 0.9 * weich(17, 34, r);
  for (const [hx, hz, hh, hr] of HUEGEL) { const d2 = ((x - hx) ** 2 + (z - hz) ** 2) / (hr * hr); h += hh * 0.62 * Math.exp(-d2 * 1.3); }
  const wa = Math.atan2(z - SEE.z, x - SEE.x), sr = SEE.r * (1 + 0.12 * Math.sin(wa * 3 + 1) + 0.07 * Math.sin(wa * 5)), sd = Math.hypot(x - SEE.x, z - SEE.z) / sr;
  const ufer = weich(1.45, 0.72, sd); h = mische(h, mische(SEE.y - 0.3, SEE.y - 2.5, weich(0.95, 0.45, sd)), ufer);
  const fd = Math.hypot(x - FELSEN.x, z - FELSEN.z); h = mische(0.6, h, weich(12, 24, fd)); // ebene Lichtung am Affenfelsen
  h += weich(118, 150, r) * 11 * (0.6 + 0.8 * fbm(x * 0.02, z * 0.02 + 5));
  return h;
}
const S = N + 1, H = new Float32Array(S * S);
for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) H[j * S + i] = formel((i / N) * GR - HALB, (j / N) * GR - HALB);
// Bahndamm: rund um die Strecke wird das Gelände sanft auf Schienenhöhe gebracht
gleisLegen(formel, SEE.y + 0.75); { const nah = new Float32Array(S * S).fill(9), hh = new Float32Array(S * S), w = GR / N; for (let i = 0; i < gleis.n; i++) { const a = Math.round((gleis.x[i] + HALB) / w), b = Math.round((gleis.z[i] + HALB) / w); for (let j = b - 4; j <= b + 4; j++) for (let k = a - 4; k <= a + 4; k++) { const d = Math.hypot(k * w - HALB - gleis.x[i], j * w - HALB - gleis.z[i]), q = j * S + k; if (d < nah[q]) { nah[q] = d; hh[q] = gleis.y[i]; } } } for (let q = 0; q < S * S; q++) if (nah[q] < 6) H[q] = mische(H[q], hh[q], weich(6, 2.4, nah[q])); }
/** Bodenhöhe, genau wie das gezeichnete Netz */
export function hoehe(x, z) {
  const u = klemme(((x + HALB) / GR) * N, 0, N - 0.001), v = klemme(((z + HALB) / GR) * N, 0, N - 0.001), i = u | 0, j = v | 0, a = u - i, b = v - j;
  const h00 = H[j * S + i], h10 = H[j * S + i + 1], h01 = H[(j + 1) * S + i], h11 = H[(j + 1) * S + i + 1];
  return a + b <= 1 ? h00 + (h10 - h00) * a + (h01 - h00) * b : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b);
}
export function strahlBoden(o, d, out, max = 260) { // Strahl gegen das Gelände
  let t = 0.5, alt = 0; for (let i = 0; i < 160 && t < max; i++) { const y = o.y + d.y * t - hoehe(o.x + d.x * t, o.z + d.z * t); if (y < 0) { let a = alt, b = t; for (let k = 0; k < 9; k++) { const m = (a + b) / 2; if (o.y + d.y * m - hoehe(o.x + d.x * m, o.z + d.z * m) < 0) b = m; else a = m; } out.copy(o).addScaledVector(d, b); return true; } alt = t; t += Math.max(0.35, y * 0.5); } return false;
}

// ---- Bodenbild: Farbe (RGB) und Grasdichte (A) ----
const B = 768, farbe = new Uint8Array(B * B * 4), dichte = new Float32Array(B * B), kiesDa = new Float32Array(B * B);
const F = (h) => { const c = new THREE.Color(h); c.convertLinearToSRGB(); return [c.r, c.g, c.b]; };
const wege = [[[3, 7], [16, 2], [32, -14], [48, -30], [58, -38]], [[-4, 7], [-16, 0], [-27, -14], [-30, -22]]];
function wegAbstand(x, z) { let b = 1e9; for (const w of wege) for (let i = 0; i < w.length - 1; i++) { const [ax, az] = w[i], [bx, bz] = w[i + 1], dx = bx - ax, dz = bz - az, t = klemme(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); b = Math.min(b, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return b; }
export function imWald(x, z) { return weich(1.05, 0.7, Math.hypot(x - WALD.x, z - WALD.z) / (WALD.r * (0.85 + 0.35 * fbm(x * 0.05, z * 0.05)))); }
export const schattenPunkte = []; // [x, z, r] der Bäume, werden weich in den Boden gemalt
export function bodenMalen() {
  const hell = F('#9ccd6c'), satt = F('#76b65c'), kuehl = F('#549a66'), wald = F('#4f8c49'), sand = F('#ecd6a0'), nass = F('#a98f62'), erde = F('#c9a26b'), fels = F('#a9a58f'), hoch = F('#c3dd7c');
  const c = [0, 0, 0], mi = (f, t) => { for (let k = 0; k < 3; k++) c[k] += (f[k] - c[k]) * t; };
  for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {
    const x = ((i + 0.5) / B) * GR - HALB, z = ((j + 0.5) / B) * GR - HALB, h = hoehe(x, z), n1 = fbm(x * 0.045, z * 0.045), n2 = fbm(x * 0.21 + 3, z * 0.21), k = 4 * (j * B + i);
    const st = Math.hypot(hoehe(x + 1, z) - h, hoehe(x, z + 1) - h);
    c[0] = satt[0]; c[1] = satt[1]; c[2] = satt[2]; mi(hell, weich(0.42, 0.66, n1)); mi(kuehl, weich(0.46, 0.3, n1) * 0.8); mi(hoch, weich(6, 17, h) * 0.55); mi(hell, weich(0.55, 0.75, n2) * 0.35);
    const w = imWald(x, z); mi(wald, w * 0.7); let di = 1 - w * 0.45;
    const sd = h - SEE.y, beimSee = weich(1.75, 1.3, Math.hypot(x - SEE.x, z - SEE.z) / SEE.r);
    const sa = weich(0.75, 0.3, sd + (n2 - 0.5) * 0.5) * beimSee; mi(sand, sa); mi(nass, weich(0.1, -0.35, sd) * beimSee); di *= 1 - sa;
    const we = weich(1.7, 0.7, wegAbstand(x, z) + (n2 - 0.5) * 1.3) * weich(5, 9, Math.hypot(x, z)); mi(erde, we * 0.75); di *= 1 - we;
    const steil = weich(18, 34, Math.hypot(x + 5, z + 72)); mi(fels, weich(0.75, 1.05, st) * 0.8 * steil); di *= 1 - weich(0.7, 0.95, st) * steil;
    farbe[k] = c[0] * 255; farbe[k + 1] = c[1] * 255; farbe[k + 2] = c[2] * 255; dichte[j * B + i] = di;
  }
  const kies = F('#cdbb98'), kd = F('#a8977a'); for (let q = 0; q < gleis.n; q++) { const cx = ((gleis.x[q] + HALB) / GR) * B, cz = ((gleis.z[q] + HALB) / GR) * B; for (let j = (cz | 0) - 7; j <= (cz | 0) + 7; j++) for (let i = (cx | 0) - 7; i <= (cx | 0) + 7; i++) { const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cz) * (GR / B), t = weich(2.05, 1.25, d), p = j * B + i; if (t <= 0) continue; const a = Math.min(1, t * 1.05), m = Math.max(0, a - (1 - dichte[p] < 1 ? kiesDa[p] : 0)); if (m <= 0) continue; kiesDa[p] = a; const f = fbm(i * 0.31, j * 0.31) > 0.5 ? kies : kd; for (let k = 0; k < 3; k++) farbe[4 * p + k] += (f[k] * 255 - farbe[4 * p + k]) * m; dichte[p] *= 1 - a; } }
  for (const [x, z, r] of schattenPunkte) { const cx = ((x + HALB) / GR) * B, cz = ((z + HALB) / GR) * B, rr = (r / GR) * B * 1.25; for (let j = Math.max(0, cz - rr | 0); j < Math.min(B, cz + rr + 1); j++) for (let i = Math.max(0, cx - rr | 0); i < Math.min(B, cx + rr + 1); i++) { const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cz) / rr, s = 1 - 0.42 * weich(1, 0.35, d), k = 4 * (j * B + i); farbe[k] *= s * (1 - 0.06 * (1 - s)); farbe[k + 1] *= s; farbe[k + 2] *= Math.min(1, s * 1.08); } }
  for (let i = 0; i < B * B; i++) farbe[4 * i + 3] = dichte[i] * 255;
}
export function gelaendeBauen() {
  const bild = new THREE.DataTexture(farbe, B, B); bild.colorSpace = THREE.SRGBColorSpace; bild.magFilter = THREE.LinearFilter; bild.minFilter = THREE.LinearMipmapLinearFilter; bild.generateMipmaps = true; bild.anisotropy = 4; bild.needsUpdate = true;
  const hh = new Uint16Array(S * S); for (let i = 0; i < S * S; i++) hh[i] = THREE.DataUtils.toHalfFloat(H[i]);
  const hoehenBild = new THREE.DataTexture(hh, S, S, THREE.RedFormat, THREE.HalfFloatType); hoehenBild.magFilter = hoehenBild.minFilter = THREE.LinearFilter; hoehenBild.needsUpdate = true;
  const mat = new THREE.MeshLambertMaterial({ map: bild });
  mat.onBeforeCompile = (s) => { s.uniforms.uR = { value: rauschen() }; Object.assign(s.uniforms, schnee); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uR; varying vec3 vW; ' + SCHNEE_KOPF).replace('#include <map_fragment>', `vec4 bo = texture2D(map, vMapUv); vec4 r1 = texture2D(uR, vW.xz*0.09), r2 = texture2D(uR, vW.xz*0.45+0.3), r3 = texture2D(uR, vW.xz*0.013); diffuseColor.rgb *= bo.rgb*(0.80+0.24*r1.r+0.16*r2.g); diffuseColor.rgb *= mix(vec3(0.95,0.99,1.05), vec3(1.05,1.02,0.90), smoothstep(0.35,0.65,r3.b)); ${schneeBoden(SEE)}`); };
  const gruppe = new THREE.Group(), K = 6, T = N / K;
  const nx = (i, j) => H[j * S + Math.max(0, i - 1)] - H[j * S + Math.min(N, i + 1)], nz = (i, j) => H[Math.max(0, j - 1) * S + i] - H[Math.min(N, j + 1) * S + i];
  for (let q = 0; q < K; q++) for (let p = 0; p < K; p++) {
    const n = (T + 1) ** 2, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = []; let v = 0; const w = GR / N;
    for (let j = 0; j <= T; j++) for (let i = 0; i <= T; i++, v++) { const I = p * T + i, J = q * T + j; pos.set([I * w - HALB, H[J * S + I], J * w - HALB], 3 * v); const a = nx(I, J), b = nz(I, J), l = Math.hypot(a, 2 * w, b); nor.set([a / l, (2 * w) / l, b / l], 3 * v); uv.set([I / N, J / N], 2 * v); if (i < T && j < T) idx.push(v, v + T + 1, v + 1, v + 1, v + T + 1, v + T + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; gruppe.add(m);
  }
  return { gruppe, bild, hoehenBild };
}
