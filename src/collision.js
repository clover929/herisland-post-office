export const PERSON = 1;
export const PET = 2;
export const BOAT = 4;
export const WALK = PERSON | PET;
export const SOLID = WALK | BOAT;
export const FLOWERS = 8;

const GAP = .004;
const CELL = 2.5;
const NONE = { depth: 0 };
export const disk = (x, z, radius) => ({ x, z, radius, boundX: radius, boundZ: radius });
export function box(x, z, halfX, halfZ, heading = 0) {
  const cos = Math.cos(heading);
  const sin = Math.sin(heading);
  return {
    x, z, halfX, halfZ, cos, sin,
    boundX: Math.abs(cos) * halfX + Math.abs(sin) * halfZ,
    boundZ: Math.abs(sin) * halfX + Math.abs(cos) * halfZ,
  };
}

function contact(shape, x, z, radius) {
  const dx = x - shape.x;
  const dz = z - shape.z;
  if (Math.abs(dx) >= shape.boundX + radius || Math.abs(dz) >= shape.boundZ + radius) return NONE;
  if (shape.radius !== undefined) {
    const length = Math.hypot(dx, dz);
    const depth = shape.radius + radius - length;
    if (depth <= 0) return NONE;
    return length > 1e-8 ? { depth, nx: dx / length, nz: dz / length } : { depth, nx: 1, nz: 0 };
  }
  const px = shape.cos * dx - shape.sin * dz;
  const pz = shape.sin * dx + shape.cos * dz;
  const sideX = Math.sign(px) || 1;
  const sideZ = Math.sign(pz) || 1;
  const edgeX = Math.abs(px) - shape.halfX;
  const edgeZ = Math.abs(pz) - shape.halfZ;
  const outside = Math.hypot(Math.max(edgeX, 0), Math.max(edgeZ, 0));
  const depth = radius - outside - Math.min(Math.max(edgeX, edgeZ), 0);
  if (depth <= 0) return NONE;
  const nx = outside > 0 ? sideX * Math.max(edgeX, 0) / outside : edgeX > edgeZ ? sideX : 0;
  const nz = outside > 0 ? sideZ * Math.max(edgeZ, 0) / outside : edgeX <= edgeZ ? sideZ : 0;
  return { depth, nx: nx * shape.cos + nz * shape.sin, nz: nz * shape.cos - nx * shape.sin };
}

export function createCollision() {
  const cells = new Map();
  const key = (cx, cz) => cx + cz * 100000;
  function add(shape, layer = WALK, enabled) {
    const entry = { ...shape, layer, enabled };
    for (let cx = Math.floor((shape.x - shape.boundX) / CELL); cx <= Math.floor((shape.x + shape.boundX) / CELL); cx++) {
      for (let cz = Math.floor((shape.z - shape.boundZ) / CELL); cz <= Math.floor((shape.z + shape.boundZ) / CELL); cz++) {
        const index = key(cx, cz);
        if (!cells.has(index)) cells.set(index, []);
        cells.get(index).push(entry);
      }
    }
  }
  function deepest(x, z, radius, layer, dynamic) {
    let hit = NONE;
    for (let cx = Math.floor((x - radius) / CELL); cx <= Math.floor((x + radius) / CELL); cx++) {
      for (let cz = Math.floor((z - radius) / CELL); cz <= Math.floor((z + radius) / CELL); cz++) {
        const bucket = cells.get(key(cx, cz));
        if (!bucket) continue;
        for (const shape of bucket) {
          if (!(shape.layer & layer) || shape.enabled && !shape.enabled()) continue;
          const next = contact(shape, x, z, radius);
          if (next.depth > hit.depth) hit = next;
        }
      }
    }
    for (const shape of dynamic ?? []) {
      const next = contact(shape, x, z, radius);
      if (next.depth > hit.depth) hit = next;
    }
    return hit;
  }

  function collisionAt(x, z, options) {
    let hit = NONE;
    for (const piece of options.body) {
      const px = x + piece.x;
      const pz = z + piece.z;
      const obstruction = deepest(px, pz, piece.radius, options.layer, options.actors);
      if (obstruction.depth > hit.depth) hit = obstruction;
      const outside = options.boundary(px, pz, piece.radius);
      if (outside > hit.depth) {
        const stride = .036;
        const dx = options.boundary(px - stride, pz, piece.radius) - options.boundary(px + stride, pz, piece.radius);
        const dz = options.boundary(px, pz - stride, piece.radius) - options.boundary(px, pz + stride, piece.radius);
        const length = Math.hypot(dx, dz);
        hit = length > 1e-6 ? { depth: outside, nx: dx / length, nz: dz / length } : { depth: outside, nx: 0, nz: 0 };
      }
    }
    return hit;
  }
  const isFree = (x,z,options) => collisionAt(x,z,options).depth <= GAP;

  function recover(x, z, options, allowance = .8) {
    let here = { x, z };
    const first = collisionAt(x, z, options);
    if (first.depth <= GAP) return here;
    let contact = first;
    for (let pass = 0; pass < 6; pass++) {
      const push = Math.min(contact.depth + GAP, allowance);
      const aim = { x: here.x + contact.nx * push, z: here.z + contact.nz * push };
      if (Math.hypot(aim.x - x, aim.z - z) > allowance + GAP) break;
      const after = collisionAt(aim.x, aim.z, options);
      if (after.depth >= contact.depth - GAP * .25) break;
      here = aim;
      if (after.depth <= GAP) return here;
      contact = after;
    }
    // Multiple overlapping shapes can make the nearest face point into a second prop.
    const start = Math.max(.06, Math.min(.2, first.depth * .46));
    for (let ring = start; ring <= allowance + GAP; ring += Math.max(.08, ring * .24)) {
      for (let i = 0; i < 20; i++) {
        const turn = i * Math.PI / 10;
        const aim = { x: x + Math.cos(turn) * ring, z: z + Math.sin(turn) * ring };
        const after = collisionAt(aim.x, aim.z, options);
        if (after.depth <= GAP) return aim;
        if (after.depth < contact.depth) { here = aim; contact = after; }
      }
    }
    return here;
  }

  function travel(x, z, dx, dz, options) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .105));
    const strideX = dx / steps;
    const strideZ = dz / steps;
    let current = collisionAt(x,z,options);
    for (let i=0; i<steps; i++) {
      let drag = 0;
      if (options.layer & WALK) {
        for (const piece of options.body) {
          const growth = deepest(x + strideX + piece.x, z + strideZ + piece.z, piece.radius, FLOWERS);
          drag = Math.max(drag, Math.min(.20, growth.depth * 1.18));
        }
      }
      const vx = strideX * (1 - drag);
      const vz = strideZ * (1 - drag);
      const hit = collisionAt(x+vx,z+vz,options);
      if (hit.depth <= GAP || hit.depth < current.depth - 1e-5) {
        x += vx;
        z += vz;
        current = hit;
        continue;
      }
      let far = 1;
      let near = 0;
      // Finish the approach to the surface before spending the remaining movement along it.
      for (let j = 0; j < 5; j++) {
        const ratio = (near + far) * .5;
        const depth = collisionAt(x+vx*ratio,z+vz*ratio,options).depth;
        if (depth <= GAP || depth < current.depth - 1e-5) near = ratio;
        else far = ratio;
      }
      x += vx * near;
      z += vz * near;
      current = collisionAt(x,z,options);
      const dot = Math.min(0, vx * hit.nx + vz * hit.nz);
      const sx = (vx - dot * hit.nx) * (1 - near);
      const sz = (vz - dot * hit.nz) * (1 - near);
      const slides = [[sx,sz], [sx*.5,sz*.5], Math.abs(vx) >= Math.abs(vz) ? [vx*(1-near),0] : [0,vz*(1-near)], Math.abs(vx) >= Math.abs(vz) ? [0,vz*(1-near)] : [vx*(1-near),0]];
      for (const [dx,dz] of slides) {
        if (dx*dx + dz*dz < 1e-10) continue;
        const next = collisionAt(x+dx,z+dz,options);
        if (next.depth > GAP && next.depth >= current.depth - 1e-5) continue;
        x += dx;
        z += dz;
        current = next;
        break;
      }
    }
    return { x,z };
  }

  function route(x, z, targetX, targetZ, options) {
    const stride = .39;
    const start = { x,z, cost: 0, cx: 0, cz: 0, previous: null };
    const queue = [start];
    const queued = new Map([[0,0]]);
    const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
    const goalScore = (node) => Math.hypot(targetX-node.x,targetZ-node.z);
    let nearest = start;
    for (let pass=0; pass<340 && queue.length; pass++) {
      let shortest = 0;
      for (let i=1; i<queue.length; i++) {
        if (queue[i].cost+goalScore(queue[i]) < queue[shortest].cost+goalScore(queue[shortest])) shortest = i;
      }
      const [node] = queue.splice(shortest,1);
      const distance = goalScore(node);
      if (distance < goalScore(nearest)) nearest = node;
      if (distance < stride*.93) break;
      for (const [dx,dz] of dirs) {
        const cx = node.cx+dx;
        const cz = node.cz+dz;
        const cost = node.cost + stride * (dx && dz ? Math.SQRT2 : 1);
        if (cost > 17) continue;
        const address = key(cx,cz);
        if ((queued.get(address) ?? Infinity) <= cost) continue;
        const px = x + cx*stride;
        const pz = z + cz*stride;
        if (!isFree(px,pz,options) || !isFree((px+node.x)*.5,(pz+node.z)*.5,options)) continue;
        queued.set(address,cost);
        queue.push({ x:px,z:pz,cx,cz,cost,previous:node });
      }
    }
    const path = [];
    for (let node=nearest; node.previous; node=node.previous) path.push({ x:node.x,z:node.z });
    return path.reverse();
  }
  return { add, travel, recover, isFree, route };
}
