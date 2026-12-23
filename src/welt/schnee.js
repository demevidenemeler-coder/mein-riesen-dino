import * as THREE from 'three';
import { klemme } from '../mathe.js';
import { rauschen } from '../dino/haut.js';
// Schnee über der ganzen Welt: uSchnee 0 = Sommer, 1 = alles weiß. Dazu Spuren im Schnee und die Flocken.
const N = 384, WEIT = 56, NAH = WEIT / 2 - 5; // Spurenkarte: Bildpunkte, Meter (wiederholt sich, wandert mit)
const karte = new Uint8Array(N * N); const bild = new THREE.DataTexture(karte, N, N, THREE.RedFormat); bild.wrapS = bild.wrapT = THREE.RepeatWrapping; bild.magFilter = bild.minFilter = THREE.LinearFilter; bild.needsUpdate = true;
export const schnee = { uSchnee: { value: 0 }, tSpur: { value: bild }, uSpurM: { value: new THREE.Vector2() } };
export const SCHNEEWEISS = 'vec3(0.87,0.915,0.985)';
/** weiße Hauben auf allem, was nach oben zeigt; mat: Lambert oder Standard, auch mit eigenem onBeforeCompile */
export function verschneit(mat, menge = 1) {
  const alt = mat.onBeforeCompile, key = mat.customProgramCacheKey?.bind(mat), name = 'schnee' + menge + (alt ? alt.toString().length : ''); mat.customProgramCacheKey = () => name + (key ? key() : '');
  mat.onBeforeCompile = function (s, r) {
    alt?.call(this, s, r); s.uniforms.uSchnee = schnee.uSchnee; s.uniforms.uRS = { value: rauschen() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vSn; varying vec3 vSw;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 sN = normal; vec4 sP = vec4(position,1.0);
      #ifdef USE_INSTANCING
        sN = mat3(instanceMatrix)*sN; sP = instanceMatrix*sP;
      #endif
      vSn = normalize(mat3(modelMatrix)*sN).y; vSw = (modelMatrix*sP).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSchnee; uniform sampler2D uRS; varying float vSn; varying vec3 vSw;').replace('#include <normal_fragment_begin>', `
      if(uSchnee>0.001){ float sr = texture2D(uRS, vSw.xz*0.55+vSw.y*0.31).r; float sd = smoothstep(0.30,0.52, vSn*(gl_FrontFacing?1.0:-1.0) + (sr-0.5)*0.75 - (1.0-uSchnee)*1.7); diffuseColor.rgb = mix(diffuseColor.rgb, ${SCHNEEWEISS}, sd*${(0.96 * menge).toFixed(2)}); }
      #include <normal_fragment_begin>`);
  };
  mat.needsUpdate = true; return mat;
}
/** alle Materialien eines Gegenstands */
export function verschneien(o, menge) { const da = new Set(); o.traverse((m) => { for (const k of [m.material ?? []].flat()) if (!da.has(k) && !k.transparent && (k.isMeshStandardMaterial || k.isMeshLambertMaterial)) { da.add(k); verschneit(k, menge); } }); return o; }

/** Spuren: Fußstapfen und Rollbahnen drücken sich in den Schnee */
export class Spuren {
  constructor() { this.neu = false; this.t = 0; this.leer = true; }
  druck(x, z, r, tief = 1) {
    if (schnee.uSchnee.value < 0.35) return; const m = schnee.uSpurM.value; if (Math.abs(x - m.x) > NAH || Math.abs(z - m.y) > NAH) return; const k = N / WEIT, cx = x * k, cz = z * k, rr = Math.max(r * k, 0.75), w = Math.ceil(rr + 1);
    for (let j = Math.floor(cz) - w; j <= cz + w; j++) for (let i = Math.floor(cx) - w; i <= cx + w; i++) { const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cz), a = klemme((rr + 0.6 - d) / 1.5) * tief * 255; if (a <= 0) continue; const q = (((j % N) + N) % N) * N + (((i % N) + N) % N); if (karte[q] < a) karte[q] = a; } this.neu = true; this.leer = false;
  }
  weg() { if (this.leer) return; karte.fill(0); this.leer = true; this.neu = true; }
  /** weicht: 0…1 je Sekunde, so schnell schneien die Spuren wieder zu */
  update(dt, x, z, weicht = 0) {
    const m = schnee.uSpurM.value; if (Math.abs(x - m.x) > 5 || Math.abs(z - m.y) > 5) { const ax = m.x, az = m.y; m.set(x, z); if (!this.leer) { const w = WEIT / N, h = WEIT / 2, alt = (p, a) => { let d = (p - a) % WEIT; if (d > h) d -= WEIT; if (d < -h) d += WEIT; return a + d; }; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = j * N + i; if (karte[q] && (Math.abs(alt((i + 0.5) * w, ax) - x) > h || Math.abs(alt((j + 0.5) * w, az) - z) > h)) karte[q] = 0; } this.neu = true; } }
    this.t -= dt; if (this.t > 0) return; this.t = 0.05; if (weicht && !this.leer) { this.rest = (this.rest ?? 0) + weicht * 255 * 0.05; const r = this.rest | 0; if (r) { this.rest -= r; for (let q = 0; q < karte.length; q++) if (karte[q]) karte[q] = Math.max(0, karte[q] - r); this.neu = true; } } if (this.neu) { this.neu = false; bild.needsUpdate = true; }
  }
}
/** GLSL für das Gelände: vW Weltpunkt, r1 r2 Rauschen, bo Bodenbild */
export const SCHNEE_KOPF = 'uniform float uSchnee; uniform sampler2D tSpur; uniform vec2 uSpurM; float spurT(vec2 p){ return texture2D(tSpur, p*' + (1 / WEIT).toFixed(8) + ').r; }';
export const schneeBoden = (see) => `if(uSchnee>0.001){ float sn=r2.g*0.55+r1.r*0.35+0.03; float sd=smoothstep(sn,sn+0.16,uSchnee*1.15); float amSee=1.0-smoothstep(${(see.r * 1.5).toFixed(1)},${(see.r * 1.7).toFixed(1)},distance(vW.xz,vec2(${see.x.toFixed(1)},${see.z.toFixed(1)}))); sd*=mix(1.0,smoothstep(${(see.y + 0.02).toFixed(2)},${(see.y + 0.16).toFixed(2)},vW.y+(r2.r-0.5)*0.12),amSee);
  float hl=smoothstep(0.03,0.22,dot(bo.rgb,vec3(0.3,0.6,0.1))); vec3 sf=${SCHNEEWEISS}*(0.90+0.10*hl)*(0.93+0.12*r1.g); vec2 dm=abs(vW.xz-uSpurM); float nah=1.0-smoothstep(${(NAH - 3).toFixed(1)},${NAH.toFixed(1)},max(dm.x,dm.y)); if(nah>0.0){ float t0=spurT(vW.xz), t1=spurT(vW.xz+vec2(0.17,-0.17)), t2=spurT(vW.xz-vec2(0.17,-0.17)); sf*=mix(vec3(1.0),vec3(0.70,0.79,0.93),t0*nah); sf*=1.0+clamp((t2-t1)*0.30,-0.22,0.14)*nah; }
  diffuseColor.rgb=mix(diffuseColor.rgb,sf,sd); }`;

/** Flocken, ganz auf der Grafikkarte bewegt; u: menge, mitte, raum, s */
export function flocken() {
  const n = 460, g = new THREE.InstancedBufferGeometry(), z = new Float32Array(n * 4); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (let i = 0; i < n * 4; i++) z[i] = Math.random(); g.setAttribute('z', new THREE.InstancedBufferAttribute(z, 4)); g.instanceCount = n;
  const u = { t: { value: 0 }, menge: { value: 0 }, mitte: { value: new THREE.Vector3() }, raum: { value: new THREE.Vector3(8, 6, 6) }, s: { value: 1 }, hell: { value: 1 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: `attribute vec4 z; uniform float t,menge,s; uniform vec3 mitte,raum; varying vec2 q; varying float a;
    void main(){ float f=t*(0.10+0.07*z.w); float hoch=fract(z.y-f); vec3 w=vec3(z.x,hoch,z.z); w.x=fract(z.x+mitte.x*0.0); vec3 p=mitte+vec3((w.x-0.5)*raum.x,hoch*raum.y,(w.z-0.5)*raum.z); p.x+=sin(t*(0.7+z.z)+z.w*40.0)*0.22*s; p.z+=cos(t*(0.6+z.x)+z.y*40.0)*0.18*s;
      float an=step(fract(z.w*7.31),menge); float gr=(0.034+0.034*z.x*z.x)*s*an; vec4 v=viewMatrix*vec4(p,1.0); v.xy+=position.xy*gr; q=position.xy; a=smoothstep(1.0,0.88,hoch)*smoothstep(0.0,0.05,hoch); gl_Position=projectionMatrix*v; }`, fragmentShader: `varying vec2 q; varying float a; uniform float hell; void main(){ float r=length(q); float f=smoothstep(1.0,0.45,r); if(f*a<0.01) discard; gl_FragColor=vec4(vec3(1.0)*hell,f*a*0.95);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.visible = false; m.renderOrder = 4; m.userData.u = u; return m;
}
