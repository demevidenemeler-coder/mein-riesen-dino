import * as THREE from 'three';
/** schillernde Seifenblasen: ein Netz für alle */
export class Blasen {
  constructor(szene, n = 18, kraft = 1, fein = 24) {
    this.l = Array.from({ length: n }, () => ({ an: false, p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0, t: 0, d: 6, f: Math.random() * 6 })); this.o = new THREE.Object3D(); this.u = { t: { value: 0 }, kr: { value: kraft } };
    this.m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, fein, (fein * 2) / 3), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'varying vec3 vN,vV; varying float vH; void main(){ vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.0); vN=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal); vV=normalize(-p.xyz); vH=position.y+instanceMatrix[3].x; gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform float t,kr; varying vec3 vN,vV; varying float vH; void main(){ float f=1.0-max(dot(normalize(vN),normalize(vV)),0.0); vec3 c=0.62+0.38*cos(6.2832*(f*1.3+vH*0.35+t*0.12+vec3(0.0,0.33,0.67))); vec3 h=normalize(vec3(-0.5,0.65,0.6)); float g=smoothstep(0.93,0.98,dot(normalize(vN),h)); gl_FragColor=vec4(mix(c,vec3(1.0),max(g,0.25/kr)),min(1.0,(0.13+0.75*pow(f,2.2/kr))*kr+0.85*g));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }), n); this.m.frustumCulled = false; this.m.renderOrder = 4; this.m.visible = false; szene.add(this.m);
  }
  neu(p, v, r, viele = false) { const q = this.l.find((x) => !x.an); if (!q) return; q.an = true; q.viele = viele; q.p.copy(p); q.v.copy(v); q.r = r; q.t = 0; q.d = 5 + Math.random() * 3; }
  get zahl() { let n = 0; for (const q of this.l) if (q.an) n++; return n; }
  weg() { for (const q of this.l) q.an = false; this.m.visible = false; }
  update(dt, auf, platzt) {
    this.u.t.value += dt; let da = false; this.l.forEach((q, i) => { const o = this.o; if (q.an) { da = true; q.t += dt; const z = Math.exp(-1.3 * dt); q.v.x = q.v.x * z + Math.sin(q.t * 1.7 + q.f) * 0.5 * q.r * dt; q.v.z *= z; q.v.y = auf + (q.v.y - auf) * z; q.p.addScaledVector(q.v, dt); if (q.t > q.d) { q.an = false; platzt?.(q); } } const s = q.an ? q.r * Math.min(1, q.t * 3.5) : 0, w = 0.06 * Math.sin(q.t * 6 + q.f); o.position.copy(q.p); o.scale.set(Math.max(1e-4, s * (1 + w)), Math.max(1e-4, s * (1 - w)), Math.max(1e-4, s * (1 + w))); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); }); this.m.visible = da; this.m.instanceMatrix.needsUpdate = true;
  }
}
