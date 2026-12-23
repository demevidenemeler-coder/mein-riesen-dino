// Gelenke des Dinos in der Ruhelage (Einheiten: Rückenhöhe ≈ 1.5). +Z ist vorne, +X ist links vom Dino.
// [Name, Elternteil, Position, Segment-Ende (für die Streckrichtung)]
export const GELENKE = [
  ['huefte', null, [0, 1.02, -0.42], [0, 1.02, 0.1]],
  ['ruecken', 'huefte', [0, 1.06, -0.05], [0, 1.06, 0.4]],
  ['brust', 'ruecken', [0, 1.08, 0.36], [0, 1.08, 0.8]],
  ['hals1', 'brust', [0, 1.22, 0.66], [0, 1.5, 0.93]],
  ['hals2', 'hals1', [0, 1.5, 0.93], [0, 1.8, 1.09]],
  ['hals3', 'hals2', [0, 1.8, 1.09], [0, 2.08, 1.17]],
  ['hals4', 'hals3', [0, 2.08, 1.17], [0, 2.32, 1.23]],
  ['kopf', 'hals4', [0, 2.32, 1.23], [0, 2.32, 1.8]],
  ['kiefer', 'kopf', [0, 2.41, 1.42], [0, 2.36, 1.85]],
  ['schwanz1', 'huefte', [0, 1.0, -0.8], [0, 0.9, -1.16]],
  ['schwanz2', 'schwanz1', [0, 0.9, -1.16], [0, 0.79, -1.52]],
  ['schwanz3', 'schwanz2', [0, 0.79, -1.52], [0, 0.7, -1.88]],
  ['schwanz4', 'schwanz3', [0, 0.7, -1.88], [0, 0.65, -2.22]],
  ['schwanz5', 'schwanz4', [0, 0.65, -2.22], [0, 0.64, -2.54]],
  ['schwanz6', 'schwanz5', [0, 0.64, -2.54], [0, 0.67, -2.84]],
  ['vlHuefte', 'brust', [0.28, 0.86, 0.44], [0.3, 0.48, 0.46]],
  ['vlKnie', 'vlHuefte', [0.3, 0.48, 0.46], [0.3, 0.13, 0.44]],
  ['vlFuss', 'vlKnie', [0.3, 0.13, 0.44], [0.3, 0.0, 0.44]],
  ['vrHuefte', 'brust', [-0.28, 0.86, 0.44], [-0.3, 0.48, 0.46]],
  ['vrKnie', 'vrHuefte', [-0.3, 0.48, 0.46], [-0.3, 0.13, 0.44]],
  ['vrFuss', 'vrKnie', [-0.3, 0.13, 0.44], [-0.3, 0.0, 0.44]],
  ['hlHuefte', 'huefte', [0.3, 0.88, -0.46], [0.33, 0.49, -0.38]],
  ['hlKnie', 'hlHuefte', [0.33, 0.49, -0.38], [0.33, 0.13, -0.46]],
  ['hlFuss', 'hlKnie', [0.33, 0.13, -0.46], [0.33, 0.0, -0.46]],
  ['hrHuefte', 'huefte', [-0.3, 0.88, -0.46], [-0.33, 0.49, -0.38]],
  ['hrKnie', 'hrHuefte', [-0.33, 0.49, -0.38], [-0.33, 0.13, -0.46]],
  ['hrFuss', 'hrKnie', [-0.33, 0.13, -0.46], [-0.33, 0.0, -0.46]],
];
export const NR = Object.fromEntries(GELENKE.map((g, i) => [g[0], i]));
export const KIEFER_AUF = 0.35; // Öffnungswinkel des Mauls in der Ruhelage
