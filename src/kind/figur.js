import * as THREE from 'three';
import { entpacken } from '../modelle/laden.js';
import kindModell from '../modelle/kind.js';
import affeModell from '../modelle/affe.js';
import { KIND_GELENKE, AFFE_GELENKE } from './skelett.js';
import { kurve, naehern, klemme, zufall, mische } from '../mathe.js';

// Haltungen: Winkel je Gelenk [x, y, z]; „arm“, „ell“, „bein“, „knie“ gelten gespiegelt für beide Seiten
const H = {
  steht: { arm: [0.05, 0, -0.66], ell: [-0.35, 0, -0.1], bein: [0, 0, 0.03], knie: [0, 0, 0] },
  sitzt: { huefteY: -0.36, arm: [-0.55, 0, -0.45], ell: [-0.75, 0, -0.2], bein: [-1.25, 0, 0.62], knie: [1.05, 0, 0], fuss: [0.1, 0, 0] },
  winkt: { arm: [0.05, 0, -0.66], ell: [-0.35, 0, -0.1], armR: [-0.1, 0, -1.55], ellR: [0, 0, -0.75], bein: [0, 0, 0.03] },
  jubelt: { arm: [-0.15, 0, 1.5], ell: [-0.2, 0, 0.45], bein: [0, 0, 0.12], kopf: [-0.25, 0, 0] },
  zeigt: { arm: [0.05, 0, -0.66], ell: [-0.35, 0, -0.1], armL: [-1.5, 0.25, -0.35], ellL: [0, 0, 0.25], bein: [0, 0, 0.03] },
  staunt: { arm: [-1.0, 0, -0.3], ell: [-1.7, 0, 0.5], kopf: [-0.12, 0, 0], bein: [0, 0, 0.03] },
  augenzu: { arm: [-1.75, 0, -0.12], ell: [-1.95, 0, 0.72], bein: [0, 0, 0.03], ruecken: [0.12, 0, 0], kopf: [0.2, 0, 0] },
  streichelt: { arm: [-1.15, 0, -0.45], ell: [-0.35, 0, 0.1], bein: [0, 0, 0.05], ruecken: [0.18, 0, 0] },
  hockt: { huefteY: -0.24, arm: [-0.7, 0, -0.45], ell: [-0.7, 0, 0], bein: [-1.35, 0, 0.3], knie: [1.75, 0, 0], fuss: [-0.35, 0, 0], ruecken: [0.25, 0, 0] },
  zieht: { huefteY: -0.07, arm: [-1.4, 0, -0.12], ell: [-0.25, 0, 0.12], beinL: [-0.62, 0, 0.08], beinR: [0.12, 0, -0.08], knieL: [0.3, 0, 0], knieR: [0.35, 0, 0], ruecken: [-0.12, 0, 0] },
  schlaeft: { huefteY: -0.36, arm: [-0.5, 0, -0.6], ell: [-1.2, 0, 0.4], bein: [-1.35, 0, 0.25], knie: [0.5, 0, 0], kopf: [0.32, 0, 0.3], ruecken: [0.12, 0, 0] },
  rutscht: { huefteY: -0.2, arm: [-0.2, 0, 1.65], ell: [-0.1, 0, 0.3], bein: [-1.25, 0, 0.25], knie: [0.45, 0, 0], ruecken: [-0.15, 0, 0], kopf: [-0.1, 0, 0] },
  schwimmt: { arm: [-1.5, 0, -0.2], ell: [-0.4, 0, 0], bein: [0.05, 0, 0.1], knie: [0.15, 0, 0], fuss: [0.7, 0, 0], kopf: [-0.55, 0, 0], ruecken: [-0.1, 0, 0] },
  haengt: { arm: [0, 0, 1.9], ell: [0, 0, 0.2], bein: [-0.4, 0, 0.2], knie: [0.9, 0, 0] },
};
const RECHTS = { arm: 1, ell: 1, hand: 1, bein: 1, knie: 1, fuss: 1 };
const AUGE = new THREE.SphereGeometry(1, 20, 14), DUNKEL = new THREE.MeshStandardMaterial({ color: '#1c1012', roughness: 0.18 }), GLANZ = new THREE.MeshBasicMaterial({ color: '#ffffff' });

export class Figur {
  constructor(art) {
    const [modell, gel] = art === 'kind' ? [kindModell, KIND_GELENKE] : [affeModell, AFFE_GELENKE]; this.art = art;
    this.objekt = new THREE.Group(); this.k = {}; this.liste = []; const wo = {};
    for (const [n, e, p] of gel) { const b = new THREE.Bone(); b.name = n; wo[n] = p; const q = e ? wo[e] : [0, 0, 0]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); b.userData.ruhe = b.position.clone(); (e ? this.k[e] : this.objekt).add(b); this.k[n] = b; this.liste.push(b); }
    this.objekt.updateMatrixWorld(true);
    Figur.geo ??= {}; Figur.mat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
    this.netz = new THREE.SkinnedMesh((Figur.geo[art] ??= entpacken(modell)), Figur.mat); this.netz.bind(new THREE.Skeleton(this.liste)); this.netz.castShadow = true; this.netz.receiveShadow = true; this.netz.frustumCulled = false; this.objekt.add(this.netz);
    this.soll = {}; this.ist = {}; for (const [n] of gel) { this.soll[n] = [0, 0, 0]; this.ist[n] = [0, 0, 0]; }
    this.hy = 0; this.hyIst = 0; this.t = zufall(0, 9); this.tempo = 9; this.blinz = 2; this.reden = 0; this.mund = 0; this.froh = 0; this.gehen = 0; this.phase = 0; this.akt = null; this.blick = null; this.bx = 0; this.by = 0; this.sprung = 0;
    this._gesicht(); this.haltung('steht');
  }
  _gesicht() {
    const kind = this.art === 'kind', ko = this.k.kopf, o = kind ? [0, 0.84, 0] : [0, 0.68, 0.02];
    const setze = (m, x, y, z) => { m.position.set(x - o[0], y - o[1], z - o[2]); ko.add(m); return m; };
    this.augen = [1, -1].map((s) => { const g = new THREE.Group(); const a = new THREE.Mesh(AUGE, DUNKEL); a.scale.set(0.021, 0.029, 0.011); g.add(a); const h = new THREE.Mesh(AUGE, GLANZ); h.scale.setScalar(0.0075); h.position.set(-0.005, 0.011, 0.0085); g.add(h); const h2 = new THREE.Mesh(AUGE, GLANZ); h2.scale.setScalar(0.0038); h2.position.set(0.007, -0.009, 0.0095); g.add(h2); g.rotation.y = s * 0.36; return kind ? setze(g, s * 0.062, 0.99, 0.152) : setze(g, s * 0.054, 0.868, 0.166); });
    const mg = new THREE.Group(); this.mundG = kind ? setze(mg, 0, 0.915, 0.167) : setze(mg, 0, 0.79, 0.187);
    const strich = new THREE.MeshStandardMaterial({ color: '#7c2f2a', roughness: 0.6 });
    const bogen = new THREE.TorusGeometry(0.036, 0.0055, 6, 18, 2.0); bogen.rotateZ(-Math.PI / 2 - 1.0); this.laecheln = new THREE.Mesh(bogen, strich); this.laecheln.position.y = 0.022; mg.add(this.laecheln);
    this.offen = new THREE.Group(); const inn = new THREE.Mesh(AUGE, new THREE.MeshStandardMaterial({ color: '#7a1f28', roughness: 0.5 })); inn.scale.set(0.03, 0.026, 0.009); const zu = new THREE.Mesh(AUGE, new THREE.MeshStandardMaterial({ color: '#f0767a', roughness: 0.5 })); zu.scale.set(0.019, 0.0125, 0.008); zu.position.set(0, -0.012, 0.0035); this.offen.add(inn, zu); mg.add(this.offen);
    if (kind) { const br = new THREE.CapsuleGeometry(0.0055, 0.034, 3, 8); br.rotateZ(Math.PI / 2); this.brauen = [1, -1].map((s) => { const b = new THREE.Mesh(br, new THREE.MeshStandardMaterial({ color: '#4a2716' })); b.rotation.set(0, s * 0.38, s * -0.12); return setze(b, s * 0.066, 1.036, 0.146); }); }
  }
  haltung(name, tempo = 9) {
    if (this.name === name) return; this.name = name; this.tempo = tempo; const h = H[name];
    for (const n in this.soll) { const b = n.replace(/[LR]$/, ''), re = n.endsWith('R') && RECHTS[b]; const w = h[n] ?? h[b] ?? [0, 0, 0]; const s = re && !h[n] ? -1 : 1; const e = this.soll[n]; e[0] = w[0]; e[1] = w[1] * s; e[2] = w[2] * s; }
    this.hy = h.huefteY ?? 0;
  }
  wirf() { this.akt = { n: 'wurf', t: 0, d: 0.75 }; }
  huepf(n = 2) { this.akt = { n: 'huepf', t: 0, d: 0.42 * n, k: n }; }
  update(dt) {
    this.t += dt; const f = 1 - Math.exp(-this.tempo * dt), t = this.t;
    for (const n in this.ist) { const a = this.ist[n], b = this.soll[n]; for (let i = 0; i < 3; i++) a[i] += (b[i] - a[i]) * f; const j = this.k[n]; j.rotation.set(a[0], a[1], a[2]); }
    this.hyIst += (this.hy - this.hyIst) * f; const hu = this.k.huefte; hu.position.copy(hu.userData.ruhe); hu.position.y += this.hyIst;
    const at = Math.sin(t * 2.1), red = this.reden;
    this.k.brust.rotation.x += at * 0.018; this.k.brust.rotation.z += Math.sin(t * 0.9) * 0.02;
    this.k.armL.rotation.z += at * 0.02; this.k.armR.rotation.z -= at * 0.02;
    if (this.name === 'winkt') { this.k.ellR.rotation.z += Math.sin(t * 9) * 0.42; this.k.brust.rotation.z += Math.sin(t * 4.5) * 0.04; }
    if (this.name === 'jubelt') { hu.position.y += Math.abs(Math.sin(t * 7)) * 0.05; this.k.armL.rotation.z += Math.sin(t * 14) * 0.16; this.k.armR.rotation.z -= Math.sin(t * 14) * 0.16; }
    if (this.name === 'streichelt') { this.k.armL.rotation.x += Math.sin(t * 5) * 0.16; this.k.armR.rotation.x += Math.sin(t * 5 + 2) * 0.16; }
    if (this.name === 'rutscht') { this.k.armL.rotation.z += Math.sin(t * 17) * 0.15; this.k.armR.rotation.z += Math.sin(t * 16) * 0.15; }
    if (red > 0.02) { this.k.kopf.rotation.x += Math.sin(t * 6.3) * 0.05 * red; this.k.kopf.rotation.z += Math.sin(t * 3.1) * 0.05 * red; this.k.ellL.rotation.x -= (0.5 + 0.35 * Math.sin(t * 5.1)) * red * (this.name === 'steht' ? 1 : 0.2); this.k.ellR.rotation.x -= (0.35 + 0.35 * Math.sin(t * 4.3 + 1)) * red * (this.name === 'steht' ? 1 : 0.2); }
    if (this.name === 'schwimmt') { const s = this.schwimmt ?? 0, p = (this.phase += dt * mische(3, 5.2, s)), a = Math.sin(p), b = Math.max(0, Math.cos(p)); this.k.armL.rotation.z += (0.75 + 0.75 * a) * s; this.k.armR.rotation.z -= (0.75 + 0.75 * a) * s; this.k.ellL.rotation.x -= b * 0.9 * s; this.k.ellR.rotation.x -= b * 0.9 * s; const q = Math.sin(p * 2.6) * 0.42 * s; this.k.beinL.rotation.x += q; this.k.beinR.rotation.x -= q; this.k.knieL.rotation.x += Math.max(0, -q); this.k.knieR.rotation.x += Math.max(0, q); }
    if (this.gehen > 0.02) {
      this.phase += dt * 9.5; const s = Math.sin(this.phase), g = this.gehen;
      this.k.beinL.rotation.x += s * 0.62 * g; this.k.beinR.rotation.x -= s * 0.62 * g; this.k.knieL.rotation.x += Math.max(0, Math.cos(this.phase)) * 0.95 * g; this.k.knieR.rotation.x += Math.max(0, -Math.cos(this.phase)) * 0.95 * g;
      this.k.armL.rotation.x -= s * 0.55 * g; this.k.armR.rotation.x += s * 0.55 * g; hu.position.y += Math.abs(Math.cos(this.phase)) * 0.028 * g - 0.01; this.k.brust.rotation.y += s * 0.1 * g;
    }
    if (this.k.schwanz1) for (let i = 1; i <= 4; i++) { this.k['schwanz' + i].rotation.y += Math.sin(t * 2.4 - i * 0.8) * 0.18; this.k['schwanz' + i].rotation.x += Math.sin(t * 1.7 - i * 0.7) * 0.12; }
    if (this.akt) {
      const a = this.akt; a.t += dt; const q = a.t;
      if (a.n === 'wurf') { this.k.armR.rotation.x += kurve([0, 0, 0.22, 1.3, 0.36, -2.6, 0.5, -1.4, 0.75, 0], q); this.k.armR.rotation.z += kurve([0, 0, 0.22, -1.0, 0.36, -0.7, 0.75, 0], q); this.k.ellR.rotation.x += kurve([0, 0, 0.22, -1.2, 0.36, 0, 0.75, 0], q); this.k.brust.rotation.y += kurve([0, 0, 0.22, -0.45, 0.4, 0.5, 0.75, 0], q); this.k.brust.rotation.x += kurve([0, 0, 0.22, -0.15, 0.4, 0.25, 0.75, 0], q); }
      if (a.n === 'huepf') { const p = (q % 0.42) / 0.42; hu.position.y += 4 * p * (1 - p) * 0.24; const h = Math.sin(p * Math.PI); this.k.armL.rotation.z += h * 1.2; this.k.armR.rotation.z -= h * 1.2; this.k.beinL.rotation.x -= h * 0.4; this.k.beinR.rotation.x -= h * 0.4; this.k.knieL.rotation.x += h * 0.8; this.k.knieR.rotation.x += h * 0.8; }
      if (a.t >= a.d) this.akt = null;
    }
    // Blick
    if (this.blick && this.name !== 'schlaeft' && this.name !== 'augenzu') { const v = Figur.v ??= new THREE.Vector3(); this.k.brust.worldToLocal(v.copy(this.blick)); v.y -= 0.3; this.bx = naehern(this.bx, klemme(Math.atan2(v.x, Math.max(0.05, v.z) ), -1.15, 1.15), 6, dt); this.by = naehern(this.by, klemme(Math.atan2(v.y, Math.hypot(v.x, v.z)), -0.6, 0.75), 6, dt); } else { this.bx = naehern(this.bx, 0, 4, dt); this.by = naehern(this.by, 0, 4, dt); }
    this.k.kopf.rotation.y += this.bx * 0.85; this.k.kopf.rotation.x -= this.by * 0.8; this.k.brust.rotation.y += this.bx * 0.15;
    // Gesicht
    this.blinz -= dt; if (this.blinz < 0) this.blinz = zufall(1.8, 4.5); const zu = this.name === 'schlaeft' || this.name === 'augenzu' ? 1 : this.blinz < 0.12 ? 1 : 0;
    for (const a of this.augen) a.scale.y = naehern(a.scale.y, zu ? 0.12 : 1 - this.froh * 0.25, 40, dt);
    const z = Math.max(this.mund, red * (0.35 + 0.65 * Math.abs(Math.sin(t * 11.3) * Math.sin(t * 7.1 + 1)))) ; this.mundIst = naehern(this.mundIst ?? 0, z, 24, dt);
    this.offen.visible = this.mundIst > 0.06; this.laecheln.visible = !this.offen.visible; this.offen.scale.set(mische(0.75, 1.1, this.froh), 0.25 + this.mundIst * 0.95, 1);
    if (this.brauen) this.brauen.forEach((b) => (b.position.y = 1.036 - 0.84 + this.mundIst * 0.006 + this.froh * 0.004));
  }
}
