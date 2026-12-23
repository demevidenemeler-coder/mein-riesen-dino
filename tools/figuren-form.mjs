import { ellipsoid, kegel, kugel, smin, smax, stufe, verschmelzen, achse, netz, verdeckung, gewichte, vereinen } from './sdf.mjs';
import { KIND_GELENKE, AFFE_GELENKE } from '../src/kind/skelett.js';
const { abs, hypot, max, min, sin, cos } = Math;
const lin = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** stoffe: { farbe | faerben(x,y,z,n), teile:[{f,b,k}], minus?, grenzen:[x,y,z], h, w } */
function figur(gelenke, stoffe, aoWeite = 0.05) {
  const alle = (x, y, z) => { let d = 1e9; for (const s of stoffe) d = min(d, s.sdf(x, y, z)); return d; };
  for (const s of stoffe) { const v = verschmelzen(s.teile); s.sdf = s.minus ? (x, y, z) => smax(v(x, y, z), -s.minus(x, y, z), s.mk ?? 0.01) : v; }
  const netze = stoffe.map((s) => {
    const [gx, gy, gz] = s.grenzen, m = netz(s.sdf, achse(gx[0], gx[1], s.h), achse(gy[0], gy[1], s.h), achse(gz[0], gz[1], s.h), { glatt: s.glatt ?? 3 });
    const ao = verdeckung(alle, m, aoWeite, 4), farbe = new Uint8Array(m.n * 4);
    for (let v = 0; v < m.n; v++) { const p = [m.pos[3 * v], m.pos[3 * v + 1], m.pos[3 * v + 2]], n = [m.nor[3 * v], m.nor[3 * v + 1], m.nor[3 * v + 2]]; const c = s.faerben ? s.faerben(...p, n) : lin(s.farbe); const a = 0.45 + 0.55 * ao[v]; for (let k = 0; k < 3; k++) farbe[4 * v + k] = Math.round(255 * min(1, c[k] * a)); farbe[4 * v + 3] = 255; }
    m.farbe = farbe;
    if (gelenke) { const g = gewichte(m, s.teile, gelenke.length, s.w ?? 0.02); m.si = g.si; m.sw = g.sw; }
    return m;
  });
  return vereinen(netze);
}
const seiten = (nr, f, b, k) => [{ f, b: nr[b + 'L'], k }, { f: (x, y, z) => f(-x, y, z), b: nr[b + 'R'], k }];

export function kindBauen() {
  const nr = Object.fromEntries(KIND_GELENKE.map((g, i) => [g[0], i])), P = Object.fromEntries(KIND_GELENKE.map((g) => [g[0], g[2]]));
  const haut = lin('#f3c19c'), rot = lin('#ec8072');
  const kopfF = ellipsoid([0, 0.985, 0.0], [0.172, 0.165, 0.163]);
  const torso = kegel([0, 0.56, 0], [0, 0.715, 0], 0.122, 0.112);
  const m = figur(KIND_GELENKE, [
    { h: 0.0182, grenzen: [[-0.22, 0.22], [0.76, 1.17], [-0.19, 0.22]], faerben: (x, y, z) => mix(haut, rot, 0.6 * stufe(0.055, 0.01, hypot(abs(x) - 0.098, y - 0.945, z - 0.13)) + 0.25 * stufe(0.03, 0.01, hypot(x, y - 0.965, z - 0.175))),
      teile: [{ f: kopfF, b: nr.kopf, k: 0.01 }, { f: ellipsoid([0, 0.925, 0.055], [0.128, 0.09, 0.105]), b: nr.kopf, k: 0.06 }, { f: ellipsoid([0, 0.965, 0.17], [0.022, 0.018, 0.02]), b: nr.kopf, k: 0.02 }, { f: ((e) => (x, y, z) => e(abs(x), y, z))(ellipsoid([0.17, 0.965, -0.01], [0.022, 0.04, 0.03])), b: nr.kopf, k: 0.02 }, { f: kegel([0, 0.76, 0], [0, 0.88, 0.0], 0.05, 0.05), b: nr.brust, k: 0.03 }] },
    { h: 0.0167, w: 0.012, farbe: '#f3c19c', grenzen: [[-0.4, 0.4], [0.4, 0.62], [-0.06, 0.1]],
      teile: [...seiten(nr, kegel([0.272, 0.565, 0.015], [0.306, 0.51, 0.022], 0.031, 0.036), 'hand', 0.02), ...seiten(nr, ellipsoid([0.318, 0.485, 0.026], [0.034, 0.045, 0.028], 0, 0.35), 'hand', 0.02), ...seiten(nr, kegel([0.297, 0.51, 0.045], [0.292, 0.482, 0.066], 0.014, 0.013), 'hand', 0.012)] },
    { h: 0.0198, faerben: (x, y, z, n) => mix(lin('#6b3d22'), lin('#4a2716'), stufe(0.5, -0.6, n[1]) ), grenzen: [[-0.26, 0.26], [0.84, 1.24], [-0.24, 0.23]], minus: ((e) => (x, y, z) => e(x, y, z))(ellipsoid([0, 0.93, 0.17], [0.142, 0.135, 0.13])), mk: 0.02,
      teile: [ellipsoid([0, 1.01, -0.022], [0.192, 0.175, 0.176]), ellipsoid([0, 0.93, -0.09], [0.165, 0.13, 0.11]), ellipsoid([0.07, 1.115, 0.115], [0.085, 0.05, 0.062], 0.5, -0.5), ellipsoid([-0.045, 1.118, 0.128], [0.1, 0.048, 0.055], 0.5, 0.3), ellipsoid([0.155, 1.05, 0.075], [0.05, 0.09, 0.06], 0.2), ellipsoid([-0.158, 1.045, 0.07], [0.05, 0.095, 0.06], 0.2), kegel([0.01, 1.16, -0.03], [0.055, 1.215, -0.045], 0.05, 0.012), kegel([-0.05, 1.15, -0.05], [-0.085, 1.205, -0.085], 0.045, 0.012), ellipsoid([0.15, 0.92, -0.07], [0.055, 0.075, 0.07]), ellipsoid([-0.15, 0.92, -0.07], [0.055, 0.075, 0.07]), ellipsoid([0, 0.875, -0.13], [0.1, 0.06, 0.06])].map((f) => ({ f, b: nr.kopf, k: 0.03 })) },
    { h: 0.0198, w: 0.025, faerben: (x, y) => (sin(y * 150 + abs(x) * 20) > 9 ? lin('#fff') : lin('#ea5b3a')), grenzen: [[-0.33, 0.33], [0.46, 0.84], [-0.15, 0.16]],
      teile: [{ f: kegel([0, 0.55, 0], [0, 0.62, 0], 0.122, 0.12), b: nr.ruecken, k: 0.02 }, { f: kegel([0, 0.62, 0], [0, 0.72, 0], 0.12, 0.1), b: nr.brust, k: 0.02 }, { f: ellipsoid([0, 0.785, 0], [0.072, 0.03, 0.07]), b: nr.brust, k: 0.03 }, ...seiten(nr, kegel([0.09, 0.735, 0], P.ellL, 0.062, 0.05), 'arm', 0.045), ...seiten(nr, kegel(P.ellL, [0.268, 0.572, 0.012], 0.05, 0.052), 'ell', 0.01)] },
    { h: 0.0198, w: 0.025, faerben: (x, y) => mix(lin('#3f7fb5'), lin('#2f6699'), stufe(0.5, 0.2, y)), grenzen: [[-0.2, 0.2], [0.12, 0.82], [-0.17, 0.18]],
      teile: [{ f: ellipsoid([0, 0.505, 0], [0.142, 0.105, 0.132]), b: nr.huefte, k: 0.02 }, ...seiten(nr, kegel([0.07, 0.46, 0], P.knieL, 0.083, 0.07), 'bein', 0.03), ...seiten(nr, kegel(P.knieL, [0.083, 0.185, 0.002], 0.07, 0.072), 'knie', 0.01),
        { f: (x, y, z) => smax(torso(x, y, z) - 0.013, max(abs(x) - 0.07 - (0.7 - y) * 0.12, y - 0.715, 0.5 - y, -z), 0.02), b: nr.brust, k: 0.02 },
        { f: ((k) => (x, y, z) => k(abs(x), y, z))(kegel([0.062, 0.7, 0.108], [0.075, 0.795, 0.045], 0.016, 0.016)), b: nr.brust, k: 0.015 }, { f: ((k) => (x, y, z) => k(abs(x), y, z))(kegel([0.075, 0.795, 0.045], [0.062, 0.78, -0.06], 0.016, 0.016)), b: nr.brust, k: 0.01 }, { f: ((k) => (x, y, z) => k(abs(x), y, z))(kegel([0.062, 0.78, -0.06], [0.05, 0.58, -0.12], 0.016, 0.018)), b: nr.brust, k: 0.01 }] },
    { h: 0.0182, w: 0.02, faerben: (x, y) => (y < 0.024 ? lin('#c98a1c') : lin('#ffc531')), grenzen: [[-0.19, 0.19], [-0.02, 0.27], [-0.12, 0.17]],
      teile: [...seiten(nr, kegel([0.084, 0.07, -0.005], [0.083, 0.2, 0.002], 0.062, 0.076), 'knie', 0.02), ...seiten(nr, (x, y, z) => smax(ellipsoid([0.087, 0.045, 0.03], [0.066, 0.068, 0.108])(x, y, z), 0.004 - y, 0.012), 'fuss', 0.035)] },
  ], 0.035);
  console.log('Kind', m.n); return { m };
}

export function affeBauen() {
  const nr = Object.fromEntries(AFFE_GELENKE.map((g, i) => [g[0], i])), P = Object.fromEntries(AFFE_GELENKE.map((g) => [g[0], g[2]]));
  const fell = lin('#8a5a34'), hell = lin('#f2cfa0'), dunkel = lin('#6e4425');
  const gesicht = (x, y, z) => { const a = hypot((abs(x) - 0.052) / 0.075, (y - 0.865) / 0.075), b = hypot(x / 0.105, (y - 0.785) / 0.07); return z > 0.05 ? stufe(1.1, 0.9, min(a, b)) : 0; };
  const m = figur(AFFE_GELENKE, [
    { h: 0.0175, w: 0.022, grenzen: [[-0.46, 0.46], [-0.03, 1.06], [-0.55, 0.24]],
      faerben: (x, y, z, n) => { let c = mix(fell, dunkel, stufe(0.3, -0.8, n[2])); if (y > 0.68) { c = mix(c, hell, gesicht(x, y, z)); const oh = hypot(abs(x) - 0.2, y - 0.84); if (n[2] > 0.3 && abs(x) > 0.17) c = mix(c, hell, stufe(0.045, 0.03, oh)); c = mix(c, lin('#ef8f78'), 0.5 * stufe(0.045, 0.01, hypot(abs(x) - 0.1, y - 0.8, z - 0.12))); } else if (y > 0.25 && n[2] > 0 && z > 0) c = mix(c, hell, stufe(1.05, 0.85, hypot(x / 0.085, (y - 0.46) / 0.15))); if (y < 0.05 || (abs(x) > 0.345 && y < 0.36)) c = hell; return c; },
      teile: [{ f: ellipsoid([0, 0.385, 0], [0.13, 0.13, 0.12]), b: nr.huefte, k: 0.05 }, { f: ellipsoid([0, 0.54, 0], [0.115, 0.13, 0.1]), b: nr.brust, k: 0.07 }, { f: kegel([0, 0.6, 0], [0, 0.76, 0.01], 0.062, 0.07), b: nr.kopf, k: 0.05 }, { f: ellipsoid([0, 0.85, 0.02], [0.17, 0.158, 0.15]), b: nr.kopf, k: 0.04 }, { f: ellipsoid([0, 0.79, 0.12], [0.105, 0.075, 0.07]), b: nr.kopf, k: 0.05 },
        { f: ((e) => (x, y, z) => e(abs(x), y, z))(ellipsoid([0.2, 0.84, 0.0], [0.062, 0.07, 0.025], 0, 0, -0.3)), b: nr.kopf, k: 0.02 }, { f: kegel([0, 0.985, 0.03], [0.02, 1.045, 0.05], 0.035, 0.01), b: nr.kopf, k: 0.03 },
        ...seiten(nr, kegel([0.085, 0.6, 0], P.ellL, 0.05, 0.04), 'arm', 0.04), ...seiten(nr, kegel(P.ellL, P.handL, 0.04, 0.036), 'ell', 0.01), ...seiten(nr, ellipsoid([0.395, 0.315, 0.03], [0.045, 0.056, 0.036], 0, 0.6), 'hand', 0.02),
        ...seiten(nr, kegel([0.07, 0.33, 0.01], P.knieL, 0.07, 0.05), 'bein', 0.04), ...seiten(nr, kegel(P.knieL, P.fussL, 0.05, 0.04), 'knie', 0.01), ...seiten(nr, ellipsoid([0.125, 0.032, 0.045], [0.05, 0.036, 0.085]), 'fuss', 0.025),
        { f: kegel(P.schwanz1, P.schwanz2, 0.034, 0.028), b: nr.schwanz1, k: 0.03 }, { f: kegel(P.schwanz2, P.schwanz3, 0.028, 0.026), b: nr.schwanz2, k: 0.008 }, { f: kegel(P.schwanz3, P.schwanz4, 0.026, 0.024), b: nr.schwanz3, k: 0.008 }, { f: kegel(P.schwanz4, [0, 0.66, -0.34], 0.024, 0.022), b: nr.schwanz4, k: 0.008 }] },
  ], 0.05);
  console.log('Affe', m.n); return { m };
}

function ente(gross) {
  const k = gross ? lin('#fbfaf4') : lin('#ffd84a'), k2 = gross ? lin('#d9e2e6') : lin('#f4b52e'), sch = lin('#f58a2c');
  const kopf = gross ? [0, 0.47, 0.2] : [0, 0.37, 0.15], kr = gross ? 0.105 : 0.135;
  const m = figur(null, [
    { h: 0.017, grenzen: [[-0.24, 0.24], [-0.03, 0.66], [-0.4, 0.36]], faerben: (x, y, z, n) => mix(k, k2, max(stufe(0.2, -0.8, n[1]), stufe(0.12, 0.17, abs(x)) * stufe(0.1, -0.1, z) * 0.8)),
      teile: [{ f: ellipsoid([0, 0.14, -0.03], [0.165, 0.14, 0.24], 0.1) , k: 0.05 }, { f: kegel([0, 0.18, -0.2], [0, 0.27, -0.33], 0.07, 0.02), k: 0.08 }, { f: kegel([0, 0.2, 0.12], kopf, gross ? 0.09 : 0.11, gross ? 0.06 : 0.09), k: 0.06 }, { f: kugel(kopf, kr), k: 0.03 }, { f: ((e) => (x, y, z) => e(abs(x), y, z))(ellipsoid([0.155, 0.17, -0.06], [0.035, 0.085, 0.16], 0.2)), k: 0.02 }] },
    { h: 0.012, grenzen: [[-0.1, 0.1], [kopf[1] - 0.12, kopf[1] + 0.08], [kopf[2] + 0.04, kopf[2] + 0.27]], faerben: () => sch, teile: [{ f: ellipsoid([0, kopf[1] - 0.02, kopf[2] + kr + 0.03], [0.055, 0.02, 0.075], -0.1), k: 0.01 }, { f: ellipsoid([0, kopf[1] - 0.035, kopf[2] + kr + 0.015], [0.045, 0.016, 0.055], 0.15), k: 0.01 }] },
    { h: 0.01, grenzen: [[-0.16, 0.16], [kopf[1] - 0.02, kopf[1] + 0.08], [kopf[2] + 0.02, kopf[2] + 0.16]], faerben: () => [0.012, 0.01, 0.015], glatt: 1, teile: [{ f: ((e) => (x, y, z) => e(abs(x), y, z))(ellipsoid([kr * 0.62, kopf[1] + 0.03, kopf[2] + kr * 0.68], [0.016, 0.022, 0.014])), k: 0.005 }] },
  ], 0.05);
  console.log(gross ? 'Ente' : 'Küken', m.n); return { m };
}
export default { kind: kindBauen, affe: affeBauen, ente: () => ente(true), kueken: () => ente(false) };
