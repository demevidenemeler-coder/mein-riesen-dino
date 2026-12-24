import * as THREE from 'three';
import { RF } from '../dino/dino.js';
import { Dino } from '../dino/dino.js';
import { gland } from '../welt/gartenland.js'; import { festland } from '../welt/festland.js'; import { pland } from '../welt/pizzaland.js';
import { hoehe } from '../welt/gelaende.js';
import { klemme, mische, naehern, weich, winkel, zufall, waehle } from '../mathe.js';
import { Ablauf } from './ablauf.js';
import { rutschbahn } from './rutschbahn.js';
const v = new THREE.Vector3(), w = new THREE.Vector3(), n = new THREE.Vector3();
const G = [0, 0.5, 0.9], EX = [1.85, 1.6, 1.5].map((x) => x * RF), RATE = [1.12, 1.02, 0.92]; // Alter → Körperbau, Vergrößerung, Stimmlage
const NACH = { freuen: 'freude', kichern: 'lach', gaehnen: 'gaehn', bruellen: 'bruell', staunen: 'frage', nicken: 'piep2', schuetteln: null, niesen: 'nies' }; // das macht er dem Großen nach
const REIHE = ['huepfer', 'rutsche', 'kreisel', 'rolle'], WACHT = { x: -1.75, z: -2.5, gier: 0.62 };
/** Das Geschwisterchen: lebt neben dem Riesen, macht ihm alles nach und kommt überallhin mit */
export class Zwerg {
  constructor(sp) { this.sp = sp; this.abl = new Ablauf(); this.d = null; this.modus = 'aus'; this.beim = false; this.echo = []; this.gesehen = new WeakSet(); this.l = Array.from({ length: 12 }, () => new THREE.Vector3()); this.bahn = new THREE.CatmullRomCurve3([], false, 'centripetal'); this.nr = 0; this.p = {}; this.y = 0; this.steig = 0; }
  hole() { if (!this.d) { const sp = this.sp, d = (this.d = new Dino()); d.boden = hoehe; d.kam = sp.kamera.c.position; d.objekt.visible = false; sp.szene.add(d.objekt); d.beiSchritt = (f, st) => sp._schritt(f, st, d); d.farbe('gelb', null); d.update(1 / 60); } return this.d; }
  get da() { return this.sp.stand.klein?.z === 'da'; }
  get lebt() { return this.modus !== 'aus' && this.modus !== 'wacht'; }
  mass(i = this.sp.stand.klein.groesse) { const d = this.d; d.extra = EX[i]; d.setzeGroesse(G[i]); }
  laut(name, o = {}) { const k = this.sp.stand.klein; return this.sp.ton.dino(name, 0, { laut: 0.55, seite: this.sp.seite(this.d.pos), ...o, rate: (o.rate ?? 1) * RATE[k?.groesse ?? 0] }); }
  herzen(n = 2) { const d = this.d, s = d.bau.s; v.copy(d.kopfWelt); v.y += 0.45 * s; this.sp.funken.stoss(n, v.x, v.y, v.z, { bild: 'herz', farbe: ['#ff5d7a', '#ff8fa3', '#ff476a'], gr: 0.42 * s, leben: 1.4, v: [0, 1.1 * s, 0], streu: 0.6 * s, zieh: 0.8, wachs: 0.5, dreh: 0.5 }, 0.15 * s); }
  staub(k = 6) { const d = this.d, s = d.bau.s; this.sp.funken.stoss(k, d.pos.x, d.hoeheG + 0.08 * s, d.pos.z, { bild: 'staub', farbe: ['#f2e4bd', '#e2d3a0'], gr: 0.42 * s, leben: 0.8, v: [0, 0.4 * s, 0], streu: 1.1 * s, zieh: 2.4, wachs: 1.2, a: 0.45 }, 0.2 * s); }

  // ---- Stufenwechsel ----
  stufe(name, arg = {}) {
    const sp = this.sp; this.abl.alleAus(); this.lauf = null; this.echo.length = 0; this.beim = false; if (sp.zweites) { this.modus = 'wacht'; this._wacht(); return; } this.wachtDa = false; if (!this.da) { if (this.d) this.d.objekt.visible = false; this.modus = 'aus'; return; }
    const neu = !this.lebt || !this.d.objekt.visible, d = this.hole(), k = sp.stand.klein; if (neu || !arg.weiter) d.farbe(k.farbe, k.muster); if (name === 'heim' && !arg.weiter) this.nr = 0; d.objekt.visible = true; this.frei(); this.mass(); d.wach = 1; d.zappeln = 0; d.mundHalt = 0; d.backen = d.buddelt = d.v = d.gierV = 0; d.wedeln = 0.5; d.kopfZielY = null; if (name !== 'schlaf') sp.ton.dinoVorrat(0); this.modus = name; this['_' + name]?.(arg, neu);
  }
  /** neue Haupttätigkeit; danach geht das Leben zu Hause weiter */
  mach(gen) { const d = this.d, self = this; this.abl.halt(this.lauf); this.beim = false; this.frei(); d.v = d.gierV = 0; d.zappeln = 0; d.backen = 0; if (d.haltungName !== 'steht') d.haltung('steht', 6); return (this.lauf = this.abl.starte((function* () { yield* gen; self.beim = false; if (self.modus === 'heim') yield* self.leben(); })())); }
  /** wieder festen Boden unter den Füßen */
  frei() { if (this.d) this.d.boden = hoehe; }
  /** frei im Raum: Punkt, Richtung und Neigung (m Höhe je m vorwärts) */
  luft(p, gier, steig = 0) { const d = this.d; d.pos.x = p.x; d.pos.z = p.z; d.pos.y = d.hoeheG = this.y = p.y; d.gier = gier; this.steig = steig; d.v = d.gierV = 0; d.boden = (this.ebene ??= (x, z) => this.y + this.steig * ((x - this.d.pos.x) * Math.sin(this.d.gier) + (z - this.d.pos.z) * Math.cos(this.d.gier))); for (const f of d.fuss) { d._neutral(f, f.p); f.t = 1; f.heb = 0; f.korr = f.akt = false; } }
  /** Hüpfer im Bogen von hier nach p */
  *sprung(ziel, dauer = 0.5, hoch = 1, gier = null) { const d = this.d, von = d.pos.clone(), g0 = d.gier, p = new THREE.Vector3(), z = typeof ziel === 'function' ? ziel : () => ziel; von.y = d.hoeheG; d.yFeder.v = 1.4; this.sp.ton.spiel('huepf', { laut: 0.35, rate: 1.35, seite: this.sp.seite(von) }); yield* this.abl.gleite(dauer, (u) => { const e = z(w); const g1 = gier ?? Math.atan2(e.x - von.x, e.z - von.z); p.lerpVectors(von, e, u); p.y += 4 * u * (1 - u) * hoch * (this.modus === 'ritt' ? 1 : RF); this.luft(p, g0 + winkel(g1 - g0) * klemme(u * 2.5)); }); d.yFeder.v = -1.6; }

  // ---- Zu Hause ----
  _heim(o, neu) { const d = this.d; if (!o.weiter || neu) { d.setzePosition(-2.7 * RF, 4.3 * RF, 0.5); d.haltung('steht', 50); d.pflege.fill(0); d.pflegeZeigen(); } else if (d.haltungName !== 'steht') d.haltung('steht', 3); d.schau(this.sp.kamera.c.position, 0.8); const self = this; if (o.geschwister) return; this.lauf = this.abl.starte((function* () { yield 0.9; if (o.wieder) { d.tu('freuen'); self.laut('freude'); d.wedeln = 1; yield 1.6; } yield* self.leben(); })()); }
  /** ein Platz vor dem Großen, frei vom Kind */
  ort() { return [zufall(-4.4, 2.3) * RF, zufall(3.1, 5.2) * RF]; }
  *geh(x, z, o = {}) { yield* this.sp.laufe(x, z, { d: this.d, nah: 0.25, ...o }); }
  *leben() {
    const sp = this.sp, d = this.d; d.wedeln = 0.5; while (this.modus === 'heim') {
      const r = Math.random(), heim = sp.stufen.heim; yield zufall(0.3, 1.4); d.schau(waehle([sp.kamera.c.position, sp.gross.kopfWelt, sp.kind.objekt.position, sp.falter.objekt.position]), 0.8);
      if (sp.schnee.spielt && r > 0.9) { yield* this.schneerolle(); continue; } if (r < 0.4) { const [x, z] = this.ort(); yield* this.geh(x, z, { tempo: zufall(0.8, 1.25) }); yield* sp.drehe(zufall(-0.5, 0.7), 0.15, d); }
      else if (r < 0.52) yield* this.kreisel(true);
      else if (r < 0.66) { // Schmetterling jagen
        const f = sp.falter.objekt.position; for (let i = 0; i < 2; i++) { yield* this.geh(klemme(f.x, -4.4 * RF, 2.3 * RF), klemme(f.z, 2.9 * RF, 5 * RF), { tempo: 1.35 }); d.schau(f, 1); d.tu('schnappen'); d.yFeder.v = 3; this.laut('piep', { laut: 0.35 }); yield 0.8; } }
      else if (r < 0.76) { d.haltung('liegt', 4); yield 0.8; if (Math.random() < 0.5) { d.tu('gaehnen'); this.laut('gaehn', { laut: 0.3 }); } yield zufall(1.5, 2.6); d.haltung('steht', 5); yield 0.5; }
      else if (r < 0.86) { // unter dem Großen hindurch
        yield* this.geh(0.1 * RF, 0.5 * RF, { tempo: 1.2 }); yield* sp.drehe(0.2, 0.15, d); d.schau(sp.kamera.c.position, 1); d.tu('staunen'); this.laut('piep', { laut: 0.35 }); yield 1.4; }
      else if (heim.frei()) yield* this.kuscheln();
      if (Math.abs(d.pos.x) < 2 * RF && d.pos.z < 2.4 * RF) { const [x, z] = this.ort(); yield* this.geh(x, z); }
    }
  }
  /** Nase an Nase */
  *kuscheln(erst = false) {
    const sp = this.sp, d = this.d, g = sp.gross, heim = sp.stufen.heim; heim.beschaeftigt = true; this.beim = true; const s = d.bau.s, a = 0.42, si = Math.sin(a), co = Math.cos(a); g.haltung('schnueffelt', erst ? 1.5 : 2.2); g.schau(null, 0); g.wedeln = 0.8; const vor = 5.3 * RF, seit = 1.75 * RF + 1.05 * s, x = si * vor - co * seit, z = co * vor + si * seit; d.schau(g.kopfWelt, 1); yield* this.geh(x - 0.5 * RF, z + 0.1, { tempo: erst ? 0.8 : 1.3, nah: 0.2 }); g.schau(d.kopfWelt, 0.8); yield* sp.drehe(a + 1.45, 0.1, d); d.schau(g.kopfWelt, 1); d.wedeln = 1; yield 0.25; // seitlich, damit beide Gesichter zu sehen sind
    d.tu('stupsen'); g.tu('blinzeln'); this.laut('piep2'); yield 0.4; sp.ton.dino('schnurr', 2, { laut: 0.6 }); g.tu('stupsen', { staerke: 0.35 }); this.herzen(4); if (erst || Math.random() < 0.5) sp.sag('klein_lieb', { unterbrich: erst }); yield 0.9; d.tu('kichern'); this.laut('lach', { laut: 0.4 }); this.herzen(3); yield 1.1; if (g.haltungName === 'schnueffelt') g.haltung('steht', 2.2); heim.schauT = 1.5; heim.schauZiel = 'du'; yield 0.7; heim.beschaeftigt = false; this.beim = false;
  }
  // ---- Antippen ----
  treffer(ray) {
    const d = this.d, sp = this.sp; if (!this.lebt || !d.objekt.visible) return null; const h = d.treffer(ray, 1.3); if (h) return h; v.copy(d.pos); v.y = d.hoeheG + 0.75 * d.bau.s; const p = sp.aufBild(v, this.p), f = sp.finger; return p.vorn && Math.hypot(p.x - f.x, p.y - f.y) < 48 ? { teil: 'bauch', punkt: v.clone() } : null; }
  /** Finger auf dem Kleinen: liefert true, wenn er es war */
  tippe(ray) {
    const h = this.treffer(ray), sp = this.sp, d = this.d; if (!h) return false; const s = d.bau.s; sp.funken.stoss(3, h.punkt.x, h.punkt.y, h.punkt.z, { bild: 'stern', farbe: ['#fff3b0', '#ffffff'], gr: 0.25 * s, leben: 0.6, streu: 1.2 * s, zieh: 2, dreh: 3 }); if (sp.gross !== d) { sp.gross.schau(d.kopfWelt, 1); if (sp.stufe) sp.stufe.schauT = 1.5; }
    if (d.wach < 1) { this.herzen(2); this.laut('summ', { laut: 0.25 }); return true; } if (this.beim || this.modus !== 'heim') { this.herzen(2); if (!this.stummT) { this.stummT = 0.5; this.laut(waehle(['piep', 'piep2', 'lach'])); } if (!this.beim) d.tu(waehle(['kichern', 'freuen'])); else d.yFeder.v = 1.6; return true; }
    let was = REIHE[this.nr++ % REIHE.length]; if (was === 'rutsche' && !sp.stufen.heim.frei()) { was = 'kreisel'; this.nr--; } this.herzen(2); this.mach(this[was]()); return true;
  }
  streichle(ray, weg) { const d = this.d; if (this.beim || !this.treffer(ray)) return false; this.reib = (this.reib ?? 0) + weg; if (this.reib > 90) { this.reib = 0; this.herzen(1); if (Math.random() < 0.4) this.laut('schnurr', { laut: 0.35 }); } if (this.modus === 'heim' && d.haltungName !== 'geniesst') { this.mach((function* () { d.haltung('geniesst', 6); yield 1.3; d.haltung('steht', 5); yield 0.3; })()); } return true; }
  *huepfer() { const d = this.d; d.schau(this.sp.kamera.c.position, 1); d.wedeln = 1; d.tu('freuen'); this.laut('freude'); this.sp.ton.spiel('huepf', { laut: 0.3, rate: 1.4 }); yield 1.2; if (Math.random() < 0.5) this.sp.sag('klein_suess'); yield 0.5; }
  *rolle() { const d = this.d; d.haltung('ruecken', 7); this.laut('lach'); this.staub(); d.zappeln = 1; yield 1.1; this.laut('lach', { rate: 1.08 }); yield 0.9; d.zappeln = 0; d.haltung('steht', 5); yield 0.5; d.tu('freuen'); yield 0.8; }
  /** dem eigenen Schwanz nach, bis ihm schwindelig wird */
  *kreisel(leise) { const d = this.d, sp = this.sp, r = Math.random() < 0.5 ? 1 : -1; let t = 0; this.laut('piep2', { laut: leise ? 0.3 : 0.5 }); while (t < 2.1) { t += sp.dt; d.gierV = r * 5.4 * weich(0, 0.35, t) * weich(2.1, 1.7, t); d.v = 0.35 * weich(0, 0.3, t); d.g('schwanz6').getWorldPosition(v); d.schau(v, 1); if ((this.stT = (this.stT ?? 0) - sp.dt) < 0) { this.stT = 0.2; this.staub(2); } yield 0; } sp.steh(d); d.schau(sp.kamera.c.position, 1); d.haltung('liegt', 8); this.staub(5); sp.ton.spiel('plopp', { laut: leise ? 0.2 : 0.4, rate: 1.2 }); const s = d.bau.s; for (let i = 0; i < 5; i++) { v.copy(d.kopfWelt); sp.funken.neu(v.x + Math.sin(i * 1.3) * 0.5 * s, v.y + 0.6 * s, v.z + Math.cos(i * 1.3) * 0.5 * s, { bild: 'stern', farbe: ['#ffe066', '#ffb84d'], gr: 0.24 * s, leben: 0.9, v: [Math.cos(i * 1.3) * 1.2, 0.2, -Math.sin(i * 1.3) * 1.2], dreh: 4 }); yield 0.14; } if (!leise && Math.random() < 0.6) sp.sag('klein_kreisel'); d.tu('kichern'); this.laut('lach', { laut: leise ? 0.25 : 0.5 }); yield 0.8; d.haltung('steht', 5); yield 0.5; }
  // ---- Der Große als Rutsche ----
  *rutsche() {
    const sp = this.sp, d = this.d, g = sp.gross, heim = sp.stufen.heim, self = this, s = d.bau.s; heim.beschaeftigt = true; heim.dreht = false; this.beim = true; heim.ball.weiche = 3.4 * RF; sp.sag('klein_rutsch', { unterbrich: true }); d.tu('freuen'); this.laut('freude'); g.schau(d.pos, 1); g.tu('nicken'); d.wedeln = 1; const seit = -1.3; yield 0.5; this.abl.starte(this.geh(-3.4 * RF, 5.0 * RF, { tempo: 1.2 })); yield* sp.drehe(seit, 0.05, g); g.haltung('buckt', 2.4); g.schau(null, 0); yield 1.0;
    d.schau(g.kopfWelt, 1); yield* this.geh(g.kopfWelt.x + 1.3 * RF, g.kopfWelt.z + 2.5 * RF, { tempo: 1.6, nah: 0.5 }); const kopf = (o) => { rutschbahn(g, self.l); return o.copy(self.l[0]).setY(self.l[0].y - 0.12); };
    yield* this.sprung(kopf, 0.6, 1.5); g.yFeder.v = -0.7; g.tu('blinzeln'); sp.kind.haltung('jubelt'); d.haltung('liegt', 9); g.haltung('steht', 1.8); this.laut('piep2'); yield* this.abl.gleite(1.15, () => this.luft(kopf(w), g.gier + Math.PI * 0)); // hoch oben kurz umschauen
    d.schau(sp.kamera.c.position, 0.5); sp.sag('klein_hui', { unterbrich: true }); sp.ton.spiel('hui', { laut: 0.6, rate: 1.25 }); this.laut('freude', { rate: 1.1 }); let funk = 0; const k = this.bahn, g0 = g.gier; g.tu('kichern', { staerke: 0.5 }); yield* this.abl.gleite(1.7, (u) => { rutschbahn(g, self.l); k.points = self.l; const e = klemme(u < 0.3 ? 0.16 * (u / 0.3) ** 1.6 : 0.16 + 0.84 * ((u - 0.3) / 0.7) ** 1.15); k.getPoint(e, w); k.getTangent(Math.min(0.99, e), n); w.y -= 0.1 * s; const gz = g0 + winkel(Math.atan2(n.x, n.z) - g0) * weich(0.02, 0.2, u); self.luft(w, gz, klemme(n.y / Math.max(0.3, Math.hypot(n.x, n.z)), -0.9, 0.9)); if ((funk -= sp.dt) < 0) { funk = 0.05; sp.funken.stoss(1, w.x, w.y + 0.3, w.z, { bild: 'stern', farbe: ['#ffe066', '#ffffff', '#ff9ec4', '#a5e8ff'], gr: 0.42, leben: 0.7, streu: 1, dreh: 4 }); } });
    const m = sp.matsch.position, ziel = new THREE.Vector3(m.x - 1.7 * RF, m.y + 0.05, m.z + 0.9 * RF); g.schau(ziel, 1); yield* this.sprung(ziel, 0.5, 1.2, 0.5); this.frei(); this.matschig(0.95, 1.35); this.platsch(26); sp.ton.spiel('matsch', { laut: 0.9, rate: 1.2 }); sp.kind.haltung('staunt'); d.haltung('liegt', 12); yield 0.45; sp.sag('klein_matsch', { unterbrich: true }); sp.ton.dino('lach', 2); g.tu('kichern', { staerke: 0.6 }); sp.kind.haltung('jubelt'); d.haltung('steht', 5); d.schau(sp.kamera.c.position, 1); this.laut('lach'); yield 0.9;
    sp.abl.starte((function* () { yield* sp.drehe(0.42, 0.06, g); heim.ball.weiche = 0; heim.beschaeftigt = false; sp.kind.haltung('steht'); heim.schauT = 0.5; })()); yield* this.schuettle(); this.beim = false; const [a, b] = this.ort(); yield* this.geh(a, b, { tempo: 1.2 });
  }
  /** Matsch am ganzen Bauch; bis: Höhe in Dinomaßen */
  matschig(k, bis = 9) { const d = this.d; d.ruhePunkte.forEach((p, i) => { const q = 0.75 + 0.25 * Math.sin(i * 7.3); if (p.p[1] < bis + 0.25 * Math.sin(i * 3.1)) d.pflege[2 * i] = Math.max(d.pflege[2 * i], k * q); }); d.pflegeZeigen(); }
  platsch(z) { const sp = this.sp, d = this.d, s = d.bau.s; for (let i = 0; i < z; i++) { const a = zufall(0, 6.28), r = zufall(0.3, 0.9) * s; sp.funken.neu(d.pos.x + Math.cos(a) * r, d.pos.y + 0.15 * s, d.pos.z + Math.sin(a) * r, { bild: i % 3 ? 'tropfen' : 'kruemel', farbe: ['#5b3517', '#6e4320', '#4a2a12', '#7d5029'], gr: 0.26 * s, leben: 1.0, v: [Math.cos(a) * 2.4 * s, zufall(2.4, 5) * s, Math.sin(a) * 2.4 * s], streu: 0.6 * s, g: 9 * s, dreh: 4 }); } }
  *schuettle() { const d = this.d, sp = this.sp, s = d.bau.s, P = d.pflege, nass = P.some((x, i) => i % 2 === 0 && x > 0.2), da = d.tu('schuetteln', { tempo: 1.25 }); this.gesehen.add(d); sp.ton.spiel('schuettel', { laut: 0.5, rate: 1.4, seite: sp.seite(d.pos) }); let t = 0; while (t < da) { yield 0; t += sp.dt; if (t / da < 0.75) for (let i = 0; i < 2; i++) { d.hautPunkt((Math.random() * d.NP) | 0, v, n); sp.funken.neu(v.x, v.y, v.z, { bild: 'tropfen', farbe: nass ? ['#6e4320', '#7d5029', '#a9774a'] : ['#dff6ff', '#a8ddf5', '#ffffff'], gr: 0.16 * s, leben: 0.8, v: [n.x * 4 * s, n.y * 3 * s + 1.6 * s, n.z * 4 * s], streu: 0.8 * s, g: 9 * s, dreh: 2 }); } const k = Math.exp(-sp.dt * 2.6); for (let i = 0; i < P.length; i++) P[i] *= k; d.pflegeZeigen(); } P.fill(0); d.pflegeZeigen(); }
  // ---- Trampolin auf dem Bauch ----
  aufDenBauch() {
    const sp = this.sp, d = this.d, g = sp.gross, heim = sp.stufen.heim, self = this; if (this.modus !== 'heim' || this.beim) return false; this.mach((function* () {
      self.beim = true; d.wedeln = 1; self.laut('freude'); const bauch = (o) => { g.g('ruecken').getWorldPosition(o).lerp(g.g('brust').getWorldPosition(n), 0.45); o.y += 0.5 * g.bau.s; return o; }; bauch(v); yield* self.geh(v.x, v.z + 2.7 * RF, { tempo: 1.7, nah: 0.5 }); if (heim.aufRuecken < 0.6) return; let k = 0; const wippe = () => { g.yFeder.v = -1.3; self.staub(2); sp.ton.spiel('ball', { laut: 0.55, rate: 0.95 + 0.07 * (k % 5) }); if (k % 2 === 0) sp.ton.dino('lach', 2, { laut: 0.5 }); else self.laut(waehle(['lach', 'piep2'])); k++; };
      yield* self.sprung(bauch, 0.5, 1.6); wippe(); if (sp.redetNoch < 0.2) sp.sag('klein_trampolin'); while (heim.aufRuecken > 0.65 && k < 14) { const dreh = d.gier + (k % 3 === 2 ? 3.1 : zufall(-0.6, 0.6)); yield* self.sprung(bauch, 0.62, 1.5 + 0.12 * Math.min(k, 6), dreh); wippe(); }
      bauch(v); const ab = new THREE.Vector3(v.x - 0.6 * RF, 0, v.z + 3.2 * RF); ab.y = hoehe(ab.x, ab.z); yield* self.sprung(ab, 0.55, 1.3); self.frei(); self.staub(6); d.tu('freuen'); yield 1;
    })()); return true;
  }
  // ---- Fressen ----
  /** soll der Kleine das Futter bekommen? */
  will(f) { if (this.modus !== 'heim' || this.beim) return false; v.copy(this.d.kopfWelt); const p = this.sp.aufBild(v, this.p); if (f.weg > 60 && Math.hypot(p.x - f.x, p.y - f.y) < 125) return true; this.wurf = (this.wurf ?? 0) + 1; return this.wurf % 3 === 0; }
  fang() { const d = this.d, sp = this.sp, self = this; this.mach((function* () { self.beim = true; d.wedeln = 1; yield* sp.drehe(0.15, 0.15, d); yield 2.5; })()); }
  frisst(art, so) {
    const sp = this.sp, d = this.d, s = d.bau.s, self = this; sp.ton.spiel('schnapp', { laut: 0.6, rate: 1.35 }); d.maulPunkt(v); sp.funken.stoss(12, v.x, v.y, v.z, { bild: 'kruemel', farbe: so?.farbe ?? ['#ff5a3c', '#7bc043'], gr: 0.16 * s, leben: 0.8, v: [0, 1.6 * s, 0.6 * s], streu: 1.5 * s, g: 7 * s, dreh: 7 }, 0.08 * s);
    this.mach((function* () {
      self.beim = true; d.schau(sp.kamera.c.position, 1); if (art === 'melone') {
        yield* self.abl.gleite(0.2, (u) => (d.backen = 1.3 * u)); if (sp.redetNoch < 0) sp.sag('klein_backen'); for (let i = 0; i < 3; i++) { const t = d.tu('kauen', { tempo: 1.5 }); sp.ton.spiel('schmatz', { laut: 0.45, rate: 1.4 }); yield* self.abl.gleite(t * 0.8, () => (d.backen = 1.3 - i * 0.28 + 0.13 * Math.sin(sp.t * 17))); } d.tu('schluck'); sp.ton.spiel('schluck', { laut: 0.5, rate: 1.4 }); yield* self.abl.gleite(0.35, (u) => (d.backen = 0.74 * (1 - u))); d.backen = 0; self.herzen(3); d.tu('freuen'); self.laut('freude'); yield 1.2; sp.stufe.getan?.('melone');
      } else if (art === 'eis') { // friert, niest Flocken und dreht sich dabei auf dem Po im Kreis
        d.tu('kauen', { tempo: 1.6 }); sp.ton.spiel('schmatz', { laut: 0.4, rate: 1.4 }); yield 0.8; d.tu('schluck'); yield 0.4; if (sp.redetNoch < 0) sp.sag('klein_eis'); sp.schnee.flaumK = Math.max(sp.schnee.flaumK, 0.9); yield* sp.stufen.heim.friert(d, 1.3, (n) => { d.maulPunkt(v); sp.funken.stoss(n, v.x, v.y, v.z, { bild: 'staub', farbe: ['#ffffff', '#d9f1ff'], gr: 0.3 * s, leben: 1, v: [0, 0.4, 0.8], streu: 0.4, zieh: 1.4, wachs: 1.5, a: 0.5 }); }); self.laut('niesAn', { rate: 1.15 }); d.tu('niesen', { tempo: 1.2 }); yield 1.42 / (1.2 * d._at()); self.laut('nies', { laut: 0.8 }); sp.ton.spiel('kalt', { laut: 0.4, rate: 1.4 }); sp.gross.schau(d.pos, 1); sp.gross.tu('staunen');
        d.haltung('liegt', 10); const a = d.gier; yield* self.abl.gleite(1.5, (u) => { const e = 1 - (1 - u) ** 2.2; d.gier = a + e * 12.566; if (u > 0.85) return; d.nasenPunkt(v); d.kopfHalter.getWorldDirection(w); for (let i = 0; i < 2; i++) { const t = zufall(1, 3.5) * s; sp.funken.neu(v.x, v.y, v.z, { bild: 'flocke', farbe: ['#ffffff', '#d5efff'], gr: zufall(0.2, 0.34) * s, leben: 1.6, v: [w.x * t, 1.2 + w.y * t, w.z * t], streu: 0.9 * s, g: 1.2, zieh: 1.5, dreh: 3 }); } }); d.gier = a; self.laut('lach'); d.haltung('steht', 5); d.tu('kichern'); self.herzen(2); yield 1.2; sp.stufe.getan?.('eis');
      } else {
        d.tu('kauen', { tempo: 1.8 }); sp.ton.spiel('schmatz', { laut: 0.4, rate: 1.3 }); yield 0.6; d.tu('staunen'); yield 0.35; self.laut('niesAn', { rate: 1.15 }); d.tu('niesen', { tempo: 1.2 }); yield 1.42 / (1.2 * d._at()); self.laut('nies', { laut: 0.8 }); sp.ton.spiel('feuer', { laut: 0.3, rate: 1.6 }); d.nasenPunkt(v); d.kopfHalter.getWorldDirection(w); for (let i = 0; i < 26; i++) { const t = zufall(1.5, 6) * s; sp.funken.neu(v.x, v.y, v.z, { bild: i % 5 ? 'funke' : 'stern', farbe: ['#ffe066', '#ffb02e', '#ff7a1a', '#fff6c2'], gr: 0.38 * s, leben: 0.8, v: [w.x * t, w.y * t + 0.6, w.z * t], streu: 1.2 * s, g: 1.5, zieh: 1.5, dreh: 4 }); }
        const a = d.gier, ab = new THREE.Vector3(d.pos.x - Math.sin(a) * 1.9 * RF, 0, d.pos.z - Math.cos(a) * 1.9 * RF); ab.y = hoehe(ab.x, ab.z); sp.gross.schau(d.pos, 1); sp.gross.tu('staunen'); yield* self.sprung(ab, 0.45, 0.8, a); self.frei(); d.haltung('liegt', 12); self.staub(8); sp.ton.spiel('plopp', { laut: 0.5 }); sp.sag('klein_niest', { unterbrich: true }); sp.kind.haltung('jubelt'); yield 0.9; d.haltung('steht', 5); d.tu('kichern'); self.laut('lach'); yield 1.2; sp.kind.haltung('steht'); sp.stufe.getan?.('chili');
      }
    })());
  }
  /** Bei Regen unter den Großen */
  *unterschlupf() { const sp = this.sp, d = this.d; this.laut('piep2'); yield* this.geh(0.15 * RF, 0.35 * RF, { tempo: 1.6 }); yield* sp.drehe(0.25, 0.12, d); d.schau(sp.kamera.c.position, 0.8); if (sp.redetNoch < 0) sp.sag('klein_regen'); while (sp.wetter.phase === 'regnet') { yield zufall(1, 2); if (Math.random() < 0.5) { d.tu(waehle(['staunen', 'kichern'])); this.laut(waehle(['piep', 'lach']), { laut: 0.35 }); } } yield 1; const [x, z] = this.ort(); yield* this.geh(x, z); }

  // ---- Schnee ----
  /** Flocken fangen und durch den Schnee tollen */
  *schneetanz() { const sp = this.sp, d = this.d; this.beim = true; const [x, z] = [-2.6 * RF, 4.4 * RF]; this.laut('frage'); d.tu('staunen'); yield 1; yield* this.geh(x, z, { tempo: 1.3 }); yield* sp.drehe(0.3, 0.15, d); while (sp.wetter.phase === 'schneit') { v.copy(d.kopfWelt); v.x += zufall(-1, 1); v.y += 2.2; v.z += 1.2; d.schau(v, 1); d.tu('schnappen'); d.yFeder.v = 2.6; if (Math.random() < 0.5) this.laut('piep', { laut: 0.35 }); yield zufall(0.8, 1.3); } this.beim = false; if (sp.schnee.soll) yield* this.schneerolle(); }
  /** kugelt sich im Schnee und schüttelt sich */
  *schneerolle() { const d = this.d, sp = this.sp; this.beim = true; d.haltung('ruecken', 7); this.laut('lach'); this.staub(10); d.zappeln = 1; for (let i = 0; i < 4; i++) { yield 0.35; this.staub(3); sp.w.spuren.druck(d.pos.x + zufall(-0.5, 0.5), d.pos.z + zufall(-0.4, 0.4), 0.5, 0.7); } sp.schnee.flaumK = 0.9; d.zappeln = 0; d.haltung('steht', 5); yield 0.7; yield* sp.schnee.schuettel(d, true); this.beim = false; d.tu('freuen'); yield 0.8; }
  /** von einem Schneeball getroffen */
  *getroffen() { const d = this.d; d.schau(this.sp.kind.objekt.position, 1); this.laut('lach'); this.staub(4); d.tu('kichern'); yield 1; if (Math.random() < 0.4) yield* this.schneerolle(); }
  /** schiebt die Schneekugel mit der Nase */
  hilft() {
    const sp = this.sp, S = sp.schnee, k = S.kugel, d = this.d, self = this; if (this.modus !== 'heim' || this.beim || k.z !== 'frei') return false; this.mach((function* () {
      self.beim = true; const F = S.feld(k.r), ri = k.p.x < (F[0] + F[1]) / 2 ? 1 : -1, ab = k.r + 1.15 * d.bau.s; d.schau(k.p, 1); d.wedeln = 1; yield* self.geh(k.p.x - ri * (ab + 0.3), k.p.z + 0.1, { tempo: 1.5, nah: 0.35 }); yield* sp.drehe(ri * 1.57, 0.2, d); if (k.z !== 'frei' || S.halte) return; sp.sag('schnee_hilft', { unterbrich: false }); self.laut('piep2'); let t = 0; while (t < 2.6 && k.z === 'frei' && !S.halte) { t += sp.dt; const G = S.feld(k.r); if ((ri > 0 && k.p.x > G[1]) || (ri < 0 && k.p.x < G[0])) break; d.v = naehern(d.v, 2.3, 4, sp.dt); d.schau(k.p, 1); const e = Math.abs(k.p.x - d.pos.x), so = k.r + 1.05 * d.bau.s; if (e < so) { k.v.x = ri * (d.v + (so - e) * 5); k.v.z = (d.pos.z - k.p.z) * 1.5; } yield 0; } sp.steh(d); d.tu('freuen'); self.laut('freude'); self.herzen(2); yield 1;
    })()); return true;
  }

  // ---- Baden ----
  _bad() {
    const sp = this.sp, d = this.d, g = sp.gross, self = this; this.lauf = this.abl.starte((function* () {
      const [mx, mz] = sp.platz().matsch; yield 0.8; d.tu('freuen'); self.laut('freude'); yield 0.6; yield* self.geh(mx - 4.4 * RF, mz + 3.4 * RF, { tempo: 1.35 }); yield* sp.drehe(1.1, 0.15, d); d.schau(g.kopfWelt, 1); yield () => g.haltungName === 'ruecken'; yield 0.7; // Anlauf und hinein
      v.set(mx - 1.5 * RF, sp.matsch.position.y, mz + 2.7 * RF); yield* self.sprung(v.clone(), 0.5, 1.2, 0.6); self.frei(); self.platsch(20); sp.ton.spiel('matsch', { laut: 0.7, rate: 1.3 }); d.haltung('ruecken', 8); d.zappeln = 1; let t = 0; while (g.haltungName === 'ruecken') { yield 0; t += sp.dt; self.matschig(klemme(t * 0.8) * 0.95); if ((self.stT = (self.stT ?? 0) - sp.dt) < 0) { self.stT = 0.45; self.platsch(4); if (Math.random() < 0.4) self.laut('lach', { laut: 0.4 }); } } d.zappeln = 0; d.haltung('steht', 5); yield 1.4;
      yield* self.geh(6.1 * RF, 3.0 * RF, { tempo: 1.1 }); yield* sp.drehe(-0.45, 0.12, d); while (true) { const b = sp.stufe; if (b.phase === 'dusche' && b.wolke.visible) { const x = klemme(b.wolke.position.x, -3.8 * RF, 4 * RF); d.schau(b.wolke.position, 1); if (Math.abs(x - d.pos.x) > 1) yield* self.geh(x, 2.7 * RF, { tempo: 1.3, nah: 0.5 }); else { const k = Math.exp(-sp.dt * 1.4); for (let i = 0; i < d.NP; i++) { d.pflege[2 * i] *= k; d.pflege[2 * i + 1] = Math.min(0.8, d.pflege[2 * i + 1] + sp.dt); } d.pflegeZeigen(); } yield 0; } else if (b.phase === 'fertig') { yield () => g.tut('schuetteln') || sp.stufeName !== 'bad'; yield 0.7; yield* self.schuettle(); d.tu('freuen'); self.laut('freude'); return; } else { yield 0.3; if (Math.random() < 0.12) { d.tu(waehle(['kichern', 'staunen'])); self.laut('piep', { laut: 0.3 }); } } }
    })());
  }
  /** mit dem Schwamm über den Kleinen */
  rubbeln(f, weg) { const h = this.treffer(f.ray), d = this.d, sp = this.sp; if (!h) return null; const r = 0.75 * d.bau.s, k = 0.06 + weg / 200; for (let i = 0; i < d.NP; i++) { d.hautPunkt(i, w); const a = w.distanceTo(h.punkt) / r; if (a < 1) d.pflege[2 * i] = Math.max(0, d.pflege[2 * i] - k * (1 - a * a)); } d.pflegeZeigen(); if (sp.t - (this.reibT ?? 0) > 0.3) { this.reibT = sp.t; sp.ton.spiel('schaum', { laut: 0.4, rate: 1.3 }); sp.funken.stoss(4, h.punkt.x, h.punkt.y, h.punkt.z, { bild: 'blase', farbe: ['#ffffff', '#e4f6ff', '#ffe8fa'], gr: 0.3 * d.bau.s, leben: 1.8, v: [0, 0.9, 0], streu: 0.8, g: -0.4, zieh: 1 }, 0.2); if (Math.random() < 0.3) { d.tu('kichern'); this.laut('lach', { laut: 0.4 }); } } return h.punkt; }

  // ---- Schlafen ----
  /** vor dem Nest, Wange an Wange mit dem Großen */
  _schlaf() {
    const sp = this.sp, d = this.d, self = this, [nx, nz] = sp.platz().nest; this.schnT = 2; this.lauf = this.abl.starte((function* () {
      yield 1.2; d.tu('gaehnen'); self.laut('gaehn', { laut: 0.4 }); yield 0.8; yield* self.geh(nx + 0.4 * RF, nz + 7.2 * RF, { tempo: 1.0 }); yield () => sp.gross.haltungName === 'schlaeft'; yield 1.6; const k = sp.gross.kopfWelt, s = d.bau.s; yield* self.geh(k.x - 1.3 * RF - 1.75 * s, k.z + 0.5 * RF, { tempo: 0.9, nah: 0.2 }); yield* sp.drehe(1.35, 0.1, d); d.tu('gaehnen'); self.laut('gaehn', { laut: 0.35 }); yield 1.4; d.schau(null, 0); d.haltung('schlaeft', 2.4); d.wach = 0; d.wedeln = 0.06; self.herzen(1);
    })());
  }
  /** am Morgen ein Stück größer, wie sein großes Vorbild */
  *waechst() {
    const sp = this.sp, d = this.d, k = sp.stand.klein; if (!this.lebt) return; this.abl.halt(this.lauf); const g = k.groesse; d.wach = 1; if (g < 2) {
      k.groesse = g + 1; sp.sichern(); const u = d.material.userData.u.uGlut; sp.gross.schau(d.kopfWelt, 1); sp.kind.haltung('staunt'); sp.ton.spiel('wachsen', { laut: 0.5, rate: 1.25 }); d.haltung('streckt', 2.4); let kl = 0; yield* sp.abl.gleite(1.9, (t) => { const e = t * t * (3 - 2 * t), b = 0.12 * Math.sin(t * Math.PI * 4) * (1 - t) * t * 4; d.extra = mische(EX[g], EX[g + 1], e); d.setzeGroesse(klemme(mische(G[g], G[g + 1], e) + b, 0, 1)); u.value = 0.8 * Math.sin(Math.PI * t); if ((kl -= sp.dt) < 0) { kl = 0.12; for (let i = 0; i < 3; i++) { d.hautPunkt((Math.random() * d.NP) | 0, w); sp.sterne(1, w, 0.3, { streu: 1.4, g: 0, leben: 1.1 }); } } }); u.value = 0; this.mass(g + 1); sp.sag('klein_waechst', { unterbrich: true }); d.haltung('steht', 4); d.tu('freuen'); this.laut('freude'); sp.kind.haltung('jubelt'); this.herzen(5); yield 2.2; sp.kind.haltung('steht');
    } else { d.haltung('steht', 4); d.tu('freuen'); this.laut('freude'); yield 0.6; } this.lauf = this.abl.starte(this.geh(-2.7 * RF, 4.3 * RF, { tempo: 1.3 }));
  }

  // ---- Ausritt: hinter dem Kind auf dem Rücken ----
  _ritt() { const d = this.d; this.sitzt = false; d.extra /= RF; d.setzeGroesse(d.groesse); d.setzePosition(-2.7, 4.3, 0.5); d.haltung('steht', 5); this.lauf = this.abl.starte(this.geh(-0.5, 5.6)); }
  aufsteigen() {
    const sp = this.sp, d = this.d, g = sp.gross, self = this; if (this.modus !== 'ritt') return; this.mach((function* () {
      const weg = ['kopf', 'hals4', 'hals2', 'hals1', 'brust', 'ruecken']; g.kopfHalter.localToWorld(v.set(0.5, 0, 0.6)); yield* self.geh(v.x + 0.9, v.z + 0.6, { tempo: 1.6, nah: 0.7 }); self.beim = true; for (const [i, k] of weg.entries()) { yield* self.sprung((o) => (k === 'ruecken' ? self.sattel(o) : sp.stufen.ritt.stelle(k, o)), 0.4, 0.8); if (i < 3) g.yFeder.v = -0.2; } d.haltung('liegt', 8); self.sitzt = true; self.laut('freude'); self.herzen(3); yield 1.2; if (sp.redetNoch < 0) sp.sag('klein_ritt'); self.beim = false; })());
  }
  sattel(o) { return this.sp.gross.g('ruecken').localToWorld(o.set(-0.1, 0.43 - 0.06 * this.hinten, -0.42 - 0.4 * this.hinten)); }
  /** je größer er ist, desto weiter hinten sitzt er, damit das Kind zu sehen bleibt: 0–1 */
  get hinten() { return klemme((this.d.bau.s - 0.87) / 0.55); }
  /** sofort oben sitzen */
  _reiten() { const g = this.sp.gross; this.sattel(w); this.luft(w, g.gier + 0.12 * Math.sin(this.sp.t * 0.5), Math.tan(klemme(-g.neigung / 0.85, -0.45, 0.45))); if (this.d.haltungName !== 'liegt') this.d.haltung('liegt', 8); }

  // ---- Buddeln: gräbt hinter dem Regal sein eigenes Loch ----
  /** im Riff: schwimmt dem Großen hinterher, die Wege macht das Tauchen selbst */
  /** auf der Mondreise: sitzt mit im Boot und hüpft hinterher, die Wege macht die Rakete selbst */
  _rakete() { const d = this.d, i = this.sp.stand.klein.groesse, ra = this.sp.stufen.rakete; d.extra *= [0.5, 0.58, 0.64][i] / d.bau.s; d.setzeGroesse(d.groesse); this.sp.w.buehne.add(d.objekt); d.kopfHalter.add(ra.helmZ); d.pflege.fill(0); d.pflegeZeigen(); d.haltung('liegt', 60); d.wedeln = 1; ra._sitzen(0); for (let k = 0; k < 20; k++) d.update(1 / 60); }
  /** auf dem eigenen kleinen Schlitten hinterher */
  _schlitten() { const d = this.d, i = this.sp.stand.klein.groesse, b = this.sp.stufen.schlitten; d.extra *= [0.5, 0.56, 0.62][i] / d.bau.s; d.setzeGroesse(d.groesse); this.sp.w.buehne.add(d.objekt); d.pflege.fill(0); d.pflegeZeigen(); d.haltung('liegt', 60); d.wedeln = 1; b._stellen(0); for (let k = 0; k < 20; k++) d.update(1 / 60); }
  /** im rosa Wagen gleich hinter der Lok */
  _garten() { const d = this.d, i = this.sp.stand.klein.groesse; d.extra *= [0.6, 0.68, 0.76][i] / d.bau.s; d.setzeGroesse(d.groesse); this.sp.w.buehne.add(d.objekt); d.pflege.fill(0); d.pflegeZeigen(); d.boden = gland; d.setzePosition(-6.0, 3.0, 0.9); d.haltung('steht', 60); d.wedeln = 1; for (let k = 0; k < 20; k++) d.update(1 / 60); }
  _fest() { this._gast(this.sp.stufen.fest, festland, -2.75, 2.0, 1.0); }
  _pizza() { this._gast(this.sp.stufen.pizza, pland, -3.35, 2.05, 1.0); }
  _gast(f, land, x, z, gier) { const d = this.d, i = this.sp.stand.klein.groesse; d.extra *= [0.68, 0.74, 0.8][i] / d.bau.s; d.setzeGroesse(d.groesse); this.sp.w.buehne.add(d.objekt); d.kopfHalter.add(f.klHut); f.klHut.position.set(0, 0.46, 0.06); f.klHut.rotation.set(-0.16, 0, 0.12); d.pflege.fill(0); d.pflegeZeigen(); d.boden = land; d.setzePosition(x, z, gier); d.haltung('steht', 60); d.wedeln = 1; for (let k = 0; k < 20; k++) d.update(1 / 60); }
  _zugfahrt() { const d = this.d, i = this.sp.stand.klein.groesse, b = this.sp.stufen.zugfahrt; d.extra *= [0.6, 0.68, 0.76][i] / d.bau.s; d.setzeGroesse(d.groesse); this.sp.w.buehne.add(d.objekt); d.pflege.fill(0); d.pflegeZeigen(); d.haltung('liegt', 60); d.wedeln = 1; b._reihe(); b._stellen(0); b._kamera(true); for (let k = 0; k < 20; k++) d.update(1 / 60); }
  _tauchen() { const d = this.d, i = this.sp.stand.klein.groesse, sz = this.sp.stufen.tauchen; d.extra *= [0.5, 0.58, 0.66][i] / d.bau.s; d.setzeGroesse(d.groesse); this.sp.w.buehne.add(d.objekt); sz.zp = null; d.pflege.fill(0); d.pflegeZeigen(); d.haltung('schwimmt', 60); d.wedeln = 1; sz._zwerg(0.001); for (let k = 0; k < 20; k++) d.update(1 / 60); }
  _buddeln() {
    const sp = this.sp, d = this.d, e = sp.stufen.buddeln.e, self = this; d.haltung('steht', 50); d.setzePosition(1.35 * e, -3.05 * e, -0.12); d.wedeln = 0.8; this.lauf = this.abl.starte((function* () {
      while (true) {
        d.schau(waehle([sp.stufen.buddeln.blickP, sp.kamera.c.position]), 0.8); yield zufall(1, 2.4); const r = Math.random(); if (r > 0.55) { d.tu(waehle(['kichern', 'freuen', 'staunen'])); if (r > 0.8) self.laut(waehle(['piep', 'lach']), { laut: 0.3 }); yield 1.2; continue; }
        d.haltung('schnueffelt', 6); d.schau(null, 0); yield 0.4; let t = 0, k = 0; const da = zufall(1, 1.8), s = d.bau.s; while (t < da) { yield 0; t += sp.dt; d.buddelt = naehern(d.buddelt, 1, 8, sp.dt); if ((k -= sp.dt) < 0) { k = 0.14; const f = d.fuss.find((q) => q.vorn).p; sp.funken.stoss(3, f.x, f.y + 0.1 * s, f.z + 0.3 * s, { bild: 'kruemel', farbe: ['#f3dca4', '#e6c98a'], gr: 0.09 * s, leben: 0.7, v: [0.9 * s, 2.4 * s, -0.6 * s], streu: 0.7 * s, g: 6 * s, dreh: 5 }, 0.1 * s); } } d.buddelt = 0; d.haltung('steht', 5); yield 0.5;
      }
    })());
  }

  // ---- Zaubersuppe: guckt hinter dem Topf hervor und will auch was ----
  _suppe() {
    const sp = this.sp, d = this.d, S = sp.stufen.suppe, e = S.e, self = this; d.haltung('steht', 50); d.setzePosition(1.25 * e, -2.0 * e, -0.15); d.wedeln = 0.8; this.lauf = this.abl.starte((function* () {
      while (true) {
        d.schau(waehle(S.phase === 'wirkt' ? [sp.gross.kopfWelt] : [S.blickP, S.blickP, sp.kamera.c.position, sp.gross.kopfWelt]), 0.9); yield zufall(1.2, 2.6); const r = Math.random(); if (r < 0.35) { d.tu(waehle(['kichern', 'freuen', 'staunen'])); self.laut(waehle(['piep', 'lach', 'frage']), { laut: 0.28 }); yield 1.2; } else if (r < 0.5) { d.yFeder.v = 2.4; yield 0.4; d.yFeder.v = 2.4; self.laut('piep2', { laut: 0.25 }); yield 0.6; }
      }
    })());
  }

  // ---- Malen: guckt hinter der Staffelei hervor und staunt ----
  _malen() {
    const sp = this.sp, d = this.d, M = sp.stufen.malen, e = M.e, self = this; d.haltung('steht', 50); d.setzePosition(2.1 * e, -1.75 * e, -0.45); d.wedeln = 0.8; this.lauf = this.abl.starte((function* () {
      while (true) {
        d.schau(sp.krakel.spiel ? sp.krakel.spiel.kr.p : waehle([M.blickP, M.blickP, sp.kamera.c.position, sp.gross.kopfWelt]), 0.9); yield zufall(1.2, 2.6); const r = Math.random(); if (r < 0.3) { d.tu(waehle(['kichern', 'freuen', 'staunen'])); self.laut(waehle(['piep', 'lach', 'frage']), { laut: 0.25 }); yield 1.2; } else if (r < 0.45) { d.yFeder.v = 2.4; yield 0.5; }
      }
    })());
  }

  // ---- Zweites Ei: Der Große liegt dahinter und passt auf ----
  _wacht() {
    const sp = this.sp, g = sp.gross; g.objekt.visible = true; if (this.wachtDa) return; this.wachtDa = true; g.extra = 1; g.kopfZielY = null; g.setzeGroesse(2); g.pflege.fill(0); g.pflegeZeigen(); g.v = g.gierV = 0; g.laeuft.length = 0; g.wach = 1; g.zappeln = 0; g.wedeln = 0.15; sp.hut.setze(sp.stand.hut); g.schau(null, 0); g.haltung('wacht', 60); g.setzePosition(0, 0, WACHT.gier); for (let i = 0; i < 160; i++) g.update(1 / 60); const dx = g.kopfWelt.x, dz = g.kopfWelt.z; g.setzePosition(WACHT.x - dx, WACHT.z - dz, WACHT.gier); for (let i = 0; i < 40; i++) g.update(1 / 60); this.regT = 4;
  }
  _wachen(dt) { const sp = this.sp, g = sp.gross, e = sp.stufeName === 'ei' && !sp.stufe.geschluepft; if (e) g.schau(v.set(0, 0.6, 0), 0.9); else if ((this.regT % 5) > 1.5) g.schau(sp.dino.kopfWelt, 0.9); else g.schau(sp.kamera.c.position, 0.7); this.regT -= dt; if (this.regT < 0) { this.regT = zufall(6, 11); const r = Math.random(); if (r < 0.4) g.tu('blinzeln'); else if (r < 0.7) { g.tu('staunen', { staerke: 0.35 }); sp.ton.dino('summ', 2, { laut: 0.3 }); } else this.pusten(false); } }
  /** ein warmer Hauch aus den großen Nasenlöchern */
  pusten(laut = true) { const sp = this.sp, g = sp.gross, z = sp.dino; g.tu('stupsen', { staerke: 0.4 }); sp.ton.spiel('wurf', { laut: laut ? 0.45 : 0.18, rate: 0.55 }); g.nasenPunkt(v); w.set(0, 0.6, 0); if (z.objekt.visible) w.copy(z.kopfWelt); w.sub(v).normalize(); for (let i = 0; i < 9; i++) sp.funken.neu(v.x, v.y, v.z, { bild: 'staub', farbe: ['#ffffff', '#eaf6ff'], gr: 0.34, leben: 1.0, v: [w.x * zufall(1.2, 2.6), w.y * 1.6 + 0.2, w.z * zufall(1.2, 2.6)], streu: 0.35, zieh: 1.2, wachs: 1.3, a: 0.4 }); }
  reagiere(was) { if (this.modus !== 'wacht') return; const sp = this.sp, g = sp.gross; if (was === 'klopf') { g.tu('staunen', { staerke: 0.45 }); if (Math.random() < 0.6) sp.ton.dino('frage', 2, { laut: 0.35, verz: 0.35 }); } else if (was === 'da') { g.tu('kichern', { staerke: 0.35 }); sp.ton.dino('gruss', 2, { laut: 0.55 }); g.wedeln = 0.4; } else if (was === 'freu') { g.tu('blinzeln'); sp.ton.dino('schnurr', 2, { laut: 0.4 }); } }

  // ---- Bild für Bild ----
  update(dt) {
    const sp = this.sp, d = this.d, g = sp.gross; if (this.modus === 'aus') return; if (this.stummT) this.stummT = Math.max(0, this.stummT - dt); if (this.modus === 'wacht') { this._wachen(dt); g.update(dt); return; }
    // nachmachen, was der Große tut
    for (const l of g.laeuft) if (!this.gesehen.has(l)) { this.gesehen.add(l); if (l.name in NACH && !this.beim && Math.random() < 0.8) this.echo.push({ t: zufall(0.4, 0.7), n: l.name }); }
    for (let i = this.echo.length - 1; i >= 0; i--) if ((this.echo[i].t -= dt) < 0) { const { n: name } = this.echo.splice(i, 1)[0]; if (this.beim || d.wach < 1 || d.haltungName === 'ruecken' || d.tut('kauen') || d.tut('niesen') || (name === 'schuetteln' && this.modus !== 'heim')) continue; d.tu(name); if (NACH[name]) this.laut(NACH[name], { laut: name === 'bruellen' ? 0.6 : 0.4, verz: name === 'niesen' ? 1.42 / d._at() : name === 'bruellen' ? 0.2 : 0 }); if (name === 'bruellen' && Math.random() < 0.5 && sp.redetNoch < 0 && this.modus === 'heim') this.abl.starte((function* () { yield 1.1; if (sp.redetNoch < 0) sp.sag('klein_nach'); })()); }
    if (this.modus === 'heim' && !this.beim && sp.wetter.dran && !this.regen) { this.regen = true; this.mach(sp.wetter.phase === 'schneit' ? this.schneetanz() : this.unterschlupf()); } else if (!sp.wetter.dran) this.regen = false;
    if (this.modus === 'schlaf' && sp.stufe.phase === 'nacht' && d.haltungName === 'schlaeft') { if ((this.schnT -= dt) < 0) { this.schnT = 4.6; this.laut('schnarch', { laut: 0.22, rate: 1.25 }); this.schP = 0; } this.schP = (this.schP ?? 0) + dt; d.mundHalt = 0.2 * weich(0, 0.4, this.schP) * weich(1.6, 1, this.schP); }
    this.abl.update(dt); if (this.modus === 'ritt' && this.sitzt) this._reiten(); d.update(dt);
  }
}
