// Nur für die Entwicklung: Figuren einzeln ansehen
import * as THREE from 'three';
import { Dino } from '../src/dino/dino.js';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); document.body.append(r.domElement); r.setPixelRatio(1.25);
r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
const sc = new THREE.Scene(); sc.background = new THREE.Color('#bfe3ea');
const cam = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.05, 200);
sc.add(new THREE.HemisphereLight('#dff1ff', '#8fa86a', 1.7)); const so = new THREE.DirectionalLight('#fff0d2', 3); so.position.set(4, 7, 5); so.castShadow = true; so.shadow.mapSize.set(1024, 1024); Object.assign(so.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); so.shadow.normalBias = 0.03; so.shadow.radius = 4; sc.add(so);
const b = new THREE.Mesh(new THREE.CircleGeometry(30, 40), new THREE.MeshStandardMaterial({ color: '#8cc06a' })); b.rotation.x = -Math.PI / 2; b.receiveShadow = true; sc.add(b);
const d = new Dino(); sc.add(d.objekt); d.farbe('gruen', 'punkte'); const L = (window.L = { d, sc, cam, r, THREE });
L.sicht = (x, y, z, tx, ty, tz) => { cam.position.set(x, y, z); cam.lookAt(tx, ty, tz); };
L.lauf = (sek) => { for (let t = 0; t < sek; t += 1 / 60) d.update(1 / 60); L.bild(); };
L.bild = () => { b.scale.setScalar(Math.max(1, d.bau.s)); const s = d.bau.s * 2.2; Object.assign(so.shadow.camera, { left: -s * 1.6, right: s * 1.6, top: s * 1.6, bottom: -s * 1.6, far: 60 }); so.shadow.camera.updateProjectionMatrix(); so.position.set(4, 7, 5).multiplyScalar(Math.max(1, s / 2)).add(d.pos); so.target.position.copy(d.pos); so.target.updateMatrixWorld(); r.render(sc, cam); };
L.stelle = (g, haltung = 'steht', dist = 3.6, wi = 0.7, hoehe = 0.55) => { d.setzeGroesse(g); d.setzePosition(0, 0, 0); d.haltung(haltung, 30); L.lauf(1); const s = d.bau.s, H = d.hoehe(); cam.position.set(Math.sin(wi) * dist * H, H * hoehe + 0.1, Math.cos(wi) * dist * H); cam.lookAt(0, H * 0.45, 0); L.bild(); return [H, s]; };
L.stelle(0);
L.pose = (g, name, wi = 0.8, dist = 3.2, hoehe = 0.6) => { d.setzeGroesse(g); d.setzePosition(0, 0, 0); d.laeuft.length = 0; const H = d.steh * d.bau.s * 2; d.haltung(name, 30); for (let i = 0; i < 90; i++) d.update(1 / 60); cam.position.set(Math.sin(wi) * dist * H, H * hoehe + 0.1, Math.cos(wi) * dist * H); cam.lookAt(0, H * 0.4, 0); L.bild(); };

// Kontaktbogen: mehrere Ansichten nebeneinander
L.bogen = (liste, sp = 3) => { const z = Math.ceil(liste.length / sp), w = innerWidth / sp | 0, h = innerHeight / z | 0; const c = document.createElement('canvas'); c.width = innerWidth; c.height = innerHeight; c.style.cssText = 'position:fixed;inset:0;z-index:9'; document.querySelectorAll('canvas').forEach((q) => q !== r.domElement && q.remove()); const x = c.getContext('2d');
  r.setPixelRatio(1); r.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); liste.forEach((f, i) => { f(); r.render(sc, cam); x.drawImage(r.domElement, (i % sp) * w, (i / sp | 0) * h); }); document.body.append(c); };
L.kopf = (g, wi, mund = 0, lid = 0, froh = 0, hoehe = 0.05, dist = 5.2) => { d.setzeGroesse(g); d.setzePosition(0, 0, 0); d.haltung('steht', 30); d.laeuft.length = 0; d.blinz = 99; d.mundHalt = mund; for (let i = 0; i < 60; i++) d.update(1 / 60); const p = d.kopfWelt.clone(), k = d.bau.s * d.bau.ko; p.y += 0.12 * k; p.z += 0.3 * k; d.o[13] = lid; d.o[14] = froh; d._gesicht(0.3, d.o);
  cam.position.set(p.x + Math.sin(wi) * dist * k * 0.62, p.y + hoehe * dist * k, p.z + Math.cos(wi) * dist * k * 0.62); cam.lookAt(p); L.bild(); d.mundHalt = 0; };
L.gang = (g, t, wi = 1.5, v = 1, dreh = 0) => { d.setzeGroesse(g); d.setzePosition(0, 0, 0); d.haltung('steht', 30); d.v = v * d.bau.s; d.gierV = dreh; for (let i = 0; i < t * 60; i++) d.update(1 / 60); const H = d.steh * d.bau.s * 2; cam.position.set(d.pos.x + Math.sin(wi) * 3.4 * H, H * 0.6, d.pos.z + Math.cos(wi) * 3.4 * H); cam.lookAt(d.pos.x, H * 0.45, d.pos.z); L.bild(); d.v = 0; d.gierV = 0; };
import { Figur } from '../src/kind/figur.js';
const fig = { kind: new Figur('kind'), affe: new Figur('affe') }; L.fig = fig;
L.figur = (art, h, wi = 0.5, extra) => { d.objekt.visible = false; for (const k in fig) sc.remove(fig[k].objekt); const f = fig[art]; sc.add(f.objekt); f.haltung(h, 99); f.reden = 0; f.gehen = 0; extra?.(f); for (let i = 0; i < 40; i++) f.update(1 / 60); d.bau.s = 0.4; cam.position.set(Math.sin(wi) * 2.9, 1.0, Math.cos(wi) * 2.9); cam.lookAt(0, 0.6, 0); L.bild(); };
