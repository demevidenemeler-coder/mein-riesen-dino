import { writeFileSync } from 'node:fs';
import { verpacken } from './sdf.mjs';
import { dinoBauen } from './dino-form.mjs';
const was = process.argv.slice(2);
const bauen = { dino: dinoBauen };
try { Object.assign(bauen, (await import('./figuren-form.mjs')).default); } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; }
for (const [n, f] of Object.entries(bauen)) {
  if (was.length && !was.includes(n)) continue;
  const { m, extra } = f(); // Wicklung prüfen
  let s = 0; for (let i = 0; i < m.idx.length; i += 3) { const [a, b, c] = [m.idx[i], m.idx[i + 1], m.idx[i + 2]]; const q = (i, k) => m.pos[3 * i + k];
    const u = [0, 1, 2].map((k) => q(b, k) - q(a, k)), v = [0, 1, 2].map((k) => q(c, k) - q(a, k));
    s += Math.sign((u[1] * v[2] - u[2] * v[1]) * m.nor[3 * a] + (u[2] * v[0] - u[0] * v[2]) * m.nor[3 * a + 1] + (u[0] * v[1] - u[1] * v[0]) * m.nor[3 * a + 2]); }
  if (s < 0) for (let i = 0; i < m.idx.length; i += 3) { const x = m.idx[i]; m.idx[i] = m.idx[i + 1]; m.idx[i + 1] = x; }
  const txt = verpacken(m, extra); writeFileSync(new URL(`../src/modelle/${n}.js`, import.meta.url), txt);
  console.log(n, 'Wicklung', (s / (m.idx.length / 3)).toFixed(2), (txt.length / 1024 | 0) + ' kB');
}
