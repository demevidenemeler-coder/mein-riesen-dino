import * as THREE from 'three';
const TYP = { i16: Int16Array, i8: Int8Array, u8: Uint8Array, u16: Uint16Array, u32: Uint32Array };
/** Entpackt ein gebackenes Modell in eine BufferGeometry. */
export function entpacken(d) {
  const bin = atob(d.b64), roh = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) roh[i] = bin.charCodeAt(i);
  const g = new THREE.BufferGeometry();
  const name = { pos: 'position', nor: 'normal', si: 'skinIndex', sw: 'skinWeight', farbe: 'color' };
  for (const [k, [t, gr, off, len]] of Object.entries(d.felder)) {
    let a = new TYP[t](roh.buffer, off, len);
    if (k === 'idx') { g.setIndex(new THREE.BufferAttribute(a, 1)); continue; }
    if (k === 'pos') { const f = new Float32Array(len), s = d.r / 32767; for (let i = 0; i < len; i++) f[i] = a[i] * s; a = f; }
    if (k === 'nor') { const p = new Int8Array((len / 3) * 4); for (let i = 0; i < len / 3; i++) { p[4 * i] = a[3 * i]; p[4 * i + 1] = a[3 * i + 1]; p[4 * i + 2] = a[3 * i + 2]; } a = p; gr === 3; g.setAttribute('normal', new THREE.BufferAttribute(a, 4, true)); continue; }
    g.setAttribute(name[k] ?? k, new THREE.BufferAttribute(a, gr, k !== 'pos' && k !== 'si' && k !== 'pi'));
  }
  return g;
}
