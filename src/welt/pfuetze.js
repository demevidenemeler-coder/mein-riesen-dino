import * as THREE from 'three';
import { std } from './dinge.js';
import { kugel, netz, augen, mund } from './riff.js';
import { rauschen } from '../dino/haut.js';
import { hoehe } from './gelaende.js';
import { wind } from './pflanzen.js';
// Regenpfützen mit Himmel darin und der kleine Frosch, der in ihnen wohnt
const N = 64, R = 9, rand = (a, k) => 1 + 0.11 * Math.sin(a * 3 + 1 + k * 2.1) + 0.07 * Math.sin(a * 5 + k * 1.3) + 0.03 * Math.sin(a * 9 + k);
/** eine Pfütze; auf(x, z, r) legt sie auf den Boden, u.fuell 0…1 lässt sie wachsen und trocknen */
export function pfuetze(himmel, nr) {
  const pos = [], uu = [], idx = []; for (let j = 0; j <= R; j++) for (let i = 0; i <= N; i++) { const a = (i / N) * 6.28318, u = j / R; pos.push(Math.cos(a) * u * rand(a, nr), 0, Math.sin(a) * u * rand(a, nr) * 0.86); uu.push(u); if (j < R && i < N) { const v = j * (N + 1) + i; idx.push(v, v + 1, v + N + 1, v + 1, v + N + 2, v + N + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uu', new THREE.Float32BufferAttribute(uu, 1)); g.setIndex(idx);
  const u = { t: wind.uZeit, uR: { value: rauschen() }, o: himmel.u.o, m: himmel.u.m, sf: himmel.u.sf, sd: himmel.u.sonne, hell: { value: 1 }, fuell: { value: 0 }, regen: { value: 0 }, r0: { value: 1 }, ringe: { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, 0, -99, 1)) } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: u,
    vertexShader: 'attribute float uu; varying float vu; varying vec3 w; void main(){ vu=uu; vec4 p=modelMatrix*vec4(position,1.0); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying float vu; varying vec3 w; uniform float t,hell,fuell,regen,r0; uniform sampler2D uR; uniform vec3 o,m,sf,sd; uniform vec4 ringe[5];
      vec2 h2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5); }
      void main(){ vec2 q=w.xz/r0; float n=texture2D(uR,q*0.31).r*0.6+texture2D(uR,q*0.9+0.4).g*0.4; float d=vu+(n-0.5)*0.24, wasser=smoothstep(fuell,fuell-0.10,d), nass=smoothstep(fuell+0.13,fuell-0.02,d); if(nass<0.01||fuell<0.02) discard;
        vec2 k=(texture2D(uR,q*0.5+t*vec2(0.035,0.02)).rg+texture2D(uR,q*1.1-t*vec2(0.03,0.04)).gb-1.0)*0.22; float licht=0.0;
        for(int i=0;i<5;i++){ vec4 e=ringe[i]; float al=t-e.z; if(al<0.0||al>1.9) continue; vec2 ab=(w.xz-e.xy)/r0; float l=length(ab), z=al*1.05; float s=(sin((l-z)*26.0)*exp(-pow((l-z+0.12)*5.0,2.0)))*(1.0-al/1.9)*e.w; k+=ab/(l+0.01)*s*0.9; licht+=max(s,0.0); }
        if(regen>0.01) for(int j=0;j<2;j++){ float fj=float(j); vec2 g=q*(5.0+fj*2.0)+fj*3.7, z=floor(g); vec2 r1=h2(z+fj*9.0); float al=fract(t*(0.9+r1.x*0.6)+r1.y); vec2 mi=h2(z+floor(t*(0.9+r1.x*0.6)+r1.y)*1.7)*0.5+0.25, ab=fract(g)-mi; float l=length(ab), s=exp(-pow((l-al*0.34)*24.0,2.0))*(1.0-al)*regen; k+=ab/(l+0.01)*s*0.8; licht+=s*0.6; }
        vec3 nn=normalize(vec3(k.x,1.0,k.y)), v=normalize(cameraPosition-w); float fr=pow(1.0-max(dot(nn,v),0.0),2.2); vec3 rf=reflect(-v,nn);
        vec3 him=mix(m,o,smoothstep(0.05,0.75,rf.y+k.x*0.8)); vec3 tief=vec3(0.20,0.33,0.36)*hell; vec3 c=mix(tief,him,clamp(0.42+0.58*fr,0.0,1.0)); c+=vec3(1.0)*licht*0.42*hell; c+=sf*pow(max(dot(rf,sd),0.0),60.0)*0.7; float saum=smoothstep(fuell-0.20,fuell-0.05,d)*wasser; c=mix(c,vec3(0.92,0.98,1.0)*hell,saum*0.35);
        vec3 erde=vec3(0.23,0.19,0.10)*hell; gl_FragColor=vec4(mix(erde,c,wasser),mix(nass*0.5,0.93,wasser));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  m.renderOrder = 1; m.visible = false; let nrR = 0;
  return { m, u, x: 0, z: 0, r: 1, y: 0,
    auf(x, z, r) { this.x = x; this.z = z; this.r = r; u.r0.value = r; const y = (this.y = hoehe(x, z)), p = g.attributes.position; m.position.set(x, y + 0.02, z); m.scale.set(r, 1, r); for (let i = 0; i < p.count; i++) p.setY(i, hoehe(x + p.getX(i) * r, z + p.getZ(i) * r) - y); p.needsUpdate = true; g.computeBoundingSphere(); },
    ring(x, z, s = 1) { u.ringe.value[nrR].set(x, z, wind.uZeit.value, s); nrR = (nrR + 1) % 5; } };
}

/** Frosch, etwa 1 breit, schaut nach +z; userData: k (Körper), hinten (Sprungbeine), kehle (Schallblase), lid */
export function frosch() {
  const o = new THREE.Group(), k = new THREE.Group(), M = std({ vertexColors: true, roughness: 0.32 }), G = '#62c04a', H = '#e6f3a8', T = '#3f9a3a';
  const l = [kugel(0.5, 0, 0.42, -0.06, G, 1, 0.76, 1.08, 26), kugel(0.44, 0, 0.62, 0.24, G, 1.16, 0.76, 1, 26), kugel(0.41, 0, 0.42, 0.26, H, 1.04, 0.78, 0.98, 22)];
  for (const s of [1, -1]) { l.push(kugel(0.185, s * 0.26, 0.9, 0.26, G, 1, 1, 1, 16), kugel(0.075, s * 0.46, 0.55, 0.5, '#ff9d8a', 1, 0.8, 0.6, 10), kugel(0.13, s * 0.34, 0.2, 0.44, G, 0.8, 1.35, 0.85, 12)); for (const q of [-0.09, 0, 0.09]) l.push(kugel(0.06, s * 0.37 + q, 0.035, 0.58 - Math.abs(q) * 0.5, T, 0.8, 0.5, 1.4, 8)); }
  for (const [x, y, z, r] of [[0.16, 0.86, -0.18, 0.07], [-0.2, 0.82, -0.26, 0.09], [0.05, 0.74, -0.42, 0.08], [-0.02, 0.93, -0.02, 0.05], [0.33, 0.68, -0.3, 0.06]]) l.push(kugel(r, x, y - 0.06, z, T, 1.2, 0.45, 1.2, 10));
  l.push(...augen(0.135, 0.255, 0.94, 0.335, 0.2), mund(0.25, 0.7, 0.645, '#2f6b2c', 1.7)); const leib = netz(l, M); leib.receiveShadow = true; k.add(leib);
  const kehle = netz([kugel(0.2, 0, 0, 0, '#f4f7c4', 1.2, 0.9, 1, 16)], M); kehle.position.set(0, 0.42, 0.56); kehle.scale.setScalar(0.4); k.add(kehle);
  const lid = netz([1, -1].map((s) => kugel(0.15, s * 0.255, 0, 0, '#4fae3f', 1, 1, 1, 14)), M); lid.position.set(0, 0.94, 0.325); lid.scale.setScalar(0.6); k.add(lid);
  const hinten = new THREE.Group(), b = []; for (const s of [1, -1]) { b.push(kugel(0.24, s * 0.42, 0, 0.0, G, 0.72, 0.92, 1.25, 16), kugel(0.12, s * 0.52, -0.16, 0.12, G, 0.8, 0.8, 1.7, 12)); for (const q of [-0.1, 0, 0.1]) b.push(kugel(0.065, s * 0.55 + q, -0.21, 0.34 - Math.abs(q) * 0.6, T, 0.8, 0.5, 1.7, 8)); } hinten.add(netz(b, M)); hinten.position.set(0, 0.25, -0.2); k.add(hinten); o.add(k); o.userData = { k, hinten, kehle, lid }; return o;
}
