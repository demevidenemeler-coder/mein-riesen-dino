// Eigene kleine Kompositionen für dieses Spiel: Wiese, Nacht, Ausritt
const HT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midi = (n) => { const m = n.match(/^([A-G])([#b]?)(\d)$/); return 12 * (+m[3] + 1) + HT[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
export const lese = (s) => { let t = 0; const l = []; for (const w of s.trim().split(/[\s|]+/)) { const [n, d] = w.split(':'); if (n !== '-') l.push([t, midi(n), +d]); t += +d; } return l; };
const AK = { F: ['F2', 'A3 C4 F4'], C: ['C3', 'G3 C4 E4'], CE: ['E2', 'G3 C4 E4'], Dm: ['D3', 'A3 D4 F4'], Bb: ['Bb2', 'Bb3 D4 F4'], Gm: ['G2', 'G3 Bb3 D4'], Am: ['A2', 'A3 C4 E4'], FA: ['A2', 'A3 C4 F4'], G: ['G2', 'G3 B3 D4'], Em: ['E3', 'G3 B3 E4'], D: ['D3', 'F#3 A3 D4'], F7: ['F2', 'A3 C4 F4'], C2: ['C3', 'G3 C4 E4'] };
export const ak = (n) => [midi(AK[n][0]), AK[n][1].split(' ').map(midi)];

function wiese() {
  const mel = lese(`C5:1 A4:.5 C5:.5 F5:1.5 E5:.5 | D5:.5 C5:.5 G4:1 C5:2 | D5:1 A4:.5 D5:.5 G5:1.5 F5:.5 | E5:.5 D5:.5 Bb4:1 D5:2 | C5:1 A4:.5 C5:.5 F5:1 G5:1 | A5:1.5 G5:.5 F5:1 D5:1 | Bb4:.5 D5:.5 G5:1 E5:.5 D5:.5 C5:1 | F5:2 -:1 C5:1
    D5:1.5 F5:.5 Bb5:1 A5:1 | A5:.5 G5:.5 F5:1 C5:2 | Bb4:1 D5:.5 G5:.5 F5:1 E5:1 | E5:1 D5:.5 E5:.5 C5:2 | D5:1.5 F5:.5 Bb5:1 C6:1 | C6:.5 Bb5:.5 A5:1 F5:2 | G5:1 F5:.5 D5:.5 E5:1 G5:1 | F5:3 -:1`);
  const gegen = lese(`-:4 | -:2 E5:.5 D5:.5 C5:1 | -:4 | -:2 F5:.5 E5:.5 D5:1 | A5:4 | F5:2 A5:2 | D5:2 Bb5:2 | A5:3 -:1 | F5:4 | C5:2 A5:2 | D5:4 | G5:2 E5:2 | F5:4 | A5:3 C6:1 | Bb5:2 G5:2 | A5:3 -:1`);
  const har = 'F C Dm Bb F Dm Gm,C F Bb F Gm C Bb Am Gm,C F'.split(' '), e = [];
  for (const [t, m, d] of mel) e.push([t, 'kalimba', m, 0.55, 'mel'], [t, 'floete', m, 0.2, 'fl', d]);
  for (const [t, m, d] of gegen) e.push([t, 'floete', m, 0.17, 'gegen', d]);
  har.forEach((h, i) => { const p = h.split(','), T = i * 4; p.forEach((x, k) => { const [b, a] = ak(x), t = T + (k * 4) / p.length, l = 4 / p.length; e.push([t, 'bass', b, 0.5, 'bass']); if (l === 4) e.push([t + 2, 'bass', i % 2 ? b + 7 : b, 0.36, 'bass'], [t + 3.5, 'bass', b, 0.2, 'bass']); for (let q = 0; q < l * 2; q++) e.push([t + q * 0.5 + (q & 1 ? 0.03 : 0), 'zupf', a[[0, 2, 1, 2, 0, 2, 1, 2][q]], q & 1 ? 0.15 : 0.21, 'zupf']); a.forEach((m) => e.push([t, 'flaeche', m, 0.085, 'fl2', l])); }); for (let q = 0; q < 8; q++) e.push([T + q * 0.5, 'rassel', 0, q % 2 ? 0.05 : q % 4 === 2 ? 0.1 : 0.06, 'schlag']); e.push([T + 1, 'holz', 0, 0.06, 'schlag'], [T + 3, 'holz', 0, 0.075, 'schlag'], [T, 'rahmen', 0, 0.14, 'schlag'], [T + 2.5, 'rahmen', 0, 0.09, 'schlag']); });
  return { bpm: 94, laenge: 64, e, lagen: [['zupf', 'bass', 'mel', 'fl2'], ['zupf', 'bass', 'mel', 'gegen', 'schlag', 'fl2'], ['zupf', 'bass', 'fl', 'schlag'], ['zupf', 'mel', 'gegen', 'fl2', 'bass']] };
}
function nacht() {
  const mel = lese(`A4:1 C5:1 F5:1 | E5:2 C5:1 | D5:1 F5:1 A5:1 | G5:2 E5:1 | F5:1 D5:1 Bb4:1 | C5:2 A4:1 | Bb4:1 D5:1 G5:1 | E5:3 | A4:1 C5:1 F5:1 | G5:2 E5:1 | F5:1 A5:1 D5:1 | D5:2 F5:1 | C5:1 F5:1 A5:1 | Bb5:1 G5:1 E5:1 | F5:3 | -:3`);
  const har = 'F CE Dm Am Bb FA Gm C F C Dm Bb F C F F'.split(' '), e = []; for (const [t, m] of mel) e.push([t, 'spieluhr', m, 0.36, 'mel']);
  har.forEach((h, i) => { const [b, a] = ak(h), T = i * 3; e.push([T, 'bass', b, 0.26, 'bass'], [T + 1, 'kalimba', a[1], 0.12, 'arp'], [T + 2, 'kalimba', a[2], 0.12, 'arp']); a.forEach((m) => e.push([T, 'flaeche', m, 0.13, 'fl', 3])); });
  return { bpm: 66, laenge: 48, e, lagen: [['mel', 'bass', 'arp', 'fl'], ['bass', 'arp', 'fl'], ['mel', 'fl']] };
}
function ritt() {
  const mel = lese(`G4:1.5 B4:.5 D5:2 | D5:.5 E5:.5 D5:.5 B4:.5 G4:2 | C5:1.5 E5:.5 G5:2 | G5:.5 E5:.5 D5:3 | E5:1.5 G5:.5 B5:1 A5:1 | G5:1 E5:1 C5:2 | D5:1.5 E5:.5 F#5:1 A5:1 | A5:.5 F#5:.5 D5:3
    A5:1 F5:1 C5:2 | E5:1 G5:1 C6:2 | B5:1.5 A5:.5 G5:1 D5:1 | E5:.5 D5:.5 B4:1 G4:2 | A5:1 F5:1 C5:1 F5:1 | E5:1 G5:1 C6:1 B5:1 | A5:1.5 B5:.5 A5:1 F#5:1 | D5:3 -:1`);
  const har = 'G G C G Em C D D F C G G F C D D'.split(' '), e = []; for (const [t, m, d] of mel) e.push([t, 'horn', m - 12, 0.3, 'horn', d], [t, 'floete', m, 0.2, 'fl', d], [t, 'marimba', m, 0.32, 'mar']);
  har.forEach((h, i) => { const [b, a] = ak(h), T = i * 4; for (const q of [0, 1.5, 2, 3]) e.push([T + q, 'bass', q === 3 ? b + 7 : b, q === 0 ? 0.55 : 0.36, 'bass']); for (let q = 0; q < 8; q++) e.push([T + q * 0.5, 'marimba', a[[0, 1, 2, 1, 0, 2, 1, 2][q]], 0.15, 'ost'], [T + q * 0.5, 'rassel', 0, q & 1 ? 0.11 : 0.07, 'schlag']); a.forEach((m) => { e.push([T, 'flaeche', m, 0.1, 'fl2', 4], [T, 'zupf', m, 0.15, 'zupf'], [T + 1.5, 'zupf', m + 12, 0.11, 'zupf'], [T + 2.5, 'zupf', m, 0.12, 'zupf']); }); e.push([T, 'trommel', 0, 0.5, 'schlag'], [T + 2, 'trommel', 0, 0.42, 'schlag'], [T + 3.5, 'trommel', 0, 0.2, 'schlag'], [T + 1, 'rahmen', 0, 0.2, 'schlag'], [T + 3, 'rahmen', 0, 0.24, 'schlag']); });
  return { bpm: 100, laenge: 64, e, lagen: [['bass', 'ost', 'schlag', 'fl', 'fl2'], ['bass', 'ost', 'schlag', 'horn', 'zupf', 'fl2'], ['bass', 'ost', 'schlag', 'mar', 'horn', 'fl2'], ['bass', 'zupf', 'schlag', 'fl', 'fl2']] };
}
/** Schneetag: Schellen, Spieluhr und ein kleiner Schlittentrab */
function winter() {
  const mel = lese(`A4:.5 C5:.5 F5:1 E5:.5 F5:.5 G5:1 | F5:.5 E5:.5 D5:1 C5:2 | Bb4:.5 D5:.5 G5:1 F5:.5 E5:.5 D5:1 | E5:1 D5:.5 E5:.5 C5:2 | A4:.5 C5:.5 F5:1 G5:.5 A5:.5 Bb5:1 | A5:.5 G5:.5 F5:1 D5:2 | Bb4:.5 D5:.5 F5:.5 D5:.5 E5:1 G5:1 | F5:3 -:1
    D5:1 F5:.5 A5:.5 A5:1 G5:.5 F5:.5 | E5:1 G5:.5 Bb5:.5 A5:2 | D5:1 F5:.5 Bb5:.5 A5:1 F5:1 | G5:1.5 F5:.5 E5:1 C5:1 | D5:1 F5:.5 A5:.5 C6:1 A5:1 | Bb5:.5 A5:.5 G5:1 F5:1 D5:1 | E5:.5 F5:.5 G5:.5 E5:.5 C5:1 E5:1 | F5:3 -:1`);
  const har = 'F Dm,C Gm C F Dm Bb,C F Dm C Bb C Dm Gm C F'.split(' '), e = []; for (const [t, m, d] of mel) e.push([t, 'spieluhr', m, 0.3, 'mel'], [t, 'kalimba', m, 0.3, 'mel2'], [t, 'floete', m, 0.17, 'fl', d]);
  har.forEach((h, i) => { const p = h.split(','), T = i * 4; p.forEach((x, k) => { const [b, a] = ak(x), t = T + (k * 4) / p.length, l = 4 / p.length; for (let q = 0; q < l; q++) { e.push([t + q, 'bass', q & 1 ? b + (l === 4 && q === 3 ? 7 : 12) : b, q & 1 ? 0.2 : 0.42, 'bass'], [t + q + 0.5, 'zupf', a[1], 0.17, 'zupf'], [t + q + 0.5, 'zupf', a[2], 0.15, 'zupf']); } a.forEach((m) => e.push([t, 'flaeche', m, 0.075, 'fl2', l])); }); for (let q = 0; q < 8; q++) e.push([T + q * 0.5, 'rassel', 0, q & 1 ? 0.07 : 0.13, 'schelle']); for (const q of [0, 1, 2, 3]) e.push([T + q, 'holz', 0, q & 1 ? 0.05 : 0.085, 'schelle']); });
  return { bpm: 108, laenge: 64, e, lagen: [['mel', 'bass', 'zupf', 'schelle'], ['mel', 'fl', 'bass', 'zupf', 'fl2', 'schelle'], ['mel2', 'bass', 'schelle', 'fl2'], ['mel', 'mel2', 'zupf', 'bass', 'fl2', 'schelle']] };
}
/** Unter Wasser: ruhige Wellen in 6/4, viel Glitzern */
function tiefsee() {
  const mel = lese(`E5:2 G5:1 A5:3 | G5:2 E5:1 D5:3 | C5:2 E5:1 G5:3 | F5:2 E5:1 D5:3 | E5:2 G5:1 C6:3 | B5:2 A5:1 G5:3 | A5:2 G5:1 E5:2 D5:1 | C5:5 -:1 | A5:2 C6:1 A5:3 | G5:2 E5:1 G5:3 | F5:2 A5:1 D5:3 | E5:5 -:1 | A5:2 G5:1 F5:3 | G5:2 C6:1 B5:3 | A5:2 F5:1 D5:2 G5:1 | C5:5 -:1`);
  const har = 'F C Am G C Em Dm C F CE Dm Am F C Dm C'.split(' '), e = []; for (const [t, m, d] of mel) e.push([t, 'spieluhr', m, 0.3, 'mel'], [t, 'floete', m, 0.12, 'fl', d]);
  har.forEach((h, i) => { const [b, a] = ak(h), T = i * 6; e.push([T, 'bass', b, 0.3, 'bass'], [T + 3, 'bass', b + 7, 0.17, 'bass']); a.forEach((m) => e.push([T, 'flaeche', m, 0.14, 'fl2', 6])); [0, 1, 2, 1, 2, 0].forEach((k, q) => e.push([T + q, 'kalimba', a[k] + (q === 5 ? 12 : 0), 0.14, 'arp'], [T + q + 0.5, 'kalimba', a[(k + 1) % 3] + 12, 0.07, 'arp'])); if (i % 4 === 3) [0, 1, 2].forEach((k) => e.push([T + 4 + k * 0.5, 'spieluhr', a[k] + 24, 0.08, 'glitzer'])); });
  return { bpm: 92, laenge: 96, e, lagen: [['arp', 'bass', 'fl2', 'glitzer'], ['mel', 'arp', 'bass', 'fl2', 'glitzer'], ['mel', 'fl', 'bass', 'fl2'], ['arp', 'fl', 'bass', 'fl2', 'glitzer']] };
}
function sterne() {
  const mel = lese(`G5:3 E5:1 A5:4 | G5:2 C6:2 E5:4 | F5:3 A5:1 G5:4 | E5:2 D5:2 C5:3 -:1 | E5:3 G5:1 C6:4 | B5:2 A5:2 G5:4 | A5:3 C6:1 G5:2 E5:2 | D5:2 E5:2 C5:3 -:1`);
  const har = 'C Am Em C F Dm C G C Em F C F Am G C'.split(' '), e = []; for (const [t, m, d] of mel) e.push([t, 'spieluhr', m, 0.28, 'mel'], [t, 'floete', m, 0.1, 'fl', d], [t + 0.75, 'spieluhr', m, 0.07, 'mel']);
  har.forEach((h, i) => { const [b, a] = ak(h), T = i * 4; e.push([T, 'bass', b, 0.26, 'bass'], [T + 2.5, 'bass', b + 7, 0.13, 'bass']); a.forEach((m) => e.push([T, 'flaeche', m, 0.15, 'fl2', 4.4])); [0, 1, 2, 1].forEach((k, q) => e.push([T + q, 'kalimba', a[k] + 12, 0.12, 'arp'], [T + q + 0.5, 'spieluhr', a[(k + 2) % 3] + 12, 0.06, 'arp'])); if (i % 4 === 3) [0, 1, 2, 1].forEach((k, q) => e.push([T + 2 + q * 0.5, 'spieluhr', a[k] + 24, 0.07, 'glitzer'])); });
  return { bpm: 84, laenge: 64, e, lagen: [['arp', 'bass', 'fl2', 'glitzer'], ['mel', 'arp', 'bass', 'fl2'], ['mel', 'fl', 'arp', 'fl2', 'glitzer'], ['fl', 'bass', 'fl2', 'glitzer']] };
}
/** Festmusik: eine kleine Polka zum Hüpfen */
function fest() {
  const mel = lese(`E5:.5 G5:.5 E5:.5 G5:.5 C6:1 G5:1 | A5:.5 F5:.5 A5:.5 C6:.5 G5:2 | F5:.5 A5:.5 F5:.5 D5:.5 E5:.5 G5:.5 E5:.5 C5:.5 | D5:.5 E5:.5 F5:.5 D5:.5 G5:1 -:1 | E5:.5 G5:.5 E5:.5 G5:.5 C6:1 E5:1 | F5:.5 A5:.5 C6:.5 A5:.5 G5:2 | A5:.5 G5:.5 F5:.5 D5:.5 E5:.5 D5:.5 C5:.5 B4:.5 | C5:1 E5:1 C5:1 -:1
    A5:1.5 G5:.5 F5:1 A5:1 | G5:1.5 F5:.5 E5:1 G5:1 | F5:.5 E5:.5 D5:.5 F5:.5 A5:1 F5:1 | E5:.5 D5:.5 E5:.5 F5:.5 G5:2 | A5:1.5 B5:.5 C6:1 A5:1 | G5:.5 E5:.5 G5:.5 E5:.5 C5:1 E5:1 | D5:.5 F5:.5 A5:.5 F5:.5 G5:.5 F5:.5 E5:.5 D5:.5 | C5:1 G5:1 C6:1 -:1`);
  const har = 'C F,C Dm,C G C F,C Dm,G C F C Dm C F C Dm,G C'.split(' '), e = []; for (const [t, m, d] of mel) e.push([t, 'marimba', m, 0.36, 'mel'], [t, 'floete', m, 0.17, 'fl', d], [t, 'spieluhr', m, 0.16, 'glo'], [t, 'horn', m - 12, 0.2, 'horn', d]);
  har.forEach((h, i) => { const p = h.split(','), T = i * 4; p.forEach((x, k) => { const [b, a] = ak(x), t = T + (k * 4) / p.length, l = 4 / p.length; for (let q = 0; q < l; q++) { e.push([t + q, 'bass', q & 1 ? b + 7 : b, q & 1 ? 0.36 : 0.52, 'bass'], [t + q + 0.5, 'zupf', a[0], 0.17, 'zupf'], [t + q + 0.5, 'zupf', a[1], 0.17, 'zupf'], [t + q + 0.5, 'zupf', a[2], 0.17, 'zupf']); } a.forEach((m) => e.push([t, 'flaeche', m, 0.06, 'fl2', l])); }); for (const q of [0, 1, 2, 3]) e.push([T + q, 'trommel', 0, q & 1 ? 0.24 : 0.42, 'schlag'], [T + q + 0.5, 'rassel', 0, 0.13, 'schlag'], [T + q, 'rassel', 0, 0.06, 'schlag']); e.push([T + 1, 'holz', 0, 0.1, 'schlag'], [T + 3, 'holz', 0, 0.12, 'schlag'], [T + 3.5, 'holz', 0, 0.07, 'schlag']); if (i % 4 === 3) e.push([T + 2.5, 'rahmen', 0, 0.2, 'schlag'], [T + 3.5, 'rahmen', 0, 0.24, 'schlag']); });
  return { bpm: 120, laenge: 64, e, lagen: [['mel', 'bass', 'zupf', 'schlag'], ['mel', 'fl', 'glo', 'bass', 'zupf', 'schlag', 'fl2'], ['fl', 'horn', 'bass', 'zupf', 'schlag'], ['mel', 'glo', 'bass', 'schlag', 'fl2']] };
}
/** Pizzabäcker: eine kleine Tarantella in Sechsachteln (ein Schlag = eine Achtel) */
function pizza() {
  const mel = lese(`E5:2 F5:1 E5:2 C5:1 | A4:1 C5:1 E5:1 A5:3 | G5:2 F5:1 E5:2 D5:1 | E5:4 C5:2 | F5:2 G5:1 F5:2 D5:1 | D5:1 F5:1 A5:1 D6:3 | C6:2 B5:1 A5:2 G5:1 | E5:4 -:2 | C5:1 D5:1 E5:1 F5:2 A5:1 | G5:2 E5:1 C5:3 | A5:1 G5:1 F5:1 E5:2 G5:1 | F5:2 D5:1 D5:3 | G5:1 A5:1 G5:1 F5:1 E5:1 D5:1 | E5:2 G5:1 C6:3 | B5:1 A5:1 G5:1 F5:1 D5:1 B4:1 | C5:3 C6:2 -:1`);
  const har = 'Am Am G C Dm Dm G C F C F Dm G C G C'.split(' '), e = []; for (const [t, m, d] of mel) { e.push([t, 'zupf', m, 0.4, 'mel'], [t, 'marimba', m, 0.22, 'mel'], [t, 'floete', m, 0.16, 'fl', d], [t, 'horn', m - 12, 0.18, 'horn', d]); if (d > 2) for (let q = 1; q < d; q++) e.push([t + q, 'zupf', m, 0.2, 'trem'], [t + q + 0.5, 'zupf', m, 0.13, 'trem']); }
  har.forEach((h, i) => { const [b, a] = ak(h), T = i * 6; e.push([T, 'bass', b, 0.5, 'bass'], [T + 3, 'bass', b + (h === 'C' ? 4 : 7), 0.38, 'bass']); for (const q of [1, 2, 4, 5]) a.forEach((m) => e.push([T + q, 'zupf', m, q % 3 === 1 ? 0.14 : 0.1, 'zupf'])); a.forEach((m) => e.push([T, 'flaeche', m, 0.055, 'fl2', 6])); for (let q = 0; q < 6; q++) e.push([T + q, 'rassel', 0, [0.16, 0.06, 0.09, 0.13, 0.06, 0.09][q], 'schelle']); e.push([T, 'rahmen', 0, 0.22, 'schlag'], [T + 2, 'rahmen', 0, 0.1, 'schlag'], [T + 3, 'rahmen', 0, 0.16, 'schlag'], [T + 5, 'rahmen', 0, 0.1, 'schlag']); if (i % 4 === 3) e.push([T + 4, 'holz', 0, 0.09, 'schlag'], [T + 5, 'holz', 0, 0.12, 'schlag']); });
  return { bpm: 330, laenge: 96, e, lagen: [['mel', 'bass', 'zupf', 'schelle'], ['mel', 'fl', 'trem', 'bass', 'zupf', 'schelle', 'schlag'], ['fl', 'horn', 'bass', 'zupf', 'fl2', 'schelle'], ['mel', 'trem', 'bass', 'schlag', 'schelle', 'fl2']] };
}
/** Werkstatt: gemütliches Hämmern und Schrauben */
function werkstatt() {
  const mel = lese(`F4:.5 A4:.5 C5:1 A4:.5 C5:.5 F5:1 | E5:.5 D5:.5 C5:1 A4:2 | Bb4:.5 D5:.5 F5:1 D5:.5 Bb4:.5 G4:1 | A4:.5 Bb4:.5 C5:1 C5:2 | F4:.5 A4:.5 C5:1 A4:.5 C5:.5 F5:1 | G5:.5 F5:.5 D5:1 Bb4:2 | A4:.5 F5:.5 E5:.5 D5:.5 C5:.5 Bb4:.5 A4:.5 G4:.5 | F4:1 C5:1 F5:1 -:1
    D5:1 F5:.5 D5:.5 A4:2 | C5:1 E5:.5 C5:.5 G4:2 | D5:.5 E5:.5 F5:.5 G5:.5 A5:1 F5:1 | G5:1 E5:1 C5:2 | D5:1 F5:.5 A5:.5 A5:1 F5:1 | D5:1 G5:1 Bb4:2 | A4:.5 C5:.5 F5:.5 A5:.5 G5:.5 E5:.5 D5:.5 E5:.5 | F5:2 F4:1 -:1`);
  const har = 'F Am Bb C F Bb F,C F Dm C Dm C Dm Gm F,C F'.split(' '), e = []; for (const [t, m, d] of mel) e.push([t, 'marimba', m, 0.36, 'mel'], [t, 'zupf', m, 0.3, 'mel2'], [t, 'floete', m + 12, 0.11, 'fl', d]);
  har.forEach((h, i) => { const p = h.split(','), T = i * 4; p.forEach((x, k) => { const [b, a] = ak(x), t = T + (k * 4) / p.length, l = 4 / p.length; for (let q = 0; q < l; q++) e.push([t + q, 'bass', q & 1 ? b + 7 : b, q & 1 ? 0.28 : 0.42, 'bass'], [t + q + 0.5, 'zupf', a[1], 0.13, 'zupf'], [t + q + 0.5, 'zupf', a[2], 0.13, 'zupf']); a.forEach((m) => e.push([t, 'flaeche', m, 0.05, 'fl2', l])); }); for (const [q, s, l] of [[0, 'rahmen', 0.13], [1, 'holz', 0.1], [1.5, 'holz', 0.06], [2, 'rahmen', 0.1], [3, 'holz', 0.11], [3.25, 'holz', 0.05], [3.5, 'holz', 0.07]]) e.push([T + q, s, 0, l, 'schlag']); for (let q = 0; q < 4; q++) e.push([T + q + 0.5, 'rassel', 0, 0.08, 'schlag']); });
  return { bpm: 104, laenge: 64, e, lagen: [['mel', 'bass', 'zupf', 'schlag'], ['mel2', 'fl', 'bass', 'schlag', 'fl2'], ['bass', 'zupf', 'schlag', 'fl2'], ['mel', 'mel2', 'bass', 'zupf', 'schlag']] };
}
/** Rampenstrecke: schnell, hell, immer vorwärts */
function rennen() {
  const mel = lese(`G4:.5 B4:.5 D5:.5 G5:.5 B5:1 G5:1 | A5:.5 G5:.5 E5:1 D5:2 | C5:.5 E5:.5 G5:.5 E5:.5 D5:.5 G5:.5 B4:1 | A4:.5 B4:.5 C5:.5 E5:.5 D5:2 | G4:.5 B4:.5 D5:.5 G5:.5 B5:1 D5:1 | E5:.5 G5:.5 B5:.5 A5:.5 G5:2 | C5:.5 E5:.5 A5:.5 G5:.5 F#5:.5 E5:.5 D5:.5 F#5:.5 | G5:1 B5:1 G5:1 -:1
    E5:1.5 G5:.5 B5:1 G5:1 | C6:1 B5:.5 A5:.5 G5:2 | D5:1.5 F#5:.5 A5:1 F#5:1 | B5:1 A5:.5 G5:.5 D5:2 | E5:1.5 G5:.5 B5:1 E5:1 | C6:.5 B5:.5 A5:.5 G5:.5 E5:1 C5:1 | D5:.5 E5:.5 F#5:.5 G5:.5 A5:.5 B5:.5 C6:.5 A5:.5 | G5:1 D5:1 G5:1 -:1`);
  const har = 'G C,G C,G C,D G Em C,D G Em C D G Em C D G'.split(' '), e = []; for (const [t, m, d] of mel) e.push([t, 'marimba', m, 0.34, 'mel'], [t, 'floete', m, 0.17, 'fl', d], [t, 'horn', m - 12, 0.25, 'horn', d], [t, 'spieluhr', m, 0.13, 'glo']);
  har.forEach((h, i) => { const p = h.split(','), T = i * 4; p.forEach((x, k) => { const [b, a] = ak(x), t = T + (k * 4) / p.length, l = 4 / p.length; for (let q = 0; q < l * 2; q++) e.push([t + q / 2, 'bass', [b, b, b + 7, b][q % 4], q & 1 ? 0.24 : 0.46, 'bass'], [t + q / 2 + 0.25, 'zupf', a[q % 3], 0.13, 'zupf']); a.forEach((m) => e.push([t, 'flaeche', m, 0.06, 'fl2', l], [t + 0.5, 'zupf', m, 0.14, 'zupf'], [t + 1.5, 'zupf', m, 0.14, 'zupf'])); }); for (let q = 0; q < 4; q++) e.push([T + q, 'trommel', 0, q & 1 ? 0.2 : 0.44, 'schlag'], [T + q + 0.5, 'rassel', 0, 0.13, 'schlag'], [T + q, 'rassel', 0, 0.06, 'schlag'], [T + q + 0.25, 'rassel', 0, 0.04, 'schlag']); e.push([T + 1, 'rahmen', 0, 0.26, 'schlag'], [T + 3, 'rahmen', 0, 0.28, 'schlag']); if (i % 4 === 3) e.push([T + 3.5, 'rahmen', 0, 0.2, 'schlag'], [T + 3.75, 'rahmen', 0, 0.16, 'schlag']); });
  return { bpm: 138, laenge: 64, e, lagen: [['mel', 'bass', 'zupf', 'schlag'], ['mel', 'fl', 'glo', 'bass', 'zupf', 'schlag', 'fl2'], ['horn', 'bass', 'zupf', 'schlag', 'fl2'], ['mel', 'horn', 'bass', 'schlag', 'glo']] };
}
export const STUECKE = { werkstatt: werkstatt(), rennen: rennen(), pizza: pizza(), fest: fest(), wiese: wiese(), nacht: nacht(), ritt: ritt(), winter: winter(), tiefsee: tiefsee(), sterne: sterne() };
for (const s of Object.values(STUECKE)) s.e.sort((a, b) => a[0] - b[0]);
const SCHLAG = new Set(['rassel', 'holz', 'rahmen', 'trommel', 'bum', 'snare', 'hihat', 'becken', 'klatsch']);
/** Notwendige Proben: gemeinsame Tonhöhen alle vier Halbtöne */
export const probe = (inst, m) => (SCHLAG.has(inst) ? { auftrag: ['s', inst], rate: 1 } : (() => { const g = Math.round(m / 4) * 4; return { auftrag: ['i', inst, +hz(g).toFixed(3)], rate: 2 ** ((m - g) / 12) }; })());
export class Musik {
  constructor(ton) { this.ton = ton; this.st = null; this.neu = null; }
  spiele(name) { if (this.name === name) return; this.name = name; for (const e of STUECKE[name]?.e ?? []) this.ton.hole(probe(e[1], e[2]).auftrag); const c = this.ton.c; if (!c) return; const alt = this.g; if (alt) { alt.gain.cancelScheduledValues(c.currentTime); alt.gain.setTargetAtTime(0, c.currentTime, 0.7); setTimeout(() => alt.disconnect(), 5000); }
    if (!name) { this.st = null; return; } this.g = c.createGain(); this.g.connect(this.ton.musikBus); this.g.gain.value = 0; this.g.gain.setTargetAtTime(1, c.currentTime + 0.5, 0.9); this.st = STUECKE[name]; this.i = 0; this.runde = 0; this.t0 = c.currentTime + 1.0; }
  takt() { const c = this.ton.c; if (!this.st || !c || c.state !== 'running') return; const s = this.st, b = 60 / s.bpm; if (c.currentTime - this.t0 - (s.e[this.i]?.[0] ?? 0) * b > 1) this.t0 = c.currentTime + 0.1 - (s.e[this.i]?.[0] ?? 0) * b; // nach Pause neu ansetzen
    while (true) { if (this.i >= s.e.length) { this.i = 0; this.runde++; this.t0 += s.laenge * b; } const e = s.e[this.i], t = this.t0 + e[0] * b; if (t > c.currentTime + 0.4) break; this.i++; const l = s.lagen[this.runde % s.lagen.length]; if (!l.includes(e[4])) continue; const { auftrag, rate } = probe(e[1], e[2]), p = this.ton.fertig(auftrag); if (!p) continue; const q = c.createBufferSource(); q.buffer = p; q.playbackRate.value = rate; const g = c.createGain(); let ende = 0; const la = e[3] * (0.9 + Math.random() * 0.2); g.gain.setValueAtTime(la, Math.max(c.currentTime, t)); if (e[5] && e[1] !== 'flaeche') { const en = t + e[5] * b * 0.95; g.gain.setValueAtTime(la, en); g.gain.linearRampToValueAtTime(0, en + 0.12); ende = en + 0.15; } q.connect(g); g.connect(this.g); q.start(Math.max(c.currentTime, t)); if (ende > c.currentTime) q.stop(ende); } }
}
