import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TONNEN, MUELL, WUERFEL, EINSTELLUNGEN } from './config.js';
import { faceTexture, faceCanvas, woodTexture, preloadImages, setLabels, setFaceStyle } from './textures.js';
import { Sound } from './sound.js';
import { createGizmo } from './gizmo.js';

// ------------------------------------------------------------
// Einstellungen (werden im Browser gespeichert)
// ------------------------------------------------------------
const STORE = 'muellwuerfel-einstellungen';
const settings = { ...EINSTELLUNGEN };
try { Object.assign(settings, JSON.parse(localStorage.getItem(STORE) || '{}')); } catch { /* egal */ }
const saveSettings = () => { try { localStorage.setItem(STORE, JSON.stringify(settings)); } catch { /* egal */ } };

// ------------------------------------------------------------
// Maße
// ------------------------------------------------------------
const PITCH = 1.14;               // Abstand der Fächer
const TRAY_TOP = 0.08;            // Oberkante des Bodens in der Fassung
const CUBE_Y = TRAY_TOP + 0.502;  // Würfelmitte, wenn er im Fach liegt
const HOLD_SCALE = 0.9;

// Seiten der BoxGeometry: 0:+X rechts, 1:-X links, 2:+Y oben, 3:-Y unten, 4:+Z vorne, 5:-Z hinten
const FACE_NORMALS = [
  new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0),
  new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -1, 0),
  new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1),
];
const TONNEN_FACE = 2;
const MUELL_FACES = [0, 1, 3, 4, 5]; // Reihenfolge wie in config.js

// alle 24 "geraden" Lagen eines Würfels
const ORIENTS = [];
for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(a * Math.PI / 2, b * Math.PI / 2, c * Math.PI / 2));
  if (!ORIENTS.some((o) => Math.abs(o.dot(q)) > 0.999)) ORIENTS.push(q);
}
function snapQuat(q) {
  let best = ORIENTS[0], bd = -1;
  for (const o of ORIENTS) { const d = Math.abs(o.dot(q)); if (d > bd) { bd = d; best = o; } }
  return best.clone();
}
function upFace(q) {
  let bi = 0, by = -2;
  const v = new THREE.Vector3();
  FACE_NORMALS.forEach((n, i) => { v.copy(n).applyQuaternion(q); if (v.y > by) { by = v.y; bi = i; } });
  return bi;
}
// Richtung, in die bei jeder Seite das Bild "oben" hat (lokal)
const TEX_UP = [
  new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, 0),
  new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 0, 1),
  new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, 0),
];
// Würfel so um die senkrechte Achse drehen, dass das obere Bild vom Betrachter aus lesbar ist
function readable(face) {
  const F = new THREE.Vector3();
  camera.getWorldDirection(F);
  F.y = 0; F.normalize();
  let best = null, bd = -2;
  for (const o of ORIENTS) {
    if (upFace(o) !== face) continue;
    const d = TEX_UP[face].clone().applyQuaternion(o).dot(F);
    if (d > bd) { bd = d; best = o; }
  }
  return best.clone();
}
function slotPos(s, lift = 0) {
  const r = Math.floor(s / 3), c = s % 3;
  return new THREE.Vector3((c - 1) * PITCH, CUBE_Y + lift, (r - 1) * PITCH);
}

// ------------------------------------------------------------
// Grundgerüst: Renderer, Kamera, Licht
// ------------------------------------------------------------
const app = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(app.clientWidth, app.clientHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
app.appendChild(renderer.domElement);
const canvas = renderer.domElement;

const labelRenderer = new CSS2DRenderer();
labelRenderer.domElement.className = 'labels';
app.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, app.clientWidth / app.clientHeight, 0.1, 100);

const hemi = new THREE.HemisphereLight(0xffffff, 0xc9a77c, 1.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff4e0, 2.1);
sun.position.set(-3.5, 9, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 25 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
scene.add(sun);

// ------------------------------------------------------------
// Tisch und Holzfassung
// ------------------------------------------------------------
const table = new THREE.Mesh(
  new THREE.CircleGeometry(14, 64),
  new THREE.MeshStandardMaterial({ map: woodTexture({ base: '#d8bf98', seed: 11, lines: 90, dark: 0.1 }, [5, 5]), roughness: 0.9 }),
);
table.rotation.x = -Math.PI / 2;
table.position.y = -0.1;
table.receiveShadow = true;
scene.add(table);

const plyMat = new THREE.MeshStandardMaterial({ map: woodTexture({ base: '#ecdcbe', seed: 5 }), roughness: 0.85 });
const plyMat2 = new THREE.MeshStandardMaterial({ map: woodTexture({ base: '#f2e5cb', seed: 9 }), roughness: 0.85 });
// Planungsansicht: flache Flächen mit Konturlinien (wie eine technische Zeichnung)
// halb durchsichtig, damit man durch Bodenplatte und Fassung hindurch den Aufbau sieht
const sketchMat = new THREE.MeshBasicMaterial({ color: '#9db8d6', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
const sketchMat2 = new THREE.MeshBasicMaterial({ color: '#b9cde3', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
const lineMat = new THREE.LineBasicMaterial({ color: '#2f5d8c' });
const boardParts = [];
const sketchLines = [];
function box(w, h, d, mat, x, y, z) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), lineMat);
  edges.visible = false;
  m.add(edges);
  sketchLines.push(edges);
  boardParts.push({ mesh: m, wood: mat, sketch: mat === plyMat ? sketchMat : sketchMat2 });
  scene.add(m);
  return m;
}
const INNER = PITCH * 3;
const RIM = 0.07;
box(4.6, 0.1, 4.6, plyMat, 0, -0.05, 0);                               // Grundplatte
box(INNER + RIM * 2, 0.08, INNER + RIM * 2, plyMat2, 0, 0.04, 0);       // Boden der Fassung
const rimH = 0.22, rimY = TRAY_TOP + rimH / 2;
const half = INNER / 2 + RIM / 2;
box(INNER + RIM * 2, rimH, RIM, plyMat2, 0, rimY, -half);
box(INNER + RIM * 2, rimH, RIM, plyMat2, 0, rimY, half);
box(RIM, rimH, INNER, plyMat2, -half, rimY, 0);
box(RIM, rimH, INNER, plyMat2, half, rimY, 0);
for (const k of [-0.5, 0.5]) {                                          // Trennstege
  box(INNER, 0.14, 0.04, plyMat2, 0, TRAY_TOP + 0.07, k * PITCH);
  box(0.04, 0.14, INNER, plyMat2, k * PITCH, TRAY_TOP + 0.07, 0);
}

// Beschriftung der Fächer (nur Planungsansicht): Spalten A–C, Reihen 1–3
const planLabels = [];
function addLabel(text, x, y, z, cls = '') {
  const el = document.createElement('div');
  el.className = 'lbl ' + cls;
  el.textContent = text;
  const o = new CSS2DObject(el);
  o.position.set(x, y, z);
  o.visible = false;
  scene.add(o);
  planLabels.push(o);
}
const slotName = (s) => 'ABC'[s % 3] + (Math.floor(s / 3) + 1);
for (let i = 0; i < 3; i++) {
  addLabel('ABC'[i], (i - 1) * PITCH, 0, 2.6);
  addLabel(String(i + 1), -2.6, 0, (i - 1) * PITCH);
}

// Sensoren (sichtbar, wenn ein Fach leer ist) und Markierung zum Ablegen
const slotPlanes = [];
const underSensors = [];
for (let s = 0; s < 9; s++) {
  const p = slotPos(s);
  const sensor = new THREE.Mesh(new THREE.CircleGeometry(0.1, 32), new THREE.MeshStandardMaterial({ color: '#8a8f94', metalness: 0.6, roughness: 0.4 }));
  sensor.rotation.x = -Math.PI / 2;
  sensor.position.set(p.x, TRAY_TOP + 0.002, p.z);
  scene.add(sensor);
  // Sensor unter der Bodenplatte (von unten sichtbar, nur Planung)
  const under = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.14, 32), new THREE.MeshBasicMaterial({ color: '#2f5d8c', side: THREE.DoubleSide }));
  under.rotation.x = Math.PI / 2;
  under.position.set(p.x, -0.102, p.z);
  under.visible = false;
  scene.add(under);
  underSensors.push(under);
  // Sensor-Platine unter der Bodenplatte (Skizze)
  const chip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.16), new THREE.MeshBasicMaterial({ color: '#2f5d8c' }));
  chip.position.set(p.x, -0.13, p.z);
  chip.visible = false;
  scene.add(chip);
  underSensors.push(chip);
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.06, 1.06),
    new THREE.MeshBasicMaterial({ color: '#43c463', transparent: true, opacity: 0, depthWrite: false }),
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(p.x, TRAY_TOP + 0.004, p.z);
  plane.userData.slot = s;
  scene.add(plane);
  slotPlanes.push(plane);
}

// ------------------------------------------------------------
// LEDs: je 3 auf jeder Seite (links/rechts = Reihen, vorne/hinten = Spalten)
// ------------------------------------------------------------
function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.2, 'rgba(255,255,255,.7)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const glowTex = glowTexture();
const leds = [];
const ledGroup = new THREE.Group();
scene.add(ledGroup);
const holderGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.02, 24);
const holderMat = new THREE.MeshStandardMaterial({ color: '#b9b9b9', metalness: 0.5, roughness: 0.4 });
const bulbGeo = new THREE.SphereGeometry(0.055, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2);
function addLed(x, z, kind, idx, perim) {
  const holder = new THREE.Mesh(holderGeo, holderMat);
  holder.position.set(x, 0.01, z);
  ledGroup.add(holder);
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#6b5a48', emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.3 });
  const bulb = new THREE.Mesh(bulbGeo, bulbMat);
  bulb.position.set(x, 0.02, z);
  ledGroup.add(bulb);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0,
  }));
  sprite.position.set(x, 0.07, z);
  sprite.scale.setScalar(0.75);
  ledGroup.add(sprite);
  leds.push({ kind, idx, perim, bulbMat, sprite, level: 0, target: 0 });
}
// LEDs gleichmäßig auf alle vier Seiten verteilen.
// links/rechts gehören zu den Reihen, vorne/hinten zu den Spalten (für den Modus "pro Reihe/Spalte").
const LED_D = 2.08;
function buildLeds() {
  for (const o of [...ledGroup.children]) { ledGroup.remove(o); o.material?.dispose?.(); }
  leds.length = 0;
  const n = Math.max(1, Math.min(8, settings.ledProSeite | 0));
  const L = PITCH * 3;
  const pos = (j) => ((j + 0.5) / n) * L - L / 2;          // von links/hinten nach rechts/vorne
  const third = (v) => Math.min(2, Math.max(0, Math.floor((v + L / 2) / PITCH)));
  let p = 0;
  // im Uhrzeigersinn (von oben gesehen), damit das Lauflicht rundherum läuft
  for (let j = 0; j < n; j++) addLed(pos(j), -LED_D, 'spalte', third(pos(j)), p++);          // hinten
  for (let j = 0; j < n; j++) addLed(LED_D, pos(j), 'reihe', third(pos(j)), p++);            // rechts
  for (let j = n - 1; j >= 0; j--) addLed(pos(j), LED_D, 'spalte', third(pos(j)), p++);      // vorne
  for (let j = n - 1; j >= 0; j--) addLed(-LED_D, pos(j), 'reihe', third(pos(j)), p++);      // links
}
buildLeds();

// ------------------------------------------------------------
// Würfel
// ------------------------------------------------------------
const cubeGeoRound = new RoundedBoxGeometry(1, 1, 1, 4, 0.05);
const cubeGeoPlain = new THREE.BoxGeometry(1, 1, 1);
const cubeGeo = settings.wuerfelStil === 'einfach' ? cubeGeoPlain : cubeGeoRound;
const cubes = [];
const slots = new Array(9).fill(null);
const magnets = [];
const magnetMat = new THREE.MeshBasicMaterial({ color: '#d33c3c', side: THREE.DoubleSide });
const cubeMats = [];
// Würfelstil: in der Demo immer Holzoptik, in der Planung wie eingestellt
let currentStyle = null;
function applyCubeStyle() {
  const st = view === 'demo' ? 'holz' : settings.wuerfelStil;
  if (st === currentStyle) return;
  currentStyle = st;
  const geo = st === 'einfach' ? cubeGeoPlain : cubeGeoRound;
  cubes.forEach((c) => (c.mesh.geometry = geo));
  setFaceStyle(st).then(() => renderNet());
}
// Röntgen-Ansicht: Würfel durchsichtig, damit Magnete und Sensoren sichtbar werden
function applyXray() {
  const on = view === 'plan' && settings.durchsichtig;
  for (const m of cubeMats) {
    m.transparent = on;
    m.opacity = on ? 0.28 : 1;
    m.depthWrite = !on;
    m.needsUpdate = true;
  }
}

WUERFEL.forEach((def, i) => {
  const faces = new Array(6);
  faces[TONNEN_FACE] = { kind: 'tonne', id: def.tonne };
  def.muell.forEach((id, k) => { faces[MUELL_FACES[k]] = { kind: 'muell', id }; });
  const passend = faces.map((f, fi) => (f.kind === 'muell' && MUELL[f.id]?.tonne === def.tonne ? fi : -1)).filter((x) => x >= 0);
  if (passend.length !== 1) console.warn(`Würfel ${i + 1}: es sollte genau 1 passendes Motiv geben, gefunden: ${passend.length}`);
  const mats = faces.map((f) => new THREE.MeshStandardMaterial({ map: faceTexture(f.kind, f.id, renderer), roughness: 0.78 }));
  mats.forEach((m) => cubeMats.push(m));
  const mesh = new THREE.Mesh(cubeGeo, mats);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.position.copy(slotPos(i));
  scene.add(mesh);
  const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.002, 1.002, 1.002)), new THREE.LineBasicMaterial({ color: '#2f5d8c' }));
  outline.visible = false;
  mesh.add(outline);
  sketchLines.push(outline);
  // Magnet sitzt gegenüber der richtigen Seite (nur in der Planungsansicht sichtbar)
  const magnetFace = passend[0] ^ 1;
  const magnet = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.11, 32), magnetMat);
  const n = FACE_NORMALS[magnetFace];
  magnet.position.copy(n).multiplyScalar(0.503);
  magnet.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
  magnet.visible = false;
  mesh.add(magnet);
  magnets.push(magnet);
  const cube = { index: i, def, faces, correctFace: passend[0], magnetFace, mesh, outline, slot: i, q: new THREE.Quaternion(), path: [], lift: 0, scale: 1 };
  mesh.userData.cube = cube;
  cubes.push(cube);
  slots[i] = cube;
});

function faceName(cube, f) {
  const face = cube.faces[f];
  return face.kind === 'tonne' ? `Tonne „${TONNEN[face.id].name}“` : MUELL[face.id].name;
}
const isCorrect = (c) => c && c.slot !== null && upFace(c.q) === c.correctFace;

// ------------------------------------------------------------
// Kamera-Steuerung
// ------------------------------------------------------------
let held = null;          // { cube, from }
let hoverCube = null;
let hoverSlot = null;
let pointer = null;       // aktuelle Zieh-Geste

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function hitTest(e, objects) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  return raycaster.intersectObjects(objects, false)[0] || null;
}

// eigene Listener VOR OrbitControls registrieren, damit wir sie bei Bedarf sperren können
canvas.addEventListener('pointerdown', onDown);
canvas.addEventListener('pointermove', onMove);
canvas.addEventListener('pointerup', onUp);
canvas.addEventListener('pointercancel', onUp);
canvas.addEventListener('pointerleave', () => { if (!pointer) { hoverCube = null; hoverSlot = null; } });

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 4.5;
controls.maxDistance = 15;
controls.maxPolarAngle = 1.32;
controls.target.set(0, 0.2, 0.25);
camera.position.set(0, 7.0, 6.2);
controls.update();

function fitCamera() {
  // auf schmalen Bildschirmen (Handy hochkant) weiter weg
  const aspect = app.clientWidth / app.clientHeight;
  const dist = Math.min(15, aspect < 0.85 ? 9.2 * Math.pow(0.85 / aspect, 0.85) : 9.2);
  const dir = camera.position.clone().sub(controls.target).normalize();
  camera.position.copy(controls.target).addScaledVector(dir, dist);
}
fitCamera();

// Kamera-Voreinstellungen (Planung) – Richtung vom Modell zur Kamera
let camGoal = null;   // { dir, dist }
const CAM_PRESETS = {
  persp: new THREE.Vector3(0, 7.0, 6.2),
  top: new THREE.Vector3(0, 1, 0.001),
  bottom: new THREE.Vector3(0, -1, 0.001),
  front: new THREE.Vector3(0, 0, 1),
  back: new THREE.Vector3(0, 0, -1),
  right: new THREE.Vector3(1, 0, 0),
  left: new THREE.Vector3(-1, 0, 0),
};
function camDistance() {
  const aspect = app.clientWidth / app.clientHeight;
  return Math.min(15, aspect < 0.85 ? 9.4 * Math.pow(0.85 / aspect, 0.85) : 9.4);
}
function setCamPreset(name) {
  if (name === 'persp') controls.target.set(0, 0.2, 0.25); else controls.target.set(0, 0.3, 0);
  camGoal = { dir: CAM_PRESETS[name].clone().normalize(), dist: camDistance() };
  document.querySelectorAll('[data-cam]').forEach((b) => b.classList.toggle('on', b.dataset.cam === name));
}
controls.addEventListener('start', () => {
  camGoal = null;
  document.querySelectorAll('[data-cam]').forEach((b) => b.classList.remove('on'));
});

function onDown(e) {
  pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: 0, rotating: false };
  if (held && hitTest(e, [held.cube.mesh])) {
    pointer.rotating = true;
    controls.enabled = false;
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
  }
}

const _right = new THREE.Vector3();
const _q = new THREE.Quaternion();
function onMove(e) {
  if (pointer && pointer.id === e.pointerId) {
    const dx = e.clientX - pointer.lx, dy = e.clientY - pointer.ly;
    pointer.lx = e.clientX; pointer.ly = e.clientY;
    pointer.moved += Math.abs(dx) + Math.abs(dy);
    if (pointer.rotating) {
      const m = held.cube.mesh;
      _right.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
      m.quaternion.premultiply(_q.setFromAxisAngle(FACE_NORMALS[2], dx * 0.012));
      m.quaternion.premultiply(_q.setFromAxisAngle(_right, dy * 0.012));
      held.cube.q.copy(m.quaternion);
      return;
    }
    if (pointer.moved > 6) return; // Kamera wird gedreht
  }
  updateHover(e);
}

function onUp(e) {
  if (!pointer || pointer.id !== e.pointerId) return;
  const p = pointer;
  pointer = null;
  if (p.rotating) {
    controls.enabled = true;
    if (held) {
      held.cube.q = snapQuat(held.cube.q);
      if (p.moved > 4) Sound.turn();
    }
    canvas.style.cursor = 'grab';
    return;
  }
  if (p.moved <= 6 && e.type === 'pointerup') handleClick(e);
}

function updateHover(e) {
  hoverCube = null; hoverSlot = null;
  let cursor = 'default';
  if (!held) {
    const hit = hitTest(e, cubes.filter((c) => c.slot !== null).map((c) => c.mesh));
    if (hit) { hoverCube = hit.object.userData.cube; cursor = 'pointer'; }
  } else {
    const targets = [held.cube.mesh, ...cubes.filter((c) => c.slot !== null).map((c) => c.mesh), ...slotPlanes.filter((p) => !slots[p.userData.slot])];
    const hit = hitTest(e, targets);
    if (hit) {
      if (hit.object === held.cube.mesh) cursor = 'grab';
      else {
        hoverSlot = hit.object.userData.cube ? hit.object.userData.cube.slot : hit.object.userData.slot;
        cursor = 'pointer';
      }
    }
  }
  canvas.style.cursor = cursor;
}

function handleClick(e) {
  if (!held) {
    const hit = hitTest(e, cubes.filter((c) => c.slot !== null).map((c) => c.mesh));
    if (hit) pickUp(hit.object.userData.cube);
    return;
  }
  const targets = [held.cube.mesh, ...cubes.filter((c) => c.slot !== null).map((c) => c.mesh), ...slotPlanes.filter((p) => !slots[p.userData.slot])];
  const hit = hitTest(e, targets);
  if (!hit || hit.object === held.cube.mesh) return;
  if (hit.object.userData.cube) swapWith(hit.object.userData.cube);
  else placeHeld(hit.object.userData.slot);
  hoverSlot = null;
}

// ------------------------------------------------------------
// Aktionen
// ------------------------------------------------------------
function pickUp(c) {
  if (held) placeHeld(held.from);
  held = { cube: c, from: c.slot };
  selectCube(c);
  slots[c.slot] = null;
  c.path = [slotPos(c.slot, 1.3)];
  c.slot = null;
  hoverCube = null;
  Sound.pick();
  ui.hold.classList.remove('hidden');
  ui.hint.classList.add('hidden');
  evaluate();
}

function placeHeld(s) {
  if (!held) return;
  const c = held.cube;
  c.q = readable(upFace(snapQuat(c.q)));
  c.slot = s;
  slots[s] = c;
  c.path = [slotPos(s, 1.0)];
  held = null;
  ui.hold.classList.add('hidden');
  ui.hint.classList.remove('hidden');
  setTimeout(() => Sound.place(), 250);
  evaluate(450);
}

function swapWith(other) {
  const s1 = other.slot, s0 = held.from;
  other.slot = s0;
  slots[s0] = other;
  other.path = [slotPos(s1, 1.2), slotPos(s0, 1.2)];
  placeHeld(s1);
}

function rotateHeld(kind) {
  if (!held) return;
  const F = new THREE.Vector3();
  camera.getWorldDirection(F);
  F.y = 0; F.normalize();
  const R = F.clone().cross(FACE_NORMALS[2]);
  const snapAxis = (v) => {
    const a = [Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)];
    const i = a.indexOf(Math.max(...a));
    const out = new THREE.Vector3();
    out.setComponent(i, Math.sign(v.getComponent(i)));
    return out;
  };
  const table = {
    up: [snapAxis(R), -1], down: [snapAxis(R), 1],
    right: [snapAxis(F), 1], left: [snapAxis(F), -1],
    spinL: [FACE_NORMALS[2], 1], spinR: [FACE_NORMALS[2], -1],
  };
  const [axis, sign] = table[kind];
  const c = held.cube;
  c.q = snapQuat(new THREE.Quaternion().setFromAxisAngle(axis, sign * Math.PI / 2).multiply(snapQuat(c.q)));
  Sound.turn();
}

function arrange(slotFn, quatFn) {
  if (held) placeHeld(held.from);
  const old = cubes.map((c) => c.slot);
  cubes.forEach((c, i) => {
    const s = slotFn(c, i);
    c.q = quatFn(c);
    if (s !== old[i]) c.path = [slotPos(old[i], 1.2 + Math.random() * 0.3), slotPos(s, 1.2 + Math.random() * 0.3)];
    else c.path = [slotPos(s, 0.6)];
    c.slot = s;
    slots[s] = c;
  });
  Sound.pick();
  evaluate(700);
}

function shuffle() {
  const perm = [...Array(9).keys()].sort(() => Math.random() - 0.5);
  arrange((c, i) => perm[i], (c) => {
    const faces = [0, 1, 2, 3, 4, 5].filter((f) => f !== c.correctFace);
    return readable(faces[Math.floor(Math.random() * faces.length)]);
  });
}
const resetAll = () => arrange((c, i) => i, () => readable(TONNEN_FACE));
const solve = () => arrange((c) => c.slot, (c) => readable(c.correctFace));

// ------------------------------------------------------------
// Auswertung – entspricht den Magnet-Sensoren unter den Fächern
// ------------------------------------------------------------
let wasSolved = false;
let solved = false;
let evalTimer = null;
function evaluate(delay = 0) {
  clearTimeout(evalTimer);
  evalTimer = setTimeout(() => {
    const ok = slots.map((c) => isCorrect(c));
    solved = ok.every(Boolean);
    for (const led of leds) {
      if (settings.ledModus === 'reihen') {
        const idxs = led.kind === 'reihe' ? [0, 1, 2].map((k) => led.idx * 3 + k) : [0, 1, 2].map((k) => k * 3 + led.idx);
        led.target = idxs.every((s) => ok[s]) ? 1 : 0;
      } else {
        led.target = solved ? 1 : 0;
      }
    }
    const n = ok.filter(Boolean).length;
    ui.counter.textContent = `${n} von 9 richtig`;
    ui.counter.classList.toggle('hidden', !settings.zaehler);
    renderTable(ok);
    ui.planStatus.textContent = solved ? 'Alle 9 Würfel richtig – LEDs leuchten.' : `${n} von 9 Würfeln richtig.`;
    ui.planStatus.classList.toggle('ok', solved);
    if (solved && !wasSolved && view === 'demo') celebrate();
    if (!solved) ui.success.classList.add('hidden');
    wasSolved = solved;
  }, delay);
}

function celebrate() {
  Sound.success();
  ui.success.classList.remove('hidden');
  const colors = Object.values(TONNEN).map((t) => t.farbe).concat(['#e53935', '#66bb6a', '#ffcf40']);
  for (let i = 0; i < 90; i++) {
    const d = document.createElement('div');
    d.className = 'confetti';
    d.style.left = Math.random() * 100 + 'vw';
    d.style.background = colors[i % colors.length];
    d.style.animationDuration = 2 + Math.random() * 2.5 + 's';
    d.style.animationDelay = Math.random() * 0.6 + 's';
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 5500);
  }
  setTimeout(() => ui.success.classList.add('hidden'), 4000);
}

// ------------------------------------------------------------
// Oberfläche
// ------------------------------------------------------------
const $ = (id) => document.getElementById(id);
const ui = {
  hold: $('hold'), holdTop: $('hold-top'), hint: $('hint'), counter: $('counter'),
  success: $('success'), settings: $('settings'), help: $('help'),
  table: $('cube-table'), net: $('net'), netTitle: $('net-title'), planStatus: $('plan-status'),
};
const ACTIONS = { shuffle, reset: resetAll, solve };
document.querySelectorAll('[data-action]').forEach((b) => (b.onclick = () => ACTIONS[b.dataset.action]()));
$('btn-back').onclick = () => held && placeHeld(held.from);
$('btn-help').onclick = () => ui.help.classList.remove('hidden');
$('btn-start').onclick = () => ui.help.classList.add('hidden');
$('btn-settings').onclick = () => ui.settings.classList.toggle('hidden');
document.querySelectorAll('[data-rot]').forEach((b) => (b.onclick = () => rotateHeld(b.dataset.rot)));
document.querySelectorAll('[data-cam]').forEach((b) => (b.onclick = () => setCamPreset(b.dataset.cam)));
document.querySelectorAll('[data-view]').forEach((b) => (b.onclick = () => setView(b.dataset.view)));

// Einstellungen: gleiche Felder gibt es in beiden Ansichten – alle synchron halten
const applySetting = {
  ledModus: () => evaluate(),
  ledProSeite: () => { buildLeds(); evaluate(); },
  ledFarbe: () => ledColor.set(settings.ledFarbe),
  ledAnimation: () => {},
  durchsichtig: () => applyXray(),
  wuerfelStil: () => applyCubeStyle(),
  beschriftung: () => setLabels(settings.beschriftung).then(renderNet),
  zaehler: () => evaluate(),
  toene: () => Sound.setEnabled(settings.toene),
};
function syncInputs() {
  document.querySelectorAll('[data-setting]').forEach((el) => {
    const v = settings[el.dataset.setting];
    if (el.type === 'checkbox') el.checked = v; else el.value = v;
  });
  document.querySelectorAll('[data-show]').forEach((el) => (el.textContent = settings[el.dataset.show]));
}
document.querySelectorAll('[data-setting]').forEach((el) => {
  el.oninput = el.onchange = () => {
    const key = el.dataset.setting;
    settings[key] = el.type === 'checkbox' ? el.checked : el.type === 'range' || el.type === 'number' ? +el.value : el.value;
    saveSettings();
    syncInputs();
    applySetting[key]();
  };
});
syncInputs();
Sound.setEnabled(settings.toene);

// ------------------------------------------------------------
// Planungsansicht: Tabelle und Abwicklung
// ------------------------------------------------------------
let selected = cubes[0];
function selectCube(c) {
  selected = c;
  cubes.forEach((k) => k.outline.material.color.set(k === c ? '#e8590c' : '#2f5d8c'));
  renderTable();
  renderNet();
}

let lastOk = [];
function renderTable(ok = lastOk) {
  lastOk = ok;
  const rows = cubes.map((c) => {
    const t = TONNEN[c.def.tonne];
    const right = MUELL[c.faces[c.correctFace].id].name;
    const top = c.slot === null ? '(in der Hand)' : faceName(c, upFace(c.q)).replace(/^Tonne „(.*)“$/, 'Tonne');
    const good = isCorrect(c);
    return `<tr data-cube="${c.index}" class="${c === selected ? 'sel' : ''}">
      <td>W${c.index + 1}</td><td>${c.slot === null ? '–' : slotName(c.slot)}</td>
      <td><i class="dot" style="background:${t.farbe}"></i>${t.name}</td>
      <td>${right}</td><td>${top}</td><td class="${good ? 'yes' : 'no'}">${good ? '✓' : '✗'}</td></tr>`;
  });
  ui.table.innerHTML = rows.join('');
}
ui.table.onclick = (e) => {
  const tr = e.target.closest('tr[data-cube]');
  if (tr) selectCube(cubes[+tr.dataset.cube]);
};

// Abwicklung (Würfelnetz): oben / links-vorne-rechts-hinten / unten
const NET = [[2, 2, 1], [1, 1, 2], [4, 2, 2], [0, 3, 2], [5, 4, 2], [3, 2, 3]]; // [Seite, Spalte, Reihe]
const SIDE_NAME = ['rechts', 'links', 'oben', 'unten', 'vorne', 'hinten'];
function renderNet() {
  const c = selected;
  ui.netTitle.textContent = `W${c.index + 1} · ${TONNEN[c.def.tonne].name}`;
  ui.net.innerHTML = '';
  for (const [f, col, row] of NET) {
    const face = c.faces[f];
    const cell = document.createElement('div');
    cell.className = 'cell' + (f === c.correctFace ? ' right' : '') + (f === TONNEN_FACE ? ' bin' : '');
    cell.style.gridColumn = col;
    cell.style.gridRow = row;
    const cv = document.createElement('canvas');
    cv.width = cv.height = 160;
    const src = faceCanvas(face.kind, face.id);
    if (src) cv.getContext('2d').drawImage(src, 0, 0, 160, 160);
    cell.appendChild(cv);
    const tag = document.createElement('span');
    tag.textContent = SIDE_NAME[f] + (f === c.correctFace ? ' · richtig' : f === c.magnetFace ? ' · Magnet' : f === TONNEN_FACE ? ' · Start' : '');
    cell.appendChild(tag);
    if (f === c.magnetFace) cell.classList.add('magnet');
    ui.net.appendChild(cell);
  }
}

// ------------------------------------------------------------
// Ansicht umschalten
// ------------------------------------------------------------
let view = 'plan';
document.getElementById('version').textContent = 'v' + __APP_VERSION__;
const gizmo = createGizmo(document.getElementById('gizmo'), (name) => setCamPreset(name));
let helpShown = false;
function setView(v) {
  view = v;
  const plan = v === 'plan';
  document.body.dataset.view = v;
  document.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('on', b.dataset.view === v));
  table.visible = !plan;
  sun.castShadow = !plan;
  hemi.intensity = plan ? 2.6 : 1.9;
  boardParts.forEach((p) => { p.mesh.material = plan ? p.sketch : p.wood; });
  sketchLines.forEach((l) => (l.visible = plan));
  magnets.forEach((m) => (m.visible = plan));
  planLabels.forEach((l) => (l.visible = plan));
  underSensors.forEach((u) => (u.visible = plan));
  applyXray();
  applyCubeStyle();
  controls.maxPolarAngle = plan ? Math.PI : 1.32;   // in der Planung auch von unten
  if (!plan) {
    ui.settings.classList.add('hidden');
    if (!helpShown) { ui.help.classList.remove('hidden'); helpShown = true; }
    setCamPreset('persp');
  } else {
    ui.help.classList.add('hidden');
    ui.success.classList.add('hidden');
  }
  requestAnimationFrame(onResize);
  evaluate();
}

window.addEventListener('keydown', (e) => {
  if (!held) return;
  const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', q: 'spinL', e: 'spinR' };
  if (map[e.key]) { rotateHeld(map[e.key]); e.preventDefault(); }
  if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') { placeHeld(held.from); e.preventDefault(); }
});

function onResize() {
  const w = app.clientWidth, h = app.clientHeight;
  if (!w || !h) return;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  labelRenderer.setSize(w, h);
}
const appObserver = new ResizeObserver(onResize);
appObserver.observe(app);

// ------------------------------------------------------------
// Animation
// ------------------------------------------------------------
const ledColor = new THREE.Color(settings.ledFarbe);
const _rainbow = new THREE.Color();
const timer = new THREE.Timer();
timer.connect(document);
const _hold = new THREE.Vector3();
const _up = new THREE.Vector3();
let lastTop = '';

function holdPosition() {
  // schwebt über der Fassung, leicht nach oben versetzt, damit die Fächer sichtbar bleiben
  _hold.copy(camera.position).lerp(controls.target, 0.4);
  _up.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
  return _hold.addScaledVector(_up, 0.5);
}

function animate() {
  timer.update();
  const dt = Math.min(timer.getDelta(), 0.05);
  const t = timer.getElapsed();
  const k = 1 - Math.exp(-dt * 11);
  if (camGoal) {
    // auf einer Kugel um das Modell fahren (nicht quer hindurch)
    const off = camera.position.clone().sub(controls.target);
    let d = off.length();
    const dir = off.normalize();
    if (dir.dot(camGoal.dir) < -0.95) {
      const side = new THREE.Vector3(0, 1, 0).cross(dir);
      if (side.lengthSq() < 0.01) side.set(0, 0, 1);
      dir.addScaledVector(side.normalize(), 0.4).normalize();
    }
    dir.lerp(camGoal.dir, Math.min(1, k * 0.9)).normalize();
    d += (camGoal.dist - d) * k;
    camera.position.copy(controls.target).addScaledVector(dir, d);
    if (dir.dot(camGoal.dir) > 0.99999 && Math.abs(d - camGoal.dist) < 0.01) camGoal = null;
  }
  controls.update();

  for (const c of cubes) {
    const m = c.mesh;
    const isHeld = held && held.cube === c;
    let goal;
    if (c.path.length) {
      goal = c.path[0];
      if (m.position.distanceTo(goal) < 0.12) c.path.shift();
    } else if (isHeld) {
      goal = holdPosition();
    } else {
      c.lift += ((hoverCube === c ? 0.12 : 0) - c.lift) * k;
      goal = slotPos(c.slot, c.lift);
    }
    m.position.lerp(goal, c.path.length ? Math.min(1, k * 1.4) : k);
    c.scale += ((isHeld && !c.path.length ? HOLD_SCALE : 1) - c.scale) * k;
    m.scale.setScalar(c.scale);
    if (!(isHeld && pointer?.rotating)) m.quaternion.slerp(c.q, Math.min(1, k * 1.3));
  }

  if (held) {
    const name = faceName(held.cube, upFace(held.cube.mesh.quaternion));
    if (name !== lastTop) { ui.holdTop.textContent = name; lastTop = name; }
  } else lastTop = '';

  slotPlanes.forEach((p) => {
    const want = held && hoverSlot === p.userData.slot ? 0.45 : held && !slots[p.userData.slot] ? 0.18 + 0.1 * Math.sin(t * 4) : 0;
    p.material.opacity += (want - p.material.opacity) * k;
    p.position.y = TRAY_TOP + 0.004 + (slots[p.userData.slot] ? 1.03 : 0); // über belegten Würfeln anzeigen
  });

  const N = leds.length;
  for (const led of leds) {
    led.level += (led.target - led.level) * Math.min(1, dt * 8);
    let pattern = 1;
    let color = ledColor;
    switch (settings.ledAnimation) {
      case 'pulsieren': pattern = 0.55 + 0.45 * Math.sin(t * 4); break;
      case 'blinken': pattern = Math.sin(t * 7) > 0 ? 1 : 0.08; break;
      case 'lauflicht': {
        const dist = (((t * 10 - led.perim) % N) + N) % N;
        pattern = dist < 4 ? 1 - dist * 0.2 : 0.12;
        break;
      }
      case 'regenbogen':
        color = _rainbow.setHSL((led.perim / N + t * 0.25) % 1, 1, 0.55);
        break;
    }
    led.bulbMat.emissive.copy(color);
    led.sprite.material.color.copy(color);
    const l = led.level * pattern;
    led.bulbMat.emissiveIntensity = l * 3;
    led.sprite.material.opacity = view === 'plan' ? 0 : l;
  }

  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
  if (view === 'plan') gizmo.render(camera, controls.target);
  requestAnimationFrame(animate);
}

// ------------------------------------------------------------
// Start
// ------------------------------------------------------------
preloadImages().then(async () => {
  await setLabels(settings.beschriftung);
  $('loading').remove();
  setView(document.body.dataset.locked ? 'demo' : 'plan');
  selectCube(cubes[0]);
  animate();
});
