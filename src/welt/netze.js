import * as THREE from 'three';
// Farbnamen wie '#ffcc00' nur einmal umrechnen: beim Einfärben der Netze kommen sie hunderttausendfach vor
{ const alt = THREE.Color.prototype.setStyle, merk = new Map(); THREE.Color.prototype.setStyle = function (s, r) { if (r !== undefined) return alt.call(this, s, r); const m = merk.get(s); if (m) { this.r = m[0]; this.g = m[1]; this.b = m[2]; return this; } alt.call(this, s); if (merk.size < 4000) merk.set(s, [this.r, this.g, this.b]); return this; }; }

/** Gleiche Ecken zusammenlegen: ohne Index gebaute Formen haben jede Ecke bis zu sechsmal. Vergleicht alle Werte bitgenau. */
function verschweissen(g) {
  const A = Object.values(g.attributes), n = A[0].count, F = A.map((a) => ({ a: a.array, u: new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.length), k: a.itemSize })); let m = 1; while (m < n * 2) m <<= 1; const tab = new Int32Array(m).fill(-1), I = new Uint32Array(n), erst = new Uint32Array(n); let z = 0;
  for (let i = 0; i < n; i++) {
    let h = 2166136261; for (const { u, k } of F) for (let j = 0; j < k; j++) { h = Math.imul(h ^ u[i * k + j], 16777619); h ^= h >>> 15; } let p = h & (m - 1);
    for (;;) { const e = tab[p]; if (e < 0) { tab[p] = z; erst[z] = i; I[i] = z++; break; } const o = erst[e]; let gl = true; for (const { u, k } of F) { for (let j = 0; j < k; j++) if (u[i * k + j] !== u[o * k + j]) { gl = false; break; } if (!gl) break; } if (gl) { I[i] = e; break; } p = (p + 1) & (m - 1); }
  }
  return { I, erst, z };
}
/** Mehrere Formen zu einem Netz mit gemeinsamen Ecken; Texturkoordinaten fallen weg */
export function verein(liste) {
  const nam = Object.keys(liste[0].attributes).filter((k) => k !== 'uv'), teile = []; let n = 0, ni = 0;
  for (const g of liste) { if (g.attributes.uv) g.deleteAttribute('uv'); let t; if (g.index) t = { g, I: g.index.array, z: g.attributes.position.count, erst: null }; else if (Object.values(g.attributes).every((a) => a.array instanceof Float32Array && !a.isInterleavedBufferAttribute)) t = { g, ...verschweissen(g) }; else { const c = g.attributes.position.count; t = { g, I: Uint32Array.from({ length: c }, (_, i) => i), z: c, erst: null }; } teile.push(t); n += t.z; ni += t.I.length; }
  const aus = new THREE.BufferGeometry(); for (const k of nam) { const v = liste[0].attributes[k], s = v.itemSize, a = new v.array.constructor(n * s); let o = 0; for (const { g, erst, z } of teile) { const q = g.attributes[k]; if (!q) { console.error('verein: fehlt', k); return null; } if (!erst) a.set(z * s === q.array.length ? q.array : q.array.subarray(0, z * s), o); else { const r = q.array; for (let i = 0; i < z; i++) for (let j = 0, e = erst[i] * s, p = o + i * s; j < s; j++) a[p + j] = r[e + j]; } o += z * s; } aus.setAttribute(k, new THREE.BufferAttribute(a, s, v.normalized)); }
  const I = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let o = 0, b = 0; for (const { I: q, z } of teile) { for (let i = 0; i < q.length; i++) I[o++] = q[i] + b; b += z; } aus.setIndex(new THREE.BufferAttribute(I, 1)); return aus;
}
/** wie map, aber mit einer Pause nach jedem Teil; f darf selbst wieder stückweise bauen */
export function* jeder(l, f) { const a = []; let i = 0; for (const x of l) { let r = f(x, i++, l); if (typeof r?.next === 'function') r = yield* r; a.push(r); yield; } return a; }
