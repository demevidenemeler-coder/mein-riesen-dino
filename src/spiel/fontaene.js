import * as THREE from 'three';
import { SEE, hoehe } from '../welt/gelaende.js';
import { bogenNetz } from './wetter.js';
import { klemme, naehern, mische, weich, zufall, winkel, waehle } from '../mathe.js';
const v = new THREE.Vector3(), w = new THREE.Vector3(), G = 13, TROPFEN = 170, SAEULEN = 5;
const WASSER = ['#dff6ff', '#a9e2f5', '#ffffff'];
const FARBE = '#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
// Flugbahn auf der Grafikkarte: k = Stelle im Strahl (0 Maul … 1 Aufschlag). Hinten hängt der Strahl der Bewegung nach.
const BAHN = `uniform vec3 p0,p1,v0,v1; uniform float von,bis,t;
  vec3 ort(float a,float k,vec3 streu){ vec3 V=mix(v0,v1,k)+streu; return mix(p0,p1,k)+V*a-vec3(0.0,${(G / 2).toFixed(2)}*a*a,0.0); }
  vec3 richtung(float a,float k){ return mix(v0,v1,k)-vec3(0.0,${G.toFixed(1)}*a,0.0); }`;
/** Im See trinken, Backen voll, dann eine Fontäne, die dem Finger folgt */
export class Fontaene {
  constructor(sp) {
    this.sp = sp; this.kraft = 0; this.phase = 'weg'; this.zeit = 0; this.ziel = new THREE.Vector3(); this.zielAlt = new THREE.Vector3(); this.maul = new THREE.Vector3(); this.maulAlt = new THREE.Vector3(); this.T = 1.4; this.TA = 1.4; this.spritzT = 0; this.heb = new Float32Array(SAEULEN); this.hebT = new Float32Array(SAEULEN); this.drall = new Float32Array(SAEULEN); this.letzte = -99;
    this.u = { p0: { value: this.maul }, p1: { value: this.maulAlt }, v0: { value: new THREE.Vector3() }, v1: { value: new THREE.Vector3() }, von: { value: 0 }, bis: { value: 0 }, T: { value: 1.4 }, t: { value: 0 }, hell: { value: 1 } };
    this._strahl(); this._tropfen(); this._saeulen(); this.bu = { da: { value: 0 }, weit: { value: 1.2 }, puls: { value: 0 }, ort: { value: 0 } }; this.bogen = bogenNetz(this.bu); this.bogen.renderOrder = 3; sp.szene.add(this.bogen);
  }
  _strahl() { // fünf dünne Stränge, die umeinander flattern
    const g = new THREE.InstancedBufferGeometry(), N = 26, p = [], ix = []; for (let i = 0; i <= N; i++) { p.push(-1, i / N, 0, 1, i / N, 0); if (i < N) { const a = 2 * i; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const z = new Float32Array(20); for (let i = 0; i < 20; i++) z[i] = Math.random(); g.setAttribute('z', new THREE.InstancedBufferAttribute(z, 4)); g.instanceCount = 5;
    const m = (this.strahl = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, uniforms: this.u, vertexShader: `attribute vec4 z; uniform float T; varying vec2 q; varying float r,ende; ${BAHN}
      void main(){ float a=mix(von,bis,position.y), k=clamp(a/T,0.0,1.0); vec3 st=(z.xyz-0.5)*1.5+0.35*vec3(sin(t*9.0+z.x*30.0-a*7.0),sin(t*7.0+z.y*30.0-a*6.0),cos(t*8.0+z.z*30.0-a*7.0)); vec3 p=ort(a,k,st); vec3 s=normalize(cross(cameraPosition-p,richtung(a,k)));
        p+=s*position.x*(0.17+0.30*smoothstep(0.0,0.5,k)+0.12*z.w)*smoothstep(0.0,0.04,bis-von); q=vec2(position.x,a); r=z.w; ende=mix(1.0,smoothstep(0.0,0.3,position.y),step(0.001,von))*mix(1.0,smoothstep(1.0,0.7,position.y),step(bis,T-0.01)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0); }`, fragmentShader: `uniform float t,T,hell; varying vec2 q; varying float r,ende;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ float k=clamp(q.y/T,0.0,1.0), x=abs(q.x); float s=n(vec2(q.x*2.4+r*50.0,(q.y-t)*7.0)), fein=n(vec2(q.x*5.0+r*90.0,(q.y-t)*15.0)); float dicht=1.0-smoothstep(0.35,1.0,x); float loch=smoothstep(0.10+0.42*k,0.55+0.35*k,s*0.65+fein*0.45+0.25*(1.0-x));
        vec3 c=mix(vec3(0.22,0.66,0.86),vec3(0.93,0.99,1.0),clamp(0.25+0.75*smoothstep(0.42,0.80,s*0.5+fein*0.5)+0.35*k,0.0,1.0)); gl_FragColor=vec4(c*hell,ende*dicht*mix(0.92,loch*0.85,smoothstep(0.02,0.35,k)));
        ${FARBE} }` }))); m.frustumCulled = false; m.visible = false; m.renderOrder = 4; this.sp.szene.add(m);
  }
  _tropfen() {
    const g = new THREE.InstancedBufferGeometry(), z = new Float32Array(TROPFEN * 4); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (let i = 0; i < z.length; i++) z[i] = Math.random(); g.setAttribute('z', new THREE.InstancedBufferAttribute(z, 4)); g.instanceCount = TROPFEN;
    const m = (this.tropfen = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, uniforms: this.u, vertexShader: `attribute vec4 z; uniform float T; varying vec2 q; varying float f; ${BAHN}
      void main(){ float L=T*1.12, a=fract(z.x+t/L)*L, k=clamp(a/T,0.0,1.0); float da=step(von,a)*step(a,bis+0.05); vec3 st=(z.yzw-0.5)*vec3(3.4,3.0,3.4); vec3 p=ort(a,k,st), d=normalize(richtung(a,k)); vec3 s=normalize(cross(cameraPosition-p,d)); float gr=(0.045+0.12*z.w*z.w)*da;
        p+=s*position.x*gr+d*position.y*gr*(1.5+z.y); q=position.xy; f=z.y; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0); }`, fragmentShader: `uniform float hell; varying vec2 q; varying float f; void main(){ float r=length(vec2(q.x*(1.0-0.45*q.y),q.y)); float a=smoothstep(1.0,0.72,r); if(a<0.02) discard; vec3 c=mix(vec3(0.55,0.86,0.97),vec3(1.0),smoothstep(0.75,0.1,length(q-vec2(-0.25,0.3)))*0.9+f*0.3); gl_FragColor=vec4(c*hell,a*0.92);
        ${FARBE} }` }))); m.frustumCulled = false; m.visible = false; m.renderOrder = 4; this.sp.szene.add(m);
  }
  _saeulen() { // kleine Sprudel, auf denen die Enten tanzen
    const g = new THREE.CylinderGeometry(0.62, 1, 1, 12, 5, true); g.translate(0, 0.5, 0); const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, uniforms: { t: this.u.t, hell: this.u.hell }, vertexShader: `uniform float t; varying vec2 q; varying float ra; void main(){ q=uv; vec3 p=position; p.xz*=1.0+0.13*sin(p.y*9.0-t*13.0+p.x*3.0)+0.25*smoothstep(0.8,1.0,p.y); vec4 m=modelViewMatrix*vec4(p,1.0); ra=abs(normalize(normalMatrix*normal).z); gl_Position=projectionMatrix*m; }`,
      fragmentShader: `uniform float t,hell; varying vec2 q; varying float ra; void main(){ float s=0.5+0.5*sin(q.x*38.0+sin(q.y*9.0-t*9.0)*1.6), z=0.5+0.5*sin(q.y*22.0-t*17.0+q.x*12.6); vec3 c=mix(vec3(0.30,0.72,0.89),vec3(0.95,1.0,1.0),clamp(0.55*s+0.45*z+0.3*q.y,0.0,1.0)); gl_FragColor=vec4(c*hell,mix(0.45,0.82,ra)*smoothstep(0.0,0.08,q.y));
        ${FARBE} }` });
    this.saeulen = Array.from({ length: SAEULEN }, () => { const m = new THREE.Mesh(g, mat); m.visible = false; m.renderOrder = 4; this.sp.szene.add(m); return m; });
  }
  get an() { return this.phase !== 'weg'; }
  imSee() { const d = this.sp.dino.pos; return Math.hypot(d.x - SEE.x, d.z - SEE.z) < SEE.r * 1.15 && hoehe(d.x, d.z) < SEE.y - 0.45; }
  /** Wo zeigt der Finger hin? Wasserspiegel, Land oder Himmel */
  _finger(out) {
    const sp = this.sp, r = sp.finger.ray, o = r.origin, q = r.direction, d = sp.dino.pos; let ok = false; if (q.y < -0.01) { const t = (SEE.y - o.y) / q.y; out.copy(o).addScaledVector(q, t); if (hoehe(out.x, out.z) < SEE.y) ok = true; } if (!ok && !sp.boden(out)) { const l = Math.hypot(q.x, q.z) || 1; out.set(o.x + (q.x / l) * 60, SEE.y, o.z + (q.z / l) * 60); }
    const dx = out.x - d.x, dz = out.z - d.z, l = Math.hypot(dx, dz) || 1, k = klemme(l, 7.5, 27); out.set(d.x + (dx / l) * k, 0, d.z + (dz / l) * k); out.y = Math.max(SEE.y, hoehe(out.x, out.z)); return out;
  }
  _bahn(aus, ziel, T, von) { return aus.set((ziel.x - von.x) / T, (ziel.y - von.y) / T + 0.5 * G * T, (ziel.z - von.z) / T); }
  kamera(nah, tempo = 1.1) { // Seite, auf der die Kamera ohnehin steht
    const sp = this.sp, d = sp.dino, s = d.bau.s, g = d.gier, vor = nah ? 1.5 : 3.1; sp.kamera.soll({ x: d.pos.x + Math.sin(g) * vor * s, y: SEE.y + (nah ? 1.35 : 1.75) * s, z: d.pos.z + Math.cos(g) * vor * s, ab: (nah ? 6.0 : 9.0) * s, hoch: nah ? 0.13 : 0.2, gier: g + this.seite * (nah ? 1.45 : 1.75), fov: 38, tempo }); sp.w.radius = (nah ? 5.5 : 8) * s;
  }
  los() {
    const sp = this.sp, d = sp.dino, self = this, ritt = sp.stufen.ritt; if (this.an) return; this.phase = 'trinkt'; ritt.modus = 'see'; ritt.hatZiel = false; sp.ui.hand(null); sp.ton.hole(['l', 'strahl']); this.seite = winkel(sp.kamera.p.gier - d.gier) < 0 ? -1 : 1; this.getroffen = 0; this.kraft = 0; this.merkt = false;
    this.lauf = sp.abl.starte((function* () {
      const m = ritt.ep[0], zuE = Math.hypot(m.x - d.pos.x, m.z - d.pos.z) > 5, zx = zuE ? m.x : SEE.x, zz = zuE ? m.z : SEE.z; let gier = Math.atan2(zx - d.pos.x, zz - d.pos.z); if (Math.hypot(zx - d.pos.x, zz - d.pos.z) < 2) gier = d.gier; yield* sp.drehe(gier, 0.12); self.kamera(true, 1.4); d.schau(null, 0); d.kopfZielY = SEE.y + 0.62; sp.sag('see_trinkt', { unterbrich: true }); let z = 0; while ((z += sp.dt) < 2.6 && d.kopfWelt.y > SEE.y + 1.15) yield 0;
      for (let i = 0; i < 3; i++) { sp.ton.spiel('schluerf', { laut: 0.6, rate: 0.9 + i * 0.1 }); d.maulPunkt(v); sp.w.see.ring(v.x, v.z, 0.5); sp.funken.stoss(5, v.x, SEE.y + 0.15, v.z, { bild: 'tropfen', farbe: WASSER, gr: 0.3, leben: 0.7, v: [0, 2.6, 0], streu: 1.4, g: 9, zieh: 0.3 }, 0.4); const b0 = d.backen, b1 = (i + 1) / 3; yield* sp.abl.gleite(0.5, (u) => { d.backen = mische(b0, b1, u); }); yield 0.14; }
      d.kopfZielY = null; self.phase = 'voll'; d.wedeln = 1; d.schau(sp.kamera.c.position, 1); sp.kind.haltung('staunt'); yield 0.8; sp.ton.dino('summ', 2, { rate: 1.25, laut: 0.7 }); if (!self.merkt) { sp.sag('see_voll', { unterbrich: true }); yield 0.7; if (self.phase === 'voll') { self.kamera(false, 0.9); yield 0.8; } if (self.phase === 'voll') self.zeig(); z = 0; while ((z += sp.dt) < 5.5 && self.phase === 'voll') yield 0; } if (self.phase === 'voll') self.spritz(self.merkt);
    })());
  }
  zeig() { const sp = this.sp, m = sp.stufen.ritt.ep[1]; sp.ui.hand((t) => { if (this.phase !== 'voll' && this.phase !== 'spritzt') return null; v.copy(m.e.position); v.y += 0.3; const p = sp.aufBild(v, (this.hp ??= {})); if (!p.vorn || p.x < 70 || p.x > sp.breite - 70 || p.y < 70 || p.y > sp.hoeheB - 60) { p.x = sp.breite * 0.5; p.y = sp.hoeheB * 0.62; } p.druck = klemme(Math.sin(t * 5) * 1.5); return p; }, 5); }
  runter() { if (this.phase === 'trinkt') { this.merkt = true; this._finger(this.ziel); } else if (this.phase === 'voll') { this._finger(this.ziel); this.spritz(true); } else if (this.phase === 'spritzt') this.zeit = Math.max(this.zeit, 1.6); }
  spritz(finger) {
    const sp = this.sp, d = sp.dino, s = d.bau.s; this.phase = 'spritzt'; this.zeit = 7.5; this.voll = 13; this.alter = 0; this.aus = 0; sp.ui.hand(null); if (!finger) this._vonAllein(0); this.zielAlt.copy(this.ziel); d.maulPunkt(this.maul); this.maulAlt.copy(this.maul); this.T = this.TA = 1.5; d.schau(this.ziel, 1); this.kamera(false, 1.2); sp.ton.spiel('spritz', { laut: 0.7, hall: 0.2 }); sp.ton.schleife('strahl', 0.5); sp.kamera.schuettel(0.35); sp.kind.haltung('jubelt'); sp.sag('see_los', { unterbrich: true }); d.yFeder.v = -0.4;
    v.copy(this.maul); this.ta = 0;
  }
  /** ohne Finger: erst hoch hinaus, dann hinüber zu den Enten */
  _vonAllein(t) { const sp = this.sp, d = sp.dino, g = d.gier + 0.45 * Math.sin(t * 0.9), m = sp.stufen.ritt.ep[Math.floor(t / 1.6) % 5], u = weich(1.6, 2.4, t); const r = 11 + 3 * Math.sin(t * 1.3); this.ziel.set(mische(d.pos.x + Math.sin(g) * r, m.x, u), SEE.y, mische(d.pos.z + Math.cos(g) * r, m.z, u)); this.ziel.y = Math.max(SEE.y, hoehe(this.ziel.x, this.ziel.z)); }
  /** in jedem Bild, auch wenn gerade nichts läuft (die Enten sinken weich zurück) */
  update(dt) {
    const sp = this.sp, d = sp.dino, U = this.u; U.t.value += dt; U.hell.value = sp.funken.u.hell.value; const f = sp.finger;
    if (this.phase === 'spritzt') {
      const da = f.da && !f.taste; this.zeit -= dt; this.voll -= dt; if (da) { this._finger(this.ziel); this.zeit = Math.max(this.zeit, 1.3); this.ta = 0; } else if ((this.ta += dt) > 1.6) this._vonAllein(this.ta - 1.6);
      const dx = this.ziel.x - d.pos.x, dz = this.ziel.z - d.pos.z, l = Math.hypot(dx, dz), a = winkel(Math.atan2(dx, dz) - d.gier); d.gierV = naehern(d.gierV, Math.abs(a) > 0.55 ? klemme(a * 1.1, -0.8, 0.8) : 0, 4, dt); d.v = naehern(d.v, 0, 5, dt); this.T = naehern(this.T, mische(1.15, 1.95, klemme((l - 7) / 20)), 4, dt);
      this.kraft = Math.min(1, this.kraft + dt * 3); this.alter += dt; if (this.zeit < 0 || this.voll < 0) this.leer(); d.backen = 0.25 + 0.65 * klemme(this.voll / 12) + 0.06 * Math.sin(sp.t * 31); d.mundHalt = 0.34 + 0.04 * Math.sin(sp.t * 23); this.kamera(false);
    } else if (this.phase === 'leer') this.aus += dt;
    const zeigt = (this.phase === 'spritzt' || (this.phase === 'leer' && this.aus < this.TA)); this.strahl.visible = this.tropfen.visible = zeigt;
    if (zeigt) {
      if (this.phase === 'spritzt') d.maulPunkt(this.maul); const n = 1 - Math.exp(-4.5 * dt); this.maulAlt.lerp(this.maul, n * 1.6 > 1 ? 1 : n * 1.6); this.zielAlt.lerp(this.ziel, n); this.TA = naehern(this.TA, this.T, 4.5, dt); this._bahn(U.v0.value, this.ziel, this.T, this.maul); this._bahn(U.v1.value, this.zielAlt, this.TA, this.maulAlt); U.T.value = this.TA; U.bis.value = Math.min(this.TA, this.alter + (this.phase === 'leer' ? this.aus : 0)); U.von.value = this.phase === 'leer' ? this.aus : 0; if (this.phase === 'spritzt') { v.copy(this.maul).addScaledVector(U.v0.value, 0.7); d.schau(v, 1); }
      if (this.alter > this.TA) this._aufschlag(dt);
    }
    const bz = this.phase === 'spritzt' && this.alter > 1.2 ? 0.62 : 0; this.bu.da.value = naehern(this.bu.da.value, bz, bz ? 1.4 : 2.2, dt); const b = this.bogen; b.visible = this.bu.da.value > 0.02; if (b.visible) { v.copy(this.maulAlt).lerp(this.zielAlt, 0.72); v.y = SEE.y - 0.4; if (!this.bogenOrt) this.bogenOrt = v.clone(); this.bogenOrt.lerp(v, 1 - Math.exp(-1.5 * dt)); b.position.copy(this.bogenOrt); b.rotation.set(0, sp.kamera.p.gier, 0); b.scale.setScalar(6.6); } else this.bogenOrt = null;
    this._enten(dt);
  }
  _aufschlag(dt) {
    const sp = this.sp, z = this.zielAlt, nass = hoehe(z.x, z.z) < SEE.y; if ((this.spritzT -= dt) < 0) {
      this.spritzT = 0.085; sp.funken.stoss(3, z.x, z.y + 0.2, z.z, { bild: 'tropfen', farbe: WASSER, gr: 0.36, leben: 0.8, v: [0, 4.2, 0], streu: 2.6, g: 11, zieh: 0.3 }, 0.5); sp.funken.neu(z.x, z.y + 0.3, z.z, { bild: 'staub', farbe: '#eefaff', gr: 1.5, leben: 0.5, v: [0, 1.2, 0], streu: 1, zieh: 2, wachs: 1, a: 0.4 }); if ((this.ringN = ((this.ringN ?? 0) + 1) % 4) === 0) { if (nass) sp.w.see.ring(z.x, z.z, 0.5); else sp.funken.stoss(2, z.x, z.y + 0.4, z.z, { bild: 'blatt', farbe: ['#ff9ec4', '#ffe066', '#ffffff', '#c9b2ff'], gr: 0.45, leben: 1.6, v: [0, 5, 0], streu: 2.4, g: 5, zieh: 0.8, dreh: 6 }, 0.6); }
    }
    const zi = sp.zug.getroffenBei?.(z, 3.2) ?? -1; if (zi >= 0 && sp.t - (this.zugT ?? -9) > 0.8) { this.zugT = sp.t; sp.zug.freu(zi); }
    sp.stufen.ritt.ep.forEach((p, i) => { if (Math.hypot(p.x - z.x, p.z - z.z) < 3.4) { if (this.hebT[i] <= 0) { sp.ton.spiel('quak', { laut: 0.5, rate: i ? zufall(1.4, 1.7) : 0.95, seite: sp.seite(p.e.position) }); sp.herzen(1, v.copy(p.e.position).setY(SEE.y + 2.5)); } this.hebT[i] = 1.5; if (!this.getroffen++) { sp.sag('see_enten', { unterbrich: true }); sp.kind.haltung('zeigt'); this.kindT = 1.6; } } });
    if (this.kindT > 0 && (this.kindT -= dt) <= 0) sp.kind.haltung('jubelt');
  }
  _enten(dt) { // Sprudel heben die Enten hoch und drehen sie
    const ep = this.sp.stufen.ritt.ep; for (let i = 0; i < SAEULEN; i++) { this.hebT[i] -= dt; const auf = this.hebT[i] > 0; this.heb[i] = naehern(this.heb[i], auf ? 1 : 0, auf ? 3.2 : 2.4, dt); const h = this.heb[i], m = this.saeulen[i]; this.drall[i] = h > 0.05 ? this.drall[i] + dt * 5 * h : 0; m.visible = h > 0.03; if (!m.visible) continue; const p = ep[i], y = this.hoch(i), r = (i ? 0.52 : 0.95) * (0.6 + 0.4 * h); m.position.set(p.x, SEE.y - 0.1, p.z); m.scale.set(r, y + 0.12, r); if (Math.random() < dt * 9 * h) this.sp.funken.neu(p.x, SEE.y + y, p.z, { bild: 'tropfen', farbe: WASSER, gr: 0.26, leben: 0.8, v: [0, 2, 0], streu: 2.2, g: 9 }); }
  }
  hoch(i) { const h = this.heb[i]; return h * ((i ? 2.9 : 2.3) + 0.45 * Math.sin(this.sp.t * 5 + i * 1.7)); }
  leer() {
    if (this.phase !== 'spritzt') return; const sp = this.sp, d = sp.dino, self = this, ritt = sp.stufen.ritt; this.phase = 'leer'; this.aus = 0; sp.ton.schleife('strahl', 0); sp.steh();
    this.lauf = sp.abl.starte((function* () {
      d.mundHalt = 0.2; const b = d.backen; yield* sp.abl.gleite(0.35, (u) => { d.backen = b * (1 - u); }); d.mundHalt = 0; for (let i = 0; i < 3; i++) { d.maulPunkt(v); sp.funken.neu(v.x, v.y, v.z, { bild: 'tropfen', farbe: WASSER, gr: 0.34, leben: 0.9, v: [0, -0.5, 0], g: 9, dreh: 0 }); sp.ton.spiel('plopp', { laut: 0.3, rate: 1.5 - i * 0.2 }); yield 0.28; }
      d.schau(sp.kamera.c.position, 1); d.tu('schluck'); yield 0.35; d.tu('ruelpsen'); yield 0.45; sp.ton.spiel(['d', 'baeuer', 2], { laut: 0.7, hall: 0.4, rate: 1.15 }); for (let i = 0; i < 9; i++) { d.maulPunkt(v); d.kopfHalter.getWorldDirection(w); sp.funken.neu(v.x, v.y, v.z, { bild: 'blase', farbe: '#e8fbff', gr: zufall(0.4, 0.9), leben: 2.4, v: [w.x * 3, 1.2 + w.y * 2, w.z * 3], streu: 1, g: -0.4, zieh: 1 }); yield 0.05; } sp.kind.huepf?.(1); sp.ton.dino('lach', 2, { verz: 0.2 }); sp.sag('see_leer', { unterbrich: false }); sp.herzen(4); yield 1.3; sp.kind.haltung('sitzt'); ritt.kg = winkel(sp.kamera.p.gier); self.fertig(); ritt.modus = 'frei'; sp.ruhe = 0;
    })());
  }
  fertig() { this.phase = 'weg'; this.letzte = this.sp.t; this.kraft = 0; }
  /** Ausritt endet mittendrin */
  weg() { const d = this.sp.dino; if (this.an) { this.sp.ton.schleife('strahl', 0); if (this.lauf) this.lauf.aus = true; } this.fertig(); d.backen = 0; d.mundHalt = 0; d.kopfZielY = null; }
}
