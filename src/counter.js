import * as THREE from './assets/three.module.js';
import { applyPaintSurface } from './landscape.js';
import { createPainter } from './painter.js';
import { createVisitor } from './people.js';

export function createCounter(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const painter = createPainter(renderer);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(49, 1, .07, 32);
  camera.position.set(0, 1.68, 3.93);
  const fill = new THREE.HemisphereLight('#fff0d2', '#958693', 1.87);
  const sun = new THREE.DirectionalLight('#fff0d2', 2.15);
  sun.position.set(-3.3, 4.1, -1.2);
  scene.add(fill, sun);

  const material = (color, options = {}) => new THREE.MeshStandardMaterial({ color, roughness: .87, ...options });
  const wood = material('#9a6b4f');
  const sage = material('#577566');
  const darkSage = material('#3d5950');
  const cream = material('#e0cba1');
  const plaster = material('#beae91');
  const glass = material('#7ea7b3', { emissive: '#344852', emissiveIntensity: .63 });
  const metal = material('#353d42', { metalness: .15 });
  const panBase = material('#58565b', { metalness: .15 });
  const brass = material('#b78e58', { metalness: .25 });
  const stone = material('#b9aa96');
  const flame = material('#df8850', { emissive: '#f47836', emissiveIntensity: 1 });
  const steamMat = new THREE.MeshBasicMaterial({ color: '#f7e7cd', transparent: true, opacity: .20, depthWrite: false });

  const mesh = (geometry, surface, x, y, z, parent = scene) => {
    const object = new THREE.Mesh(geometry, surface);
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  };
  const box = (surface, x, y, z, sx, sy, sz, parent) =>
    mesh(new THREE.BoxGeometry(sx, sy, sz), surface, x, y, z, parent);
  const cylinder = (surface, x, y, z, top, bottom, h, parent) =>
    mesh(new THREE.CylinderGeometry(top, bottom, h, 24), surface, x, y, z, parent);
  const oval = (surface, x, y, z, sx, sy, sz, parent) => {
    const shape = mesh(new THREE.SphereGeometry(1, 14, 10), surface, x, y, z, parent);
    shape.scale.set(sx, sy, sz);
    return shape;
  };

  box(cream, 0, 2.0, -4.15, 10.2, 4.0, .15);
  box(plaster, 4.65, 2.0, -.5, .16, 4.0, 7.7);
  box(plaster, -4.65, 2.0, -.5, .16, 4.0, 7.7);
  box(wood, 0, -.07, -.3, 10, .15, 8.4);
  const plankMaterials = ['#987e67', '#a68870', '#aa8d71', '#947861'].map((color) => material(color));
  for (let i = 0; i < 20; i++) {
    box(plankMaterials[i % plankMaterials.length], -4.50 + i * .475, .009, -.3, .461, .022, 8.15);
  }
  box(sage, 0, .49, -4.03, 9.2, .96, .12);
  box(darkSage, 0, .98, -3.92, 9.25, .07, .23);
  for (let i = 0; i < 27; i++) box(darkSage, -4.48 + i * .344, .5, -3.96, .022, .91, .016);

  // A painted coastal view sits behind the window frame.
  box(glass, 1.63, 2.22, -3.99, 2.90, 1.77, .064);
  const windowSea = material('#749989', { emissive: '#3c655d', emissiveIntensity: .44 });
  const windowHaze = material('#a9bdb4');
  box(windowSea, 1.63, 1.77, -3.944, 2.88, .78, .013);
  for (let i = 0; i < 16; i++) {
    const x = .37 + ((i * .673) % 2.47);
    box(windowHaze, x, 1.43 + (i * .043), -3.935, .15 + i % 3 * .12, .009, .012);
  }
  const tinySail = mesh(new THREE.ConeGeometry(.11, .23, 3), cream, 2.36, 1.92, -3.905);
  tinySail.scale.z = .12;
  for (const x of [.17, 1.63, 3.09]) box(cream, x, 2.22, -3.86, .10, 1.87, .14);
  for (const y of [1.34, 2.18, 3.11]) box(cream, 1.63, y, -3.86, 3.01, .105, .15);
  box(wood, 1.63, 1.30, -3.79, 3.19, .11, .38);

  const pottery = ['#a26156', '#5c837b', '#d6ab70', '#8b817a'].map((color) => material(color));
  for (const y of [1.63, 2.38]) {
    box(wood, -2.36, y, -3.75, 2.44, .09, .50);
    for (const x of [-3.36, -1.36]) box(darkSage, x, y - .17, -3.93, .09, .3, .16);
    for (let i = 0; i < 5; i++) {
      const h = .14 + (i * .07 % .20);
      cylinder(pottery[(i + (y < 2 ? 1 : 0)) % 4], -3.22 + i * .41, y + .05 + h / 2, -3.68, .12, .10, h);
      cylinder(cream, -3.22 + i * .41, y + .05 + h, -3.68, .10, .10, .025);
    }
  }
  for (const [x, z, shade] of [[-2.87, -1.36, pottery[2]], [2.94, -1.40, pottery[1]]]) {
    cylinder(wood, x, .72, z, .56, .56, .075);
    cylinder(darkSage, x, .35, z, .08, .14, .65);
    cylinder(brass, x, .047, z, .29, .33, .06);
    oval(shade, x, .82, z, .12, .085, .11);
  }

  // The guest stands behind the serving ledge and faces the player's station.
  box(sage, 0, .43, -.12, 6.60, .79, 1.03);
  box(wood, 0, .846, -.12, 6.73, .12, 1.18);
  box(cream, 0, .924, -.50, 6.72, .10, .33);
  box(darkSage, 0, .75, .43, 6.59, .064, .034);
  const visitors = Array.from({ length: 8 }, (_, i) => createVisitor(i));
  for (const visitor of visitors) {
    visitor.root.position.set(.08, .01, -.94);
    visitor.root.rotation.y = 0;
    visitor.root.visible = false;
    scene.add(visitor.root);
  }

  // Cutting board and enamel skillet sit within reach in the foreground.
  box(sage, 0, .44, 2.01, 5.47, .84, 1.07);
  box(stone, 0, .886, 2.01, 5.62, .108, 1.18);
  box(cream, 0, .906, 2.603, 5.57, .05, .025);
  box(darkSage, -.85, .95, 2.08, 1.22, .026, .71);
  const board = box(wood, -.85, .985, 2.07, 1.02, .058, .58);
  board.rotation.y = -.13;
  box(metal, -.22, 1.019, 2.04, .081, .027, .34).rotation.y = -.42;
  box(wood, -.30, 1.026, 2.26, .062, .048, .17).rotation.y = -.42;
  cylinder(cream, -1.52, .957, 2.06, .29, .23, .044);
  cylinder(pottery[1], -1.52, .983, 2.06, .24, .22, .022);

  box(metal, .81, .968, 1.96, 1.43, .08, .91);
  const grate = mesh(new THREE.TorusGeometry(.30,.029, 8, 32), metal, .76, 1.023, 1.88);
  grate.rotation.x = -Math.PI / 2;
  const glow = mesh(new THREE.TorusGeometry(.235,.026, 8, 32), flame, .76, 1.024, 1.88);
  glow.rotation.x = -Math.PI / 2;
  glow.visible = false;
  const pan = mesh(new THREE.LatheGeometry([
    new THREE.Vector2(0, 0), new THREE.Vector2(.25, 0), new THREE.Vector2(.33, .065),
    new THREE.Vector2(.34, .126), new THREE.Vector2(.32, .129), new THREE.Vector2(.282, .044),
    new THREE.Vector2(0, .040),
  ], 36), panBase, .76, 1.052, 1.88);
  box(metal, 1.11, 1.14, 2.17, .15, .062, .41).rotation.y = .68;
  box(wood, 1.27, 1.14, 2.34, .112, .078, .25).rotation.y = .68;
  cylinder(brass, 1.42, 1.028, 2.20, .076, .076, .043);
  const panFood = ['#b6a45f', '#ac6d50', '#698957', '#dfc677'].map((color) => material(color));
  const produce = Array.from({ length: 11 }, (_, i) => oval(panFood[i % 4],
    -.66 + (i * .31 % .61) - .25, 1.036, 1.91 + (i * .19 % .32), .075, .052, .067));
  const simmer = Array.from({ length: 10 }, (_, i) => oval(panFood[i % 4],
    0.76 + Math.sin(i * 2.4) * .19, 1.111, 1.88 + Math.cos(i * 2.4) * .20, .068, .035, .063));
  const steam = Array.from({ length: 7 }, () => oval(steamMat.clone(), .76, 1.1, 1.88, .04, .04, .04));

  const meal = new THREE.Group();
  scene.add(meal);
  cylinder(cream, .06, .97, -.43, .25, .17, .053, meal);
  cylinder(pottery[1], .06, .999, -.43, .198, .18, .024, meal);
  const cooked = material('#dba65e');
  oval(cooked, .06, 1.019, -.432, .15, .037, .125, meal);
  for (let i = 0; i < 5; i++) {
    oval(panFood[(i + 1) % 4], .06 + Math.sin(i * 2.4) * .085, 1.044,
      -.43 + Math.cos(i * 2.4) * .065, .024, .012, .02, meal);
  }
  meal.visible = false;

  const clickTargets = [];
  const invisible = new THREE.MeshBasicMaterial({ visible: false });
  for (const [key, placement] of [
    ['meal', [.06, 1.0, -.43, .61, .21, .51]],
    ['guest', [.08, 1.41, -.88, 1.08, 1.60, .70]],
    ['stove', [.87, 1.08, 1.98, 1.25, .35, .87]],
    ['prep', [-.85, 1.02, 2.05, 1.27, .22, .68]],
  ]) {
    const target = box(invisible, ...placement);
    target.name = key;
    clickTargets.push(target);
  }

  applyPaintSurface(scene);
  const raycaster = new THREE.Raycaster();
  const cursor = new THREE.Vector2();
  let yaw = 0;
  let pitch = 0;
  let currentSlot = -1;

  function aim() {
    camera.lookAt(yaw, 1.10 + pitch, -.10);
    camera.updateMatrixWorld();
  }

  function resize() {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    renderer.setSize(w, h, false);
    painter.resize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function render(time, { seat, cooking, readyDish, weather, phase } = {}) {
    const slot = Number.isInteger(seat) ? seat % visitors.length : -1;
    if (slot !== currentSlot) {
      visitors.forEach((visitor, i) => { visitor.root.visible = i === slot; });
      currentSlot = slot;
    }
    if (slot >= 0) visitors[slot].animate({ time: time + slot * .62 });
    const working = Boolean(cooking);
    glow.visible = working;
    meal.visible = Boolean(readyDish);
    pan.rotation.y = working ? .009 * Math.sin(time * 9) : 0;
    simmer.forEach((piece) => { piece.visible = working; });
    produce.forEach((piece) => { piece.visible = working || slot >= 0; });
    steam.forEach((puff, i) => {
      const rise = (time * .65 + i / steam.length) % 1;
      puff.visible = working;
      puff.position.set(.76 + Math.sin(i * 2.1 + rise * 3) * (.08 + rise * .18),
        1.16 + rise * .65, 1.88 + Math.cos(i * 1.8) * .14);
      puff.scale.set(.034 + rise * .09, .046 + rise * .09, .026 + rise * .065);
      puff.material.opacity = Math.sin(rise * Math.PI) * .22;
    });
    aim();
    painter.render(scene, camera, { weather, phase });
  }

  function look(dx, dy) {
    yaw = THREE.MathUtils.clamp(yaw - dx * .014, -1.45, 1.45);
    pitch = THREE.MathUtils.clamp(pitch + dy * .011, -.49, .48);
  }

  function pick(x, y) {
    const rect = canvas.getBoundingClientRect();
    cursor.set((x - rect.left) / rect.width * 2 - 1, 1 - (y - rect.top) / rect.height * 2);
    raycaster.setFromCamera(cursor, camera);
    const hit = raycaster.intersectObjects(clickTargets, false).find(({ object }) =>
      object.name !== 'meal' || meal.visible);
    return hit?.object.name;
  }

  return { resize, render, look, pick };
}
