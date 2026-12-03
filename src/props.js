import * as THREE from './assets/three.module.js';

const TAU = Math.PI * 2;

function profile(rings, segments = 16) {
  return new THREE.LatheGeometry(rings.map(([r, y]) => new THREE.Vector2(r, y)), segments);
}

function remap(geometry, deformation) {
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    positions.setXYZ(i, ...deformation(positions.getX(i), positions.getY(i), positions.getZ(i)));
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

function roundedPlank() {
  const s = new THREE.Shape();
  const r = .135;
  s.moveTo(-.45 + r, -.45);
  s.lineTo(.45 - r, -.45);
  s.quadraticCurveTo(.45, -.45, .45, -.45 + r);
  s.lineTo(.45, .45 - r);
  s.quadraticCurveTo(.45, .45, .45 - r, .45);
  s.lineTo(-.45 + r, .45);
  s.quadraticCurveTo(-.45, .45, -.45, .45 - r);
  s.lineTo(-.45, -.45 + r);
  s.quadraticCurveTo(-.45, -.45, -.45 + r, -.45);
  const plank = new THREE.ExtrudeGeometry(s, {
    depth: .90, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: 1, curveSegments: 3,
  });
  plank.translate(0, 0, -.45);
  return plank;
}

function squircle(rings) {
  return remap(profile(rings, 20), (x, y, z) => {
    const radius = Math.hypot(x, z);
    const a = Math.atan2(z, x);
    const bend = n => Math.sign(n) * Math.abs(n) ** .48;
    return [radius * bend(Math.cos(a)), y, radius * bend(Math.sin(a))];
  });
}

function sweep(path, radii, steps = 9, sides = 7) {
  const curve = new THREE.CatmullRomCurve3(path.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const frames = curve.computeFrenetFrames(steps, false);
  const vertices = [];
  const indices = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const center = curve.getPointAt(t);
    const slot = t * (radii.length - 1);
    const base = Math.min(radii.length - 2, Math.floor(slot));
    const radius = THREE.MathUtils.lerp(radii[base], radii[base + 1], slot - base);
    for (let j = 0; j < sides; j++) {
      const a = j / sides * TAU;
      const point = center.clone()
        .addScaledVector(frames.normals[i], Math.cos(a) * radius)
        .addScaledVector(frames.binormals[i], Math.sin(a) * radius);
      vertices.push(...point);
      if (i === 0) continue;
      const previous = (i - 1) * sides;
      const current = i * sides;
      const next = (j + 1) % sides;
      indices.push(previous + j, previous + next, current + j, previous + next, current + next, current + j);
    }
  }
  return surface(vertices, indices);
}

function surface(vertices, indices) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function leafGeometry() {
  return surface([
    0, 0, 0, -.25, .27, .014, -.29, .55, -.02, -.16, .78, -.09,
    0, 1, -.18, .17, .77, -.08, .30, .49, -.02, .22, .22, .004, 0, .50, .138,
  ], [0,8,1,1,8,2,2,8,3,3,8,4,4,8,5,5,8,6,6,8,7,7,8,0]);
}

function blossomGeometry() {
  const petals = 5;
  const segments = 25;
  const vertices = [0, .06, 0];
  const indices = [];
  for (let i = 0; i < segments; i++) {
    const a = i / segments * TAU;
    const petal = Math.cos(a * petals);
    const r = .67 + petal * .27;
    vertices.push(Math.cos(a) * r, .14 + petal * .23, Math.sin(a) * r);
    indices.push(0, (i + 1) % segments + 1, i + 1);
  }
  return surface(vertices, indices);
}

function shapedStone(tall = false) {
  const radial = tall ? 13 : 9;
  const ledges = tall ? [[.79,-.64],[1,-.21],[.93,.09],[.72,.52],[.39,.77],[.04,.81]] :
    [[.63,-.66],[1,-.27],[.91,.26],[.52,.76],[.05,.84]];
  const vertices = [];
  const indices = [];
  for (const [i, [radius, height]] of ledges.entries()) {
    for (let j = 0; j < radial; j++) {
      const a = j * TAU / radial;
      const r = radius * (1 + .16 * Math.cos(3 * a + i * .6) + .09 * Math.sin(5 * a + i * .74));
      vertices.push(Math.cos(a) * r + i * .039, height + Math.sin(a * 2 + i * .78) * .14, Math.sin(a) * r);
      if (!i) continue;
      const b = (i - 1) * radial;
      const n = i * radial;
      const next = (j + 1) % radial;
      indices.push(b+j,n+j,b+next,b+next,n+j,n+next);
    }
  }
  const top = vertices.length / 3;
  vertices.push((ledges.length - 1) * .039, ledges.at(-1)[1], 0);
  for (let j = 0; j < radial; j++) indices.push(top, top - radial + (j + 1) % radial, top - radial + j);
  return surface(vertices, indices);
}

function ridgedClam() {
  const shell = new THREE.SphereGeometry(1, 18, 8);
  return remap(shell, (x, y, z) => {
    const hinge = THREE.MathUtils.smoothstep(z, -.89, .57);
    const ray = Math.atan2(x, z + 1.04);
    const ripple = .044 * Math.cos(ray * 23) * (.3 + hinge);
    return [(x + ripple * x) * (.66 + .39 * hinge), y * (.56 + .44 * hinge) + Math.abs(y) * ripple * 2, z + .09 * Math.cos(ray * 10) * hinge];
  });
}

function brushStroke(shore = false) {
  const edge = shore ? [[-.55,.13],[-.37,-.49],[.25,-.48],[.51,-.16],[.55,.25],[.19,.42],[-.34,.41]] :
    [[-.6,-.02],[-.37,-.29],[-.06,-.37],[.48,-.21],[.59,.02],[.12,.27],[-.34,.27]];
  const vertices = [0, .26, 0, ...edge.flatMap(([x, z], i) => [x, (i % 3 - 1) * .06, z])];
  const indices = edge.flatMap((_, i) => [0, (i + 1) % edge.length + 1, i + 1]);
  return surface(vertices, indices);
}

function batch(parts, colors = true) {
  const positions = [];
  const normals = [];
  const tints = [];
  const indices = [];
  const transform = new THREE.Matrix4();
  const inverse = new THREE.Matrix3();
  const position = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const euler = new THREE.Euler();
  const rotation = new THREE.Quaternion();
  for (const { geometry, shade, location, size, angles } of parts) {
    const origin = positions.length / 3;
    transform.compose(new THREE.Vector3(...location), rotation.setFromEuler(euler.set(...angles)), new THREE.Vector3(...size));
    inverse.getNormalMatrix(transform);
    const tint = colors ? new THREE.Color(shade) : null;
    const source = geometry.attributes.position;
    const sourceNormals = geometry.attributes.normal;
    for (let vertex = 0; vertex < source.count; vertex++) {
      position.fromBufferAttribute(source, vertex).applyMatrix4(transform);
      normal.fromBufferAttribute(sourceNormals, vertex).applyNormalMatrix(inverse);
      positions.push(...position);
      normals.push(...normal);
      if (tint) tints.push(tint.r, tint.g, tint.b);
    }
    if (geometry.index) {
      for (const index of geometry.index.array) indices.push(origin + index);
    } else {
      for (let vertex = 0; vertex < source.count; vertex++) indices.push(origin + vertex);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  if (colors) geometry.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
  geometry.setIndex(indices);
  return geometry;
}

export function part(geometry, shade, location = [0, 0, 0], size = [1, 1, 1], angles = [0, 0, 0]) {
  return { geometry, shade, location, size, angles };
}

export function createPropLibrary() {
  const wood = roundedPlank();
  const leaf = leafGeometry();
  const bloom = blossomGeometry();
  const limb = sweep([[0,-.08,0],[-.17,.30,-.04],[-.22,.80,.02],[-.17,1.02,.06]], [.13,.085,.06,.008]);
  const trunk = batch([
    part(sweep([[0,-.11,0],[.063,.61,-.03],[-.022,1.35,.06],[.18,2.14,.03]], [.223,.14,.089,.021], 13, 9)),
    part(limb, null, [.16,.85,-.02], [.97,.94,.86], [.24,1.20,-.37]),
    part(limb, null, [-.07,.55,.13], [1.10,1.2,.91], [.17,-.48,.26]),
    part(limb, null, [.03,.97,-.09], [.75,.77,.74], [-.47,2.79,-.36]),
  ], false);
  const canopy = remap(new THREE.SphereGeometry(1, 14, 9), (x, y, z) => {
    const a = Math.atan2(z, x);
    const lobes = 1 + .09 * Math.sin(a * 3.0 + y * 5.33) + .088 * Math.cos(a * 5 - y * 4.0);
    return [x * lobes + y * .084, y + .15 * x + .045 * Math.sin(a * 4 + y), z * lobes - y * .06];
  });
  const shrub = batch([
    part(canopy, null, [-.31,-.10,-.04], [.67,.70,.59], [.18,.88,-.25]),
    part(canopy, null, [.26,-.04,.18], [.63,.75,.65], [0,-.94,.36]),
    part(canopy, null, [.04,.17,-.16], [.62,.73,.63], [-.27,.44,-.13]),
  ], false);
  const twigs = sweep([[0,-.5,0],[.08,-.10,-.025],[-.026,.27,.056],[.11,.5,.093]], [.61,.51,.30,.13], 6, 5);
  const stone = shapedStone();
  const skerry = shapedStone(true);
  const grassStroke = brushStroke();
  const sandStroke = brushStroke(true);
  const bead = profile([[0,-.54],[.34,-.49],[.53,-.33],[.58,-.03],[.52,.29],[.35,.51],[0,.55]], 14);
  const fruit = remap(bead.clone(), (x, y, z) => {
    const a = Math.atan2(z, x);
    const t = 1 + .085 * Math.sin(a * 5 + y * .55);
    return [x * t, y - .07 * Math.cos(a * 5) * Math.abs(y), z * t];
  });
  const pot = profile([[0,.025],[.28,.025],[.35,.07],[.43,.71],[.49,.76],[.52,.82],[.49,.91],[.40,.90],[.38,.76],[.31,.16],[0,.16]]);
  const squarePot = squircle([[0,.02],[.33,.02],[.37,.055],[.43,.66],[.49,.72],[.50,.82],[.46,.88],[.405,.86],[.37,.69],[.29,.14],[0,.14]]);
  const dirt = profile([[0,.07],[.441,.07],[.45,.083],[.428,.12],[0,.128]], 15);
  const squareDirt = squircle([[0,.07],[.44,.07],[.45,.084],[.427,.115],[0,.13]]);
  const pipe = profile([[0,0],[.40,0],[.47,.035],[.37,.13],[.27,.22],[.25,.77],[.31,.86],[.4,.96],[.34,1],[0,1]], 12);
  const mushroomStem = profile([[0,0],[.19,0],[.23,.14],[.18,.39],[.123,.66],[.14,.88],[.05,1.02],[0,1.02]], 10);
  const cap = profile([[0,0],[.35,0],[.64,.03],[.88,.145],[.97,.28],[.87,.51],[.65,.71],[.36,.86],[.14,.91],[0,.92]], 15);
  const capGill = profile([[0,0],[.52,.012],[.83,.06],[.89,.12],[.61,.11],[0,.10]], 14);
  const clam = ridgedClam();
  const buoy = profile([[0,-.40],[.18,-.37],[.22,-.30],[.31,-.21],[.39,-.04],[.41,.09],[.35,.22],[.26,.31],[.08,.35],[0,.35]], 17);
  const buoyBand = profile([[.401,.025],[.413,.041],[.416,.108],[.399,.132],[.386,.132]],17);
  const buoyStem = profile([[0,-.06],[.074,-.06],[.07,.06],[.046,.69],[.054,.72],[.043,.77],[0,.77]], 10);
  const seatingArm = sweep([[0,.43,.21],[0,.56,.21],[0,.60,.12],[0,.58,-.16],[0,.50,-.24]], [.033,.039,.040,.041,.033], 12, 7);
  const benchFoot = sweep([[0,.07,.22],[0,.11,.120],[0,.23,.055],[0,.37,.14],[0,.40,.16]], [.044,.051,.065,.063,.04]);
  const chairFoot = sweep([[0,.006,.05],[0,.10,.041],[0,.25,.012],[0,.32,0]], [.023,.026,.035,.050], 7, 6);
  const tabletopLeg = sweep([[.035,.335,.025],[.03,.23,.05],[.13,.11,.11],[.19,.038,.145]], [.068,.052,.041,.035], 9, 8);
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true, side: THREE.DoubleSide, roughness: .85, metalness: 0,
  });
  const add = (parent, parts, shadow = true) => {
    const mesh = new THREE.Mesh(batch(parts), material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  return { add, wood, leaf, bloom, trunk, canopy, shrub, twigs, stone, skerry, grassStroke, sandStroke, bead, fruit, pot, squarePot, dirt, squareDirt, pipe, mushroomStem, cap, capGill, clam, buoy, buoyBand, buoyStem, seatingArm, benchFoot, chairFoot, tabletopLeg };
}
