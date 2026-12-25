import * as THREE from 'three';
import { klemme, weich } from '../mathe.js';
// Zähne: breite, runde Milchzähne. Oben sechs, unten links und rechts neben der Zunge je zwei.
// Orte in der Ruhelage des Modells: [x, Oberkante oder Unterkante y, z, Drehung, Breite, Höhe]
const OBEN = [-0.153, -0.095, -0.032, 0.032, 0.095, 0.153].map((x) => [x, 2.305, 1.678 - 2.1 * x * x - 60 * x ** 4, Math.atan(5.2 * x), 0.0325 - 0.03 * Math.abs(x), -0.05 + 0.09 * Math.abs(x)]);
const UNTEN = [-0.178, -0.134, 0.134, 0.178].map((x) => [x, 2.222 + 0.52 * (Math.abs(x) - 0.12), 1.692 - 1.15 * (Math.abs(x) - 0.12), Math.atan(6.5 * x), 0.026, 0.04]);
export const ZAHNZAHL = OBEN.length + UNTEN.length;
const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), m4 = new THREE.Matrix4(), f = new THREE.Color(), WEISS = new THREE.Color('#fffdf6'), GELB = new THREE.Color('#f3d983');
let zahnG = null, blattG = null, blaseG = null;
const formen = () => {
  if (zahnG) return; zahnG = new THREE.SphereGeometry(1, 18, 14); const p = zahnG.attributes.position, k = (a, n) => Math.sign(a) * Math.abs(a) ** n; for (let i = 0; i < p.count; i++) p.setXYZ(i, k(p.getX(i), 0.62), k(p.getY(i), 0.66), k(p.getZ(i), 0.85)); zahnG.computeVertexNormals();
  blattG = new THREE.SphereGeometry(1, 12, 8); const b = blattG.attributes.position; for (let i = 0; i < b.count; i++) { const x = b.getX(i), y = b.getY(i); b.setXYZ(i, x * (1 - 0.35 * y * y) * (0.75 + 0.25 * Math.sin(y * 9)), y, b.getZ(i) * 0.3); } blattG.computeVertexNormals(); blaseG = new THREE.IcosahedronGeometry(1, 2);
};
export class Zaehne {
  constructor(dino, kopf, kiefer) {
    formen(); this.dino = dino; this.dreck = new Float32Array(ZAHNZAHL); this.schaum = new Float32Array(ZAHNZAHL); this.wackel = new Float32Array(ZAHNZAHL); this.putzen = false; this.stoff = new THREE.MeshStandardMaterial({ roughness: 0.22, emissive: '#fff6e4', emissiveIntensity: 0.16 });
    this.reihen = [[OBEN, kopf, [0, 2.32, 1.23], 0], [UNTEN, kiefer, [0, 2.41, 1.42], OBEN.length]].map(([l, blatt, ort, ab]) => { const o = new THREE.Group(); o.quaternion.copy(blatt.quaternion).invert(); blatt.add(o); const z = new THREE.InstancedMesh(zahnG, this.stoff, l.length); z.frustumCulled = false; z.receiveShadow = true; z.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(l.length * 3).fill(1), 3); o.add(z); return { o, z, ab, l: l.map(([x, y, zz, dreh, b, h]) => ({ p: new THREE.Vector3(x - ort[0], y - ort[1] + h * 0.72, zz - ort[2]), dreh, b, h: Math.abs(h), s: Math.sign(h) })) }; }); this.offen = -1; this.stelle(1); this.reihen.forEach((r) => { r.o.visible = false; });
  }
  /** Reste und Zahnschaum gibt es erst beim ersten Putzen */
  _putzzeug() { if (this.blaetter) return; const gr = new THREE.MeshStandardMaterial({ roughness: 0.7 }), sch = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, emissive: '#dff4ff', emissiveIntensity: 0.25 }); this.blaetter = this.reihen.map((r) => { const b = new THREE.InstancedMesh(blattG, gr, r.l.length), s = new THREE.InstancedMesh(blaseG, sch, r.l.length * 4); for (const n of [b, s]) { n.frustumCulled = false; r.o.add(n); } r.l.forEach((_, i) => b.setColorAt(i, f.set(['#4fae4a', '#79c04c', '#3f9a56', '#c96a4a'][(i * 3 + r.ab) % 4]))); return { b, s }; }); }
  schmutzig() { this._putzzeug(); this.putzen = true; this.dreck.fill(1); this.schaum.fill(0); this.stelle(1); }
  sauber() { this.dreck.fill(0); this.schaum.fill(0); this.putzen = false; if (this.blaetter) for (const { b, s } of this.blaetter) b.visible = s.visible = false; this.stelle(1); }
  /** Weltort von Zahn i (Vorderseite) */
  ort(i, out) { const r = this.reihen[i < OBEN.length ? 0 : 1], z = r.l[i - r.ab]; out.copy(z.p); out.x += Math.sin(z.dreh) * 0.03; out.z += Math.cos(z.dreh) * 0.03; return r.o.localToWorld(out); }
  stelle(auf) {
    for (const [k, r] of this.reihen.entries()) { r.l.forEach((z, i) => { const j = i + r.ab, W = this.wackel[j], d = this.dreck[j]; q.setFromEuler(e.set(0, z.dreh, 0.12 * W * Math.sin(W * 20))); const b = z.b * (1 + 0.16 * W), h = z.h * auf; m4.compose(v.copy(z.p).setY(z.p.y - z.s * z.h * 0.72 * (1 - auf)), q, w.set(b, Math.max(1e-4, h), 0.02)); r.z.setMatrixAt(i, m4); r.z.setColorAt(i, f.copy(WEISS).lerp(GELB, 0.75 * d));
      if (!this.putzen) return; const { b: bl, s: sch } = this.blaetter[k], nx = Math.sin(z.dreh), nz = Math.cos(z.dreh), kl = weich(0.12, 0.45, d) * (j % 5 === 3 ? 0.6 : 1); q.setFromEuler(e.set(0.1, z.dreh, [0.6, -0.5, 1.1, -0.9][j % 4])); m4.compose(v.copy(z.p).add(w.set(nx * 0.021 + ((j % 3) - 1) * 0.006, z.s * z.h * (0.12 - 0.3 * (j % 2)), nz * 0.021)), q, w.set(0.014, 0.023, 0.015).multiplyScalar(kl + 1e-4)); bl.setMatrixAt(i, m4);
      for (let n = 0; n < 4; n++) { const a = n * 1.9 + j, g = this.schaum[j] * [0.017, 0.013, 0.015, 0.011][n] * (1 + 0.12 * Math.sin((this.t ?? 0) * 3 + a * 2)); m4.compose(v.copy(z.p).add(w.set(nx * 0.024 + Math.cos(a) * 0.017 * nz, Math.sin(a) * 0.022, nz * 0.024 - Math.cos(a) * 0.017 * nx)), q.identity(), w.setScalar(g + 1e-4)); sch.setMatrixAt(i * 4 + n, m4); } }); r.z.instanceMatrix.needsUpdate = r.z.instanceColor.needsUpdate = true; if (this.putzen) { const { b, s } = this.blaetter[k]; b.visible = s.visible = true; b.instanceMatrix.needsUpdate = s.instanceMatrix.needsUpdate = true; } }
  }
  /** mund: 0 zu … 1 weit offen. Bei geschlossenem Maul stecken die Zähne im Kiefer. */
  update(mund, dt) { const a = weich(0.1, 0.36, mund), da = a > 0.02; this.t = ((this.t ?? 0) + dt) % 1000; if (da !== this.reihen[0].o.visible) for (const r of this.reihen) r.o.visible = da; if (!da) { this.offen = 0; return; } let w0 = 0; for (let i = 0; i < ZAHNZAHL; i++) if (this.wackel[i]) { this.wackel[i] = klemme(this.wackel[i] - dt * 2.2); w0 = 1; } if (this.putzen || w0 || Math.abs(a - this.offen) > 0.004) { this.offen = a; this.stelle(a); } }
}
