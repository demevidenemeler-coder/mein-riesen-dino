import * as THREE from 'three';
import { RF } from '../dino/dino.js';
import { kreatur, augeForm, augeStoff, fussForm } from '../welt/krakel.js';
import { std } from '../welt/dinge.js';
import { klemme, naehern, mische, weich, winkel, zufall } from '../mathe.js';
import { hoehe } from '../welt/gelaende.js';
import { probe } from '../ton/musik.js';
import { Ablauf } from './ablauf.js';
import { rutschbahn } from './rutschbahn.js';
import { TOENE } from './wetter.js';
const v = new THREE.Vector3(), w = new THREE.Vector3(), n = new THREE.Vector3(), q1 = new THREE.Quaternion(), e1 = new THREE.Euler(0, 0, 0, 'YXZ'), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), f1 = new THREE.Color();
export const MAX = 6; const NAH = 2, VIEL = 16;
// wo sie auf der Wiese wohnen, je Größe des Dinos
const ORT = [[[0.6, -0.95], [-1.6, -0.3]], [[2.2, -1.5], [-2.6, 1.3]], [[6.4 * RF, 2.7 * RF], [-7.6 * RF, 4.6 * RF]]];
/** Die lebendig gewordenen Bilder: sie wohnen auf der Wiese, singen ihr eigenes Lied und spielen mit dem Dino */
export class KrakelSchar {
  constructor(sp) {
    this.sp = sp; this.abl = new Ablauf(); this.l = []; this.warte = []; this.spiel = null; this.ort = 'aus'; this.land = hoehe; this.sz = sp.szene; this.l12 = Array.from({ length: 12 }, () => new THREE.Vector3());
    this.augen = new THREE.InstancedMesh(augeForm(), augeStoff(), VIEL); this.fuesse = new THREE.InstancedMesh(fussForm(), std({ roughness: 0.5 }), VIEL); for (const o of [this.augen, this.fuesse]) { o.frustumCulled = false; o.count = 0; o.visible = false; sp.szene.add(o); } this.fuesse.castShadow = true; this.fuesse.setColorAt(0, f1);
    for (const e of sp.stand.krakel) this.warte.push(e);
  }
  // ---- Bauen ----
  /** aus Strichen ein Wesen; eintrag: Platz im Spielstand (oder null, solange es noch auf dem Blatt klebt) */
  neu(s, eintrag = null) {
    const q = kreatur(s), m = new THREE.Mesh(q.geo, std({ map: q.tex, roughness: 0.4, emissive: '#ffffff', emissiveMap: q.tex, emissiveIntensity: 0.14 })); m.castShadow = true; m.receiveShadow = true; m.visible = false; this.sz.add(m);
    const kr = { q, m, gr: q.gross * (q.form === 'ball' ? 1 : 1.25), /* dünne Figuren etwas größer */ eintrag, p: new THREE.Vector3(), gier: 0, neig: 0, k: 1, dick: 1, dickV: 0, dickZ: 1, auf: 1, aufZ: 1, fuss: 1, da: 0, daZ: 0, y: 0, yV: 0, qu: 0, quV: 0, blinz: zufall(1, 3), huT: zufall(2, 6), blick: new THREE.Vector3(0, 1, 9), blickT: 0, halt: null, blatt: false, platz: null, farbe: f1.set(q.farbe).multiplyScalar(0.72).clone(), tipps: 0, tippT: 0 }; this.l.push(kr); return kr;
  }
  /** in eine andere Welt umziehen */
  umzug(sz, land) { this.sz = sz; this.land = land; sz.add(this.augen, this.fuesse, ...this.l.map((k) => k.m)); }
  weg(kr) { this.sz.remove(kr.m); kr.q.geo.dispose(); kr.q.tex.dispose(); kr.m.material.dispose(); this.l = this.l.filter((x) => x !== kr); if (this.spiel?.kr === kr) this.spiel = null; }
  leeren() { this.szeneAus(); this.abl.alleAus(); for (const kr of this.l.slice()) this.weg(kr); this.warte.length = 0; }
  /** ins Spiel aufnehmen und merken; das älteste zieht still aus, wenn es zu viele werden */
  merke(kr, s) { const st = this.sp.stand; kr.eintrag = { s, f: kr.q.form }; st.krakel.push(kr.eintrag); while (st.krakel.length > MAX) { const e = st.krakel.shift(), a = this.l.find((x) => x.eintrag === e); if (a) a.zieht = true; this.warte = this.warte.filter((x) => x !== e); } }
  // ---- Wo sind sie gerade? ----
  bewohner() { return this.sp.stand.krakel.slice(-NAH).reverse(); }
  _platz(i, name) {
    const sp = this.sp, g = Math.round(sp.gross.groesse), s = sp.gross.bau.s; if (name === 'heim') { const sn = sp.schnee.soll > 0, o = sn && g === 2 && i === 0 ? [5.6 * RF, -4.6 * RF] : sn && g === 0 && i === 1 ? [1.95, -2.1] : ORT[g][i]; return [o[0], o[1], 0.55 * s + 0.28, o[0] > 0 ? -0.35 : 0.4]; }
    if (name === 'schlaf') { const [nx, nz] = sp.platz().nest; if (g < 2) return i ? [nx - 1.9 * s - 0.35, nz + 1.2 * s, 0.55 * s + 0.28, 0.5] : [nx + (g ? 2.1 : 1) * s + 0.5, nz + 1.75 * s, 0.55 * s + 0.28, -0.2]; return [nx + (i ? 3.3 : 2.65) * s + (i ? 1.45 : 0.95) * RF, nz + (i ? 0.5 : -0.35) * s, 0.55 * s + 0.28, -0.5]; } return null;
  }
  /** Stufenwechsel: weiter = dieselbe Wiese ohne Vorhang */
  stufe(name, arg = {}) {
    this.szeneAus(); this.abl.alleAus(); this.ort = name; const sp = this.sp, bew = this.bewohner(), weiter = arg?.weiter || name === 'schlaf' || name === 'bad', /* ohne Vorhang: weich ein- und ausblenden */ da = !sp.zweites && (name === 'heim' || name === 'schlaf' || name === 'malen');
    for (const kr of this.l.slice()) { kr.halt = null; kr.blatt = false; kr.neig = 0; kr.dickZ = 1; kr.blickT = 0; if (!kr.eintrag) { this.weg(kr); continue; } kr.aufZ = name === 'schlaf' ? 0 : 1; const i = name === 'malen' ? 0 : bew.indexOf(kr.eintrag); kr.daZ = da && i >= 0 ? 1 : 0; kr.nr = i; kr.fuss = 1; if (name !== 'malen') { kr.platz = kr.daZ ? this._platz(i, name) : kr.platz; if (kr.daZ && (!weiter || kr.da < 0.05)) this.stell(kr); } if (!weiter) kr.da = kr.daZ; }
  }
  stell(kr, o = kr.platz) { kr.p.set(o[0], this.land(o[0], o[1]), o[1]); kr.k = o[2] * kr.gr; kr.gier = o[3]; kr.y = kr.yV = 0; }
  /** Mitte des Körpers im Raum */
  mitte(kr, out) { return out.copy(kr.p).setY(kr.p.y + kr.y + 0.5 * kr.q.hoehe * kr.k + 0.06 * kr.k); }
  getroffen(ray) { const c = this.sp.kamera; let best = null, bd = 1; for (const kr of this.l) { if (kr.da < 0.5 || kr.blatt) continue; for (const y of kr.y > 0.03 ? [0, kr.y] : [0]) { /* im Hüpfen zählt auch die Stelle, an der er steht */ this.mitte(kr, v).sub(ray.origin); v.y -= y; const t = v.dot(ray.direction); if (t < 0) continue; const r = Math.max(0.56 * kr.k, t * 0.038), a = v.addScaledVector(ray.direction, -t).length() / r; if (a < bd) { bd = a; best = kr; } } } return best; }
  /** steht die Figur vor diesem Punkt? */
  vorn(kr, p) { const c = this.sp.kamera.c.position; return this.mitte(kr, v).distanceTo(c) < p.distanceTo(c); }
  zeigbar() { return this.l.some((k) => k.eintrag && k.daZ && k.da > 0.5); }
  zeig() { const sp = this.sp, kr = this.l.filter((k) => k.eintrag && k.daZ && k.da > 0.5).sort((a, b) => a.nr - b.nr)[0]; if (!kr) return; this.huepf(kr); this.laut(kr, 'quiek'); sp.ui.hand((t) => { const p = sp.aufBild(this.mitte(kr, w), (this.hp ??= {})); p.druck = klemme(Math.sin(t * 5) * 1.5); return p; }, 5); }
  // ---- Stimme und kleine Gesten ----
  ton(kr, i, laut = 1) { const m = TOENE[klemme(i, 0, 8)], sp = this.sp, se = sp.seite(kr.p), a = probe('kalimba', m); sp.ton.spiel(a.auftrag, { laut: 0.42 * laut, rate: a.rate, streu: 0, hall: 0.3, seite: se }); sp.ton.spiel('singt', { laut: 0.34 * laut, rate: 2 ** ((m - 72 - (kr.q.gross > 1.02 ? 12 : 0)) / 12), streu: 0, hall: 0.25, seite: se }); }
  laut(kr, n, o = {}) { if (n === 'uhu') { const a = probe('floete', 65), se = this.sp.seite(kr.p); for (const [v0, k, l] of [[0, 1.06, 0.4], [0.32, 1, 0.55]]) this.sp.ton.spiel(a.auftrag, { laut: l, rate: a.rate * k, seite: se, verz: v0, hall: 0.3, streu: 0 }); return; } this.sp.ton.spiel(n, { laut: 0.5, seite: this.sp.seite(kr.p), ...o, rate: (o.rate ?? 1) * mische(1.3, 0.8, weich(0.78, 1.12, kr.q.gross)) }); }
  huepf(kr, k = 1) { kr.yV = Math.max(kr.yV, k * 2.6 * Math.sqrt(kr.k)); kr.quV += 2.2; }
  note(kr) { const k = kr.k; this.mitte(kr, v); this.sp.funken.neu(v.x + zufall(-0.3, 0.3) * k, v.y + 0.55 * kr.q.hoehe * k, v.z + 0.2 * k, { bild: 'note', farbe: [kr.q.farbe, '#ffffff', '#ffe27a'], gr: 0.34 * k, leben: 1.3, v: [zufall(-0.4, 0.4) * k, 1.1 * k, 0], streu: 0.15 * k, zieh: 0.7, dreh: 0.8 }); }
  /** sein Lied: die Höhen des Bildes als Töne */
  *singe(kr, { takt = 0.21, bei = null, mal = 1 } = {}) { for (let r = 0; r < mal; r++) for (const [i, t] of kr.q.lied.entries()) { this.ton(kr, t); this.note(kr); kr.quV += 1.7; kr.yV = Math.max(kr.yV, 0.9 * Math.sqrt(kr.k)); kr.neig = (i & 1 ? 1 : -1) * 0.12; bei?.(i, r); yield takt * (i === kr.q.lied.length - 1 ? 1.8 : 1); } kr.neig = 0; }
  sterne(kr, z = 8) { this.mitte(kr, v); const k = kr.k; this.sp.funken.stoss(z, v.x, v.y, v.z, { bild: 'stern', farbe: [kr.q.farbe, '#fff3b0', '#ffffff'], gr: 0.2 * k, leben: 0.9, streu: 1.5 * k, v: [0, 0.8 * k, 0], g: 1.5 * k, zieh: 1.2, dreh: 3 }, 0.2 * k); }
  /** angetippt: quiekt, hüpft, singt; beim dritten Mal spielen sie zusammen */
  tippe(kr, darf = false) {
    const sp = this.sp, d = sp.gross; if (this.spiel) { this.laut(kr, 'quiek'); this.huepf(kr, 0.7); return; } kr.tipps = sp.t - kr.tippT < 7 ? kr.tipps + 1 : 1; kr.tippT = sp.t; this.sterne(kr, 6); this.huepf(kr); this.laut(kr, kr.q.laut ?? (kr.tipps % 2 ? 'quiek' : 'quieklach')); kr.blick.copy(sp.kamera.c.position); kr.blickT = 2.5; const self = this;
    if (darf && kr.tipps >= 3) { kr.tipps = 0; this.starteSzene(kr, kr.q.form); return; } this.abl.halt(kr.lied); kr.lied = this.abl.starte((function* () { yield 0.35; yield* self.singe(kr, { takt: 0.17 }); })()); if (sp.redetNoch < 0 && Math.random() < 0.4) sp.sag('krakel_lied'); if (darf) d.schau(this.mitte(kr, w), 1);
  }
  // ---- Zusammen spielen ----
  starteSzene(kr, art, danach) { const sp = this.sp, self = this, h = sp.stufeName === 'heim' ? sp.stufe : null; this.szeneAus(); this.abl.halt(kr.lied); kr.neig = 0; if (h) h.beschaeftigt = true; const S = (this.spiel = { kr, art, h, danach, von: kr.platz.slice() }); S.lauf = this.abl.starte((function* () { yield* self['_' + art](kr, S); S.lauf = null; self.szeneAus(true); })()); }
  /** in jedem Augenblick abbrechbar: Hut wieder auf, Figur auf den Boden, Dino wie vorher */
  szeneAus(fertig = false) {
    const S = this.spiel, sp = this.sp, d = sp.gross; if (!S) return; this.spiel = null; this.abl.halt(S.lauf); this.abl.halt(S.sing); const kr = S.kr; kr.halt = null; kr.neig = 0; kr.fl = 1; kr.dickZ = 1; kr.aufZ = 1; kr.k = S.von[2] * kr.gr; kr.gier = S.von[3]; if (!fertig || Math.hypot(kr.p.x - S.von[0], kr.p.z - S.von[1]) > 0.3 * kr.k) { const y = this.land(kr.p.x, kr.p.z); if (!fertig || kr.p.y > y + 0.05) this.stell(kr, S.von); }
    if (S.hut !== undefined) sp.hut.setze(S.hut); d.mundHalt = 0; d.backen = 0; d.wedeln = 0.6; if (S.tanz) { d.gierV = 0; if (S.h && sp.stufe === S.h) S.h.dreht = true; } if (S.h && sp.stufe === S.h) S.h.beschaeftigt = false; if (fertig) S.danach?.();
  }
  /** im Bogen irgendwohin springen; ziel(out) darf sich bewegen */
  *spring(kr, ziel, da, hoch, k1 = kr.k) { const von = kr.p.clone().setY(kr.p.y + kr.y), k0 = kr.k; let u0 = 0; kr.y = kr.yV = 0; kr.quV += 3; const z = new THREE.Vector3(); kr.halt = () => { ziel(z); kr.p.lerpVectors(von, z, u0); kr.p.y += hoch * 4 * u0 * (1 - u0); kr.k = mische(k0, k1, u0); }; this.laut(kr, 'huepf', { laut: 0.4 }); yield* this.abl.gleite(da, (u) => { u0 = u; }); }
  stirn(kr, out) { const d = this.sp.gross; return d.kopfHalter.localToWorld(out.set(0, 0.46, 0.12)); }
  boden(S) { return (o) => o.set(S.von[0], this.land(S.von[0], S.von[1]), S.von[1]); }
  *_landet(kr) { kr.halt = null; kr.y = 0; kr.p.y = this.land(kr.p.x, kr.p.z); kr.quV -= 5; this.sp.ton.spiel('ball', { laut: 0.4, rate: 1.2, seite: this.sp.seite(kr.p) }); yield 0.12; }
  /** rund: der Dino köpft es wie einen Ball, und bei jedem Stups singt es einen Ton */
  *_ball(kr, S) {
    const sp = this.sp, d = sp.gross, s = d.bau.s, g = d.groesse, T = S.h ? 4 : 5, da = 0.62 * [1, 1.05, 1.3][Math.round(g)]; yield 0.25; if (sp.redetNoch < 0.2) sp.sag('krakel_ball'); let kv = kr.k;
    for (let i = 0; i < T; i++) { d.schau(this.mitte(kr, w), 1); const hin = this.spring(kr, (o) => this.stirn(kr, o), da, 0.8 * s, Math.min(kv, 0.62 * s * d.bau.ko)); let t = 0, nick = false; const L = this.abl.starte(hin); while (!L.aus) { yield 0; t += sp.dt; d.schau(kr.p, 1); if (!nick && da - t < 0.27 / d._at()) { nick = true; d.tu('koepfen'); } }
      this.ton(kr, kr.q.lied[i % kr.q.lied.length], 1.3); this.note(kr); this.laut(kr, i % 2 ? 'quieklach' : 'quiek', { laut: 0.35 }); sp.ton.spiel('ball', { laut: 0.6, rate: [1.35, 1.1, 0.8][Math.round(g)], seite: sp.seite(kr.p) }); this.sterne(kr, 7); d.yFeder.v = -0.6; d.wedeln = 1; if (i % 2 === 0) sp.ton.dino(i ? 'lach' : 'freude', g, { laut: 0.45 }); if (i === T - 2 && sp.kind.akt === null) sp.kind.huepf(2);
      yield* this.spring(kr, this.boden(S), da * 1.1, 1.0 * s, kv); yield* this._landet(kr); yield 0.12; }
    d.tu(g < 1.5 ? 'freuen' : 'nicken'); sp.ton.dino('freude', g, { laut: 0.5 }); sp.herzen(3); yield 1.1;
  }
  /** breit: ein wackeliger Hut, der danach den Rücken hinunterrutscht */
  *_hut(kr, S) {
    const sp = this.sp, d = sp.gross, s = d.bau.s, g = d.groesse, kv = kr.k, kh = 0.86 * s * d.bau.ko; S.hut = sp.hut.auf; d.schau(this.mitte(kr, w), 1); yield 0.3; sp.hut.setze(null); yield* this.spring(kr, (o) => d.kopfHalter.localToWorld(o.set(0, 0.5, 0)), 0.85, 0.9 * s, kh); kr.quV -= 6; d.yFeder.v = -0.8; sp.ton.spiel('plopp', { laut: 0.6 }); this.sterne(kr, 8); d.tu('staunen'); const z = sp.sag('krakel_hut', { unterbrich: true }); v.copy(d.kopfWelt); v.y += 2.5 * s; v.z += 2 * s; d.schau(v, 0.8); let t = 0; kr.halt = () => { d.kopfHalter.localToWorld(kr.p.set(0, 0.5, 0)); kr.neig = Math.sin(t * 5) * 0.16; kr.gier = d.gier * 0.6 + Math.sin(t * 1.4) * 0.3; };
    const sing = S.sing = this.abl.starte(this.singe(kr, { takt: 0.24, bei: (i) => { if (i % 3 === 0) d.tu('nicken'); } })); while (t < 3) { yield 0; t += sp.dt; } this.abl.halt(sing); sp.ton.dino('lach', g, { laut: 0.6 }); d.tu('kichern'); yield Math.max(0.3, z - 3.2);
    // hui, den Rücken hinunter
    if (sp.redetNoch < 0.2) sp.sag('krakel_rutsch'); sp.ton.spiel('hui', { laut: 0.4, rate: 1.15 }); d.schau(sp.kamera.c.position, 0.8); const bahn = new THREE.CatmullRomCurve3([], false, 'centripetal'); let u0 = 0; const k0 = kr.k; kr.halt = () => { rutschbahn(d, this.l12); bahn.points = this.l12; bahn.getPoint(klemme(u0), kr.p); kr.gier = d.gier + Math.PI; kr.neig = Math.sin(u0 * 16) * 0.22; kr.k = mische(k0, kv, u0); }; let ft = 0; yield* this.abl.gleite(1.15, (u) => { u0 = u * u * 0.6 + u * 0.4; if ((ft -= sp.dt) < 0) { ft = 0.07; sp.funken.neu(kr.p.x, kr.p.y, kr.p.z, { bild: 'stern', farbe: [kr.q.farbe, '#ffffff'], gr: 0.2 * kv, leben: 0.7, streu: 0.5 * kv, dreh: 3 }); } });
    kr.neig = 0; kr.gier = S.von[3]; yield* this.spring(kr, this.boden(S), 0.75, 1.1 * s, kv); yield* this._landet(kr); this.laut(kr, 'quieklach'); d.schau(this.mitte(kr, w), 1); sp.herzen(3); yield 0.9;
  }
  /** hoch und schmal: sie tanzen zu seinem Lied */
  *_tanz(kr, S) {
    const sp = this.sp, d = sp.gross, s = d.bau.s, g = d.groesse; S.tanz = true; const z = sp.sag('krakel_tanz', { unterbrich: true }); sp.kind.haltung('jubelt'); let t = 0; kr.halt = () => { t += sp.dt; kr.neig = Math.sin(t * 7.4) * 0.26; kr.gier = S.von[3] + Math.sin(t * 3.7) * 0.5; }; d.wedeln = 1; d.schau(this.mitte(kr, w), 0.8); yield 0.2;
    yield* this.singe(kr, { takt: 0.42, mal: 2, bei: (i, r) => { const b = probe('bass', [41, 48, 41, 48, 46, 41, 48, 41][i % 8]); sp.ton.spiel(b.auftrag, { laut: 0.5, rate: b.rate, streu: 0 }); sp.ton.spiel(['s', i & 1 ? 'rassel' : 'rahmen'], { laut: 0.3, streu: 0 }); d.yFeder.v = i & 1 ? 1.9 * d.tempo : -1.3 * d.tempo; if (i % 4 === 0) d.tu('nicken', { tempo: 1.3 }); d.gierV = (i & 1 ? 1 : -1) * 0.35; if (i % 2 === 0 && sp.kind.akt === null) sp.kind.huepf(1); if (i === 4) sp.ton.dino(r ? 'freude' : 'summ', g, { laut: 0.5 }); if (sp.zwerg.lebt) sp.zwerg.d.yFeder.v = 2.2; } });
    d.gierV = 0; if (S.gier !== undefined) yield* sp.drehe(S.gier, 0.06, d); sp.kind.haltung('steht'); d.tu(g < 1.5 ? 'freuen' : 'nicken'); sp.herzen(4); yield Math.max(0.7, z - 7);
  }
  /** zu viel Luft: pfffft, einmal um den Dino herum und ihm auf die Nase */
  *_pups(kr, S) {
    const sp = this.sp, d = sp.gross, s = d.bau.s, g = d.groesse, kv = kr.k; d.schau(this.mitte(kr, w), 1); this.laut(kr, 'quiekoh'); for (let i = 0; i < 8; i++) { kr.neig = (i & 1 ? 1 : -1) * 0.14; yield 0.06; } kr.neig = 0; sp.ton.spiel('pfft', { laut: 0.75, rate: mische(1.25, 0.85, weich(0.78, 1.12, kr.q.gross)) }); sp.sag('krakel_pups', { unterbrich: true }); sp.kind.haltung('staunt'); const von = kr.p.clone(), t0 = Math.atan2(von.x - d.pos.x, von.z - d.pos.z), r0 = Math.hypot(von.x - d.pos.x, von.z - d.pos.z); let u0 = 0, ft = 0; const nase = new THREE.Vector3();
    kr.halt = () => { d.nasenPunkt(nase); const a = t0 + u0 * 13.6, r = mische(r0, 1.0 * s, weich(0, 0.5, u0)); n.set(d.pos.x + Math.sin(a) * r, mische(von.y, d.kopfWelt.y + 0.3 * s, weich(0, 0.35, u0)) + Math.sin(u0 * 19) * 0.35 * s, d.pos.z + Math.cos(a) * r); n.lerp(nase, weich(0.72, 1, u0)); kr.p.copy(n); kr.gier = a; kr.neig = Math.sin(u0 * 40) * 0.5 * (1 - u0); kr.k = mische(kv, 0.85 * s * d.bau.ko, u0); kr.dick = kr.dickZ = mische(1, 0.13, weich(0.1, 1, u0)); kr.dickV = 0; };
    d.schau(kr.p, 1); yield* this.abl.gleite(2.5, (u) => { u0 = u; d.schau(kr.p, 1); if ((ft -= sp.dt) < 0) { ft = 0.05; sp.funken.neu(kr.p.x, kr.p.y, kr.p.z, { bild: 'staub', farbe: ['#ffffff', kr.q.farbe], gr: 0.4 * kv, leben: 0.6, streu: 0.5 * kv, wachs: 1, a: 0.5 }); } });
    kr.dickZ = 0.13; kr.dick = 0.13; kr.halt = () => { d.nasenPunkt(kr.p); kr.p.y -= 0.12 * kr.k; kr.gier = d.gier; kr.neig = 0.25; }; kr.aufZ = 0.55; d.tu('staunen'); sp.ton.dino('frage', g); yield 1.3; sp.ton.dino('lach', g, { laut: 0.6 }); d.tu('kichern'); sp.kind.haltung('jubelt'); yield 1.4;
    // und wieder aufpusten
    d.tu('niesen', { tempo: 1.3 }); sp.ton.dino('niesAn', g, { rate: 1.3 }); yield 1.42 / (1.3 * d._at()); sp.stufen.heim.funkenNiesen('luft'); kr.dickZ = 1; kr.aufZ = 1; kr.neig = 0; this.laut(kr, 'quieklach', { laut: 0.6 }); this.sterne(kr, 12); kr.gier = S.von[3]; yield* this.spring(kr, this.boden(S), 0.95, 1.4 * s, kv); yield* this._landet(kr); sp.kind.haltung('steht'); d.schau(this.mitte(kr, w), 1); sp.herzen(3); yield 0.9;
  }
  // ---- Ausmalbilder können etwas Eigenes ----
  /** Schmetterling und Eule: Runden um den Dino, dann eine Pause auf seiner Nase */
  *_flattert(kr, S) { yield* this._fliegt(kr, S, 0.62, 15); }
  *_fliegt(kr, S, klapp = 0.2, takt = 9) {
    const sp = this.sp, d = sp.gross, s = d.bau.s, g = d.groesse, kv = kr.k, y0 = this.land(S.von[0], S.von[1]); sp.sag('mal_fliegt', { unterbrich: true }); sp.kind.haltung('staunt'); this.laut(kr, kr.q.laut ?? 'quieklach'); const von = kr.p.clone(), m = new THREE.Vector3((S.von[0] + d.pos.x) * 0.5, y0 + 1.75 * s, S.von[1] * 0.75), R = Math.max(1.5 * s, Math.abs(S.von[0] - d.pos.x) * 0.55), nase = new THREE.Vector3(), alt = von.clone(); let u0 = 0, t = 0, ft = 0;
    kr.halt = () => { t += sp.dt; const a = 0.6 + u0 * 15.7; n.set(m.x + Math.sin(a) * R, m.y + 0.45 * s * Math.sin(a * 2), m.z + Math.cos(a) * R * 0.55); if (this.land !== hoehe) n.x = Math.max(n.x, -3.6 + 0.25 * (n.x + 3.6)); d.nasenPunkt(nase); nase.y += 0.02 * s; kr.p.lerpVectors(von, n, weich(0, 0.13, u0)).lerp(nase, weich(0.88, 1, u0)); kr.p.y += 0.05 * s * Math.sin(t * takt) * (1 - weich(0.9, 1, u0)); const vx = kr.p.x - alt.x; alt.copy(kr.p); kr.neig = naehern(kr.neig, klemme(-vx / Math.max(0.004, sp.dt) / (3 * s), -0.45, 0.45), 6, sp.dt); kr.gier = 0.35 * Math.sin(a); kr.fl = 1 - klapp * (0.5 + 0.5 * Math.sin(t * takt * (u0 > 0.97 ? 0.35 : 1))); kr.k = mische(kv, Math.min(kv, 0.62 * s * d.bau.ko), weich(0.8, 1, u0)); };
    yield* this.abl.gleite(6.4, (u) => { u0 = u; d.schau(kr.p, 1); if ((ft -= sp.dt) < 0) { ft = 0.07; sp.funken.neu(kr.p.x, kr.p.y + 0.3 * kr.k, kr.p.z - 0.05, { bild: 'stern', farbe: [kr.q.farbe, '#fff3b0', '#ffffff'], gr: 0.16 * kv, leben: 0.9, v: [0, -0.2, 0], streu: 0.3 * kv, dreh: 3 }); } }); sp.ton.spiel('plopp', { laut: 0.4, rate: 1.5 }); d.tu('staunen'); sp.ton.dino('frage', g, { laut: 0.5 }); sp.sag('mal_nase'); yield 2.0; sp.ton.dino('lach', g, { laut: 0.6 }); d.tu('kichern'); sp.kind.haltung('jubelt'); yield 0.7;
    const p0 = kr.p.clone(); let w0 = 0; kr.halt = () => { t += sp.dt; this.boden(S)(n); kr.p.lerpVectors(p0, n, weich(0, 1, w0)); kr.p.y += Math.sin(w0 * Math.PI) * 1.1 * s; kr.neig = 0.2 * Math.sin(t * 5); kr.gier = S.von[3]; kr.k = mische(p0.k ?? kr.k, kv, w0); kr.fl = 1 - klapp * (0.5 + 0.5 * Math.sin(t * takt)) * (1 - w0); }; yield* this.abl.gleite(1.5, (u) => { w0 = u; d.schau(kr.p, 1); }); kr.k = kv; kr.fl = 1; kr.neig = 0; yield* this._landet(kr); sp.kind.haltung('steht'); sp.herzen(3); yield 0.7;
  }
  /** Fisch und Boot: schwimmen durch die Luft, lauter Blasen */
  *_schwimmt(kr, S) {
    const sp = this.sp, d = sp.gross, s = d.bau.s, g = d.groesse, kv = kr.k, y0 = this.land(S.von[0], S.von[1]), von = kr.p.clone(), B = 1.75 * s; let u0 = 0, t = 0, ft = 0, alt = von.x; sp.sag('mal_schwimmt', { unterbrich: true }); sp.kind.haltung('staunt'); sp.ton.spiel('blubb', { laut: 0.6 });
    kr.halt = () => { t += sp.dt; const a = u0 * 12.566, k = weich(0, 0.12, u0) * weich(1, 0.88, u0); kr.p.set(von.x + Math.sin(a) * B * 0.9 * k, y0 + (0.95 * s + 0.16 * s * Math.sin(t * 2.2)) * k, von.z + 0.35 * s * Math.sin(a * 2) * k); const vx = kr.p.x - alt; alt = kr.p.x; if (Math.abs(vx) > 0.0005) kr.gier = naehern(kr.gier, vx < 0 ? Math.PI : 0, 7, sp.dt); kr.neig = 0.12 * Math.sin(t * 6) * k; };
    yield* this.abl.gleite(7, (u) => { u0 = u; d.schau(kr.p, 1); if ((ft -= sp.dt) < 0) { ft = 0.09; sp.funken.neu(kr.p.x, kr.p.y + 0.5 * kv, kr.p.z, { bild: 'blase', farbe: ['#dff6ff', '#ffffff'], gr: zufall(0.12, 0.26) * kv, leben: 1.6, v: [0, 0.6, 0], streu: 0.5 * kv, zieh: 0.6 }); if (Math.random() < 0.12) sp.ton.spiel('blubb', { laut: 0.35, rate: zufall(1, 1.5) }); } if (u > 0.5 && !S.lach) { S.lach = true; d.tu('kichern'); sp.ton.dino('lach', g, { laut: 0.5 }); } });
    kr.gier = S.von[3]; kr.neig = 0; yield* this._landet(kr); sp.ton.spiel('platsch', { laut: 0.5 }); this.mitte(kr, v); sp.funken.stoss(16, v.x, v.y, v.z, { bild: 'blase', farbe: ['#dff6ff', '#ffffff'], gr: 0.24 * kv, leben: 1.6, v: [0, 1.2, 0], streu: 1.4 * kv, zieh: 1 }, 0.3 * kv); sp.kind.haltung('jubelt'); sp.herzen(3); yield 1.1; sp.kind.haltung('steht');
  }
  /** Rakete: wackeln, zischen, weg ist sie – und kommt wieder */
  *_rakete(kr, S) {
    const sp = this.sp, d = sp.gross, s = d.bau.s, g = d.groesse, kv = kr.k, y0 = this.land(S.von[0], S.von[1]), H = 7.5 * s + 3; sp.sag('mal_rakete', { unterbrich: true }); d.schau(this.mitte(kr, w), 1); let ft = 0; const feuer = (z) => { if ((ft -= sp.dt) > 0) return; ft = 0.03; sp.funken.stoss(z, kr.p.x, kr.p.y + 0.05, kr.p.z + 0.05, { bild: 'staub', farbe: ['#ffd24a', '#ff8f3a', '#ffffff'], gr: 0.4 * kv, leben: 0.6, v: [0, -1.6 * kv, 0], streu: 0.9 * kv, wachs: 1.2, a: 0.8 }, 0.12 * kv); };
    sp.ton.spiel('zisch', { laut: 0.5 }); let t = 0; kr.halt = () => { kr.neig = 0.05 * Math.sin(t * 60); }; while (t < 1.3) { yield 0; t += sp.dt; feuer(2); } sp.ton.spiel('rakete', { laut: 0.6 }); sp.kind.haltung('jubelt'); d.tu('staunen'); kr.neig = 0; let y = 0; kr.halt = () => { kr.p.y = y0 + y; }; yield* this.abl.gleite(1.5, (u) => { y = H * u * u; feuer(3); d.schau(kr.p, 1); }); const auf = kr.daZ; kr.p.y = y0 + H; yield 0.8; sp.ton.dino('frage', g, { laut: 0.6 }); sp.sag('mal_wo'); yield 1.5; void auf;
    sp.ton.spiel('hui', { laut: 0.5, rate: 0.8 }); const x0 = S.von[0] + 1.1 * s; yield* this.abl.gleite(2.6, (u) => { y = H * (1 - weich(0, 1, u)); kr.p.x = mische(x0, S.von[0], u); kr.neig = 0.25 * Math.sin(u * 9) * (1 - u); d.schau(kr.p, 1); if ((ft -= sp.dt) < 0) { ft = 0.06; sp.funken.neu(kr.p.x, kr.p.y + 0.8 * kv, kr.p.z, { bild: 'stern', farbe: ['#fff3b0', '#ffffff', kr.q.farbe], gr: 0.2 * kv, leben: 1, streu: 0.5 * kv, dreh: 3 }); } }); kr.p.x = S.von[0]; kr.neig = 0; yield* this._landet(kr); this.laut(kr, 'quieklach'); d.tu(g < 1.5 ? 'freuen' : 'nicken'); sp.ton.dino('freude', g, { laut: 0.5 }); sp.herzen(4); yield 1.1; sp.kind.haltung('steht');
  }
  /** Auto und Lok: zwei Runden mit Hupen */
  *_faehrt(kr, S) {
    const sp = this.sp, d = sp.gross, s = d.bau.s, g = d.groesse, kv = kr.k, L = kr.q.laut ?? 'tut'; sp.sag('mal_faehrt', { unterbrich: true }); sp.ton.spiel(L, { laut: 0.45, rate: 1.3 }); sp.kind.haltung('jubelt'); let u0 = 0, t = 0, ft = 0, hu = 1.2; const A = 1.55 * s, T = 0.75 * s; kr.halt = () => { t += sp.dt; const a = u0 * 12.566, x = S.von[0] + Math.sin(a) * A, z = S.von[1] - (1 - Math.cos(a)) * T * 0.6; kr.p.set(x, this.land(x, z) + 0.03 * kv * Math.abs(Math.sin(t * 13)), z); kr.gier += winkel(Math.atan2(Math.sin(a) * T * 0.6, Math.cos(a) * A) - kr.gier) * (1 - Math.exp(-7 * sp.dt)); kr.neig = 0.05 * Math.sin(t * 13); };
    yield* this.abl.gleite(7.5, (u) => { u0 = weich(0, 1, u) * 0.5 + u * 0.5; d.schau(kr.p, 1); if ((ft -= sp.dt) < 0) { ft = 0.08; sp.funken.neu(kr.p.x, kr.p.y + (L === 'tuut' ? 0.95 * kr.q.hoehe : 0.05) * kv, kr.p.z, { bild: 'staub', farbe: '#ffffff', gr: 0.26 * kv, leben: 0.8, v: [0, 0.6, 0], streu: 0.25 * kv, wachs: 1.3, a: 0.55 }); } if ((hu -= sp.dt) < 0) { hu = 1.5; sp.ton.spiel(L, { laut: 0.4, rate: zufall(1.2, 1.45), seite: sp.seite(kr.p) }); d.yFeder.v = 1.5; } }); kr.neig = 0; kr.gier = S.von[3]; yield* this._landet(kr); d.tu('kichern'); sp.ton.dino('lach', g, { laut: 0.5 }); sp.herzen(3); yield 1; sp.kind.haltung('steht');
  }
  /** Schnecke: kriecht ganz gemütlich zum Dino und kitzelt ihn */
  *_kriecht(kr, S) {
    const sp = this.sp, d = sp.gross, s = d.bau.s, g = d.groesse, kv = kr.k, x1 = mische(S.von[0], d.pos.x, 0.5); sp.sag('mal_kriecht', { unterbrich: true }); let t = 0, ft = 0; const lauf = function* (a, b, gi, da) { let q = 0; yield* this.abl.gleite(da, (u) => { t += sp.dt; q = Math.sin(t * 5); kr.halt = () => { const x = mische(a, b, u + 0.02 * q); kr.p.set(x, this.land(x, S.von[1]), S.von[1]); kr.gier = naehern(kr.gier, gi, 6, sp.dt); kr.qu = 0.09 * q; }; d.schau(kr.p, 1); if ((ft -= sp.dt) < 0) { ft = 0.09; sp.funken.neu(kr.p.x, kr.p.y + 0.06, kr.p.z + 0.1, { bild: 'funke', farbe: ['#ff8fc0', '#ffd24a', '#8fd8ff', '#b7f0a0'], gr: 0.22 * kv, leben: 2.2, streu: 0.1 }); } }); }; yield* lauf.call(this, S.von[0], x1, Math.PI, 2.8);
    sp.ton.spiel('quietsch', { laut: 0.3, rate: 1.4 }); d.tu('kichern'); sp.ton.dino('lach', g, { laut: 0.6 }); this.laut(kr, 'quieklach'); d.yFeder.v = 2; sp.herzen(3); yield 1.4; yield* lauf.call(this, x1, S.von[0], 0, 2.4); kr.gier = S.von[3]; yield* this._landet(kr); yield 0.5;
  }
  /** kleiner Dino: stampft, und der große macht mit */
  *_stampft(kr, S) {
    const sp = this.sp, d = sp.gross, s = d.bau.s, g = d.groesse, kv = kr.k; sp.sag('mal_stampft', { unterbrich: true }); d.schau(this.mitte(kr, w), 1); sp.kind.haltung('jubelt'); for (let i = 0; i < 6; i++) { yield* this.spring(kr, (o) => { const x = S.von[0] + (i & 1 ? 0 : 0.5 * s * (i % 4 ? -1 : 1)); o.set(x, this.land(x, S.von[1]), S.von[1]); }, 0.38, 0.4 * s, kv); kr.quV -= 7; sp.ton.spiel('plumms', { laut: 0.55, rate: 1.2 }); sp.kamera.schuettel(0.16); sp.funken.stoss(5, kr.p.x, kr.p.y + 0.05, kr.p.z, { bild: 'staub', farbe: '#ffffff', gr: 0.3 * kv, leben: 0.6, v: [0, 0.5, 0], streu: 1.1 * kv, wachs: 1, a: 0.5 }, 0.2 * kv); yield 0.16; d.yFeder.v = [3, 2.5, 2][Math.round(g)]; sp.ton.spiel('plumms', { laut: 0.5, rate: 0.8, verz: 0.22 }); if (i === 2) { this.laut(kr, 'quiekoh', { laut: 0.7 }); sp.ton.dino('freude', g, { laut: 0.6, verz: 0.4 }); } yield 0.3; } kr.halt = null; if (Math.abs(kr.p.x - S.von[0]) > 0.02) { yield* this.spring(kr, this.boden(S), 0.4, 0.3 * s, kv); yield* this._landet(kr); } d.tu('kichern'); sp.herzen(4); yield 0.9; sp.kind.haltung('steht');
  }
  /** Katze: macht es sich auf dem Kopf vom Dino gemütlich */
  *_sitzt(kr, S) { this.laut(kr, kr.q.laut ?? 'miau'); yield* this._hut(kr, S); }
  // ---- Bild für Bild ----
  zeigen(dt) {
    const sp = this.sp, d = sp.gross; if (this.warte.length && sp.stufe) { const e = this.warte.pop(), kr = this.neu(e.s, e); kr.da = 0; if (this.ort === 'malen') { sp.stufen.malen.zuschauer(); } else { const i = this.bewohner().indexOf(e); kr.nr = i; const o = i >= 0 && !sp.zweites ? this._platz(i, this.ort) : null; if (o) { kr.platz = o; this.stell(kr); kr.daZ = 1; } } }
    this.abl.update(dt); let na = 0, nf = 0; const f = sp.finger;
    for (const kr of this.l.slice()) {
      kr.da = naehern(kr.da, kr.zieht ? 0 : kr.daZ, 8, dt); if (kr.zieht && kr.da < 0.02) { this.weg(kr); continue; } kr.m.visible = kr.da > 0.02; if (!kr.m.visible) continue; const frei = !kr.halt && !kr.blatt, q = kr.q;
      if (kr.halt) kr.halt(dt); else if (frei && kr.platz && this.spiel?.kr !== kr) this._wohnt(kr, dt);
      // Federn: hüpfen, quetschen, aufblasen
      if (frei || (this.spiel?.kr === kr && this.spiel.tanz)) { kr.yV -= 9.5 * Math.sqrt(kr.k) * dt * 1.25; kr.y += kr.yV * dt; if (kr.y < 0) { if (kr.yV < -0.8) kr.quV += kr.yV * 0.9; kr.y = 0; kr.yV = 0; } } const h = Math.min(dt, 0.034); for (let i = 0; i < 2; i++) { kr.quV += (-kr.qu * 210 - kr.quV * 13) * h * 0.5; kr.qu += kr.quV * h * 0.5; if (!kr.halt || kr.dickZ !== 1 || kr.dick !== 1) { kr.dickV += ((kr.dickZ - kr.dick) * 130 - kr.dickV * 9) * h * 0.5; kr.dick = Math.max(0.015, kr.dick + kr.dickV * h * 0.5); } }
      const at = Math.sin(sp.t * 2.1 + kr.blinz) * 0.012, qy = 1 + klemme(kr.qu, -0.35, 0.4) + at, qx = 1 / Math.sqrt(qy), K = kr.k * kr.da, fl = kr.fl ?? 1; kr.m.position.copy(kr.p); if (!kr.blatt) kr.m.position.y += kr.y + 0.06 * K * kr.fuss; kr.m.rotation.set(0, kr.blatt ? 0 : kr.gier, kr.neig); kr.m.scale.set(K * qx * fl, K * qy, K * qx * kr.dick); kr.m.updateMatrixWorld();
      // Augen: blinzeln und gucken
      kr.blinz -= dt; if (kr.blinz < -0.14) kr.blinz = zufall(1.6, 4.5); kr.auf = naehern(kr.auf, kr.aufZ, 9, dt); const zu = kr.auf * (kr.blinz < 0 ? 0.12 : 1); kr.blickT -= dt; if (kr.blickT < 0 && kr.eintrag) { if (f.da && !f.taste) sp.fingerPunkt(kr.blick); else kr.blick.copy(Math.sin(sp.t * 0.7 + kr.p.x * 3) > 0 ? d.kopfWelt : sp.kamera.c.position); }
      if (kr.auf > 0.02 || kr.eintrag) { v.copy(kr.blick); kr.m.worldToLocal(v); for (const a of q.augen) { if (na >= VIEL) break; const bx = klemme(Math.atan2(v.x - a.x, Math.max(0.15, v.z - a.z)), -0.62, 0.62), by = klemme(Math.atan2(v.y - a.y, Math.max(0.3, Math.hypot(v.x - a.x, v.z - a.z))), -0.55, 0.55); (kr.bx ??= 0); kr.bx = naehern(kr.bx, bx, 6, dt); kr.by = naehern(kr.by ?? 0, by, 6, dt); const dz = 1 / Math.max(0.5, kr.dick), r = a.r * (kr.blatt ? klemme(kr.auf * 1.4) : 1); m1.compose(v2.set(a.x, a.y, a.z + 0.02), q1.setFromEuler(e1.set(-kr.by, kr.bx, 0)), v3.set(r, r * Math.max(0.09, zu), r)); if (kr.blatt || kr.dick !== 1) { m2.makeScale(1, 1, dz); m1.premultiply(m2); m1.elements[14] = (a.z * kr.dick + 0.02) * dz; } m2.multiplyMatrices(kr.m.matrixWorld, m1); this.augen.setMatrixAt(na++, m2); } }
      if (kr.fuss > 0.02) { const lu = kr.y > 0.02 || kr.halt, c = Math.cos(kr.gier), si = Math.sin(kr.gier); for (const [i, x] of q.fuesse.entries()) { if (nf >= VIEL) break; const fx = x * K * kr.fuss; q1.setFromEuler(e1.set(lu ? 0.5 + 0.35 * Math.sin(sp.t * 16 + i * 3) : 0, kr.gier, 0)); m2.compose(v2.set(kr.p.x + fx * c, kr.p.y + kr.y, kr.p.z - fx * si), q1, v3.setScalar(K * kr.fuss)); this.fuesse.setMatrixAt(nf, m2); this.fuesse.setColorAt(nf++, kr.farbe); } }
    }
    this.augen.count = na; this.fuesse.count = nf; this.augen.visible = na > 0; this.fuesse.visible = nf > 0; if (na) this.augen.instanceMatrix.needsUpdate = true; if (nf) { this.fuesse.instanceMatrix.needsUpdate = true; this.fuesse.instanceColor.needsUpdate = true; }
  }
  /** Leben am eigenen Platz: hinhüpfen, umschauen, kleine Hopser */
  _wohnt(kr, dt) {
    const sp = this.sp; if (this.ort === 'heim' || this.ort === 'schlaf') { if (kr.daZ && kr.nr >= 0) kr.platz = this._platz(kr.nr, this.ort); } if (this.ort === 'schlaf') { const p = sp.stufe.phase; kr.aufZ = p === 'decke' || p === 'zu' || p === 'nacht' ? 0 : 1; } const o = kr.platz, dx = o[0] - kr.p.x, dz = o[1] - kr.p.z, e = Math.hypot(dx, dz); kr.k = naehern(kr.k, o[2] * kr.gr, 5, dt);
    if (e > 0.04 * kr.k) { const sch = Math.min(e, (0.9 * kr.k + 0.35 * e + 0.5) * 1.5 * dt); if (kr.y > 0 || e < 0.1 * kr.k) { kr.p.x += (dx / e) * sch; kr.p.z += (dz / e) * sch; } if (kr.y <= 0 && kr.yV <= 0 && e > 0.1 * kr.k) { kr.yV = 2.1 * Math.sqrt(kr.k); kr.quV += 2; if (sp.stufeName !== 'schlaf' || sp.stufe.phase === 'weg') sp.ton.spiel('huepf', { laut: 0.12, rate: 1.3, seite: sp.seite(kr.p) }); } kr.gier += winkel((e > 0.5 * kr.k ? Math.atan2(dx, dz) : o[3]) - kr.gier) * (1 - Math.exp(-8 * dt)); } else kr.gier += winkel(o[3] - kr.gier) * (1 - Math.exp(-5 * dt));
    kr.p.y = this.land(kr.p.x, kr.p.z); if (this.ort !== 'schlaf' && (kr.huT -= dt) < 0) { kr.huT = zufall(4.5, 10); this.huepf(kr, 0.6); if (Math.random() < 0.3) this.laut(kr, 'quiek', { laut: 0.16 }); }
  }
}
const v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
