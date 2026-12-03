import * as THREE from './assets/three.module.js';

const { smoothstep } = THREE.MathUtils;

const white = new THREE.Color('#f5f0e7');
const tabbyBrown = new THREE.Color('#6d594c');
const tabbyCharcoal = new THREE.Color('#332d2b');
const muzzleBrown = new THREE.Color('#86725f');
const blueSlate = new THREE.Color('#535b61');
const blueSilver = new THREE.Color('#666d72');

function coatGrain(x, y, z) {
  const long = Math.sin(36 * x + 15 * y - 24 * z + 1.1 * Math.sin(y * 13 + z * 15));
  const short = Math.cos(51 * x - 38 * y + 30 * z) * Math.sin(33 * x + 29 * y + 21 * z);
  return .62 * long + .38 * short;
}

function patch(x, y, width, height, texture) {
  const distance = Math.hypot(x / width, y / height) + texture * .09;
  return 1 - smoothstep(distance, .68, 1.10);
}

function tabbyShade(stripe, grain) {
  return tabbyBrown.clone()
    .lerp(tabbyCharcoal, .34 + stripe * .58)
    .multiplyScalar(1 + grain * .055);
}

function tabbyHead(x, y, z) {
  const grain = coatGrain(x, y, z);
  const face = smoothstep(z, .12, .64);
  const left = 1 - smoothstep(x, -.17, .19);
  const hairline = .43 - .58 * left + .07 * Math.sin(9 * x + .65) + grain * .033;
  const backCap = smoothstep(y + .17 + .11 * Math.cos(x * 8 + z * 2), -.35, .22);
  const frontCap = smoothstep(y - hairline, -.075, .072);
  const blazeCenter = .02 + .11 * y + .065 * Math.sin(y * 6 + .52);
  const blazeWidth = .117 - .041 * y + .021 * Math.sin(y * 9);
  const blaze = face * (1 - smoothstep(y, .69, .91)) *
    (1 - smoothstep(Math.abs(x - blazeCenter) + grain * .022, blazeWidth * .72, blazeWidth * 1.25));
  const cap = THREE.MathUtils.lerp(backCap, frontCap, face) * (1 - blaze);

  const browBands = .5 + .5 * Math.sin(17 * Math.abs(x + .03) + 8 * y - 6 * z + 1.3 * Math.sin(y * 4));
  const templeBand = patch(x + .72, y - .09, .25, .081, grain) * smoothstep(z, .1, .55);
  const shade = tabbyShade(Math.max(browBands ** 2 * .80, templeBand), grain);
  const pale = white.clone().multiplyScalar(.984 + .022 * grain);
  pale.lerp(muzzleBrown, patch(x + .34, y + .43, .21, .125, grain) * smoothstep(z, .71, .90) *
    (.63 + grain * .14));
  return pale.lerp(shade, cap);
}

function tabbyTorso(x, y, z) {
  const grain = coatGrain(x, y, z);
  const saddleEdge = -.04 + .17 * Math.sin(4.2 * z + x * 2.3) +
    .12 * Math.sin(8.4 * z - x * 2.9) + grain * .04;
  const rearSaddle = smoothstep(y - saddleEdge, -.10, .12) * (1 - smoothstep(z, .15, .36));
  const shoulder = smoothstep(y - .22 + x * .20, -.055, .19) *
    smoothstep(z, .13, .32) * (1 - smoothstep(z, .53, .77));
  const collarCenter = .335 + .21 * x + .10 * (1 - y);
  const collar = 1 - smoothstep(Math.abs(z - collarCenter) + grain * .025, .066, .137);

  const left = smoothstep(-x, .48, .85);
  const right = smoothstep(x, .48, .85);
  const hip = left * patch(y + .19 + .26 * (z + .57), z + .57, .24, .22, grain);
  const ribs = left * patch(y + .30 - .26 * (z + .17), z + .17, .16, .12, grain);
  const flank = right * patch(y + .21 - .28 * (z + .37), z + .37, .21, .24, grain);
  const patches = Math.max(rearSaddle, shoulder, hip, ribs, flank) * (1 - collar);

  const flankBands = .5 + .5 * Math.sin(16.3 * z + 5.2 * y + 2.6 * Math.sin(4 * y + .7 * x) + grain * .22);
  const backbone = 1 - smoothstep(Math.abs(x + .045 * Math.sin(z * 9)), .05, .19);
  const stripe = Math.max(flankBands ** 2 * .83, backbone * smoothstep(y, .22, .74));
  return white.clone().multiplyScalar(.99 + grain * .023).lerp(tabbyShade(stripe, grain), patches);
}

function tabbyTail(t, angle) {
  const x = Math.cos(angle);
  const y = Math.sin(angle);
  const grain = coatGrain(x * .27, y * .27, t);
  const ring = smoothstep(Math.cos(34 * t + .43 * x + .23 * Math.sin(t * 19 + y * .8)), -.11, .49);
  return tabbyShade(Math.max(.11 + .89 * ring, smoothstep(t, .83, .97)), grain);
}

function tabbyLeg(x, y, z, front, side) {
  const grain = coatGrain(x, y, z);
  const outer = smoothstep(x * side, .08, .74);
  const marking = smoothstep(y - .13 * z + grain * .06, front > 0 ? .54 : .25, front > 0 ? .91 : .65);
  const stripe = .5 + .5 * Math.cos(12 * y + 3 * z);
  return white.clone().multiplyScalar(.987 + grain * .022)
    .lerp(tabbyShade(stripe, grain), marking * outer * (front > 0 ? .54 : .94));
}

function blueCoat(x, y, z, silver = 0) {
  const grain = coatGrain(x, y, z);
  const flecks = smoothstep(grain, .24, .87);
  const undercoat = .06 + .13 * (1 - smoothstep(y, -.8, .72));
  return blueSlate.clone().lerp(blueSilver, undercoat + silver * .50 + flecks * .18)
    .multiplyScalar(.989 + grain * .038);
}

function blueHead(x, y, z) {
  const cheek = patch(Math.abs(x) - .59, y + .32, .37, .41, 0) * smoothstep(z, .24, .73);
  return blueCoat(x, y, z, cheek);
}

function blueTail(t, angle) {
  return blueCoat(Math.cos(angle) * .32, Math.sin(angle) * .32, t)
    .multiplyScalar(1 - smoothstep(t, .52, 1) * .13);
}

export function makeCatCoat(kind) {
  if (kind === 'blue') {
    return {
      head: blueHead,
      torso: (x, y, z) => blueCoat(x, y, z),
      tail: blueTail,
      leg: (x, y, z) => blueCoat(x, y, z),
      muzzle: blueHead,
    };
  }
  return { head: tabbyHead, torso: tabbyTorso, tail: tabbyTail, leg: tabbyLeg, muzzle: tabbyHead };
}
