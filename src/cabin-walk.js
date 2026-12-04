import { createCollision, PERSON } from './collision.js';

export function createCabinWalk(furniture) {
  const collision = createCollision();
  for (const shape of furniture) collision.add(shape);

  const body = [{ x: 0, z: 0, radius: .232 }];
  const boundary = (x, z, radius) => Math.max(
    -3.48 - x + radius, x - 3.58 + radius,
    -2.71 - z + radius, z - 2.85 + radius,
  );

  return function walk(position, direction, dt, companions) {
    const options = { body, boundary, layer: PERSON, actors: companions };
    const standing = collision.recover(position.x, position.z, options, .43);
    const length = Math.hypot(direction.x, direction.z);
    if (!length || !dt) return { ...standing, heading: null };

    const distance = Math.min(dt, .08) * (direction.running ? 3.45 : 2.25) / length;
    const moved = collision.travel(standing.x, standing.z, direction.x * distance, direction.z * distance, options);
    const dx = moved.x - standing.x;
    const dz = moved.z - standing.z;
    return { ...moved, heading: Math.hypot(dx, dz) > .001 ? Math.atan2(dx, dz) : null };
  };
}
