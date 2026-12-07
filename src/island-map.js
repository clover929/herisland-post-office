const ink = '#334e43';
const land = '#b2c39c';
const water = '#80b2b0';
const orchardColors = { apple: '#c89a82', cherry: '#b7889f', lemon: '#d9c678' };
export const REGION_NAMES = {
  town: 'Conch Town', forest: 'Windwood Forest', harbor: 'East Shore Harbor', beach: 'Shell Beach',
  sea: 'Island Waters', waterfall: 'Windveil Falls', hill: 'Northwest Hills', cliff: 'Listening Cliff',
  mountain: 'Pinecrest Mountain', lake: 'Stillwater Lake', river: 'Reed River', ranch: 'Highland Pasture',
  orchard: 'Hillside Orchard', sports: 'Sports Fields', garden: 'Lakeside Garden',
};

export function mapProjection(bounds, width, height) {
  const { minX, maxX, minZ, maxZ } = bounds;
  const scale = Math.min((width - 18) / (maxX - minX), (height - 18) / (maxZ - minZ));
  const left = (width - (maxX - minX) * scale) * .5;
  const top = (height - (maxZ - minZ) * scale) * .5;
  return (x, z) => [left + (x - minX) * scale, top + (z - minZ) * scale];
}

function labelsFor(landmarks) {
  const anchors = new Map(landmarks.map(({ x, z, kind }) => [kind, [x, z]]));
  anchors.set('town', [0, 3]);
  anchors.set('forest', [-13, -16]);
  anchors.set('harbor', [21, 10]);
  anchors.set('beach', [-13, 17]);
  anchors.set('garden', [-14, -26]);
  return ['town', 'forest', 'lake', 'mountain', 'orchard', 'ranch', 'sports', 'harbor',
    'beach', 'waterfall', 'river', 'garden', 'cliff', 'hill']
    .filter((kind) => anchors.has(kind))
    .map((kind) => ({ label: REGION_NAMES[kind], position: anchors.get(kind) }));
}

function drawLabels(context, project, labels, width, height) {
  const placed = [];
  context.font = `650 ${width < 210 ? 9 : 10}px system-ui`;
  context.textBaseline = 'middle';
  for (const { label, position } of labels) {
    const [px, py] = project(...position);
    const textWidth = context.measureText(label).width;
    const right = px + 7;
    const left = px - textWidth - 7;
    const choices = [0, -13, 13, -26, 26].flatMap(offset =>
      [[right, py + offset], [left, py + offset]]);
    const candidate = choices.map(([xx, yy]) => ({ xx, yy, right: xx + textWidth }))
      .find((p) => p.xx >= 4 && p.right <= width - 4 && p.yy >= 7 && p.yy < height - 6 &&
        !placed.some((other) => Math.abs(p.yy - other.yy) < 14 && p.xx < other.right + 5 && p.right > other.xx - 5));
    if (!candidate) continue;
    placed.push(candidate);
    const { xx, yy } = candidate;
    if (Math.abs(yy - py) > 6) {
      context.beginPath();
      context.moveTo(px, py);
      context.lineTo(px < xx ? xx - 2 : candidate.right + 2, yy);
      context.strokeStyle = '#68867399';
      context.lineWidth = .75;
      context.stroke();
    }
    context.strokeStyle = '#f0f2df';
    context.lineWidth = 2.4;
    context.strokeText(label, xx, yy);
    context.fillStyle = ink;
    context.fillText(label, xx, yy);
  }
}

export function createIslandMap(canvas, world) {
  const context = canvas.getContext('2d');
  if (!context) return { draw() {} };
  const layer = document.createElement('canvas');
  const base = layer.getContext('2d');
  const { bounds, lake, river, trails, orchardPaths = [], orchards = [], pasture = [], sports = [], landmarks = [] } = world.mapData;
  const labels = labelsFor(landmarks);
  let width = 0;
  let height = 0;
  let ratio = 0;
  let project;
  let lastTide;
  let displayedX;
  let displayedZ;
  let displayedHeading;

  function resize() {
    const nextWidth = canvas.clientWidth;
    const nextHeight = canvas.clientHeight;
    const nextRatio = Math.min(window.devicePixelRatio || 1, 2);
    if (!nextWidth || !nextHeight) return false;
    if (width !== nextWidth || height !== nextHeight || ratio !== nextRatio) {
      width = nextWidth;
      height = nextHeight;
      ratio = nextRatio;
      layer.width = canvas.width = Math.round(width * ratio);
      layer.height = canvas.height = Math.round(height * ratio);
      project = mapProjection(bounds, width, height);
      lastTide = undefined;
    }
    return true;
  }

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
    base.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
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
    drawLabels(base, project, labels, width, height);
  }

  function draw(frame) {
    if (!resize()) return;
    const { x, z, heading } = world.playerMapPose ?? frame;
    const backgroundChanged = lastTide !== frame.tide;
    if (!backgroundChanged && displayedX === x && displayedZ === z && displayedHeading === heading) return;
    if (backgroundChanged) paintBase(frame.tide);
    displayedX = x;
    displayedZ = z;
    displayedHeading = heading;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.drawImage(layer, 0, 0);
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    context.save();
    context.translate(...project(x, z));
    context.rotate(-(heading ?? 0));
    context.beginPath();
    context.arc(0, 0, 4.2, Math.PI * .82, Math.PI * 2.18);
    context.lineTo(0, 7.9);
    context.closePath();
    context.fillStyle = '#a45542';
    context.fill();
    context.lineJoin = 'round';
    context.lineWidth = 1.6;
    context.strokeStyle = '#fff6df';
    context.stroke();
    context.restore();
  }

  return { draw };
}
