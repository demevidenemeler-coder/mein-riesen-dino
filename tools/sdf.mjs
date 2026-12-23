// Kleine SDF-Werkstatt: weiche Formen verschmelzen, als Netz ausgeben, Haut-Gewichte ableiten.
const { sqrt, abs, max, min, sin, cos, sign, exp } = Math;

export function ellipsoid(c, r, rx = 0, rz = 0, ry = 0) {
  const cx = cos(-rx), sx = sin(-rx), cz = cos(-rz), sz = sin(-rz), cy = cos(-ry), sy = sin(-ry);
  return (x, y, z) => {
    x -= c[0]; y -= c[1]; z -= c[2];
    if (ry) { const X = x * cy + z * sy; z = -x * sy + z * cy; x = X; }
    if (rx) { const Y = y * cx - z * sx; z = y * sx + z * cx; y = Y; }
    if (rz) { const X = x * cz - y * sz; y = x * sz + y * cz; x = X; }
    const a = x / r[0], b = y / r[1], d = z / r[2];
    const k0 = sqrt(a * a + b * b + d * d);
    const e = a / r[0], f = b / r[1], g = d / r[2];
    const k1 = sqrt(e * e + f * f + g * g);
    return k1 < 1e-6 ? -min(r[0], r[1], r[2]) : (k0 * (k0 - 1)) / k1;
  };
}
export function kegel(a, b, r1, r2) { // runder Kegel zwischen zwei Kugeln
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const l2 = bx * bx + by * by + bz * bz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  return (x, y, z) => {
    x -= a[0]; y -= a[1]; z -= a[2];
    const h = x * bx + y * by + z * bz, w = h - l2;
    const ux = x * l2 - bx * h, uy = y * l2 - by * h, uz = z * l2 - bz * h;
    const x2 = ux * ux + uy * uy + uz * uz, y2 = h * h * l2, z2 = w * w * l2;
    const k = sign(rr) * rr * rr * x2;
    if (sign(w) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
    if (sign(h) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
    return (sqrt(x2 * a2 * il2) + h * rr) * il2 - r1;
  };
}
export const kugel = (c, r) => (x, y, z) => sqrt((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2) - r;
export const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const stufe = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Teile: {f, b: Knochen, k: Verschmelzung}. Liefert die vereinigte Distanz. */
export function verschmelzen(teile) {
  return (x, y, z) => {
    let d = 1e9;
    for (const t of teile) { const e = t.f(x, y, z); d = d > 1e8 ? e : smin(d, e, t.k); }
    return d;
  };
}
/** spiegelt ein Teil an x = 0: fb(seite) → Funktion */
export function paar(fn, bL, bR, k) {
  return [{ f: fn, b: bL, k }, { f: (x, y, z) => fn(-x, y, z), b: bR, k }];
}

export function achse(von, bis, schritt) {
  const a = []; let p = von;
  while (p < bis) { a.push(p); p += typeof schritt === 'function' ? schritt(p) : schritt; }
  a.push(p); return Float64Array.from(a);
}

export function gradient(f, x, y, z, e = 0.002) {
  const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e);
  const l = sqrt(gx * gx + gy * gy + gz * gz) || 1;
  return [gx / l, gy / l, gz / l, l / (2 * e)];
}

export function netz(f, xs, ys, zs, { glatt = 3 } = {}) {
  const nx = xs.length, ny = ys.length, nz = zs.length;
  const V = new Float32Array(nx * ny * nz);
  const id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[id(i, j, k)] = f(xs[i], ys[j], zs[k]);
  const zelle = new Int32Array(nx * ny * nz).fill(-1);
  const P = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0;
    const c = [];
    for (let q = 0; q < 8; q++) { const v = V[id(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; c.push(v); if (v < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) {
      if (q & b) continue; const r = q | b;
      if ((c[q] < 0) === (c[r] < 0)) continue;
      const t = c[q] / (c[q] - c[r]);
      sx += (q & 1) + (b === 1 ? t : 0); sy += ((q >> 1) & 1) + (b === 2 ? t : 0); sz += (q >> 2) + (b === 4 ? t : 0); n++;
    }
    zelle[id(i, j, k)] = P.length / 3;
    P.push(xs[i] + (sx / n) * (xs[i + 1] - xs[i]), ys[j] + (sy / n) * (ys[j + 1] - ys[j]), zs[k] + (sz / n) * (zs[k + 1] - zs[k]));
  }
  const Q = [];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = V[id(i, j, k)] < 0;
    if (a !== V[id(i + 1, j, k)] < 0) { const q = [zelle[id(i, j - 1, k - 1)], zelle[id(i, j, k - 1)], zelle[id(i, j, k)], zelle[id(i, j - 1, k)]]; Q.push(a ? q : q.reverse()); }
    if (a !== V[id(i, j + 1, k)] < 0) { const q = [zelle[id(i - 1, j, k - 1)], zelle[id(i - 1, j, k)], zelle[id(i, j, k)], zelle[id(i, j, k - 1)]]; Q.push(a ? q : q.reverse()); }
    if (a !== V[id(i, j, k + 1)] < 0) { const q = [zelle[id(i - 1, j - 1, k)], zelle[id(i, j - 1, k)], zelle[id(i, j, k)], zelle[id(i - 1, j, k)]]; Q.push(a ? q : q.reverse()); }
  }
  const n = P.length / 3;
  const projizieren = () => {
    for (let v = 0; v < n; v++) for (let it = 0; it < 2; it++) {
      const x = P[3 * v], y = P[3 * v + 1], z = P[3 * v + 2], g = gradient(f, x, y, z);
      let d = f(x, y, z) / max(g[3], 0.3); d = max(-0.02, min(0.02, d));
      P[3 * v] -= g[0] * d; P[3 * v + 1] -= g[1] * d; P[3 * v + 2] -= g[2] * d;
    }
  };
  projizieren();
  const nach = Array.from({ length: n }, () => new Set());
  for (const q of Q) for (let e = 0; e < 4; e++) { nach[q[e]].add(q[(e + 1) & 3]); nach[q[(e + 1) & 3]].add(q[e]); }
  for (let r = 0; r < glatt; r++) {
    const N = new Array(n * 3);
    for (let v = 0; v < n; v++) {
      let sx = 0, sy = 0, sz = 0; for (const w of nach[v]) { sx += P[3 * w]; sy += P[3 * w + 1]; sz += P[3 * w + 2]; }
      const c = nach[v].size || 1, a = 0.5;
      N[3 * v] = P[3 * v] * (1 - a) + (sx / c) * a; N[3 * v + 1] = P[3 * v + 1] * (1 - a) + (sy / c) * a; N[3 * v + 2] = P[3 * v + 2] * (1 - a) + (sz / c) * a;
    }
    for (let q = 0; q < N.length; q++) P[q] = N[q];
    projizieren();
  }
  const D2 = (a, b) => (P[3 * a] - P[3 * b]) ** 2 + (P[3 * a + 1] - P[3 * b + 1]) ** 2 + (P[3 * a + 2] - P[3 * b + 2]) ** 2;
  const I = [];
  for (const [a, b, c, d] of Q) D2(a, c) < D2(b, d) ? I.push(a, b, c, a, c, d) : I.push(a, b, d, b, c, d);
  const Nn = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) { const g = gradient(f, P[3 * v], P[3 * v + 1], P[3 * v + 2], 0.004); Nn[3 * v] = g[0]; Nn[3 * v + 1] = g[1]; Nn[3 * v + 2] = g[2]; }
  return { pos: Float32Array.from(P), nor: Nn, idx: I, n };
}

export function verdeckung(f, m, weite = 0.09, schritte = 5) {
  const ao = new Float32Array(m.n);
  for (let v = 0; v < m.n; v++) {
    let s = 0, w = 1, W = 0;
    for (let i = 1; i <= schritte; i++) {
      const h = weite * i, d = f(m.pos[3 * v] + m.nor[3 * v] * h, m.pos[3 * v + 1] + m.nor[3 * v + 1] * h, m.pos[3 * v + 2] + m.nor[3 * v + 2] * h);
      s += w * max(0, (h - d) / h); W += w; w *= 0.75;
    }
    ao[v] = max(0, 1 - 1.15 * (s / W));
  }
  return ao;
}

/** Haut-Gewichte aus den Teil-Distanzen, die besten vier Knochen */
export function gewichte(m, teile, nBones, weich = 0.07, korrektur) {
  const si = new Uint8Array(m.n * 4), sw = new Uint8Array(m.n * 4);
  const w = new Float64Array(nBones);
  for (let v = 0; v < m.n; v++) {
    const x = m.pos[3 * v], y = m.pos[3 * v + 1], z = m.pos[3 * v + 2];
    w.fill(0);
    let dm = 1e9; const ds = teile.map((t) => { const d = t.f(x, y, z); if (d < dm) dm = d; return d; });
    teile.forEach((t, i) => { const g = exp(-(ds[i] - dm) / (t.w ?? weich)); if (typeof t.b === 'number') w[t.b] = max(w[t.b], g); });
    if (korrektur) korrektur(w, x, y, z);
    schreibe(w, si, sw, v);
  }
  return { si, sw };
}
export function schreibe(w, si, sw, v) {
  const o = [...w.keys()].sort((a, b) => w[b] - w[a]).slice(0, 4);
  const s = o.reduce((a, b) => a + w[b], 0) || 1; let rest = 255;
  for (let q = 3; q >= 0; q--) { const g = q ? Math.round((w[o[q]] / s) * 255) : rest; si[4 * v + q] = o[q]; sw[4 * v + q] = g; rest -= g; }
}

/** mehrere Netze zu einem zusammenfügen */
export function vereinen(liste) {
  const n = liste.reduce((s, m) => s + m.n, 0), out = { n, idx: [] };
  for (const k of Object.keys(liste[0])) {
    if (k === 'n' || k === 'idx') continue;
    const T = liste[0][k].constructor; const a = new T(liste.reduce((s, m) => s + m[k].length, 0)); let o = 0;
    for (const m of liste) { a.set(m[k], o); o += m[k].length; } out[k] = a;
  }
  let o = 0; for (const m of liste) { for (const i of m.idx) out.idx.push(i + o); o += m.n; }
  return out;
}

/** als kompaktes JS-Modul (base64) schreiben */
export function verpacken(m, extra = {}) {
  let r = 0; for (const v of m.pos) r = max(r, abs(v));
  const felder = {}, teile = []; let off = 0;
  const dazu = (name, arr, typ, gr) => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); const pad = (4 - (off % 4)) % 4; teile.push(Buffer.alloc(pad)); off += pad; felder[name] = [typ, gr, off, arr.length]; teile.push(b); off += b.length; };
  dazu('pos', Int16Array.from(m.pos, (v) => Math.round((v / r) * 32767)), 'i16', 3);
  dazu('nor', Int8Array.from(m.nor, (v) => Math.round(v * 127)), 'i8', 3);
  for (const k of Object.keys(m)) if (!['pos', 'nor', 'idx', 'n'].includes(k)) dazu(k, m[k], 'u8', m[k].length / m.n);
  dazu('idx', m.n > 65535 ? Uint32Array.from(m.idx) : Uint16Array.from(m.idx), m.n > 65535 ? 'u32' : 'u16', 1);
  return `// automatisch erzeugt von tools/backen.mjs, nicht von Hand ändern\nexport default ${JSON.stringify({ n: m.n, r, felder, ...extra, b64: Buffer.concat(teile).toString('base64') })};\n`;
}
