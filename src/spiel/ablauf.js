// Kleine Drehbücher als Generatoren: yield 1.5 wartet Sekunden, yield () => bedingung wartet auf etwas
export class Ablauf {
  constructor() { this.l = []; this.dt = 0; }
  starte(gen) { const a = { g: gen, w: 0, b: null, aus: false }; this.l.push(a); this._weiter(a); return a; }
  halt(a) { if (a) a.aus = true; }
  alleAus() { for (const a of this.l) a.aus = true; }
  update(dt) {
    this.dt = dt; for (let i = 0; i < this.l.length; i++) { const a = this.l[i]; if (a.aus) continue; if (a.b) { if (!a.b()) continue; a.b = null; } else if ((a.w -= dt) > 0) continue; this._weiter(a); }
    for (let i = this.l.length - 1; i >= 0; i--) if (this.l[i].aus) this.l.splice(i, 1);
  }
  _weiter(a) { const r = a.g.next(); if (r.done) { a.aus = a.fertig = true; return; } if (typeof r.value === 'function') a.b = r.value; else a.w = r.value || 0; }
  /** weicher Verlauf über d Sekunden: f(0…1) */
  *gleite(d, f) { let t = 0; while (t < d) { yield 0; t += this.dt; f(Math.min(1, t / d)); } }
}
