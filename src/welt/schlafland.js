import * as THREE from 'three';
import { std, tint } from './dinge.js';
import { farbig, kugel, augen, mund, netz as netz0 } from './riff.js';
import { schein } from './festland.js';
import { mische, weich } from '../mathe.js';
// Für die Nacht: Kuscheltiere (Füße bei y = 0, etwa 1 hoch, Blick nach +z), Laternen und Sternschnuppe
const C = (h) => new THREE.Color(h), STOFF = std({ vertexColors: true, roughness: 0.92 }), netz = (l) => { const m = netz0(l, STOFF); m.receiveShadow = true; return m; };
const naht = (r, x, y, z, f, b = 1.1, dx = 0, dy = 0) => farbig(new THREE.TorusGeometry(r, r * 0.07, 5, 16, b).rotateZ(Math.PI / 2 - b / 2).rotateX(dx).rotateY(dy).translate(x, y, z), f);
const TIERE = {
  baer() {
    const B = '#c98d55', H = '#f3d3a2', l = [kugel(0.27, 0, 0.3, 0, B, 1, 1.05, 0.92, 24), kugel(0.19, 0, 0.29, 0.11, H, 1, 1.05, 0.8, 18), kugel(0.27, 0, 0.71, 0.02, B, 1.06, 0.95, 0.95, 26), kugel(0.13, 0, 0.65, 0.23, H, 1.15, 0.85, 0.8, 16), kugel(0.05, 0, 0.71, 0.325, '#5b3a30', 1.25, 0.85, 0.8, 12), mund(0.045, 0.66, 0.33, '#5b3a30', 2.4), ...augen(0.05, 0.115, 0.78, 0.225, 0.3)];
    for (const s of [1, -1]) l.push(kugel(0.105, s * 0.215, 0.92, 0, B, 1, 1, 0.6, 14), kugel(0.065, s * 0.215, 0.92, 0.045, H, 1, 1, 0.5, 12), kugel(0.105, 0, 0, 0, B, 0.85, 1.6, 0.85, 14).rotateZ(s * 0.75).translate(s * 0.29, 0.38, 0.07), kugel(0.12, s * 0.17, 0.1, 0.19, B, 0.95, 0.95, 1.35, 16), kugel(0.075, s * 0.17, 0.1, 0.33, H, 1, 1.05, 0.4, 12), kugel(0.045, s * 0.2, 0.67, 0.21, '#ff9d8f', 1, 0.7, 0.4, 10));
    l.push(farbig(new THREE.TorusGeometry(0.17, 0.055, 9, 24).rotateX(Math.PI / 2 - 0.1).translate(0, 0.51, 0.02), '#e8483f'), farbig(new THREE.CapsuleGeometry(0.05, 0.16, 4, 10).scale(1, 1, 0.5).rotateZ(-0.25).translate(0.13, 0.37, 0.27), '#e8483f'), naht(0.07, 0, 0.24, 0.265, '#c99a62', 1.6)); return l;
  },
  hase() {
    const B = '#fff4ee', R = '#ffb3cb', l = [kugel(0.24, 0, 0.27, 0, B, 1, 1.08, 0.9, 24), kugel(0.15, 0, 0.27, 0.11, R, 1, 1.05, 0.8, 16), kugel(0.24, 0, 0.64, 0.02, B, 1.08, 0.96, 0.95, 26), kugel(0.085, 0.055, 0.585, 0.2, '#ffffff', 1, 0.8, 0.8, 14), kugel(0.085, -0.055, 0.585, 0.2, '#ffffff', 1, 0.8, 0.8, 14), kugel(0.036, 0, 0.635, 0.27, '#ff7f9f', 1.3, 0.85, 0.8, 10), ...augen(0.05, 0.115, 0.7, 0.2, 0.32), kugel(0.09, 0, 0.17, -0.25, '#ffffff', 1, 1, 1, 14)];
    const ohr = (s, k) => [kugel(0.085, 0, 0.2, 0, B, 0.85, 2.7, 0.55, 18), kugel(0.055, 0, 0.2, 0.03, R, 0.85, 2.9, 0.45, 14)].map((g) => g.rotateZ(-s * k).translate(s * 0.1, 0.83, 0)); l.push(...ohr(1, 0.16), ...ohr(-1, 0.55));
    for (const s of [1, -1]) l.push(kugel(0.08, 0, 0, 0, B, 0.85, 1.7, 0.85, 14).rotateZ(s * 0.6).translate(s * 0.25, 0.34, 0.08), kugel(0.1, s * 0.13, 0.085, 0.2, B, 0.9, 0.85, 1.6, 16), kugel(0.04, s * 0.18, 0.62, 0.19, '#ff9dba', 1, 0.7, 0.4, 10)); for (const s of [1, -1]) l.push(kugel(0.085, s * 0.09, 0.47, 0.2, '#58bdf5', 1.1, 0.75, 0.5, 12)); l.push(kugel(0.04, 0, 0.47, 0.23, '#3a93d0', 1, 1, 0.7, 10)); return l;
  },
  wal() {
    const B = C('#58a8ec'), U = C('#e9f6ff'), leib = new THREE.SphereGeometry(0.4, 40, 28).scale(0.98, 0.84, 1.08).translate(0, 0.35, 0), l = [tint(leib, (o, x, y, z, nx, ny) => o.copy(B).lerp(U, weich(0.3, 0.2, y + 0.06 * z)).multiplyScalar(0.8 + 0.2 * weich(-1, 0.1, ny))), ...augen(0.06, 0.2, 0.41, 0.345, 0.5), mund(0.075, 0.36, 0.41, '#3b5f86', 2.3)];
    for (const s of [1, -1]) l.push(kugel(0.15, 0, 0, 0, '#4a97de', 1.5, 0.35, 0.8, 16).rotateZ(-s * 0.55).translate(s * 0.45, 0.26, 0.02), kugel(0.17, 0, 0, 0, '#4a97de', 1.25, 0.35, 0.75, 16).rotateY(s * 0.6).rotateZ(s * 0.3).translate(s * 0.15, 0.68, -0.6), kugel(0.045, s * 0.285, 0.32, 0.29, '#ff9dba', 1, 0.7, 0.45, 10));
    l.push(farbig(new THREE.CylinderGeometry(0.09, 0.2, 0.42, 16).rotateX(-0.95).translate(0, 0.51, -0.45), '#58a8ec'), farbig(new THREE.CylinderGeometry(0.02, 0.028, 0.16, 8).translate(0, 0.74, 0.02), '#bfe8ff')); for (const s of [1, -1]) l.push(kugel(0.055, s * 0.07, 0.86, 0.02, '#bfe8ff', 1.1, 0.8, 0.8, 12)); l.push(kugel(0.06, 0, 0.83, 0.02, '#d8f2ff', 1, 1, 1, 12)); return l;
  },
};
export const KUSCHEL = Object.keys(TIERE);
export function kuscheltier(n) { const o = new THREE.Group(); o.add(netz(TIERE[n]())); o.userData.name = n; return o; }

export const LFARBEN = ['#ffc04a', '#ff7fb4', '#6fd0ff', '#9be36a', '#b991ff'];
/** Laterne am Stab, 1,55 hoch; an(farbe) lässt sie glimmen. Kein echtes Licht, nur Schein: das Tablet soll nicht rechnen */
export class Laterne {
  constructor(i) {
    const o = (this.objekt = new THREE.Group()), h = (this.haengt = new THREE.Group()), ku = new THREE.CatmullRomCurve3([[0, 0, 0], [0.02, 0.6, 0], [0, 1.2, 0], [0.06, 1.46, 0], [0.22, 1.54, 0], [0.36, 1.46, 0]].map((p) => new THREE.Vector3(...p))); o.add(netz([farbig(new THREE.TubeGeometry(ku, 40, 0.032, 9), '#b77a45'), kugel(0.042, 0.36, 1.46, 0, '#b77a45', 1, 1, 1, 10), ...[0, 1, 2, 3].map((k) => kugel(0.085, Math.sin(k * 1.7 + 0.4) * 0.1, 0.02, Math.cos(k * 1.7 + 0.4) * 0.1, ['#cfd8de', '#b9c6cf'][k % 2], 1.1, 0.7, 1, 10))]));
    this.stoff = std({ vertexColors: true, roughness: 0.6, emissive: '#000000' }); const rund = [(u) => 0.25 * Math.sin(Math.PI * mische(0.14, 0.86, u)) ** 0.7, (u) => 0.13 + 0.12 * Math.sin(Math.PI * u) ** 0.8, (u) => 0.17 + 0.09 * weich(1, 0, u)][i % 3], pk = Array.from({ length: 29 }, (_, k) => new THREE.Vector2(rund(k / 28) * (1 + 0.045 * Math.cos(k * 2.0)), -0.62 + 0.46 * (k / 28))), lampe = netz0([tint(new THREE.LatheGeometry(pk, 30), (c) => c.set('#fff7e6'))], this.stoff); lampe.castShadow = true;
    h.add(lampe, netz([farbig(new THREE.CylinderGeometry(0.105, 0.125, 0.05, 18).translate(0, -0.14, 0), '#7b4f35'), farbig(new THREE.CylinderGeometry(0.125, 0.105, 0.05, 18).translate(0, -0.64, 0), '#7b4f35'), farbig(new THREE.CylinderGeometry(0.009, 0.009, 0.13, 6).translate(0, -0.06, 0), '#7b4f35'), farbig(new THREE.ConeGeometry(0.05, 0.16, 10).rotateX(Math.PI).translate(0, -0.75, 0), '#ff8a5a')])); h.position.set(0.36, 1.44, 0); o.add(h); this.hof = schein('#ffffff', 1); this.hof.position.y = -0.4; h.add(this.hof); this.schimmer = schein('#ffffff', 1); this.schimmer.position.y = -0.4; h.add(this.schimmer); o.visible = false; this.weg();
  }
  weg() { this.da = this.ziel = this.an = this.soll = this.v = this.w = 0; this.fi = 0; this.objekt.visible = false; this.farbe = C(LFARBEN[0]); }
  licht(fi) { this.fi = fi % LFARBEN.length; this.farbe.set(LFARBEN[this.fi]); this.soll = 1; this.an = Math.max(this.an, 0.3) + 0.9; this.v += 3.4; }
  ort(o) { return this.hof.getWorldPosition(o); }
  update(dt, t, s, dunkel) {
    this.da += (this.ziel - this.da) * (1 - Math.exp(-7 * dt)); const o = this.objekt; o.visible = this.da > 0.02; if (!o.visible) return; o.scale.setScalar(s * this.da); this.an += (this.soll - this.an) * (1 - Math.exp(-4 * dt)); this.v += (-this.w * 26 - this.v * 1.9) * dt; this.w += this.v * dt; this.haengt.rotation.z = 0.06 * Math.sin(t * 1.3 + o.position.x) + this.w * 0.16; this.haengt.rotation.x = 0.04 * Math.sin(t * 1.7 + o.position.z);
    const f = this.an * (0.93 + 0.07 * Math.sin(t * 7 + o.position.x * 3) * Math.sin(t * 4.3)), m = this.stoff; m.color.set('#ffffff').lerp(this.farbe, 0.35 + 0.35 * Math.min(1, f)); m.emissive.copy(this.farbe).multiplyScalar(f * mische(0.55, 0.95, dunkel)); this.hof.visible = this.schimmer.visible = f > 0.02; this.hof.material.color.copy(this.farbe).multiplyScalar(f * mische(0.4, 0.75, dunkel)); this.hof.scale.setScalar(1.5 + 0.25 * f); this.schimmer.material.color.copy(this.farbe).multiplyScalar(f * mische(0.05, 0.3, dunkel)); this.schimmer.scale.setScalar(4.2);
  }
}
/** Sternschnuppe weit hinten am Himmel, quer durchs Bild */
export class Schnuppe {
  constructor(szene) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 226, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.7, 'rgba(255,236,170,.35)'); g.addColorStop(1, 'rgba(255,250,225,1)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 32); x.lineTo(226, 25); x.arc(226, 32, 7, -Math.PI / 2, Math.PI / 2); x.closePath(); x.fill(); const k = x.createRadialGradient(226, 32, 0, 226, 32, 29); k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(0.28, 'rgba(255,244,190,.6)'); k.addColorStop(1, 'rgba(255,240,180,0)'); x.fillStyle = k; x.fillRect(196, 0, 60, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.25).translate(-0.38, 0, 0), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); this.m.visible = false; this.m.renderOrder = 4; this.m.frustumCulled = false; szene.add(this.m); this.u = 1; this.p = new THREE.Vector3(); this.x = this.y = 0;
  }
  los(links) { this.u = 0; this.links = links; this.hoehe = Math.random() * 0.16; }
  weg() { this.u = 1; this.m.visible = false; }
  get da() { return this.u < 1; }
  update(dt, c) { if (this.u >= 1) { this.m.visible = false; return; } this.u = Math.min(1, this.u + dt / 1.9); const u = this.u, s = this.links ? -1 : 1, D = 120, h = D * Math.tan((c.fov * Math.PI) / 360); this.x = s * mische(1.05, 0.02, u); this.y = mische(0.95, 0.5, u) - this.hoehe - 0.06 * Math.sin(u * 3.14); this.m.visible = u < 1; this.m.quaternion.copy(c.quaternion); this.p.set(this.x * h * c.aspect, this.y * h, -D).applyQuaternion(c.quaternion).add(c.position); this.m.position.copy(this.p); this.m.rotateZ(s > 0 ? Math.PI + Math.atan2(0.45, 1.03 * c.aspect) : -Math.atan2(0.45, 1.03 * c.aspect)); this.m.scale.setScalar(h * 0.62 * weich(0, 0.2, u)); this.m.material.opacity = weich(0, 0.12, u) * weich(1, 0.72, u); }
}
