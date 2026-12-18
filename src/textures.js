import * as THREE from 'three';
import { ICONS, tonneSvg, wrapSvg } from './icons.js';
import { TONNEN } from './config.js';
import { data, binName, itemName } from './store.js';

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
// Platzhalter für eigene Teile ohne Bild
const PLATZHALTER = `<rect x="40" y="40" width="120" height="120" rx="18" fill="#eef2f6" stroke="#9aa7b4" stroke-width="5" stroke-dasharray="12 8"/>
  <text x="100" y="125" font-size="72" font-weight="bold" text-anchor="middle" font-family="Arial, sans-serif" fill="#9aa7b4">?</text>`;

// Bildquelle: Tonne -> SVG, eigenes Bild (Motiv-Editor) -> Daten-URL, sonst eingebaute Zeichnung
function imageSource(key) {
  const [kind, id] = key.split(':');
  if (kind === 'tonne') return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(wrapSvg(tonneSvg(id, TONNEN[id])));
  const it = data.muell[id];
  if (it?.bild) return it.bild;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(wrapSvg(ICONS[id] || PLATZHALTER));
}

export function iconUrl(id) {
  return imageSource('muell:' + id);
}

function loadSvg(key) {
  if (imageCache.has(key)) return imageCache.get(key);
  const src = imageSource(key);
  const p = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => { console.warn('Bild konnte nicht geladen werden:', key); resolve(null); };
    img.src = src;
  });
  imageCache.set(key, p);
  return p;
}

export async function preloadImages() {
  await Promise.all([
    ...Object.keys(TONNEN).map((id) => loadSvg('tonne:' + id)),
    ...Object.keys(data.muell).map((id) => loadSvg('muell:' + id)),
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
    g.font = `bold ${s}px ${labelFont}`;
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
  if (img) {
    // eigene Fotos im Seitenverhältnis einpassen
    const r = Math.min(iconSize / img.width, iconSize / img.height) || 1;
    const w = img.width * r, h = img.height * r;
    g.drawImage(img, (SIZE - w) / 2, iy + (iconSize - h) / 2, w, h);
  }

  if (label) {
    const text = kind === 'tonne' ? binName(id) : itemName(id);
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
let labelFont = 'Arial, Helvetica, sans-serif';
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

// Schrift der Namen auf den Würfeln
export async function setFont(css) {
  labelFont = css;
  return setLabels(labelsOn);
}

// Nach Änderungen im Motiv-Editor: alle Bilder und Seiten neu erzeugen
export function clearTextures() {
  for (const f of faceCache.values()) f.texture.dispose();
  faceCache.clear();
  imageCache.clear();
}

// Zugriff auf die gezeichnete Würfelseite (z. B. für die Abwicklung in der Planungsansicht)
export function faceCanvas(kind, id) {
  return faceCache.get(kind + ':' + id)?.canvas || null;
}
