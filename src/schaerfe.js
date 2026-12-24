// Bildschärfe: so scharf, wie das Gerät es flüssig schafft.
// Gemessen wird nur beim Spielen, nie am Startbild, beim Szenenwechsel oder während im Hintergrund Welten gebaut werden. Einzelne Ruckler zählen nicht.
const NAME = 'mein-riesen-dino-schaerfe', FENSTER = 60, SPAR = 3;
export class Schaerfe {
  /** setze(pr) stellt die Bildgröße ein, spar(n) nimmt n Schritte Schatten und Gras zurück; regler.bild: 'auto' | 'scharf' */
  constructor({ dichte = 1, regler, setze, spar, fest = 0 }) {
    const D = Math.min(dichte || 1, 2); Object.assign(this, { regler, setze, spar, fest, l: [], schlecht: 0, gut: 0, ruhe: 0, sperre: 0, warte: 60, uhr: 0, probe: null, egal: false, ms: 16.7 });
    this.P = D <= 1 ? [D, D * 0.85] : [...new Set([1, 0.875, 0.75, 0.625, 0.5].map((f) => Math.max(1, D * f)))]; this.p = Math.min(1, this.P.length - 1); this.s = 0; if (D <= 1) this.p = 0;
    try { localStorage.removeItem('mein-riesen-dino-bild'); const m = JSON.parse(localStorage.getItem(NAME)); if (Number.isInteger(m?.p) && Number.isInteger(m?.s)) { this.p = Math.min(Math.max(m.p, 0), 2, this.P.length - 1); this.s = Math.min(Math.max(m.s, 0), SPAR); } } catch { /* ohne Speicher eben von vorn */ }
    if (this.s && !fest) spar(this.s); this.neu = true;
  }
  get pr() { return this.fest || this.P[this.regler.bild === 'scharf' ? 0 : this.p]; }
  /** vor dem Zeichnen: neue Größe erst hier setzen, sonst blitzt ein leeres Bild auf */
  vorBild() { if (this.neu) { this.neu = false; this.war = this.pr; this.setze(this.pr); } }
  /** nächste Bilder nicht mitzählen */
  pause(n = 60) { this.ruhe = Math.max(this.ruhe, n); this.l.length = 0; }
  messen(ms) {
    if (this.fest) return; if (this.ruhe > 0) { this.ruhe--; return; } if (ms > 250) return; this.uhr += ms / 1000; const l = this.l; l.push(ms); if (l.length < FENSTER) return;
    l.sort((a, b) => a - b); let m = 0; const n = Math.floor(FENSTER * 0.9); for (let i = 0; i < n; i++) m += l[i]; m /= n; l.length = 0; this.ms = m;
    if (m > 18) { this.gut = 0; if (++this.schlecht >= 3) { this.schlecht = 0; this._runter(m); } } else { this.schlecht = 0; this.probe = null; if (m < 17.6 && this.uhr > this.sperre && ++this.gut >= 12) { this.gut = 0; this._hoch(); } }
  }
  _runter(m) {
    if (this.uhr - (this.hochUm ?? -99) < 25) { this.warte = Math.min(this.warte * 2, 960); } this.sperre = this.uhr + this.warte; const b = this.probe, fest = this.regler.bild === 'scharf';
    if (b && this.p - b.p >= 2 && m > b.m * 0.93) { this.p = b.p; this.probe = null; this.egal = true; } // weniger Bildpunkte helfen nicht: dann bremst etwas anderes, also zurück zum scharfen Bild
    const kleiner = !fest && !this.egal && this.p < this.P.length - 1 && (this.P[this.p + 1] > 1.01 || m > 24);
    if (this.s < SPAR && (!kleiner || this.s < this.p)) this.spar(++this.s); else if (kleiner) { this.probe ??= { p: this.p, m }; this.p++; } this._fertig();
  }
  _hoch() { this.hochUm = this.uhr; if (this.p > 0 && this.regler.bild !== 'scharf') this.p--; else if (this.s > 0) this.spar(--this.s); else return; this._fertig(); }
  _fertig() { if (this.pr !== this.war) this.neu = true; this.pause(20); try { localStorage.setItem(NAME, JSON.stringify({ p: this.p, s: this.s })); } catch { /* egal */ } }
  /** Klartext für den Elternbereich */
  text(b, h) { const f = Math.min(60, Math.round(1000 / Math.max(this.ms, 1))), D = Math.min(globalThis.devicePixelRatio || 1, 2); return `Gerade ${Math.floor(b * this.pr)} × ${Math.floor(h * this.pr)} von ${Math.round(b * D)} × ${Math.round(h * D)} Bildpunkten, etwa ${f} Bilder pro Sekunde.`; }
}
