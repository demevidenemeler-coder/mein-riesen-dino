// Werkbank: Tiere vom Bauernhof (npm run dev, dann labor5.html)
import * as THREE from 'three';
import { kuh, schwein, schaf, enten } from '../src/welt/hoftiere.js';
const c = document.getElementById('c'), r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }); r.setSize(1600, 1000, false); r.shadowMap.enabled = true; r.toneMapping = THREE.NeutralToneMapping;
const s = new THREE.Scene(); s.background = new THREE.Color('#a9dcf0'); s.add(new THREE.HemisphereLight('#d4efff', '#b4b57c', 1.75)); const l = new THREE.DirectionalLight('#fff0cf', 3.1); l.position.set(-4, 8, 6); l.castShadow = true; l.shadow.camera.left = -8; l.shadow.camera.right = 8; s.add(l);
const b = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8fd257' })); b.receiveShadow = true; s.add(b);
const reihe = (z, dreh, sing, dreck) => [kuh(), schwein(), schaf(), ...enten()].forEach((o, i) => { o.position.set([-3.4, -1.5, 0.2, 1.7, 2.7, 3.4, 4.1][i], 0, z); o.rotation.y = dreh; const u = o.userData; if (sing && u.maul) { u.maul.scale.set(1, 1, 1); u.kopf.rotation.x = -0.3; } u.dreck?.forEach((d) => { d.visible = dreck; }); s.add(o); });
reihe(1.6, 0.35, 0, 0); reihe(-2.2, -0.9, 1, 1);
const k = new THREE.PerspectiveCamera(30, 1.6, 0.1, 100); k.position.set(0.4, 4, 12.5); k.lookAt(0.3, 0.8, 0); r.render(s, k); window.fertig = true;
