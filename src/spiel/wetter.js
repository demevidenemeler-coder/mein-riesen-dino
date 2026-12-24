import * as THREE from 'three';
import { regenwolke } from '../welt/dinge.js';
import { klemme, naehern, mische, zufall } from '../mathe.js';
import { hoehe } from '../welt/gelaende.js';
import { probe } from '../ton/musik.js';
import { muetze } from '../welt/huete.js';
const v = new THREE.Vector3(), w = new THREE.Vector3(), n = new THREE.Vector3();
export const TOENE = [65, 67, 69, 72, 74, 77, 79, 81, 84]; // Regenbogen-Töne aus derselben Tonart wie die Musik: klingen in jeder Reihenfolge schön
const PLATZ = [[-2.35, 2.42], [-2.3, 2.75], [-2.2, 2.95]]; // Wolke am Himmel: Körperlängen neben und über dem Dino
/** Regenbogen-Halbkreis mit Radius 1; u: da (Deckkraft), weit (wie weit er schon gewachsen ist), puls und ort (Lichtfleck) */
export function bogenNetz(u) { const m = new THREE.Mesh(new THREE.RingGeometry(0.862, 1, 90, 1, 0, Math.PI), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: `varying vec2 p; uniform float da,weit,puls,ort;
      vec3 farbe(float x){ vec3 c=vec3(0.96,0.24,0.26); c=mix(c,vec3(1.0,0.53,0.15),smoothstep(0.12,0.22,x)); c=mix(c,vec3(1.0,0.84,0.22),smoothstep(0.29,0.38,x)); c=mix(c,vec3(0.36,0.80,0.33),smoothstep(0.46,0.55,x)); c=mix(c,vec3(0.20,0.62,0.94),smoothstep(0.63,0.72,x)); return mix(c,vec3(0.60,0.36,0.86),smoothstep(0.80,0.89,x)); }
      void main(){ float x=(1.0-length(p))/0.138; float u=1.0-atan(p.y,p.x)/3.14159; float a=smoothstep(0.0,0.07,x)*smoothstep(1.0,0.93,x)*smoothstep(weit+0.004,weit-0.05,u); float g=puls*exp(-pow((u-ort)*9.0,2.0)); gl_FragColor=vec4(pow(farbe(x),vec3(1.7))*(1.0+0.5*g)+vec3(0.35)*g,a*da*(0.80+0.2*g));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); m.visible = false; m.frustumCulled = false; return m; }
/** Wolke antippen → Regen, der Dino fängt Tropfen → schütteln → Regenbogen zum Anfassen */
export class Wetter {
  constructor(sp) {
    this.sp = sp; this.wolke = regenwolke(); this.wolke.visible = false; sp.szene.add(this.wolke); this.phase = 'weg'; this.art = 'schnee'; this.letzte = 'regen'; this.warte = 32; this.menge = this.soll = 0; this.trueb = 0; this.truebZiel = 0; this.mund = 0; this.mundZ = 0; this.nass = 0; this.gr = 0; this.grV = 0; this.ziel = new THREE.Vector3(); this.bogenDa = 0; this.bogenT = 0; this.spritzT = 0; this.wedel = 0;
    this._regen(); this._bogen();
  }
  _regen() { // Tropfen als kleine Striche, ganz auf der Grafikkarte bewegt
    const N = 300, g = new THREE.InstancedBufferGeometry(), z = new Float32Array(N * 4); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (let i = 0; i < N * 4; i++) z[i] = Math.random(); g.setAttribute('z', new THREE.InstancedBufferAttribute(z, 4)); g.instanceCount = N;
    this.ru = { t: { value: 0 }, menge: { value: 0 }, mitte: { value: new THREE.Vector3() }, raum: { value: new THREE.Vector3(8, 6, 6) }, s: { value: 1 } };
    const m = (this.regen = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.ru, vertexShader: `attribute vec4 z; uniform float t,menge,s; uniform vec3 mitte,raum; varying vec2 q; varying float a;
      void main(){ float hoch=fract(z.y-t*(1.05+z.w*0.35)); vec3 p=mitte+vec3((z.x-0.5)*raum.x,hoch*raum.y,(z.z-0.5)*raum.z); float an=step(z.w,menge); vec3 r=normalize(cross(cameraPosition-p,vec3(0.0,1.0,0.0)));
        p+=r*position.x*0.024*s*(0.7+z.w*0.6)*an+vec3(0.0,position.y*(0.19+0.12*z.x)*s*an,0.0); q=vec2(position.x,position.y); a=smoothstep(1.0,0.86,hoch)*(0.55+0.45*z.z); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0); }`, fragmentShader: `varying vec2 q; varying float a; void main(){ float f=(1.0-q.x*q.x)*smoothstep(0.0,0.12,q.y)*pow(1.0-q.y,0.7); gl_FragColor=vec4(vec3(0.78,0.93,1.0),f*a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }))); m.frustumCulled = false; m.visible = false; m.renderOrder = 4; this.sp.szene.add(m);
  }
  _bogen() { // weit hinten hinter den Hügeln
    this.bu = { da: { value: 0 }, weit: { value: 0 }, puls: { value: 0 }, ort: { value: 0 } }; const m = (this.bogen = bogenNetz(this.bu)); m.renderOrder = -5; this.sp.szene.add(m);
  }
  _ton(i, laut) { for (const [n, l] of [['spieluhr', 1], ['kalimba', 0.55]]) { const p = probe(n, TOENE[i]); this.sp.ton.spiel(p.auftrag, { laut: laut * l, rate: p.rate, hall: 0.35, streu: 0 }); } }
  get s() { return this.sp.dino.bau.s; }
  /** gerade ist Wetter im Gang */
  get dran() { return this.phase === 'regnet' || this.phase === 'schneit'; }
  /** Schneewolke: heller und mit Bommelmütze */
  _kleide() { const s = this.art === 'schnee', m = this.wolke.children[0].material; if (!this.muetze) { this.muetze = muetze('#e8483f', '#fff4dc'); this.muetze.scale.setScalar(2.1); this.muetze.position.set(0.12, 0.92, 0.1); this.muetze.rotation.set(-0.1, 0, -0.16); this.wolke.add(this.muetze); this.grau = m.emissive.clone(); } this.muetze.visible = s; m.emissive.set(s ? '#e6f0ff' : '#8fb4d8'); m.emissiveIntensity = s ? 0.42 : 0.12; }
  /** Platz der Wolke am Himmel */
  _himmelsplatz(o) { const d = this.sp.dino, p = PLATZ[Math.round(klemme(d.groesse, 0, 2))]; return o.set(d.pos.x + p[0] * this.s, hoehe(0, 0) + p[1] * this.s, d.pos.z - 1.5 * this.s); }
  /** neue Wolke schwebt von links herein */
  komm() { if (this.phase !== 'weg') return; const t = this.sp.ton; this.art = this.sp.schnee.soll ? 'regen' : this.letzte === 'schnee' ? 'regen' : 'schnee'; this._kleide(); if (this.art === 'schnee') for (const k of ['knirsch', 'schneeball', 'puff', 'zauber']) t.hole(['k', k]); t.hole(['l', 'regen']); t.hole(['k', 'schuettel']); for (const m of TOENE) for (const i of ['spieluhr', 'kalimba']) t.hole(probe(i, m).auftrag); this.phase = 'lockt'; this.lockT = 0; this.gesehen = false; this._himmelsplatz(this.ziel); this.wolke.position.copy(this.ziel); this.wolke.position.x -= 3.4 * this.s; this.wolke.visible = true; this.gr = 0.5; this.grV = 0; }
  getroffen(ray) { if (this.phase !== 'lockt') return false; const r = 0.95 * this.s; w.subVectors(this.wolke.position, ray.origin); const t = w.dot(ray.direction); return t > 0 && w.addScaledVector(ray.direction, -t).length() < r; }
  /** Regenbogen unter dem Finger? Liefert 0…1 von links nach rechts, sonst -1 */
  aufBogen(ray) { if (!this.bogen.visible || this.bogenDa < 0.4) return -1; const b = this.bogen; v.copy(ray.origin); w.copy(ray.direction); b.worldToLocal(v); w.transformDirection(this.inv ??= new THREE.Matrix4()); if (Math.abs(w.z) < 1e-5) return -1; const t = -v.z / w.z; if (t < 0) return -1; v.addScaledVector(w, t); const r = Math.hypot(v.x, v.y); return r > 0.80 && r < 1.07 && v.y > 0 ? 1 - Math.atan2(v.y, v.x) / Math.PI : -1; }
  spiele(u, ray) { // jeder Tipp auf den Regenbogen ist ein Ton
    const sp = this.sp, i = klemme(Math.floor(((u - 0.16) / 0.68) * TOENE.length), 0, TOENE.length - 1); if (i === this.tonAlt && sp.t - this.tonT < 0.22) return; this.tonAlt = i; this.tonT = sp.t; this.bu.puls.value = 1; this.bu.ort.value = u; this.bogenT = Math.max(this.bogenT, 9); this._ton(i, 0.5); v.copy(ray.origin).addScaledVector(ray.direction, 9 * this.s); sp.sterne(5, v, 0.16 * this.s, { g: 0 }); const d = sp.dino; d.schau(v, 1); d.wedeln = 1; if (sp.stufe) { sp.stufe.schauT = 1.2; sp.stufe.wedT = 1.5; } if (sp.kind.akt === null && Math.random() < 0.35) sp.kind.huepf(1);
  }
  tippe() {
    const sp = this.sp, h = sp.stufe, d = sp.dino, self = this; if (this.phase !== 'lockt' || h.beschaeftigt) return; this.letzte = this.art; if (this.art === 'schnee') { this.schneie(); return; } const tau = sp.schnee.soll > 0; this.phase = 'regnet'; this.grV = -3.2; sp.ton.spiel('plopp', { laut: 0.5, rate: 0.6 }); sp.ton.spiel('schaum', { laut: 0.3 }); sp.sterne(8, this.wolke.position, 0.15 * this.s + 0.03, { g: 0 }); if (h.aufRuecken) h.aufstehen(); sp.ui.hand(null); h.schauT = 14; h.schauZiel = 'oben';
    this.lauf = sp.abl.starte((function* () {
      const s = self.s, g = d.groesse, k = klemme(g / 2), y0 = hoehe(0, 0); self.ziel.set(d.pos.x + 0.35 * s, y0 + mische(3.12, 4.2, k) * s, d.pos.z - 0.1 * s); self.truebZiel = 1; sp.heimKamera({ y: y0 + mische(1.22, 1.75, k) * s, ab: mische(9.2, 11, k) * s, tempo: 1.3 }); yield 0.9; sp.ton.dino('frage', g); d.tu('staunen'); sp.kind.haltung('staunt');
      for (let i = 0; i < 5; i++) { sp.funken.neu(self.wolke.position.x + zufall(-0.5, 0.5) * s, self.wolke.position.y - 0.3 * s, d.pos.z + 0.3 * s, { bild: 'tropfen', farbe: ['#d8f3ff', '#a8ddf5'], gr: 0.12 * s + 0.01, leben: 1, v: [0, -1.5 * s, 0], g: 5 * s, zieh: 0, dreh: 0, landet: hoehe }); sp.ton.spiel('plopp', { laut: 0.25, rate: 1.7 + i * 0.12 }); yield 0.24; }
      const z = sp.sag('regen_los', { unterbrich: true }); self.soll = 1; sp.ton.schleife('regen', 0.34); if (tau) sp.schnee.taue(); sp.pfuetzen.regnet(); yield 0.7; sp.kind.haltung('jubelt'); yield Math.max(0.6, z - 0.5);
      for (let i = 0; i < 4; i++) { self.mundZ = 1; yield 1.15; self.mundZ = 0; sp.ton.spiel('schluck', { laut: 0.42, rate: [1.35, 1.05, 0.8][Math.round(g)] }); d.tu('schluck'); sp.herzen(1); if (i === 0) sp.sag(tau ? 'schnee_weg' : 'regen_trinkt'); if (i === 1) { sp.kind.haltung('steht'); sp.kind.huepf(3); } if (i === 2) { sp.ton.dino('summ', g); d.wedeln = 1; } yield 0.95; }
      self.phase = 'zieht'; self.soll = 0; sp.ton.schleife('regen', 0); self.truebZiel = 0; self.ziel.x += 6.5 * s; self.ziel.y += 0.5 * s; h.schauZiel = 'du'; h.schauT = 5; yield 1.2; yield () => !h.beschaeftigt; h.beschaeftigt = true; yield* self.schuettel(); self.zeigBogen(); h.schauZiel = 'bogen'; h.schauT = 6; d.tu('staunen'); sp.kind.haltung('zeigt'); sp.sag('regenbogen', { unterbrich: true }); yield 2.4; sp.ton.dino(g < 1.5 ? 'freude' : 'gruss', g); if (g < 1.5) d.tu('freuen'); else d.tu('nicken'); d.wedeln = 1; h.beschaeftigt = false; if (tau && !h.ball.an) h.ball.start(); if (tau && !sp.buddel.an) { sp.buddel.start(); sp.koch.start(); sp.mal.start(); sp.bahn.start(); sp.beet.start(); } yield 1.6; sp.sag('regenbogen_ton'); sp.ui.hand((t) => self._zeigt(t), 4.5); yield 2; sp.kind.haltung('steht'); yield 4.5; if (sp.pfuetzen.da && !sp.pfuetzen.spielt && !h.beschaeftigt) { sp.sag('pfuetze_hinweis'); sp.kind.haltung('zeigt'); sp.pfuetzen.zeig(); yield 2.4; if (sp.kind.name === 'zeigt') sp.kind.haltung('steht'); } yield () => self.bogenT < 1; if (h === sp.stufe && !sp.pfuetzen.spielt) sp.heimKamera({ tempo: 0.8 });
    })());
  }
  /** Es schneit: Flocken fangen, niesen, Mützen auf – danach liegt überall Schnee */
  schneie() {
    const sp = this.sp, h = sp.stufe, d = sp.dino, self = this, S = sp.schnee; this.phase = 'schneit'; this.grV = -3.2; sp.ton.spiel('plopp', { laut: 0.5, rate: 0.8 }); sp.ton.spiel('zauber', { laut: 0.4 }); sp.sterne(8, this.wolke.position, 0.15 * this.s + 0.03, { g: 0 }); if (h.aufRuecken) h.aufstehen(); sp.ui.hand(null); h.schauT = 16; h.schauZiel = 'oben';
    this.lauf = sp.abl.starte((function* () {
      const s = self.s, g = d.groesse, ri = Math.round(g), k = klemme(g / 2), y0 = hoehe(0, 0); self.ziel.set(d.pos.x + 0.35 * s, y0 + mische(3.12, 4.2, k) * s, d.pos.z - 0.1 * s); self.truebZiel = 0.42; sp.heimKamera({ y: y0 + mische(1.22, 1.75, k) * s, ab: mische(9.2, 11, k) * s, tempo: 1.3 }); yield 0.9; sp.ton.dino('frage', g); d.tu('staunen'); sp.kind.haltung('staunt'); S.beginne(); yield 0.5; const z = sp.sag('schnee_los', { unterbrich: true }); yield Math.max(1.6, z); sp.kind.haltung('jubelt');
      for (let i = 0; i < 3; i++) { self.mundZ = 1; yield 1.2; self.mundZ = 0; d.tu('schnappen'); sp.ton.spiel('schnapp', { laut: 0.3, rate: [1.5, 1.25, 1][ri] }); if (i === 0) sp.sag('schnee_zunge'); if (i === 1) { sp.kind.haltung('steht'); S.anziehen(); if (sp.zwerg.lebt) sp.zwerg.d.tu('freuen'); } yield 0.95; }
      h.schauZiel = 'du'; d.schau(sp.kamera.c.position, 1); const at = d._at(); d.tu('niesen'); sp.ton.dino('niesAn', g, { rate: 1 }); yield 1.42 / at; h.funkenNiesen('luft'); S.pulver(16, d.nasenPunkt(v), 0.5 * s); yield 1.0; d.tu('kichern'); sp.ton.dino('lach', g); yield 0.8;
      self.phase = 'zieht'; self.truebZiel = 0; self.ziel.x += 6.5 * s; self.ziel.y += 0.5 * s; h.schauZiel = 'du'; h.schauT = 3; sp.heimKamera({ tempo: 0.9 }); yield 0.8; yield () => !h.beschaeftigt; h.beschaeftigt = true; yield* S.schuettel(d); h.beschaeftigt = false; self.warte = 240; sp.kind.haltung('jubelt'); sp.sag('schnee_da', { unterbrich: true }); S.los(); yield 2.6; sp.kind.haltung('zeigt'); if (S.kugel.z === 'frei' && !S.beruehrt) { sp.sag('schnee_rollen'); S.zeigKugel(); } yield 2.4; if (sp.kind.name === 'zeigt') sp.kind.haltung('steht');
    })());
  }
  *schuettel() { const sp = this.sp, d = sp.dino, g = d.groesse, s = this.s, da = d.tu('schuetteln'); sp.ton.spiel('schuettel', { laut: 0.8, rate: [1.15, 1, 0.8][Math.round(g)] }); let t = 0, spritz = false; while (t < da) { yield 0; t += sp.dt; const k = t / da; if (k < 0.75) for (let i = 0; i < 2; i++) { d.hautPunkt((Math.random() * d.NP) | 0, v, n); sp.funken.neu(v.x, v.y, v.z, { bild: 'tropfen', farbe: ['#dff6ff', '#a8ddf5', '#ffffff'], gr: 0.1 * s + 0.01, leben: 0.8, v: [n.x * 3.2 * s, n.y * 2 * s + 1.2 * s, n.z * 3.2 * s], streu: 0.8 * s, g: 6 * s, dreh: 2 }); } if (k > 0.25 && !spritz) { spritz = true; sp.ui.nass(24); sp.ton.spiel('platsch', { laut: 0.3, rate: 1.8 }); sp.kind.haltung('jubelt'); } this._trockne(Math.exp(-sp.dt * 1.6)); } this._trockne(0); }
  _trockne(f) { const d = this.sp.dino, P = d.pflege; for (let i = 0; i < d.NP; i++) P[2 * i + 1] *= f; d.pflegeZeigen(); this.nass *= f; }
  zeigBogen() { // füllt den Himmel der Heimkamera; steht fest in der Ferne
    const sp = this.sp, s = this.s, k = klemme(sp.dino.groesse / 2), y0 = hoehe(0, 0); sp.heimKamera({ y: y0 + mische(1.55, 1.95, k) * s, hoch: 0.035, ab: mische(8.8, 10.2, k) * s, tempo: 1.1 }); const c = sp.kamera, g = 0.12, D = 160, b = this.bogen, zx = c.ziel.x, zz = c.ziel.z; b.position.set(zx - Math.sin(g) * D, c.ziel.y - 41, zz - Math.cos(g) * D); b.rotation.set(0, g, 0); b.scale.setScalar(81); b.updateMatrixWorld(true); (this.inv ??= new THREE.Matrix4()).copy(b.matrixWorld).invert(); b.visible = true; this.bogenT = 26; this.bogenDa = 0; this.bu.weit.value = 0; this.bogenTon = 0;
  }
  _zeigt(t) { const b = this.bogen; if (!b.visible) return null; const a = Math.PI * (0.5 + 0.17 * Math.sin(t * 1.6)); b.localToWorld(v.set(Math.cos(a) * 0.93, Math.sin(a) * 0.93, 0)); const p = this.sp.aufBild(v, (this.hp ??= {})); p.druck = 0.8; return p; }
  zeig() { this.gesehen = true; this.sp.ui.hand((t) => { const p = this.sp.aufBild(this.wolke.position, (this.hp ??= {})); p.druck = klemme(Math.sin(t * 5) * 1.5); return p; }, 5); }
  /** Stufe zu Ende: Regen hört auf, Wolke zieht davon, der Regenbogen darf noch bleiben */
  weg() { if (this.lauf) { this.lauf.aus = true; this.lauf = null; } this.soll = 0; this.mundZ = 0; this.truebZiel = 0; if (this.phase === 'regnet') this.sp.ton.schleife('regen', 0); if (this.phase !== 'weg') { this.phase = 'zieht'; this.ziel.x += 6 * this.s; this.ziel.y += 1.5 * this.s; } this.bogenT = Math.min(this.bogenT, 1.5); this.nass = 0; }
  update(dt) {
    const sp = this.sp, d = sp.dino, s = this.s, o = this.wolke, heim = sp.stufeName === 'heim', h = sp.stufe;
    if (this.phase === 'weg') { if (heim && !h.beschaeftigt && this.bogenT <= 0 && (this.warte -= dt) < 0 && sp.schnee.phase !== 'fertigen') { this.warte = 75; this.komm(); } }
    else { const f = this.phase === 'lockt' ? 0.9 : 1.7; o.position.x = naehern(o.position.x, this.ziel.x, f, dt); o.position.y = naehern(o.position.y, this.ziel.y + Math.sin(sp.t * 1.4) * 0.05 * s, f * 1.4, dt); o.position.z = naehern(o.position.z, this.ziel.z, f, dt);
      const z = this.dran ? 1 + 0.03 * Math.sin(sp.t * 6) : this.phase === 'lockt' ? 0.62 + (this.gesehen ? 0.05 * Math.max(0, Math.sin(sp.t * 5)) : 0) : 0.55; this.grV += ((z - this.gr) * 90 - this.grV * 9) * dt; this.gr += this.grV * dt; o.scale.set((this.gr + this.grV * 0.03) * 0.92 * s, (this.gr - this.grV * 0.03) * 0.92 * s, this.gr * 0.92 * s); const c = sp.kamera.c.position; o.rotation.y = Math.atan2(c.x - o.position.x, c.z - o.position.z) + 0.12 * Math.sin(sp.t * 0.9); o.rotation.z = klemme((this.ziel.x - o.position.x) * -0.08 / s, -0.2, 0.2) + 0.05 * Math.sin(sp.t * 1.7);
      if (this.phase === 'lockt') { this.lockT += dt; if (this.lockT > 2.2 && !this.gruss) { this.gruss = true; sp.ton.spiel('quietsch', { laut: 0.16, rate: 0.8, seite: sp.seite(o.position) }); if (!h.beschaeftigt && !h.fliegt?.length) { h.schauZiel = 'wolke'; h.schauT = 2.4; } } if (this.lockT > 60 && heim) { this.phase = 'zieht'; this.ziel.x += 6 * s; } }
      if (this.phase === 'zieht' && Math.abs(o.position.x - this.ziel.x) < 0.8 * s) { this.phase = 'weg'; o.visible = false; this.gruss = false; } }
    // Regen
    this.menge = naehern(this.menge, this.soll, 2.4, dt); const r = this.regen; r.visible = this.menge > 0.01;
    if (r.visible) { const u = this.ru; u.t.value += dt * 1.15; u.menge.value = this.menge; u.s.value = s; u.mitte.value.set(d.pos.x + 0.4 * s, hoehe(0, 0), d.pos.z + 0.4 * s); u.raum.value.set(10.5 * s, 5.4 * s, 6.5 * s);
      this.spritzT += dt * 34 * this.menge; while (this.spritzT > 1) { this.spritzT--; if (Math.random() < 0.55) { d.hautPunkt((Math.random() * d.NP) | 0, v, n); if (n.y < 0.45) continue; sp.funken.neu(v.x, v.y, v.z, TROPF(s)); } else { const x = d.pos.x + zufall(-3.6, 3.6) * s, z = d.pos.z + zufall(-1.2, 2.6) * s; sp.funken.neu(x, hoehe(x, z) + 0.05 * s, z, TROPF(s)); } }
      if (heim) { const P = d.pflege, a = dt * 0.32 * this.menge; if (this.nass < 0.7) { this.nass = Math.min(0.7, this.nass + a); for (let i = 0; i < d.NP; i++) { d.hautPunkt(i, v, n); P[2 * i + 1] = Math.min(1, P[2 * i + 1] + a * (n.y > -0.2 ? 1.2 : 0.3)); } d.pflegeZeigen(); } } }
    this.mund = naehern(this.mund, this.mundZ * 0.62, 8, dt);
    // Licht
    if (Math.abs(this.trueb - this.truebZiel) > 0.002) { this.trueb = naehern(this.trueb, this.truebZiel, 1.3, dt); if (Math.abs(this.trueb - this.truebZiel) <= 0.002) this.trueb = this.truebZiel; sp.w.himmel.trueb = this.trueb; sp.w.himmel.setze(sp.w.himmel.zeit); }
    // Regenbogen
    const b = this.bogen; if (b.visible) { this.bogenT -= dt; const u = this.bu; u.weit.value = Math.min(1.1, u.weit.value + dt * 0.42); this.bogenDa = naehern(this.bogenDa, this.bogenT > 0 && sp.w.himmel.hell > 0.8 ? 1 : 0, this.bogenT > 0 ? 2.5 : 1.2, dt); u.da.value = this.bogenDa; u.puls.value = naehern(u.puls.value, 0, 3, dt); if (u.weit.value < 1.02) { const i = Math.floor(((u.weit.value - 0.1) / 0.8) * TOENE.length); if (i > this.bogenTon - 1 && i < TOENE.length) { this.bogenTon = i + 1; if (i >= 0) { this._ton(i, 0.3); u.puls.value = 0.8; u.ort.value = u.weit.value - 0.05; } } } if (this.bogenT < 0 && this.bogenDa < 0.01) { b.visible = false; this.bogenT = 0; } }
  }
}
const T = { bild: 'tropfen', farbe: ['#dff6ff', '#a8ddf5', '#ffffff'], gr: 0.05, leben: 0.4, v: [0, 1, 0], streu: 0.3, g: 5, zieh: 0.2, dreh: 1 };
const TROPF = (s) => { T.gr = 0.055 * s + 0.008; T.v[1] = 0.95 * s; T.streu = 0.45 * s; T.g = 5 * s; return T; };
