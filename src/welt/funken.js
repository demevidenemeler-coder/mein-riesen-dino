import * as THREE from 'three';
import { zufall } from '../mathe.js';
// Ein Teilchen-System für alles: Herzen, Sterne, Staub, Tropfen, Funken, Blasen, Krümel
const N = 420, BILD = ['herz', 'stern', 'staub', 'tropfen', 'funke', 'blase', 'kruemel', 'note', 'blatt', 'flocke'];
function atlas() {
  const c = document.createElement('canvas'); c.width = 128 * 4; c.height = 128 * 4; const x = c.getContext('2d');
  BILD.forEach((n, i) => { x.save(); x.translate((i % 4) * 128 + 64, (i >> 2) * 128 + 64); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineJoin = x.lineCap = 'round'; const rad = (r, st) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); st.forEach(([p, a]) => g.addColorStop(p, `rgba(255,255,255,${a})`)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); };
    if (n === 'herz') { x.scale(46, 46); x.beginPath(); x.moveTo(0, 0.95); x.bezierCurveTo(-1.55, 0, -0.95, -1.2, 0, -0.45); x.bezierCurveTo(0.95, -1.2, 1.55, 0, 0, 0.95); x.fill(); }
    if (n === 'stern') { x.lineWidth = 16; x.beginPath(); for (let k = 0; k < 10; k++) { const r = k & 1 ? 20 : 43, a = (k / 10) * 6.283 - 1.571; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); }
    if (n === 'staub') rad(60, [[0, 0.9], [0.45, 0.55], [1, 0]]);
    if (n === 'tropfen') { x.beginPath(); x.moveTo(0, -46); x.bezierCurveTo(10, -18, 28, -4, 28, 16); x.arc(0, 16, 28, 0, Math.PI); x.bezierCurveTo(-28, -4, -10, -18, 0, -46); x.fill(); }
    if (n === 'funke') rad(60, [[0, 1], [0.18, 0.95], [0.4, 0.35], [1, 0]]);
    if (n === 'blase') { rad(50, [[0, 0.12], [0.78, 0.2], [0.93, 0.85], [1, 0]]); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-18, -20, 11, 7, -0.7, 0, 7); x.fill(); }
    if (n === 'kruemel') { x.beginPath(); for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283, r = 30 + (k % 3) * 9; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); }
    if (n === 'note') { x.beginPath(); x.ellipse(-12, 30, 19, 14, -0.4, 0, 7); x.fill(); x.lineWidth = 9; x.beginPath(); x.moveTo(5, 28); x.lineTo(5, -40); x.quadraticCurveTo(30, -30, 26, -4); x.stroke(); }
    if (n === 'blatt') { x.rotate(0.6); x.beginPath(); x.moveTo(0, -50); x.quadraticCurveTo(38, 0, 0, 50); x.quadraticCurveTo(-38, 0, 0, -50); x.fill(); }
    if (n === 'flocke') { x.lineWidth = 9; for (let k = 0; k < 6; k++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -48); x.moveTo(-14, -42); x.lineTo(0, -27); x.lineTo(14, -42); x.stroke(); } }
    x.restore(); });
  const t = new THREE.CanvasTexture(c); t.flipY = false; return t;
}
export class Funken {
  constructor(szene) {
    this.p = Array.from({ length: N }, () => ({ l: 0 })); this.i = 0; this.boden = () => -99; this.winter = 0;
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(N * 3); this.far = new Float32Array(N * 4); this.inf = new Float32Array(N * 3); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('far', new THREE.BufferAttribute(this.far, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('inf', new THREE.BufferAttribute(this.inf, 3).setUsage(THREE.DynamicDrawUsage)); this.g = g;
    this.u = { t: { value: atlas() }, px: { value: 800 }, hell: { value: 1 } };
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'attribute vec4 far; attribute vec3 inf; uniform float px; varying vec4 f; varying vec2 k; void main(){ f=far; k=inf.yz; vec4 m=modelViewMatrix*vec4(position,1.0); gl_PointSize=min(px*inf.x/-m.z,420.0); gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform sampler2D t; uniform float hell; varying vec4 f; varying vec2 k; void main(){ vec2 p=gl_PointCoord-0.5; float c=cos(k.y),s=sin(k.y); p=mat2(c,-s,s,c)*p; if(max(abs(p.x),abs(p.y))>0.49) discard; vec2 z=vec2(mod(k.x,4.0),floor(k.x/4.0)); float a=texture2D(t,(z+p+0.5)/4.0).a*f.a; if(a<0.01) discard; gl_FragColor=vec4(f.rgb*hell,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; m.renderOrder = 5; szene.add(m); this.m = m; this.aktiv = 0;
  }
  /** neues Teilchen; o: {bild, farbe, gr, leben, v:[x,y,z], streu, g (Schwerkraft), zieh, dreh, wachs, landet} */
  neu(x, y, z, o) {
    const p = this.p[this.i]; this.i = (this.i + 1) % N; const s = o.streu ?? 0; p.x = x; p.y = y; p.z = z; p.vx = (o.v?.[0] ?? 0) + zufall(-s, s); p.vy = (o.v?.[1] ?? 0) + zufall(-s, s) * 0.7; p.vz = (o.v?.[2] ?? 0) + zufall(-s, s); p.L = p.l = (o.leben ?? 1) * zufall(0.75, 1.2); p.g = o.g ?? 0; p.zieh = o.zieh ?? 0.6; p.gr = (o.gr ?? 0.2) * zufall(0.75, 1.25); p.w = o.wachs ?? 0; p.b = BILD.indexOf(o.bild); p.r = zufall(-0.4, 0.4) * (o.dreh ?? 1); p.vr = zufall(-1, 1) * (o.dreh ?? 1); p.a = o.a ?? 1; p.landet = o.landet; (p.c ??= new THREE.Color()).set(Array.isArray(o.farbe) ? o.farbe[(Math.random() * o.farbe.length) | 0] : o.farbe ?? '#fff'); if (this.winter > 0.5 && p.b === 2 && p.c.r > p.c.b * 1.12 && p.c.r > 0.5) { p.c.setRGB(0.93, 0.96, 1); p.a = Math.min(1, p.a * 1.7); } // im Winter stiebt Schnee statt Staub
  }
  stoss(n, x, y, z, o, raum = 0) { for (let i = 0; i < n; i++) this.neu(x + zufall(-raum, raum), y + zufall(-raum, raum), z + zufall(-raum, raum), o); }
  update(dt) {
    const { pos, far, inf } = this; let n = 0;
    for (let i = 0; i < N; i++) { const p = this.p[i]; if (p.l <= 0) { if (inf[3 * i] !== 0) { inf[3 * i] = 0; far[4 * i + 3] = 0; n++; } continue; } n++; p.l -= dt; const z = Math.exp(-p.zieh * dt); p.vx *= z; p.vz *= z; p.vy = p.vy * z - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.vr * dt; if (p.landet && p.y < p.landet(p.x, p.z)) { p.l = Math.min(p.l, 0.12); p.vy = 0; p.vx *= 0.3; p.vz *= 0.3; }
      const t = 1 - p.l / p.L; pos[3 * i] = p.x; pos[3 * i + 1] = p.y; pos[3 * i + 2] = p.z; far[4 * i] = p.c.r; far[4 * i + 1] = p.c.g; far[4 * i + 2] = p.c.b; far[4 * i + 3] = p.a * Math.min(1, p.l / p.L / 0.35) * Math.min(1, t * 12); inf[3 * i] = p.l > 0 ? p.gr * (1 + p.w * t) : 0; inf[3 * i + 1] = p.b; inf[3 * i + 2] = p.r; }
    if (n) for (const k of ['position', 'far', 'inf']) this.g.attributes[k].needsUpdate = true;
  }
}
