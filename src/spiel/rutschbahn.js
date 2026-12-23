import * as THREE from 'three';
const N = ['hals4', 'hals3', 'hals2', 'hals1', 'brust', 'ruecken', 'huefte', 'schwanz1', 'schwanz3', 'schwanz6'], RAD = [0.2, 0.22, 0.26, 0.36, 0.44, 0.48, 0.48, 0.32, 0.2, 0.12], m = Array.from({ length: 10 }, () => new THREE.Vector3());
/** Mittellinie eines Dinos von der Stirn (0, 1) über Hals (2–5), Rumpf (6–8) bis zur Schwanzspitze (11), auf die Rückenseite geschoben. seit: im Rumpf seitlich am Reiter vorbei */
export function rutschbahn(d, l, seit = 0) {
  const s = d.bau.s, vx = Math.sin(d.gier), vz = Math.cos(d.gier); d.kopfHalter.localToWorld(l[0].set(0, 0.5, 0.15)); d.kopfHalter.localToWorld(l[1].set(0, 0.42, -0.2)); N.forEach((n, i) => d.g(n).getWorldPosition(l[i + 2]));
  for (let i = 0; i < 10; i++) { const a = l[Math.max(2, i + 1)], b = l[Math.min(11, i + 3)], tl = (b.x - a.x) * vx + (b.z - a.z) * vz, ty = b.y - a.y, q = Math.hypot(tl, ty) || 1; let nl = ty / q, ny = -tl / q; m[i].set(nl * vx, ny, nl * vz); }
  for (let i = 0; i < 10; i++) l[i + 2].addScaledVector(m[i], RAD[i] * s); if (seit) for (const i of [6, 7, 8]) { const k = i === 7 ? 1 : 0.7; l[i].x += vz * seit * s * k; l[i].z -= vx * seit * s * k; l[i].y -= 0.07 * s * k; } return l;
}
