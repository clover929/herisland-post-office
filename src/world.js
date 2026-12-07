import * as THREE from './assets/three.module.js';
import { createAtmosphere, applyPaintSurface } from './landscape.js';
import { createPainter } from './painter.js';
import { createArchitecture } from './architecture.js';
import { createPropLibrary, part as propPart } from './props.js';
import { createPlayer, createVisitor } from './people.js';
import { createCat, createSailboat } from './companions.js';
import { BOAT, FLOWERS, PERSON, PET, SOLID, WALK, box, createCollision, disk } from './collision.js';
import { buildOrchard, inPasture, orchardPaths, orchardPoints, orchardRegion, outskirtsGround } from './orchard.js';
import { orchardGrowth } from './orchard-growth.js';
import { buildSports, sportsWalkHeight, stageContestPoint, stagePerformanceSpot } from './sports.js';
import { gradedGround, gradingTrails, inSports, isGradedWalkway, sportsApproach } from './terrain-works.js';
import { buildUplands, coastMultiplier, coreCoastMultiplier, highlandCoast, highlandGround, islandCoast, landOutline, mapData, nearTrailBridge, raisedTrail, uplandBoundary, uplandCoast, uplandCoastMultiplier, uplandGround, uplandPoints, uplandWet } from './uplands.js';
import { buildHighlands, buildHobbyWorkshop, highlandPaths, highlandPoints, hobbyPath, inCoop } from './highlands.js';

const cabinSite = { x: -25.7, z: -2, width: 4.65, depth: 3.9 };
const cabinEntrance = { id: 'coastal-home', name: 'Seaside Cottage', type: 'home', action: 'Enter the cottage',
  x: cabinSite.x, z: cabinSite.z + 3.52, radius: 2.5 };
const townPoints = [
  { id: 'post', name: 'Post Office & Café', type: 'post', x: 0, z: 1 },
  { id: 'shop', name: 'General Store', type: 'shop', x: -12, z: -5 },
  cabinEntrance,
  { id: 'dock', name: 'Sailing Pier', type: 'dock', x: 21, z: 10, sailX: 22.8, sailZ: 13.12, landX: 19.2, landZ: 10 },
  { id: 'grove-mushroom', name: 'Woodland mushrooms', type: 'forage', item: 'mushroom', x: -13, z: -12 },
  { id: 'grove-herb', name: 'Wild herbs', type: 'forage', item: 'herb', x: -18, z: -10 },
  { id: 'grove-berry', name: 'Wild berry bush', type: 'forage', item: 'berry', x: -10, z: -17 },
  { id: 'grove-herb-ridge', name: 'Hillside herbs', type: 'forage', item: 'herb', x: -16, z: -18, sunClosed: true },
  { id: 'grove-mushroom-ridge', name: 'Mushrooms under the pine needles', type: 'forage', item: 'mushroom', x: -7, z: -20, sunClosed: true },
  { id: 'beach-clam', name: 'Beach clams', type: 'forage', item: 'clam', x: -10, z: 16.2 },
  { id: 'beach-clam-low', name: 'Clams left by the tide', type: 'forage', item: 'clam', x: -10, z: 19.6, lowOnly: true },
  { id: 'beach-clam-flat', name: 'Tidal flat clams', type: 'forage', item: 'clam', x: -19, z: 16.9, lowOnly: true },
  { id: 'beach-herb', name: 'Seaside herbs', type: 'forage', item: 'herb', x: -18, z: 13, sunClosed: true },
  { id: 'fish-east', name: 'East Buoy', type: 'fish', x: 30, z: 11 },
  { id: 'fish-north', name: 'Pine Bay Buoy', type: 'fish', x: 26, z: -11 },
  { id: 'fish-south', name: 'Tide Buoy', type: 'fish', x: 15, z: 25 },
];
const establishedPoints = [...townPoints,...uplandPoints];
const establishedClearings = [...establishedPoints,{x:-10.8,z:-25.8}];

const PI2 = Math.PI * 2;
const PERSON_RADIUS = .235;
const MOORED = { x: 22.79, z: 12.14, heading: 1.69 };
const hullDisks = [[-.88,.37],[-.37,.702],[.13,.715],[.61,.531],[.999,.297]];
const roundBody = (radius) => [{ x: 0, z: 0, radius }];
function axialBody(pieces, heading, x = 0, z = 0) {
  const sin = Math.sin(heading);
  const cos = Math.cos(heading);
  return pieces.map(([offset,radius]) => disk(x + sin * offset, z + cos * offset, radius));
}
const hullBody = (heading,x,z) => axialBody(hullDisks,heading,x,z);
const shoreFactor = coastMultiplier;
const shoreRadius = islandCoast;
function townShoreRadius(x,z) {
  const nx=(x+3)/28,nz=(z+5)/27;
  return Math.hypot(nx,nz)/coreCoastMultiplier(Math.atan2(nz,nx));
}
function ease(lo, hi, n) {
  const f = THREE.MathUtils.clamp((n - lo) / (hi - lo), 0, 1);
  return f * f * (3 - 2 * f);
}
function ground(x, z) {
  const r = uplandCoast(x,z);
  const woodland = .94 * Math.exp(-((x + 13) ** 2 + (z + 18) ** 2) / 64);
  const hill = .58 * Math.exp(-((x - 8) ** 2 + (z + 18) ** 2) / 64);
  const meadow = (.12 * Math.sin(x * .22 + z * .31) + .07 * Math.cos(z * .53 - x * .3)) * (1 - ease(.68, .94, r));
  const coast = .22 - 1.06 * ease(.80, 1.065, r) + woodland + hill + meadow;
  const established=z>=-23?coast:uplandGround(x,z,coast,r);
  const highlandRadius=highlandCoast(x,z);
  const highlands=highlandGround(x,z,established,r,highlandRadius);
  return gradedGround(x,z,outskirtsGround(x,z,highlands,highlandRadius,shoreRadius(x,z)),uplandWet);
}
function onPier(x, z, margin = 0) {
  return x > 17.2-margin && x < 24+margin && z > 8.9-margin && z < 11.25+margin;
}
function walkHeight(x, z) {
  const land = ground(x, z);
  if (onPier(x,z)) return Math.max(land,.29);
  if (x > 15.7 && x <= 17.2 && z > 8.9 && z < 11.25) return THREE.MathUtils.lerp(land,.29,ease(15.7,17.2,x));
  return sportsWalkHeight(x,z,raisedTrail(x,z,land));
}
function rng(seed) {
  let s = seed;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const color = (hex) => new THREE.Color(hex);

export function createWorld(canvas, reportProgress = () => {}) {
  const points=[...establishedPoints,...highlandPoints,...orchardPoints,stageContestPoint].map(point=>({...point}));
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.10;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#b6cbd7', 19, 92);
  const camera = new THREE.PerspectiveCamera(47, 1, .13, 280);
  const sun = new THREE.DirectionalLight('#ffedc8', 2.05);
  sun.position.set(-15, 29, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -27;
  sun.shadow.camera.right = 27;
  sun.shadow.camera.top = 28;
  sun.shadow.camera.bottom = -28;
  sun.shadow.camera.far = 78;
  sun.shadow.normalBias = .04;
  sun.shadow.bias = -.00015;
  sun.shadow.radius = 2.5;
  const ambient = new THREE.HemisphereLight('#e2edfa', '#a8a5b1', 1.81);
  scene.add(sun,sun.target,ambient);
  const painter = createPainter(renderer);

  const random = rng(14489);
  const uplandRandom = rng(994120);
  const terrainRandom = rng(994120);
  const ridgeRandom = rng(111307);
  const orchardRandom = rng(329557);
  const worksRandom = rng(464072);
  const workshopRandom = rng(19264);
  const cabinRandom = rng(24690);
  const obstacles = [];
  const collision = createCollision();
  const markers = [];
  const props = createPropLibrary();
  let marineActive = false;
  let waterline = -.69;
  const woodPart = (shade, location, size, angles) => propPart(props.wood, shade, location, size, angles);
  function groupAt(x, y, z, parent = scene) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  }
  function propBox(node, halfX, halfZ, offsetX = 0, offsetZ = 0, layer = WALK) {
    const origin = node.localToWorld(new THREE.Vector3(offsetX,0,offsetZ));
    const direction = node.getWorldDirection(new THREE.Vector3());
    collision.add(box(origin.x,origin.z,halfX,halfZ,Math.atan2(direction.x,direction.z)), layer);
  }
  const temp = new THREE.Object3D();
  function instanceSet(geometry, entries, cast) {
    if (!entries.length) return;
    const obj = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }), entries.length);
    for (const [index, entry] of entries.entries()) {
      const [x, y, z, sx, sy, sz, hue, heading = 0] = entry;
      temp.position.set(x, y, z);
      temp.scale.set(sx, sy, sz);
      temp.rotation.set(0, heading, 0);
      temp.updateMatrix();
      obj.setMatrixAt(index, temp.matrix);
      obj.setColorAt(index, color(hue));
    }
    obj.instanceMatrix.needsUpdate = true;
    obj.instanceColor.needsUpdate = true;
    obj.castShadow = cast;
    obj.receiveShadow = true;
    scene.add(obj);
  }
  const atmosphere = createAtmosphere(scene, sun, ambient);

  const grass = color('#a1ae7e');
  const hillGreen = color('#75927b');
  const sand = color('#dbc9a6');
  const wetSand = color('#a2afa7');
  const lavender = color('#879392');
  const warmMoss = color('#b8ad75');
  const top = { positions: [], colors: [], triangles: [] };
  const segments = 372;
  const loops = 165;
  // Keep the town's existing placements independent of the larger terrain mesh.
  for (let i=0;i<128*46;i++) random();
  // Preserve the first expansion's seed independent of the new mountain terrain resolution.
  for (let i=0;i<220*77;i++) uplandRandom();
  for (let j = 0; j <= loops; j++) {
    const fraction = j / loops * 1.11;
    for (let i = 0; i < segments; i++) {
      const angle = i / segments * PI2;
      const extent = fraction * shoreFactor(angle);
      const x = -3 + Math.cos(angle) * extent * 28;
      const z = -5 + Math.sin(angle) * extent * 27;
      const shade = .23 + .19 * Math.sin(x * .2 + z * .33) + .09 * Math.sin(z * .92 + Math.sin(x) * 1.1);
      const mottling = Math.sin(x * .83 + z * .61) * Math.cos(z * 1.16 - x * .42);
      const shadeAt = grass.clone().lerp(hillGreen, shade);
      shadeAt.lerp(mottling < 0 ? lavender : warmMoss, .28 * Math.abs(mottling));
      shadeAt.lerp(sand, ease(.765, .874, fraction)).lerp(wetSand, ease(.932, 1.03, fraction));
      const height = ground(x,z);
      if (z<-24) {
        const steep = Math.max(Math.abs(ground(x+.38,z)-height),Math.abs(ground(x,z+.38)-height));
        const cliff = ease(.12,.60,steep) * (.60+.25*mottling);
        shadeAt.lerp(lavender,cliff).lerp(warmMoss,ease(1.5,4.8,height)*.16);
        if(uplandWet(x,z,.11)) shadeAt.lerp(wetSand,.51);
      }
      shadeAt.multiplyScalar(.95 + terrainRandom() * .10);
      top.positions.push(x, height, z);
      top.colors.push(shadeAt.r, shadeAt.g, shadeAt.b);
      if (j > 0) {
        const a = (j - 1) * segments + i;
        const b = (j - 1) * segments + (i + 1) % segments;
        top.triangles.push(a, b, b + segments, a, b + segments, a + segments);
      }
    }
  }
  const islandGeometry = new THREE.BufferGeometry();
  islandGeometry.setAttribute('position', new THREE.Float32BufferAttribute(top.positions, 3));
  islandGeometry.setAttribute('color', new THREE.Float32BufferAttribute(top.colors, 3));
  islandGeometry.setIndex(top.triangles);
  islandGeometry.computeVertexNormals();
  const island = new THREE.Mesh(islandGeometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  island.material.userData.paintSurface = 'terrain';
  island.receiveShadow = true;
  scene.add(island);
  reportProgress(.41, 'Coast and terrain ready');

  const paths = [];
  function path(anchors, width, hue, randomize = random) {
    const curve = new THREE.CatmullRomCurve3(anchors.map(([x,z]) => new THREE.Vector3(x, 0, z)));
    const sampleCount = Math.ceil(curve.getLength() * 3.3);
    const positions = [];
    const colors = [];
    const uvs = [];
    const triangles = [];
    for (let i = 0; i <= sampleCount; i++) {
      const ratio = i / sampleCount;
      const point = curve.getPointAt(ratio);
      const tangent = curve.getTangentAt(ratio);
      const half = width * (.93 + Math.sin(i * .57) * .035 + Math.sin(i * .21) * .062) * .5;
      for (const side of [-1, -.53, .05, .57, 1]) {
        const px = point.x - tangent.z * side * half;
        const pz = point.z + tangent.x * side * half;
        const tint = color(hue).multiplyScalar(.88 + .14 * (1 - Math.abs(side)) + randomize() * .10);
        positions.push(px, ground(px, pz) + .038, pz);
        colors.push(tint.r, tint.g, tint.b);
        uvs.push(ratio, (side + 1) * .5);
      }
      if (i > 0) {
        for (let c = 0; c < 4; c++) {
          const a = (i - 1) * 5 + c;
          triangles.push(a, a + 1, a + 6, a, a + 6, a + 5);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(triangles);
    geo.computeVertexNormals();
    const surface = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 1, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    }));
    surface.material.userData.paintSurface = 'path';
    surface.receiveShadow = true;
    scene.add(surface);
    paths.push({ width, samples: curve.getSpacedPoints(sampleCount), randomize });
  }
  path([[-8, 18], [-4, 14], [-1, 10.8], [0, 7], [0, 3], [0, -.9]], 3.7, '#dec9a4');
  path([[20.3,10],[18,9.83],[15,8.9],[10,7.1],[6.1,4.32],[1.0,3.2],[-3.4,3.08],[-7.15,2.65],
    [-10.25,1.95],[-12.02,.39],[-12.74,-1.56],[-12.98,-3.18],[-12.6,-4.55]], 2.7, '#d9c4a5');
  path([[-12.98,-3.18],[-15.07,-3.17],[-16.38,-4.65],[-17.07,-7.09],[-16.88,-9.26],
    [-15.7,-12.1],[-13,-15.7],[-10,-18.5],[-6,-22]], 1.56, '#c7bb91');
  path([[7.8,5.3],[6.57,3.42],[6.37,1.3],[6.0,-1.8],[5.95,-4.75],[6.35,-7.72],
    [8.23,-9.27],[11.0,-9.39],[13.3,-8.78],[15.09,-8.65]], 1.76, '#cdc1a0');
  path([[-3.6,13.6],[-8,11.6],[-13,11.4],[-18,13]],1.42,'#d2bb97');
  path(hobbyPath.points,hobbyPath.width,hobbyPath.color,workshopRandom);
  path([[-12.02,.39],[-14.98,.82],[-18.1,1.52],[-21.2,2.1],[-23.9,2.22],[-25.15,2.04],
    [cabinEntrance.x,cabinEntrance.z]],1.45,'#ddc2a0',cabinRandom);
  const townPaths = paths.filter(pathway=>pathway.randomize===random);
  path([[-6,-22],[-9.0,-25.35],[-12.6,-27.5],[-15.4,-29.8],[-18.1,-32.2],[-20.9,-34.0]],1.8,'#d3bb99',uplandRandom);
  path([[-15.4,-29.8],[-19.8,-28.7],[-25.0,-31.5],[-32.0,-35.1]],1.55,'#cab795',uplandRandom);
  path([[-9.0,-25.35],[-7.1,-29.0],[-5.9,-32.0],[-4.55,-34.4],[-1.42,-32.18],[.25,-32.1],[.25,-32.8]],1.42,'#c9bb96',uplandRandom);
  path([[.25,-39.24],[-2.55,-40.48],[-6.65,-42.44],[-10.60,-45.76],[-16,-49.29],[-22.40,-50.30],[-28.7,-50.45],[-34.4,-50.76]],1.40,'#c8b795',uplandRandom);
  const establishedPaths=paths.slice();
  const sportsPaths = [];
  for(const trail of gradingTrails) {
    path(trail.points,trail.width,trail.color,worksRandom);
    if (trail === sportsApproach) sportsPaths.push(paths.at(-1));
  }
  for(const trail of highlandPaths)path(trail.points,trail.width,trail.color,ridgeRandom);
  for(const trail of orchardPaths)path(trail.points,trail.width,trail.color,orchardRandom);
  function nearPath(x,z,margin=0,routes=paths) {
    return routes.some(({width,samples}) => samples.some(p=>Math.abs(p.x-x)<width*.5+margin && Math.abs(p.z-z)<width*.5+margin));
  }
  function nearTravelSurface(x,z,extent) {
    const margin = extent + PERSON_RADIUS;
    return onPier(x,z,margin) || nearTrailBridge(x,z,margin) || paths.some(({width,samples}) => {
      const reach = width*.52 + margin;
      return samples.some(p => (p.x-x)**2 + (p.z-z)**2 < reach*reach);
    });
  }
  function groundsClear(x,z) {
    return z < -32 && (inSports(x,z) || inCoop(x,z) || (x>-54.46 && x<-42.56 && z>-67.42 && z<-56.36) || isGradedWalkway(x,z,.53));
  }
  function withinCabinLot(x,z,margin) {
    return Math.abs(x-cabinSite.x) < cabinSite.width*.5+margin && Math.abs(z-cabinSite.z) < cabinSite.depth*.5+margin;
  }

  const { house, dock } = createArchitecture(renderer, groupAt, ground, walkHeight, obstacles);
  const post = house(0, -4.35, { w: 7.5, d: 4.9, h: 3.2, wall: '#d99f83', roof: '#69818b', trim: '#e4c7a4', door: '#975e5b', shutter: '#729286', role: 'post', arch: true });
  const store = house(-12, -8.26, { w: 4.75, d: 4.56, h: 2.79, wall: '#c4a465', roof: '#788777', trim: '#ddc99d', door: '#697d69', shutter: '#a78957', role: 'store' });
  const cabin = house(cabinSite.x, cabinSite.z, { w: cabinSite.width, d: cabinSite.depth, h: 2.52, wall: '#9ba68e', roof: '#527b7c', trim: '#e3d3ae', door: '#a36959', shutter: '#5c827a', role: 'home', arch: true });
  const cabinObstacle = obstacles.at(-1);
  house(10.65, -5.08, { w: 4.1, d: 3.55, h: 2.39, wall: '#d0b18a', roof: '#9b7267', trim: '#e9cb9f', door: '#6b867d', shutter: '#929777' });
  house(-5.89, -6.67, { w: 3.35, d: 3.57, h: 2.52, wall: '#b3b293', roof: '#697e81', trim: '#d9c5a5', door: '#a56b59', shutter: '#b18a60', arch: true });
  house(15.02, -12.17, { w: 4.02, d: 3.61, h: 2.54, wall: '#acb28e', roof: '#667a70', trim: '#d5c5a0', door: '#678878', shutter: '#aca174' });
  house(17.05, -.71, { w: 3.31, d: 3.26, h: 2.3, wall: '#bba29e', roof: '#687d8b', trim: '#dcc4aa', door: '#955f66', shutter: '#8d9a83', arch: true });
  const townBuildings=obstacles.slice();
  buildHobbyWorkshop({scene,props,ground,house,
    solid:(x,z,hx,hz,heading)=>collision.add(box(x,z,hx,hz,heading)),
  });
  function registerBuilding(building) {
    const { x,z } = building;
    const halfX = building.hx - .29;
    const halfZ = building.hz - .23;
    collision.add(box(x,z,halfX + .07,halfZ + .078));
    collision.add(box(x,z + halfZ + .487,.82,.315));
    for (const side of [-1,1]) {
      collision.add(box(x+side*(halfX+.098),z+.25,.105,.47), PERSON);
      collision.add(box(x+side*halfX*.59,z+halfZ+.129,.55,.103), PERSON);
    }
  }
  for (const building of obstacles) registerBuilding(building);

  function boxPlant(parent, x, y, z, size, leaves = '#6a8460') {
    const planter = groupAt(x, y, z, parent);
    planter.scale.setScalar(size);
    const parts = [
      propPart(props.squarePot, '#b4795d', [0,0,0], [.47,.36,.47]),
      propPart(props.squareDirt, '#73614c', [0,.235,0], [.396,.23,.391]),
      propPart(props.shrub, leaves, [.021,.298,.029], [.25,.208,.214], [.04,.43,.04]),
    ];
    for (let i = 0; i < 9; i++) {
      const angle = i * 2.399;
      const x = Math.cos(angle) * .14;
      const z = Math.sin(angle) * .14;
      parts.push(propPart(props.leaf, ['#789457','#a9ad65',leaves][i%3], [x,.37,z], [.23,.197,.24], [.56,angle,.30]));
      if (i % 3 === 0) parts.push(propPart(props.bloom, i ? '#d8b786' : '#b87679', [x,.486,z], [.047,.068,.047], [.32,angle,.12]));
    }
    props.add(planter, parts);
    propBox(planter,.237*size,.237*size);
    propBox(planter,.283*size,.257*size,0,0,PERSON);
  }
  boxPlant(post, -1.04, .03, 2.9, 1.19);
  boxPlant(post, 2.96, .03, 2.86, 1.54, '#819258');
  boxPlant(post, -2.84, .03, 2.84, 1.48, '#8b925a');
  boxPlant(store, 1.44, .03, 2.63, .92);
  boxPlant(cabin, -1.55, .02, 2.23, .96, '#829779');
  boxPlant(cabin, 1.63, .03, 2.17, 1.13, '#6f8d73');

  function bench(x, z, turn, facing = '#b68d63') {
    const station = groupAt(x, ground(x, z), z);
    station.rotation.y = turn;
    const parts = [];
    for (const side of [-1, 1]) {
      const x = side * .67;
      parts.push(propPart(props.benchFoot, '#747668', [x,0,0]));
      parts.push(propPart(props.benchFoot, '#747668', [x,0,0], [1,1,1], [0,Math.PI,0]));
      parts.push(propPart(props.seatingArm, '#7b7967', [x,0,0]));
      parts.push(woodPart('#947959', [x,.505,-.205], [.065,.53,.069], [-.13,0,0]));
    }
    for (let i = 0; i < 3; i++) {
      parts.push(woodPart(i === 1 ? '#bf986c' : facing, [0,.355,-.150+i*.15], [1.74,.074,.133], [(i-1)*.045,0,0]));
    }
    parts.push(woodPart('#c09a70', [0,.70,-.234], [1.72,.168,.071], [-.11,0,0]));
    parts.push(woodPart(facing, [0,.516,-.212], [1.67,.126,.066], [-.12,0,0]));
    props.add(station, parts);
    propBox(station,.872,.261,0,-.034);
  }
  bench(3.52, .67, -.15);
  bench(-3.68, 5.31, .38);
  bench(17.01, 7.3, -.38);

  function cafeChair(table, side) {
    const chair = groupAt(side * .64, 0, 0, table);
    chair.rotation.y = -side * Math.PI / 2;
    const parts = [
      woodPart('#b9936d', [0,.32,.006], [.365,.068,.38]),
      woodPart('#b99a77', [0,.543,-.18], [.32,.057,.049], [-.16,0,0]),
      woodPart('#ac8766', [0,.626,-.19], [.36,.081,.047], [-.16,0,0]),
    ];
    for (const x of [-.132,.132]) {
      parts.push(propPart(props.chairFoot, '#8d7863', [x,0,.112]));
      parts.push(propPart(props.chairFoot, '#8d7863', [x,0,-.11], [1,1,1], [0,Math.PI,0]));
      parts.push(woodPart('#987d63', [x,.485,-.167], [.042,.35,.046], [-.16,0,0]));
    }
    props.add(chair, parts);
    propBox(chair,.183,.198,0,-.009);
  }
  function cafeTable(x, z, angle) {
    const table = groupAt(x, ground(x,z), z);
    table.rotation.y = angle;
    const parts = [
      propPart(props.pipe, '#957d64', [0,.03,0], [.21,.64,.21]),
      woodPart('#ad8867', [0,.688,0], [.77,.104,.73]),
      propPart(props.pot, '#b47163', [.146,.756,.056], [.113,.119,.113]),
      propPart(props.dirt, '#77614e', [.146,.846,.056], [.102,.056,.102]),
    ];
    for (let i = 0; i < 4; i++) {
      const angle = i * Math.PI / 2;
      parts.push(propPart(props.tabletopLeg, '#927b61', [0,0,0], [1,1,1], [0,angle,0]));
      parts.push(woodPart(i % 2 ? '#d6b68d' : '#d0ab82', [0,.752,-.27+i*.18], [.752,.040,.176]));
      parts.push(propPart(props.leaf, i % 2 ? '#929a57' : '#668750', [.146,.847,.056], [.142,.153,.14], [.52,angle,.32]));
    }
    parts.push(propPart(props.bloom, '#e3cc8d', [.14,.998,.05], [.037,.052,.037]));
    props.add(table, parts);
    propBox(table,.385,.366);
    for (const side of [-1,1]) cafeChair(table, side);
  }
  cafeTable(4.42,1.40,.32);
  cafeTable(4.23,-.23,-.12);

  function fenceLine(x, z, length, angle) {
    const y = ground(x,z);
    const fence = groupAt(x, y, z);
    fence.rotation.y = angle;
    const count = Math.round(length / 1.25);
    const span = length / count;
    const parts = [];
    const base = offset => ground(x + Math.cos(angle) * offset, z - Math.sin(angle) * offset) - y;
    for (let i = 0; i <= count; i++) {
      const offset = i * span;
      const rise = base(offset);
      parts.push(woodPart(i%2 ? '#ae997c' : '#b9a184', [offset,rise+.345,0], [.154,.74,.151], [0,.12,(i%3-1)*.043]));
      parts.push(woodPart('#d1b98f', [offset,rise+.725,0], [.174,.083,.179], [.19,.05,0]));
      if (i === count) continue;
      const tilt = Math.atan2(base(offset + span) - rise, span);
      for (const height of [.33,.53]) {
        parts.push(woodPart(height > .4 ? '#cdb794' : '#bea786',
          [offset + span / 2, (rise + base(offset+span))/2 + height, -.006],
          [span + .08,.082,.072], [0,0,tilt]));
      }
    }
    props.add(fence, parts);
    propBox(fence,length*.5+.035,.05,length*.5);
    for (let i = 0; i <= count; i++) propBox(fence,.087,.09,i*span);
  }
  fenceLine(-4.28, -2.37, 2.85, -Math.PI / 2);
  fenceLine(8.75, 3.98, 3.6, -.36);
  fenceLine(-7.95, 8.85, 4.1, .21);
  fenceLine(17.3, 6.05, 2.7, -.38);

  const mailbox = groupAt(-2.35, ground(-2.35, 1.16), 1.16);
  mailbox.rotation.y = -.17;
  props.add(mailbox, [
    propPart(props.pipe, '#687466', [0,.014,0], [.29,.69,.29]),
    woodPart('#a45859', [0,.856,0], [.63,.47,.59]),
    woodPart('#bd6969', [0,1.055,-.004], [.67,.136,.631]),
    woodPart('#c88077', [0,1.106,-.014], [.523,.067,.568]),
    woodPart('#bc6f68', [0,.84,.283], [.548,.351,.073]),
    woodPart('#e9c79c', [0,.91,.326], [.387,.075,.032]),
    woodPart('#675454', [0,.914,.347], [.301,.026,.012]),
    woodPart('#d09372', [0,.782,.326], [.143,.050,.024]),
    propPart(props.bead, '#d6ac74', [.187,.79,.336], [.053,.055,.029], [Math.PI/2,0,0]),
  ]);
  collision.add(disk(-2.35,1.16,.145));
  propBox(mailbox,.335,.322,0,.014,PERSON);
  const crate = groupAt(-14.05, ground(-14.05, -5.37), -5.37);
  crate.rotation.y = .132;
  const crateParts = [woodPart('#926b4d', [0,.05,0], [.68,.073,.58])];
  for (const side of [-1,1]) {
    for (const j of [.119,.219,.324]) {
      crateParts.push(woodPart(j === .219 ? '#ad8558' : '#ba9465', [0,j,side*.263], [.662,.088,.063]));
      crateParts.push(woodPart('#ae865b', [side*.306,j,0], [.062,.089,.553]));
    }
    for (const z of [-.259,.259]) crateParts.push(woodPart('#c09968', [side*.302,.181,z], [.059,.362,.065]));
  }
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * .15;
    const y = .405 + (i % 3) * .018;
    const z = i % 2 ? .065 : -.027;
    crateParts.push(propPart(props.fruit, ['#cb7865','#d79564','#ddaa63'][i%3], [x,y,z], [.181,.201,.179], [i*.12,i*.51,i*.11]));
    crateParts.push(propPart(props.leaf, '#778e54', [x,y+.077,z], [.073,.099,.1], [1.15,i*2.399,i*.32]));
  }
  props.add(crate, crateParts);
  propBox(crate,.342,.291);

  dock();
  collision.add(box(19.82,10,4.11,1.16),BOAT);
  collision.add(box(18.18,8.6,.073,.072,-.48));
  collision.add(box(18.18,8.6,.806,.069,-.48),PERSON);
  for (const edge of [-1, 1]) {
    for (let i=0;i<4;i++) collision.add(box(18.08+i*1.87,10+edge*1.03,.147,.137), SOLID);
  }
  for (const footprint of hullBody(MOORED.heading,MOORED.x,MOORED.z)) {
    collision.add(footprint,WALK,() => !marineActive);
  }

  const clusters = [];
  const trees = [];
  const rocks = [];
  const trunks = [];
  const grassDabs = [];
  const sandDabs = [];
  const blossoms = [];
  const centers = [];
  const stems = [];
  const treeGreens = ['#748d69', '#94a77a', '#789580', '#648678', '#aaa778', '#90a176'];
  const dabGreens = ['#9db485', '#b2af7e', '#819c80', '#bfbb8d', '#9da38c', '#788e7f', '#a4af83'];
  function growShrub(shrub, radius) {
    const [x,,z,scale] = shrub;
    if (withinCabinLot(x,z,scale+.13) || nearTravelSurface(x,z,scale*1.15)) return;
    clusters.push(shrub);
    collision.add(disk(x,z,radius));
  }
  function growTree(x, z, scale, seed, vary = random) {
    const y = ground(x, z);
    const s = scale;
    const branches = [];
    for (let i = 0; i < 5; i++) {
      const a = i * 2.399 + seed;
      const distance = i === 0 ? 0 : .55 + vary() * .29;
      const tall = i === 0 ? 1.12 : .96;
      branches.push([x + Math.cos(a)*s*distance, y + (i === 0 ? 2.86 : 1.89 + vary()*.73)*s, z + Math.sin(a)*s*distance, (1.0 + vary()*.27)*s, tall*s, (1.04 + vary()*.26)*s, treeGreens[Math.floor(vary()*treeGreens.length)], a]);
    }
    if (withinCabinLot(x,z,s+.36) || nearTravelSurface(x,z,s*.29)) return;
    trunks.push([x, y, z, s, s, s, '#877457', seed]);
    trees.push(...branches);
    obstacles.push({ x, z, radius: Math.max(.24, .24*s) });
    collision.add(disk(x,z,.228*s));
    collision.add(disk(x + Math.cos(seed) * .045*s,z - Math.sin(seed)*.045*s,.202*s),PERSON);
  }
  growTree(-5.25, .22, 1.03, .3);
  growTree(9.35, 1.80, .88, 2.4);
  growTree(3.79, -8.6, 1.08, 1.8);
  growTree(11.73, -3.18, .97, 2.88);
  growTree(-8.68, 6.73, .95, 3.44);
  growTree(8.59, 10.18, .92, .34);
  growTree(14.98, 5.78, .79, 3.1);
  for (let i = 0; i < 105; i++) {
    const x = -28 + random() * 48;
    const z = -28 + random() * 20;
    const isGrove = x < -4 && z < -9;
    const isNorthernRidge = z < -16 && x > -4;
    if (!(isGrove || isNorthernRidge) || townShoreRadius(x,z)>.825 || nearPath(x,z,.6,townPaths) || townPoints.some(p=>Math.hypot(p.x-x,p.z-z)<1.5) || obstacles.some(o=>o!==cabinObstacle&&Math.hypot(o.x-x,o.z-z)<1.22+(o.hx||0))) continue;
    growTree(x, z, .78 + random() * .62, random() * PI2);
  }
  for (let i = 0; i < 1880; i++) {
    const x = -29 + random() * 51;
    const z = -28.3 + random() * 52;
    const rad=townShoreRadius(x,z);
    if (rad > 1.025 || nearPath(x,z,.05,townPaths)) continue;
    const isSand = rad > .845;
    const hue = isSand ? ['#e9cda9', '#e0c6a4', '#bfab90', '#ded1ae'][Math.floor(random()*4)] : dabGreens[Math.floor(random()*dabGreens.length)];
    const dabs = isSand ? sandDabs : grassDabs;
    dabs.push([x, ground(x,z)+.031, z, .15+random()*.65, .024+random()*.032, .04+random()*.21, hue, (random()-.5)*.77]);
    if (!isSand && random() < .073) {
      const size = .10 + random()*.21;
      growShrub([x, ground(x,z)+size*.76,z, size*.99,size,size*.75,treeGreens[Math.floor(random()*treeGreens.length)],random()*PI2],size*.87);
    }
  }
  for (let i = 0; i < 180; i++) {
    const x = -19 + random() * 38;
    const z = -9 + random() * 26;
    if (townShoreRadius(x,z)>.785 || nearPath(x,z,.04,townPaths) || townBuildings.some(o=>Math.abs(o.x-x)<o.hx && Math.abs(o.z-z)<o.hz)) continue;
    for (let j = 0; j < 2 + random()*4; j++) {
      const fx = x + (random() - .5) * .75;
      const fz = z + (random() - .5) * .68;
      const y = ground(fx,fz);
      const h = .08+random()*.16;
      stems.push([fx,y+h*.5,fz,.021,h,.020,'#6f8659',i*.36]);
      collision.add(disk(fx,fz,.046),FLOWERS);
      blossoms.push([fx,y+h,fz,.055+random()*.048,.046,.057+random()*.048,['#cd8c92','#d1c180','#dabe70','#b89abe','#e3dbb4'][i%5],random()*PI2]);
      centers.push([fx,y+h+.012,fz,.025,.020,.025,i%5===1 ? '#aa8555' : '#d4a264',i*.28]);
    }
  }
  function growRock(x,z,s,i,variation) {
    const height = s*(.30+variation()*.7);
    const angle = variation()*PI2;
    if (withinCabinLot(x,z,s*.9) || nearTravelSurface(x,z,s*1.30)) return;
    const rock=[x,ground(x,z)+s*.10,z,s,height,s*.89,['#babab0','#9aab9e','#bdac99','#a7a7a6'][i%4],angle];
    rocks.push(rock);
    collision.add(box(x,z,s*.87,s*.75,rock[7]),WALK);
    collision.add(box(x,z,s*.78,s*.7,rock[7]),BOAT,() => rock[1]+rock[4]*.65 > waterline-.18);
  }
  for (let i = 0; i < 95; i++) {
    const ang = random() * PI2;
    const side = .82 + random()*.19;
    const ext = coreCoastMultiplier(ang)*side;
    const x = -3 + Math.cos(ang)*ext*28;
    const z = -5 + Math.sin(ang)*ext*27;
    if (nearPath(x,z,.02,townPaths) || onPier(x,z) || townPoints.some(p=>p.type!=='home'&&Math.hypot(p.x-x,p.z-z)<1.1)) continue;
    growRock(x,z,.12+random()*.44,i,random);
  }
  // Preserve the established scenery seed sequence after removing decorative path stones.
  for (const { samples,randomize:vary } of paths) {
    for (let i=0;i<samples.length;i++) {
      if (vary() >= .45) for (let draw=0;draw<6;draw++) vary();
    }
  }
  for(let i=0;i<850;i++) {
    const x=-47+uplandRandom()*62;
    const z=-62+uplandRandom()*38;
    if(uplandCoast(x,z)>.882||uplandWet(x,z,.41)||groundsClear(x,z)||nearPath(x,z,.02,establishedPaths))continue;
    const y=ground(x,z);
    const length=.19+uplandRandom()*.65;
    grassDabs.push([x,y+.045,z,length,.027,.08+uplandRandom()*.14,dabGreens[i%7],uplandRandom()*2.7]);
    if(i%11===1 && !establishedClearings.some(p=>Math.hypot(x-p.x,z-p.z)<1.06)) {
      const s=.14+uplandRandom()*.22;
      growShrub([x,y+s*.70,z,s,s,s*.72,treeGreens[i%6],uplandRandom()*3],s*.85);
    }
    if(i%7===0 && (x<-14||z<-39) && y<4.8 && !uplandWet(x,z,1.10) && !nearPath(x,z,.65,establishedPaths) &&
      !obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<1.78) && !establishedClearings.some(p=>Math.hypot(x-p.x,z-p.z)<1.75)) {
      growTree(x,z,.72+uplandRandom()*.52,uplandRandom()*PI2,uplandRandom);
    }
  }
  for(let i=0;i<37;i++) {
    const angle=-3.33+uplandRandom()*2.45;
    const extent=uplandCoastMultiplier(angle)*(.84+uplandRandom()*.163);
    const x=-3+Math.cos(angle)*extent*28,z=-5+Math.sin(angle)*extent*27;
    if(townShoreRadius(x,z)>1.02 && !groundsClear(x,z) && !nearPath(x,z,.15,establishedPaths) && !uplandWet(x,z,.10)) growRock(x,z,.15+uplandRandom()*.49,i,uplandRandom);
  }
  for(let i=0;i<1450;i++) {
    const x=-87+ridgeRandom()*75,z=-104+ridgeRandom()*61;
    if(uplandCoast(x,z)<.936||highlandCoast(x,z)>.964||nearPath(x,z,.035))continue;
    const y=ground(x,z);
    const settled=groundsClear(x,z)||inPasture(x,z)||(x>-63&&x<-56&&z>-72&&z<-63.2)||orchardRegion(x,z);
    grassDabs.push([x,y+.038,z,.15+ridgeRandom()*.87,.028,.062+ridgeRandom()*.21,dabGreens[i%7],ridgeRandom()*3]);
    if(settled||points.some(p=>Math.hypot(x-p.x,z-p.z)<1.3))continue;
    if(i%8===0&&y<9.0&&!nearPath(x,z,.43)&&!nearPath(x,z,2.45,sportsPaths)&&!obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<1.7)) {
      growTree(x,z,.80+ridgeRandom()*.59,ridgeRandom()*PI2,ridgeRandom);
    } else if(i%11===0) {
      growRock(x,z,.14+ridgeRandom()*.46,i,ridgeRandom);
    } else if(i%13===0) {
      const sz=.12+ridgeRandom()*.20;
      growShrub([x,y+sz*.68,z,sz,sz,sz*.78,treeGreens[i%6],ridgeRandom()*PI2],sz*.82);
    }
  }
  for(let i=0;i<3000;i++) {
    const x=-131+orchardRandom()*113,z=-159+orchardRandom()*91;
    if(highlandCoast(x,z)<.962||shoreRadius(x,z)>.982||nearPath(x,z,.027))continue;
    const y=ground(x,z);
    grassDabs.push([x,y+.037,z,.14+orchardRandom()*.63,.021,.048+orchardRandom()*.18,dabGreens[i%7],orchardRandom()*3]);
    if(groundsClear(x,z)||inPasture(x,z)||orchardRegion(x,z)||points.some(p=>Math.hypot(x-p.x,z-p.z)<1.35))continue;
    if(i%7===0 && y<12.6 && !nearPath(x,z,.50) && !nearPath(x,z,2.45,sportsPaths) && !obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<1.71)) {
      growTree(x,z,.74+orchardRandom()*.59,orchardRandom()*PI2,orchardRandom);
    } else if(i%13===1) {
      growRock(x,z,.14+orchardRandom()*.54,i,orchardRandom);
    } else if(i%14===1) {
      const s=.13+orchardRandom()*.22;
      growShrub([x,y+s*.65,z,s,s,s*.74,treeGreens[i%6],orchardRandom()*3],s*.84);
    }
  }
  instanceSet(props.canopy, trees, true);
  instanceSet(props.trunk, trunks, true);
  instanceSet(props.shrub, clusters, false);
  instanceSet(props.grassStroke, grassDabs, false);
  instanceSet(props.sandStroke, sandDabs, false);
  instanceSet(props.twigs, stems, false);
  instanceSet(props.bloom, blossoms, false);
  instanceSet(props.bead, centers, false);
  instanceSet(props.stone, rocks, false);
  reportProgress(.66, 'Town and woodland ready');

  const distant = [ [-27,-75,6.7], [-37,-74,4.1], [29,-82,6.0], [40,-80,4.9], [62,7,3.3], [37,47,3.2], [-51,29,3.0], [-63,-26,4.4] ];
  instanceSet(props.skerry, distant.map(([x,z,s], i) => [x,-.8,z,s*1.9,s*.30,s,i%2 ? '#9faeaa' : '#899f9c',i*.2]), false);
  instanceSet(props.skerry, distant.map(([x,z,s], i) => [x+s*.09,-.69,z-s*.03,s*1.42,s*.31,s*.75,i%2 ? '#b2bdab' : '#a0b0a4',i*.2+.04]), false);
  for (const [i,[x,z,s]] of distant.entries()) {
    collision.add(box(x,z,s*1.52,s*.72,i*.2),BOAT);
  }

  const creamRing = new THREE.MeshBasicMaterial({ color: '#d6e6da', transparent: true, opacity: .68, depthWrite: false, side: THREE.DoubleSide });
  const glowRing = new THREE.MeshBasicMaterial({ color: '#dbbe76', transparent: true, opacity: .82, depthWrite: false, side: THREE.DoubleSide });
  function ring(parent, material, radius, width) {
    const circle = new THREE.Mesh(new THREE.RingGeometry(radius - width, radius, 32), material);
    circle.rotation.x = -Math.PI / 2;
    parent.add(circle);
    return circle;
  }
  function wildLeaves(parts, x, z, i, berries) {
    const spin = i * 2.399;
    const h = berries ? .36 + i*.013 : .36 - i*.025;
    const green = berries ? ['#628052','#82934f','#566f52'] : ['#7f9b54','#a0ad66','#558659'];
    parts.push(propPart(props.twigs, green[2], [x,h*.47,z], [.034,h,.034], [.12,spin,.21]));
    for (let branch = 0; branch < 5; branch++) {
      const size = 1 - branch * .074;
      const turn = spin + branch * 2.399;
      const angle = Math.sin(turn) * .57;
      parts.push(propPart(props.leaf, green[branch%3], [x,h * (.2 + branch * .147),z],
        [(.23 + berries*.05)*size,.247*size,.19*size], [.85,turn,angle]));
    }
    if (berries) {
      for (let k = 0; k < 3; k++) {
        const a = k * 2.399 + spin;
        const colors = ['#99536a','#ad6278','#b57481'];
        parts.push(propPart(props.fruit, colors[k], [x+.086*Math.cos(a),h+.024-k*.019,z+.085*Math.sin(a)], [.091,.089,.087]));
      }
    }
  }
  function fieldCrop(item,parts) {
    if(item==='chestnut') {
      for(let i=0;i<5;i++) {
        const a=i*2.399;
        const x=Math.cos(a)*(.08+i*.068),z=Math.sin(a)*(.08+i*.070);
        parts.push(propPart(props.fruit,i%2?'#9a6854':'#ac7b5c',[x,.091,z],[.182,.163,.151],[.11,a,.18]));
        parts.push(propPart(props.bead,'#d4ab79',[x+.022,.132,z+.033],[.102,.058,.104],[.55,a,.13]));
        if(i%3===0) {
          parts.push(propPart(props.leaf,'#948553',[x,.032,z-.094],[.216,.098,.173],[1.33,a,.15]));
        }
      }
      return;
    }
    if(item==='egg') {
      for(let i=0;i<12;i++) {
        const a=i*PI2/12;
        parts.push(propPart(props.wood,i%2?'#b8956a':'#a48660',[Math.cos(a)*.27,.052,Math.sin(a)*.236],[.177,.084,.092],[0,-a+Math.PI/2,.21]));
      }
      for(let i=0;i<4;i++) {
        const a=i*2.399;
        parts.push(propPart(props.bead,['#eedabd','#e1c6a4','#e9ceb0'][i%3],[Math.cos(a)*.14,.106,Math.sin(a)*.12],[.137,.194,.139],[.16,a,.32]));
      }
      return;
    }
    if(item==='potato') {
      for(let i=0;i<5;i++) {
        const a=i*2.399;
        const x=Math.cos(a)*(.095+i*.064),z=Math.sin(a)*(.087+i*.067);
        parts.push(propPart(props.stone,'#8d7151',[x,.034,z],[.163,.086,.119],[0,a,0]));
        parts.push(propPart(props.fruit,['#bf985f','#c9a26b','#b98850'][i%3],[x,.114,z],[.229,.172,.184],[a*.23,a,.37]));
        if(i%2===1) parts.push(propPart(props.leaf,'#819359',[x+.043,.196,z],[.149,.163,.144],[.46,a,.72]));
      }
      return;
    }
    for(let i=0;i<4;i++) {
      const a=i*2.399;
      const x=Math.cos(a)*.24,z=Math.sin(a)*.24;
      wildLeaves(parts,x,z,i,false);
      for(let k=0;k<2;k++) {
        const side=k*2-1;
        parts.push(propPart(props.fruit,i%2?'#c46c5d':'#d17661',[x+side*.088,.228+k*.075,z+.053],[.157,.141,.151],[.03,a,.21]));
        parts.push(propPart(props.leaf,'#617c44',[x+side*.089,.304+k*.075,z+.059],[.086,.089,.09],[1.36,a,.10]));
      }
    }
  }
  for (const p of points) {
    if(p.type==='chicken'||p.type==='herd')continue;
    const spot = groupAt(p.floatX??p.x,p.waterY??ground(p.x,p.z),p.floatZ??p.z);
    const target = { p, spot };
    if (p.type === 'fish') {
      props.add(spot, [
        propPart(props.buoy, '#bb7168', [0,.197,0], [.91,.83,.91]),
        propPart(props.buoyBand, '#eadaba', [0,.197,0], [.915,.84,.915]),
        propPart(props.buoyStem, '#7b7163', [0,.194,0], [.96,.88,.96]),
        propPart(props.bead, '#ece0ba', [0,.846,0], [.092,.095,.092]),
        propPart(props.leaf, '#c3756e', [.02,.774,0], [.153,.262,.151], [.14,.1,-1.47]),
      ], false);
      if(p.mode!=='shore')collision.add(disk(p.x,p.z,.38),BOAT,() => spot.visible);
      target.ring = ring(spot, creamRing, 1.33, .082);
    } else if (p.type === 'forage') {
      const parts = [];
      const crop=['potato','egg','tomato','chestnut'].includes(p.item);
      if(crop) {
        fieldCrop(p.item,parts);
        collision.add(disk(p.x,p.z,p.item==='egg'?.295:.35),WALK,()=>spot.visible);
      }
      for (let i = 0; !crop && p.area!=='orchard' && i < 4; i++) {
        const a = i * 2.399;
        const x = Math.cos(a) * (.13+i*.105);
        const z = Math.sin(a) * (.13+i*.105);
        if (p.item === 'mushroom' || p.item==='pineMushroom') {
          const pine=p.item==='pineMushroom';
          const s = (pine?.220:.175) + (4-i)*.037;
          const tilt = [.073,a,(i - 1.3) * .075];
          parts.push(propPart(props.mushroomStem, '#e0c59c', [x,0,z], [s,s*.8,s], tilt));
          parts.push(propPart(props.capGill, '#ecd0a5', [x,s*.74,z], [s*.87,s*.43,s*.87], tilt));
          parts.push(propPart(props.cap,pine?(i%2?'#916b53':'#ac815c'):(i%2?'#ac705e':'#c08a66'), [x,s*.77,z], [s*.87,s*.52,s*.87], tilt));
          parts.push(propPart(props.bead, '#d6aa7e', [x-.04,s*1.23,z-.02], [s*.20,s*.052,s*.19], tilt));
          collision.add(disk(p.x+x,p.z+z,s*.76),WALK,() => spot.visible);
        } else if (p.item === 'clam') {
          const angle = [.055,i*.9,.12+Math.sin(i*.7)*.13];
          parts.push(propPart(props.clam, '#aca090', [x,.061,z], [.237,.065,.183], angle));
          parts.push(propPart(props.clam, i % 2 ? '#e1cfab' : '#d0adb0', [x,.086,z], [.226,.107,.176], angle));
          collision.add(box(p.x+x,p.z+z,.184,.142,angle[1]),WALK,() => spot.visible);
        } else {
          wildLeaves(parts, x, z, i, p.item === 'berry');
          collision.add(disk(p.x+x,p.z+z,p.item === 'berry' ? .155 : .126),WALK,() => spot.visible);
        }
      }
      if(parts.length)props.add(spot,parts,false);
      target.ring = ring(spot, glowRing, .74, .03);
      target.ring.position.y = .052;
    } else {
      target.ring = ring(spot, glowRing, .68, .035);
      target.ring.position.y = .048;
      if (p.type === 'dock') spot.position.y = walkHeight(p.x,p.z);
    }
    markers.push(target);
  }
  const updateUplands=buildUplands(scene,props,ground,
    (x,z,hx,hz,turn)=>collision.add(box(x,z,hx,hz,turn)),
    (x,z,radius)=>collision.add(disk(x,z,radius)),nearTravelSurface);
  const updateOrchard=buildOrchard({scene,props,ground,solid:(x,z,hx,hz,heading)=>collision.add(box(x,z,hx,hz,heading))});
  const sports=buildSports({scene,props,ground,solid:(x,z,hx,hz,heading)=>collision.add(box(x,z,hx,hz,heading))});
  const highlands=buildHighlands({scene,props,ground,points,
    house:(...args)=>{const building=house(...args);registerBuilding(obstacles.at(-1));return building;},
    solid:(x,z,hx,hz,heading)=>collision.add(box(x,z,hx,hz,heading)),
  });

  const playerModel = createPlayer();
  const player = playerModel.root;
  scene.add(player);
  const playerBlend = { idle: 1, walk: 0, run: 0 };
  const cats = [false, true].map((tabby, index) => {
    const model = createCat(tabby);
    scene.add(model.root);
    const body = tabby ? [[-.275,.214],[-.02,.208],[.25,.214]] : [[-.269,.228],[-.016,.226],[.25,.226]];
    const deckSeat = tabby ? [.246,.156,-.292,.37] : [-.261,.156,-.269,-.39];
    return { ...model, x: index ? 1.05 : -1, z: index ? 8.18 : 7.75,
      body, deckSeat, followTime: 0, route: [], blend: { idle: 1, walk: 0, run: 0 } };
  });

  const boatModel = createSailboat();
  const boat = boatModel.root;
  scene.add(boat);
  const deckYaw = new THREE.Quaternion();
  const seatYaw = new THREE.Quaternion();
  const deckUp = new THREE.Vector3(0,1,0);
  const wake = [ring(boat, creamRing, .84, .033), ring(boat, creamRing, 1.15, .036)];
  for (const [index, strip] of wake.entries()) {
    strip.scale.set(1, .43, 1);
    strip.position.z = -1.1 - index * .35;
  }

  const visitorLayouts = [
    [-1.28,1.88, .91, .82,-.04], [2.75,1.19, .79, .50,.88],
    [-4.3,.7, .86, -.90,.54], [-1.2,-.45, .84, .55,.60],
    [5.2,4.43, .92, .90,1.10], [16.4,8.1, .83, -1.1,-.24],
  ];
  const visitors = visitorLayouts.map(([x,z,scale,dx,dz], index) => {
    const model = createVisitor(index);
    model.root.scale.setScalar(scale);
    model.root.position.set(x, walkHeight(x,z), z);
    model.root.rotation.y = index * 1.7;
    scene.add(model.root);
    return { ...model, x, z, dx, dz, radius: PERSON_RADIUS*scale, blend: { idle: 1, walk: 0, run: 0 } };
  });

  const rainCount = 148;
  const rainArray = new Float32Array(rainCount * 6);
  const rainSeeds = Array.from({ length: rainCount }, () => [random(), random(), random()]);
  const rainGeo = new THREE.BufferGeometry();
  const rainBuffer = new THREE.BufferAttribute(rainArray,3).setUsage(THREE.DynamicDrawUsage);
  rainGeo.setAttribute('position',rainBuffer);
  const rain = new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({ color: '#ccdcd8', transparent: true, opacity: .36, depthWrite: false }));
  rain.frustumCulled = false;
  scene.add(rain);

  function walkOptions(tide, radius, actors, layer = PERSON) {
    const edge = tide === 'high' ? .946 : 1.014;
    const sea = tide==='high' ? -.32 : -.69;
    return { layer, actors, body: roundBody(radius), boundary(x,z,extent) {
      if(onPier(x,z))return 0;
      const coast=shoreRadius(x,z);
      const farBanks=coast>.875&&uplandCoast(x,z)-coast>.12 ? sea-ground(x,z)-.06 : 0;
      return Math.max((coast-edge)*27,uplandBoundary(x,z,extent),farBanks);
    } };
  }

  function boatOptions(tide, heading) {
    const shore = tide === 'high' ? .961 : 1.018;
    const { minX,maxX,minZ,maxZ }=mapData.bounds;
    return { layer: BOAT, body: hullBody(heading),
      boundary: (x,z,radius) => Math.max((shore-shoreRadius(x,z))*26+radius,
        x+radius-maxX,minX-x+radius,minZ-z+radius,z+radius-maxZ) };
  }

  function petOptions(tide, cat, actors, heading = cat.root.rotation.y) {
    return { ...walkOptions(tide,0,actors,PET), body: axialBody(cat.body,heading) };
  }

  function walkers(except, playerPosition) {
    const actors = [...highlands.blockers(),...sports.blockers()].map(({x,z,radius})=>disk(x,z,radius));
    if (!marineActive) {
      if (playerPosition) actors.push(disk(playerPosition.x,playerPosition.z,PERSON_RADIUS));
      for (const cat of cats) {
        if (cat !== except) actors.push(...axialBody(cat.body,cat.root.rotation.y,cat.x,cat.z));
      }
    }
    for (const visitor of visitors) {
      if (visitor !== except && visitor.root.visible) {
        actors.push(disk(visitor.root.position.x,visitor.root.position.z,visitor.radius));
      }
    }
    return actors;
  }

  function move(x,z,dx,dz,sailing,tide,heading = avatarHeading) {
    const length = Math.hypot(dx,dz);
    const desired = length > 1e-7 ? Math.atan2(dx,dz) : heading;
    if (!sailing) {
      const options = walkOptions(tide,PERSON_RADIUS,walkers());
      const start = collision.recover(x,z,options,.56);
      return { ...collision.travel(start.x,start.z,dx,dz,options), heading: desired };
    }
    const options = boatOptions(tide,heading);
    const start = collision.recover(x,z,options,.83);
    const destination = collision.travel(start.x,start.z,dx,dz,options);
    const delta = Math.atan2(Math.sin(desired-heading),Math.cos(desired-heading));
    const maxTurn = length * .55;
    const turning = Math.max(-maxTurn,Math.min(maxTurn,delta));
    const steps = Math.max(1,Math.ceil(Math.abs(turning)/.075));
    for (let i = 0; i < steps; i++) {
      const next = heading + turning/steps;
      if (!collision.isFree(destination.x,destination.z,boatOptions(tide,next))) break;
      heading = next;
    }
    return { ...destination, heading };
  }

  function resize() {
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    renderer.setSize(width,height,false);
    painter.resize(width,height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  const currentLook = new THREE.Vector3();
  const playerMapPose = { x:0, z:0, heading:Math.PI };
  let started = false;
  let lastBoat = false;
  let elapsed = 0;
  let avatarHeading = Math.PI;
  const cameraGoal = new THREE.Vector3();
  let wasArrival = false;
  const lookGoal = new THREE.Vector3();
  function animateModel(model, blend, state, dt, time, sailing = false) {
    const ease = 1 - Math.exp(-dt * 12);
    for (const key of ['idle', 'walk', 'run']) {
      blend[key] += ((key === state ? 1 : 0) - blend[key]) * ease;
    }
    model.animate({ ...blend, dt, time, sailing });
  }

  function turnToward(node, goal, dt, clear) {
    const angle = goal - node.rotation.y;
    const heading = node.rotation.y + Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * 10));
    if (!clear || clear(heading)) node.rotation.y = heading;
  }

  function update(frame) {
    const { moving,sailing,phase,weather,tide,used,herding,lakeFishing,day=1,orchardHarvests,contest } = frame;
    const arrival = frame.arrival;
    const arriving = Number.isFinite(arrival);
    const dt = Math.max(0,Math.min(frame.dt ?? 1/60,.08));
    elapsed += dt;
    const wave = Math.sin(elapsed*1.74);
    const transition = started ? 1 - Math.exp(-dt*2.1) : 1;
    atmosphere.update({ phase, weather, tide, time: elapsed, blend: transition });
    const sea = atmosphere.water.position.y;
    waterline = sea;
    marineActive = sailing;
    const crowd = phase === 'evening' ? (weather==='rain' ? 6 : tide==='high' ? 4 : 2) : phase==='afternoon' ? (weather==='sunny' ? 5 : 2) : (weather==='sunny' ? 3 : 1);
    for (const [index,visitor] of visitors.entries()) visitor.root.visible = index < crowd;
    for (const { p,spot,ring: glow } of markers) {
      const fishing=p.mode==='shore'&&lakeFishing?.pointId===p.id;
      const fruitGrowing=p.area==='orchard' && orchardGrowth(day,orchardHarvests?.[p.id])<1;
      spot.visible = fishing || !(fruitGrowing || used?.includes(p.id) || p.lowOnly && tide!=='low' || p.sunClosed && weather==='sunny');
      if (p.type === 'fish') {
        const vivid=fishing ? 1 + (lakeFishing.progress || 0)*.43 : 1;
        spot.position.y = (p.waterY??sea) + Math.sin(elapsed * 1.9 + p.x) * .035*vivid;
        glow.scale.setScalar(1 + Math.sin(elapsed * 1.65 + p.x) * .09*vivid);
      }
    }

    const marineY = sea + .26 + wave*.031;
    const targetHeading = frame.heading ?? Math.PI;
    const playerOptions = sailing ? boatOptions(tide,targetHeading) : walkOptions(tide,PERSON_RADIUS);
    const { x,z } = collision.recover(frame.x,frame.z,playerOptions,started && lastBoat === sailing ? .39 : 3.3);
    frame.x = x;
    frame.z = z;
    updateUplands({time:elapsed,dt,weather,phase,x,z,sea});
    updateOrchard({day,orchardHarvests});
    highlands.update({time:elapsed,dt,x,z,used,herding});
    sports.update({time:elapsed,dt,x,z});
    const shadowX=x<-30?Math.round((x+20)/13)*13:0;
    const shadowZ=z<-33?Math.round((z+18)/13)*13:0;
    sun.target.position.set(shadowX,0,shadowZ);
    sun.position.set(shadowX-15,29,shadowZ+12);
    if (sailing) avatarHeading = targetHeading;
    else avatarHeading += Math.atan2(Math.sin(targetHeading-avatarHeading),Math.cos(targetHeading-avatarHeading)) * (started ? 1 - Math.exp(-dt*15) : 1);
    const sin = Math.sin(avatarHeading);
    const cos = Math.cos(avatarHeading);
    const bowOffset = sailing ? .37 : 0;
    player.position.set(x + sin * bowOffset, sailing ? marineY + .17 : walkHeight(x,z), z + cos * bowOffset);
    player.rotation.y = avatarHeading;
    player.visible = !arriving;
    const playerState = !moving || sailing ? 'idle' : frame.running ? 'run' : 'walk';
    playerModel.setOutfit(frame.outfit);
    if (contest) {
      const { x:stageX,z:stageZ,heading } = stagePerformanceSpot;
      player.position.set(stageX,walkHeight(stageX,stageZ),stageZ);
      player.rotation.y = heading;
      playerModel.animate({ dt,time:elapsed,stage:contest });
    } else {
      animateModel(playerModel, playerBlend, playerState, dt, elapsed, sailing);
    }
    playerMapPose.x = player.position.x;
    playerMapPose.z = player.position.z;
    playerMapPose.heading = player.rotation.y;
    const yaw = frame.camera?.yaw ?? 0;
    const pitch = THREE.MathUtils.clamp(frame.camera?.pitch ?? .46, .18, Math.PI / 2);
    const cameraSin = Math.sin(yaw);
    const cameraCos = Math.cos(yaw);

    boat.position.set(sailing ? x : MOORED.x, marineY, sailing ? z : MOORED.z);
    boat.rotation.y = sailing ? avatarHeading : MOORED.heading;
    boatModel.animate({ wave, moving, sailing, time: elapsed });
    for (const strip of wake) strip.visible = sailing && moving;
    if (sailing) boatModel.deck.getWorldQuaternion(deckYaw);

    for (const [index, companion] of cats.entries()) {
      companion.root.visible = !arriving;
      const lateral = (index ? 1 : -1) * .91;
      const trail = -1.13 - index * .21;
      const aimX = x + sin * trail + cos * lateral;
      const aimZ = z + cos * trail - sin * lateral;
      let step = 0;
      const gap = Math.hypot(aimX - companion.x, aimZ - companion.z);
      if (sailing) {
        const [seatX, seatY, seatZ, turn] = companion.deckSeat;
        companion.root.position.set(seatX, seatY, seatZ).applyMatrix4(boatModel.deck.matrixWorld);
        companion.root.quaternion.copy(deckYaw).multiply(seatYaw.setFromAxisAngle(deckUp, turn));
        companion.x = companion.root.position.x;
        companion.z = companion.root.position.z;
      } else {
        const reset = !started || lastBoat !== sailing;
        const leavingBoat = started && lastBoat;
        if (reset) companion.root.rotation.set(0, leavingBoat ? -Math.PI/2 : avatarHeading, 0);
        const actors = walkers(companion,{x,z});
        const options = petOptions(tide,companion,actors);
        const seed = leavingBoat ? {x:x+.67+index*.14,z:z+(index ? .52 : -.52)} : reset ? {x:aimX,z:aimZ} : companion;
        const origin = collision.recover(seed.x,seed.z,options,reset ? 3.1 : .28);
        companion.followTime = Math.max(0,companion.followTime-dt);
        if (reset || gap < .61) companion.route.length = 0;
        while (companion.route.length && Math.hypot(companion.route[0].x-origin.x,companion.route[0].z-origin.z) < .18) companion.route.shift();
        const goal = companion.route[0] ?? { x:aimX,z:aimZ };
        const dx = goal.x-origin.x;
        const dz = goal.z-origin.z;
        const distance = Math.hypot(dx,dz);
        const cap = dt*(frame.running || gap>1.7 ? 9.55 : 4.25);
        const progress = !reset && distance > .045 ? Math.min(1,cap/distance) : 0;
        const next = collision.travel(origin.x,origin.z,dx*progress,dz*progress,options);
        step = Math.hypot(next.x-origin.x,next.z-origin.z);
        if (!reset && gap>.64 && companion.followTime===0 && (step<cap*.36 || Math.hypot(aimX-next.x,aimZ-next.z)>=gap-.007)) {
          companion.route = collision.route(next.x,next.z,aimX,aimZ,options);
          companion.followTime = .43+index*.13;
        }
        companion.x = next.x;
        companion.z = next.z;
        if (step > .002) turnToward(companion.root, Math.atan2(next.x-origin.x,next.z-origin.z), dt,
          heading => collision.isFree(next.x,next.z,petOptions(tide,companion,actors,heading)));
        companion.root.position.set(companion.x, walkHeight(companion.x,companion.z), companion.z);
      }
      const state = sailing || step < .002 ? 'idle' : frame.running || gap > 1.7 ? 'run' : 'walk';
      animateModel(companion, companion.blend, state, dt, elapsed + index * .08, sailing);
    }
    lastBoat = sailing;

    for (const [index, visitor] of visitors.entries()) {
      const actor = visitor.root;
      if (!actor.visible) continue;
      const clock = (elapsed + index * 2.1) % 15;
      const returnTime = index === 2 || index === 4 ? 1.13 : 2.25;
      const progress = ease(2, 4.8, clock) * (1 - ease(8, 8 + returnTime, clock));
      const dx = visitor.x + visitor.dx * progress - actor.position.x;
      const dz = visitor.z + visitor.dz * progress - actor.position.z;
      const distance = Math.hypot(dx, dz);
      const jogging = returnTime < 2 && clock > 8 && clock < 8 + returnTime;
      const step = dt * (jogging ? 1.7 : .85);
      const portion = distance > step ? step / distance : 1;
      const options = walkOptions(tide,visitor.radius,walkers(visitor,{x,z}));
      const origin = collision.recover(actor.position.x,actor.position.z,options,.55);
      const destination = collision.travel(origin.x, origin.z, dx * portion, dz * portion, options);
      const moved = Math.hypot(destination.x - actor.position.x, destination.z - actor.position.z);
      if (moved > .002) turnToward(actor, Math.atan2(dx, dz), dt);
      actor.position.set(destination.x, walkHeight(destination.x, destination.z), destination.z);
      animateModel(visitor, visitor.blend, moved < .0015 ? 'idle' : jogging ? 'run' : 'walk', dt, elapsed + index * .31);
    }
    rain.visible = weather==='rain';
    if (rain.visible) {
      for (const [i,[a,b,c]] of rainSeeds.entries()) {
        const py = 7 + ((c * 16 - elapsed * 7) % 16 + 16) % 16 - 10;
        const px = x + (a - .5) * 29 + py*.22;
        const pz = z + (b - .52) * 27;
        rainArray.set([px,py,pz,px-.106,py-.48,pz+.026],i*6);
      }
      rainBuffer.needsUpdate = true;
    }

    const cameraEase = started && (wasArrival === arriving) ? 1-Math.exp(-dt*6.9) : 1;
    const overhead = ease(.83, Math.PI / 2, pitch);
    const offset = 1 - overhead;
    const back = 8.30 * Math.cos(pitch) + (sailing ? 1.4 : .65) * offset;
    const side = .65 * offset;
    const lead = 3.16 * offset;
    cameraGoal.set(x+cameraSin*back+cameraCos*side, player.position.y+2.48+Math.sin(pitch)*7.55,z+cameraCos*back-cameraSin*side);
    cameraGoal.y=Math.max(cameraGoal.y,ground(cameraGoal.x,cameraGoal.z)+1.15);
    lookGoal.set(x-cameraSin*lead, player.position.y+1.65,z-cameraCos*lead);
    // Raise the trailing camera over roofs when the player walks down an alley.
    for (const building of obstacles) {
      if (!building.cameraTop) continue;
      for (const f of [.32,.5,.68,.86,1]) {
        const px = THREE.MathUtils.lerp(x,cameraGoal.x,f);
        const pz = THREE.MathUtils.lerp(z,cameraGoal.z,f);
        if (Math.abs(px-building.x) < building.hx+.28 && Math.abs(pz-building.z) < building.hz+.28) {
          const height = THREE.MathUtils.lerp(player.position.y+1.51,cameraGoal.y,f);
          if (height < building.cameraTop) cameraGoal.y += Math.min((building.cameraTop-height)/f,1.9);
          break;
        }
      }
    }
    if (contest) {
      const { x:stageX,z:stageZ,heading } = stagePerformanceSpot;
      const frontX = Math.sin(heading), frontZ = Math.cos(heading);
      const stageY = player.position.y;
      cameraGoal.set(stageX + frontX * 8.3 + frontZ * 1.65, stageY + 2.85, stageZ + frontZ * 8.3 - frontX * 1.65);
      lookGoal.set(stageX + frontZ * .85, stageY + 1.37, stageZ - frontX * .85);
    }
    if (arriving) {
      cameraGoal.set(12.15 - 4.8 * arrival, 6.25 + .5 * arrival, 15.7 - 2.7 * arrival);
      lookGoal.set(-1.9 + 1.8 * arrival, 1.75, -3.55 - 1.6 * arrival);
    }
    camera.position.lerp(cameraGoal,cameraEase);
    currentLook.lerp(lookGoal,cameraEase);
    // Let yaw also set the screen's north when the camera points straight down.
    const topUp = arriving || contest ? 0 : overhead;
    camera.up.set(-cameraSin*topUp, 1-topUp, -cameraCos*topUp);
    camera.lookAt(currentLook);
    atmosphere.sky.position.copy(camera.position);
    painter.render(scene,camera,{ weather, phase });
    started = true;
    wasArrival = arriving;
  }
  applyPaintSurface(scene);
  reportProgress(.88, 'Characters and lighting ready');
  resize();
  const trails=paths.map(({samples})=>samples.filter((_,i)=>i%3===0||i===samples.length-1).map(({x,z})=>[x,z]));
  return {points,inCoop,inPasture,inSports,orchardRegion,landOutline,mapData:{...mapData,trails},playerMapPose,update,move,resize,soundSources:highlands.soundSources};
}
