import { SCHAETZE } from '../welt/schaetze.js';
import { HUETE } from '../welt/huete.js';
import { gueltig } from '../welt/krakel.js';
import { FORMEN, SCHMUCK } from '../welt/sandland.js';
import { EIGENART } from '../ton/band.js';
import { wagenGueltig } from '../welt/fahrzeug.js';
import { FARBNAMEN, MUSTER } from '../dino/haut.js';
// Spielstand: bleibt nur auf diesem Gerät
const NAME = 'mein-riesen-dino';
const NEU = () => ({ stufe: 'ei', groesse: 0, farbe: 'gruen', muster: 'punkte', getan: {}, hut: null, geritten: false, affen: 0, klein: null, schatz: {}, krakel: [], schmuck: [], blatt: null, galerie: [], bilder: 0, sand: null, gemalt: 0, sternbild: 0, fahrten: 0, lok: 0, gaerten: 0, feste: 0, pizzen: 0, baeder: 0, naechte: 0, obst: 0, eissorte: 0, ballart: 0, huepflied: 0, monde: 0, tauchgaenge: 0, rodeln: 0, auto: null, autofahrten: 0, baende: 0, konzerte: 0, eigen: null, regler: { gesamt: 0.8, musik: 0.6, stimme: 1, ersatz: 'an', bild: 'auto' } });
const zahl = (x, a, b, e) => (typeof x === 'number' && isFinite(x) ? Math.min(b, Math.max(a, x)) : e);
/** ein gemaltes Bild aus Strichen [Farbe, x, y, x, y …]; alles Unlesbare fliegt heraus */
const bild = (l) => { if (!Array.isArray(l)) return null; let z = 0; const o = []; for (const s of l.slice(0, 1500)) { if (!Array.isArray(s) || s.length < 3 || !gueltig(s[0])) continue; const q = [s[0]]; for (let i = 1; i + 1 < s.length && z < 1900; i += 2) if (Number.isFinite(s[i]) && Number.isFinite(s[i + 1])) { q.push(Math.round(zahl(s[i], 1, 159, 80)), Math.round(zahl(s[i + 1], 1, 109, 55))); z++; } if (q.length > 2) o.push(q); } return o.length ? o : null; };
/** der Sandkasten: Höhen, Farben, Förmchen-Figuren und Schmuck */
const sandbild = (r) => { if (!r || typeof r.h !== 'string' || r.h.length > 40000) return null; const l = (a, n, art) => (Array.isArray(a) ? a.filter((e) => Array.isArray(e) && e.length === n && e.every(Number.isFinite) && Number.isInteger(e[0]) && e[0] >= 0 && e[0] < art).slice(-40).map(([f, x, y, z, ...q]) => [f, zahl(x, -4.75, 4.75, 0), zahl(y, 0, 5, 1), zahl(z, -2.65, 2.65, 0), ...q]) : []); return { h: r.h, f: typeof r.f === 'string' && r.f.length < 40000 ? r.f : '', st: l(r.st, 8, FORMEN.length), de: l(r.de, 5, SCHMUCK.length) }; };
/** das selbst gespielte Lied: [Stab, Pause] und die Spielart */
const lied = (r) => (r && Array.isArray(r.l) && r.l.length >= 6 && r.l.length <= 12 && r.l.every((e) => Array.isArray(e) && Number.isInteger(e[0]) && e[0] >= 0 && e[0] < 8 && Number.isFinite(e[1])) ? { l: r.l.map(([i, p]) => [i, zahl(p, 0, 2, 0.4)]), art: EIGENART.includes(r.art) ? r.art : 'swing' } : null);
export function laden() {
  const s = NEU(); try { const r = JSON.parse(localStorage.getItem(NAME)); if (r && typeof r === 'object') {
    if (['ei', 'farbe', 'heim'].includes(r.stufe)) s.stufe = r.stufe; s.groesse = Math.round(zahl(r.groesse, 0, 2, 0)); if (FARBNAMEN.includes(r.farbe)) s.farbe = r.farbe; if (MUSTER.includes(r.muster)) s.muster = r.muster; if (r.getan && typeof r.getan === 'object') for (const k of ['melone', 'chili', 'eis', 'bad', 'kitzeln', 'streicheln', 'ball', 'buddeln', 'malen', 'tauchen', 'rakete', 'pfuetze', 'schlitten', 'zugfahrt', 'garten', 'fest', 'pizza', 'werkstatt', 'band']) if (r.getan[k]) s.getan[k] = 1; if (HUETE.includes(r.hut)) s.hut = r.hut; s.geritten = !!r.geritten; s.affen = zahl(r.affen, 0, 9999, 0); if (r.schatz && typeof r.schatz === 'object') for (const k of SCHAETZE) if (r.schatz[k]) s.schatz[k] = 1;
    if (Array.isArray(r.krakel)) s.krakel = r.krakel.map((e) => bild(e?.s)).filter(Boolean).slice(-6).map((x) => ({ s: x })); s.blatt = bild(r.blatt); if (Array.isArray(r.galerie)) s.galerie = r.galerie.slice(0, 8).map(bild).filter(Boolean); s.sand = sandbild(r.sand); s.auto = wagenGueltig(r.auto); s.eigen = lied(r.eigen); if (Array.isArray(r.schmuck)) s.schmuck = r.schmuck.filter((e) => Array.isArray(e) && e.length === 4 && e.every(Number.isFinite)).slice(-34).map(([a, b, c, d]) => [Math.round(zahl(a, 0, 4, 0)), Math.round(zahl(b, 0, 5, 0)), zahl(c, -135, 135, 0), zahl(d, 0, 100, 50)]); s.gemalt = Math.round(zahl(r.gemalt, 0, 1e6, 0)); s.sternbild = Math.round(zahl(r.sternbild, 0, 1e6, 0)); for (const k of ['bilder', 'fahrten', 'lok', 'gaerten', 'feste', 'pizzen', 'baeder', 'naechte', 'obst', 'eissorte', 'ballart', 'huepflied', 'monde', 'tauchgaenge', 'rodeln', 'autofahrten', 'baende', 'konzerte']) s[k] = Math.round(zahl(r[k], 0, 1e6, 0)); // Gemaltes
    const k = r.klein; if (k && typeof k === 'object' && s.stufe === 'heim' && s.groesse === 2 && ['ei', 'farbe', 'da'].includes(k.z)) s.klein = { z: k.z, farbe: FARBNAMEN.includes(k.farbe) ? k.farbe : 'gelb', muster: MUSTER.includes(k.muster) ? k.muster : 'punkte', groesse: Math.round(zahl(k.groesse, 0, 2, 0)) }; // das Geschwisterchen
    for (const k of ['gesamt', 'musik', 'stimme']) s.regler[k] = zahl(r.regler?.[k], 0, 1, s.regler[k]); if (r.regler?.ersatz === 'aus') s.regler.ersatz = 'aus'; if (r.regler?.bild === 'scharf') s.regler.bild = 'scharf'; } } catch { /* kein Speicher: dann eben von vorn */ }
  return s;
}
export function sichern(s) { try { localStorage.setItem(NAME, JSON.stringify(s)); } catch { /* egal */ } }
export function neuAnfangen(s) { const r = s.regler; Object.assign(s, NEU(), { regler: r }); sichern(s); }
