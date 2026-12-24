import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mische, saatZufall, weich } from '../mathe.js';
import { fbm } from './gelaende.js';

// Tageszeiten: 0 Tag, 1 Abend, 2 Nacht, 3 Morgen, 4 Tag
const Z = [
  { o: '#3f9fe0', m: '#9fdcf0', u: '#fff0c8', sonne: '#fff0cf', si: 3.1, hh: '#d4efff', hb: '#b4b57c', hi: 1.75, nebel: '#c3e8ea', stern: 0, wolke: '#ffffff', ws: '#b9d3e6', sy: 0.85 },
  { o: '#4b63ac', m: '#f7a78c', u: '#ffd38a', sonne: '#ffb887', si: 2.7, hh: '#e2c4e6', hb: '#b0977e', hi: 2.05, nebel: '#f3bfa2', stern: 0.15, wolke: '#ffd2b0', ws: '#b57fa6', sy: 0.36 },
  { o: '#0f1d4d', m: '#2b4486', u: '#5b73ab', sonne: '#c3d4ff', si: 1.35, hh: '#94a8e0', hb: '#4c6478', hi: 1.85, nebel: '#38538d', stern: 1, wolke: '#5d74b3', ws: '#33467f', sy: 0.7 },
  { o: '#5d95d2', m: '#ffcdb8', u: '#fff0b8', sonne: '#ffd49a', si: 2.7, hh: '#ffe1da', hb: '#9aa86c', hi: 1.55, nebel: '#f8dccb', stern: 0, wolke: '#fff1e4', ws: '#e0b3bd', sy: 0.45 },
];
for (const z of Z) for (const k of ['o', 'm', 'u', 'sonne', 'hh', 'hb', 'nebel', 'wolke', 'ws']) z[k] = new THREE.Color(z[k]);
Z.push(Z[0]);

export class Himmel {
  constructor(szene) {
    this.szene = szene; this.zeit = 0; this.trueb = 0; this.winter = 0; this.dir = new THREE.Vector3();
    this.u = { o: { value: new THREE.Color() }, m: { value: new THREE.Color() }, un: { value: new THREE.Color() }, sonne: { value: new THREE.Vector3() }, sf: { value: new THREE.Color() }, stern: { value: 0 }, t: { value: 0 }, mond: { value: 0 } };
    const kuppel = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u,
      vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.0); gl_Position=p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 o,m,un,sonne,sf; uniform float stern,t,mond;
        float h1(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
        void main(){ vec3 n=normalize(d); float y=n.y; vec3 c=mix(un,m,smoothstep(-0.02,0.16,y)); c=mix(c,o,smoothstep(0.08,0.62,y));
          float s=dot(n,sonne); c+=sf*(0.16*pow(max(s,0.0),5.0)+0.35*pow(max(s,0.0),60.0))*(1.0-mond);
          c=mix(c, vec3(1.0,0.97,0.86)*1.15, smoothstep(0.9975,0.9984,s)*(1.0-mond));
          if(mond>0.01){ vec3 md=normalize(vec3(-0.42,0.42,-0.78)); float a=dot(n,md); vec3 md2=normalize(vec3(-0.395,0.435,-0.78)); float sich=smoothstep(0.9972,0.9977,a)*(1.0-smoothstep(0.9970,0.9977,dot(n,md2))); c+=mond*(vec3(1.0,0.95,0.78)*sich*1.2+vec3(0.35,0.42,0.6)*0.35*pow(max(a,0.0),90.0)); }
          if(stern>0.01){ vec3 p=n*70.0; vec3 q=floor(p); vec3 f=fract(p)-0.5; float r=h1(q); float st=step(0.955,r)*smoothstep(0.32,0.02,length(f)); c+=stern*st*(0.6+0.4*sin(t*2.0+r*900.0))*smoothstep(0.02,0.25,y)*vec3(1.0,0.96,0.82); }
          gl_FragColor=vec4(c,1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` })); kuppel.frustumCulled = false; kuppel.renderOrder = -10; szene.add(kuppel); this.kuppel = kuppel;
    this.sonne = new THREE.DirectionalLight('#fff', 3); this.sonne.castShadow = true; this.sonne.shadow.mapSize.set(1024, 1024); this.sonne.shadow.radius = 3.5; this.sonne.shadow.bias = -0.0004; szene.add(this.sonne, this.sonne.target);
    this.hemi = new THREE.HemisphereLight('#fff', '#9b7', 1.7); szene.add(this.hemi); szene.fog = new THREE.Fog('#cfe8e6', 60, 330);
    // Berge als weiche Schichten
    const zf = saatZufall(4); this.berge = [0, 1].map((k) => { const n = 220, R = 215 + k * 70, pos = [], idx = [], f = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, h = (k ? 34 : 17) * (0.55 + 0.34 * Math.sin(a * (3 + k) + k * 2) + 0.2 * Math.sin(a * (7 + k * 2) + 1) + 0.11 * Math.sin(a * 13 + k) + 0.05 * Math.sin(a * 29)); pos.push(Math.cos(a) * R, h, Math.sin(a) * R, Math.cos(a) * R, -20, Math.sin(a) * R); f.push(1, 0); if (i < n) { const v = i * 2; idx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('hh', new THREE.Float32BufferAttribute(f, 1)); g.setIndex(idx); const u = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } };
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: 'attribute float hh; varying float v; void main(){ v=position.y/36.0; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: 'uniform vec3 a,b; varying float v; void main(){ gl_FragColor=vec4(mix(b,a,smoothstep(0.0,0.75,v)),1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; szene.add(m); return { m, u, k }; });
    // Wolken
    const wg = () => { const l = []; const n = 6 + (zf() * 4 | 0); for (let i = 0; i < n; i++) { const g = new THREE.IcosahedronGeometry(1, 2), r = (1 - Math.abs(i / (n - 1) - 0.5) * 1.1) * 7 + 2.4; g.scale(r * 1.15, r * 0.78, r); g.translate((i / (n - 1) - 0.5) * 34, r * 0.32 + zf() * 1.5, (zf() - 0.5) * 7); l.push(g); } const g = mergeGeometries(l); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) * 0.25); return g; };
    this.wu = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, l: { value: new THREE.Vector3() }, nb: { value: new THREE.Color() } };
    const wm = new THREE.ShaderMaterial({ uniforms: this.wu, vertexShader: 'varying vec3 n; varying float y; void main(){ n=normalize(mat3(modelMatrix)*normal); y=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: 'uniform vec3 a,b,l,nb; varying vec3 n; varying float y; void main(){ float t=smoothstep(-0.5,0.9,dot(normalize(n),l)*0.6+n.y*0.45)*0.75+0.25*smoothstep(-1.0,7.0,y); vec3 c=mix(b,a,t); gl_FragColor=vec4(mix(c,nb,0.16),1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    const formen = [wg(), wg(), wg()]; this.wolken = Array.from({ length: 11 }, (_, i) => { const m = new THREE.Mesh(formen[i % 3], wm); const a = (i / 11) * 6.283 + zf() * 0.4, r = 150 + zf() * 55; m.userData = { a, r, v: 0.0016 + zf() * 0.0016 }; m.position.set(Math.cos(a) * r, 46 + zf() * 34, Math.sin(a) * r); m.rotation.y = -a + Math.PI / 2; m.scale.setScalar(0.8 + zf() * 0.75); szene.add(m); return m; });
    // Glühwürmchen
    const gn = 46, gp = new Float32Array(gn * 3), gs = new Float32Array(gn); for (let i = 0; i < gn; i++) { gp.set([(zf() - 0.5) * 2, zf(), (zf() - 0.5) * 2], 3 * i); gs[i] = zf() * 9; } const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); gg.setAttribute('s', new THREE.BufferAttribute(gs, 1));
    this.gu = { t: { value: 0 }, a: { value: 0 }, r: { value: 8 }, px: { value: 800 } }; this.gluehen = new THREE.Points(gg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.gu, vertexShader: 'attribute float s; uniform float t,r,px; varying float v; void main(){ vec3 p=position*vec3(r,r*0.35,r); p+=vec3(sin(t*0.5+s*3.0),sin(t*0.7+s*5.0)*0.4,cos(t*0.43+s*4.0))*r*0.12; v=0.5+0.5*sin(t*1.6+s*7.0); vec4 m=modelViewMatrix*vec4(p,1.0); gl_PointSize=clamp(px*r*0.018/-m.z,2.0,40.0); gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform float a; varying float v; void main(){ float d=length(gl_PointCoord-0.5)*2.0; float g=exp(-d*d*5.0)+0.8*smoothstep(0.28,0.1,d); gl_FragColor=vec4(vec3(0.95,1.0,0.42)*g*a*v,1.0); }' })); this.gluehen.frustumCulled = false; szene.add(this.gluehen);
    this.setze(0);
  }
  setze(z) {
    this.zeit = z; const i = Math.min(3, Math.floor(z)), t = z - i, a = Z[i], b = Z[i + 1], u = this.u;
    u.o.value.lerpColors(a.o, b.o, t); u.m.value.lerpColors(a.m, b.m, t); u.un.value.lerpColors(a.u, b.u, t); u.sf.value.lerpColors(a.sonne, b.sonne, t); u.stern.value = mische(a.stern, b.stern, t); u.mond.value = weich(1.45, 2, z) * weich(3, 2.5, z);
    this.sonne.color.copy(u.sf.value); this.sonne.intensity = mische(a.si, b.si, t); this.hemi.color.lerpColors(a.hh, b.hh, t); this.hemi.groundColor.lerpColors(a.hb, b.hb, t); this.hemi.intensity = mische(a.hi, b.hi, t); this.szene.fog.color.lerpColors(a.nebel, b.nebel, t);
    const r = this.trueb; if (r > 0) { u.o.value.lerp(TRUEB.o, r * 0.72); u.m.value.lerp(TRUEB.m, r * 0.72); u.un.value.lerp(TRUEB.u, r * 0.72); u.sf.value.multiplyScalar(1 - 0.8 * r); this.sonne.intensity *= 1 - 0.55 * r; this.hemi.intensity *= 1 + 0.06 * r; this.hemi.color.lerp(TRUEB.m, r * 0.4); this.szene.fog.color.lerp(TRUEB.n, r * 0.7); }
    const tag = [1, 0.8, 0.22, 0.9, 1], hl = mische(tag[i], tag[i + 1], t), wi = this.winter; if (wi > 0) { u.o.value.lerp(FARBE.copy(WINTER.o).multiplyScalar(hl), 0.35 * wi); u.m.value.lerp(FARBE.copy(WINTER.m).multiplyScalar(hl), 0.4 * wi * hl); u.un.value.lerp(FARBE.copy(WINTER.u).multiplyScalar(hl), 0.45 * wi * hl); this.szene.fog.color.lerp(FARBE.copy(WINTER.n).multiplyScalar(hl), 0.55 * wi * hl); this.hemi.groundColor.lerp(FARBE.copy(WINTER.b).multiplyScalar(mische(0.45, 1, hl)), 0.75 * wi); this.sonne.intensity *= 1 - 0.02 * wi; this.hemi.intensity *= 1 - 0.27 * wi; }
    this.dir.set(-0.62, mische(a.sy, b.sy, t), 0.62).normalize(); u.sonne.value.set(-0.55, mische(a.sy, b.sy, t) * 0.62 + 0.02, -0.8).normalize();
    this.wu.a.value.lerpColors(a.wolke, b.wolke, t); this.wu.b.value.lerpColors(a.ws, b.ws, t); if (r > 0) { this.wu.a.value.lerp(TRUEB.w, r * 0.6); this.wu.b.value.lerp(TRUEB.o, r * 0.6); } this.wu.nb.value.copy(u.m.value); this.wu.l.value.copy(this.dir);
    for (const { u: q, k } of this.berge) { q.a.value.copy(u.o.value).lerp(this.szene.fog.color, k ? 0.62 : 0.42).lerp(FARBE.copy(GRUEN).lerp(WEISS, wi).multiplyScalar(mische(1, hl, wi)), mische(k ? 0.05 : 0.22, k ? 0.3 : 0.55, wi)); q.b.value.copy(this.szene.fog.color).lerp(u.un.value, 0.3); }
    this.hell = mische([1, 0.86, 0.5, 0.95, 1][i], [1, 0.86, 0.5, 0.95, 1][i + 1], t) * (1 - 0.16 * r); this.gu.a.value = u.stern.value * 0.95;
  }
  update(dt, fokus, radius, kamera) {
    this.u.t.value += dt; this.gu.t.value += dt; this.kuppel.position.copy(kamera.position); this.gluehen.position.copy(fokus); this.gu.r.value = radius * 1.5;
    for (const w of this.wolken) { const d = w.userData; d.a += d.v * dt; w.position.x = Math.cos(d.a) * d.r; w.position.z = Math.sin(d.a) * d.r; w.rotation.y = -d.a + Math.PI / 2; }
    const s = this.sonne, c = s.shadow.camera, r = radius * 1.25; // Schattenkarte folgt dem Dino, auf Bildpunkte gerundet
    if (Math.abs(c.right - r) > r * 0.02) { c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 90 + r * 3; c.updateProjectionMatrix(); s.shadow.normalBias = 0.012 + r * 0.0032; }
    const px = (2 * r) / 1024; s.target.position.set(Math.round(fokus.x / px) * px, Math.round(fokus.y / px) * px, Math.round(fokus.z / px) * px); s.position.copy(this.dir).multiplyScalar(45 + r * 1.5).add(s.target.position);
  }
}
const TRUEB = { o: new THREE.Color('#6f93b8'), m: new THREE.Color('#a9c3d6'), u: new THREE.Color('#d5e2e4'), n: new THREE.Color('#b4cad4'), w: new THREE.Color('#d3dfe9') };
const GRUEN = new THREE.Color('#5fa06f'), WEISS = new THREE.Color('#f3f8ff'), FARBE = new THREE.Color();
const WINTER = { o: new THREE.Color('#6fb2e8'), m: new THREE.Color('#c3e4f6'), u: new THREE.Color('#fbeee6'), n: new THREE.Color('#d9ebf6'), b: new THREE.Color('#cfe0f2') };
