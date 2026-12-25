// Baut die großen Spielwelten in kleinen Schritten vor: am Startbild zügig, später nur in ruhigen Momenten.
// Wer eine Welt vorher betritt, bekommt sie wie bisher hinter dem Vorhang fertig gebaut (_bau macht dort weiter, wo der Vorbau aufhörte).
const WELTEN = ['buddeln', 'malen', 'tauchen', 'rakete', 'zugfahrt', 'garten', 'fest', 'pizza', 'werkstatt', 'band', 'schlitten'];
export class Vorbau {
  constructor(sp) { this.sp = sp; this.lauf = this.alles(); this.fertig = false; }
  *alles() {
    for (const n of WELTEN) { const s = this.sp.stufen[n]; const g = (s.baut ??= s.bauen()); while (!g.next().done) yield; yield; if (s.warm) continue; yield* this.programme(s); }
  }
  /** Grafikprogramme der Welt anstoßen, ein Teil nach dem anderen; Dino und Kind brauchen dort womöglich eigene (anderes Licht) */
  *programme(s) {
    const sp = this.sp, r = sp.w.r, sz = (s.pi ?? s.riff ?? s.all).szene, c = sp.kamera.c, l = []; for (const o of sz.children) if (!o.isLight) l.push(...(o.children.length && !o.isMesh ? o.children : [o]));
    for (const o of l) { if (o.parent) r.compile(o, c, sz); yield; } for (const o of [sp.gross.objekt, sp.kind.objekt, sp.funken.m, sp.falter.objekt, ...Object.values(s).filter((o) => o?.isObject3D && !o.parent && o !== sz)]) { r.compile(o, c, sz); yield; }
  }
  /** höchstens ms Millisekunden arbeiten */
  weiter(ms) { if (this.fertig) return; const bis = performance.now() + ms; do if (this.lauf.next().done) { this.fertig = true; this.lauf = null; return; } while (performance.now() < bis); }
}
