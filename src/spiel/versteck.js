import * as THREE from 'three';
import { versteckPflanzen } from '../welt/pflanzen.js';
import { heuhaufen, tier, Falter } from '../welt/dinge.js';
import { Figur } from '../kind/figur.js';
import { klemme, naehern, mische, zufall, waehle } from '../mathe.js';
import { hoehe } from '../welt/gelaende.js';
const v = new THREE.Vector3(), w = new THREE.Vector3(), m = new THREE.Matrix4(), RUNDEN = 3;
// Je größer der Dino, desto weniger passt er dahinter: [Größe je Dinogröße in Dinomaßen, Höhe und Radius bei Größe 1]
const ORTE = [
  { n: 'baum', x: -4.0, z: -0.8, k: [0.78, 0.66, 0.5], h: 2.6, r: 1.25, gast: 'affe' },
  { n: 'busch', x: -1.45, z: -1.3, k: [1.9, 1.55, 1.05], h: 0.82, r: 0.85, gast: 'kueken' },
  { n: 'heu', x: 1.15, z: -0.7, k: [1.3, 1.05, 0.66], h: 1.0, r: 1.05, gast: 'falter' },
  { n: 'stein', x: 3.6, z: -1.1, k: [1.4, 1.15, 0.75], h: 0.7, r: 1.0, gast: 'ente' },
];
/** Versteckspiel: der Dino versteckt sich, und je größer er ist, desto weniger klappt es */
export class Versteck {
  constructor(sp) { this.sp = sp; this.orte = null; }
  _bau() {
    if (this.orte) return; const sp = this.sp, pf = versteckPflanzen(), heu = heuhaufen(); const g = (this.gruppe = new THREE.Group()); sp.szene.add(g);
    this.orte = ORTE.map((o) => { const netz = o.n === 'heu' ? heu : pf[o.n]; g.add(netz); let gast, f = null; if (o.gast === 'affe') { f = new Figur('affe'); f.blick = new THREE.Vector3(); gast = f.objekt; } else if (o.gast === 'falter') { f = new Falter('#ff7fb0', 1); gast = f.objekt; } else gast = tier(o.gast); g.add(gast); gast.visible = false; return { ...o, netz, gast, f, p: new THREE.Vector3(), wa: 0, wv: 0, da: 0, t: 0 }; });
  }
  start() {
    const sp = this.sp, d = sp.dino, s = d.bau.s, g = Math.round(d.groesse), self = this; this._bau(); this.gruppe.visible = true; sp.nest.visible = sp.matsch.visible = false; sp.stufen.heim.ball.weg?.(); sp.hut.weg(); sp.buddel.weg(); sp.koch.weg(); sp.mal.weg(); sp.loecher(null, null, [0, 0, 5.5 * s]);
    for (const o of this.orte) { const k = o.k[g] * s; o.gr = k; o.p.set(o.x * s, hoehe(o.x * s, o.z * s), o.z * s); o.dreh = o.n === 'busch' ? 0.4 : 0; }
    sp.kamera.soll({ x: (g ? 0.1 : 0.42) * s, y: hoehe(0, 0) + 1.62 * s, z: 0, ab: 11 * s, hoch: 0.1, gier: 0.02 }); sp.kamera.sofort(); sp.w.radius = 6.6 * s; this.runde = 0; this.vorher = -1; const [kx, kz] = [[1.8, 1.25], [3.1, 3.4], [7.9, 9.5]][g]; sp.kindSetze(kx, kz, -1.9); if (g === 2) sp.kind.objekt.scale.setScalar(1.9); sp.kind.haltung('augenzu', 40); this.kx = kx; this.kz = kz; sp.ton.musik.spiele('wiese'); this.verstecke();
    sp.abl.starte((function* () { yield 0.9; yield* self.suche(); })()); sp.ui.leiste([{ id: 'heim', name: 'Nach Hause', bild: 'nest', ecke: true }]);
  }
  /** den Dino an einen neuen Platz stellen (nur, wenn der Vorhang zu ist) */
  verstecke() {
    const sp = this.sp, d = sp.dino, s = d.bau.s, l = [0, 1, 2, 3].filter((i) => i !== this.vorher), i = this.runde === 0 && this.vorher < 0 ? waehle([1, 1, 2, 3]) : waehle(l), o = this.orte[i]; this.vorher = i; this.ort = o; this.phase = 'zu'; this.guckT = zufall(1.6, 2.6); this.guckt = false; this.fehl = 0;
    for (const q of this.orte) { q.da = q.t = 0; q.gast.visible = false; }
    d.laeuft.length = 0; d.schau(sp.kamera.c.position, 0.6); d.wedeln = 1; d.feder0 = true; const x = o.p.x, z = o.p.z; d.kopfZielY = null;
    if (o.n === 'baum') { this.seite = 1; d.setzePosition(x, z - 0.85 * s, 1.4); d.haltung('augenzu', 60); d.kopfZielY = o.p.y + 1.05 * o.gr + 0.28 * s; d.schau(null, 0); }
    else if (o.n === 'heu') { d.setzePosition(x, z - 2.5 * s, 0.12); d.haltung('kopfheu', 60); d.kopfZielY = o.p.y + 0.42 * o.gr; }
    else { const r = Math.random() < 0.5 ? 1 : -1; this.seite = r; d.setzePosition(x - r * 0.35 * s, z - (o.r * 0.62 * o.gr + 0.42 * s), r * 1.45); this.ducken(60); }
    for (let k = 0; k < 110; k++) d.update(1 / 60); d.kbP = klemme(d.kbP, -0.9, 2.1);
    if (o.n === 'heu') { const dx = d.kopfWelt.x - d.pos.x, dz = d.kopfWelt.z - d.pos.z; d.setzePosition(x - dx, z - dz - 0.12 * o.gr, 0.12); d.update(1 / 60); }
    else { const dx = d.kopfWelt.x - d.pos.x; d.setzePosition(x - dx * (o.n === 'baum' ? 0.3 : 0.72), d.pos.z, d.gier); d.update(1 / 60); }
    if (sp.zwerg.modus === 'versteck') sp.zwerg.verstecke();
  }
  ducken(tempo = 5) { const d = this.sp.dino; d.haltung('liegt', tempo); d.kopfZielY = this.ort.p.y + 0.34 * d.bau.s * d.bau.ko; d.schau(null, 0); }
  *suche() { const sp = this.sp; if (this.phase === 'heim') return; this.phase = 'suche'; sp.ruhe = 0; sp.kind.haltung('staunt'); sp.sag('versteck_wo', { unterbrich: true }); sp.ton.dino('lach', sp.dino.groesse, { laut: 0.35, seite: sp.seite(this.ort.p) }); yield 1.8; if (this.phase === 'suche') { sp.kind.haltung('steht'); if (!this.runde) sp.sag('versteck_such'); } }
  taste(id) { if (id === 'heim' && this.phase !== 'heim') { this.phase = 'heim'; this.sp.ton.spiel('tipp', { laut: 0.6 }); this.sp.ui.leiste(null); this.sp.wechsel('heim'); } }
  runter(f) {
    const sp = this.sp, d = sp.dino, r = f.ray; if (sp.zwerg.raus_ && sp.zwerg.tippe(r)) return; if (this.phase === 'gefunden') { const h = d.treffer(r); if (h) { sp.herzen(2, h.punkt); d.tu('kichern'); sp.ton.dino('lach', d.groesse); } return; } if (this.phase !== 'suche') return;
    let best = null, bd = 1.15; for (const o of this.orte) { v.copy(o.p); v.y += o.h * 0.55 * o.gr; w.subVectors(v, r.origin); const e = w.addScaledVector(r.direction, -w.dot(r.direction)).length() / (o.r * o.gr + 0.1 * d.bau.s); if (e < bd) { bd = e; best = o; } }
    if (d.treffer(r, 1.15) || best === this.ort) { this.gefunden(); return; }
    if (best) this.leer(best); else if (sp.boden(v)) { sp.sterne(4, v, 0.07 * d.bau.s + 0.05); sp.ton.spiel('plopp', { laut: 0.3, seite: sp.seite(v) }); }
  }
  /** kein Dino, aber jemand anderes wohnt hier */
  leer(o) {
    const sp = this.sp; o.wv = 7; this._laub(o, 8); if (sp.zwerg.imVersteck(o)) { sp.ton.spiel('decke', { laut: 0.3, rate: 1.6 }); sp.zwerg.raus(); sp.sag('versteck_klein', { unterbrich: true }); sp.kind.huepf(2); this.guckT = Math.min(this.guckT, 1.4); return; } const neu = !o.da; o.da = 1; o.t = 0; o.gast.visible = true; sp.ton.spiel('decke', { laut: 0.3, rate: 1.6, seite: sp.seite(o.p) }); const se = { seite: sp.seite(o.p) };
    if (o.n === 'baum') { sp.ton.spiel('affe', { laut: 0.5, ...se }); o.f.haltung('winkt'); o.f.huepf(2); } else if (o.n === 'stein') sp.ton.spiel('quak', { laut: 0.55, ...se }); else if (o.n === 'busch') sp.ton.spiel('quak', { laut: 0.35, rate: 2.1, ...se }); else sp.ton.spiel('funkeln', { laut: 0.35, ...se });
    if (neu) { this.fehl++; sp.sag('versteck_' + { baum: 'affe', busch: 'kueken', heu: 'falter', stein: 'ente' }[o.n], { unterbrich: true }); sp.kind.huepf(1); this.guckT = Math.min(this.guckT, 1.4); }
  }
  _laub(o, n) { const sp = this.sp, h = o.h * o.gr; sp.funken.stoss(n, o.p.x, o.p.y + h * 0.75, o.p.z + 0.2 * o.gr, { bild: o.n === 'stein' ? 'staub' : o.n === 'heu' ? 'kruemel' : 'blatt', farbe: o.n === 'heu' ? ['#f0cf7c', '#d9ab4a', '#ffe9ae'] : o.n === 'stein' ? ['#ffffff', '#e2d3a0'] : ['#8ccf5a', '#5db956', '#d3e36b'], gr: 0.16 * o.gr + 0.03, leben: 1.2, v: [0, 1.5 * o.gr, 0], streu: 1.3 * o.gr, g: 3.4 * o.gr, zieh: 1, dreh: 7, a: o.n === 'stein' ? 0.5 : 1 }, 0.35 * o.gr); }
  gefunden() {
    const sp = this.sp, d = sp.dino, g = d.groesse, s = d.bau.s, o = this.ort, self = this; this.phase = 'gefunden'; sp.zwerg.raus(1); sp.ui.hand(null); o.wv = 9; this._laub(o, 22); d.kopfZielY = null; d.haltung('steht', 7); d.schau(sp.kamera.c.position, 1); d.yFeder.v = 2.6 * Math.max(0.5, d.tempo); d.wedeln = 1; sp.ton.spiel('decke', { laut: 0.5, rate: 1.4 }); sp.ton.spiel('stern', { laut: 0.6 });
    if (o.n === 'baum') sp.abl.starte(sp.laufe(d.pos.x + 1.1 * s, o.p.z + 0.5 * s, { tempo: 0.9, gier: 0.35 }));
    sp.abl.starte((function* () {
      sp.kind.haltung('jubelt'); sp.sag(g > 1.5 && Math.random() < 0.6 ? 'versteck_gross' : 'versteck_da', { unterbrich: true }); d.tu(g < 1.5 ? 'freuen' : 'nicken'); sp.ton.dino(g < 1.5 ? 'freude' : 'gruss', g); for (let i = 0; i < 4; i++) { sp.sterne(6, v.copy(d.kopfWelt), 0.24 * s + 0.03, { g: 0.6 * s, streu: 2.2 * s, v: [0, 0.8 * s, 0] }); yield 0.22; } sp.herzen(5); d.tu('kichern'); sp.ton.dino('lach', g); yield 1.7; self.runde++;
      if (self.runde >= RUNDEN) { sp.stand.getan.versteck = 1; sp.sichern(); yield 0.5; if (self.phase === 'gefunden') { self.phase = 'heim'; sp.ui.leiste(null); sp.wechsel('heim'); } return; }
      sp.sag('versteck_noch', { unterbrich: true }); sp.kind.haltung('augenzu'); yield 1.2; if (self.phase !== 'gefunden') return; sp.ui.vorhang(1); yield () => sp.ui.vh > 0.995; if (self.phase !== 'gefunden') return; self.verstecke(); yield 0.5; sp.ui.vorhang(0); yield 0.7; yield* self.suche();
    })());
  }
  update(dt) {
    const sp = this.sp, d = sp.dino, s = d.bau.s;
    for (const o of this.orte) {
      o.wv += -o.wa * 190 * dt - o.wv * 6 * dt; o.wa += o.wv * dt; const k = o.gr, q = klemme(o.wa, -0.35, 0.35); if (o.netz.isInstancedMesh) { m.makeRotationY(o.dreh); m.scale(v.set(k * (1 + q * 0.35), k * (1 - q * 0.45), k * (1 + q * 0.35))); m.setPosition(o.p.x, o.p.y - 0.05 * k, o.p.z); o.netz.setMatrixAt(0, m); o.netz.instanceMatrix.needsUpdate = true; } else { o.netz.position.copy(o.p); o.netz.scale.set(k * (1 + q * 0.35), k * (1 - q * 0.45), k * (1 + q * 0.35)); }
      if (o.da) { o.t += dt; const u = klemme(o.t / 0.55), G = o.gast, oben = o.p.y + o.h * k * 0.93, hin = Math.atan2(sp.kamera.c.position.x - o.p.x, sp.kamera.c.position.z - o.p.z);
        if (o.n === 'baum') { G.scale.setScalar(1.15 * s * [1, 0.9, 0.75][Math.round(d.groesse)]); G.position.set(mische(o.p.x, o.p.x + 0.75 * s, u), o.p.y, o.p.z + mische(-0.3, 0.35, u) * s); G.rotation.y = hin; o.f.blick.copy(sp.kamera.c.position); o.f.update(dt); }
        else if (o.n === 'heu') { G.scale.setScalar(0.42 * s * Math.min(1, o.t * 3)); G.position.set(o.p.x + Math.sin(o.t * 1.7) * 0.7 * s, oben + Math.min(1.1, o.t * 0.7) * s + Math.sin(o.t * 3.1) * 0.12 * s, o.p.z + 0.4 * s + Math.cos(o.t * 1.3) * 0.4 * s); G.rotation.set(0.5, o.t * 0.9, 0, 'YXZ'); o.f.update(dt); }
        else { const hp = Math.abs(Math.sin(o.t * 6)) * 0.1 * s * Math.exp(-o.t * 0.8); G.scale.setScalar((o.n === 'busch' ? 0.95 : 1.05) * s * Math.min(1, 0.4 + o.t * 2)); G.position.set(o.p.x, mische(o.p.y, oben, u) + 4 * u * (1 - u) * 0.8 * s + hp, o.p.z + 0.1 * k); G.rotation.set(0, hin + Math.sin(o.t * 2.2) * 0.35, Math.sin(o.t * 5) * 0.06); } }
    }
    // Der Dino hält es kaum aus: gucken, ducken, kichern
    if (this.phase === 'suche') {
      const o = this.ort; if ((this.guckT -= dt) < 0) { this.guckt = !this.guckt; const g = d.groesse;
        if (this.guckt) { this.guckT = mische(0.9, 1.7, klemme((this.fehl + this.zeit * 0.08) / 3)); o.wv += 3.5; this._laub(o, 4); if (o.n === 'baum') { d.haltung('steht', 7); d.schau(sp.kamera.c.position, 1); } else if (o.n !== 'heu') { d.haltung('steht', 5 * Math.max(0.6, d.tempo)); d.kopfZielY = null; d.schau(sp.kamera.c.position, 1); } sp.ton.dino(waehle(['piep', 'frage', 'piep2']), g, { laut: o.n === 'heu' ? 0.22 : 0.42, seite: sp.seite(o.p) }); }
        else { this.guckT = zufall(2.0, 3.4); if (o.n === 'baum') { d.haltung('augenzu', 9); d.schau(null, 0); } else if (o.n !== 'heu') this.ducken(6 * Math.max(0.6, d.tempo)); sp.ton.dino('lach', g, { laut: 0.3, seite: sp.seite(o.p) }); } }
      if (o.n === 'heu') { d.wedeln = 1; if (this.guckt) d.zappeln = naehern(d.zappeln, 0.5, 5, dt); else d.zappeln = naehern(d.zappeln, 0, 5, dt); } this.zeit += dt;
      const z = this.orte[(sp.t / 1.7 | 0) % 4]; (sp.kindSchaut ??= new THREE.Vector3()).copy(z.p).setY(z.p.y + z.gr * 0.6); if (sp.redetNoch > 0) sp.kindSchaut = null;
    } else { this.zeit = 0; d.zappeln = naehern(d.zappeln, 0, 6, dt); if (this.phase === 'gefunden') sp.kindSchaut = null; }
  }
  falter() { const s = this.sp.dino.bau.s; this.sp.fz.set(Math.sin(this.sp.t * 0.4) * 4 * s, (2.6 + 0.4 * Math.sin(this.sp.t)) * s, 0.8 * s); return true; }
  hinweis(n) { if (this.phase !== 'suche') return false; const sp = this.sp; if (n < 1) { sp.sag('versteck_such'); sp.kind.haltung('zeigt'); return true; } sp.sag('versteck_wo'); const o = this.ort; sp.ui.hand((t) => { v.copy(o.p); v.y += o.h * 0.6 * o.gr; const p = sp.aufBild(v, (this.hp ??= {})); p.druck = klemme(Math.sin(t * 5) * 1.5); return p; }, 5); return true; }
  ende() { const sp = this.sp, d = sp.dino; this.gruppe.visible = false; this.phase = null; d.kopfZielY = null; d.zappeln = 0; sp.kindSchaut = null; if (sp.ui.vSoll && !sp.wechselt) sp.ui.vorhang(0); }
}
