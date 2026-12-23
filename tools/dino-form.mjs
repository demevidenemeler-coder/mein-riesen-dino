import { ellipsoid, kegel, kugel, smin, smax, stufe, verschmelzen, paar, achse, netz, verdeckung, gewichte, schreibe, gradient, vereinen } from './sdf.mjs';
import { GELENKE, NR, KIEFER_AUF } from '../src/dino/skelett.js';
const P = Object.fromEntries(GELENKE.map((g) => [g[0], g[2]])), E = Object.fromEntries(GELENKE.map((g) => [g[0], g[3]]));
const { atan2, hypot, abs, max, min } = Math;

const HY = P.kiefer[1], HZ = P.kiefer[2], AUF = KIEFER_AUF;
const lippe = (rho) => (-0.1 * (1 - Math.exp(-rho / 0.1))) / Math.max(rho, 1e-4); // Lächellinie als Winkel über dem Abstand zum Kiefergelenk
const winkelUm = (y, z) => { let a = atan2(y - HY, z - HZ); return a; };
const cA = Math.cos(AUF), sA = Math.sin(AUF);
const zuklappen = (y, z) => { const dy = y - HY, dz = z - HZ; return [HY + dy * cA + dz * sA, HZ - dy * sA + dz * cA]; }; // offener Kiefer → geschlossene Form

export function dinoBauen() {
  const t = [];
  const add = (f, b, k) => t.push({ f, b: NR[b], k });
  const pr = (f, b, k) => paar(f, NR[b], NR[b.replace('l', 'r')], k).forEach((q) => t.push(q));
  // Rumpf: birnenförmig, weicher Bauch
  add(ellipsoid([0, 1.0, -0.38], [0.42, 0.45, 0.5]), 'huefte', 0.2);
  add(ellipsoid([0, 0.97, 0.02], [0.455, 0.46, 0.55]), 'ruecken', 0.2);
  add(ellipsoid([0, 1.03, 0.38], [0.375, 0.42, 0.46], -0.25), 'brust', 0.2);
  // Hals und Schwanz als durchgehend gebogener Schlauch, damit an den Gelenken keine Wellen entstehen
  const schlauch = (pk, rad, kn, k0) => { const cr = (a, b, c, d, u) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); let erst = true;
    for (let i = 0; i < pk.length - 1; i++) for (let q = 0; q < 4; q++) { const pt = (u) => [0, 1, 2].map((c) => cr((pk[i - 1] ?? pk[i])[c], pk[i][c], pk[i + 1][c], (pk[i + 2] ?? pk[i + 1])[c], u)), ra = (u) => rad[i] + (rad[i + 1] - rad[i]) * u; add(kegel(pt(q / 4), pt((q + 1) / 4), ra(q / 4), ra((q + 1) / 4)), kn[i], erst ? k0 : 0.004); erst = false; } };
  schlauch([[0, 1.15, 0.56], P.hals2, P.hals3, P.hals4, [0, 2.38, 1.255]], [0.32, 0.218, 0.176, 0.16, 0.166], ['hals1', 'hals2', 'hals3', 'hals4'], 0.24);
  schlauch([P.schwanz1, P.schwanz2, P.schwanz3, P.schwanz4, P.schwanz5, P.schwanz6, E.schwanz6], [0.33, 0.238, 0.172, 0.126, 0.092, 0.066, 0.044], [1, 2, 3, 4, 5, 6].map((i) => 'schwanz' + i), 0.25);
  // Beine
  pr(kegel(P.vlHuefte, P.vlKnie, 0.205, 0.158), 'vlHuefte', 0.13);
  pr(kegel(P.vlKnie, [0.3, 0.14, 0.44], 0.158, 0.165), 'vlKnie', 0.06);
  pr(ellipsoid([0.3, 0.095, 0.475], [0.188, 0.105, 0.21]), 'vlFuss', 0.06);
  pr(kegel(P.hlHuefte, P.hlKnie, 0.255, 0.178), 'hlHuefte', 0.13);
  pr(kegel(P.hlKnie, [0.33, 0.14, -0.46], 0.178, 0.17), 'hlKnie', 0.06);
  pr(ellipsoid([0.33, 0.095, -0.42], [0.195, 0.105, 0.222]), 'hlFuss', 0.06);
  // Kopf: erst als geschlossene Form gedacht, dann klappt der Unterkiefer auf
  const kt = []; const ka = (f, k) => kt.push({ f, k });
  ka(ellipsoid([0, 2.54, 1.335], [0.318, 0.3, 0.318]), 0.16);
  ka(ellipsoid([0, 2.435, 1.6], [0.262, 0.172, 0.262], 0.03), 0.15);
  ka(ellipsoid([0, 2.335, 1.575], [0.225, 0.095, 0.24], -0.05), 0.09); // Kinn
  { const b = ellipsoid([0.2, 2.425, 1.44], [0.115, 0.12, 0.13]); ka((x, y, z) => b(abs(x), y, z), 0.1); } // Bäckchen
  { const n = ellipsoid([0.085, 2.565, 1.765], [0.06, 0.042, 0.06]); ka((x, y, z) => n(abs(x), y, z), 0.07); } // Nüstern
  const kopfZu = verschmelzen(kt);
  const oben = (x, y, z) => { const dy = y - HY, dz = z - HZ; const d = dz <= 0 ? dz : min(hypot(dy, dz) * (lippe(hypot(dy, dz)) - atan2(dy, dz)), dz); return smax(kopfZu(x, y, z), d, 0.02); };
  const unten = (x, y, z) => { const dy = y - HY, dz = z - HZ, rho = hypot(dy, dz); const a = atan2(dy, dz); const [Y, Z] = zuklappen(y, z); return smax(kopfZu(x, Y, Z) + 0.011, dz < 0 && dy > 0 ? dy : rho * (a - (lippe(rho) - AUF)) * 0.95, 0.02); };
  const rumpf = verschmelzen(t);
  t.push({ f: oben, b: NR.kopf, k: 0.1 }, { f: unten, b: NR.kiefer, k: 0.035 });
  const voll = (x, y, z) => smin(rumpf(x, y, z), smin(oben(x, y, z), unten(x, y, z), 0.035), 0.1);
  const loch1 = kugel([0.084, 2.59, 1.818], 0.02), loch = (x, y, z) => loch1(abs(x), y, z);
  // Augenhöhlen, damit die Augen rund und offen sitzen
  const hoehle = ((h) => (x, y, z) => h(abs(x), y, z))(ellipsoid([0.186, 2.63, 1.545], [0.14, 0.163, 0.13], -0.1, 0, 0.46));
  const f = (x, y, z) => smax(smax(voll(x, y, z), -loch(x, y, z), 0.02), -hoehle(x, y, z), 0.035);

  const fein = (a, b, h1, h2) => (p) => (p > a && p < b ? h1 : h2);
  const m = netz(f, achse(-0.62, 0.62, 0.031), achse(-0.045, 2.92, fein(2.2, 2.86, 0.0245, 0.041)), achse(-2.95, 1.98, fein(1.18, 1.9, 0.0245, 0.042)), { glatt: 4 });
  m.ao = verdeckung(f, m, 0.075, 5);

  const { si, sw } = gewichte(m, t, GELENKE.length, 0.06, (w, x, y, z) => {
    const s = w[NR.kopf] + w[NR.kiefer]; if (s < 1e-4) return;
    const dy = y - HY, dz = z - HZ, rho = hypot(dy, dz); let a = atan2(dy, dz); if (a > 2.2) a -= 2 * Math.PI;
    let j = stufe(-0.04, -AUF + 0.04, a - lippe(rho)) * stufe(-0.2, 0.03, dz) * stufe(-0.5, -0.2, dy);
    if (dy > 0 && dz < 0) j = 0; const S = max(w[NR.kopf], w[NR.kiefer]); w[NR.kopf] = S * (1 - j); w[NR.kiefer] = S * j;
  });

  // Masken: Bauch, Akzent, Mundhöhle
  const maske = new Uint8Array(m.n * 4), kurve = [E.schwanz6, P.schwanz6, P.schwanz5, P.schwanz4, P.schwanz3, P.schwanz2, P.schwanz1, [0, 1.0, -0.38], [0, 0.98, 0.02], [0, 1.03, 0.4], P.hals1, P.hals2, P.hals3, P.hals4, [0, 2.36, 1.25], [0, 2.42, 1.5], [0, 2.4, 1.9]];
  for (let v = 0; v < m.n; v++) {
    const x = m.pos[3 * v], y = m.pos[3 * v + 1], z = m.pos[3 * v + 2], nx = m.nor[3 * v], ny = m.nor[3 * v + 1], nz = m.nor[3 * v + 2];
    let best = 1e9, vent = 0;
    for (let i = 0; i < kurve.length - 1; i++) {
      const a = kurve[i], b = kurve[i + 1], dy = b[1] - a[1], dz = b[2] - a[2], l2 = dy * dy + dz * dz;
      const u = max(0, min(1, ((y - a[1]) * dy + (z - a[2]) * dz) / l2));
      const qy = y - a[1] - dy * u, qz = z - a[2] - dz * u, d = hypot(x, qy, qz);
      if (d < best) { best = d; const l = Math.sqrt(l2); vent = (qy * (-dz / l) + qz * (dy / l)) / (d || 1); }
    }
    const bein = [...Array(4)].reduce((s, _, q) => s + (/^[vh][lr]/.test(GELENKE[si[4 * v + q]][0]) ? sw[4 * v + q] / 255 : 0), 0);
    let bauch = stufe(0.3, 0.72, vent) * (1 - stufe(0.35, 0.8, bein));
    if (z > 1.3 && y > 2.2) { const r2 = hypot(y - HY, z - HZ), w2 = atan2(y - HY, z - HZ) - lippe(r2); bauch = max(bauch * (1 - stufe(1.24, 1.36, z)), y < HY + 0.03 ? stufe(-AUF * 0.45, -AUF * 0.85, w2) * stufe(HZ - 0.17, HZ - 0.02, z) : 0); };
    let mund = 0; const dz = z - HZ, rho = hypot(y - HY, dz), aa = atan2(y - HY, dz) - lippe(rho);
    if (dz > 0 && aa < 0.09 && aa > -AUF - 0.09) { const [Y, Z] = zuklappen(y, z); const i = aa > -AUF / 2 ? kopfZu(x, y, z) : kopfZu(x, Y, Z); mund = stufe(-0.016, -0.045, i); }
    maske[4 * v] = Math.round(bauch * 255);
    maske[4 * v + 1] = 0;
    maske[4 * v + 2] = Math.round(mund * 255);
    maske[4 * v + 3] = Math.round(m.ao[v] * 255);
  }
  delete m.ao; m.si = si; m.sw = sw; m.maske = maske;

  // Zusätze: Rückenzacken, Zehen, Zunge. Starr am nächsten Hautpunkt befestigt.
  const extra = [];
  const zusatz = (g, ziel, mk) => { // g: SDF; ziel: Knochen-Gewichte von der Haut an der Stelle
    const o = netz(g.f, achse(g.x[0], g.x[1], g.h), achse(g.y[0], g.y[1], g.h), achse(g.z[0], g.z[1], g.h), { glatt: 1 });
    o.si = new Uint8Array(o.n * 4); o.sw = new Uint8Array(o.n * 4); o.maske = new Uint8Array(o.n * 4);
    for (let v = 0; v < o.n; v++) { for (let q = 0; q < 4; q++) { o.si[4 * v + q] = ziel.i[q]; o.sw[4 * v + q] = ziel.w[q]; } o.maske.set(mk(o.pos[3 * v], o.pos[3 * v + 1], o.pos[3 * v + 2]), 4 * v); }
    extra.push(o);
  };
  const starr = (b) => ({ i: [NR[b], 0, 0, 0], w: [255, 0, 0, 0] });
  const naechster = (p) => { let b = 1e9, bi = 0; for (let v = 0; v < m.n; v++) { const d = (m.pos[3 * v] - p[0]) ** 2 + (m.pos[3 * v + 1] - p[1]) ** 2 + (m.pos[3 * v + 2] - p[2]) ** 2; if (d < b) { b = d; bi = v; } } return { i: [...si.slice(4 * bi, 4 * bi + 4)], w: [...sw.slice(4 * bi, 4 * bi + 4)] }; };
  // Zacken entlang der Rückenkurve
  const mitte = kurve.slice(1, 15); const len = [0]; for (let i = 1; i < mitte.length; i++) len.push(len[i - 1] + hypot(mitte[i][1] - mitte[i - 1][1], mitte[i][2] - mitte[i - 1][2]));
  const L = len.at(-1), N = 17;
  for (let s = 0; s < N; s++) {
    const u = (0.03 + 0.95 * (s / (N - 1))) * L; let i = 1; while (i < len.length - 1 && len[i] < u) i++;
    const k = (u - len[i - 1]) / (len[i] - len[i - 1]), a = mitte[i - 1], b = mitte[i];
    const cy = a[1] + (b[1] - a[1]) * k, cz = a[2] + (b[2] - a[2]) * k, dl = hypot(b[1] - a[1], b[2] - a[2]);
    let uy = (b[2] - a[2]) / dl, uz = -(b[1] - a[1]) / dl; // Rückenrichtung
    let d = 0; for (let q = 0; q < 60; q++) { const e = voll(0, cy + uy * d, cz + uz * d); if (e > -0.002) break; d += max(0.004, -e * 0.9); }
    const g = gradient(voll, 0, cy + uy * d, cz + uz * d); uy = g[1]; uz = g[2];
    const mid = 1 - abs(s / (N - 1) - 0.52) * 1.25, gr = 0.055 + 0.075 * max(0, mid);
    const by = cy + 0, py = cy + (d) * ((b[2] - a[2]) / dl), pz = cz + d * (-(b[1] - a[1]) / dl);
    const c = [0, py + uy * gr * 0.35, pz + uz * gr * 0.35], w = Math.atan2(uz, uy);
    const e1 = ellipsoid(c, [gr * 0.42, gr * 1.0, gr * 0.78], w), e2 = kegel([0, py, pz], [0, py + uy * gr * 1.15, pz + uz * gr * 1.15], gr * 0.6, gr * 0.22);
    const ff = (x, y, z) => { const q = e1(x, y, z), r = e2(x * 1.6, y, z) * 0.75; const kk = gr * 0.5, h = max(kk - abs(q - r), 0) / kk; return min(q, r) - h * h * kk * 0.25; };
    const wt = naechster([0, py, pz]);
    zusatz({ f: ff, x: [-gr, gr], y: [c[1] - gr * 1.5, c[1] + gr * 1.7], z: [c[2] - gr * 1.6, c[2] + gr * 1.6], h: gr * 0.3 }, wt, (x, y, z) => [0, 128, 0, Math.round(255 * (0.55 + 0.45 * stufe(-0.1, 0.9, ((y - py) * uy + (z - pz) * uz) / gr)))]);
  }
  // Zehennägel
  const zehen = (fuss, cx, cz, rx, rz) => { for (const s of [1, -1]) for (const a of [-0.62, 0, 0.62]) {
    const c = [s * cx + Math.sin(a) * rx * 0.9, 0.062, cz + Math.cos(a) * rz * 0.93];
    zusatz({ f: ellipsoid(c, [0.052, 0.05, 0.036], -0.25, 0, a), x: [c[0] - 0.09, c[0] + 0.09], y: [0, 0.14], z: [c[2] - 0.09, c[2] + 0.09], h: 0.019 }, starr(s > 0 ? fuss : fuss.replace('l', 'r')), () => [0, 200, 0, 235]);
  } };
  zehen('vlFuss', 0.3, 0.475, 0.188, 0.21); zehen('hlFuss', 0.33, -0.42, 0.195, 0.222);
  // Zunge
  const zu = ellipsoid([0, HY - 0.118, HZ + 0.2], [0.125, 0.042, 0.165], 0.42);
  zusatz({ f: (x, y, z) => zu(x, y + 0.02 * Math.exp(-x * x * 900), z), x: [-0.16, 0.16], y: [HY - 0.26, HY + 0.02], z: [HZ - 0.02, HZ + 0.44], h: 0.019 }, starr('kiefer'), () => [0, 0, 128, 230]);

  const alles = vereinen([m, ...extra]);

  // Pflege-Punkte für Matsch und Schaum: gleichmäßig verteilt auf der Haut
  const NP = 112, saat = [];
  const dmin = new Float32Array(m.n).fill(1e9); let akt = 0;
  for (let v = 0; v < m.n; v++) if (m.maske[4 * v + 2] > 20) dmin[v] = -1;
  for (let s = 0; s < NP; s++) {
    saat.push(akt); let far = -1, fi = 0;
    for (let v = 0; v < m.n; v++) { const d = (m.pos[3 * v] - m.pos[3 * akt]) ** 2 + (m.pos[3 * v + 1] - m.pos[3 * akt + 1]) ** 2 + (m.pos[3 * v + 2] - m.pos[3 * akt + 2]) ** 2; if (d < dmin[v]) dmin[v] = d; if (dmin[v] > far) { far = dmin[v]; fi = v; } }
    akt = fi;
  }
  const pi = new Uint8Array(alles.n * 4), pw = new Uint8Array(alles.n * 4);
  for (let v = 0; v < alles.n; v++) {
    const w = new Float64Array(NP);
    for (let s = 0; s < NP; s++) { const q = saat[s]; const d2 = (alles.pos[3 * v] - m.pos[3 * q]) ** 2 + (alles.pos[3 * v + 1] - m.pos[3 * q + 1]) ** 2 + (alles.pos[3 * v + 2] - m.pos[3 * q + 2]) ** 2; w[s] = Math.exp(-d2 / 0.018) + 1e-9 / (d2 + 1e-4); }
    schreibe(w, pi, pw, v);
  }
  alles.pi = pi; alles.pw = pw;
  const punkte = saat.map((q) => ({ p: [0, 1, 2].map((k) => +m.pos[3 * q + k].toFixed(4)), n: [0, 1, 2].map((k) => +m.nor[3 * q + k].toFixed(3)), i: [...si.slice(4 * q, 4 * q + 4)], w: [...sw.slice(4 * q, 4 * q + 4)] }));
  console.log('Dino', alles.n, 'Punkte', alles.idx.length / 3, 'Dreiecke; Haut', m.n);
  return { m: alles, extra: { punkte } };
}
