import * as THREE from 'three';
import { std, tint, zus, chili } from './dinge.js';
import { rauschen } from '../dino/haut.js';
import { weich, mische } from '../mathe.js';
// Zaubertopf, Löffel, Zutaten, Suppe und Seifenblasen. Der Topf steht bei y = 0, Rand bei y = 0,92
export const ZUTATEN = ['wolke', 'lolli', 'keks', 'stern', 'chili', 'tropfen', 'blume', 'feder', 'note', 'mais'];
/** sechs Zutaten liegen da, jede Suppe andere */
export const REIHEN = [['feder', 'lolli', 'blume', 'note', 'wolke', 'keks'], ['wolke', 'lolli', 'keks', 'stern', 'chili', 'tropfen'], ['mais', 'stern', 'feder', 'chili', 'note', 'tropfen'], ['mais', 'wolke', 'blume', 'keks', 'lolli', 'stern']];
export const SUPPE = { r: 0.63, voll: 0.76, leer: 0.4, rand: 0.92 };
export const ZFARBE = { wolke: ['#ffffff', '#dcecff'], lolli: ['#ff6fb5', '#ffd23c'], keks: ['#c98a4b', '#8a5428'], stern: ['#ffd23c', '#fff3a8'], chili: ['#ff4a30', '#ff9a3c'], tropfen: ['#3fb4f0', '#a5e4ff'], blume: ['#ff8fc4', '#8fe07a'], feder: ['#ff7a3c', '#ffd9a0'], note: ['#9a63ff', '#dcc4ff'], mais: ['#ffcf3a', '#fff3c4'] };
const C = (h) => new THREE.Color(h), farbig = (g, f, tief = 0.7) => { const c = C(f), d = c.clone().multiplyScalar(tief); return tint(g, (o, x, y, z, nx, ny) => o.copy(c).lerp(d, weich(0.3, -0.9, ny) * 0.8)); };
const BUNT = std({ vertexColors: true, roughness: 0.42 }), TOPF = std({ vertexColors: true, roughness: 0.34, side: THREE.DoubleSide });
const netz = (l, m = BUNT) => { const n = new THREE.Mesh(l.length > 1 ? zus(l) : l[0], m); n.castShadow = n.receiveShadow = true; return n; };
const kugel = (r, x, y, z, f, sx = 1, sy = 1, sz = 1, n = 20) => farbig(new THREE.SphereGeometry(r, n, Math.round(n * 0.7)).scale(sx, sy, sz).translate(x, y, z), f);
const sternForm = (a, b, d, rund) => { const f = new THREE.Shape(); for (let k = 0; k <= 10; k++) { const r = k & 1 ? b : a, w = (k / 10) * Math.PI * 2 + Math.PI / 2; k ? f.lineTo(Math.cos(w) * r, Math.sin(w) * r) : f.moveTo(Math.cos(w) * r, Math.sin(w) * r); } return new THREE.ExtrudeGeometry(f, { depth: d, bevelEnabled: true, bevelThickness: rund, bevelSize: rund, bevelSegments: 4, curveSegments: 2 }).translate(0, 0, -d / 2); };

export function topf() {
  const p = [[0.001, 0.1], [0.34, 0.1], [0.58, 0.2], [0.76, 0.4], [0.79, 0.55], [0.72, 0.74], [0.665, 0.84], [0.7, 0.88], [0.76, 0.9], [0.775, 0.93], [0.75, 0.955], [0.68, 0.95], [0.64, 0.9], [0.63, 0.82], [0.68, 0.7], [0.7, 0.5], [0.55, 0.28], [0.001, 0.2]].map(([x, y]) => new THREE.Vector2(x, y));
  const o = new THREE.Group(), g = tint(new THREE.LatheGeometry(p, 48), (c, x, y, z) => { const r = Math.hypot(x, z), rand = y > 0.865 && r > 0.67, innen = !rand && (r < 0.645 || y > 0.77) && y > 0.23 && r < 0.71 && !(y < 0.77 && r > 0.705); c.set(rand ? '#ffc44d' : '#6a4fb0'); if (!rand) c.multiplyScalar(mische(0.62, 1.08, weich(0.1, 0.75, y))); if (innen) c.multiplyScalar(0.8); }), l = [g];
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.52; l.push(kugel(0.13, Math.cos(a) * 0.46, 0.09, Math.sin(a) * 0.46, '#ffc44d', 1, 1.05, 1)); }
  for (const s of [-1, 1]) l.push(farbig(new THREE.TorusGeometry(0.13, 0.034, 10, 24).rotateY(Math.PI / 2).rotateX(0).translate(s * 0.02, 0, 0).rotateY(Math.PI / 2).translate(s * 0.86, 0.66, 0), '#ffc44d'));
  // goldene Sterne auf dem Bauch
  for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.35, gr = i % 2 ? 0.62 : 1, y = i % 2 ? 0.62 : 0.47, st = sternForm(0.105 * gr, 0.05 * gr, 0.02, 0.014); st.rotateZ(i); st.rotateX(i % 2 ? -0.28 : 0.12); st.translate(0, y, i % 2 ? 0.765 : 0.79); st.rotateY(a); l.push(farbig(st, '#ffd766')); }
  o.add(netz(l.map((q) => (q.index ? q.toNonIndexed() : q)), TOPF)); return o;
}
export function loeffel() { // Ursprung in der Kelle, Stiel nach oben
  const holz = (g) => tint(g, (o, x, y) => o.set('#e0b071').multiplyScalar(0.86 + 0.14 * Math.sin(y * 26 + Math.sin(x * 30)))); return netz([holz(new THREE.SphereGeometry(0.15, 22, 14).scale(1, 1.15, 0.5)), holz(new THREE.CapsuleGeometry(0.038, 1.05, 5, 12).translate(0, 0.62, 0)), farbig(new THREE.SphereGeometry(0.07, 16, 12).translate(0, 1.18, 0), '#ff6f61'), farbig(new THREE.TorusGeometry(0.046, 0.018, 8, 18).rotateX(Math.PI / 2).translate(0, 1.08, 0), '#ffc44d')], std({ vertexColors: true, roughness: 0.7 }));
}
/** Baumscheibe, auf der eine Zutat liegt */
export function scheibe() { return netz([tint(new THREE.CylinderGeometry(0.33, 0.35, 0.13, 30, 1).translate(0, 0.045, 0), (o, x, y, z, nx, ny) => o.set(ny > 0.5 ? '#f0d09a' : '#8a5f38')), ...[0.22, 0.12].map((r) => farbig(new THREE.TorusGeometry(r, 0.008, 4, 30).rotateX(Math.PI / 2).translate(0, 0.112, 0), '#c99a5e'))], std({ vertexColors: true, roughness: 0.9 })); }

const BAU = {
  wolke() { const l = [[0, 0, 0, 0.17], [-0.17, -0.035, 0.01, 0.125], [0.175, -0.03, 0, 0.13], [-0.075, 0.1, -0.02, 0.125], [0.085, 0.11, -0.01, 0.135], [0.02, -0.03, 0.09, 0.12]].map(([x, y, z, r]) => new THREE.SphereGeometry(r, 22, 16).translate(x, y, z)), g = tint(zus(l), (o, x, y, z, nx, ny) => o.set('#b9d6f5').lerp(C('#ffffff'), weich(-0.8, 0.35, ny))); return netz([g], std({ vertexColors: true, roughness: 1, emissive: '#cfe3ff', emissiveIntensity: 0.18 })); },
  lolli() { // Regenbogen-Schnecke am Stiel
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), F = ['#ff4f5e', '#ff9a3c', '#ffd93c', '#4fc96a', '#3fa7f0', '#a066e0'], b = x.createImageData(256, 256), R = F.map((f) => [1, 3, 5].map((i) => parseInt(f.slice(i, i + 2), 16))); for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const u = (i - 127.5) / 128, w = (j - 127.5) / 128, q = (Math.atan2(w, u) / 6.2832 + Math.hypot(u, w) * 1.55 + 2) * 6, k = Math.floor(q) % 6, f = q - Math.floor(q), h = f < 0.12 || f > 0.9 ? 0.55 : 0; for (let n = 0; n < 3; n++) b.data[4 * (j * 256 + i) + n] = mische(R[k][n], 255, h); b.data[4 * (j * 256 + i) + 3] = 255; } x.putImageData(b, 0, 0);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const g = new THREE.SphereGeometry(0.235, 40, 20).scale(1, 1, 0.3), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / 0.48, 0.5 + p.getY(i) / 0.48);
    const o = new THREE.Group(), m = new THREE.Mesh(g, std({ map: t, roughness: 0.18 })); m.position.y = 0.09; m.castShadow = true; o.add(m, netz([farbig(new THREE.CapsuleGeometry(0.02, 0.26, 4, 10).translate(0, -0.23, 0), '#ffffff')])); return o; },
  keks() { const l = [farbig(new THREE.SphereGeometry(0.24, 34, 18).scale(1, 1, 0.3), '#d99a55')], F = ['#ff4f5e', '#3fa7f0', '#4fc96a', '#ffd93c', '#a066e0', '#ff8ac0', '#ff9a3c']; for (let i = 0; i < 7; i++) { const a = i * 1.047, r = i === 6 ? 0 : 0.145; for (const s of [1, -1]) l.push(kugel(0.045, Math.cos(a) * r, Math.sin(a) * r, s * (i === 6 ? 0.066 : 0.055), F[(i + (s < 0 ? 3 : 0)) % 7], 1, 1, 0.6, 14)); } for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.075 + 0.13 * ((i * 0.37) % 1); l.push(kugel(0.013, Math.cos(a) * r, Math.sin(a) * r, 0.058 * Math.sqrt(1 - (r / 0.25) ** 2) + 0.012, '#8a5428', 1, 1, 0.7, 8)); } return netz(l, std({ vertexColors: true, roughness: 0.62 })); },
  stern() { return netz([farbig(sternForm(0.2, 0.105, 0.05, 0.05), '#ffd23c')], std({ vertexColors: true, roughness: 0.25, emissive: '#ffb400', emissiveIntensity: 0.35 })); },
  chili() { const o = chili(), a = new THREE.Group(); o.scale.setScalar(0.235); o.position.set(-0.01, -0.03, 0); a.add(o); return a; },
  blume() { const l = []; for (let i = 0; i < 6; i++) { const a = i * 1.047, g = new THREE.SphereGeometry(0.105, 18, 12).scale(1, 0.72, 0.42).translate(0.135, 0, 0); g.rotateZ(a); l.push(tint(g, (o, x, y) => o.set('#ff5fa8').lerp(C('#ffc4e2'), weich(0.06, 0.22, Math.hypot(x, y))))); } l.push(kugel(0.085, 0, 0, 0.02, '#ffd23c', 1, 1, 0.75), farbig(new THREE.CapsuleGeometry(0.02, 0.2, 4, 8).translate(0, -0.25, -0.02), '#5cb84a')); for (const s of [-1, 1]) l.push(farbig(new THREE.SphereGeometry(0.07, 14, 10).scale(1.25, 0.5, 0.3).rotateZ(s * 0.6).translate(s * 0.085, -0.27, -0.02), '#7ed25e')); const m = netz(l, std({ vertexColors: true, roughness: 0.5 })); m.position.y = 0.06; const o = new THREE.Group(); o.add(m); return o; },
  feder() { const p = []; for (let i = 0; i <= 90; i++) { const u = i / 90, a = u * 6.283 * 4; p.push(new THREE.Vector3(Math.cos(a) * 0.135, -0.17 + 0.34 * u, Math.sin(a) * 0.135)); } const l = [farbig(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 110, 0.03, 8), '#ff8a3c', 0.75)]; for (const y of [-0.2, 0.2]) l.push(farbig(new THREE.CylinderGeometry(0.185, 0.185, 0.055, 28).translate(0, y, 0), '#3fb4f0')); return netz(l, std({ vertexColors: true, roughness: 0.28, side: THREE.DoubleSide })); },
  mais() { // Kolben mit runden Körnern, unten in grünen Blättern
    const l = [kugel(0.105, 0, 0.02, 0, '#f0b322', 1, 2.35, 1, 18)]; for (let j = 0; j < 12; j++) { const y = -0.2 + j * 0.038, r = 0.108 * Math.sqrt(Math.max(0.05, 1 - ((y - 0.02) / 0.262) ** 2)), k = 11; for (let i = 0; i < k; i++) { const a = ((i + (j & 1) * 0.5) / k) * 6.2832; l.push(farbig(new THREE.SphereGeometry(0.031, 8, 6).scale(1, 0.78, 0.8).rotateY(Math.PI / 2 - a).translate(Math.cos(a) * r, y, Math.sin(a) * r), (i * 3 + j * 5) % 7 ? '#ffd23c' : '#ffe88a', 0.82)); } }
    for (const [a, h, n] of [[0.3, 0.34, 0.5], [2.4, 0.3, 0.62], [4.5, 0.32, 0.55]]) l.push(farbig(new THREE.SphereGeometry(0.115, 14, 12).scale(0.95, h / 0.115 * 0.62, 0.22).translate(0, 0.12, 0).rotateX(n).translate(0, -0.24, 0.05).rotateY(a), '#7fcb52', 0.6)); l.push(farbig(new THREE.CylinderGeometry(0.03, 0.035, 0.09, 10).translate(0, -0.28, 0), '#5aa63c')); const m = netz(l, std({ vertexColors: true, roughness: 0.36 })); m.rotation.z = -0.28; m.position.y = 0.03; const o = new THREE.Group(); o.add(m); return o; },
  note() { const f = '#8a4dff', l = [kugel(0.105, -0.12, -0.17, 0, f, 1.15, 0.85, 0.7), kugel(0.105, 0.15, -0.12, 0, f, 1.15, 0.85, 0.7)]; for (const [x, y] of [[-0.018, -0.17], [0.252, -0.12]]) l.push(farbig(new THREE.CapsuleGeometry(0.026, 0.34, 4, 10).translate(x, y + 0.18, 0), f)); l.push(farbig(new THREE.CapsuleGeometry(0.046, 0.27, 4, 10).scale(1, 1, 0.8).rotateZ(-1.388).translate(0.117, 0.21, 0), '#b18aff')); return netz(l, std({ vertexColors: true, roughness: 0.22, emissive: '#6a2fe0', emissiveIntensity: 0.25 })); },
  tropfen() { const p = []; for (let i = 0; i <= 26; i++) { const u = i / 26, w = u * Math.PI; p.push(new THREE.Vector2(0.18 * Math.sin(w) * Math.pow(Math.sin(w / 2 + 0.0), 0) * (u < 0.5 ? 1 : Math.pow(1 - (u - 0.5) * 2, 0.32)), -0.17 * Math.cos(w) + (u > 0.5 ? 0.17 * (u - 0.5) * 2 : 0))); } p[0].x = p[26].x = 0.0005; const g = tint(new THREE.LatheGeometry(p, 32), (o, x, y) => o.set('#1f8fe0').lerp(C('#9fe4ff'), weich(-0.15, 0.3, y))), o = new THREE.Group(); o.add(netz([g, kugel(0.03, -0.075, 0.035, 0.125, '#ffffff', 0.8, 1.5, 0.5, 12)], std({ vertexColors: true, roughness: 0.08, emissive: '#1c7fc4', emissiveIntensity: 0.3 }))); return o; },
};
/** Blümchen, die auf dem Dino wachsen: Mitte unten, Blüte zeigt nach oben */
export function bluemchen(n) { const l = []; for (let i = 0; i < 5; i++) l.push(farbig(new THREE.SphereGeometry(0.34, 9, 6).scale(1, 0.32, 0.72).translate(0.4, 0.42, 0).rotateY(i * 1.2566), '#ffffff', 0.86)); l.push(tint(new THREE.SphereGeometry(0.25, 10, 7).scale(1, 0.62, 1).translate(0, 0.47, 0), (o) => o.set('#ffe95c')), farbig(new THREE.CylinderGeometry(0.06, 0.09, 0.5, 6).translate(0, 0.18, 0), '#9be07a')); const m = new THREE.InstancedMesh(zus(l), std({ vertexColors: true, roughness: 0.6 }), n), f = ['#ffb3d6', '#ffffff', '#ffd9a0', '#c9b8ff', '#a9e4ff'], c = new THREE.Color(); for (let i = 0; i < n; i++) m.setColorAt(i, c.set(f[i % 5])); m.frustumCulled = false; m.castShadow = true; m.visible = false; return m; }
/** Zutat, Mitte im Ursprung, etwa 0,45 groß */
export const zutat = (art) => { const o = new THREE.Group(); o.add(BAU[art]()); return o; };

/** Suppe: runde Fläche, auf der Farbkleckse zu Schlieren werden. u.uMix 0 = getrennt … 1 = verrührt */
export function suppe() {
  const u = { t: { value: 0 }, uN: { value: rauschen() }, uBasis: { value: C('#86dcc0') }, uF: { value: [C('#fff'), C('#fff'), C('#fff')] }, uG: { value: new THREE.Vector3() }, uMix: { value: 0 }, uTw: { value: 0 }, uWi: { value: 0 }, uZ: { value: 0 }, uW: { value: 0 } };
  const m = new THREE.Mesh(new THREE.RingGeometry(0.0001, 1, 48, 14).rotateX(-Math.PI / 2), std({ roughness: 0.22 })); m.material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vO; uniform float t,uW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position.xz; float rr=length(vO); transformed.y+=(uW*0.07+0.006)*sin(rr*15.0-t*9.0)*(1.0-rr*rr)+0.05*uW*sin(vO.x*5.0+t*7.0);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vO; uniform sampler2D uN; uniform float t,uMix,uTw,uWi,uZ; uniform vec3 uBasis,uF[3],uG;').replace('#include <color_fragment>', `
      float r=length(vO), a=atan(vO.y,vO.x)+uTw+uWi*(1.0-r)*2.2; vec2 q=vec2(cos(a),sin(a))*r; float n=texture2D(uN,q*0.42+t*0.012).r, n2=texture2D(uN,q*0.95-t*0.02+0.4).g;
      vec3 c=uBasis, s3=vec3(0.0); float g3=0.0;
      for(int i=0;i<3;i++){ float w=(0.5+0.5*cos(a-float(i)*2.0944))*smoothstep(0.02,0.3,r)+0.25*(1.0-smoothstep(0.0,0.3,r)); w=smoothstep(0.5,0.62,w+(n-0.5)*0.85)*uG[i]; c=mix(c,uF[i],w*0.92); s3+=uF[i]*uG[i]; g3+=uG[i]; }
      vec3 ganz=mix(uBasis,s3/max(g3,0.001),0.72*min(g3,1.0)); c=mix(c,ganz,uMix*0.62); c*=0.88+0.24*n2;
      vec3 rb=0.5+0.5*cos(6.2832*(a*0.159*2.0+r*0.9-t*0.35+vec3(0.0,0.33,0.67))); c=mix(c,rb*0.9+0.1,uZ*0.42*smoothstep(0.35,0.6,n)); c+=vec3(1.0,0.95,0.75)*uZ*smoothstep(0.70,0.78,texture2D(uN,vO*1.9+vec2(t*0.05,-t*0.04)).b)*0.8;
      c=mix(c,vec3(1.0),0.4*smoothstep(0.86,0.97,r+(n2-0.5)*0.12)); diffuseColor.rgb=c;`).replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*uZ*0.35;\n#include <opaque_fragment>'); };
  m.receiveShadow = true; m.userData.u = u;
  const bl = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 7, 0, 6.2832, 0, 1.5), std({ color: '#ffffff', roughness: 0.12, transparent: true, opacity: 0.75 }), 9), o = new THREE.Object3D(), l = Array.from({ length: 9 }, () => ({ t: Math.random() * 2, d: 2, x: 0, z: 0, r: 0 })); bl.frustumCulled = false; m.add(bl);
  /** Blubberblasen; k = wie heftig (0…1), f = Farbe */
  m.userData.blasen = (dt, k, f, beimPlatzen) => { bl.material.color.lerp(f, 1 - Math.exp(-4 * dt)); l.forEach((q, i) => { q.t -= dt * (1 + 2.2 * k); if (q.t < 0) { if (q.r) beimPlatzen?.(q); q.t = q.d = 1.1 + Math.random() * 2; const w = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 0.8; q.x = Math.cos(w) * r; q.z = Math.sin(w) * r; q.r = i < 3 + 6 * k ? 0.05 + Math.random() * (0.05 + 0.06 * k) : 0; } const u = 1 - q.t / q.d, s = u < 0.93 ? Math.sin(Math.min(1, u * 1.15) * 1.57) : Math.max(0, (1 - u) * 14 - 0.2) * 1.12; o.position.set(q.x, 0, q.z); o.scale.setScalar(Math.max(1e-4, q.r * s)); o.updateMatrix(); bl.setMatrixAt(i, o.matrix); }); bl.instanceMatrix.needsUpdate = true; };
  return m;
}

/** Popcorn: fliegt, hüpft auf der Wiese und bleibt liegen; ein Netz für alle */
export class Popcorn {
  constructor(szene, n = 44) {
    const l = [[0, 0, 0, 0.6], [0.5, 0.18, 0.1, 0.46], [-0.46, 0.2, 0.16, 0.48], [0.06, 0.5, -0.1, 0.5], [0.1, 0.1, 0.52, 0.42], [-0.1, 0.12, -0.5, 0.44]].map(([x, y, z, r]) => new THREE.SphereGeometry(r, 9, 7).translate(x, y, z)), g = tint(zus(l), (o, x, y, z, nx, ny) => o.set('#ffe39a').lerp(C('#fffdf2'), weich(-0.55, 0.25, ny + y * 0.5)));
    this.l = Array.from({ length: n }, () => ({ z: null, p: new THREE.Vector3(), v: new THREE.Vector3(), von: new THREE.Vector3(), a: new THREE.Euler(), d: new THREE.Vector3(), r: 0, t: 0 })); this.o = new THREE.Object3D(); this.m = new THREE.InstancedMesh(g, std({ vertexColors: true, roughness: 0.8, emissive: '#fff0c0', emissiveIntensity: 0.14 }), n); this.m.castShadow = true; this.m.frustumCulled = this.m.visible = false; szene.add(this.m);
  }
  neu(p, v, r) { let q = this.l.find((x) => !x.z); if (!q) { q = this.l.reduce((a, b) => (b.z === 'liegt' && (a.z !== 'liegt' || b.t > a.t) ? b : a)); if (q.z !== 'liegt') return null; } q.z = 'fliegt'; q.p.copy(p); q.v.copy(v); q.r = r; q.t = 0; q.d.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(14); return q; }
  weg() { for (const q of this.l) q.z = null; this.m.visible = false; }
  /** g = Schwere, boden(x, z), maul = Ziel für angetippte, dauer = wie lange es liegen bleibt */
  update(dt, g, boden, maul, dauer, gefressen, auf) {
    let da = false; const o = this.o; this.l.forEach((q, i) => {
      let k = 0; if (q.z) { da = true; q.t += dt; k = q.z === 'fliegt' ? weich(0, 0.14, q.t) * mische(1.35, 1, weich(0, 0.3, q.t)) : 1; }
      if (q.z === 'fliegt') { q.v.y -= g * dt; q.p.addScaledVector(q.v, dt); q.a.x += q.d.x * dt; q.a.y += q.d.y * dt; q.a.z += q.d.z * dt; const h = boden(q.p.x, q.p.z) + q.r * 0.62; if (q.p.y < h) { q.p.y = h; if (q.v.y < -0.16 * g) { auf?.(q); q.v.y *= -0.42; q.v.x *= 0.62; q.v.z *= 0.62; q.d.multiplyScalar(0.6); } else { q.z = 'liegt'; q.t = 0; } } }
      else if (q.z === 'liegt') { k = 1 - weich(dauer, dauer + 0.5, q.t); if (q.t > dauer + 0.5) q.z = null; }
      else if (q.z === 'maul') { const u = Math.min(1, q.t / 0.5); q.p.lerpVectors(q.von, maul, u * u * (3 - 2 * u)); q.p.y += 4 * u * (1 - u) * q.r * 5; q.a.x += 9 * dt; k = 1 - 0.4 * u; if (u >= 1) { q.z = null; k = 0; gefressen?.(q); } }
      o.position.copy(q.p); o.rotation.copy(q.a); o.scale.setScalar(Math.max(1e-4, q.z ? q.r * k : 0)); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); });
    this.m.visible = da; this.m.instanceMatrix.needsUpdate = true; return da;
  }
}
/** schillernde Seifenblasen: ein Netz für alle */
export class Blasen {
  constructor(szene, n = 18, kraft = 1) {
    this.l = Array.from({ length: n }, () => ({ an: false, p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0, t: 0, d: 6, f: Math.random() * 6 })); this.o = new THREE.Object3D(); this.u = { t: { value: 0 }, kr: { value: kraft } };
    this.m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 16), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'varying vec3 vN,vV; varying float vH; void main(){ vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.0); vN=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal); vV=normalize(-p.xyz); vH=position.y+instanceMatrix[3].x; gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform float t,kr; varying vec3 vN,vV; varying float vH; void main(){ float f=1.0-max(dot(normalize(vN),normalize(vV)),0.0); vec3 c=0.62+0.38*cos(6.2832*(f*1.3+vH*0.35+t*0.12+vec3(0.0,0.33,0.67))); vec3 h=normalize(vec3(-0.5,0.65,0.6)); float g=smoothstep(0.93,0.98,dot(normalize(vN),h)); gl_FragColor=vec4(mix(c,vec3(1.0),max(g,0.25/kr)),min(1.0,(0.13+0.75*pow(f,2.2/kr))*kr+0.85*g));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }), n); this.m.frustumCulled = false; this.m.renderOrder = 4; this.m.visible = false; szene.add(this.m);
  }
  neu(p, v, r) { const q = this.l.find((x) => !x.an); if (!q) return; q.an = true; q.p.copy(p); q.v.copy(v); q.r = r; q.t = 0; q.d = 5 + Math.random() * 3; }
  get zahl() { let n = 0; for (const q of this.l) if (q.an) n++; return n; }
  weg() { for (const q of this.l) q.an = false; this.m.visible = false; }
  update(dt, auf, platzt) {
    this.u.t.value += dt; let da = false; this.l.forEach((q, i) => { const o = this.o; if (q.an) { da = true; q.t += dt; const z = Math.exp(-1.3 * dt); q.v.x = q.v.x * z + Math.sin(q.t * 1.7 + q.f) * 0.5 * q.r * dt; q.v.z *= z; q.v.y = auf + (q.v.y - auf) * z; q.p.addScaledVector(q.v, dt); if (q.t > q.d) { q.an = false; platzt?.(q); } } const s = q.an ? q.r * Math.min(1, q.t * 3.5) : 0, w = 0.06 * Math.sin(q.t * 6 + q.f); o.position.copy(q.p); o.scale.set(Math.max(1e-4, s * (1 + w)), Math.max(1e-4, s * (1 - w)), Math.max(1e-4, s * (1 + w))); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); }); this.m.visible = da; this.m.instanceMatrix.needsUpdate = true;
  }
}
