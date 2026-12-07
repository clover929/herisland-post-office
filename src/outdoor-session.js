import * as THREE from './assets/three.module.js';
import { applyPaintSurface } from './landscape.js';
import { createPlayer } from './people.js';
import { OUTDOORS, recordOuting } from './outdoors.js';

const courses = {
  swim: { stops: [[-1.8, 2.2], [1.5, 5], [-.8, 8.0]], speed: 2.65,
    guidance: 'Swim with WASD and reach all three pale gold buoys in order.' },
  row: { stops: [[-.35, 2.25], [.85, 5.2], [-.98, 8.1]], speed: 2.0,
    guidance: 'Hold W to row downstream. Steer with A and D, following the buoys around the bend.' },
  climb: { stops: [[-.92, 1.30], [.78, 2.65], [-.20, 4.36]], speed: 1.45,
    guidance: 'Hold W to climb. Move sideways with A and D, reaching all three pale gold holds in order.' },
};

const channel = (distance) => Math.sin(distance * .62 - .47) * 1.18;
const keyDirections = {
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1],
};

function buildScene(kind) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(kind === 'climb' ? '#afc2bd' : '#a9c4ce');
  scene.fog = new THREE.FogExp2(scene.background, .034);
  const fill = new THREE.HemisphereLight('#fff3d5', '#9c908c', 2.0);
  const light = new THREE.DirectionalLight('#fff5d8', 2.1);
  light.position.set(-4, 9, 5);
  scene.add(fill, light);
  const material = (color) => new THREE.MeshStandardMaterial({ color, roughness: .9 });
  const stone = ['#6f7d76', '#97948c', '#a7a48b', '#8d9b7d', '#a59a8f'].map(material);
  const leaves = ['#758f73', '#9fa676', '#67917c', '#9baf85'].map(material);
  const sand = material('#bdb897');
  const water = material(kind === 'row' ? '#78a9a2' : '#82b9b5');
  const ripple = material('#adccc4');
  const yellow = material('#e7b976');
  const ivory = material('#eee5c9');
  const wood = material('#997253');
  const brown = material('#675746');
  const root = new THREE.Group();
  scene.add(root);
  const model = createPlayer(kind);
  root.add(model.root);
  const place = (geometry, surface, position, scale, parent = scene) => {
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.position.set(...position);
    if (scale) mesh.scale.set(...scale);
    parent.add(mesh);
    return mesh;
  };
  const boulder = new THREE.IcosahedronGeometry(1, 1);
  const ball = new THREE.SphereGeometry(1, 15, 10);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const buoy = new THREE.CylinderGeometry(.10, .16, .12, 10);
  const post = new THREE.CylinderGeometry(.012, .024, .34, 9);
  const rings = [];
  const strokes = [];
  const wake = [];
  let paddle;

  if (kind === 'climb') {
    place(box, stone[0], [0, 2.50, -1.62], [6.4, 5.28, 2]);
    place(box, sand, [0, -.19, 1.28], [9.0, .36, 6]);
    for (let i = 0; i < 46; i++) {
      const x = Math.sin(i * 3.12) * 3.01;
      const y = (i * .31 % 4.75) + .18;
      const z = -.7 - .13 * Math.cos(i * 3.6);
      const slab = place(boulder, stone[i % stone.length], [x, y, z], [1.05 + i % 4 * .11, .50 + i % 3 * .14, .59]);
      slab.rotation.z = (i % 8 - 4) * .09;
    }
    for (let i = 0; i < 13; i++) {
      place(boulder, leaves[i % 4], [-3.02 + (i * .57 % 6.5), 5.13 + i % 3 * .12, -.89], [.59, .27, .43]);
    }
  } else {
    model.root.scale.setScalar(kind === 'swim' ? .86 : .69);
    place(box, water, [0, -.15, -4.9], [28, .25, 28]);
    for (let i = 0; i < 70; i++) {
      const x = (i * 1.73 % 17) - 8.5;
      const z = -.4 - (i * .672 % 11.28);
      const stroke = place(ball, i % 3 ? ripple : ivory, [x, -.008 + (i % 4) * .002, z],
        [.13 + i % 5 * .10, .008, .022 + i % 3 * .019]);
      stroke.rotation.y = .23 + Math.sin(i * .93) * .24;
      strokes.push({ stroke, x });
    }
    for (let i = 0; i < 27; i++) {
      const distance = i * .49 - .8;
      for (const side of [-1, 1]) {
        const edge = kind === 'row' ? 2.37 : 5.10;
        const offset = kind === 'row' ? channel(distance) : 0;
        const x = offset + side * (edge + .16 * Math.cos(i * 1.71));
        place(boulder, i % 5 ? sand : stone[i % 5], [x, -.05, -distance], [.63, .27, .88]);
        place(boulder, leaves[i % 4], [x + side * .56, .07, -distance], [.72, .38, .8]);
        if (i % 4 === 1) {
          place(box, wood, [x + side * .87, .37, -distance], [.11, .71, .14]);
          place(boulder, leaves[(i + 1) % 4], [x + side * .87, 1.02, -distance], [.57, .67, .59]);
        }
      }
    }
    for (let i = 0; i < 4; i++) {
      wake.push(place(ball, ivory, [0, .025, 0], [.12, .01, .04]));
    }
    if (kind === 'row') {
      place(ball, brown, [0, .04, 0], [.45, .18, 1.05], root);
      place(ball, wood, [0, .14, 0], [.42, .12, 1.0], root);
      place(box, ivory, [0, .23, .08], [.66, .08, .22], root);
      paddle = new THREE.Group();
      root.add(paddle);
      paddle.position.set(.15, .58, .16);
      place(box, wood, [0, 0, 0], [1.47, .04, .05], paddle);
      place(ball, brown, [.80, 0, 0], [.19, .029, .11], paddle);
      place(ball, brown, [-.80, 0, 0], [.19, .029, .11], paddle);
    }
  }

  for (const [x, distance] of courses[kind].stops) {
    const target = new THREE.Group();
    scene.add(target);
    if (kind === 'climb') {
      target.position.set(x, distance + .64, -.25);
      place(boulder, yellow, [0, 0, 0], [.25, .15, .16], target);
      place(boulder, ivory, [-.10, -.29, 0], [.20, .072, .17], target);
    } else {
      target.position.set(x, .082, -distance);
      place(buoy, yellow, [0, 0, 0], null, target);
      place(post, wood, [0, .18, 0], null, target);
      const flag = place(box, ivory, [.10, .29, 0], [.20, .12, .025], target);
      flag.rotation.z = -.2;
    }
    rings.push(target);
  }
  applyPaintSurface(scene);
  return { scene, root, model, rings, strokes, paddle, wake };
}

export function connectOutdoorSession(state, { sync, notify }) {
  const dialog = document.getElementById('outdoor');
  const canvas = document.getElementById('outdoor-world');
  const title = document.getElementById('outdoor-title');
  const guidance = document.getElementById('outdoor-guidance');
  const progress = document.getElementById('outdoor-progress');
  const closeButton = document.getElementById('close-outdoor');
  const controls = new Set();
  const scenes = new Map();
  let renderer;
  let camera;
  let origin;
  let route;

  function resize() {
    if (!renderer || !dialog.open) return;
    const { clientWidth: width, clientHeight: height } = canvas;
    renderer.setSize(Math.max(1, width), Math.max(1, height), false);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
  }

  function showProgress() {
    const count = courses[route.kind].stops.length;
    progress.textContent = route.stop === count ? 'Complete · ' + count + '/' + count : 'Checkpoint ' + route.stop + '/' + count;
  }

  function open(id, focusOrigin) {
    const activity = OUTDOORS[id];
    if (!activity || dialog.open) return;
    origin = focusOrigin;
    route = { id, kind: activity.kind, x: 0, distance: 0, stop: 0, heading: Math.PI, last: null };
    controls.clear();
    title.textContent = activity.site + ' · ' + activity.name;
    guidance.textContent = courses[route.kind].guidance;
    showProgress();
    dialog.showModal();
    try {
      if (!renderer) {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.45));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        camera = new THREE.PerspectiveCamera(47, 1, .05, 45);
      }
      if (!scenes.has(route.kind)) scenes.set(route.kind, buildScene(route.kind));
      resize();
    } catch (error) {
      console.error(error);
      guidance.textContent = 'This activity could not load. Return to the island and try again.';
    }
    closeButton.focus();
  }

  function render(now) {
    if (!dialog.open || !renderer || !scenes.has(route.kind)) return;
    const { kind } = route;
    const course = courses[kind];
    const assets = scenes.get(kind);
    const dt = route.last === null ? 0 : Math.min(.05, (now - route.last) / 1000);
    route.last = now;
    const direction = [0, 0];
    for (const code of controls) {
      const held = keyDirections[code];
      direction[0] += held[0];
      direction[1] += held[1];
    }
    const moving = Boolean(Math.hypot(...direction) && route.stop < course.stops.length);
    if (moving) {
      const stride = dt * course.speed / Math.hypot(...direction);
      route.distance = THREE.MathUtils.clamp(route.distance + direction[1] * stride, -.18, course.stops.at(-1)[1] + .46);
      const side = kind === 'row' ? channel(route.distance) : 0;
      const width = kind === 'row' ? 1.61 : kind === 'climb' ? 1.95 : 4.2;
      route.x = THREE.MathUtils.clamp(route.x + direction[0] * stride, side - width, side + width);
      if (kind !== 'climb') route.heading = Math.atan2(direction[0], -direction[1]);
      const target = course.stops[route.stop];
      if (Math.hypot(route.x - target[0], route.distance - target[1]) <= .55) {
        route.stop += 1;
        showProgress();
        if (route.stop === course.stops.length) {
          recordOuting(state, route.id);
          sync();
          guidance.textContent = 'Activity complete: ' + OUTDOORS[route.id].name + '. See your Field Notes for the record.';
          notify(guidance.textContent);
        }
      }
    }
    for (const [i, target] of assets.rings.entries()) {
      target.scale.setScalar(i === route.stop ? 1.08 + Math.sin(now * .004) * .13 : .72);
      target.visible = i >= route.stop;
    }
    const wave = Math.sin(now * .003 + route.distance * .65);
    if (kind === 'climb') {
      assets.root.position.set(route.x, route.distance, .03);
      assets.root.rotation.y = Math.PI;
      camera.position.set(route.x * .42 + 1.35, route.distance * .65 + 3.0, 5.5);
      camera.lookAt(route.x * .46, route.distance * .67 + 1.46, -.35);
    } else {
      assets.root.position.set(route.x, kind === 'row' ? .04 + wave * .032 : .08 + wave * .031, -route.distance);
      assets.root.rotation.y = route.heading;
      assets.root.rotation.z = wave * .043;
      assets.model.root.rotation.x = kind === 'swim' ? 1.43 : -.29;
      assets.model.root.position.set(0, kind === 'row' ? .13 : -.01, kind === 'swim' ? -.5 : .12);
      if (assets.paddle) assets.paddle.rotation.set(.06, moving ? Math.sin(now * .009) * .73 : .26,
        .19 + (moving ? Math.cos(now * .009) * .28 : .03));
      camera.position.set(route.x * .47 + .15, 3.55, -route.distance + 5.35);
      camera.lookAt(route.x * .66, .22, -route.distance - 2.02);
      assets.strokes.forEach(({ stroke, x }, i) => { stroke.position.x = x + Math.sin(now * .001 + i) * .13; });
      for (const [i, line] of assets.wake.entries()) {
        const phase = (now * .0009 + i * .24) % 1;
        const spread = (i % 2 ? 1 : -1) * (.25 + phase * .46);
        line.visible = moving;
        line.position.set(route.x + spread, .019, -route.distance + .56 + phase * .5);
        line.scale.x = Math.sin(phase * Math.PI) * .24;
      }
    }
    assets.model.animate({ idle: moving ? 0 : 1, walk: moving ? 1 : 0, dt, time: now / 1000, sailing: kind === 'row', activity: kind });
    renderer.render(assets.scene, camera);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('keydown', (event) => {
    if (!dialog.open || !keyDirections[event.code] || event.altKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    controls.add(event.code);
  });
  window.addEventListener('keyup', (event) => controls.delete(event.code));
  window.addEventListener('blur', () => controls.clear());
  closeButton.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    controls.clear();
    origin?.focus({ preventScroll: true });
  });
  return { dialog, open, render };
}
