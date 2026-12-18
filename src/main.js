import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TONNEN, EINSTELLUNGEN, MASSE, SCHRIFTEN } from './config.js';
import { faceTexture, faceCanvas, woodTexture, preloadImages, setLabels, setFaceStyle, clearTextures, setFont } from './textures.js';
import { data, validate, setLang, binName, itemName, itemExplain, fmt } from './store.js';
import { SPRACHEN, UI } from './i18n.js';
import { openEditor } from './editor.js';
import { Sound } from './sound.js';
import { createGizmo } from './gizmo.js';

// ------------------------------------------------------------
// Einstellungen (werden im Browser gespeichert)
// ------------------------------------------------------------
const STORE = 'muellwuerfel-einstellungen';
const settings = { ...EINSTELLUNGEN, masse: { ...MASSE }, stand: 2 };
try {
  const saved = JSON.parse(localStorage.getItem(STORE) || '{}');
  // ab v2.0.1 ist "perspektivisch" Standard: alte gespeicherte Projektion einmalig verwerfen
  if ((saved.stand || 0) < 2) delete saved.projektion;
  Object.assign(settings, saved, { masse: { ...MASSE, ...(saved.masse || {}) }, stand: 2 });
} catch { /* egal */ }
const saveSettings = () => { try { localStorage.setItem(STORE, JSON.stringify(settings)); } catch { /* egal */ } };

// ------------------------------------------------------------
// Maße: 1 Einheit in der Szene = 1 Würfelkante. Alles andere wird aus den mm-Werten berechnet.
// ------------------------------------------------------------
let PITCH, SLOT, STEG, INNER, OUTER, PLATE, PLATE_T, FRAME_W, FRAME_H, LED_D;
const CUBE_Y = 0.502;          // Würfelmitte, wenn er im Fach liegt (steht auf der Bodenplatte)
function computeDims() {
  const m = settings.masse;
  const u = (mm) => mm / m.wuerfel;
  SLOT = 1 + 2 * u(m.spiel);
  STEG = u(m.steg);
  PITCH = SLOT + STEG;
  INNER = 3 * SLOT + 2 * STEG;
  FRAME_W = u(m.rahmen);
  OUTER = INNER + 2 * FRAME_W;
  PLATE = OUTER + 2 * u(m.rand);
  PLATE_T = u(m.platte);
  FRAME_H = u(m.rahmenHoehe);
  LED_D = OUTER / 2 + u(m.rand) / 2;
}
computeDims();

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
  F.y = 0;
  if (F.lengthSq() < 1e-6) F.set(0, 0, -1); else F.normalize();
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
const slotName = (s) => 'ABC'[s % 3] + (Math.floor(s / 3) + 1);

// ------------------------------------------------------------
// Grundgerüst: Renderer, Kameras, Licht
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
const FOV = 38;
const perspCam = new THREE.PerspectiveCamera(FOV, app.clientWidth / app.clientHeight, 0.1, 200);
// Orthografische Kamera für die technische Zeichnung (keine perspektivische Verzerrung)
const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
let camera = perspCam;

const hemi = new THREE.HemisphereLight(0xffffff, 0xc9a77c, 1.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff4e0, 2.1);
sun.position.set(-3.5, 9, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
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
table.receiveShadow = true;
scene.add(table);

const plyMat = new THREE.MeshStandardMaterial({ map: woodTexture({ base: '#ecdcbe', seed: 5 }), roughness: 0.85 });
const plyMat2 = new THREE.MeshStandardMaterial({ map: woodTexture({ base: '#f2e5cb', seed: 9 }), roughness: 0.85 });
// Planungsansicht: halb durchsichtige Flächen mit Konturlinien (wie eine technische Zeichnung)
const sketchMat = new THREE.MeshBasicMaterial({ color: '#9db8d6', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
const sketchMat2 = new THREE.MeshBasicMaterial({ color: '#b9cde3', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
const lineMat = new THREE.LineBasicMaterial({ color: '#2f5d8c' });
const dimMat = new THREE.LineBasicMaterial({ color: '#1d2733' });
const sensorTopMat = new THREE.MeshStandardMaterial({ color: '#8a8f94', metalness: 0.6, roughness: 0.4 });
const sensorRingMat = new THREE.MeshBasicMaterial({ color: '#2f5d8c', side: THREE.DoubleSide });
const chipMat = new THREE.MeshBasicMaterial({ color: '#2f5d8c' });

let board = new THREE.Group();
scene.add(board);
let boardParts = [];
let boardLines = [];
let planLabels = [];
let underSensors = [];
let slotPlanes = [];
let dimGroup = null;

function box(w, h, d, mat, x, y, z) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), lineMat);
  m.add(edges);
  boardLines.push(edges);
  boardParts.push({ mesh: m, wood: mat, sketch: mat === plyMat ? sketchMat : sketchMat2 });
  board.add(m);
  return m;
}

function label(text, pos, cls, parent) {
  const el = document.createElement('div');
  el.className = cls;
  el.textContent = text;
  const o = new CSS2DObject(el);
  o.position.copy(pos);
  parent.add(o);
  return o;
}

// Bemaßung: Linie mit Maßhilfslinien und Schrägstrichen, Beschriftung in mm
function dimLine(group, a, b, off, mm, extra = '', minDot = 0.3) {
  const dir = b.clone().sub(a).normalize();
  const n = off.clone().normalize();
  const a2 = a.clone().add(off), b2 = b.clone().add(off);
  const tick = dir.clone().add(n).normalize().multiplyScalar(0.06);
  const pts = [
    a.clone().addScaledVector(n, 0.04), a2.clone().addScaledVector(n, 0.08),
    b.clone().addScaledVector(n, 0.04), b2.clone().addScaledVector(n, 0.08),
    a2, b2,
    a2.clone().sub(tick), a2.clone().add(tick),
    b2.clone().sub(tick), b2.clone().add(tick),
  ];
  // eigene Gruppe je Maß: wird ausgeblendet, wenn man genau auf die Kante der Maß-Ebene schaut
  const sub = new THREE.Group();
  sub.userData.normal = dir.clone().cross(n).normalize();
  sub.userData.minDot = minDot;
  sub.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), dimMat));
  const txt = (Math.round(mm * 10) / 10).toLocaleString('de-DE') + (extra ? ' ' + extra : '');
  label(txt, a2.clone().lerp(b2, 0.5), 'dim', sub);
  group.add(sub);
}
const _camDir = new THREE.Vector3();
function updateDimVisibility() {
  if (!dimGroup || !dimGroup.visible) return;
  camera.getWorldDirection(_camDir);
  for (const sub of dimGroup.children) sub.visible = Math.abs(_camDir.dot(sub.userData.normal)) > sub.userData.minDot;
}

function buildDims() {
  const m = settings.masse;
  const g = new THREE.Group();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const P = PLATE / 2, O = OUTER / 2, I = INNER / 2;
  const slotMM = m.wuerfel + 2 * m.spiel;
  const innerMM = 3 * slotMM + 2 * m.steg;
  const outerMM = innerMM + 2 * m.rahmen;
  const plateMM = outerMM + 2 * m.rand;
  // vorne: Breite der Bodenplatte
  dimLine(g, V(-P, 0, P), V(P, 0, P), V(0, 0, 0.85), plateMM);
  // rechts: Tiefe der Bodenplatte
  dimLine(g, V(P, 0, -P), V(P, 0, P), V(0.6, 0, 0), plateMM);
  // hinten: Kette Rahmen | Fach | Steg | Fach | Steg | Fach | Rahmen
  const zb = -O;
  const backOff = V(0, 0, -(P - O) - 0.35);
  let x = -O;
  const chain = [[FRAME_W, m.rahmen], [SLOT, slotMM], [STEG, m.steg], [SLOT, slotMM], [STEG, m.steg], [SLOT, slotMM], [FRAME_W, m.rahmen]];
  for (const [w, mm] of chain) { dimLine(g, V(x, 0, zb), V(x + w, 0, zb), backOff, mm); x += w; }
  // dahinter: Außenmaß des Rahmens
  dimLine(g, V(-O, 0, zb), V(O, 0, zb), V(0, 0, -(P - O) - 0.8), outerMM, '(Rahmen)');
  // links vorne, senkrecht: Plattenstärke + Rahmenhöhe, daneben Gesamthöhe
  dimLine(g, V(-P, -PLATE_T, P), V(-P, 0, P), V(-0.3, 0, 0), m.platte);
  dimLine(g, V(-O, 0, O), V(-O, FRAME_H, O), V(-(P - O) - 0.3, 0, 0), m.rahmenHoehe);
  dimLine(g, V(-P, -PLATE_T, P), V(-P, 1, P), V(-0.75, 0, 0), m.platte + m.wuerfel, '(gesamt)');
  // Ansicht von vorne / von der Seite: Breite und Tiefe unterhalb der Platte
  dimLine(g, V(-P, -PLATE_T, P), V(P, -PLATE_T, P), V(0, -0.45, 0), plateMM, '', 0.9);
  dimLine(g, V(-O, -PLATE_T, P), V(O, -PLATE_T, P), V(0, -0.2, 0), outerMM, '(Rahmen)', 0.9);
  dimLine(g, V(P, -PLATE_T, P), V(P, -PLATE_T, -P), V(0, -0.45, 0), plateMM, '', 0.9);
  // Würfelkante am vorderen mittleren Würfel
  const zf = PITCH + 0.5;
  dimLine(g, V(-0.5, 1, zf), V(0.5, 1, zf), V(0, 0.3, 0), m.wuerfel, '(Würfel)');
  return g;
}

// alle CSS2D-Beschriftungen einer Gruppe aus dem DOM entfernen
function removeGroup(g) {
  const labels = [];
  g.traverse((o) => { if (o.isCSS2DObject) labels.push(o); });
  labels.forEach((o) => o.removeFromParent());
  g.removeFromParent();
  g.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
}

function buildBoard() {
  if (board) removeGroup(board);
  board = new THREE.Group();
  scene.add(board);
  boardParts = []; boardLines = []; planLabels = []; underSensors = []; slotPlanes = [];
  computeDims();
  table.position.y = -PLATE_T - 0.002;

  // Bodenplatte (Oberkante = 0) – Würfel stehen direkt darauf
  box(PLATE, PLATE_T, PLATE, plyMat, 0, -PLATE_T / 2, 0);
  // Außenrahmen
  const half = INNER / 2 + FRAME_W / 2;
  const fy = FRAME_H / 2;
  box(OUTER, FRAME_H, FRAME_W, plyMat2, 0, fy, -half);
  box(OUTER, FRAME_H, FRAME_W, plyMat2, 0, fy, half);
  box(FRAME_W, FRAME_H, INNER, plyMat2, -half, fy, 0);
  box(FRAME_W, FRAME_H, INNER, plyMat2, half, fy, 0);
  // Trennstege
  for (const k of [-0.5, 0.5]) {
    if (STEG > 0.001) {
      box(INNER, FRAME_H, STEG, plyMat2, 0, fy, k * PITCH);
      box(STEG, FRAME_H, INNER, plyMat2, k * PITCH, fy, 0);
    }
  }

  // Beschriftung der Fächer: Spalten A–C, Reihen 1–3
  for (let i = 0; i < 3; i++) {
    planLabels.push(label('ABC'[i], new THREE.Vector3((i - 1) * PITCH, 0, PLATE / 2 + 0.3), 'lbl', board));
    planLabels.push(label(String(i + 1), new THREE.Vector3(-PLATE / 2 - 0.3, 0, (i - 1) * PITCH), 'lbl', board));
  }

  for (let s = 0; s < 9; s++) {
    const p = slotPos(s);
    const sensor = new THREE.Mesh(new THREE.CircleGeometry(0.1, 32), sensorTopMat);
    sensor.rotation.x = -Math.PI / 2;
    sensor.position.set(p.x, 0.002, p.z);
    board.add(sensor);
    // Sensor unter der Bodenplatte (Planung)
    const under = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.14, 32), sensorRingMat);
    under.rotation.x = Math.PI / 2;
    under.position.set(p.x, -PLATE_T - 0.002, p.z);
    board.add(under);
    underSensors.push(under);
    const chip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.16), chipMat);
    chip.position.set(p.x, -PLATE_T - 0.03, p.z);
    board.add(chip);
    underSensors.push(chip);
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(SLOT, SLOT),
      new THREE.MeshBasicMaterial({ color: '#43c463', transparent: true, opacity: 0, depthWrite: false }),
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(p.x, 0.004, p.z);
    plane.userData.slot = s;
    board.add(plane);
    slotPlanes.push(plane);
  }

  dimGroup = buildDims();
  board.add(dimGroup);
  buildLeds();
  if (typeof view !== 'undefined') applyViewToBoard();
}

// ------------------------------------------------------------
// LEDs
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
function buildLeds() {
  for (const o of [...ledGroup.children]) { ledGroup.remove(o); if (o.material !== holderMat) o.material?.dispose?.(); }
  leds.length = 0;
  const n = Math.max(1, Math.min(8, settings.ledProSeite | 0));
  const L = INNER;
  const pos = (j) => ((j + 0.5) / n) * L - L / 2;
  const third = (v) => Math.min(2, Math.max(0, Math.floor((v + L / 2) / PITCH)));
  let p = 0;
  // im Uhrzeigersinn (von oben gesehen), damit das Lauflicht rundherum läuft
  for (let j = 0; j < n; j++) addLed(pos(j), -LED_D, 'spalte', third(pos(j)), p++);          // hinten
  for (let j = 0; j < n; j++) addLed(LED_D, pos(j), 'reihe', third(pos(j)), p++);            // rechts
  for (let j = n - 1; j >= 0; j--) addLed(pos(j), LED_D, 'spalte', third(pos(j)), p++);      // vorne
  for (let j = n - 1; j >= 0; j--) addLed(-LED_D, pos(j), 'reihe', third(pos(j)), p++);      // links
}

// ------------------------------------------------------------
// Würfel
// ------------------------------------------------------------
const cubeGeoRound = new RoundedBoxGeometry(1, 1, 1, 4, 0.05);
const cubeGeoPlain = new THREE.BoxGeometry(1, 1, 1);
const outlineGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.002, 1.002, 1.002));
const magnetGeo = new THREE.RingGeometry(0.07, 0.11, 32);
const magnetMat = new THREE.MeshBasicMaterial({ color: '#d33c3c', side: THREE.DoubleSide });
const cubes = [];
const slots = new Array(9).fill(null);

function cubeGeometry() {
  return (view === 'demo' ? 'holz' : settings.wuerfelStil) === 'einfach' ? cubeGeoPlain : cubeGeoRound;
}

function buildCubes() {
  for (const c of cubes) {
    c.mesh.removeFromParent();
    c.mesh.material.forEach((m) => m.dispose());
  }
  cubes.length = 0;
  slots.fill(null);
  data.wuerfel.forEach((def, i) => {
    const faces = new Array(6);
    faces[TONNEN_FACE] = { kind: 'tonne', id: def.tonne };
    def.muell.forEach((id, k) => { faces[MUELL_FACES[k]] = { kind: 'muell', id }; });
    const passend = faces.map((f, fi) => (f.kind === 'muell' && data.muell[f.id]?.tonne === def.tonne ? fi : -1)).filter((x) => x >= 0);
    if (passend.length !== 1) console.warn(`Würfel ${i + 1}: es sollte genau 1 passendes Motiv geben, gefunden: ${passend.length}`);
    const correctFace = passend.length ? passend[0] : -1;
    const mats = faces.map((f) => new THREE.MeshStandardMaterial({ map: faceTexture(f.kind, f.id, renderer), roughness: 0.78 }));
    const mesh = new THREE.Mesh(cubeGeometry(), mats);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.position.copy(slotPos(i));
    scene.add(mesh);
    const outline = new THREE.LineSegments(outlineGeo, new THREE.LineBasicMaterial({ color: '#2f5d8c' }));
    mesh.add(outline);
    // Magnet sitzt gegenüber der richtigen Seite (nur in der Planungsansicht sichtbar)
    const magnetFace = correctFace >= 0 ? correctFace ^ 1 : -1;
    const magnet = new THREE.Mesh(magnetGeo, magnetMat);
    if (magnetFace >= 0) {
      const n = FACE_NORMALS[magnetFace];
      magnet.position.copy(n).multiplyScalar(0.503);
      magnet.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    } else magnet.visible = false;
    mesh.add(magnet);
    const cube = { index: i, def, faces, correctFace, magnetFace, mesh, outline, magnet, slot: i, q: new THREE.Quaternion(), path: [], lift: 0, scale: 1 };
    mesh.userData.cube = cube;
    cubes.push(cube);
    slots[i] = cube;
  });
}

// Röntgen-Ansicht: Würfel durchsichtig, damit Magnete und Sensoren sichtbar werden
function applyXray() {
  const on = view === 'plan' && settings.durchsichtig;
  for (const c of cubes) for (const m of c.mesh.material) {
    m.transparent = on;
    m.opacity = on ? 0.28 : 1;
    m.depthWrite = !on;
    m.needsUpdate = true;
  }
}
// Würfelstil: in der Demo immer Holzoptik, in der Planung wie eingestellt
let currentStyle = null;
async function applyCubeStyle(force = false) {
  const st = view === 'demo' ? 'holz' : settings.wuerfelStil;
  cubes.forEach((c) => (c.mesh.geometry = cubeGeometry()));
  if (st === currentStyle && !force) return;
  currentStyle = st;
  await setFaceStyle(st);
  renderNet();
}

const t = (key, vars = {}) => fmt((UI[lang()] || UI.de)[key] ?? UI.de[key] ?? key, vars);
const lang = () => (view === 'demo' ? settings.sprache : 'de');

function faceName(cube, f) {
  const face = cube.faces[f];
  return face.kind === 'tonne' ? t('turnMe') : itemName(face.id);
}
const isCorrect = (c) => c && c.slot !== null && c.correctFace >= 0 && upFace(c.q) === c.correctFace;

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
controls.maxDistance = 22;
controls.minZoom = 0.4;
controls.maxZoom = 6;
controls.maxPolarAngle = 1.32;
controls.target.set(0, 0.2, 0.25);
camera.position.set(0, 7.0, 6.2);
controls.update();

// Kamera-Voreinstellungen – Richtung vom Modell zur Kamera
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
  // Größe des Modells inkl. Maßlinien berücksichtigen
  const size = Math.max(4.5, PLATE + (view === 'plan' && settings.masslinien ? 2.2 : 0));
  const base = (view === 'plan' ? 8.2 : 9.4) * size / 4.6;
  return Math.min(controls.maxDistance, aspect < 0.85 ? base * Math.pow(0.85 / aspect, 0.85) : base);
}
function setCamPreset(name) {
  if (name === 'persp') controls.target.set(0, 0.2, 0.25); else controls.target.set(0, 0.3, 0);
  // Planung: "Perspektive" = schräge Ansicht von vorne rechts (wie eine Isometrie)
  const dir = name === 'persp' && view === 'plan' ? new THREE.Vector3(1, 1.05, 1.35) : CAM_PRESETS[name];
  camGoal = { dir: dir.clone().normalize(), dist: camDistance() };
  orthoCam.zoom = 1;
  orthoCam.updateProjectionMatrix();
  document.querySelectorAll('[data-cam]').forEach((b) => b.classList.toggle('on', b.dataset.cam === name));
}
controls.addEventListener('start', () => {
  camGoal = null;
  document.querySelectorAll('[data-cam]').forEach((b) => b.classList.remove('on'));
});

function updateOrtho() {
  const aspect = app.clientWidth / Math.max(1, app.clientHeight);
  const halfH = orthoCam.position.distanceTo(controls.target) * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  orthoCam.left = -halfH * aspect;
  orthoCam.right = halfH * aspect;
  orthoCam.top = halfH;
  orthoCam.bottom = -halfH;
  orthoCam.updateProjectionMatrix();
}
function useCamera(cam) {
  if (cam === camera) return;
  cam.position.copy(camera.position);
  cam.quaternion.copy(camera.quaternion);
  camera = cam;
  controls.object = cam;
  if (cam === orthoCam) { orthoCam.zoom = 1; updateOrtho(); }
  controls.update();
}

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

const placedMeshes = () => cubes.filter((c) => c.slot !== null).map((c) => c.mesh);
function updateHover(e) {
  hoverCube = null; hoverSlot = null;
  let cursor = 'default';
  if (!held) {
    const hit = hitTest(e, placedMeshes());
    if (hit) { hoverCube = hit.object.userData.cube; cursor = 'pointer'; }
  } else {
    const hit = hitTest(e, [held.cube.mesh, ...placedMeshes(), ...slotPlanes.filter((p) => !slots[p.userData.slot])]);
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
    const hit = hitTest(e, placedMeshes());
    if (hit) pickUp(hit.object.userData.cube);
    return;
  }
  const hit = hitTest(e, [held.cube.mesh, ...placedMeshes(), ...slotPlanes.filter((p) => !slots[p.userData.slot])]);
  if (!hit || hit.object === held.cube.mesh) return;
  if (hit.object.userData.cube) swapWith(hit.object.userData.cube);
  else placeHeld(hit.object.userData.slot);
  hoverSlot = null;
}

// ------------------------------------------------------------
// Aktionen
// ------------------------------------------------------------
// "In die Papiertonne gehört:" usw. – je nach Tonne des Würfels
function setHoldLabel(c) {
  const ui0 = UI[lang()] || UI.de;
  const into = ui0.binInto || UI.de.binInto;
  $('hold-label').textContent = into?.[c.def.tonne] || t('holdTop');
}

function pickUp(c) {
  if (held) placeHeld(held.from);
  held = { cube: c, from: c.slot };
  selectCube(c);
  slots[c.slot] = null;
  c.path = [slotPos(c.slot, 1.3)];
  c.slot = null;
  hoverCube = null;
  Sound.pick();
  hideExplain();
  setHoldLabel(c);
  lastTop = '';
  ui.hold.classList.remove('hidden');
  ui.hint.classList.add('hidden');
  evaluate();
}

function placeHeld(s, quiet = false) {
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
  if (!quiet && view === 'demo' && settings.erklaerung) explainCube(c, upFace(c.q), true);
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
  F.y = 0;
  if (F.lengthSq() < 1e-6) F.set(0, 0, -1); else F.normalize();
  const R = F.clone().cross(FACE_NORMALS[2]);
  const snapAxis = (v) => {
    const a = [Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)];
    const i = a.indexOf(Math.max(...a));
    const out = new THREE.Vector3();
    out.setComponent(i, Math.sign(v.getComponent(i)));
    return out;
  };
  const rot = {
    up: [snapAxis(R), -1], down: [snapAxis(R), 1],
    right: [snapAxis(F), 1], left: [snapAxis(F), -1],
    spinL: [FACE_NORMALS[2], 1], spinR: [FACE_NORMALS[2], -1],
  };
  const [axis, sign] = rot[kind];
  const c = held.cube;
  c.q = snapQuat(new THREE.Quaternion().setFromAxisAngle(axis, sign * Math.PI / 2).multiply(snapQuat(c.q)));
  Sound.turn();
}

function arrange(slotFn, quatFn) {
  if (held) placeHeld(held.from, true);
  hideExplain();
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

// zufällige Reihenfolge der Fächer – immer anders als die aktuelle
function randomSlots() {
  const now = cubes.map((c) => c.slot);
  let perm;
  do {
    perm = [...Array(9).keys()];
    for (let i = perm.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [perm[i], perm[j]] = [perm[j], perm[i]];
    }
  } while (perm.every((s, i) => s === now[i]));
  return perm;
}
function shuffle() {
  const perm = randomSlots();
  // Demo: nur die Plätze tauschen, die Tonnen zeigen weiter nach oben.
  // Planung: zusätzlich zufällig gedreht (zum Testen von Magnet und Sensor).
  arrange((c, i) => perm[i], (c) => {
    if (view === 'demo') return readable(TONNEN_FACE);
    const faces = [0, 1, 2, 3, 4, 5].filter((f) => f !== c.correctFace);
    return readable(faces[Math.floor(Math.random() * faces.length)]);
  });
}
// Demo: "Neu" startet eine neue Runde mit neuer Anordnung, Tonnen oben.
// Planung: "Tonnen nach oben" stellt den Grundzustand (W1–W9 der Reihe nach) her.
const resetAll = () => {
  if (view === 'demo') { const perm = randomSlots(); arrange((c, i) => perm[i], () => readable(TONNEN_FACE)); }
  else arrange((c, i) => i, () => readable(TONNEN_FACE));
};
const solve = () => arrange((c) => c.slot, (c) => readable(c.correctFace >= 0 ? c.correctFace : TONNEN_FACE));

// ------------------------------------------------------------
// Erklärungen (Demo)
// ------------------------------------------------------------
let explainTimer = null;
function showExplain(kind, title, text) {
  ui.explain.className = 'explain ' + kind;
  ui.explainTitle.textContent = title;
  ui.explainText.textContent = text;
  ui.explain.classList.remove('hidden');
  clearTimeout(explainTimer);
  explainTimer = setTimeout(hideExplain, 7000);
}
function hideExplain() { ui.explain.classList.add('hidden'); }

function explainCube(c, face, judge) {
  const f = c.faces[face];
  if (f.kind === 'tonne') {
    showExplain('info', '🗑️', t('binFace', { bin: binName(f.id) }));
    return;
  }
  const item = data.muell[f.id];
  if (!item) return;
  const name = itemName(f.id);
  const right = item.tonne === c.def.tonne;
  const title = !judge
    ? `${name} → ${binName(item.tonne)}`
    : right
      ? t('right', { item: name, bin: binName(item.tonne) })
      : t('wrong', { item: name, here: binName(c.def.tonne), bin: binName(item.tonne) });
  showExplain(!judge ? 'info' : right ? 'good' : 'bad', title, itemExplain(f.id));
}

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
    ui.counter.textContent = t('counter', { n });
    ui.counter.classList.toggle('hidden', !settings.zaehler);
    renderTable();
    ui.planStatus.textContent = solved ? 'Alle 9 Würfel richtig – LEDs leuchten.' : `${n} von 9 Würfeln richtig.`;
    ui.planStatus.classList.toggle('ok', solved);
    if (solved && !wasSolved && view === 'demo') celebrate();
    if (!solved) ui.success.classList.add('hidden');
    wasSolved = solved;
  }, delay);
}

function celebrate() {
  Sound.success();
  hideExplain();
  ui.success.classList.remove('hidden');
  const colors = Object.values(TONNEN).map((x) => x.farbe).concat(['#e53935', '#66bb6a', '#ffcf40']);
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
  explain: $('explain'), explainTitle: $('explain-title'), explainText: $('explain-text'),
  massInfo: $('mass-info'), dataNote: $('data-note'),
};
const ACTIONS = { shuffle, reset: resetAll, solve };
document.querySelectorAll('[data-action]').forEach((b) => (b.onclick = () => ACTIONS[b.dataset.action]()));
$('btn-back').onclick = () => held && placeHeld(held.from);
$('btn-why').onclick = () => held && explainCube(held.cube, upFace(held.cube.mesh.quaternion), false);
$('btn-help').onclick = () => ui.help.classList.remove('hidden');
$('btn-start').onclick = () => ui.help.classList.add('hidden');
$('btn-settings').onclick = () => ui.settings.classList.toggle('hidden');
$('explain').onclick = hideExplain;
$('btn-editor').onclick = () => openEditor(applyData);
document.querySelectorAll('[data-rot]').forEach((b) => (b.onclick = () => rotateHeld(b.dataset.rot)));
document.querySelectorAll('[data-cam]').forEach((b) => (b.onclick = () => setCamPreset(b.dataset.cam)));
document.querySelectorAll('.seg [data-view]').forEach((b) => (b.onclick = () => setView(b.dataset.view)));

// Sprachauswahl (Demo)
const langSel = $('lang');
langSel.innerHTML = SPRACHEN.map((s) => `<option value="${s.id}">${s.name}</option>`).join('');

// Schrift der ganzen Website (Oberfläche und Namen auf den Würfeln)
document.querySelectorAll('.font-select').forEach((el) => {
  el.innerHTML = Object.entries(SCHRIFTEN).map(([id, f]) => `<option value="${id}" style="font-family:${f.css.replace(/"/g, "'")}">${f.name}</option>`).join('');
});
const fontCss = () => (SCHRIFTEN[settings.schrift] || SCHRIFTEN.arial).css;
function applyFont() {
  document.documentElement.style.setProperty('--font', fontCss());
  return setFont(fontCss()).then(renderNet);
}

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
  projektion: () => applyProjection(),
  masslinien: () => { if (dimGroup) dimGroup.visible = view === 'plan' && settings.masslinien; },
  erklaerung: () => { if (!settings.erklaerung) hideExplain(); },
  sprache: () => applyLanguage(),
  schrift: () => applyFont(),
};
function syncInputs() {
  document.querySelectorAll('[data-setting]').forEach((el) => {
    const v = settings[el.dataset.setting];
    if (el.type === 'checkbox') el.checked = v; else el.value = v;
  });
  document.querySelectorAll('[data-show]').forEach((el) => (el.textContent = settings[el.dataset.show]));
  document.querySelectorAll('[data-mass]').forEach((el) => (el.value = settings.masse[el.dataset.mass]));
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

// Maße (mm)
const MASS_LIMITS = { wuerfel: [20, 300], spiel: [0, 10], steg: [0, 50], rahmen: [0, 60], rahmenHoehe: [0, 200], rand: [0, 200], platte: [2, 60] };
let massTimer = null;
document.querySelectorAll('[data-mass]').forEach((el) => {
  el.oninput = () => {
    const key = el.dataset.mass;
    const v = parseFloat(String(el.value).replace(',', '.'));
    const [lo, hi] = MASS_LIMITS[key];
    if (!Number.isFinite(v) || v < lo || v > hi) { el.classList.add('bad'); return; }
    el.classList.remove('bad');
    settings.masse[key] = v;
    saveSettings();
    clearTimeout(massTimer);
    massTimer = setTimeout(() => { buildBoard(); renderMassInfo(); evaluate(); }, 150);
  };
});
$('btn-mass-reset').onclick = () => {
  settings.masse = { ...MASSE };
  saveSettings();
  syncInputs();
  buildBoard();
  renderMassInfo();
  evaluate();
};
function renderMassInfo() {
  const m = settings.masse;
  const slot = m.wuerfel + 2 * m.spiel;
  const inner = 3 * slot + 2 * m.steg;
  const outer = inner + 2 * m.rahmen;
  const plate = outer + 2 * m.rand;
  const f = (x) => (Math.round(x * 10) / 10).toLocaleString('de-DE');
  const rows = [
    ['Bodenplatte', `${f(plate)} × ${f(plate)} × ${f(m.platte)} mm`],
    ['Rahmen außen', `${f(outer)} × ${f(outer)} × ${f(m.rahmenHoehe)} mm`],
    ['Fach (innen)', `${f(slot)} × ${f(slot)} mm`],
    ['Rasterabstand', `${f(slot + m.steg)} mm (Mitte zu Mitte)`],
    ['Würfel', `9 × ${f(m.wuerfel)} mm`],
    ['Gesamthöhe', `${f(m.platte + m.wuerfel)} mm`],
    ['Abstand LEDs', `${f(outer / 2 + m.rand / 2)} mm von der Mitte`],
  ];
  ui.massInfo.innerHTML = rows.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('');
}

// ------------------------------------------------------------
// Planungsansicht: Tabelle und Abwicklung
// ------------------------------------------------------------
let selected = null;
function selectCube(c) {
  selected = c;
  cubes.forEach((k) => k.outline.material.color.set(k === c ? '#e8590c' : '#2f5d8c'));
  renderTable();
  renderNet();
}

const escHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function renderTable() {
  const v = validate();
  ui.table.innerHTML = cubes.map((c) => {
    const tn = TONNEN[c.def.tonne];
    const right = c.correctFace >= 0 ? itemName(c.faces[c.correctFace].id, 'de') : '⚠ ' + v[c.index].join(', ');
    const top = c.slot === null ? '(in der Hand)' : (() => {
      const f = c.faces[upFace(c.q)];
      return f.kind === 'tonne' ? 'Tonne' : itemName(f.id, 'de');
    })();
    const good = isCorrect(c);
    return `<tr data-cube="${c.index}" class="${c === selected ? 'sel' : ''}">
      <td>W${c.index + 1}</td><td>${c.slot === null ? '–' : slotName(c.slot)}</td>
      <td><i class="dot" style="background:${tn.farbe}"></i>${escHtml(tn.name)}</td>
      <td>${escHtml(right)}</td><td>${escHtml(top)}</td><td class="${good ? 'yes' : 'no'}">${good ? '✓' : '✗'}</td></tr>`;
  }).join('');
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
  if (!c) return;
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

// Nach dem Motiv-Editor: Würfel mit den neuen Inhalten neu aufbauen
async function applyData() {
  if (held) placeHeld(held.from, true);
  const sel = selected ? selected.index : 0;
  clearTextures();
  await preloadImages();
  currentStyle = null;
  buildCubes();
  await applyCubeStyle(true);
  await setLabels(settings.beschriftung);
  applyViewToBoard();
  cubes.forEach((c) => { c.q = readable(TONNEN_FACE); c.mesh.quaternion.copy(c.q); });
  selectCube(cubes[sel]);
  updateDataNote();
  evaluate();
}
function updateDataNote() {
  const probleme = validate().map((m, i) => (m.length ? `W${i + 1}` : '')).filter(Boolean);
  ui.dataNote.textContent = probleme.length ? `⚠ Prüfen: ${probleme.join(', ')}` : '';
}

// ------------------------------------------------------------
// Sprache (nur Demo)
// ------------------------------------------------------------
async function applyLanguage() {
  const l = lang();
  setLang(l);
  const rtl = !!SPRACHEN.find((s) => s.id === l)?.rtl;
  hideExplain();
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); el.setAttribute('aria-label', el.title); });
  if (held) setHoldLabel(held.cube);
  document.querySelectorAll('.demo-ui').forEach((el) => el.setAttribute('dir', rtl ? 'rtl' : 'ltr'));
  document.documentElement.lang = l;
  lastTop = '';
  await setLabels(settings.beschriftung);
  renderNet();
  evaluate();
}

// ------------------------------------------------------------
// Ansicht umschalten
// ------------------------------------------------------------
let view = 'plan';
$('version').textContent = 'v' + __APP_VERSION__;
const gizmo = createGizmo($('gizmo'), (name) => setCamPreset(name));
let helpShown = false;

function applyViewToBoard() {
  const plan = view === 'plan';
  boardParts.forEach((p) => { p.mesh.material = plan ? p.sketch : p.wood; });
  boardLines.forEach((l) => (l.visible = plan));
  cubes.forEach((c) => { c.outline.visible = plan; c.magnet.visible = plan && c.magnetFace >= 0; });
  planLabels.forEach((l) => (l.visible = plan));
  underSensors.forEach((u) => (u.visible = plan));
  if (dimGroup) dimGroup.visible = plan && settings.masslinien;
  applyXray();
}
function applyProjection() {
  useCamera(view === 'plan' && settings.projektion === 'ortho' ? orthoCam : perspCam);
}

function setView(v) {
  view = v;
  const plan = v === 'plan';
  document.body.dataset.view = v;
  document.querySelectorAll('.seg [data-view]').forEach((b) => b.classList.toggle('on', b.dataset.view === v));
  table.visible = !plan;
  sun.castShadow = !plan;
  hemi.intensity = plan ? 2.6 : 1.9;
  applyViewToBoard();
  applyCubeStyle();
  applyProjection();
  controls.maxPolarAngle = plan ? Math.PI : 1.32;   // in der Planung auch von unten
  hideExplain();
  if (!plan) {
    ui.settings.classList.add('hidden');
    if (!helpShown) { ui.help.classList.remove('hidden'); helpShown = true; }
    setCamPreset('persp');
  } else {
    ui.help.classList.add('hidden');
    ui.success.classList.add('hidden');
    setCamPreset('persp');
  }
  applyLanguage();
  requestAnimationFrame(onResize);
}

window.addEventListener('keydown', (e) => {
  if (!held || e.target.closest('input, textarea, select')) return;
  const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', q: 'spinL', e: 'spinR' };
  if (map[e.key]) { rotateHeld(map[e.key]); e.preventDefault(); }
  if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') { placeHeld(held.from); e.preventDefault(); }
});

function onResize() {
  const w = app.clientWidth, h = app.clientHeight;
  if (!w || !h) return;
  perspCam.aspect = w / h;
  perspCam.updateProjectionMatrix();
  updateOrtho();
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
  const time = timer.getElapsed();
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
  if (camera === orthoCam) updateOrtho();
  updateDimVisibility();

  const ortho = camera === orthoCam;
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
    const want = isHeld && !c.path.length ? HOLD_SCALE * (ortho ? 1.6 : 1) : 1;
    c.scale += (want - c.scale) * k;
    m.scale.setScalar(c.scale);
    if (!(isHeld && pointer?.rotating)) m.quaternion.slerp(c.q, Math.min(1, k * 1.3));
  }

  if (held) {
    const name = faceName(held.cube, upFace(held.cube.mesh.quaternion));
    if (name !== lastTop) { ui.holdTop.textContent = name; lastTop = name; }
  } else lastTop = '';

  slotPlanes.forEach((p) => {
    const want = held && hoverSlot === p.userData.slot ? 0.45 : held && !slots[p.userData.slot] ? 0.18 + 0.1 * Math.sin(time * 4) : 0;
    p.material.opacity += (want - p.material.opacity) * k;
    p.position.y = 0.004 + (slots[p.userData.slot] ? 1.03 : 0); // über belegten Würfeln anzeigen
  });

  const N = leds.length;
  for (const led of leds) {
    led.level += (led.target - led.level) * Math.min(1, dt * 8);
    let pattern = 1;
    let color = ledColor;
    switch (settings.ledAnimation) {
      case 'pulsieren': pattern = 0.55 + 0.45 * Math.sin(time * 4); break;
      case 'blinken': pattern = Math.sin(time * 7) > 0 ? 1 : 0.08; break;
      case 'lauflicht': {
        const dist = (((time * 10 - led.perim) % N) + N) % N;
        pattern = dist < 4 ? 1 - dist * 0.2 : 0.12;
        break;
      }
      case 'regenbogen':
        color = _rainbow.setHSL((led.perim / N + time * 0.25) % 1, 1, 0.55);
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
syncInputs();
Sound.setEnabled(settings.toene);
buildBoard();
renderMassInfo();
document.documentElement.style.setProperty('--font', fontCss());
preloadImages().then(async () => {
  await setFont(fontCss());
  buildCubes();
  await setLabels(settings.beschriftung);
  $('loading').remove();
  setView(document.body.dataset.locked ? 'demo' : 'plan');
  selectCube(cubes[0]);
  updateDataNote();
  animate();
});
