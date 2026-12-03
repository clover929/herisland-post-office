const ink = '#334e43';
const land = '#b2c39c';
const water = '#80b2b0';
const orchardColors = { apple: '#c89a82', cherry: '#b7889f', lemon: '#d9c678' };
const landmarkNames = {
  waterfall: '瀑布', hill: '丘陵', cliff: '海崖', mountain: '青松山',
  lake: '静水湖', river: '芦苇河', bridge: '木桥', ranch: '牧场', coop: '鸡舍',
  orchard: '种植园', sports: '运动平原',
};
const pointNames = { shop: '商店', post: '邮局', dock: '港口', hobbies: '兴趣社区' };

export function mapProjection(bounds, width, height) {
  const { minX, maxX, minZ, maxZ } = bounds;
  const scale = Math.min((width - 50) / (maxX - minX), (height - 16) / (maxZ - minZ));
  const left = (width - (maxX - minX) * scale) * .5;
  const top = (height - (maxZ - minZ) * scale) * .5;
  return (x, z) => [left + (x - minX) * scale, top + (z - minZ) * scale];
}

function labelsFor(world) {
  const town = world.points.filter(({ type }) => Object.hasOwn(pointNames, type))
    .map(({ x, z, type }) => ({ x, z, label: pointNames[type], kind: type }));
  const hobby = town.find(({ kind }) => kind === 'hobbies');
  const landscape = world.mapData.landmarks.filter(({ kind }) => kind !== 'hobbies')
    .map(({ x, z, label, kind }) => ({ x, z, label: landmarkNames[kind] || label, kind }));
  const featured = landscape.filter(({ kind }) => kind === 'orchard' || kind === 'sports');
  const shore = [{ x: -20, z: -15, label: '森林', kind: 'forest' }, { x: -13, z: 17, label: '沙滩', kind: 'beach' }];
  return [hobby, ...featured, ...town.filter(({ kind }) => kind !== 'hobbies'),
    ...landscape.filter((point) => !featured.includes(point)), ...shore].filter(Boolean);
}

function drawLabels(context, project, world, width, height) {
  const placed = [];
  context.font = '650 10px "PingFang SC", system-ui';
  context.textBaseline = 'middle';
  for (const { x, z, label, kind } of labelsFor(world)) {
    const [px, py] = project(x, z);
    const textWidth = context.measureText(label).width;
    const right = px + 7;
    const left = px - textWidth - 7;
    const above = py - 12;
    const below = py + 12;
    const choices = kind === 'hobbies' ? [[left, above], [right, above]] : [];
    choices.push([right, py], [left, py], [right, above], [left, above],
      [right, below], [left, below], [px - textWidth / 2, py - 19], [px - textWidth / 2, py + 18]);
    const candidate = choices.map(([xx, yy]) => ({ xx, yy, right: xx + textWidth }))
      .find((p) => p.xx >= 4 && p.right <= width - 5 && p.yy >= 7 && p.yy < height - 6 &&
        !placed.some((other) => Math.abs(p.yy - other.yy) < 11 && p.xx < other.right + 4 && p.right > other.xx - 4));
    if (candidate) {
      placed.push(candidate);
      const { xx, yy, right } = candidate;
      if (Math.abs(yy - py) > 6) {
        context.beginPath();
        context.moveTo(px, py);
        context.lineTo(Math.max(xx - 2, Math.min(right + 2, px)), yy);
        context.strokeStyle = kind === 'hobbies' ? '#497365' : '#6a806a9c';
        context.lineWidth = .8;
        context.stroke();
      }
      context.strokeStyle = '#ecedd4dc';
      context.lineWidth = 2.7;
      context.strokeText(label, xx, yy);
      context.fillStyle = ink;
      context.fillText(label, xx, yy);
    }
    context.fillStyle = kind === 'hobbies' ? '#466c59' : orchardColors[kind] || '#f9f0d9';
    context.strokeStyle = '#fff4d9';
    context.lineWidth = .7;
    context.beginPath();
    context.arc(px, py, kind === 'hobbies' ? 2.7 : 1.85, 0, Math.PI * 2);
    context.fill();
    if (kind === 'hobbies' || orchardColors[kind]) context.stroke();
  }
}

export function createIslandMap(canvas, world) {
  const context = canvas.getContext('2d');
  if (!context) return { draw() {} };
  const width = canvas.width / 2;
  const height = canvas.height / 2;
  const project = mapProjection(world.mapData.bounds, width, height);
  const layer = document.createElement('canvas');
  layer.width = canvas.width;
  layer.height = canvas.height;
  const base = layer.getContext('2d');
  const { lake, river, trails, orchardPaths = [], orchards = [], pasture = [], sports = [] } = world.mapData;
  const stage = world.points.find(({ type }) => type === 'contest');
  let lastTide;

  function shape(points, close = false) {
    base.beginPath();
    for (const [index, [x, z]] of points.entries()) {
      const p = project(x, z);
      if (index === 0) base.moveTo(...p);
      else base.lineTo(...p);
    }
    if (close) base.closePath();
  }

  function paintBase(tide) {
    lastTide = tide;
    base.setTransform(2, 0, 0, 2, 0, 0);
    base.fillStyle = '#c8dfda';
    base.fillRect(0, 0, width, height);
    shape(world.landOutline, true);
    base.strokeStyle = '#e7dcaf';
    base.lineWidth = tide === 'low' ? 5 : 3.2;
    base.stroke();
    base.fillStyle = land;
    base.fill();
    base.save();
    base.clip();
    base.fillStyle = '#97b28b';
    for (const [x, z, w, h] of [[-27,-21,24,12], [-34,-53,18,8], [-41,-38,12,10]]) {
      base.beginPath();
      base.ellipse(...project(x, z), w, h, -.38, 0, Math.PI * 2);
      base.fill();
    }
    if (pasture.length) {
      shape(pasture, true);
      base.fillStyle = '#c4cb8f';
      base.fill();
      base.strokeStyle = '#a7a977';
      base.lineWidth = .8;
      base.stroke();
    }
    if (sports.length) {
      shape(sports, true);
      base.fillStyle = '#a8b483';
      base.fill();
      base.strokeStyle = '#eef0d3';
      base.lineWidth = .8;
      base.stroke();
    }
    for (const zone of orchards) {
      shape(zone.outline, true);
      base.fillStyle = orchardColors[zone.item];
      base.globalAlpha = .58;
      base.fill();
      base.globalAlpha = 1;
      base.strokeStyle = '#e7dec4';
      base.lineWidth = .9;
      base.stroke();
    }
    base.lineWidth = 1.3;
    base.lineCap = 'round';
    base.lineJoin = 'round';
    base.strokeStyle = '#f2e6bf';
    for (const trail of trails || orchardPaths) {
      shape(trail);
      base.stroke();
    }
    shape(river);
    base.lineWidth = 2.4;
    base.strokeStyle = water;
    base.stroke();
    shape(lake, true);
    base.fillStyle = water;
    base.fill();
    base.lineWidth = 1;
    base.strokeStyle = '#d5dcbc';
    base.stroke();
    base.restore();
    if (stage) {
      const [x, y] = project(stage.x, stage.z);
      base.fillStyle = '#9a6857';
      base.strokeStyle = '#fff0cb';
      base.lineWidth = .75;
      base.fillRect(x - 3.3, y - 2.8, 6.6, 4.8);
      base.strokeRect(x - 3.3, y - 2.8, 6.6, 4.8);
    }
    drawLabels(base, project, world, width, height);
  }

  function draw(frame, used) {
    if (lastTide !== frame.tide) paintBase(frame.tide);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.drawImage(layer, 0, 0);
    context.setTransform(2, 0, 0, 2, 0, 0);
    for (const point of world.points) {
      const isFishing = point.type === 'fish' && (!used[point.id] || point.id === frame.lakeFishing?.pointId) &&
        (frame.sailing ? point.mode !== 'shore' : point.mode === 'shore');
      if (!isFishing && point.id !== frame.herding?.nextId) continue;
      context.beginPath();
      context.arc(...project(point.x, point.z), isFishing ? 2.7 : 4, 0, Math.PI * 2);
      context.fillStyle = isFishing ? '#336975' : '#ad7b3c';
      context.fill();
      context.lineWidth = 1.25;
      context.strokeStyle = '#fff6df';
      context.stroke();
    }
    const [px, py] = project(frame.x, frame.z);
    context.beginPath();
    context.arc(Math.max(5, Math.min(width - 5, px)), Math.max(5, Math.min(height - 5, py)), 3.8, 0, Math.PI * 2);
    context.fillStyle = '#a45542';
    context.fill();
    context.lineWidth = 1.6;
    context.strokeStyle = '#fff6df';
    context.stroke();
  }

  return { draw };
}
