import * as THREE from 'three';
import { saatZufall } from '../mathe.js';

// Muster werden als weiche Schablonen gemalt und seitlich auf den Dino projiziert.
function leinwand(b, h, malen) { const c = document.createElement('canvas'); c.width = b; c.height = h; const x = c.getContext('2d'); malen(x, b, h); return c; }
function schablone(malen) {
  const c = leinwand(512, 512, (x, b, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, b, h); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; malen(x, b, h); });
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
const kacheln = (x, y, r, f) => { for (const i of [-512, 0, 512]) for (const j of [-512, 0, 512]) if (x + i > -r && x + i < 512 + r && y + j > -r && y + j < 512 + r) f(x + i, y + j); };
function streuen(anzahl, min, saat, f) {
  const z = saatZufall(saat), p = [];
  for (let v = 0; v < 4000 && p.length < anzahl; v++) {
    const a = [z() * 512, z() * 512, z(), z()];
    if (p.every((q) => { let dx = Math.abs(q[0] - a[0]), dy = Math.abs(q[1] - a[1]); dx = Math.min(dx, 512 - dx); dy = Math.min(dy, 512 - dy); return dx * dx + dy * dy > min * min; })) p.push(a);
  }
  p.forEach(f);
}
const herz = (c, x, y, s, w) => { c.save(); c.translate(x, y); c.rotate(w); c.scale(s, s); c.beginPath(); c.moveTo(0, 0.95); c.bezierCurveTo(-1.5, 0, -0.95, -1.15, 0, -0.45); c.bezierCurveTo(0.95, -1.15, 1.5, 0, 0, 0.95); c.fill(); c.restore(); };
const stern = (c, x, y, s, w) => { c.save(); c.translate(x, y); c.rotate(w); c.lineJoin = 'round'; c.lineWidth = s * 0.42; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i & 1 ? s * 0.42 : s * 0.86, a = (i / 10) * 2 * Math.PI - Math.PI / 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); c.restore(); };
export const MUSTER = ['punkte', 'streifen', 'flecken', 'sterne', 'herzen'];
const malen = {
  punkte: (c) => streuen(34, 74, 5, ([x, y, a]) => kacheln(x, y, 60, (X, Y) => { c.beginPath(); c.arc(X, Y, 14 + a * 20, 0, 7); c.fill(); })),
  streifen: (c) => { for (let i = 0; i < 5; i++) for (const o of [-512, 0, 512]) { const x = (i + 0.5) * 102.4 + o; c.beginPath(); for (let y = -4; y <= 516; y += 8) c.lineTo(x + 15 * Math.sin((y / 512) * 4 * Math.PI + i) - 18 - 5 * Math.sin((y / 512) * 6 * Math.PI + i * 2), y); for (let y = 516; y >= -4; y -= 8) c.lineTo(x + 15 * Math.sin((y / 512) * 4 * Math.PI + i) + 18 + 6 * Math.sin((y / 512) * 4 * Math.PI + i * 3), y); c.fill(); } },
  flecken: (c) => streuen(26, 88, 9, ([x, y, a, b]) => kacheln(x, y, 80, (X, Y) => { c.beginPath(); for (let i = 0; i <= 30; i++) { const w = (i / 30) * 2 * Math.PI, r = 35 + a * 8 + 7 * Math.sin(w * 3 + b * 9) + 5 * Math.sin(w * 2 + a * 9); c.lineTo(X + Math.cos(w) * r, Y + Math.sin(w) * r); } c.fill(); })),
  sterne: (c) => streuen(26, 84, 3, ([x, y, a, b]) => kacheln(x, y, 60, (X, Y) => stern(c, X, Y, 20 + a * 16, (b - 0.5) * 1.2))),
  herzen: (c) => streuen(26, 84, 7, ([x, y, a, b]) => kacheln(x, y, 60, (X, Y) => herz(c, X, 512 - Y, 21 + a * 13, (b - 0.5) * 0.8))),
};
const musterBilder = {};
export const musterTextur = (n) => (musterBilder[n] ??= schablone(malen[n]));

let rauschBild;
export function rauschen() { // kachelbares, weiches Rauschen in vier Kanälen
  if (rauschBild) return rauschBild;
  const N = 128, d = new Uint8Array(N * N * 4);
  for (let k = 0; k < 4; k++) {
    const z = saatZufall(11 + k * 7), G = [8, 16, 32].map((g) => ({ g, w: Float32Array.from({ length: g * g }, z) }));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let s = 0, a = 0.57;
      for (const { g, w } of G) { const fx = (x / N) * g, fy = (y / N) * g, i = fx | 0, j = fy | 0; let u = fx - i, v = fy - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => w[(a % g) + g * (b % g)];
        s += a * ((q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v); a *= 0.5; }
      d[4 * (y * N + x) + k] = Math.max(0, Math.min(255, s * 255));
    }
  }
  rauschBild = new THREE.DataTexture(d, N, N); rauschBild.wrapS = rauschBild.wrapT = THREE.RepeatWrapping; rauschBild.magFilter = THREE.LinearFilter; rauschBild.minFilter = THREE.LinearMipmapLinearFilter; rauschBild.generateMipmaps = true; rauschBild.needsUpdate = true;
  return rauschBild;
}

/** Farbwelten: Körper, Rücken, Bauch, Muster, Akzent (Zacken) */
export const FARBEN = {
  gruen: ['#52b788', '#2f9674', '#f7eebb', '#1f7f66', '#ff9e5e'],
  blau: ['#58b4e5', '#3b8fd0', '#eaf7f2', '#2b6fb8', '#ffd05c'],
  lila: ['#a78be0', '#8464c8', '#f8e3ee', '#6a48b4', '#7fe0c8'],
  rosa: ['#f490ae', '#e56a92', '#fff0dc', '#cf4a7c', '#8fd8ea'],
  orange: ['#f79a4b', '#ea7430', '#fff0c4', '#cf5420', '#4fbfae'],
  gelb: ['#f8cb4c', '#eeaa2c', '#fffbe0', '#e0861c', '#ef6f6c'],
};
export const FARBNAMEN = Object.keys(FARBEN);

export function hautMaterial(pflegeTex) {
  const u = {
    uKoerper: { value: new THREE.Color() }, uRuecken: { value: new THREE.Color() }, uBauch: { value: new THREE.Color() }, uMusterF: { value: new THREE.Color() }, uAkzent: { value: new THREE.Color() },
    uMuster: { value: musterTextur('punkte') }, uMusterA: { value: 1 }, uRausch: { value: rauschen() }, uPflege: { value: pflegeTex }, uGlut: { value: 0 }, uBacken: { value: 0 }, uFlaum: { value: 0 }, uBunt: { value: 0 }, uBuntT: { value: 0 }, uKlecks: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0)) },
    uFarbP: { value: Array.from({ length: 24 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uFarbF: { value: Array.from({ length: 24 }, () => new THREE.Color('#ffffff')) }, uFarbN: { value: 0 },
    uRand: { value: new THREE.Color('#fff2d0') }, uRandA: { value: 0.35 },
  };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0 });
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 maske; attribute vec4 pi; attribute vec4 pw; uniform sampler2D uPflege; uniform float uBacken;
      varying vec3 vB; varying vec3 vBN; varying vec4 vMaske; varying vec2 vPflege;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      if (uBacken > 0.001) { vec3 bq = vec3(abs(position.x), position.yz) - vec3(0.15, 2.40, 1.53); float bw = exp(-dot(bq, bq) / 0.030); vec3 br = normalize(bq + vec3(0.13, 0.0, 0.0)); br.x *= position.x < 0.0 ? -1.0 : 1.0; transformed += br * bw * 0.17 * uBacken; } // volle Backen
      vB = position; vBN = normal; vMaske = maske;
      vPflege = texelFetch(uPflege, ivec2(int(pi.x),0),0).rg*pw.x + texelFetch(uPflege, ivec2(int(pi.y),0),0).rg*pw.y + texelFetch(uPflege, ivec2(int(pi.z),0),0).rg*pw.z + texelFetch(uPflege, ivec2(int(pi.w),0),0).rg*pw.w;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec3 uKoerper,uRuecken,uBauch,uMusterF,uAkzent,uRand; uniform float uMusterA,uGlut,uRandA,uFlaum,uBunt,uBuntT; uniform vec4 uKlecks[6]; uniform vec4 uFarbP[24]; uniform vec3 uFarbF[24]; uniform int uFarbN; uniform sampler2D uMuster,uRausch;
      varying vec3 vB; varying vec3 vBN; varying vec4 vMaske; varying vec2 vPflege; float gMatsch; float gNass;`)
      .replace('#include <color_fragment>', `
      vec3 bn = normalize(vBN);
      vec4 ra = texture2D(uRausch, vB.zy*0.55);
      float oben = smoothstep(-0.1, 0.95, bn.y + (ra.r-0.5)*0.5);
      vec3 hc = mix(uKoerper, uRuecken, oben*0.75);
      float seite = texture2D(uMuster, vec2(vB.z*0.62, vB.y*0.62)).r;
      float dach = texture2D(uMuster, vec2(vB.z*0.62, vB.x*0.62+0.31)).r;
      float mu = mix(seite, dach, smoothstep(0.62, 0.86, abs(bn.y)));
      float gesicht = smoothstep(1.42, 1.3, vB.z) + smoothstep(2.32,2.2,vB.y);
      mu = smoothstep(0.35,0.65,mu) * uMusterA * clamp(gesicht,0.0,1.0) * smoothstep(0.02,0.2,vB.y);
      float bauch = smoothstep(0.30,0.62, vMaske.x + (ra.g-0.5)*0.22);
      hc = mix(hc, uMusterF, mu*(1.0-bauch)*0.82);
      hc = mix(hc, uBauch, bauch);
      if (uBunt > 0.001) { vec3 rb = 0.55 + 0.45*cos(6.2832*(vB.z*0.42 - vB.y*0.22 + uBuntT + (ra.r-0.5)*0.12 + vec3(0.0,0.33,0.67))); hc = mix(hc, mix(rb, uBauch, bauch*0.55) * (1.0 - 0.22*mu*(1.0-bauch)), uBunt); } // Regenbogen-Zauberhut
      hc *= 0.93 + 0.14*ra.b;
      // Wangenrot
      vec3 wb = vec3(abs(vB.x)-0.3, vB.y-2.45, vB.z-1.5);
      hc = mix(hc, vec3(0.95,0.32,0.30), 0.38*smoothstep(0.13,0.02,length(wb)));
      float nl = length(vec3(abs(vB.x)-0.084, vB.y-2.59, vB.z-1.818)); hc = mix(hc, uMusterF*0.35, smoothstep(0.034,0.02,nl));
      float akz = step(0.3, vMaske.y);
      hc = mix(hc, mix(uAkzent, mix(uBauch,vec3(1.0,0.96,0.86),0.6), step(0.7,vMaske.y)), akz);
      vec3 mundF = mix(vec3(0.93,0.36,0.38), vec3(0.36,0.05,0.09), smoothstep(0.55,1.0,vMaske.z));
      hc = mix(hc, mundF, smoothstep(0.12,0.5,vMaske.z));
      vec4 rm = texture2D(uRausch, vB.zy*1.3 + vB.x*0.7);
      gMatsch = smoothstep(0.0, 0.10, vPflege.x*1.25 - rm.r*0.72 - rm.g*0.3 + 0.0) * step(0.02,vPflege.x) * (1.0-smoothstep(0.4,0.8,vMaske.z));
      if (uFarbN > 0) { float fr = (rm.g-0.5)*0.16 + (rm.b-0.5)*0.07; for (int i = 0; i < 24; i++) { if (i >= uFarbN) break; vec4 q = uFarbP[i]; if (q.w < 0.01) continue; hc = mix(hc, uFarbF[i], 0.93*smoothstep(q.w, q.w*0.86, length(vB-q.xyz)+fr)); } } // mit Farbe bemalt
      gNass = vPflege.y;
      vec3 matschF = mix(vec3(0.17,0.085,0.035), vec3(0.32,0.17,0.075), rm.b);
      hc = mix(hc, matschF, gMatsch*0.96);
      hc *= mix(1.0, 0.86, gNass*(1.0-gMatsch));
      if (uFlaum > 0.001) { float fl = smoothstep(0.42,0.72, bn.y + (rm.r-0.5)*0.9 + (ra.g-0.5)*0.5 - (1.0-uFlaum)*1.8) * (1.0-smoothstep(0.1,0.4,vMaske.z)) * (1.0-0.8*smoothstep(1.30,1.48,vB.z)); hc = mix(hc, vec3(0.80,0.865,0.955), fl*0.95); }
      for (int i=0;i<6;i++) if (uKlecks[i].w > 0.001) { float kd = distance(vB, uKlecks[i].xyz) + (rm.g-0.5)*0.22 + (ra.b-0.5)*0.12; hc = mix(hc, vec3(0.86,0.91,0.98), smoothstep(uKlecks[i].w, uKlecks[i].w*0.72, kd)); }
      float ao = vMaske.w; hc *= mix(vec3(0.62,0.50,0.56), vec3(1.0), ao);
      diffuseColor.rgb = hc;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, 0.34, max(gMatsch*0.8, max(gNass*0.8, smoothstep(0.2,0.6,vMaske.z)*0.7)));`)
      .replace('#include <opaque_fragment>', `
      float rnd = pow(1.0 - clamp(dot(normalize(vViewPosition), normal),0.0,1.0), 2.6);
      outgoingLight += uRand * hc * rnd * uRandA * (1.0 + ao) ;
      outgoingLight = mix(outgoingLight, vec3(1.0,0.93,0.66), uGlut*(0.35+0.65*rnd));
      #include <opaque_fragment>`);
  };
  return m;
}
export function faerben(u, farbe, muster) {
  const f = FARBEN[farbe] ?? FARBEN.gruen;
  u.uKoerper.value.set(f[0]); u.uRuecken.value.set(f[1]); u.uBauch.value.set(f[2]); u.uMusterF.value.set(f[3]); u.uAkzent.value.set(f[4]);
  if (muster) { u.uMuster.value = musterTextur(muster); u.uMusterA.value = 1; } else u.uMusterA.value = 0;
}
