import { SCHAETZE } from '../welt/schaetze.js';
import { HUETE } from '../welt/huete.js';
import { FARBNAMEN, MUSTER } from '../dino/haut.js';
// Spielstand: bleibt nur auf diesem Gerät
const NAME = 'mein-riesen-dino';
const NEU = () => ({ stufe: 'ei', groesse: 0, farbe: 'gruen', muster: 'punkte', getan: {}, hut: null, geritten: false, affen: 0, klein: null, schatz: {}, krakel: [], schmuck: [], blatt: null, gemalt: 0, sternbild: 0, fahrten: 0, lok: 0, gaerten: 0, feste: 0, pizzen: 0, baeder: 0, naechte: 0, obst: 0, eissorte: 0, ballart: 0, suppen: 0, huepflied: 0, monde: 0, regler: { gesamt: 0.8, musik: 0.6, stimme: 1, ersatz: 'an', bild: 'auto' } });
const zahl = (x, a, b, e) => (typeof x === 'number' && isFinite(x) ? Math.min(b, Math.max(a, x)) : e);
/** ein gemaltes Bild aus Strichen [Farbe, x, y, x, y …]; alles Unlesbare fliegt heraus */
const bild = (l) => { if (!Array.isArray(l)) return null; let z = 0; const o = []; for (const s of l.slice(0, 800)) { if (!Array.isArray(s) || s.length < 3 || !Number.isInteger(s[0]) || s[0] < 0 || s[0] > 5) continue; const q = [s[0]]; for (let i = 1; i + 1 < s.length && z < 800; i += 2) if (Number.isFinite(s[i]) && Number.isFinite(s[i + 1])) { q.push(Math.round(zahl(s[i], 1, 159, 80)), Math.round(zahl(s[i + 1], 1, 109, 55))); z++; } if (q.length > 2) o.push(q); } return o.length ? o : null; };
export function laden() {
  const s = NEU(); try { const r = JSON.parse(localStorage.getItem(NAME)); if (r && typeof r === 'object') {
    if (['ei', 'farbe', 'heim'].includes(r.stufe)) s.stufe = r.stufe; s.groesse = Math.round(zahl(r.groesse, 0, 2, 0)); if (FARBNAMEN.includes(r.farbe)) s.farbe = r.farbe; if (MUSTER.includes(r.muster)) s.muster = r.muster; if (r.getan && typeof r.getan === 'object') for (const k of ['melone', 'chili', 'eis', 'bad', 'kitzeln', 'streicheln', 'ball', 'buddeln', 'suppe', 'malen', 'tauchen', 'rakete', 'pfuetze', 'schlitten', 'zugfahrt', 'garten', 'fest', 'pizza']) if (r.getan[k]) s.getan[k] = 1; if (HUETE.includes(r.hut)) s.hut = r.hut; s.geritten = !!r.geritten; s.affen = zahl(r.affen, 0, 9999, 0); if (r.schatz && typeof r.schatz === 'object') for (const k of SCHAETZE) if (r.schatz[k]) s.schatz[k] = 1;
    if (Array.isArray(r.krakel)) s.krakel = r.krakel.map((e) => bild(e?.s)).filter(Boolean).slice(-6).map((x) => ({ s: x })); s.blatt = bild(r.blatt); if (Array.isArray(r.schmuck)) s.schmuck = r.schmuck.filter((e) => Array.isArray(e) && e.length === 4 && e.every(Number.isFinite)).slice(-34).map(([a, b, c, d]) => [Math.round(zahl(a, 0, 4, 0)), Math.round(zahl(b, 0, 5, 0)), zahl(c, -135, 135, 0), zahl(d, 0, 100, 50)]); s.gemalt = Math.round(zahl(r.gemalt, 0, 1e6, 0)); s.sternbild = Math.round(zahl(r.sternbild, 0, 1e6, 0)); for (const k of ['fahrten', 'lok', 'gaerten', 'feste', 'pizzen', 'baeder', 'naechte', 'obst', 'eissorte', 'ballart', 'suppen', 'huepflied', 'monde']) s[k] = Math.round(zahl(r[k], 0, 1e6, 0)); // Gemaltes
    const k = r.klein; if (k && typeof k === 'object' && s.stufe === 'heim' && s.groesse === 2 && ['ei', 'farbe', 'da'].includes(k.z)) s.klein = { z: k.z, farbe: FARBNAMEN.includes(k.farbe) ? k.farbe : 'gelb', muster: MUSTER.includes(k.muster) ? k.muster : 'punkte', groesse: Math.round(zahl(k.groesse, 0, 2, 0)) }; // das Geschwisterchen
    for (const k of ['gesamt', 'musik', 'stimme']) s.regler[k] = zahl(r.regler?.[k], 0, 1, s.regler[k]); if (r.regler?.ersatz === 'aus') s.regler.ersatz = 'aus'; if (r.regler?.bild === 'scharf') s.regler.bild = 'scharf'; } } catch { /* kein Speicher: dann eben von vorn */ }
  return s;
}
export function sichern(s) { try { localStorage.setItem(NAME, JSON.stringify(s)); } catch { /* egal */ } }
export function neuAnfangen(s) { const r = s.regler; Object.assign(s, NEU(), { regler: r }); sichern(s); }
