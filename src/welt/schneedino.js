import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { klemme, naehern, saatZufall, weich } from '../mathe.js';
import { rauschen } from '../dino/haut.js';
import { muetze, schal } from './huete.js';
// Schneekugeln und der Schnee-Dino. Maße in Einheiten U, Ursprung am Boden, z nach vorn
export const KUGELN = [[0, 0.70, 0, 0.80], [0, 1.60, 0.30, 0.60], [0, 2.32, 0.58, 0.48]];
let mat; const schneeMat = () => { if (mat) return mat; mat = new THREE.MeshStandardMaterial({ color: '#eef5ff', roughness: 0.9 }); mat.onBeforeCompile = (s) => { s.uniforms.uR = { value: rauschen() }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uR; varying vec3 vO;').replace('#include <color_fragment>', 'float sr=texture2D(uR,vO.xy*0.9+vO.z*0.4).r*0.6+texture2D(uR,vO.zy*2.1+vO.x).g*0.4; diffuseColor.rgb*=mix(vec3(0.80,0.87,0.98),vec3(1.0),smoothstep(0.32,0.6,sr));').replace('#include <opaque_fragment>', 'outgoingLight+=vec3(0.10,0.15,0.24)*pow(1.0-clamp(dot(normalize(vViewPosition),normal),0.0,1.0),2.2);\n#include <opaque_fragment>'); }; return mat; };
const z = saatZufall(12);
/** knubbelige Schneekugel */
function ballen(r, x = 0, y = 0, zz = 0, n = 5, sx = 1, sy = 1, sz = 1) { let g = new THREE.IcosahedronGeometry(1, n); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g); const p = g.attributes.position, s = z() * 9; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), w = r * (1 + 0.035 * Math.sin(a * 4.3 + s) * Math.sin(b * 3.9 + s * 2) + 0.03 * Math.sin(c * 5.1 + s) * Math.cos(a * 3.3 + s) + 0.012 * Math.sin(a * 13 + s) * Math.sin(b * 11) * Math.sin(c * 12 + s)); p.setXYZ(i, a * w * sx + x, b * w * sy + y, c * w * sz + zz); } g.computeVertexNormals(); return g; }
const netz = (g, m = schneeMat()) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
export const kugelNetz = () => netz(ballen(1, 0, 0, 0, 7));
export const wurfNetz = () => netz(ballen(1, 0, 0, 0, 2));
const kohle = new THREE.MeshStandardMaterial({ color: '#20242c', roughness: 0.35 }), orange = new THREE.MeshStandardMaterial({ color: '#ff8a2a', roughness: 0.6 }), gruen = new THREE.MeshStandardMaterial({ color: '#59b04a', roughness: 0.7 });
function moehreG(l, r) { const g = new THREE.LatheGeometry(Array.from({ length: 13 }, (_, i) => { const u = i / 12; return new THREE.Vector2(r * Math.pow(1 - u, 0.72) * (1 + 0.05 * Math.sin(u * 40)) * weich(-0.06, 0.05, u), u * l); }), 14); return g; }
export function moehre() { const o = new THREE.Group(); o.add(netz(moehreG(1, 0.2), orange)); const l = []; for (let i = 0; i < 4; i++) { const g = new THREE.CapsuleGeometry(0.035, 0.3, 3, 6); g.translate(0, -0.2, 0); g.rotateZ(0.5); g.rotateY(i * 1.57); l.push(g); } o.add(netz(mergeGeometries(l), gruen)); return o; }

export class SchneeDino {
  constructor() {
    const o = (this.objekt = new THREE.Group()), leib = (this.leib = new THREE.Group()), kopf = (this.kopf = new THREE.Group()), sw = (this.schwanz = new THREE.Group()); o.add(leib); leib.add(kopf, sw); const hk = KUGELN[2]; kopf.position.set(0, 1.98, 0.45); sw.position.set(0, 0.55, -0.5); this.teile = []; o.visible = false;
    const in_ = (eltern, m) => { const g = new THREE.Group(); g.add(...[m].flat()); eltern.add(g); this.teile.push({ g, z: 0, x: 0, v: 0 }); return g; }, k = (x, y, zz) => [x, y - kopf.position.y, zz - kopf.position.z];
    in_(leib, netz(ballen(KUGELN[0][3], ...KUGELN[0].slice(0, 3), 6))); in_(leib, netz(ballen(KUGELN[1][3], ...KUGELN[1].slice(0, 3), 6))); in_(kopf, netz(ballen(hk[3], ...k(...hk), 6)));
    // 3: Schwanz und Füße
    const f = []; for (const [x, zz] of [[0.46, 0.56], [-0.46, 0.56], [0.66, -0.22], [-0.66, -0.22]]) f.push(ballen(0.27, x, 0.17, zz, 4, 1, 0.85, 1.15)); in_(leib, netz(mergeGeometries(f))); const s = []; [[0.12, 0.0, -0.34, 0.44], [0.42, -0.10, -0.66, 0.33], [0.80, -0.12, -0.78, 0.25], [1.14, -0.02, -0.72, 0.18], [1.38, 0.14, -0.60, 0.12]].forEach(([x, y, q, r]) => s.push(ballen(r, x, y, q, 4))); const sg = in_(sw, netz(mergeGeometries(s)));
    // 5: Gesicht
    const sch = netz(ballen(0.31, ...k(0, 2.20, 1.05), 5, 1.12, 0.82, 1)); this.augen = [1, -1].map((q) => { const a = new THREE.Group(), e = netz(new THREE.SphereGeometry(0.092, 18, 14), kohle), h = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' })); e.scale.set(1, 1.2, 0.7); h.position.set(-0.03, 0.04, 0.055); a.add(e, h); a.position.set(...k(q * 0.215, 2.52, 0.985)); a.rotation.y = q * 0.35; return a; });
    const pu = []; for (const q of [1, -1]) { const g = new THREE.SphereGeometry(0.03, 8, 6); g.translate(...k(q * 0.11, 2.30, 1.335)); pu.push(g); } for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 1.5, g = new THREE.SphereGeometry(0.027, 8, 6); g.translate(...k(Math.sin(a) * 0.31, 2.075 + 0.075 * (a * a), 1.05 + Math.cos(a) * 0.30)); pu.push(g); } in_(kopf, [sch, ...this.augen, netz(mergeGeometries(pu), kohle)]);
    // 6: Möhren als Zacken den Rücken hinunter und als Horn
    const m = [], zack = (l, x, y, zz, rx, rz = 0) => { const g = moehreG(l, l * 0.3); g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, zz); return g; }; m.push(zack(0.46, 0, 2.08, -0.10, -0.75), zack(0.50, 0, 1.76, -0.26, -1.05), zack(0.50, 0, 1.36, -0.52, -0.75), zack(0.42, 0.05, 0.92, -0.78, -1.0)); const mg = in_(leib, netz(mergeGeometries(m), orange)); const hn = netz(zack(0.36, 0, 0, 0, 0.55), orange); hn.position.set(...k(0, 2.40, 1.27)); const hg = new THREE.Group(); hg.add(hn); kopf.add(hg); this.mit = { [this.teile.length - 1]: hg, 3: sg };
    void mg; this.teile.splice(4, 1); this.mit = { 3: sg, 5: hg }; // Schwanz gehört zu den Füßen, Horn zu den Zacken
    // 6: Mütze und Schal
    const mu = muetze('#e8483f', '#fff4dc'); mu.scale.setScalar(1.72); mu.position.set(...k(0, 2.66, 0.50)); mu.rotation.set(-0.22, 0, -0.1); in_(kopf, mu); const sl = schal(0.44, 0.115, '#e8483f', '#fff4dc'); sl.position.set(0, 2.0, 0.46); sl.rotation.x = 0.35; const shg = new THREE.Group(); shg.add(sl); leib.add(shg); this.mit[6] = shg;
    this.teile[4].g.traverse((m) => { if (m !== sch) m.castShadow = false; }); // Kleinteile im Gesicht brauchen keinen Schatten
    this.n = 0; this.t = 0; this.wink = 0; this.blinz = 2; this.taut = 0; this.wach = false; this.drehK = 0; this.nochmal();
  }
  /** Ausgangslage */
  nochmal() { this.n = 0; this.taut = 0; this.wach = false; this.wink = 0; for (const t of this.teile) { t.z = t.x = t.v = 0; } this.objekt.visible = false; }
  zeig(kugel) { if (this.n >= this.teile.length) return false; const t = this.teile[this.n++]; t.z = 1; t.x = kugel ? 1 : 0.4; t.v = kugel ? -2.6 : 6; this.objekt.visible = true; return true; }
  get fertig() { return this.n >= this.teile.length; }
  winke(d = 2.6) { this.wach = true; this.wink = d; this.wD = d; }
  update(dt, kam) {
    if (!this.objekt.visible) return; this.t += dt; this.teile.forEach((t, i) => { t.v += ((t.z - t.x) * 210 - t.v * 13) * dt; t.x += t.v * dt; const s = Math.max(0.0001, t.x); t.g.scale.setScalar(s); t.g.visible = t.z > 0; const m = this.mit[i]; if (m) { m.scale.setScalar(s); m.visible = t.z > 0; } });
    this.wink = Math.max(0, this.wink - dt); const w = this.wink > 0 ? weich(0, 0.3, this.wink) * weich(this.wD, this.wD - 0.25, this.wink) : 0, h = Math.abs(Math.sin(this.t * 7.5)) * w, T = this.taut, l = this.leib; l.position.y = h * 0.34; const st = 1 + (h - 0.45 * w) * 0.13; l.scale.set((1 / Math.sqrt(st)) * (1 + 0.55 * T), st * (1 - 0.94 * T), (1 / Math.sqrt(st)) * (1 + 0.55 * T)); l.rotation.z = Math.sin(this.t * 3.75) * 0.09 * w; this.schwanz.rotation.y = Math.sin(this.t * 11) * 0.3 * w + (this.wach ? 0.05 * Math.sin(this.t * 1.7) : 0);
    this.drehK = naehern(this.drehK, this.wach && kam ? klemme(Math.sin(this.t * 0.45) * 0.5, -0.35, 0.35) : 0, 3, dt); this.kopf.rotation.set(w * 0.12 * Math.sin(this.t * 15), this.drehK, Math.sin(this.t * 7.5 + 1) * 0.16 * w + (this.wach ? 0.04 * Math.sin(this.t * 0.9) : 0)); this.blinz -= dt; if (this.blinz < 0) this.blinz = 2 + Math.random() * 2.5; const zu = this.wach && this.blinz < 0.13; for (const a of this.augen) a.scale.y = naehern(a.scale.y, zu ? 0.1 : 1, 40, dt);
  }
}
