// Bahnstrecke: geschlossene Runde zwischen Heimatwiese, See und Hügel. Reine Zahlen, das Gelände richtet sich danach.
const PUNKTE = [[24, -25.6], [13, -25], [3, -26], [-5, -30], [-10, -37], [-12, -46], [-11.5, -56], [-9, -66], [-3, -75], [7, -79], [18, -77], [28, -70], [35, -60], [38, -49], [37, -38], [32, -29]];
const N = 640, roh = [];
{ // Catmull-Rom, danach gleichmäßig nach Länge verteilt
  const n = PUNKTE.length, l = []; for (let i = 0; i < n; i++) for (let k = 0; k < 60; k++) { const [a, b, c, d] = [-1, 0, 1, 2].map((o) => PUNKTE[(i + o + n) % n]), t = k / 60; l.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); }
  const w = [0]; for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length]; w.push(w[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const L = w[l.length]; let j = 0; for (let i = 0; i < N; i++) { const s = (i / N) * L; while (w[j + 1] < s) j++; const u = (s - w[j]) / (w[j + 1] - w[j]), a = l[j], b = l[(j + 1) % l.length]; roh.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); }
  roh.L = L;
}
export const gleis = { n: N, laenge: roh.L, x: Float32Array.from(roh, (p) => p[0]), z: Float32Array.from(roh, (p) => p[1]), y: new Float32Array(N) };
/** Höhen aus dem Gelände holen und glätten, damit der Zug ruhig fährt */
export function gleisLegen(formel, unten) {
  let y = Array.from(gleis.x, (x, i) => Math.max(unten, formel(x, gleis.z[i]))); for (let r = 0; r < 3; r++) { const q = y.slice(), R = 13; for (let i = 0; i < N; i++) { let s = 0; for (let k = -R; k <= R; k++) s += q[(i + k + N) % N]; y[i] = s / (2 * R + 1); } } gleis.y.set(y); return gleis;
}
/** Ort und Richtung bei Streckenmeter s */
export function aufGleis(s, o) {
  const f = ((((s / gleis.laenge) % 1) + 1) % 1) * N, i = f | 0, j = (i + 1) % N, h = (i + 2) % N, v = (i - 1 + N) % N, u = f - i, { x, y, z } = gleis; o.x = x[i] + (x[j] - x[i]) * u; o.y = y[i] + (y[j] - y[i]) * u; o.z = z[i] + (z[j] - z[i]) * u;
  const dx = (x[j] - x[v]) * (1 - u) + (x[h] - x[i]) * u, dy = (y[j] - y[v]) * (1 - u) + (y[h] - y[i]) * u, dz = (z[j] - z[v]) * (1 - u) + (z[h] - z[i]) * u, l = Math.hypot(dx, dz) || 1; o.dx = dx / l; o.dz = dz / l; o.gier = Math.atan2(dx, dz); o.steig = dy / l; return o;
}
/** Abstand zur Strecke, grob genug fürs Bepflanzen */
export function gleisAbstand(x, z) { let b = 1e9; for (let i = 0; i < N; i += 4) { const d = (gleis.x[i] - x) ** 2 + (gleis.z[i] - z) ** 2; if (d < b) b = d; } return Math.sqrt(b); }
/** freier Blick von innen auf die Steigung */
export function imBlick(x, z) { const u = (24 - x) / 34; return u > 0 && u < 1 && z < -41 + 14 * u && z > -68 - 6 * u; }
