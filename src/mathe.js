export const klemme = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const mische = (a, b, t) => a + (b - a) * t;
export const weich = (a, b, x) => { const t = klemme((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const naehern = (x, ziel, tempo, dt) => ziel + (x - ziel) * Math.exp(-tempo * dt);
export const winkel = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
export const zufall = (a = 0, b = 1) => a + Math.random() * (b - a);
export const waehle = (l) => l[(Math.random() * l.length) | 0];
/** weiche Kurve durch Stützpunkte [t, wert, t, wert, …] */
export function kurve(k, t) {
  const n = k.length; if (t <= k[0]) return k[1]; if (t >= k[n - 2]) return k[n - 1];
  let i = 2; while (k[i] < t) i += 2;
  const u = (t - k[i - 2]) / (k[i] - k[i - 2]); return k[i - 1] + (k[i + 1] - k[i - 1]) * u * u * (3 - 2 * u);
}
export function saatZufall(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
