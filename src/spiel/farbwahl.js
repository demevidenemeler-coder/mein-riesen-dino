import * as THREE from 'three';
import { FARBNAMEN, MUSTER, FARBEN } from '../dino/haut.js';
import { klemme } from '../mathe.js';
const v = new THREE.Vector3();
/** Farbe und Muster antippen, der Dino zieht sie sofort an */
export class Farbwahl {
  constructor(sp) { this.sp = sp; }
  start() {
    const sp = this.sp, d = sp.dino, zw = (this.zw = sp.zweites); this.st = sp.profil; sp.groesse(0); d.objekt.visible = true; d.farbe(this.st.farbe, null); const da = Math.hypot(d.pos.x - 0.35, d.pos.z - 0.95) < 0.4; if (!da) { d.setzePosition(0.35, 0.95, 0.35); d.haltung('steht', 50); sp.nest.position.set(0, d.boden(0, 0), 0); sp.nest.scale.setScalar(0.92); sp.nest.visible = true; sp.matsch.visible = false; sp.loecher([0, 0, 0.9], null, [0.45, 1.9, 2.3]); sp.w.himmel.setze(0); sp.kindSetze(1.42, 0.75, -0.6); }
    sp.kamera.soll({ x: zw ? 0.15 : 0.42, y: zw ? 0.52 : 0.42, z: 0.9, ab: zw ? 4.4 : 3.7, hoch: 0.12, gier: 0.2, tempo: 1.8 }); if (!da) sp.kamera.sofort(); sp.w.radius = zw ? 5.5 : 2.4; sp.ton.musik.spiele('wiese'); sp.ton.schleife('wind', 0.1); this.teil = 'farbe'; this.gewaehlt = false; const self = this; sp.kind.haltung('steht');
    sp.abl.starte((function* () { if (da) yield 0.2; else yield 0.9; sp.sag(zw ? 'farbe2_frage' : 'farbe_frage', { unterbrich: true }); self.zeige(); })());
  }
  zeige() { const sp = this.sp, w = { id: 'weiter', name: 'Fertig', weiter: true }; if (this.teil === 'farbe') sp.ui.leiste([...FARBNAMEN.map((f) => ({ id: 'f-' + f, name: f, bild: 'dino-' + f })), ...(this.gewaehlt ? [w] : [])]); else sp.ui.leiste([...MUSTER.map((m) => ({ id: 'm-' + m, name: m, muster: m, farbe: this.st.farbe })), ...(this.gewaehlt ? [w] : [])]); }
  taste(id) {
    const sp = this.sp, d = sp.dino, st = this.st; if (id === 'weiter') { sp.ton.spiel('stern', { laut: 0.6 }); if (this.teil === 'farbe') { this.teil = 'muster'; this.gewaehlt = false; this.zeige(); sp.sag('muster_frage', { unterbrich: true }); d.tu('nicken'); return; } this.fertig(); return; }
    const w = id.slice(2); if (id[0] === 'f') st.farbe = w; else st.muster = w; d.farbe(st.farbe, this.teil === 'muster' ? st.muster : null); sp.sichern(); sp.ui.waehle(id); const s = d.bau.s, [a, , , b, c] = FARBEN[st.farbe]; for (let i = 0; i < 22; i++) { d.hautPunkt((Math.random() * d.NP) | 0, v); sp.funken.neu(v.x, v.y, v.z, { bild: i % 3 ? 'stern' : 'funke', farbe: ['#ffffff', a, b, c], gr: 0.26 * s, leben: 0.9, v: [0, 0.6 * s, 0], streu: 1.2 * s, g: 0, zieh: 1.5, dreh: 3 }); }
    d.yFeder.v = 1.6; sp.ton.spiel('plopp', { laut: 0.5, rate: 1 + Math.random() * 0.3 }); sp.ton.spiel('funkeln', { laut: 0.28 }); if (!d.tut('freuen')) { d.tu(Math.random() < 0.5 ? 'freuen' : 'staunen'); sp.ton.dino(Math.random() < 0.5 ? 'freude' : 'piep2', 0, { verz: 0.1 }); } d.wedeln = 1; d.schau(null, 0); this.wed = 1.5;
    if (Math.random() < 0.45) sp.sag('farbe_lob'); if (!this.gewaehlt) { this.gewaehlt = true; this.zeige(); sp.ui.waehle(id); sp.abl.starte((function* () { yield 1.2; sp.ui.ruft('weiter'); })()); }
  }
  fertig() { const sp = this.sp, d = sp.dino; if (this.teil === 'ende') return; this.teil = 'ende'; sp.ui.leiste(null); sp.abl.starte((function* () { d.schau(sp.kamera.c.position, 1); d.tu('freuen'); sp.ton.dino('freude', 0); sp.kind.haltung('jubelt'); sp.herzen(5); yield sp.sag('farbe_fertig', { unterbrich: true }) + 0.9; if (sp.zweites) { sp.stand.klein.z = 'da'; sp.stand.klein.groesse = 0; sp.sichern(); sp.kind.haltung('steht'); sp.wechsel('heim', { geschwister: true }); return; } sp.stand.stufe = 'heim'; sp.stand.groesse = 0; sp.sichern(); sp.kind.haltung('steht'); sp.wechsel('heim', { neu: true }); })()); }
  runter(f) { const sp = this.sp, d = sp.dino; if (d.treffer(f.ray)) { d.tu('kichern'); sp.ton.dino('lach', 0, { laut: 0.4 }); sp.herzen(2); } else if (this.zw && sp.gross.treffer(f.ray)) { sp.zwerg.pusten(); d.yFeder.v = 1.4; sp.ton.dino('piep2', 0, { verz: 0.3 }); } else if (sp.boden(v)) { sp.sterne(4, v, 0.08); sp.ton.spiel('plopp', { laut: 0.25 }); } }
  hinweis() { const sp = this.sp; if (this.teil === 'ende') return false; const id = this.gewaehlt ? 'weiter' : this.teil === 'farbe' ? 'f-lila' : 'm-sterne'; if (!this.gewaehlt) sp.sag(this.zw && this.teil === 'farbe' ? 'farbe2_frage' : this.teil + '_frage'); sp.ui.hand((t) => { const p = sp.ui.tasteMitte(id, (this.hp ??= {})); if (!p) return null; p.druck = klemme(Math.sin(t * 4.5) * 1.5); return p; }, 4); return true; }
  update(dt) { const d = this.sp.dino; if (this.wed > 0) { this.wed -= dt; if (this.wed <= 0) { d.wedeln = 0.5; d.schau(this.sp.kamera.c.position, 0.8); } } if (this.sp.finger.da && !this.sp.finger.taste) d.schau(this.sp.fingerPunkt(v, 0.4), 1); }
  ende() {}
}
