import * as THREE from 'three';
import { naehern, zufall } from '../mathe.js';
import { hoehe } from './gelaende.js';
/** Kamera als weich nachgeführtes Stativ: Blickpunkt, Abstand, Höhe, Richtung */
export class Kamera {
  constructor() { this.c = new THREE.PerspectiveCamera(34, 1.6, 0.1, 900); this.ziel = new THREE.Vector3(0, 0.7, 0); this.ab = 5; this.hoch = 0.32; this.gier = 0.25; this.p = { z: new THREE.Vector3(0, 0.7, 0), ab: 5, hoch: 0.32, gier: 0.25, fov: 34 }; this.fov = 34; this.tempo = 2.4; this.beben = 0; this.t = 0; }
  soll({ x, y, z, ab, hoch, gier, fov = 34, tempo = 2.4 }) { this.ziel.set(x, y, z); this.ab = ab; this.hoch = hoch; this.gier = gier; this.fov = fov; this.tempo = tempo; }
  sofort() { const p = this.p; p.z.copy(this.ziel); p.ab = this.ab; p.hoch = this.hoch; p.gier = this.gier; p.fov = this.fov; }
  schuettel(s) { this.beben = Math.min(1.2, this.beben + s); }
  update(dt) {
    const p = this.p, k = this.tempo; this.t += dt; p.z.x = naehern(p.z.x, this.ziel.x, k, dt); p.z.y = naehern(p.z.y, this.ziel.y, k, dt); p.z.z = naehern(p.z.z, this.ziel.z, k, dt);
    p.ab = naehern(p.ab, this.ab, k, dt); p.hoch = naehern(p.hoch, this.hoch, k, dt); let dg = this.gier - p.gier; while (dg > Math.PI) dg -= 6.28318; while (dg < -Math.PI) dg += 6.28318; p.gier += dg * (1 - Math.exp(-k * dt)); p.fov = naehern(p.fov, this.fov, k, dt);
    const g = p.gier + Math.sin(this.t * 0.17) * 0.035, h = p.hoch + Math.sin(this.t * 0.23) * 0.01, c = Math.cos(h); this.c.position.set(p.z.x + Math.sin(g) * c * p.ab, p.z.y + Math.sin(h) * p.ab, p.z.z + Math.cos(g) * c * p.ab);
    const b = (this.boden ?? hoehe)(this.c.position.x, this.c.position.z) + 0.05 * p.ab + 0.25; if (this.c.position.y < b) this.c.position.y = b;
    this.c.lookAt(p.z); this.beben = naehern(this.beben, 0, 5.5, dt); if (this.beben > 0.002) { const s = this.beben * p.ab * 0.0065; this.c.position.y += Math.sin(this.t * 47) * s; this.c.position.x += Math.sin(this.t * 39) * s * 0.5; this.c.rotation.z += Math.sin(this.t * 43) * this.beben * 0.004; }
    if (Math.abs(this.c.fov - p.fov) > 0.01) this.c.fov = p.fov; this.c.near = Math.max(0.08, p.ab * 0.03); this.c.updateProjectionMatrix();
  }
}
