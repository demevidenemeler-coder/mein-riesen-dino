import * as THREE from 'three';
import { std, tint } from './dinge.js';
import { gitter, netz as netz0 } from './riff.js';
import { weich } from '../mathe.js';
const C = (h) => new THREE.Color(h);
export const LAUB = std({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide, emissive: '#3f8a24', emissiveIntensity: 0.22 });
// ---- Blätter ----
/** Blatt: wächst nach oben und biegt sich nach +z */
export function blatt(L, W, biege, f, hell, { stiel = 0.22, wellig = 0.03, nu = 12 } = {}) { const a = C(f), b = C(hell), dk = a.clone().multiplyScalar(0.72), g = gitter(nu, 6, (u, w) => { const s = (w - 0.5) * 2, k = weich(stiel, stiel + 0.3, u) * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.55) / 0.45) ** 2.2)), B = Math.max(0.025 * L ** 0.5, W * k), o = (L / biege) * (1 - Math.cos(biege * u)) - 0.3 * B * Math.abs(s) + wellig * Math.sin(u * 19) * Math.abs(s) * k; return [s * B, (L / biege) * Math.sin(biege * u), o]; }); return tint(g, (o, x, y) => { const s = Math.abs(x) / W; o.copy(dk).lerp(a, weich(0, 0.5 * L, y)).lerp(b, s < 0.13 ? 0.75 : 0.22 * weich(0.3, 1, s)); }); }
export const stell = (g, kipp, dreh, x = 0, y = 0, z = 0) => g.rotateX(kipp).rotateY(dreh).translate(x, y, z);
export const laub = (l) => { const m = netz0(l, LAUB); m.receiveShadow = true; return m; };
