import * as THREE from 'three';
import modell from '../modelle/dino.js';
import { entpacken } from '../modelle/laden.js';
import { Zaehne } from './zaehne.js';
import { GELENKE, NR, KIEFER_AUF } from './skelett.js';
import { hautMaterial, faerben } from './haut.js';
import { augenMaterial } from './auge.js';
import { klemme, mische, weich, naehern, winkel, zufall, kurve } from '../mathe.js';

/** Körperbau je Größe: Baby, Pferd, Riese. Dazwischen wird stufenlos gemischt. */
const BAU = [
  { s: 0.47, kx: 0.98, ky: 0.94, kz: 0.84, hL: 0.42, hR: 0.94, ko: 1.46, bL: 0.6, bR: 0.92, sL: 0.56, sR: 0.86, au: 1.16, fu: 0.96 },
  { s: 1.02, kx: 1, ky: 1, kz: 0.97, hL: 0.92, hR: 1.0, ko: 1.12, bL: 0.95, bR: 1, sL: 0.95, sR: 1, au: 1.04, fu: 1 },
  { s: 1.8, kx: 1, ky: 1, kz: 1, hL: 1.36, hR: 1.06, ko: 0.96, bL: 1.14, bR: 1.1, sL: 1.25, sR: 1.08, au: 0.98, fu: 1.08 },
];
const BK = Object.keys(BAU[0]);
/** Maßstab je Größe */
export const MASSSTAB = BAU.map((b) => b.s);
/** Die Plätze rund um den Riesen sind für den Maßstab 2.75 ausgemessen, damit werden sie umgerechnet */
export const RF = MASSSTAB[2] / 2.75;

// Kanäle der Pose
export const K = { h: 0, nick: 1, roll: 2, gier: 3, n1: 4, n2: 5, n3: 6, n4: 7, hy: 8, kp: 9, ky: 10, kr: 11, mund: 12, lid: 13, froh: 14, sp: 15, sy: 16, frei: 17, vx: 18, vy: 19, vz: 20, hx: 21, hby: 22, hz: 23, quetsch: 24, schulter: 25, kb: 26 };
const NK = 27;
const pose = (o) => { const p = new Float32Array(NK); p[K.h] = 1; for (const k in o) p[K[k]] = o[k]; return p; };
export const POSEN = {
  steht: pose({}),
  liegt: pose({ h: 0, frei: 1, vx: 0.1, vy: -0.34, vz: 0.52, hx: 0.17, hby: -0.36, hz: 0.34, n1: 0.1, n2: 0.05, sp: 0.12, sy: 0.12 }),
  schlaeft: pose({ h: -0.02, frei: 1, vx: 0.08, vy: -0.34, vz: 0.5, hx: 0.18, hby: -0.36, hz: 0.34, n1: 0.95, n2: 0.62, n3: 0.22, n4: 0.0, hy: -0.62, kp: -0.08, kr: -0.1, lid: 1, sp: 0.05, sy: -0.42, kb: 1 }),
  ruecken: pose({ h: -0.06, frei: 1, roll: 2.55, vx: 0.1, vy: -0.52, vz: 0.26, hx: 0.12, hby: -0.55, hz: 0.12, n1: 0.75, n2: 0.35, n3: 0.1, n4: 0.0, kp: 0.0, kr: 1.05, ky: 0.35, mund: 0.6, froh: 1, sp: 0.25, sy: 0.2, kb: 1 }),
  schwimmt: pose({ h: 0.86, frei: 1, vx: 0.24, vy: -0.4, vz: 0.26, hx: 0.24, hby: -0.36, hz: -0.42, n1: 0.42, n2: 0.18, n3: -0.12, n4: -0.12, sp: 0.16, froh: 0.25 }),
  schnueffelt: pose({ n1: 0.95, n2: 0.6, n3: 0.12, n4: -0.1, kp: 0.35, schulter: 0.12, kb: 0.8 }),
  wacht: pose({ h: 0, frei: 1, vx: 0.12, vy: -0.34, vz: 0.56, hx: 0.17, hby: -0.36, hz: 0.34, n1: 0.8, n2: 0.62, n3: 0.28, n4: 0.0, kp: 0.02, sp: 0.06, sy: 0.25, kb: 1 }), // liegt lang, Kinn am Boden, und passt auf
  buckt: pose({ h: 0.42, n1: 1.0, n2: 0.62, n3: 0.2, n4: 0.0, kp: 0.1, nick: 0.13, frei: 0, kb: 1 }), // Hals als Treppe zum Aufsteigen
  schwebt: pose({ h: 1.0, frei: 1, vx: 0.07, vy: -0.6, vz: 0.24, hx: 0.1, hby: -0.6, hz: -0.2, n1: -0.05, kp: -0.12, froh: 0.55, mund: 0.35, sp: 0.35 }), // hängt wie ein Luftballon in der Luft
  geniesst: pose({ n1: 0.08, kp: -0.12, lid: 0.86, froh: 1, kr: 0.12 }),
  augenzu: pose({ lid: 1, froh: 0.5, kp: 0.12, n1: 0.08, h: 0.96 }), // „wenn ich dich nicht sehe, siehst du mich auch nicht“
  kopfheu: pose({ n1: 0.5, n2: 0.5, n3: 0.2, kp: 0.5, lid: 1, schulter: 0.14, nick: 0.1, sp: 0.55 }),
  streckt: pose({ h: 1.06, n1: -0.12, n2: -0.08, kp: -0.35, lid: 0.95, sp: 0.35, mund: 0.75 }),
};

/** Einmal-Bewegungen: Stützpunkte [Zeit, Wert, …], werden zur Pose addiert */
const AKTIONEN = {
  schnappen: { d: 0.62, mund: [0, 0.2, 0.2, 1.0, 0.33, 1.0, 0.41, 0, 0.62, 0], kp: [0, 0, 0.26, -0.3, 0.42, 0.16, 0.62, 0], n1: [0, 0, 0.3, 0.12, 0.62, 0], n4: [0, 0, 0.3, -0.2, 0.45, 0.12, 0.62, 0], h: [0, 0, 0.3, 0.05, 0.62, 0] },
  kauen: { d: 1.5, mund: [0, 0, 0.12, 0.34, 0.26, 0.04, 0.4, 0.34, 0.54, 0.04, 0.68, 0.34, 0.82, 0.04, 0.98, 0.3, 1.15, 0, 1.5, 0], kr: [0, 0, 0.25, 0.09, 0.55, -0.09, 0.85, 0.09, 1.2, 0, 1.5, 0], froh: [0, 0, 0.2, 1, 1.3, 1, 1.5, 0], kp: [0, 0, 1.1, 0, 1.25, -0.22, 1.5, 0], lid: [0, 0, 0.3, 0.25, 1.2, 0.25, 1.5, 0] },
  niesen: { d: 2.1, kp: [0, 0, 0.5, -0.25, 0.8, -0.2, 1.25, -0.62, 1.36, -0.64, 1.46, 0.5, 1.7, 0.25, 2.1, 0], n1: [0, 0, 1.25, -0.2, 1.36, -0.22, 1.46, 0.42, 2.1, 0], n4: [0, 0, 1.3, -0.25, 1.46, 0.2, 2.1, 0], mund: [0, 0, 0.45, 0.35, 0.8, 0.2, 1.3, 0.65, 1.42, 1.0, 1.62, 0.7, 2.1, 0], lid: [0, 0, 0.4, 0.6, 0.8, 0.4, 1.3, 1, 1.65, 1, 1.9, 0], h: [0, 0, 1.3, 0.05, 1.47, -0.14, 1.75, 0.04, 2.1, 0], nick: [0, 0, 1.3, -0.07, 1.47, 0.1, 2.1, 0], sp: [0, 0, 1.36, 0.1, 1.5, 0.5, 2.1, 0] },
  freuen: { d: 1.25, h: [0, 0, 0.14, -0.2, 0.32, 0.34, 0.5, -0.12, 0.62, -0.18, 0.8, 0.3, 0.98, -0.1, 1.25, 0], mund: [0, 0, 0.2, 0.8, 1.0, 0.7, 1.25, 0], froh: [0, 0, 0.15, 1, 1.1, 1, 1.25, 0], kp: [0, 0, 0.3, -0.35, 0.55, 0, 0.8, -0.3, 1.25, 0], roll: [0, 0, 0.32, 0.08, 0.8, -0.08, 1.25, 0], sp: [0, 0, 0.2, 0.4, 1, 0.4, 1.25, 0], quetsch: [0, 0, 0.14, -0.07, 0.32, 0.06, 0.55, -0.08, 0.8, 0.05, 1, -0.05, 1.25, 0] },
  stupsen: { d: 0.8, kp: [0, 0, 0.12, -0.3, 0.4, 0.08, 0.8, 0], ky: [0, 0, 0.12, 0.12, 0.35, -0.08, 0.8, 0], lid: [0, 0, 0.1, 1, 0.3, 1, 0.42, 0, 0.8, 0], mund: [0, 0, 0.3, 0.3, 0.8, 0] },
  kichern: { d: 1.5, mund: [0, 0, 0.12, 0.75, 1.2, 0.6, 1.5, 0], froh: [0, 0, 0.1, 1, 1.3, 1, 1.5, 0], lid: [0, 0, 0.12, 0.95, 1.2, 0.95, 1.42, 0, 1.5, 0], kr: [0, 0, 0.2, 0.2, 0.5, -0.18, 0.8, 0.18, 1.1, -0.12, 1.5, 0], roll: [0, 0, 0.15, 0.06, 0.3, -0.06, 0.45, 0.06, 0.6, -0.06, 0.75, 0.05, 0.9, -0.05, 1.05, 0.03, 1.5, 0], n1: [0, 0, 0.3, -0.12, 1.2, -0.08, 1.5, 0] },
  gaehnen: { d: 2.6, mund: [0, 0, 0.7, 0.7, 1.2, 1.0, 1.75, 1.0, 2.1, 0.1, 2.6, 0], kp: [0, 0, 1.2, -0.5, 1.75, -0.5, 2.3, 0.1, 2.6, 0], lid: [0, 0, 0.7, 0.7, 1.2, 1, 1.9, 1, 2.6, 0.35], n1: [0, 0, 1.2, -0.12, 2.3, 0.05, 2.6, 0] },
  bruellen: { d: 2.3, h: [0, 0, 0.35, -0.08, 0.7, 0.08, 1.7, 0.06, 2.3, 0], n1: [0, 0, 0.35, 0.2, 0.7, -0.2, 1.7, -0.2, 2.3, 0], n2: [0, 0, 0.35, 0.12, 0.7, -0.15, 1.7, -0.15, 2.3, 0], kp: [0, 0, 0.35, 0.3, 0.7, -0.5, 1.7, -0.45, 2.3, 0], mund: [0, 0, 0.35, 0.1, 0.65, 1, 1.7, 1, 2.0, 0, 2.3, 0], lid: [0, 0, 0.55, 0.95, 1.7, 0.95, 1.95, 0, 2.3, 0], froh: [0, 0, 0.55, 0.8, 1.9, 0.8, 2.3, 0], sp: [0, 0, 0.7, 0.3, 1.7, 0.3, 2.3, 0], nick: [0, 0, 0.7, -0.07, 1.7, -0.06, 2.3, 0] },
  staunen: { d: 1.4, kp: [0, 0, 0.2, -0.28, 1.0, -0.2, 1.4, 0], mund: [0, 0, 0.2, 0.42, 1.0, 0.36, 1.4, 0], h: [0, 0, 0.2, 0.05, 1.4, 0], n1: [0, 0, 0.2, -0.15, 1.4, 0], lid: [0, 0, 0.1, -0.3, 1.1, -0.3, 1.4, 0] },
  nicken: { d: 1.1, kp: [0, 0, 0.18, 0.3, 0.4, -0.1, 0.62, 0.28, 0.85, -0.05, 1.1, 0], froh: [0, 0, 0.1, 0.8, 1, 0.8, 1.1, 0] },
  schuetteln: { d: 2.4 }, // Welle, siehe unten
  koepfen: { d: 0.75, kp: [0, 0, 0.16, -0.4, 0.3, 0.3, 0.45, 0.18, 0.75, 0], n1: [0, 0, 0.16, -0.12, 0.3, 0.12, 0.75, 0], h: [0, 0, 0.12, -0.1, 0.28, 0.16, 0.75, 0], lid: [0, 0, 0.2, 0, 0.28, 1, 0.38, 1, 0.5, 0, 0.75, 0], froh: [0, 0, 0.3, 1, 0.65, 1, 0.75, 0] },
  ruelpsen: { d: 1.5, kp: [0, 0, 0.3, 0.22, 0.45, -0.3, 1.0, -0.26, 1.5, 0], n1: [0, 0, 0.3, 0.1, 0.45, -0.1, 1.5, 0], mund: [0, 0, 0.32, 0.05, 0.45, 0.95, 0.95, 0.85, 1.1, 0.1, 1.5, 0], lid: [0, 0, 0.3, 0.7, 0.95, 0.6, 1.2, -0.3, 1.5, 0], quetsch: [0, 0, 0.3, -0.06, 0.48, 0.05, 0.8, 0, 1.5, 0] },
  blinzeln: { d: 0.2, lid: [0, 0, 0.07, 1, 0.11, 1, 0.2, 0] },
  schluck: { d: 0.9 },
};
for (const a of Object.values(AKTIONEN)) a.spuren = Object.keys(a).filter((k) => k in K).map((k) => [K[k], a[k]]);

const e1 = new THREE.Euler(), KETTE = ['huefte', 'ruecken', 'brust', 'hals1', 'hals2', 'hals3', 'hals4'].map((n) => NR[n]);
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), m1 = new THREE.Matrix4();
const X = new THREE.Vector3(1, 0, 0), UNTEN = new THREE.Vector3(0, -1, 0);
const BEINE = [['hl', 0], ['vl', 0.25], ['hr', 0.5], ['vr', 0.75]];
const AUGW = 0.46; // so weit schauen die Augen nach außen
const KUGELN = [ // Tastkörper für Berührungen: [Gelenk, Versatz, Radius, Teil]
  ['kopf', [0, 0.17, 0.12], 0.32, 'kopf'], ['kopf', [0, 0.1, 0.45], 0.24, 'nase'], ['kiefer', [0, -0.1, 0.18], 0.2, 'kinn'],
  ['hals3', [0, 0.1, 0.03], 0.22, 'hals'], ['hals2', [0, 0.12, 0.08], 0.24, 'hals'], ['hals1', [0, 0.1, 0.1], 0.32, 'bauch'],
  ['brust', [0, -0.08, 0.02], 0.46, 'bauch'], ['ruecken', [0, -0.1, 0.05], 0.5, 'bauch'], ['huefte', [0, -0.02, 0.0], 0.48, 'bauch'],
  ['schwanz1', [0, 0, -0.1], 0.3, 'schwanz'], ['schwanz2', [0, 0, -0.18], 0.22, 'schwanz'], ['schwanz3', [0, 0, -0.18], 0.17, 'schwanz'], ['schwanz5', [0, 0, -0.1], 0.18, 'schwanz'],
  ...['vl', 'vr', 'hl', 'hr'].flatMap((b) => [[b + 'Knie', [0, -0.05, 0], 0.2, 'bein'], [b + 'Fuss', [0, -0.04, 0.04], 0.23, 'fuss']]),
];

export class Dino {
  constructor() {
    this.wurzel = new THREE.Group(); this.wurzel.name = 'dino';
    this.gelenk = []; this.blatt = []; this.seg = [];
    for (const [name, eltern, p, e] of GELENKE) {
      const j = new THREE.Object3D(); j.name = name; j.rotation.order = 'YXZ';
      const b = new THREE.Bone(); b.name = 'haut_' + name;
      const dir = v1.set(0, e[1] - p[1], e[2] - p[2]); this.seg.push(dir.length()); dir.normalize();
      b.quaternion.setFromUnitVectors(v2.set(0, 1, 0), dir);
      j.add(b); const el = eltern ? GELENKE[NR[eltern]][2] : [0, 0, 0];
      j.userData.ruhe = new THREE.Vector3(p[0] - el[0], p[1] - el[1], p[2] - el[2]); j.position.copy(j.userData.ruhe);
      (eltern ? this.gelenk[NR[eltern]] : this.wurzel).add(j); this.gelenk.push(j); this.blatt.push(b);
    }
    this.wurzel.updateMatrixWorld(true);
    const NP = modell.punkte.length; this.NP = NP;
    this.pflege = new Float32Array(NP * 2); // Matsch, Nässe je Pflegepunkt
    this.pflegeB = new Uint8Array(NP * 4);
    this.pflegeTex = new THREE.DataTexture(this.pflegeB, NP, 1); this.pflegeTex.needsUpdate = true;
    this.material = hautMaterial(this.pflegeTex);
    this.netz = new THREE.SkinnedMesh((Dino.geo ??= entpacken(modell)), this.material);
    this.netz.bind(new THREE.Skeleton(this.blatt), new THREE.Matrix4());
    this.netz.castShadow = this.netz.receiveShadow = true; this.netz.frustumCulled = false;
    this.netz.bindMode = THREE.DetachedBindMode; this.netz.matrixAutoUpdate = this.netz.matrixWorldAutoUpdate = false; this.objekt = new THREE.Group(); this.objekt.add(this.wurzel, this.netz); // Netz liegt im Weltraum, die Knochen bringen Ort und Größe mit
    this.ruhePunkte = modell.punkte;
    this._augen(); this.zaehne = new Zaehne(this, this.blatt[NR.kopf], this.blatt[NR.kiefer]);
    this.sitz = new THREE.Object3D(); this.sitz.position.set(0, 0.4, 0.05); this.g('brust').add(this.sitz);
    this.kugeln = KUGELN.map(([g, o, r, teil]) => ({ b: this.blatt[NR[g]], g: this.gelenk[NR[g]], o: new THREE.Vector3(...o), r, teil, w: new THREE.Vector3(), wr: 0, kopf: g === 'kopf' || g === 'kiefer' }));

    // Bewegungszustand
    this.p = Float32Array.from(POSEN.steht); this.ziel = POSEN.steht; this.a = new Float32Array(NK); this.o = new Float32Array(NK); this.posTempo = 5;
    this.laeuft = []; this.t = 0; this.groesse = 0; this.bau = { ...BAU[0] };
    this.pos = new THREE.Vector3(); this.gier = 0; this.gierV = 0; this.v = 0; this.phase = 0; this.gang = 0; this.boden = () => 0; this.neigung = 0; this.neigungR = 0; this.hoeheG = 0;
    this.fuss = BEINE.map(([n, ph]) => ({ n, ph, vorn: n[0] === 'v', l: n[1] === 'l' ? 1 : -1, p: new THREE.Vector3(), von: new THREE.Vector3(), ziel: new THREE.Vector3(), t: 1, gier: 0 }));
    const f = (n) => Array.from({ length: n }, () => ({ x: 0, v: 0 }));
    this.federSY = f(6); this.federSP = f(6); this.federN = f(4); this.federHY = f(5); this.yFeder = { x: 0, v: 0 };
    this.blick = new THREE.Vector3(0, 1, 5); this.blickW = 0; this.blickZiel = 0; this.bY = 0; this.bE = 0; this.aY = 0; this.aE = 0; this.lidV = 0; this.blinz = 2; this.sakkade = new THREE.Vector2(); this.sakT = 1;
    this.mundHalt = 0; this.backen = 0; this.kbP = 0; this.wedeln = 0.35; this.atemT = 1; this.zappeln = 0; this.buddelt = 0; this.schlingern = 0; this.beinH = 0;
    this.beiSchritt = null; this.wach = 1; this.kopfZielY = null; // Höhe, auf die der Kopf gebracht wird (Baumkronen)
    this.setzeGroesse(0); this.setzePosition(0, 0, 0);
  }
  g(n) { return this.gelenk[NR[n]]; }
  farbe(f, m) { faerben(this.material.userData.u, f, m); }

  _augen() {
    const kopf = this.blatt[NR.kopf], halter = new THREE.Group(); // Kopfblatt ist gedreht (Y = vorne) → zurückdrehen
    halter.quaternion.copy(kopf.quaternion).invert(); kopf.add(halter); this.kopfHalter = halter;
    const kp = GELENKE[NR.kopf][2]; this.augen = []; this.lider = [];
    const kugel = new THREE.SphereGeometry(1, 40, 28), haube = new THREE.SphereGeometry(1, 36, 18, 0, Math.PI * 2, 0, 1.66);
    this.lidMat = new THREE.MeshStandardMaterial({ roughness: 0.62, side: THREE.DoubleSide });
    const u = this.material.userData.u; this.lidMatsch = { value: 0 };
    this.lidMat.onBeforeCompile = (s) => { s.uniforms.uK = u.uKoerper; s.uniforms.uR = u.uRuecken; s.uniforms.uGlut = u.uGlut; s.uniforms.uM = this.lidMatsch; s.uniforms.uBunt = u.uBunt; s.uniforms.uBuntT = u.uBuntT;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uK,uR; uniform float uGlut,uM,uBunt,uBuntT;').replace('#include <color_fragment>', 'diffuseColor.rgb = mix(mix(mix(uK,uR,0.32),0.55+0.45*cos(6.2832*(0.07+uBuntT+vec3(0.0,0.33,0.67))),uBunt),vec3(0.235,0.12,0.05),uM*0.92);').replace('#include <opaque_fragment>', ' outgoingLight = mix(outgoingLight, vec3(1.0,0.93,0.66), uGlut*0.5);\n#include <opaque_fragment>'); };
    for (const s of [1, -1]) {
      const a = new THREE.Group(); a.position.set(s * 0.186 - kp[0], 2.63 - kp[1], 1.545 - kp[2]); a.rotation.set(-0.1, s * AUGW, 0); a.scale.set(0.125, 0.148, 0.108);
      const m = new THREE.Mesh(kugel, augenMaterial()); a.add(m);
      const o = new THREE.Mesh(haube, this.lidMat), un = new THREE.Mesh(haube, this.lidMat); o.scale.setScalar(1.075); un.scale.setScalar(1.06);
      o.rotation.order = un.rotation.order = 'YZX'; a.add(o, un); const wim = new THREE.Mesh(this.wimper ??= new THREE.TorusGeometry(0.996, 0.03, 6, 40, 2.5).rotateX(Math.PI / 2).rotateY(-Math.PI / 2 + 1.25), new THREE.MeshStandardMaterial({ color: '#2b1c22', roughness: 0.7 })); wim.position.y = -0.089; o.add(wim); halter.add(a);
      this.augen.push({ g: a, m, o, un, s, basis: a.scale.clone() }); this.lider.push(o);
    }
  }

  setzeGroesse(g) {
    this.groesse = g; const i = Math.min(1, Math.floor(g)), t = g - i, B = this.bau;
    for (const k of BK) B[k] = k === 's' ? Math.exp(mische(Math.log(BAU[i].s), Math.log(BAU[i + 1].s), t)) : mische(BAU[i][k], BAU[i + 1][k], t);
    B.s *= this.extra ?? 1; this.wurzel.scale.setScalar(B.s); this.tempo = Math.pow(B.s, -0.42);
    GELENKE.forEach(([n, el], i) => {
      const j = this.gelenk[i], r = j.userData.ruhe, b = this.blatt[i];
      if (/^(huefte|ruecken|brust)$/.test(n)) { j.position.set(0, r.y * B.ky, r.z * B.kz); b.scale.set(B.kx, B.kz, B.ky); }
      else if (n === 'hals1') { j.position.set(0, r.y * B.ky, r.z * B.kz); b.scale.set(B.hR, (B.hL + 1) / 2, B.hR); }
      else if (/^hals/.test(n)) { j.position.copy(r).multiplyScalar(n === 'hals2' ? (B.hL + 1) / 2 : B.hL); b.scale.set(B.hR, B.hL, B.hR); }
      else if (n === 'kopf') { j.position.copy(r).multiplyScalar(B.hL); b.scale.setScalar(B.ko); }
      else if (n === 'kiefer') { j.position.copy(r).multiplyScalar(B.ko); b.scale.setScalar(B.ko); }
      else if (n === 'schwanz1') { j.position.set(0, r.y * B.ky, r.z * B.kz); b.scale.set(B.sR, B.sL, B.sR); }
      else if (/^schwanz/.test(n)) { j.position.copy(r).multiplyScalar(B.sL); b.scale.set(B.sR, B.sL, B.sR); }
      else if (/Huefte$/.test(n)) { j.position.set(r.x * B.kx, r.y * B.ky, r.z * B.kz); b.scale.set(B.bR, B.bL, B.bR); }
      else if (/Knie$/.test(n)) { j.position.copy(r).multiplyScalar(B.bL); b.scale.set(B.bR, B.bL, B.bR); }
      else { j.position.copy(r).multiplyScalar(B.bL); b.scale.setScalar(B.fu); }
    });
    for (const a of this.augen) a.g.scale.copy(a.basis).multiplyScalar(B.au);
    const fh = 0.13 * B.fu; this.fussH = fh;
    this.steh = fh + (0.88 - 0.13) * B.bL * 0.985 + (1.02 - 0.88) * B.ky; // Hüfthöhe im Stand
    this.lieg = 0.505 * B.ky;
    this.feder0 = true;
    for (const f of this.fuss) this._neutral(f, f.p);
  }
  setzePosition(x, z, gier = this.gier) { this.pos.set(x, this.boden(x, z), z); this.gier = gier; this.hoeheG = this.pos.y; for (const f of this.fuss) { this._neutral(f, f.p); f.t = 1; } this.feder0 = true; }
  _neutral(f, out, vor = 0) {
    const B = this.bau, s = B.s, x = f.l * (f.vorn ? 0.3 : 0.33) * B.kx * 1.02, z = (f.vorn ? 0.45 : -0.45) * B.kz + vor, c = Math.cos(this.gier), si = Math.sin(this.gier);
    out.set(this.pos.x + (x * c + z * si) * s, 0, this.pos.z + (-x * si + z * c) * s); out.y = this.boden(out.x, out.z); return out;
  }

  /** Pose wechseln, tempo = wie schnell (1/s) */
  haltung(name, tempo = 4) { this.ziel = POSEN[name]; this.haltungName = name; this.posTempo = tempo; }
  /** Einmal-Bewegung starten */
  tu(name, { staerke = 1, tempo = 1 } = {}) { const d = AKTIONEN[name]; const i = this.laeuft.findIndex((l) => l.name === name); if (i >= 0) this.laeuft.splice(i, 1); this.laeuft.push({ name, d, t: 0, s: staerke, tempo }); return d.d / (tempo * this._at()); }
  tut(name) { return this.laeuft.some((l) => l.name === name); }
  dauer(name) { return AKTIONEN[name].d / this._at(); }
  _at() { return mische(1, this.tempo, 0.55); }
  schau(p, w = 1) { if (p) this.blick.copy(p); this.blickZiel = w; }

  update(dt) {
    this.t += dt; const B = this.bau, s = B.s, T = this.tempo, p = this.p, o = this.o;
    // Pose sanft annähern
    const kf = 1 - Math.exp(-this.posTempo * dt);
    for (let i = 0; i < NK; i++) { p[i] += (this.ziel[i] - p[i]) * kf; o[i] = p[i]; }
    // Einmal-Bewegungen
    let welle = 0, welleT = 0, schluck = -1;
    for (let i = this.laeuft.length - 1; i >= 0; i--) {
      const l = this.laeuft[i]; l.t += dt * l.tempo * this._at();
      if (l.t >= l.d.d) { this.laeuft.splice(i, 1); continue; }
      for (const [k, sp] of l.d.spuren) o[k] += kurve(sp, l.t) * l.s;
      if (l.name === 'schuetteln') { welle = weich(0, 0.25, l.t) * weich(2.4, 1.7, l.t); welleT = l.t; }
      if (l.name === 'schluck') schluck = l.t / l.d.d;
    }
    // Atmen
    const atem = Math.sin(this.t * 1.7 * mische(1, T, 0.7) * this.atemT);
    // Gang
    const vL = this.v / s, gangZ = klemme(Math.abs(vL) / 0.55); this.gang = naehern(this.gang, Math.max(gangZ, Math.min(1, Math.abs(this.gierV) * 0.8)), 6, dt);
    this._gehen(dt, vL);
    const w2 = this.phase * Math.PI * 2, tr = 1 - klemme(this.groesse); // Baby hopst mehr
    const bob = (Math.cos(w2 * 2) * mische(0.022, 0.05, tr)) * this.gang;
    // Körper
    const h = o[K.h] + this.yFeder.x;
    const hue = this.g('huefte'); this.hipY = mische(this.lieg, this.steh, h) + bob + (h > 0.5 ? atem * 0.006 : 0);
    hue.position.y = this.hipY + (this.hoeheG - this.pos.y) / s;
    const wr = welle * Math.sin(welleT * 31), za = this.zappeln;
    hue.rotation.set(o[K.nick] + this.neigung + Math.sin(w2 * 2 + 0.6) * 0.018 * this.gang, o[K.gier] + Math.sin(w2) * 0.03 * this.gang, o[K.roll] + this.neigungR + Math.sin(w2 + 0.5) * mische(0.035, 0.075, tr) * this.gang + wr * 0.17 + za * Math.sin(this.t * 13) * 0.09);
    this.g('ruecken').rotation.set(0, Math.sin(w2 + 0.6) * 0.03 * this.gang + klemme(this.gierV * 0.08, -0.12, 0.12), welle * Math.sin(welleT * 31 - 0.5) * 0.15);
    this.g('brust').rotation.set(o[K.schulter], klemme(this.gierV * 0.1, -0.15, 0.15), welle * Math.sin(welleT * 31 - 0.9) * 0.15);
    const bs = 1 + atem * 0.014 + o[K.quetsch] * 0, qy = 1 + o[K.quetsch], qx = 1 / Math.sqrt(Math.max(0.6, qy));
    for (const n of [0, 1, 2]) { const b = this.blatt[n], a = n === 1 ? 1.5 : 1; b.scale.set(B.kx * (1 + (bs - 1) * a) * qx, B.kz, B.ky * (1 + (bs - 1) * a) * qy); }

    // Blick: Ziel in Körper-Koordinaten
    this.blickW = naehern(this.blickW, this.blickZiel * (1 - weich(0.55, 0.95, o[K.lid])), 5, dt);
    const c = Math.cos(this.gier), si = Math.sin(this.gier), hz = (0.95 * B.kz) * s, hx = this.pos.x + si * hz, hzz = this.pos.z + c * hz;
    const bl = this.traeger ? this.traeger.worldToLocal((this.blickL ??= new THREE.Vector3()).copy(this.blick)) : this.blick, kopfY = this.kopfWelt && !this.traeger ? this.kopfWelt.y : this.pos.y + s * 2; // sitzt er auf einem Fahrzeug, zählt dessen Raum
    let dx = bl.x - hx, dz = bl.z - hzz; const lx = dx * c - dz * si, lz = dx * si + dz * c;
    let yaw = Math.atan2(lx, lz); const el = Math.atan2(bl.y - kopfY, Math.hypot(lx, lz) + 0.35 * s);
    if (lz < 0 && Math.abs(yaw) > 2.5) yaw = Math.sign(yaw) * 2.5;
    const tf = 5.5 * mische(1, T, 0.6);
    this.bY = naehern(this.bY, klemme(yaw, -1.75, 1.75) * this.blickW, tf, dt); this.bE = naehern(this.bE, klemme(el, -0.95, 0.85) * this.blickW, tf, dt);
    const senk = Math.max(0, -this.bE), heb = Math.max(0, this.bE);

    // Hals
    const nk = [K.n1, K.n2, K.n3, K.n4], gewY = [0.14, 0.18, 0.2, 0.2]; let summe = o[K.nick] * 0 + o[K.schulter];
    const lang = weich(0.4, 1.3, B.hL);
    for (let i = 0; i < 4; i++) {
      const j = this.gelenk[NR.hals1 + i], f = this.federN[i], fy = this.federHY[i];
      const zP = o[nk[i]] + this.kbP * [0.5, 0.35, 0.15, 0][i] + senk * [0.5, 0.3, 0.12, 0.05][i] - heb * [0.1, 0.07, 0.04, 0][i] + Math.sin(w2 * 2 - 0.6 - i * 0.5) * 0.022 * this.gang * (0.6 + lang) + atem * 0.008 + Math.sin(this.t * 0.83 * T + i * 0.7) * 0.012 * lang + this.gang * 0.05 * (i < 2 ? 1 : -0.6) * klemme(vL);
      const zY = (o[K.hy] * 0.32) + this.bY * gewY[i] + klemme(this.gierV * 0.09, -0.12, 0.12) + Math.sin(this.t * 0.61 * T + i * 0.6) * 0.018 * lang;
      this._feder(f, zP, 95 * T * T, 13 * T, dt); this._feder(fy, zY, 85 * T * T, 12 * T, dt);
      j.rotation.set(f.x, fy.x, welle * Math.sin(welleT * 31 - 1.3 - i * 0.45) * 0.14 + za * Math.sin(this.t * 11 + i) * 0.05); summe += f.x;
      const b = this.blatt[NR.hals1 + i]; let r = B.hR; if (schluck >= 0) r *= 1 + 0.3 * Math.exp(-(((schluck * 1.5 - 0.15) - (3 - i) * 0.32) ** 2) / 0.03); b.scale.x = b.scale.z = r;
    }
    // Kopf hält seine Lage im Raum, egal wie Hals und Rumpf stehen
    const kopf = this.g('kopf'), fk = this.federHY[4]; this._feder(fk, o[K.ky] + this.bY * 0.24 + o[K.hy] * 0.12, 120 * T * T, 14 * T, dt);
    let gy = o[K.gier] + fk.x; for (let i = 0; i < 4; i++) gy += this.federHY[i].x;
    e1.set(o[K.kp] - this.bE * 0.85 + atem * 0.012 + this.neigung * 0.5, gy, o[K.kr] + welle * Math.sin(welleT * 31 - 3.2) * 0.3 + Math.sin(this.t * 0.47 * T) * 0.03, 'YXZ'); q1.setFromEuler(e1);
    q2.identity(); for (const n of KETTE) q2.multiply(this.gelenk[n].quaternion); kopf.quaternion.copy(q2.invert().multiply(q1));
    // Kinn auf den Boden legen, ohne ihn zu durchstoßen
    const kb = this.kopfZielY != null ? 1 : klemme(o[K.kb]);
    if (kb > 0.05 && this.kopfWelt) { const frei = this.kopfZielY != null ? (this.kopfWelt.y - this.kopfZielY) / s : (this.kopfWelt.y - this.boden(this.kopfWelt.x, this.kopfWelt.z)) / s - 0.10 * B.ko; const kz = this.kopfZielY != null; this.kbP = klemme(this.kbP + klemme(frei, -0.5, 0.5) * (kz ? 4.5 : 6) * dt * kb, -0.9, kz ? 2.1 : 0.7); } else this.kbP = naehern(this.kbP, 0, 4, dt);
    { const auf = klemme(Math.max(o[K.mund], this.mundHalt)); this.g('kiefer').rotation.x = -KIEFER_AUF + auf * 0.72; this.zaehne.update(auf, dt); } this.material.userData.u.uBacken.value = this.backen; // volle Backen

    // Schwanz: Feder von Glied zu Glied
    const wed = this.wedeln;
    for (let i = 0; i < 6; i++) {
      const zy = o[K.sy] + wed * (0.10 + 0.05 * i) * Math.sin(this.t * (2.2 + wed * 5) * mische(1, T, 0.7) - i * 0.62) - klemme(this.gierV * 0.2, -0.3, 0.3) + Math.sin(w2 - i * 0.55) * 0.075 * this.gang + welle * Math.sin(welleT * 31 - i * 0.7) * 0.22;
      const zp = o[K.sp] * (i < 3 ? 0.55 : 0.3) - this.neigung * 0.25 + Math.sin(w2 * 2 - i * 0.6) * 0.02 * this.gang + atem * 0.006;
      const st = (70 - i * 6) * T * T, dm = (9.5 - i * 0.7) * T;
      this._feder(this.federSY[i], zy, st, dm, dt); this._feder(this.federSP[i], zp, st, dm, dt);
      this.gelenk[NR.schwanz1 + i].rotation.set(this.federSP[i].x, this.federSY[i].x, 0);
    }
    this._feder(this.yFeder, 0, 150 * T * T, 11 * T, dt);
    this.feder0 = false;

    this.wurzel.position.copy(this.pos); this.wurzel.rotation.y = this.gier; this.wurzel.updateMatrixWorld(true);
    this._beine(o, za);
    (this.kopfWelt ??= new THREE.Vector3()).setFromMatrixPosition(this.kopfHalter.matrixWorld);
    this._gesicht(dt, o);
  }
  _feder(f, z, k, d, dt) { if (this.feder0) { f.x = z; f.v = 0; return; } const n = dt > 0.02 ? 2 : 1, h = dt / n; for (let i = 0; i < n; i++) { f.v += (k * (z - f.x) - d * f.v) * h; f.x += f.v * h; } }

  _gehen(dt, vL) {
    const B = this.bau, s = B.s, dreh = Math.abs(this.gierV), stand = this.p[K.frei] < 0.4;
    const c = Math.cos(this.gier), si = Math.sin(this.gier);
    this.pos.x += si * this.v * dt; this.pos.z += c * this.v * dt; this.gier = winkel(this.gier + this.gierV * dt);
    const trab = 1 - klemme(this.groesse), schritt = mische(0.62, 0.95, klemme(this.groesse / 2)) * B.bL / Math.max(0.6, B.bL) * mische(0.85, 1.0, klemme(B.bL));
    const rate = Math.max(Math.abs(vL) / schritt, dreh > 0.12 ? Math.min(1.1, dreh * 0.9) * this.tempo * 0.75 : 0);
    const geht = rate > 0.05; if (geht) this.phase = (this.phase + rate * dt) % 1;
    const luft = mische(0.36, 0.46, trab); // Anteil des Schritts in der Luft
    let my = 0;
    for (const f of this.fuss) {
      const ph = trab > 0.5 ? (f.n === 'hl' || f.n === 'vr' ? 0 : 0.5) : f.ph, q = (this.phase + 1 - ph) % 1;
      if (!stand) { this._neutral(f, f.p); f.t = 1; f.heb = 0; my += f.p.y; continue; }
      if (geht && q < luft) {
        if (f.t >= 1) { f.von.copy(f.p); f.t = 0; }
        f.t = q / luft; const voraus = Math.sign(vL || 0) * Math.min(Math.abs(vL) / Math.max(rate, 0.01), schritt) * (1 - luft) * 0.5;
        this._neutral(f, f.ziel, voraus + (vL * (1 - f.t) * luft) / Math.max(rate, 0.01)); // vorausschauend aufsetzen
        const e = f.t * f.t * (3 - 2 * f.t); f.p.lerpVectors(f.von, f.ziel, e); f.heb = Math.sin(Math.PI * Math.pow(f.t, 0.85)) * mische(0.16, 0.13, klemme(this.groesse)) * B.bL * s * 1.15; f.akt = true;
      } else if (f.akt) { f.akt = false; f.t = 1; f.heb = 0; this._neutral(f, v3); this.beiSchritt?.(f, Math.max(gangStaerke(vL), 0.35)); if (f.p.distanceToSquared(v3) > (0.7 * s) ** 2) f.p.copy(v3); }
      else {
        f.heb = 0; this._neutral(f, v3); const d2 = f.p.distanceToSquared(v3);
        if (!geht && d2 > (0.1 * s) ** 2) { // im Stand nachsetzen
          if (!f.korr && !this.fuss.some((g) => g.korr)) { f.korr = true; f.t = 0; f.von.copy(f.p); }
        }
        if (d2 > (1.1 * s) ** 2) f.p.copy(v3);
        if (f.korr) { f.t += dt * 3.2 * this.tempo; const e = weich(0, 1, f.t); f.p.lerpVectors(f.von, v3, e); f.heb = Math.sin(Math.PI * klemme(f.t)) * 0.1 * B.bL * s; if (f.t >= 1 || geht) { f.korr = false; f.t = 1; f.heb = 0; this.beiSchritt?.(f, 0.35); } }
      }
      my += f.p.y;
    }
    const hy = this.boden(this.pos.x, this.pos.z), vo = 0.5 * s;
    this.pos.y = hy; const zielY = mische(my / 4, hy, 0.3); this.hoeheG = this.feder0 ? zielY : naehern(this.hoeheG, zielY, 7 * this.tempo + 2, dt);
    const nv = this.boden(this.pos.x + si * vo, this.pos.z + c * vo), nh = this.boden(this.pos.x - si * vo, this.pos.z - c * vo), nl = this.boden(this.pos.x + c * vo * 0.7, this.pos.z - si * vo * 0.7), nr = this.boden(this.pos.x - c * vo * 0.7, this.pos.z + si * vo * 0.7);
    const nz = klemme(-Math.atan2(nv - nh, 2 * vo) * 0.85, -0.4, 0.4), rz = klemme(Math.atan2(nl - nr, 1.4 * vo) * 0.7, -0.3, 0.3); this.neigung = this.feder0 ? nz : naehern(this.neigung, nz, 4, dt); this.neigungR = this.feder0 ? rz : naehern(this.neigungR, rz, 4, dt);
  }

  _beine(o, za) {
    const B = this.bau, frei = klemme(o[K.frei]), s = B.s;
    this.wurzel.getWorldQuaternion(q3);
    for (const f of this.fuss) {
      const i = NR[f.n + 'Huefte'], hip = this.gelenk[i], knie = this.gelenk[i + 1], fuss = this.gelenk[i + 2], el = hip.parent;
      // Ziel im Raum des Elternknochens, relativ zum Hüftgelenk
      v1.copy(f.p); v1.y += (f.heb || 0) + this.fussH * s; // danach: Vorderpfoten scharren
      if (f.vorn && this.buddelt > 0.01) { const k = this.t * 10 * mische(1, this.tempo, 0.6) + f.l * 1.571, w = (0.16 + 0.24 * Math.sin(k)) * s * this.buddelt; v1.x += Math.sin(this.gier) * w; v1.z += Math.cos(this.gier) * w; v1.y += Math.max(0, Math.cos(k)) * 0.3 * s * this.buddelt; }
      m1.copy(el.matrixWorld).invert(); v1.applyMatrix4(m1).sub(hip.position);
      if (frei > 0.001) {
        const k = this.t * 12 + f.ph * 9, st = za;
        v2.set(f.l * (f.vorn ? o[K.vx] : o[K.hx]), (f.vorn ? o[K.vy] : o[K.hby]) * (B.bL * 0.6 + 0.4) + this.beinH + st * Math.sin(k) * 0.1, (f.vorn ? o[K.vz] : o[K.hz]) * (B.bL * 0.6 + 0.4) + st * Math.cos(k * 0.9) * 0.14);
        if (this.paddel > 0.01) { const k2 = (this.paddelT ?? 0) + f.ph * 6.283, pa = this.paddel; v2.z += Math.sin(k2) * 0.3 * pa; v2.y += (Math.cos(k2) * 0.13 + 0.03) * pa; } // Hundepaddeln
        v1.lerp(v2, frei);
      }
      const u0 = knie.userData.ruhe, l0 = fuss.userData.ruhe, L1 = Math.hypot(u0.y, u0.z) * B.bL, L2 = Math.hypot(l0.y, l0.z) * B.bL;
      const D = klemme(v1.length(), 0.12, (L1 + L2) * 0.999);
      const be = Math.acos(klemme((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)), ga = Math.asin(klemme((L1 * Math.sin(be)) / L2, -1, 1));
      const spitz = L1 * Math.cos(be) > D ? Math.PI - ga : ga;
      const a0 = Math.atan2(u0.z, -u0.y), d0 = Math.atan2(l0.z, -l0.y), ob = -(be - a0), un = spitz + d0;
      v1.normalize(); q1.setFromUnitVectors(UNTEN, v1); q2.setFromAxisAngle(X, ob); hip.quaternion.copy(q1).multiply(q2);
      knie.quaternion.setFromAxisAngle(X, un - ob);
      hip.updateMatrixWorld(true);
      // Fuß bleibt flach, in der Luft kippt die Spitze
      knie.getWorldQuaternion(q1).invert(); q2.setFromAxisAngle(X, f.heb ? 0.45 * Math.sin(Math.PI * 2 * f.t) + 0.12 : -this.neigung * 0); q2.premultiply(q3).premultiply(q1);
      fuss.quaternion.identity().slerp(q2, 1 - frei * 0.75); fuss.updateMatrixWorld(true);
    }
  }

  _gesicht(dt, o) {
    // Blinzeln
    this.blinz -= dt; if (this.blinz < 0) { this.blinz = zufall(1.6, 5.2); if (this.wach > 0.5) { this.tu('blinzeln', { tempo: 1 }); if (Math.random() < 0.2) this.blinz = 0.28; } }
    // Augen eilen dem Kopf voraus
    this.sakT -= dt; if (this.sakT < 0) { this.sakT = zufall(0.5, 1.8); this.sakkade.set(zufall(-0.12, 0.12), zufall(-0.06, 0.07)); }
    this.kopfHalter.worldToLocal(v1.copy(this.blick)); v1.z -= 0.28; v1.y -= 0.25; v1.multiplyScalar(this.bau.s * this.bau.ko);
    const w = this.blickW, yaw = klemme(Math.atan2(v1.x, Math.max(0.2, v1.z)), -0.62, 0.62) * w + this.sakkade.x * (1 - 0.6 * w), el = klemme(Math.atan2(v1.y, Math.max(0.3, Math.hypot(v1.x, v1.z))), -0.45, 0.45) * w + this.sakkade.y * (1 - 0.6 * w);
    this.aY = naehern(this.aY, yaw, 22, dt); this.aE = naehern(this.aE, el, 22, dt);
    const lid = klemme(o[K.lid], -0.35, 1), froh = klemme(o[K.froh]);
    // Von der Seite gesehen wandert die Iris ein Stück zur Kamera, sonst sähe man nur Weiß
    let kw = 0, ke = 0; if (this.kam) { this.kopfHalter.worldToLocal(v1.copy(this.kam)); kw = Math.atan2(v1.x, v1.z); ke = klemme(Math.atan2(v1.y, Math.hypot(v1.x, v1.z)), 0, 1.1); }
    for (const a of this.augen) {
      // Blickrichtung im Augenraum (Augen stehen seitlich)
      const ay = klemme(this.aY - a.s * AUGW * 0.55, -0.6, 0.6) + a.s * 0.62 * weich(0.45, 1.25, a.s * kw), ae = this.aE;
      a.m.material.uniforms.uBlick.value.set(Math.sin(ay) * Math.cos(ae), Math.sin(ae) + 0.02, Math.cos(ay) * Math.cos(ae)).normalize();
      const offen = 1 - klemme(lid), auf = lid < 0 ? -lid : 0;
      // Hauben: beim Schlafen treffen sich die Lider unten (U), beim Lachen oben (∩)
      const T = [-0.2, -1.4], M = mische(0.36, -0.42, froh), obW = mische(M, T[1], offen) - auf * 0.2 + (this.aE * -0.1 - ke * 0.42) * offen, unW = mische(M - 0.3, 0.92, offen * (1 - 0.42 * froh));
      const ein = -a.s * AUGW * weich(0, 0.4, 1 - offen); // halb geschlossen klappen die Lider um die Kopfachse, sonst stünden sie schräg und er sähe böse aus
      a.o.rotation.set(obW, ein, a.s * (T[0] - ke * 0.55) * mische(0.25, 1, offen)); a.un.rotation.set(Math.PI + unW, ein, 0);
    }
  }

  // ---- Berührung ----
  tastkugeln() { const s = this.bau.s; for (const k of this.kugeln) { k.g.localToWorld(k.w.copy(k.o).multiplyScalar(k.kopf ? this.bau.ko : 1)); k.wr = k.r * s * (k.kopf ? this.bau.ko : 1); } return this.kugeln; }
  /** Strahl gegen den Dino. Liefert { teil, punkt, d } oder null */
  treffer(strahl, puffer = 1.12) {
    let best = null, bd = 1e9; const o = strahl.origin, d = strahl.direction;
    for (const k of this.tastkugeln()) {
      v1.subVectors(k.w, o); const tc = v1.dot(d), r = k.wr * puffer, h2 = v1.lengthSq() - tc * tc; if (h2 > r * r || tc < 0) continue;
      const t = tc - Math.sqrt(r * r - h2); if (t < bd) { bd = t; best = k; }
    }
    return best && { teil: best.teil, d: bd, punkt: v2.copy(o).addScaledVector(d, bd).clone(), kugel: best };
  }
  maulPunkt(out) { return this.g('kiefer').localToWorld(out.set(0, 0.0, 0.26 * this.bau.ko)); }
  nasenPunkt(out) { return this.kopfHalter.localToWorld(out.set(0, 0.2, 0.68)); }
  /** Pflegepunkt i in Weltkoordinaten (folgt der Haut) */
  hautPunkt(i, out, normale) {
    const p = this.ruhePunkte[i], sk = this.netz.skeleton; out.set(0, 0, 0); normale?.set(0, 0, 0);
    for (let q = 0; q < 4; q++) { const w = p.w[q] / 255; if (!w) continue; m1.multiplyMatrices(sk.bones[p.i[q]].matrixWorld, sk.boneInverses[p.i[q]]); v1.set(p.p[0], p.p[1], p.p[2]).applyMatrix4(m1); out.addScaledVector(v1, w); if (normale) { v1.set(p.n[0], p.n[1], p.n[2]).transformDirection(m1); normale.addScaledVector(v1, w); } }
    return out;
  }
  /** aufgemalte Farbflecken (Malwerkstatt) abwaschen */
  farbeAb() { const u = this.material.userData.u; u.uFarbN.value = 0; for (const q of u.uFarbP.value) q.w = 0; this.farbNr = -1; }
  pflegeZeigen() { for (let i = 0; i < this.NP; i++) { this.pflegeB[4 * i] = klemme(this.pflege[2 * i]) * 255; this.pflegeB[4 * i + 1] = klemme(this.pflege[2 * i + 1]) * 255; } this.pflegeTex.needsUpdate = true; const l = (this.kopfPunkte ??= this.ruhePunkte.map((p, i) => (p.p[1] > 2.3 && p.p[2] > 1.15 ? i : -1)).filter((i) => i >= 0)); let m = 0; for (const i of l) m += this.pflege[2 * i]; this.lidMatsch.value = klemme(m / Math.max(1, l.length)); }
  hoehe() { return (this.kopfWelt?.y ?? 1) - this.pos.y + 0.45 * this.bau.s * this.bau.ko; }
}
const gangStaerke = (v) => klemme(Math.abs(v) / 1.2);
