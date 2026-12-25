import * as THREE from 'three';
import { Welt, hoehe } from '../welt/welt.js';
import { SEE, strahlBoden } from '../welt/gelaende.js';
import { Dino } from '../dino/dino.js';
import { Figur } from '../kind/figur.js';
import { wind } from '../welt/pflanzen.js';
import { Falter, nest, matsch } from '../welt/dinge.js';
import { klemme, naehern, winkel, zufall, mische, weich } from '../mathe.js';
import { Ablauf } from './ablauf.js';
import { sichern, neuAnfangen } from './stand.js';
import { Ei } from './ei.js'; import { Pizza, PizzaPlatz } from './pizza.js'; import { Werkstatt, WagenPlatz } from './werkstatt.js'; import { Band, BandPlatz } from './band.js'; import { Farbwahl } from './farbwahl.js'; import { Heim } from './heim.js'; import { Bad } from './bad.js'; import { Schlaf } from './schlaf.js'; import { Ritt } from './ritt.js'; import { Besuch } from './besuch.js';
import { Verkleiden } from './verkleiden.js'; import { Wetter } from './wetter.js'; import { Pfuetzen } from './pfuetzen.js'; import { Zug } from './zug.js'; import { Zwerg } from './zwerg.js'; import { Schnee } from './schnee.js'; import { Sandkasten, BuddelPlatz } from './sandkasten.js'; import { Malen, MalPlatz } from './malen.js'; import { KrakelSchar } from './krakel.js'; import { Tauchen } from './tauchen.js'; import { Rakete } from './rakete.js'; import { Schlittenfahrt, SchlittenPlatz } from './schlitten.js'; import { Zugfahrt, BahnPlatz } from './zugfahrt.js'; import { Garten, GartenPlatz } from './garten.js'; import { Fest, FestPlatz } from './fest.js'; import { verschneien } from '../welt/schnee.js';
import { Vorbau } from './vorbau.js';

const TEMPO = [2.0, 1.4, 1.35]; // Körperlängen je Sekunde
const v = new THREE.Vector3(), v2 = new THREE.Vector3();

export class Spiel {
  constructor({ leinwand, ui, ton, stand }) {
    this.ui = ui; this.ton = ton; this.stand = stand; this.w = new Welt(leinwand); this.szene = this.w.szene; this.kamera = this.w.kamera; this.funken = this.w.funken;
    const d = (this.dino = this.gross = new Dino()); this.zwerg = new Zwerg(this); this.zweites = false; d.boden = hoehe; d.kam = this.kamera.c.position; this.szene.add(d.objekt); d.farbe(stand.farbe, stand.stufe === 'heim' ? stand.muster : null); d.update(1 / 60); d.beiSchritt = (f, st) => this._schritt(f, st);
    const k = (this.kind = new Figur('kind')); this.szene.add(k.objekt); this.kindGier = 0; this.kindFrei = true; k.blick = new THREE.Vector3(); this.redetNoch = 0; ton.beiReden = (s) => { this.redetNoch = s; };
    this.falter = new Falter('#ffb13d', 0.13); this.szene.add(this.falter.objekt); this.fz = new THREE.Vector3(1, 1, 0); this.falterT = 0;
    this.nest = verschneien(nest(), 0.9); this.szene.add(this.nest); this.matsch = matsch(); this.szene.add(this.matsch);
    this.besuch = new Besuch(this); this.hut = new Verkleiden(this); this.buddel = new BuddelPlatz(this); this.mal = new MalPlatz(this); this.krakel = new KrakelSchar(this); this.wetter = new Wetter(this); this.pfuetzen = new Pfuetzen(this); this.rodel = new SchlittenPlatz(this); this.bahn = new BahnPlatz(this); this.beet = new GartenPlatz(this); this.feier = new FestPlatz(this); this.ofen = new PizzaPlatz(this); this.auto = new WagenPlatz(this); this.muschel = new BandPlatz(this); this.zug = new Zug(this); this.abl = new Ablauf(); this.t = 0; this.ruhe = 0; this.hinweisNr = 0; this.dt = 0; this.pausiert = false; this.vogelT = 3; this.strahl = new THREE.Raycaster(); this.blickT = 0;
    this.finger = { da: false, x: 0, y: 0, weg: 0, t: 0, dx: 0, dy: 0, vx: 0, vy: 0, taste: null, ray: this.strahl.ray, ndc: new THREE.Vector2(), punkt: new THREE.Vector3() };
    this.stufen = { ei: new Ei(this), farbe: new Farbwahl(this), heim: new Heim(this), bad: new Bad(this), schlaf: new Schlaf(this), ritt: new Ritt(this), buddeln: new Sandkasten(this), malen: new Malen(this), tauchen: new Tauchen(this), rakete: new Rakete(this), schlitten: new Schlittenfahrt(this), zugfahrt: new Zugfahrt(this), garten: new Garten(this), fest: new Fest(this), pizza: new Pizza(this), werkstatt: new Werkstatt(this), band: new Band(this) }; this.stufe = null; verschneien(this.hut.kiste.objekt, 0.5); this.schnee = new Schnee(this);
    this.vorbau = new Vorbau(this); ui.verbinde(this);
  }
  /** ein Zeiger gilt: der zuletzt aufgesetzte (ein aufliegender Handballen stört so nicht) */
  beginn(e, taste) { if (this.finger.da) this.hoch(); this.zeiger = e?.pointerId ?? -1; const b = taste && !e ? this.ui.tasteMitte(taste) : null; this.runter(e?.clientX ?? b?.x ?? 0, e?.clientY ?? b?.y ?? 0, taste); }
  neu() { this.stufe.vergiss = true; this.abl.alleAus(); this.besuch.weg(); this.krakel.leeren(); neuAnfangen(this.stand); this.schnee.aus(); this.hut.setze(null); this.hut.weg(); this.buddel.weg(); this.mal.weg(); this.pfuetzen.weg(); this.rodel.weg(); this.bahn.weg(); this.beet.weg(); this.feier.weg(); this.ofen.weg(); this.auto.weg(); this.muschel.weg(); this.dino.farbe(this.stand.farbe, null); this.wechsel('ei'); }
  sichern() { sichern(this.stand); }
  // ---- Stufen ----
  /** wohin es beim Laden und nach dem Ausritt geht: ein mitgebrachtes Ei will zuerst ausgebrütet werden */
  zuhause() { const k = this.stand.klein; return this.stand.stufe !== 'heim' ? this.stand.stufe : k && k.z !== 'da' ? k.z : 'heim'; }
  /** Beim zweiten Ei spielt das Geschwisterchen die Hauptrolle, der Große schaut zu */
  _rolle(name) { const k = this.stand.klein; this.zweites = (name === 'ei' || name === 'farbe') && this.stand.stufe === 'heim' && !!k && k.z !== 'da'; this.dino = this.zweites ? this.zwerg.hole() : this.gross; }
  /** Farbe und Muster dessen, der gerade die Hauptrolle hat */
  get profil() { return this.zweites ? this.stand.klein : this.stand; }
  /** weicher Wechsel durch ein Ei-förmiges Loch */
  wechsel(name, arg) { if (this.wechselt) return; this.wechselt = true; this.merkt = null; this.ui.hand(null); this.ui.blase(null); this.ui.vorhang(1); const l = new Ablauf(), self = this; this.wAbl = l; l.starte((function* () { yield () => self.ui.vh > 0.995; yield 0; yield 0; self.setze(name, arg);
    if (!self.hand) { let ok = false; const bis = performance.now() + 9000; self.w.wartet = true; self.w.bereit().then(() => { ok = true; }); yield () => ok || performance.now() > bis; self.w.wartet = false; } yield 0.2; self.ui.vorhang(0); yield 0.3; self.wechselt = false; self.wAbl = null; const t = self.merkt; self.merkt = null; if (t && self.ui.tasten[t]) self.stufe.taste?.(t, self.finger); })()); }
  setze(name, arg) { this.krakel.szeneAus(); this.stufe?.ende?.(); this.abl.alleAus(); this.ui.leiste(null); this.ui.hand(null); this.ruhe = 0; this.hinweisNr = 0; this._rolle(name); this.stufe = this.stufen[name]; this.stufeName = name; if (name !== 'heim') this.mal.an = this.bahn.an = this.beet.an = this.feier.an = this.ofen.an = this.auto.an = this.muschel.an = false; this.stufe.vergiss = false; this.stufe.start(arg); this.zwerg.stufe(name, arg); this.krakel.stufe(name, arg); this.schnee.stufe(name); }
  // ---- Eingabe ----
  _finger(x, y) { const f = this.finger, b = this.breite, h = this.hoeheB; f.x = x; f.y = y; f.ndc.set((x / b) * 2 - 1, 1 - (y / h) * 2); this.strahl.setFromCamera(f.ndc, this.kamera.c); }
  runter(x, y, taste) { const f = this.finger; f.da = true; f.weg = 0; f.t = 0; f.vx = f.vy = 0; f.sx = x; f.sy = y; f.taste = taste ?? null; this._finger(x, y); this.ruhe = 0; this.ui.hand(null); if (this.wechselt) { if (taste) this.merkt = taste; return; } if (taste) this.stufe.taste?.(taste, f); else this.stufe.runter?.(f); }
  zieh(x, y) { const f = this.finger; if (!f.da) return; const dx = x - f.x, dy = y - f.y, w = Math.hypot(dx, dy); f.weg += w; f.dx = dx; f.dy = dy; const dt = Math.max(0.004, f.t - (f.tl ?? 0)); f.tl = f.t; f.vx = mische(f.vx, dx / dt, 0.4); f.vy = mische(f.vy, dy / dt, 0.4); this._finger(x, y); this.ruhe = 0; if (!this.wechselt) this.stufe.zieh?.(f, w); }
  hoch() { const f = this.finger; if (!f.da) return; f.da = false; this.ruhe = 0; if (!this.wechselt) this.stufe.hoch?.(f); f.taste = null; }
  /** Punkt unter dem Finger in Tiefe des Dinos (für Blick und Schwamm) */
  fingerPunkt(out, tiefe = 0) { const c = this.kamera.c, r = this.strahl.ray; c.getWorldDirection(v); v2.copy(this.dino.kopfWelt).lerp(this.dino.pos, 0.35).sub(c.position); const d = v2.dot(v) - tiefe; return out.copy(r.origin).addScaledVector(r.direction, d / Math.max(0.2, r.direction.dot(v))); }
  aufBild(p, out = {}) { v.copy(p).project(this.kamera.c); out.x = (v.x * 0.5 + 0.5) * this.breite; out.y = (0.5 - v.y * 0.5) * this.hoeheB; out.vorn = v.z < 1; return out; }
  seite(p) { return klemme(this.aufBild(p, (this._ab ??= {})).x / this.breite - 0.5, -0.5, 0.5) * 1.2; }
  boden(out) { return strahlBoden(this.strahl.ray.origin, this.strahl.ray.direction, out); }
  // ---- Hilfen für die Stufen ----
  sag(id, o) { return this.ton.sag(id, o); }
  /** Größe des Dinos samt Umgebung */
  groesse(g) { const d = this.dino; d.setzeGroesse(g); this.w.massstab(d.bau.s, g); this.w.radius = 4.6 * d.bau.s; }
  platz(s = this.dino.bau.s) { return { kind: [1.02 * s + 0.6, 0.55 * s + 0.12 + 0.9 * Math.max(0, s - 1.02)], nest: [-3.0 * s - 1.6, -0.9 * s], matsch: [3.1 * s + 1.5, -0.7 * s], rm: 1.55 * s + 0.35 }; }
  /** Gras aussparen: Nest, Schlammloch; Blumen auch rund um den Dino */
  loecher(a, b, c) { [a, b, c].forEach((l, i) => wind.uLoch.value[i].set(l?.[0] ?? 0, l?.[1] ?? 0, l?.[2] ?? 0.01)); }
  heimKamera(o = {}) { const s = this.dino.bau.s, g = this.dino.groesse; this.kamera.soll({ x: 0.34 * s + 0.1, y: hoehe(0, 0) + mische(0.9, 1.2, klemme(g / 2)) * s + 0.02, z: 0, ab: mische(8.0, 9.6, klemme(g / 2)) * s, hoch: mische(0.17, 0.05, klemme(g / 2)), gier: 0.12, ...o }); }
  kindSetze(x, z, gier) { const k = this.kind.objekt; k.position.set(x, hoehe(x, z), z); k.rotation.set(0, gier, 0); k.scale.setScalar(1); this.kindGier = gier; this.kindFrei = true; this.kind.gehen = 0; }
  *kindGeht(x, z, gier = null, tempo = 1.7) { const o = this.kind.objekt, k = this.kind; k.haltung('steht'); while (true) { const dx = x - o.position.x, dz = z - o.position.z, d = Math.hypot(dx, dz); if (d < 0.06) break; const s = Math.min(d, tempo * this.dt); o.position.x += (dx / d) * s; o.position.z += (dz / d) * s; o.position.y = hoehe(o.position.x, o.position.z); this.kindGier = Math.atan2(dx, dz); k.gehen = naehern(k.gehen, 1, 10, this.dt); yield 0; } k.gehen = 0; if (gier !== null) this.kindGier = gier; }
  /** Dino läuft zu einem Punkt; danach Drehung auf gier */
  *laufe(x, z, { tempo = 1, nah = 0.22, gier = null, d = this.dino } = {}) {
    const s = d.bau.s; let e = 1e9, zeit = 0; const vm = this.tempo(d) * tempo; d.haltung('steht', 5);
    while (true) { const dt = this.dt, dx = x - d.pos.x, dz = z - d.pos.z; e = Math.hypot(dx, dz); if (e < nah * s || (zeit += dt) > 30) break; const w = winkel(Math.atan2(dx, dz) - d.gier); d.gierV = naehern(d.gierV, klemme(w * 2.6, -1.9, 1.9) * Math.max(0.55, d.tempo), 7, dt); d.v = naehern(d.v, vm * klemme(e / (0.8 * s), 0.3, 1) * Math.max(0, Math.cos(klemme(w, -1.57, 1.57))) ** 1.5, 5, dt); yield 0; }
    if (gier !== null) yield* this.drehe(gier, 0.06, d); this.steh(d);
  }
  *drehe(gier, nah = 0.06, d = this.dino) { let zeit = 0; while ((zeit += this.dt) < 8) { const w = winkel(gier - d.gier); d.v = naehern(d.v, 0, 7, this.dt); if (Math.abs(w) < nah && Math.abs(d.v) < 0.05) break; d.gierV = naehern(d.gierV, klemme(w * 2.8, -1.7, 1.7) * Math.max(0.6, d.tempo), 8, this.dt); yield 0; } this.steh(d); }
  steh(d = this.dino) { d.v = 0; d.gierV = 0; }
  tempo(d = this.dino) { const g = klemme(d.groesse, 0, 2), i = Math.min(1, g | 0); return mische(TEMPO[i], TEMPO[i + 1], g - i) * d.bau.s; }
  herzen(n = 3, p = null) { const d = this.dino, s = d.bau.s; v.copy(p ?? d.kopfWelt); if (!p) v.y += 0.35 * s; this.funken.stoss(n, v.x, v.y, v.z, { bild: 'herz', farbe: ['#ff5d7a', '#ff8fa3', '#ff476a'], gr: 0.2 * s + 0.05, leben: 1.4, v: [0, 0.75 * s + 0.15, 0], streu: 0.35 * s, g: 0, zieh: 0.8, wachs: 0.5, dreh: 0.5 }, 0.12 * s); }
  sterne(n, p, gr = 0.14, o = {}) { this.funken.stoss(n, p.x, p.y, p.z, { bild: 'stern', farbe: ['#ffe066', '#fff3b0', '#ffb84d', '#ffffff'], gr, leben: 1.0, streu: gr * 9, g: gr * 6, zieh: 1.4, dreh: 3, ...o }, gr * 0.6); }
  // ---- Schritte: Klang, Staub, Wackeln, Platschen ----
  _schritt(f, st, d = this.gross) {
    const g = Math.round(klemme(d.groesse, 0, 2)), s = d.bau.s, p = f.p, nass = p.y < SEE.y - 0.12 && Math.hypot(p.x - SEE.x, p.z - SEE.z) < SEE.r * 1.35, se = this.seite(p);
    if (nass) { this.w.see.ring(p.x, p.z, 0.42 * s); this.ton.spiel('platsch', { laut: 0.32 + 0.2 * Math.random(), rate: [1.5, 1.2, 0.95][g], streu: 0.15, seite: se, hall: 0.2 }); this.funken.stoss(12, p.x, SEE.y + 0.1, p.z, { bild: 'tropfen', farbe: ['#dff6ff', '#a9e2f5', '#ffffff'], gr: 0.11 * s, leben: 0.95, v: [0, 2.1 * s, 0], streu: 0.95 * s, g: 9, zieh: 0.3 }, 0.12 * s); if (g === 2) this.kamera.schuettel(0.14); return; }
    if (this.pfuetzen.an && this.pfuetzen.tritt(p, s, g)) return;
    if (this.schnee.da > 0.35) { this.w.spuren.druck(p.x, p.z, 0.24 * s, 0.6 + 0.4 * st); this.ton.spiel('knirsch', { laut: [0.16, 0.26, 0.42][g], rate: [1.35, 1.05, 0.72][g], seite: se }); }
    this.ton.spiel('schritt' + g, { laut: [0.2, 0.4, 0.8][g] * mische(0.6, 1, st), streu: 0.09, seite: se, hall: [0.04, 0.1, 0.22][g] });
    if (g > 0) this.funken.stoss(g === 2 ? 7 : 3, p.x, p.y + 0.05 * s, p.z, { bild: 'staub', farbe: ['#f2e4bd', '#e2d3a0', '#d9d9a8'], gr: 0.34 * s, leben: 0.9, v: [0, 0.25 * s, 0], streu: 0.42 * s, g: 0, zieh: 2.6, wachs: 1.3, a: 0.42 }, 0.12 * s);
    if (g === 2) { this.kamera.schuettel(0.42 * st + 0.08); if (Math.random() < 0.5) this.funken.stoss(3, p.x, p.y + 0.1, p.z, { bild: 'blatt', farbe: ['#8ccf5a', '#b9d65a', '#ffd35c'], gr: 0.3, leben: 1.3, v: [0, 3.2, 0], streu: 1.5, g: 5, zieh: 1.2, dreh: 6 }, 0.5); this.erschuettert?.(); }
  }
  // ---- Bild für Bild ----
  update(dt) {
    if (this.w.wartet) { this.wAbl?.update(dt); this.ui.update(dt); this.ton.takt(); return; } // hinter dem Vorhang
    this.dt = dt; this.t += dt; const { dino: d, kind: k, ton, finger: f } = this; f.t += dt; this.wAbl?.update(dt); this.abl.update(dt); this.stufe?.update?.(dt);
    if (!f.da && !this.wechselt) { this.ruhe += dt; const n = this.hinweisNr ? 13 : 7.5; if (this.ruhe > n) { this.ruhe = 0; if (this.stufe?.hinweis?.(this.hinweisNr) !== false) this.hinweisNr++; } }
    // Kind: Blick, Reden, Drehen
    this.redetNoch -= dt; k.reden = naehern(k.reden, this.redetNoch > 0 ? 1 : 0, 12, dt); if (this.kindFrei) { const o = k.objekt, w = winkel(this.kindGier - o.rotation.y); o.rotation.y += w * (1 - Math.exp(-7 * dt)); }
    this.blickT -= dt; if (this.blickT < 0) { this.blickT = zufall(1.6, 3.4); this.insBild = Math.random() < 0.45; } if (this.redetNoch > 0 || this.insBild) v.copy(this.kamera.c.position); else v.copy(d.kopfWelt); if (this.kindSchaut) v.copy(this.kindSchaut); k.blick.lerp(v, 1 - Math.exp(-5 * dt));
    // Schmetterling
    if (!this.stufe?.falter?.(dt)) { const s = d.bau.s, a = this.t * 0.42, q = this.fz; q.set(d.pos.x + Math.sin(a) * 1.7 * s + Math.sin(a * 2.7) * 0.4 * s, d.pos.y + (1.5 + 0.35 * Math.sin(a * 1.9)) * Math.max(0.6, s), d.pos.z + Math.cos(a * 0.8) * 1.1 * s + 0.4 * s); } this._flieg(dt);
    this.wetter.update(dt); this.schnee.update(dt); d.update(dt); this.zwerg.update(dt); this.stufe?.nach?.(dt); k.update(dt); this.w.fokus.copy(d.pos); this.w.update(dt, d); this.matsch.userData.u.t.value += dt; if (this.stufeName !== 'ritt' && this.matsch.visible) this.matsch.userData.blasen(dt);
    if (!this.w.buehne) { this.stufen.ritt._enten(dt); this.stufen.ritt.wunder.update(dt); this.zug.update(dt); } this.besuch.zeigen(dt); this.stufen.heim.ball.zeigen(dt); this.hut.zeigen(dt); this.buddel.zeigen(dt); this.mal.zeigen(dt); this.pfuetzen.zeigen(dt); this.rodel.zeigen(dt); this.bahn.zeigen(dt); this.beet.zeigen(dt); this.feier.zeigen(dt); this.ofen.zeigen(dt); this.auto.zeigen(dt); this.muschel.zeigen(dt); this.krakel.zeigen(dt);
    // Vögel, wenn es hell ist
    this.vogelT -= dt; if (this.vogelT < 0) { this.vogelT = zufall(3.5, 9); if (this.w.himmel.hell > 0.9 && !this.w.buehne) ton.spiel('vogel', { laut: zufall(0.05, 0.13), rate: zufall(0.85, 1.2), seite: zufall(-0.8, 0.8), hall: 0.5 }); }
    ton.takt(); this.ui.update(dt);
  }
  _flieg(dt) { const o = this.falter.objekt, q = this.fz; v.copy(o.position); if (v.distanceToSquared(q) > 900) o.position.copy(q); o.position.x = naehern(o.position.x, q.x, 2.4, dt); o.position.y = naehern(o.position.y, q.y + Math.sin(this.t * 6) * 0.05 * o.scale.x * 6, 2.4, dt); o.position.z = naehern(o.position.z, q.z, 2.4, dt); const dx = o.position.x - v.x, dz = o.position.z - v.z; if (dx * dx + dz * dz > 1e-7) o.rotation.y += winkel(Math.atan2(dx, dz) - o.rotation.y) * (1 - Math.exp(-5 * dt)); o.rotation.x = -0.35; o.rotation.order = 'YXZ'; this.falter.update(dt); }
  bild(b, h, pr) { this.breite = b; this.hoeheB = h; this.w.groesse(b, h, pr); }
}
export { hoehe, weich };
