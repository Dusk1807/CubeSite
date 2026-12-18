import * as THREE from 'three';

// Navigationswürfel (unten rechts): dreht sich mit der Kamera,
// zeigt die Achsen X/Y/Z und springt per Klick auf eine Fläche in diese Ansicht.

const SIZE = 150;
// Reihenfolge der BoxGeometry-Seiten: +X, -X, +Y, -Y, +Z, -Z
const FACES = [
  { name: 'right', text: 'Rechts' },
  { name: 'left', text: 'Links' },
  { name: 'top', text: 'Oben' },
  { name: 'bottom', text: 'Unten' },
  { name: 'front', text: 'Vorne' },
  { name: 'back', text: 'Hinten' },
];

function faceTex(text) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f7fb';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#2f5d8c';
  g.lineWidth = 6;
  g.strokeRect(3, 3, 122, 122);
  g.fillStyle = '#1d2733';
  g.font = 'bold 26px Arial, Helvetica, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 64, 66);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function axisLabel(text, color) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.beginPath();
  g.arc(32, 32, 26, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#fff';
  g.font = 'bold 34px Arial, Helvetica, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 32, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }));
  s.scale.setScalar(0.32);
  s.renderOrder = 10;
  return s;
}

export function createGizmo(container, onPick) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(SIZE, SIZE);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);

  const mats = FACES.map((f) => new THREE.MeshBasicMaterial({ map: faceTex(f.text) }));
  const cube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mats);
  scene.add(cube);
  cube.add(new THREE.LineSegments(new THREE.EdgesGeometry(cube.geometry), new THREE.LineBasicMaterial({ color: '#2f5d8c' })));

  // Achsen ab der Ecke links-unten-hinten, damit alle drei sichtbar bleiben
  const origin = new THREE.Vector3(-0.5, -0.5, -0.5);
  const axes = [
    [new THREE.Vector3(1, 0, 0), '#d9480f', 'X'],
    [new THREE.Vector3(0, 1, 0), '#2b8a3e', 'Y'],
    [new THREE.Vector3(0, 0, 1), '#1c62c4', 'Z'],
  ];
  for (const [dir, color, text] of axes) {
    const arrow = new THREE.ArrowHelper(dir, origin, 1.45, color, 0.22, 0.12);
    arrow.line.material.linewidth = 2;
    scene.add(arrow);
    const lbl = axisLabel(text, color);
    lbl.position.copy(origin).addScaledVector(dir, 1.68);
    scene.add(lbl);
  }

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hover = -1;
  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, cam);
    const hit = raycaster.intersectObject(cube, false)[0];
    return hit ? hit.face.materialIndex : -1;
  }
  renderer.domElement.addEventListener('pointermove', (e) => {
    hover = pick(e);
    mats.forEach((m, i) => m.color.set(i === hover ? '#b9d4f2' : '#ffffff'));
    renderer.domElement.style.cursor = hover >= 0 ? 'pointer' : 'default';
  });
  renderer.domElement.addEventListener('pointerleave', () => {
    hover = -1;
    mats.forEach((m) => m.color.set('#ffffff'));
  });
  renderer.domElement.addEventListener('click', (e) => {
    const i = pick(e);
    if (i >= 0) onPick(FACES[i].name);
  });

  const _dir = new THREE.Vector3();
  const CENTER = new THREE.Vector3(0.2, 0.2, 0.2); // Mitte zwischen Würfel und Achsenspitzen
  return {
    render(mainCam, target) {
      _dir.copy(mainCam.position).sub(target).normalize();
      cam.position.copy(_dir).multiplyScalar(5).add(CENTER);
      cam.up.copy(mainCam.up);
      cam.lookAt(CENTER);
      renderer.render(scene, cam);
    },
  };
}
