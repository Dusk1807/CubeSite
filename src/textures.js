import * as THREE from 'three';
import { ICONS, tonneSvg, wrapSvg } from './icons.js';
import { TONNEN, MUELL } from './config.js';

const SIZE = 512;

// ---------- prozedurale Holzmaserung ----------
function rand(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function makeWoodCanvas(w = 512, h = 512, { base = '#ead9bb', seed = 7, lines = 70, dark = 0.07 } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  const r = rand(seed);
  for (let i = 0; i < lines; i++) {
    const y0 = r() * h;
    const amp = 2 + r() * 8;
    const freq = 0.004 + r() * 0.01;
    const ph = r() * 10;
    g.strokeStyle = `rgba(120, 80, 40, ${dark * (0.4 + r())})`;
    g.lineWidth = 0.6 + r() * 2.2;
    g.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const y = y0 + Math.sin(x * freq + ph) * amp + Math.sin(x * freq * 3.1 + ph * 2) * amp * 0.3;
      x === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.stroke();
  }
  // leichte Flecken
  for (let i = 0; i < 25; i++) {
    g.fillStyle = `rgba(255,255,255,${0.04 * r()})`;
    g.beginPath();
    g.ellipse(r() * w, r() * h, 20 + r() * 60, 6 + r() * 14, 0, 0, Math.PI * 2);
    g.fill();
  }
  return c;
}

export function woodTexture(opts, repeat = [1, 1]) {
  const t = new THREE.CanvasTexture(makeWoodCanvas(512, 512, opts));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  return t;
}

// ---------- SVG -> Bild ----------
const imageCache = new Map();
function svgSource(key) {
  const [kind, id] = key.split(':');
  if (kind === 'tonne') return tonneSvg(id, TONNEN[id]);
  if (!ICONS[id]) console.warn('Kein Motiv für', id);
  return ICONS[id] || '';
}

function loadSvg(key) {
  if (imageCache.has(key)) return imageCache.get(key);
  const inner = svgSource(key);
  const p = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => { console.warn('Bild konnte nicht geladen werden:', key); resolve(null); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(wrapSvg(inner));
  });
  imageCache.set(key, p);
  return p;
}

export async function preloadImages() {
  await Promise.all([
    ...Object.keys(TONNEN).map((id) => loadSvg('tonne:' + id)),
    ...Object.keys(MUELL).map((id) => loadSvg('muell:' + id)),
  ]);
}

// ---------- Würfelseiten ----------
const faceBg = makeWoodCanvas(SIZE, SIZE, { base: '#efe3cc', seed: 3, lines: 40, dark: 0.05 });
const faceCache = new Map(); // key -> {canvas, texture}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function fitText(g, text, maxW, size) {
  let s = size;
  do {
    g.font = `bold ${s}px "Comic Sans MS", "Chalkboard SE", "Comic Neue", "Segoe Print", system-ui, sans-serif`;
    s -= 2;
  } while (g.measureText(text).width > maxW && s > 18);
}

async function drawFace(canvas, kind, id, label) {
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, SIZE, SIZE);
  if (faceStyle === 'einfach') {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, SIZE, SIZE);
    g.lineWidth = 6;
    g.strokeStyle = '#c3ccd6';
    g.strokeRect(3, 3, SIZE - 6, SIZE - 6);
  } else {
    g.drawImage(faceBg, 0, 0);
  }
  const img = await loadSvg(kind + ':' + id);

  if (kind === 'tonne') {
    const t = TONNEN[id];
    // farbiger Rahmen, damit die Tonnenseite sofort erkennbar ist
    g.lineWidth = 26;
    g.strokeStyle = t.farbe;
    roundRect(g, 22, 22, SIZE - 44, SIZE - 44, 34);
    g.stroke();
    g.lineWidth = 4;
    g.strokeStyle = 'rgba(0,0,0,.25)';
    roundRect(g, 8, 8, SIZE - 16, SIZE - 16, 44);
    g.stroke();
  }

  const iconSize = label ? 330 : 400;
  const iy = label ? 40 : (SIZE - iconSize) / 2;
  if (img) g.drawImage(img, (SIZE - iconSize) / 2, iy, iconSize, iconSize);

  if (label) {
    const text = kind === 'tonne' ? TONNEN[id].name : MUELL[id].name;
    fitText(g, text, SIZE - 110, 46);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 8;
    g.strokeStyle = '#ffffffcc';
    g.fillStyle = kind === 'tonne' ? darker(TONNEN[id].farbe) : '#3b2f2f';
    g.strokeText(text, SIZE / 2, 430);
    g.fillText(text, SIZE / 2, 430);
  }
}

function darker(hex) {
  const c = new THREE.Color(hex);
  const hsl = {};
  c.getHSL(hsl);
  c.setHSL(hsl.h, Math.min(1, hsl.s + 0.1), Math.min(hsl.l, 0.38));
  return '#' + c.getHexString();
}

let labelsOn = true;
let faceStyle = 'holz';

export function faceTexture(kind, id, renderer) {
  const key = kind + ':' + id;
  if (faceCache.has(key)) return faceCache.get(key).texture;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  faceCache.set(key, { canvas, texture, kind, id });
  drawFace(canvas, kind, id, labelsOn).then(() => (texture.needsUpdate = true));
  return texture;
}

// 'holz' = Holzmaserung, 'einfach' = weiße Fläche mit Rahmen
export async function setFaceStyle(st) {
  faceStyle = st;
  return setLabels(labelsOn);
}

export async function setLabels(on) {
  labelsOn = on;
  await Promise.all([...faceCache.values()].map(async (f) => {
    await drawFace(f.canvas, f.kind, f.id, on);
    f.texture.needsUpdate = true;
  }));
}

// Zugriff auf die gezeichnete Würfelseite (z. B. für die Abwicklung in der Planungsansicht)
export function faceCanvas(kind, id) {
  return faceCache.get(kind + ':' + id)?.canvas || null;
}
