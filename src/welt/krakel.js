import * as THREE from 'three';
import { std, tint, zus } from './dinge.js';
import { klemme, mische, weich } from '../mathe.js';
// Malen und Aufpusten: Staffelei, Blatt, Farbtöpfe, und aus einem gemalten Bild wird eine runde Ballonfigur
export const FARBEN = ['#ff4350', '#ffc21f', '#35b957', '#2c93ee', '#ff6fb8', 'bunt'];
export const BLATT = { b: 640, h: 440, w: 2.4, hoch: 1.65, y: 1.38, u: 4 }; // Bildpunkte, Größe und Mitte in der Welt; ein gespeicherter Punkt sind u Bildpunkte
const STRICH = 50, Z = 8, GB = BLATT.b / Z + 4, GH = BLATT.h / Z + 4, N = GB * GH; // Rasterweite, Raster samt leerem Rand
const C = (h) => new THREE.Color(h), hsl = (l) => `hsl(${(l * 0.55) % 360} 88% 58%)`;
/** Strich [Farbe, x, y, x, y, …] ab dem Punkt ab malen; dieselbe Funktion für das Blatt und für die Figur */
export function maleStrich(x, s, ab = 0) {
  const u = BLATT.u, n = (s.length - 1) / 2, P = (i) => [s[1 + i * 2] * u, s[2 + i * 2] * u], f = FARBEN[s[0]] ?? FARBEN[0], bunt = f === 'bunt'; x.lineCap = x.lineJoin = 'round'; x.lineWidth = STRICH;
  if (n === 1) { const [a, b] = P(0); x.fillStyle = bunt ? hsl(a + b) : f; x.beginPath(); x.arc(a, b, 46, 0, 7); x.fill(); return; }
  if (!bunt) { x.strokeStyle = f; x.beginPath(); const i0 = Math.max(0, ab - 2); let [a, b] = P(i0); if (i0) { const q = P(i0 + 1); a = (a + q[0]) / 2; b = (b + q[1]) / 2; } x.moveTo(a, b); for (let i = i0 + 1; i < n; i++) { const q = P(i); if (i === n - 1) x.lineTo(...q); else { const r = P(i + 1); x.quadraticCurveTo(q[0], q[1], (q[0] + r[0]) / 2, (q[1] + r[1]) / 2); } } x.stroke(); return; }
  let l = s[1] + s[2]; for (let i = 1; i < n; i++) { const [a, b] = P(i - 1), [c, d] = P(i), w = Math.hypot(c - a, d - b), k = Math.max(1, Math.ceil(w / 9)); if (i >= ab - 1) for (let j = 0; j < k; j++) { x.strokeStyle = hsl(l + (w * j) / k); x.beginPath(); x.moveTo(mische(a, c, j / k), mische(b, d, j / k)); x.lineTo(mische(a, c, (j + 1) / k), mische(b, d, (j + 1) / k)); x.stroke(); } l += w; }
}
const nachbarn = [1, -1, GB, -GB], acht = [1, -1, GB, -GB, GB + 1, GB - 1, -GB + 1, -GB - 1];
/** Wie viel Farbe liegt in jedem Kästchen? 0…1 */
function deckung(x) { const d = x.getImageData(0, 0, BLATT.b, BLATT.h).data, F = new Float32Array(N); for (let j = 0; j < BLATT.h / Z; j++) for (let i = 0; i < BLATT.b / Z; i++) { let s = 0; for (let q = 1; q < Z; q += 2) { let p = 4 * ((j * Z + q) * BLATT.b + i * Z) + 3; for (let k = 0; k < Z; k++, p += 4) s += d[p]; } F[(j + 2) * GB + i + 2] = s / (255 * Z * Z * 0.5); } const G = new Float32Array(N); for (let k = GB + 1; k < N - GB - 1; k++) G[k] = (F[k] * 4 + (F[k + 1] + F[k - 1] + F[k + GB] + F[k - GB]) * 2 + F[k + GB + 1] + F[k + GB - 1] + F[k - GB + 1] + F[k - GB - 1]) / 16; return G; } // leicht weichgezeichnet: glatter Umriss
const px = (k) => [((k % GB) - 1.5) * Z, (((k / GB) | 0) - 1.5) * Z];
/** getrennte Teile mit dünnen Ärmchen verbinden, damit es ein einziges Wesen wird */
function verbinde(x, F) {
  const M = new Int16Array(N), teile = []; for (let k = 0; k < N; k++) { if (F[k] <= 0.5 || M[k]) continue; const l = [k], nr = teile.length + 1; M[k] = nr; for (let i = 0; i < l.length; i++) for (const n of nachbarn) if (F[l[i] + n] > 0.5 && !M[l[i] + n]) { M[l[i] + n] = nr; l.push(l[i] + n); } teile.push({ l, rand: l.filter((q) => nachbarn.some((n) => F[q + n] <= 0.5)) }); }
  if (teile.length < 2) return teile.length === 1; teile.sort((a, b) => b.l.length - a.l.length); let da = teile[0].rand.slice(); const rest = teile.slice(1); x.globalCompositeOperation = 'destination-over'; x.lineWidth = 34; x.lineCap = 'round';
  while (rest.length) { let bd = 1e9, bi = 0, a = 0, b = 0; for (const [i, t] of rest.entries()) for (const p of t.rand) { const u = p % GB, w = (p / GB) | 0; for (const q of da) { const e = (u - (q % GB)) ** 2 + (w - ((q / GB) | 0)) ** 2; if (e < bd) { bd = e; bi = i; a = p; b = q; } } } const t = rest.splice(bi, 1)[0], m = px(t.l[(t.l.length / 2) | 0]), f = x.getImageData(klemme(m[0] | 0, 0, BLATT.b - 1), klemme(m[1] | 0, 0, BLATT.h - 1), 1, 1).data, A = px(a), B = px(b); x.strokeStyle = f[3] > 100 ? `rgb(${f[0]} ${f[1]} ${f[2]})` : '#ffc21f'; x.beginPath(); x.moveTo(...A); x.lineTo(...B); x.stroke(); da = da.concat(t.rand); }
  x.globalCompositeOperation = 'source-over'; return true;
}
/** Eingeschlossene Flächen werden Bauch: aus einem gemalten Kreis wird ein Ball */
function bauch(x, F, farbe) {
  const weit = (A, r) => { const o = new Uint8Array(N); for (let j = r; j < GH - r; j++) for (let i = r; i < GB - r; i++) { let da = 0; for (let b = -r; b <= r && !da; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r + 1 && A[(j + b) * GB + i + a]) { da = 1; break; } o[j * GB + i] = da; } return o; };
  const S = new Uint8Array(N); for (let k = 0; k < N; k++) S[k] = F[k] > 0.5 ? 1 : 0; const D = weit(S, 3), O = new Uint8Array(N), l = [0]; O[0] = 1; while (l.length) { const k = l.pop(), i = k % GB; for (const n of nachbarn) { const q = k + n; if (q < 0 || q >= N || (n === 1 && i === GB - 1) || (n === -1 && i === 0) || O[q] || D[q]) continue; O[q] = 1; l.push(q); } } const A = weit(O, 3); let neu = 0;
  x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#' + C(farbe).lerp(C('#ffffff'), 0.42).getHexString(); for (let k = 0; k < N; k++) if (!A[k] && !S[k] && !O[k] && k % GB > 1 && k % GB < GB - 2 && k > 2 * GB && k < N - 2 * GB) { neu++; const [a, b] = px(k); x.beginPath(); x.arc(a, b, 8.5, 0, 7); x.fill(); } x.globalCompositeOperation = 'source-over'; return neu;
}
/** Haut der Figur: Farbe über den Rand hinausziehen, damit keine dunkle Kante entsteht */
function haut(c) {
  const b = 320, h = 220, k = document.createElement('canvas'); k.width = b; k.height = h; const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, b, h); const d = x.getImageData(0, 0, b, h).data; let da = new Uint8Array(b * h), rand = []; for (let i = 0; i < b * h; i++) da[i] = d[4 * i + 3] > 215 ? 1 : 0;
  for (let p = 0; p < b * h; p++) if (!da[p]) { const i = p % b; if ((i && da[p - 1]) || (i < b - 1 && da[p + 1]) || (p >= b && da[p - b]) || (p < b * (h - 1) && da[p + b])) rand.push(p); }
  for (let r = 0; r < 9; r++) { const neu = []; for (const p of rand) { const i = p % b; let R = 0, G = 0, B = 0, n = 0; for (const [u, ok] of [[1, i < b - 1], [-1, i > 0], [b, p < b * (h - 1)], [-b, p >= b]]) { if (!ok || da[p + u] !== 1) continue; const q = 4 * (p + u); R += d[q]; G += d[q + 1]; B += d[q + 2]; n++; } if (n) { d[4 * p] = R / n; d[4 * p + 1] = G / n; d[4 * p + 2] = B / n; neu.push(p); } } const n2 = []; for (const p of neu) da[p] = 1; for (const p of neu) { const i = p % b; for (const [u, ok] of [[1, i < b - 1], [-1, i > 0], [b, p < b * (h - 1)], [-b, p >= b]]) if (ok && !da[p + u]) { da[p + u] = 2; n2.push(p + u); } } for (const p of n2) da[p] = 0; rand = n2; }
  for (let i = 0; i < b * h; i++) d[4 * i + 3] = 255; const t = new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)), b, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t;
}
/** Bild → Figur. Größte Seite 1, Füße bei y = 0. Liefert Netz, Augen, Füße, Form, Lied und die Lage auf dem Blatt */
export function kreatur(striche) {
  const c = document.createElement('canvas'); c.width = BLATT.b; c.height = BLATT.h; const x = c.getContext('2d', { willReadFrequently: true }); const menge = {}; for (const s of striche) { maleStrich(x, s); menge[s[0]] = (menge[s[0]] ?? 0) + s.length + 8; }
  const fi = +Object.entries(menge).sort((a, b) => b[1] - a[1])[0][0], farbe = FARBEN[fi] === 'bunt' ? '#a86bf0' : FARBEN[fi]; let F = deckung(x); if (verbinde(x, F)) F = deckung(x); if (bauch(x, F, farbe)) F = deckung(x);
  // Höhe: Seifenhaut über dem Umriss, darum rund ohne Grate
  const u = new Float32Array(N), innen = []; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let k = 0; k < N; k++) if (F[k] > 0.5) { innen.push(k); const i = k % GB, j = (k / GB) | 0; x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
  for (let r = 0; r < 150; r++) for (const k of innen) u[k] += 1.85 * ((u[k + 1] + u[k - 1] + u[k + GB] + u[k - GB] + 4) * 0.25 - u[k]);
  const B = Math.max(x1 - x0, y1 - y0) + 1, deckel = 0.4 * Math.max(5, Math.min(x1 - x0, y1 - y0) + 1), H = (k) => { const h = 0.78 * Math.sqrt(Math.max(0, u[k])); return deckel * 1.25 * Math.tanh(h / (deckel * 1.25)); };
  // Netz: Vorder- und Rückseite teilen sich den Rand, der genau auf dem Umriss liegt
  const pos = [], uv = [], idx = [], vor = new Int32Array(N).fill(-1), hin = new Int32Array(N).fill(-1), P = (a, b, z) => { pos.push(a, b, z); uv.push(((a - 1.5) * Z) / BLATT.b, ((b - 1.5) * Z) / BLATT.h); return pos.length / 3 - 1; };
  const punkt = (k) => { if (vor[k] >= 0) return; const i = k % GB, j = (k / GB) | 0; if (F[k] > 0.5) { const h = H(k); vor[k] = P(i, j, h); hin[k] = P(i, j, -h); return; } for (const l of [nachbarn, acht]) { let a = 0, b = 0, n = 0; for (const q of l) { const f = F[k + q]; if (!(f > 0.5)) continue; const t = klemme((0.5 - F[k]) / (f - F[k]), 0, 0.92), qi = ((k + q) % GB) - i, qj = (((k + q) / GB) | 0) - j; a += i + qi * t; b += j + qj * t; n++; } if (n) { vor[k] = hin[k] = P(a / n, b / n, 0); return; } } vor[k] = hin[k] = P(i, j, 0); };
  for (let j = 0; j < GH - 1; j++) for (let i = 0; i < GB - 1; i++) { const a = j * GB + i, q = [a, a + 1, a + GB + 1, a + GB], in_ = q.map((k) => F[k] > 0.5); if (!in_.some(Boolean)) continue; q.forEach(punkt); const dr = [[0, 1, 2], [0, 2, 3]], du = [[0, 1, 3], [1, 2, 3]], w = in_[0] || in_[2] ? (in_[1] && in_[3] && !(in_[0] && in_[2]) ? du : dr) : du; for (const [A, E, G] of w) { if (!in_[A] && !in_[E] && !in_[G]) continue; idx.push(vor[q[A]], vor[q[G]], vor[q[E]], hin[q[A]], hin[q[E]], hin[q[G]]); } }
  let ux = 1e9, vx = -1e9, uy = 1e9, vy = -1e9; for (let i = 0; i < pos.length; i += 3) { ux = Math.min(ux, pos[i]); vx = Math.max(vx, pos[i]); uy = Math.min(uy, pos[i + 1]); vy = Math.max(vy, pos[i + 1]); }
  const S = 1 / Math.max(vx - ux, vy - uy), mx = (ux + vx) / 2, nx = (a) => (a - mx) * S, ny = (b) => (vy - b) * S; for (let i = 0; i < pos.length; i += 3) { pos[i] = nx(pos[i]); pos[i + 1] = ny(pos[i + 1]); pos[i + 2] *= S; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); geo.computeBoundingSphere();
  // Augen dorthin, wo oben am meisten Platz ist
  const hoehe = (vy - uy) * S, breite = (vx - ux) * S, ab = 0.105 / S, r2 = Math.round(ab), oben = innen.filter((k) => ny((k / GB) | 0) > hoehe * 0.42), wert = (k) => Math.min(H(k), 0.17 / S) * S + 0.2 * Math.min(ny((k / GB) | 0), hoehe * 0.8) - 0.3 * Math.max(0, ny((k / GB) | 0) - hoehe * 0.82) - 0.05 * Math.abs(nx(k % GB)); let paar = -1, bp = -9, eins = innen[0], be = -9; for (const k of oben) { const w = wert(k); if (w > be) { be = w; eins = k; } if (F[k + r2] > 0.5 && F[k - r2] > 0.5 && F[k] > 0.5) { const m = Math.min(wert(k + r2), wert(k - r2)); if (m > bp) { bp = m; paar = k; } } }
  const auge = (k, r) => ({ x: nx(k % GB), y: ny((k / GB) | 0), z: H(k) * S - r * 0.35, r }), augen = paar >= 0 && (bp > be - 0.13) ? [auge(paar - r2, 0.095), auge(paar + r2, 0.095)] : [auge(eins, 0.13)];
  // Füße unter die tiefsten Stellen
  const tief = innen.filter((k) => ny((k / GB) | 0) < 0.13).map((k) => nx(k % GB)); let l = Math.min(...tief), r = Math.max(...tief); if (!tief.length) l = r = 0; const m = (l + r) / 2, w = klemme(r - l - 0.1, 0.2, 0.5) / 2, nah = (q) => tief.reduce((b, t) => (Math.abs(t - q) < Math.abs(b - q) ? t : b), tief[0] ?? 0), fuesse = [nah(m - w), nah(m + w)]; if (fuesse[1] - fuesse[0] < 0.2) { const q = (fuesse[0] + fuesse[1]) / 2; fuesse[0] = q - 0.1; fuesse[1] = q + 0.1; }
  const alle = []; for (const s of striche) for (let i = 1; i < s.length; i += 2) alle.push([s[i], s[i + 1]]); const lied = []; for (let i = 0; i < 8; i++) { const p = alle[Math.round((i / 7) * (alle.length - 1))]; lied.push(klemme(Math.floor((1 - (p[1] * BLATT.u) / BLATT.h) * 9), 0, 8)); } if (alle.length < 3) lied.splice(0, 8, lied[0], lied[0], lied[0], Math.min(8, lied[0] + 2)); else for (let i = 2; i < 8; i++) if (lied[i] === lied[i - 1] && lied[i] === lied[i - 2]) lied[i] = lied[i] < 8 ? lied[i] + 1 : 6; // nie dreimal derselbe Ton
  const eh = BLATT.w / BLATT.b, form = breite / hoehe > 1.55 ? 'hut' : breite / hoehe < 0.68 ? 'tanz' : 'ball', flaeche = innen.length / (N * 0.6);
  return { geo, tex: haut(c), augen, fuesse, breite, hoehe, form, lied, farbe, gross: mische(0.78, 1.12, weich(0.04, 0.75, flaeche)), blatt: { x: ((mx - 1.5) * Z) * eh - BLATT.w / 2, y: BLATT.y + BLATT.hoch / 2 - (vy - 1.5) * Z * eh, s: (Z * eh) / S } };
}
// ---- Augen, Füße ----
export function augeForm() { const f = (g, h) => tint(g.toNonIndexed(), (o) => o.set(h)); return zus([f(new THREE.SphereGeometry(1, 22, 16), '#ffffff'), f(new THREE.SphereGeometry(1.012, 22, 8, 0, Math.PI * 2, 0, 0.66).rotateX(Math.PI / 2), '#2a1a22'), f(new THREE.SphereGeometry(1.03, 12, 4, 0, Math.PI * 2, 0, 0.2).rotateX(Math.PI / 2 - 0.34).rotateY(0.3), '#ffffff')]); }
export const augeStoff = () => std({ vertexColors: true, roughness: 0.22 });
export const fussForm = () => new THREE.SphereGeometry(1, 16, 12).scale(0.095, 0.062, 0.135).translate(0, 0.055, 0.035);
// ---- Staffelei, Töpfe ----
const farbig = (g, f, tief = 0.7) => { const c = C(f), d = c.clone().multiplyScalar(tief); return tint(g, (o, x, y, z, nx, ny) => o.copy(c).lerp(d, weich(0.3, -0.9, ny) * 0.8)); };
const stab = (a, b, r, f) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), l = p.distanceTo(q), g = new THREE.CylinderGeometry(r, r * 1.1, l, 12).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize())).translate(...a); return tint(g, (o, x, y) => o.set(f).multiplyScalar(0.88 + 0.12 * Math.sin(y * 23 + x * 11))); };
const kasten = (b, h, t, x, y, z, f) => farbig(new THREE.BoxGeometry(b, h, t).translate(x, y, z), f, 0.8);
const netz = (l) => { const n = new THREE.Mesh(zus(l), std({ vertexColors: true, roughness: 0.6 })); n.castShadow = n.receiveShadow = true; return n; };
/** Staffelei mit weißem Blatt; mit Bild steht sie auf der Wiese */
export function staffelei(bild = false) {
  const { w, hoch, y } = BLATT, H = '#d9a05e', u = y - hoch / 2, l = [stab([-0.98, 0, -0.12], [-0.5, 2.62, -0.14], 0.05, H), stab([0.98, 0, -0.12], [0.5, 2.62, -0.14], 0.05, H), stab([0, 0, -1.05], [0, 2.5, -0.22], 0.05, H), kasten(w + 0.24, 0.1, 0.24, 0, u - 0.09, 0.05, '#c98a48'), kasten(w + 0.16, hoch + 0.16, 0.05, 0, y, -0.045, '#e9b878'), kasten(w, hoch, 0.03, 0, y, -0.012, '#fffdf6'), kasten(0.5, 0.09, 0.14, 0, y + hoch / 2 + 0.13, -0.02, '#c98a48')];
  if (bild) { const scheibe = (r, x, b, f, sx = 1, sy = 1) => l.push(farbig(new THREE.SphereGeometry(r, 26, 14).scale(sx, sy, 0.16).translate(x, y + b, 0.01), f, 0.92)); // Sonne mit Gesicht, Blume, Punkte
    for (let i = 0; i < 9; i++) { const a = i * 0.698; l.push(farbig(new THREE.CapsuleGeometry(0.05, 0.16, 4, 10).scale(1, 1, 0.4).rotateZ(a - Math.PI / 2).translate(-0.42 + Math.cos(a) * 0.55, y + 0.12 + Math.sin(a) * 0.55, 0.02), i % 2 ? '#ff9a3c' : '#ffc21f')); } scheibe(0.38, -0.42, 0.12, '#ffc21f'); scheibe(0.055, -0.54, 0.2, '#3a2430', 1, 1.2); scheibe(0.055, -0.3, 0.2, '#3a2430', 1, 1.2); for (const o of l.slice(-2)) o.translate(0, 0, 0.06); l.push(farbig(new THREE.TorusGeometry(0.13, 0.026, 8, 20, Math.PI).rotateZ(Math.PI).translate(-0.42, y + 0.06, 0.07), '#3a2430'));
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; scheibe(0.15, 0.62 + Math.cos(a) * 0.2, -0.08 + Math.sin(a) * 0.2, '#ff6fb8'); } scheibe(0.12, 0.62, -0.08, '#ffe27a'); l[l.length - 1].translate(0, 0, 0.03); l.push(farbig(new THREE.CapsuleGeometry(0.035, 0.3, 4, 8).scale(1, 1, 0.5).translate(0.62, y - 0.52, 0.01), '#35b957')); scheibe(0.09, 0.98, 0.58, '#2c93ee'); scheibe(0.07, 0.7, 0.62, '#35b957'); }
  return netz(l);
}
export const TOPFX = (i) => (i - 2.5) * 0.46;
/** Farbtopf; der Regenbogen-Topf hat bunte Ringe */
export function farbtopf(f) {
  const bunt = f === 'bunt', l = [farbig(new THREE.LatheGeometry([[0.001, 0], [0.15, 0], [0.18, 0.03], [0.19, 0.24], [0.205, 0.26], [0.205, 0.285], [0.18, 0.285], [0.17, 0.2]].map((p) => new THREE.Vector2(...p)), 30), '#fff6e6', 0.8)];
  const R = ['#ff4350', '#ff9a3c', '#ffc21f', '#35b957', '#2c93ee', '#a86bf0']; if (bunt) R.forEach((q, i) => l.push(farbig(new THREE.TorusGeometry(0.022 + i * 0.03, 0.019, 8, 30).rotateX(Math.PI / 2).translate(0, 0.268 - i * 0.002, 0), R[5 - i]))); else l.push(farbig(new THREE.SphereGeometry(0.182, 26, 12).scale(1, 0.24, 1).translate(0, 0.25, 0), f));
  l.push(tint(new THREE.CylinderGeometry(0.193, 0.187, 0.13, 30, 1, true).translate(0, 0.13, 0), (o, x, y, z) => { if (bunt) { const a = ((Math.atan2(z, x) / 6.2832 + 1) * 6) % 6; o.set(R[a | 0]); } else o.set(f); })); if (!bunt) for (const [a, h] of [[1.2, 0.09], [1.75, 0.14]]) l.push(farbig(new THREE.CapsuleGeometry(0.026, h, 4, 8).translate(Math.cos(a) * 0.2, 0.25 - h / 2, Math.sin(a) * 0.2), f)); return netz(l);
}
