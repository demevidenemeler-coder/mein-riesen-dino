import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { saatZufall, weich, klemme } from '../mathe.js';
import { hoehe, GR, HALB, SEE, FELSEN, LICHTUNG, imWald, fbm, schattenPunkte } from './gelaende.js';
import { gleisAbstand, imBlick } from './gleis.js';
import { rauschen } from '../dino/haut.js';
import { schnee, verschneit, SCHNEEWEISS } from './schnee.js';

export const wind = { uZeit: { value: 0 }, uDino: { value: new THREE.Vector4(0, 0, 0, 1) }, uFokus: { value: new THREE.Vector2() }, uKachel: { value: 30 }, uGras: { value: 1 }, uKam: { value: new THREE.Vector4(0, 9, 9, 0) }, uBiss: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] }, uLoch: { value: [new THREE.Vector3(0, 0, 0.01), new THREE.Vector3(0, 0, 0.01), new THREE.Vector3(0, 0, 0.01)] }, uPfuetze: { value: Array.from({ length: 5 }, () => new THREE.Vector3(0, 0, 0.01)) }, uSchnee: schnee.uSchnee };
const farbig = (g, f) => { const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3), o = new THREE.Color(); for (let i = 0; i < p.count; i++) { f(o, p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)); c.set([o.r, o.g, o.b], 3 * i); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
const nur = (g) => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'color'].includes(k)) o.deleteAttribute(k); return o; };
const fuegen = (l) => mergeVertices(mergeGeometries(l.map(nur)));

/** Wiege- und Ausweichbewegung für Bäume und Büsche */
function windig(mat, staerke) {
  mat.customProgramCacheKey = () => 'wind' + staerke;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uZeit: wind.uZeit, uDino: wind.uDino, uKam: wind.uKam, uBiss: wind.uBiss, uSchnee: schnee.uSchnee, uR: { value: rauschen() } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uZeit; uniform vec4 uDino,uKam; uniform vec3 uBiss[3]; varying vec3 vP; varying float vSn;').replace('#include <project_vertex>', `
      vec4 welt = instanceMatrix * vec4(transformed,1.0); vec3 fu = instanceMatrix[3].xyz; float hy = max(0.0, welt.y-fu.y); vP = welt.xyz; vSn = normalize(mat3(instanceMatrix)*normal).y;
      float ph = fu.x*0.31+fu.z*0.27; float b = ${staerke.toFixed(3)};
      welt.xz += b*hy*hy*0.012*vec2(sin(uZeit*0.9+ph), cos(uZeit*0.73+ph*1.3));
      welt.xyz += b*0.02*hy*vec3(sin(uZeit*2.3+welt.x*1.7+ph), sin(uZeit*2.0+welt.z*1.9)*0.6, cos(uZeit*2.1+welt.y*1.6));
      if(position.y>2.75 || (position.y>2.2 && length(position.xz)>0.4)) for(int i=0;i<3;i++) if(uBiss[i].z!=0.0 && distance(fu.xz,uBiss[i].xy)<0.3) welt.xyz = mix(welt.xyz, fu+vec3(0.0,2.5*length(instanceMatrix[1].xyz),0.0), uBiss[i].z);
      vec2 weg = fu.xz-uDino.xz; float ab = length(weg); float dr = smoothstep(uDino.w*1.25, uDino.w*0.35, ab); welt.xz += normalize(weg+0.001)*dr*hy*0.85; welt.y -= dr*hy*0.38;
      if(uKam.w>0.0){ vec2 s1=uKam.xy-uDino.xz, s2=fu.xz-uDino.xz; float sl=max(length(s1),0.01), st=dot(s2,s1)/sl; float sd=length(s2-s1/sl*clamp(st,0.0,sl+3.0)); float zu=smoothstep(uKam.w*1.5,uKam.w,sd)*smoothstep(1.5,5.0,st); welt.xyz=mix(welt.xyz,vec3(fu.x,fu.y-0.3,fu.z),zu*0.93); }
      vec4 mvPosition = viewMatrix * modelMatrix * welt; gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uR; uniform float uSchnee; varying vec3 vP; varying float vSn;').replace('#include <color_fragment>', '#include <color_fragment>\nvec3 rv = texture2D(uR, vP.xy*0.33+vP.z*0.21).rgb; vec3 rw = texture2D(uR, vP.zy*0.9+vP.x*0.4).rgb; diffuseColor.rgb *= 0.74+0.34*rv.r+0.26*rw.g; if(uSchnee>0.001){ float sd = smoothstep(0.22,0.50, vSn+(rw.g-0.5)*0.8+(rv.r-0.5)*0.4-(1.0-uSchnee)*1.8); diffuseColor.rgb = mix(diffuseColor.rgb*mix(vec3(1.0),vec3(0.86,0.92,1.02),uSchnee), ' + SCHNEEWEISS + `, sd*${staerke > 1.2 ? '0.78' : '0.96'}); }`);
    if (staerke > 1.2) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(mix(normal, normalize(vNormal), smoothstep(0.0,0.4,uSchnee)) + 1e-4);'); // Wedel sind auch von unten hell
  };
  return mat;
}
const zf = saatZufall(77);
function puschel(r, detail, x, y, z, qx = 1, qy = 0.86, qz = 1) { // Laubballen mit welliger Oberfläche, Normalen zeigen vom Kern weg
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, n = g.attributes.normal, s = zf() * 9;
  for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), w = 1 + 0.085 * Math.sin(a * 5.1 + s) * Math.sin(b * 4.7 + s * 2) + 0.06 * Math.sin(c * 6.3 + s) * Math.cos(a * 4 + s); p.setXYZ(i, a * w * r * qx + x, b * w * r * qy + y, c * w * r * qz + z); n.setXYZ(i, a, b, c); }
  return g;
}
const C = (h) => new THREE.Color(h);
export function laubbaum(detail, [dunkel, mittel, hell], stammF = '#8a6242') {
  const st = new THREE.CylinderGeometry(0.17, 0.34, 2.6, 8, 3); st.translate(0, 1.2, 0); { const p = st.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + Math.sin(y * 1.1) * 0.12); if (y < 0.1) { p.setX(i, p.getX(i) * 1.35); p.setZ(i, p.getZ(i) * 1.35); } } }
  const s1 = C(stammF), s2 = s1.clone().multiplyScalar(0.62); farbig(st, (o, x, y) => o.lerpColors(s2, s1, weich(0, 1.6, y) * (1 - weich(1.7, 2.5, y) * 0.8)));
  const ball = [[0, 3.6, 0, 1.45], [0.95, 3.05, 0.35, 0.95], [-0.95, 3.15, -0.2, 1.0], [0.2, 3.0, -0.95, 0.9], [-0.25, 2.95, 0.95, 0.92], [0.35, 4.45, 0.1, 0.98]].map(([x, y, z, r]) => puschel(r, detail, x, y, z));
  const d = C(dunkel), m = C(mittel), h = C(hell); for (const b of ball) farbig(b, (o, x, y, z, nx, ny) => { const t = klemme((y - 2.2) / 3.1) * 0.65 + (ny * 0.5 + 0.5) * 0.45; t < 0.5 ? o.lerpColors(d, m, t * 2) : o.lerpColors(m, h, Math.min(1, t * 2 - 1)); });
  return fuegen([st, ...ball]);
}
export function tanne(det) {
  const st = new THREE.CylinderGeometry(0.13, 0.26, 1.5, 7); st.translate(0, 0.7, 0); farbig(st, (o, x, y) => o.set('#7a5236').multiplyScalar(0.6 + 0.4 * weich(0, 0.7, y)));
  const l = [st], d = C('#2c7a5c'), h = C('#6fbf74'); for (let i = 0; i < 4; i++) { const r = 1.5 - i * 0.33, g = new THREE.ConeGeometry(r, 1.75, det, 2); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const a = Math.atan2(p.getZ(k), p.getX(k)), y = p.getY(k), un = weich(0.2, -0.85, y); p.setY(k, y - un * 0.14 * (1 + Math.sin(a * 7 + i))); const q = 1 + un * 0.09 * Math.sin(a * 7 + i); p.setX(k, p.getX(k) * q); p.setZ(k, p.getZ(k) * q); } g.computeVertexNormals(); g.translate(0, 1.75 + i * 0.98, 0); farbig(g, (o, x, y, z, nx, ny) => o.lerpColors(d, h, klemme(weich(1.75 + i * 0.98 - 0.9, 1.75 + i * 0.98 + 0.9, y) * 0.4 + i * 0.13 + ny * 0.25))); l.push(g); }
  return fuegen(l);
}
function farnbaum() { // urzeitlicher Baumfarn
  const st = new THREE.CylinderGeometry(0.13, 0.24, 3.3, 7, 5); { const p = st.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + 0.12 * Math.sin((p.getY(i) + 1.6) * 0.9)); } st.translate(0, 1.6, 0); farbig(st, (o, x, y) => o.set('#8b6a45').multiplyScalar(0.62 + 0.3 * (0.5 + 0.5 * Math.sin(y * 11))));
  const l = [st], d = C('#2f8f5b'), h = C('#a4da62'); for (let i = 0; i < 11; i++) { const w = (i / 11) * Math.PI * 2, lang = 2.2 + (i % 3) * 0.25, g = new THREE.PlaneGeometry(0.62, lang, 2, 6), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const t = (p.getY(k) + lang / 2) / lang, x = p.getX(k) * Math.sin(Math.PI * (0.12 + 0.88 * t) ** 0.8) * 1.25, o = t * lang; p.setXYZ(k, x, 0.75 * Math.sin(t * 2.6) - t * t * 1.0 - Math.abs(x) * 0.55 + (i % 2) * 0.16, o * 0.92); } g.computeVertexNormals(); { const n = g.attributes.normal; for (let k = 0; k < n.count; k++) if (n.getY(k) < 0) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k)); } g.rotateY(w); g.translate(0.09, 3.2, 0); farbig(g, (o, x, y, z) => o.lerpColors(d, h, klemme(Math.hypot(x, z) / 2.1))); l.push(g); }
  return fuegen(l);
}
export function busch(det = 1) { const l = [[0, 0.35, 0, 0.5], [0.42, 0.26, 0.12, 0.36], [-0.4, 0.28, -0.05, 0.38], [0.05, 0.24, 0.4, 0.34]].map(([x, y, z, r]) => puschel(r, det, x, y, z)); const d = C('#3c8f4f'), h = C('#9fd65f'), be = C('#f0547a'); for (const g of l) farbig(g, (o, x, y, z, nx, ny) => o.lerpColors(d, h, klemme(0.15 + ny * 0.5 + y * 0.5))); for (let i = 0; i < 9; i++) { const a = i * 2.4, b = new THREE.IcosahedronGeometry(0.045, det - 1); b.translate(Math.cos(a) * 0.52, 0.3 + 0.32 * Math.sin(i * 1.7) ** 2, Math.sin(a) * 0.46); farbig(b, (o) => o.copy(be)); l.push(b); } return fuegen(l); }
export function stein(det) { const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 0.82 + 0.3 * fbm(x * 1.6 + 5, y * 1.6 + z * 1.3); p.setXYZ(i, x * w * 1.15, Math.max(-0.2, y * w * 0.72), z * w); } const v = mergeVertices(nurPos(g)); v.computeVertexNormals(); const m = C('#8fbb63'); farbig(v, (o, x, y, z, nx, ny) => o.set('#a7a9b4').multiplyScalar(0.62 + 0.4 * weich(-0.2, 0.6, y)).lerp(m, weich(0.72, 0.95, ny + 0.2 * Math.sin(x * 7)) * 0.75)); return v; }
const nurPos = (g) => { const o = new THREE.BufferGeometry(); o.setAttribute('position', g.attributes.position); return o; };
function pilz() { const s = new THREE.CylinderGeometry(0.06, 0.09, 0.26, 8); s.translate(0, 0.13, 0); farbig(s, (o, x, y) => o.set('#fff3dc').multiplyScalar(0.7 + y)); const k = new THREE.SphereGeometry(0.2, 16, 9, 0, 7, 0, 1.75); k.scale(1, 0.8, 1); k.translate(0, 0.24, 0); farbig(k, (o, x, y, z, nx, ny) => { const f = Math.sin(Math.atan2(z, x) * 5) * Math.sin(ny * 8 + 0.6); o.set(f > 0.45 || ny > 0.97 ? '#fff8ec' : '#e8503f'); }); return fuegen([s, k]); }

const o3 = new THREE.Object3D(), fa = new THREE.Color();
function instanzen(g, mat, orte, schatten = false) {
  const m = new THREE.InstancedMesh(g, mat, orte.length); orte.forEach(([x, z, s, w = 0, dy = 0, hell = 1], i) => { o3.position.set(x, hoehe(x, z) - 0.06 * s + dy, z); o3.rotation.set(0, w, 0); o3.scale.setScalar(s); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); m.setColorAt(i, fa.setRGB(hell * (0.94 + zf() * 0.12), hell, hell * (0.92 + zf() * 0.14))); });
  m.computeBoundingSphere(); m.boundingSphere.radius += 4; m.castShadow = schatten; m.receiveShadow = schatten; return m;
}
const FREI = [[40, -4, 11], [29, -12, 12], [-42, -8, 12], [-27, -8, 11]]; // Mitte und Halbmesser baumfreier Plätze
export function pflanzenBauen() {
  const gr = new THREE.Group(), z = saatZufall(5), frei = (x, zz, r, l) => l.every((q) => (q[0] - x) ** 2 + (q[1] - zz) ** 2 > (r + q[2] * 0.9) ** 2);
  const mat = windig(new THREE.MeshLambertMaterial({ vertexColors: true }), 1), matBlatt = windig(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 1.5), matFest = verschneit(new THREE.MeshLambertMaterial({ vertexColors: true }));
  const sorten = [laubbaum(2, ['#2f8653', '#5db956', '#b5e067']), laubbaum(2, ['#3b7f3f', '#86bb45', '#e4e06a'], '#b9a58c'), laubbaum(2, ['#c0587c', '#f09ab2', '#ffe0dd'], '#75503f'), tanne(11), farnbaum()];
  const sortenFern = [laubbaum(1, ['#2f8653', '#5db956', '#b5e067']), laubbaum(1, ['#3b7f3f', '#86bb45', '#e4e06a'], '#b9a58c'), laubbaum(1, ['#c0587c', '#f09ab2', '#ffe0dd'], '#75503f'), tanne(7), null];
  const nah = sorten.map(() => []), fern = sorten.map(() => []), alle = [];
  const setze = (x, zz, s, art) => { alle.push([x, zz, s, art]); const r = Math.hypot(x, zz), ziel = r < 37 || !sortenFern[art] ? nah : fern; ziel[art].push([x, zz, s, z() * 6.3]); schattenPunkte.push([x - 1.1 * s, zz - 0.8 * s, 1.75 * s]); };
  // Einrahmung der Heimatwiese
  for (const [x, zz, s, a] of [[-25, -15, 1.45, 0], [-31, -5, 1.2, 1], [-24.5, 6, 1.1, 2], [25, -20, 1.35, 1], [31, -9, 1.5, 0], [27, 3, 1.05, 2], [-15, -31, 1.1, 2], [15, -34, 1.25, 0], [22, -31, 1.4, 3], [28, -30, 1.15, 3], [-20, -26, 1.2, 4], [34, -20, 1.2, 4], [-33, 14, 1.4, 0], [33, 14, 1.4, 1], [-22, 24, 1.3, 0], [22, 25, 1.3, 0], [0, 33, 1.4, 1], [-10, 31, 1.2, 3], [11, 30, 1.2, 2]]) setze(x, zz, s, a);
  for (let v = 0; v < 5200 && alle.length < 400; v++) {
    const x = (z() - 0.5) * 262, zz = (z() - 0.5) * 262, r = Math.hypot(x, zz); if (r < 36 || r > 134) continue; const w = imWald(x, zz), h = hoehe(x, zz); if (h < SEE.y + 1.0 || imBlick(x, zz) || (r < 95 && gleisAbstand(x, zz) < 5)) continue;
    if (Math.hypot(x - FELSEN.x, zz - FELSEN.z) < 17 || (x > 0 && zz < 5 && Math.abs((zz + 14) * 0.77 + (x - 32) * 0.64) < 4.5 && x < 66)) continue;
    if (z() > 0.10 + w * 0.9 + (r > 108 ? 0.35 : 0)) continue; const s = 0.95 + z() * 0.65; if (!frei(x, zz, s * 2.0, alle)) continue;
    const see = Math.hypot(x - SEE.x, zz - SEE.z) < SEE.r * 1.9; setze(x, zz, s, see && z() < 0.7 ? 4 : w > 0.4 ? (z() < 0.42 ? 3 : z() < 0.75 ? 0 : 1) : z() < 0.35 ? 0 : z() < 0.5 ? 1 : z() < 0.55 ? 2 : h > 7 ? 3 : 4);
  }
  // Platz für Windmühle, Riesenpilze und den Blick darauf; erst hinterher, damit alle anderen Bäume bleiben, wo sie sind
  const weg = ([x, zz]) => FREI.some(([a, b, q]) => Math.hypot(x - a, zz - b) < q); for (const l of [...nah, ...fern, alle]) for (let i = l.length - 1; i >= 0; i--) if (weg(l[i])) l.splice(i, 1); for (let i = schattenPunkte.length - 1; i >= 0; i--) { const q = schattenPunkte[i], s = q[2] / 1.75; if (weg([q[0] + 1.1 * s, q[1] + 0.8 * s])) schattenPunkte.splice(i, 1); }
  const sektor = (l, n = 6) => { const m = {}; for (const e of l) (m[Math.floor(((Math.atan2(e[1], e[0]) + Math.PI) / 6.2832) * n)] ??= []).push(e); return Object.values(m); };
  sorten.forEach((g, i) => { for (const l of sektor(nah[i])) gr.add(instanzen(g, i === 4 ? matBlatt : mat, l)); if (sortenFern[i]) for (const l of sektor(fern[i])) gr.add(instanzen(sortenFern[i], mat, l)); });
  const bu = [], st = [], pi = [], BU = busch(1), ST = stein(2);
  for (let v = 0; v < 620; v++) { const x = (z() - 0.5) * 220, zz = (z() - 0.5) * 220, r = Math.hypot(x, zz), h = hoehe(x, zz); if (r < 26 || h < SEE.y + 0.5 || Math.hypot(x - FELSEN.x, zz - FELSEN.z) < 13 || (r < 95 && gleisAbstand(x, zz) < 3.6)) continue; const q = z(); if (q < 0.33) bu.push([x, zz, 0.9 + z() * 1.3, z() * 6]); else if (q < 0.5) st.push([x, zz, 0.35 + z() * z() * 2.2, z() * 6]); else if (imWald(x, zz) > 0.3 && pi.length < 90) pi.push([x, zz, 0.8 + z() * 1.6, z() * 6]); }
  for (const l of [bu, st, pi]) for (let i = l.length - 1; i >= 0; i--) if (FREI.some(([a, b, q]) => Math.hypot(l[i][0] - a, l[i][1] - b) < q * 0.62)) l.splice(i, 1);
  // Lichtung mit dem zweiten Nest: innen frei, hinten Büsche, rundherum Pilze
  for (const l of [bu, st]) for (let i = l.length - 1; i >= 0; i--) if (Math.hypot(l[i][0] - LICHTUNG.x, l[i][1] - LICHTUNG.z) < 8) l.splice(i, 1);
  bu.push(...[[4.2, 3.2, 2.1, 1], [6.1, 0.4, 1.7, 3], [1.2, 5.4, 1.8, 5]].map(([a, b, s, w]) => [LICHTUNG.x + a, LICHTUNG.z + b, s, w])); st.push([LICHTUNG.x + 5.6, LICHTUNG.z + 2.4, 1.0, 2]); pi.push(...[[2.9, 1.3, 2.3], [3.4, 0.5, 1.5], [2.2, 2.5, 1.8], [-0.4, 3.3, 2.1], [3.0, -1.5, 1.7], [-1.3, 3.5, 1.3]].map(([a, b, s], i) => [LICHTUNG.x + a, LICHTUNG.z + b, s, i * 2]));
  for (const l of sektor(bu, 5)) gr.add(instanzen(BU, mat, l)); for (const l of sektor(st, 4)) gr.add(instanzen(ST, matFest, l)); gr.add(instanzen(pilz(), matFest, pi));
  // kleine Dinge nah am Dino, verschwinden, wenn er riesig ist
  const klein = new THREE.Group(); klein.add(instanzen(busch(2), mat, [[-6.4, -4.6, 1.3, 1], [-7.5, -3.6, 0.9, 3], [6.9, -5.4, 1.4, 2], [8.4, -4.4, 1, 5], [-9.5, 1.2, 1.1, 0], [9.6, 1.4, 1.0, 1]], true), instanzen(stein(3), matFest, [[5.4, -4.9, 0.55, 1], [-5.5, -5.6, 0.7, 2], [-8.4, -2.4, 0.32, 0], [7.6, -2.9, 0.3, 4], [-5.9, 3.2, 0.24, 2], [10.2, -1.5, 0.5, 1]], true), instanzen(pilz(), matFest, [[5.0, -4.0, 1.3, 0], [5.45, -3.8, 0.9, 1], [-5.1, -4.7, 1.2, 2], [-8.8, -1.8, 1, 1], [-6.6, 2.7, 0.9, 0], [8.0, -2.3, 1.1, 3]], true)); gr.add(klein);
  return { gruppe: gr, klein, baeume: alle };
}


// ---- Gras und Blumen: wandern unsichtbar mit dem Blick mit, Höhe und Dichte kommen aus Texturen ----
function halm(anzahl) { const pos = [], nor = [], h = [], idx = []; const z = saatZufall(3); for (let b = 0; b < anzahl; b++) { const a = z() * 6.28, br = 0.017 + z() * 0.013, ho = 0.18 + z() * 0.2, bi = 0.05 + z() * 0.13, ox = (z() - 0.5) * 0.26, oz = (z() - 0.5) * 0.26, c = Math.cos(a), s = Math.sin(a), v = pos.length / 3; for (const [q, w] of [[0, 1], [0.55, 0.72], [1, 0]]) for (const e of w ? [-1, 1] : [0]) { const x = e * br * w, zz = bi * q * q; pos.push(ox + x * c + zz * s, ho * q, oz - x * s + zz * c); nor.push(0, 1, 0); h.push(q); } idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2, v + 2, v + 3, v + 4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(h, 1)); g.setIndex(idx); return g; }
function blume() { // sechs flache Blütenblätter, sparsam gebaut
  const pos = [], nor = [], col = [], h = [], idx = [], v = (x, y, z, nx, ny, nz, c) => { pos.push(x, y, z); nor.push(nx, ny, nz); col.push(...c); h.push(klemme(y / 0.36)); return pos.length / 3 - 1; }; const gr = [0.08, 0.33, 0.06], we = [1, 1, 1], ge = [1, 0.57, 0.03];
  for (const [ax, az] of [[0.011, 0], [0, 0.011]]) { const a = v(-ax, 0, -az, 0, 1, 0, gr), b = v(ax, 0, az, 0, 1, 0, gr), c = v(0, 0.34, 0, 0, 1, 0, gr); idx.push(a, b, c, b, a, c); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283, c = Math.cos(a), s = Math.sin(a), p = (r, q, y) => v(r * c - q * s, 0.345 + y, r * s + q * c, c * 0.25, 0.95, s * 0.25, we); const o = p(0.01, 0, 0), l = p(0.062, 0.036, 0.014), r = p(0.062, -0.036, 0.014), m = p(0.066, 0, 0.004), e = p(0.1, 0.022, 0.024), e2 = p(0.1, -0.022, 0.024); idx.push(o, l, m, o, m, r, l, e, m, m, e, e2, m, e2, r, o, m, l, o, r, m, l, m, e, m, e2, e, m, r, e2); }
  const t = v(0, 0.378, 0, 0, 1, 0, ge); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; v(Math.cos(a) * 0.033, 0.352, Math.sin(a) * 0.033, Math.cos(a), 0.5, Math.sin(a), ge); } for (let i = 0; i < 7; i++) idx.push(t, t + 1 + ((i + 1) % 7), t + 1 + i);
  const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['aH', h, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(idx); return g;
}
function teppich(g, n, saat, { bild, hoehenBild }, istBlume) {
  const K = istBlume ? 10 : 14, ig = new THREE.InstancedBufferGeometry(); ig.index = g.index; for (const k in g.attributes) ig.setAttribute(k, g.attributes[k]); const z = saatZufall(saat), a = new Float32Array(n * 4); const wurzel = Math.ceil(Math.sqrt(n)); for (let i = 0; i < n; i++) a.set([((i % wurzel) + z()) / wurzel, (((i / wurzel) | 0) + z()) / wurzel, z(), z()], 4 * i); for (let i = n - 1; i > 0; i--) { const j = (z() * (i + 1)) | 0; for (let k = 0; k < 4; k++) { const t = a[4 * i + k]; a[4 * i + k] = a[4 * j + k]; a[4 * j + k] = t; } } /* gemischt: so lässt sich gleichmäßig ausdünnen */
  const feld = Array.from({ length: K * K }, () => []); for (let i = 0; i < n; i++) feld[Math.min(K - 1, (a[4 * i] * K) | 0) * K + Math.min(K - 1, (a[4 * i + 1] * K) | 0)].push(a[4 * i], a[4 * i + 1], a[4 * i + 2], a[4 * i + 3]); const F = feld.map((l) => new Float32Array(l)), aI = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage), an = new Uint8Array(K * K), vor = new THREE.Vector3(); let alt = -1; ig.setAttribute('aI', aI); ig.instanceCount = 0;
  /** Nur die Felder des Teppichs hochladen, die im Bild liegen; dichte 0…1 dünnt aus */
  const sichte = (kam, dichte = 1) => {
    const k = wind.uKachel.value, h = k / 2, z = k / K, r = z * 0.72 + 1.4, fx = wind.uFokus.value.x, fz = wind.uFokus.value.y, c = kam.position; kam.getWorldDirection(vor); const l = Math.hypot(vor.x, vor.z) || 1, ux = vor.x / l, uz = vor.z / l, th = Math.tan((kam.fov * Math.PI) / 360) * kam.aspect, rs = r * Math.sqrt(1 + th * th), dy = Math.max(0, -vor.y) * (c.y + 3); let neu = dichte !== alt;
    const da = (x, y) => { if (Math.hypot(x, y) > h + r) return false; const dx = x + fx - c.x, dz = y + fz - c.z, t = (dx * ux + dz * uz) * l + dy; return t > -r && Math.abs(dx * uz - dz * ux) < Math.max(0, t) * th + rs; }, m = (x) => ((x % k) + k) % k;
    for (let i = 0; i < K; i++) { const x = m((i + 0.5) * z - fx + h) - h, x2 = Math.abs(x) > h - z / 2 ? x - Math.sign(x) * k : x; for (let j = 0; j < K; j++) { const y = m((j + 0.5) * z - fz + h) - h, y2 = Math.abs(y) > h - z / 2 ? y - Math.sign(y) * k : y, s = da(x, y) || (x2 !== x && da(x2, y)) || (y2 !== y && (da(x, y2) || (x2 !== x && da(x2, y2)))) ? 1 : 0; if (an[i * K + j] !== s) { an[i * K + j] = s; neu = true; } } }
    if (!neu) return; alt = dichte; let p = 0; for (let i = 0; i < F.length; i++) if (an[i]) { const f = F[i], w = dichte < 1 ? Math.ceil((f.length / 4) * dichte) * 4 : f.length; aI.array.set(w < f.length ? f.subarray(0, w) : f, p); p += w; } aI.clearUpdateRanges(); aI.addUpdateRange(0, p); aI.needsUpdate = true; ig.instanceCount = p / 4;
  };
  const mat = new THREE.MeshLambertMaterial({ vertexColors: istBlume, side: istBlume ? THREE.FrontSide : THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, wind, { tB: { value: bild }, tH: { value: hoehenBild }, uR: { value: rauschen() } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aI; attribute float aH; uniform float uZeit,uKachel,uGras,uSchnee; uniform vec2 uFokus; uniform vec4 uDino,uKam; uniform vec3 uLoch[3],uPfuetze[5]; uniform sampler2D tB,tH,uR; varying vec3 vBo; varying float vH; varying float vF;`)
      .replace('#include <begin_vertex>', `
      vec2 q = aI.xy*uKachel; vec2 w = uFokus + mod(q-uFokus+uKachel*0.5, uKachel)-uKachel*0.5;
      vec2 uvw = w/${GR.toFixed(1)}+0.5; float hh = textureLod(tH, uvw*${(192 / 193).toFixed(6)}+${(0.5 / 193).toFixed(6)}, 0.0).r; vec4 bo = textureLod(tB, uvw, 0.0);
      float rnd = length(w-uFokus)/(uKachel*0.5); float gr = uGras*(0.75+0.7*aI.z)*smoothstep(1.0,0.72,rnd);
      vec4 fl = textureLod(uR, w*0.021, 0.0);
      ${istBlume ? 'gr *= step(0.5, bo.a)*smoothstep(0.52,0.60,fl.g+aI.w*0.10)*1.2/sqrt(max(uGras,0.6))*min(1.0,0.35+uGras*0.6)*smoothstep(0.30,0.52,length(w-uKam.xy)/uKam.z); vF = floor(fl.b*5.0+aI.w*1.6);' : 'gr *= smoothstep(0.25+aI.w*0.5, 0.5+aI.w*0.5, bo.a)*(0.6+0.75*fl.r); vF = aI.w;'}
      for(int i=0;i<2;i++) gr *= smoothstep(uLoch[i].z*0.86, uLoch[i].z*1.06, length(w-uLoch[i].xy));
      for(int i=0;i<5;i++) if(uPfuetze[i].z>0.02) gr *= smoothstep(0.86,1.08,length((w-uPfuetze[i].xy)*vec2(1.0,1.16))/uPfuetze[i].z);
      ${istBlume ? 'gr *= smoothstep(uLoch[2].z*0.9, uLoch[2].z*1.1, length(w-uLoch[2].xy)) * (1.0-smoothstep(0.05,0.5,uSchnee));' : 'gr *= 1.0-0.62*uSchnee*smoothstep(0.0,0.35,fl.r+aI.z*0.4);'}
      float wi = aI.w*6.283; mat2 dr = mat2(cos(wi),sin(wi),-sin(wi),cos(wi)); vec3 transformed = position*gr; transformed.xz = dr*transformed.xz;
      float bi = aH*aH*gr; float bo2 = sin(uZeit*1.7+w.x*0.35+w.y*0.22)+0.5*sin(uZeit*3.1+w.x*0.9); transformed.xz += bi*vec2(0.075,0.035)*bo2;
      vec2 ab = w-uDino.xz; float na = smoothstep(uDino.w*1.0, uDino.w*0.25, length(ab)); transformed.xz += normalize(ab+0.001)*na*bi*0.32; transformed.y *= 1.0-0.65*na;
      transformed += vec3(w.x, hh-0.02, w.y); vBo = bo.rgb; vH = aH;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSchnee; varying vec3 vBo; varying float vH; varying float vF;').replace('#include <color_fragment>', istBlume ? `#include <color_fragment>
      vec3 bl = vF<1.0?vec3(1.0,0.98,0.94):vF<2.0?vec3(1.0,0.36,0.42):vF<3.0?vec3(1.0,0.62,0.10):vF<4.0?vec3(0.56,0.40,0.92):vec3(1.0,0.50,0.72); if(vColor.r>0.96&&vColor.b>0.96) diffuseColor.rgb = bl;`
      : 'diffuseColor.rgb = vBo*mix(0.62,1.32,vH)*mix(vec3(0.92,1.0,0.9),vec3(1.12,1.05,0.82),vF*vH); diffuseColor.rgb = mix(diffuseColor.rgb, ' + SCHNEEWEISS + '*mix(0.96,1.0,vH), uSchnee*(0.72+0.24*step(0.35,vF)));').replace('#include <normal_fragment_begin>', istBlume ? '#include <normal_fragment_begin>' : 'vec3 normal = normalize((viewMatrix*vec4(0.0,1.0,0.0,0.0)).xyz); vec3 nonPerturbedNormal = normal;');
  };
  const m = new THREE.Mesh(ig, mat); m.frustumCulled = false; m.receiveShadow = true; m.userData.sichte = sichte; return m;
}
export function wieseBauen(gel) { const g = new THREE.Group(), gras = teppich(halm(5), 9000, 8, gel, false), blumen = teppich(blume(), 800, 21, gel, true); g.add(gras, blumen); return { gruppe: g, gras, blumen }; }
