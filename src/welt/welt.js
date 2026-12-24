import * as THREE from 'three';
import { bodenMalen, gelaendeBauen, hoehe } from './gelaende.js';
import { pflanzenBauen, wieseBauen, wind } from './pflanzen.js';
import { Himmel } from './himmel.js';
import { seeBauen } from './wasser.js';
import { Funken } from './funken.js';
import { Kamera } from './kamera.js';
import { schnee, Spuren } from './schnee.js';
export class Welt {
  constructor(leinwand) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas: leinwand, antialias: true, powerPreference: 'high-performance', stencil: false }));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0; r.debug.checkShaderErrors = location.hash.includes('pruef'); // die Prüfung würde bei jeder neuen Oberfläche das Bild anhalten
    this.szene = new THREE.Scene(); this.kamera = new Kamera(); this.himmel = new Himmel(this.szene);
    const pf = pflanzenBauen(); this.pflanzen = pf; bodenMalen(); const gel = gelaendeBauen(); this.szene.add(gel.gruppe, pf.gruppe); const wi = wieseBauen(gel); this.wiese = wi; this.szene.add(wi.gruppe);
    this.see = seeBauen(gel.hoehenBild, this.himmel); this.szene.add(this.see.m); this.funken = new Funken(this.szene); this.fokus = new THREE.Vector3(); this.radius = 3; this.grasFokus = new THREE.Vector3(); this.spuren = new Spuren();
  }
  /** Maßstab der Umgebung an den Dino anpassen (s = Weltgröße des Dinos) */
  massstab(s, gross) { wind.uKachel.value = s > 2.2 ? 70 : gross > 1.5 ? 46 : gross > 0.5 ? 34 : 20; wind.uGras.value = s > 2.2 ? 1.8 : gross > 1.5 ? 1.24 : gross > 0.5 ? 1.0 : 0.68; this.pflanzen.klein.visible = gross < 1.5; }
  /** Reserve für schwache Geräte, Schritt für Schritt: kleinere Schattenkarte, dann lichteres Gras */
  sparen(n) { const s = this.himmel.sonne.shadow, g = n ? 512 : (this.schattenG ??= s.mapSize.x); this.schattenG ??= s.mapSize.x; this.gespart = n; if (s.mapSize.x !== g) { s.mapSize.set(g, g); s.map?.dispose(); s.map = null; } this.wiese.dichte = [1, 1, 0.66, 0.42][n]; this.frisch = true; }
  groesse(b, h, pr) { this.r.setPixelRatio(pr); this.r.setSize(b, h, false); this.kamera.c.aspect = b / h; this.kamera.c.updateProjectionMatrix(); const px = (h * pr) / (2 * Math.tan((17 * Math.PI) / 180)); this.funken.u.px.value = px; this.himmel.gu.px.value = px; }
  update(dt, dino) {
    wind.uZeit.value += dt; this.kamera.update(dt); const c = this.kamera.c, p = this.kamera.p;
    // Grasfläche liegt vor der Kamera
    const k = wind.uKachel.value * 0.30; this.grasFokus.set(p.z.x, 0, p.z.z).lerp(c.position, 0.42); c.getWorldDirection(this.v ??= new THREE.Vector3()); const l = Math.hypot(this.v.x, this.v.z) || 1; wind.uFokus.value.set(c.position.x + (this.v.x / l) * (k * 0.92 + p.ab * 0.32), c.position.z + (this.v.z / l) * (k * 0.92 + p.ab * 0.32));
    if (!this.buehne) { const d = this.wiese.dichte ?? 1; this.wiese.gras.userData.sichte(c, d); if (this.wiese.blumen.visible) this.wiese.blumen.userData.sichte(c, Math.max(0.65, d)); }
    wind.uKam.value.set(c.position.x, c.position.z, p.ab, p.ab > 15 ? 4.2 : 0);
    if (dino) wind.uDino.value.set(dino.pos.x, dino.pos.y, dino.pos.z, dino.bau.s * 0.95 + 0.12);
    this.himmel.update(dt, this.fokus, this.radius, c); this.see.u.hell.value = this.himmel.hell; this.funken.u.hell.value = 0.55 + 0.45 * this.himmel.hell; this.funken.update(dt);
  }
  /** 0 Sommer … 1 tief verschneit */
  winter(x) { if (x === schnee.uSchnee.value) return; schnee.uSchnee.value = x; this.himmel.winter = x; this.funken.winter = x; this.himmel.setze(this.himmel.zeit); this.wiese.blumen.visible = x < 0.5; if (x <= 0) this.spuren.weg(); }
  /** buehne: eigene Welt, etwa unter Wasser. Schatten nur in jedem zweiten Bild neu, beim Szenenwechsel sofort */
  zeichnen() { if (this.wartet) return; const s = this.buehne ?? this.szene, m = this.r.shadowMap; this.nr = (this.nr ?? 0) + 1; if (s !== this.zuletzt) { this.zuletzt = s; this.frisch = true; } m.autoUpdate = false; if (this.frisch || this.nr & 1) m.needsUpdate = true; this.frisch = false; this.r.render(s, this.kamera.c); }
  /** Alle Oberflächen der Szene fertig übersetzen, ohne das Bild anzuhalten */
  bereit() { const s = this.buehne ?? this.szene; return this.r.compileAsync(s, this.kamera.c).catch(() => {}); }
}
export { hoehe };
