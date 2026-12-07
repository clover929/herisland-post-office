import * as THREE from './assets/three.module.js';

const INK = '#463d3a';
const TIMBER_INK = '#55433b';
const GLASS = '#496969';
const CREAM = '#eddab4';
const BRASS = '#c99662';
const STILL = new THREE.Matrix4();
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const ROUND = new THREE.SphereGeometry(1, 10, 6);
const PIN = new THREE.CylinderGeometry(1, 1, 1, 8);

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function blend(a, b, amount) {
  return new THREE.Color(a).lerp(new THREE.Color(b), amount);
}

function paintTexture(wood, maxAnisotropy) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const sample = seeded(wood ? 719 : 493);
  ctx.fillStyle = wood ? '#eadfce' : '#f4eee3';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < (wood ? 620 : 470); i++) {
    const x = sample() * 256;
    const y = sample() * 256;
    const long = wood ? 13 + sample() ** 2 * 90 : 4 + sample() ** 2 * 29;
    const high = wood ? .7 + sample() ** 2 * 2 : .65 + sample() ** 3 * 4.2;
    ctx.fillStyle = sample() > .53 ? `rgba(111,82,64,${sample() * (wood ? .16 : .11)})` : `rgba(255,253,240,${sample() * .38})`;
    ctx.fillRect(x, y, long, high);
    if (x + long > 256) ctx.fillRect(x - 256, y, long, high);
  }
  for (let i = 0; i < 450; i++) {
    const side = sample() + .45;
    ctx.fillStyle = sample() > .5 ? 'rgba(100,75,69,.056)' : 'rgba(255,255,255,.34)';
    ctx.fillRect(sample() * 256, sample() * 256, side, side);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(8, maxAnisotropy);
  return map;
}

function sealShape(width, height, arch = 0, x = 0, y = 0) {
  const shape = new THREE.Shape();
  const left = x - width * .5;
  const right = x + width * .5;
  const bottom = y - height * .5;
  const top = y + height * .5;
  const corner = Math.min(width * .11, .035);
  shape.moveTo(left + corner, bottom);
  shape.lineTo(right - corner, bottom);
  shape.quadraticCurveTo(right, bottom, right, bottom + corner);
  shape.lineTo(right, top - (arch || corner));
  if (arch) shape.quadraticCurveTo(right, top, x, top).quadraticCurveTo(left, top, left, top - arch);
  else shape.quadraticCurveTo(right, top, right - corner, top).lineTo(left + corner, top).quadraticCurveTo(left, top, left, top - corner);
  shape.lineTo(left, bottom + corner);
  shape.quadraticCurveTo(left, bottom, left + corner, bottom);
  return shape;
}

function extruded(shape, depth, bevel = 0, curves = 3) {
  return new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(depth - 2 * bevel, .002),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: curves,
  }).translate(0, 0, -depth * .5 + bevel);
}

function pose(x, y, z, rx = 0, ry = 0, rz = 0) {
  return new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
}

// Bake compatible parts into a small set of textured meshes. Each model keeps its own origin.
function workshop(parent, materials) {
  const batches = new Map();
  const vertex = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const transform = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  const normals = new THREE.Matrix3();
  const rgb = new THREE.Color();
  function put(geometry, paint, x, y, z, sx, sy, sz, kind, anchor, uvx, uvy, rz = 0) {
    if (!batches.has(kind)) batches.set(kind, { xyz: [], normals: [], color: [], uv: [] });
    const batch = batches.get(kind);
    local.makeRotationZ(rz).scale(vertex.set(sx, sy, sz)).setPosition(x, y, z);
    transform.multiplyMatrices(anchor, local);
    normals.getNormalMatrix(transform);
    rgb.set(paint);
    const source = geometry.attributes;
    const index = geometry.index;
    const points = index ? index.count : source.position.count;
    for (let i = 0; i < points; i++) {
      const vi = index ? index.getX(i) : i;
      vertex.fromBufferAttribute(source.position, vi).applyMatrix4(transform);
      normal.fromBufferAttribute(source.normal, vi).applyNormalMatrix(normals);
      batch.xyz.push(vertex.x, vertex.y, vertex.z);
      batch.normals.push(normal.x, normal.y, normal.z);
      batch.color.push(rgb.r, rgb.g, rgb.b);
      batch.uv.push(source.uv.getX(vi) * uvx + (x * .353 + z * .13), source.uv.getY(vi) * uvy + (y * .192 + z * .27));
    }
  }
  const box = (paint, x, y, z, w, h, d, kind = 'paint', anchor = STILL, rz = 0) => put(UNIT_BOX, paint, x,y,z,w,h,d,kind,anchor,kind === 'wood' ? .95 : (w + d) / 2.1, Math.max(.18, h / 1.35), rz);
  const ball = (paint, x, y, z, w, h, d, kind = 'paint', anchor = STILL) => put(ROUND,paint,x,y,z,w,h,d,kind,anchor,1,1);
  const pin = (paint, x, y, z, w, h, d, kind = 'paint', anchor = STILL) => put(PIN,paint,x,y,z,w,h,d,kind,anchor,.8,1);
  function plate(shape, paint, x, y, z, depth, bevel = 0, kind = 'paint', anchor = STILL) {
    const geometry = extruded(shape,depth,bevel);
    put(geometry,paint,x,y,z,1,1,1,kind,anchor,1.05,1.05);
    geometry.dispose();
  }
  function panel(paint,x,y,z,w,h,d,kind = 'paint',anchor = STILL,bevel = .018,arch = 0) {
    plate(sealShape(w - bevel * 2, h - bevel * 2, arch),paint,x,y,z,d,bevel,kind,anchor);
  }
  function finish() {
    for (const [kind, batch] of batches) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(batch.xyz, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(batch.normals, 3));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(batch.color, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(batch.uv, 2));
      const mesh = new THREE.Mesh(geometry,materials[kind]);
      mesh.castShadow = kind !== 'glass';
      mesh.receiveShadow = true;
      parent.add(mesh);
    }
  }
  return { box, ball, pin, plate, panel, finish };
}

function shadeWindow(kit, x, y, z, size, finishColor, rotate, arched, shutters) {
  const anchor = pose(x,y,z,0,rotate);
  const arch = arched ? .21 * size : 0;
  kit.panel(INK,0,0,.005,1.12*size,1.18*size,.097,'wood',anchor,.016,arch);
  kit.panel(CREAM,0,.004,.048,1.035*size,1.1*size,.075,'wood',anchor,.014,arch);
  kit.panel(blend(GLASS,INK,.28),0,.005,.085,.866*size,.93*size,.029,'paint',anchor,.008,arch*.87);
  kit.panel('#66898a',0,.023,.102,.773*size,.837*size,.017,'glass',anchor,.006,arch*.69);
  kit.panel('#75968f',0,-.232*size,.112,.757*size,.269*size,.009,'glass',anchor,.003);
  // A leaded sash and a small painted reflection break up the window surface.
  kit.box('#bdc2a5',-.115*size,.215*size,.114,.21*size,.038*size,.009,'glass',anchor,.32);
  kit.box('#a1b9aa',-.096*size,.141*size,.114,.14*size,.023*size,.009,'glass',anchor,.32);
  kit.box(INK,0,-.064*size,.117,.054*size,.859*size,.019,'wood',anchor);
  kit.box('#d7c19c',0,-.073*size,.13,.026*size,.84*size,.019,'wood',anchor);
  kit.box(INK,0,-.166*size,.114,.852*size,.046*size,.02,'wood',anchor);
  kit.box(CREAM,0,-.163*size,.128,.846*size,.024*size,.017,'wood',anchor);
  kit.panel(TIMBER_INK,0,-.567*size,.119,1.23*size,.104*size,.211,'wood',anchor,.014);
  kit.panel(CREAM,0,-.534*size,.142,1.16*size,.054*size,.179,'wood',anchor,.013);
  if (!shutters) return;
  for (const side of [-1,1]) {
    const sx = side * .616 * size;
    kit.panel(INK,sx,-.103*size,.022,.246*size,.824*size,.081,'wood',anchor,.016);
    kit.panel(finishColor,sx,-.1*size,.065,.201*size,.748*size,.052,'wood',anchor,.012);
    for (let j = 0; j < 5; j++) {
      const slatY = (.189 - j*.135) * size;
      kit.box(blend(finishColor,INK,.27),sx,slatY,.094,.156*size,.043*size,.013,'wood',anchor);
      kit.box(blend(finishColor,CREAM,.24),sx,slatY+.029*size,.095,.15*size,.016*size,.012,'wood',anchor);
    }
  }
}

function plankDoor(kit, z, paint, arched) {
  const arch = arched ? .29 : 0;
  kit.panel(INK,0,1.005,z+.027,1.25,1.845,.13,'wood',STILL,.023,arch);
  kit.panel(CREAM,0,1.004,z+.089,1.145,1.755,.097,'wood',STILL,.021,arch*.96);
  kit.panel(TIMBER_INK,0,.988,z+.143,.986,1.636,.078,'wood',STILL,.013,arch*.87);
  kit.panel(paint,0,.986,z+.178,.911,1.571,.067,'wood',STILL,.016,arch*.79);
  kit.panel(INK,0,1.278,z+.218,.694,.722,.039,'wood',STILL,.012,arch*.76);
  kit.panel('#70908b',0,1.278,z+.24,.59,.629,.022,'glass',STILL,.008,arch*.62);
  kit.panel('#a9b6a0',0,1.052,z+.256,.57,.12,.012,'glass',STILL,.004);
  kit.box(CREAM,0,1.321,z+.266,.027,.523,.024,'wood');
  kit.box(CREAM,0,1.257,z+.268,.605,.029,.018,'wood');
  for (const side of [-1,1]) {
    const x = side*.178;
    kit.panel(blend(paint,INK,.32),x,.591,z+.224,.292,.438,.022,'wood',STILL,.009);
    kit.panel(blend(paint,CREAM,.18),x,.596,z+.239,.245,.382,.023,'wood',STILL,.008);
  }
  kit.panel(TIMBER_INK,.352,.883,z+.232,.091,.19,.039,'wood',STILL,.01);
  kit.ball(BRASS,.355,.893,z+.275,.045,.048,.037);
  kit.box(INK,0,.213,z+.14,1.201,.038,.165,'wood');
}

function frontSteps(kit,z,width) {
  kit.panel('#67574c',0,.068,z+.49,width+.22,.175,.63,'paint',STILL,.026);
  kit.panel('#ac9275',0,.144,z+.46,width+.22,.065,.62,'paint',STILL,.02);
  kit.panel('#8a7564',0,.173,z+.26,width,.17,.49,'paint',STILL,.021);
  kit.panel('#c6a98a',0,.247,z+.253,width+.04,.056,.501,'paint',STILL,.023);
  for (const x of [-.31,.13,.46]) kit.box('#96816b',x,.278,z+.253,.013,.013,.46);
}

function mortarBase(kit, w, d, random) {
  kit.panel('#686154',0,.048,0,w+.13,.36,d+.13,'paint',STILL,.036);
  const colors = ['#a79a83','#9b8974','#af9c84','#b6a38a','#958876'];
  for (const [span, anchor] of [[w,pose(0,0,d/2)], [w,pose(0,0,-d/2,0,Math.PI)], [d,pose(w/2,0,0,0,Math.PI/2)], [d,pose(-w/2,0,0,0,-Math.PI/2)]]) {
    const count = Math.ceil(span / .49);
    const cell = span / count;
    for (let i = 0; i < count; i++) {
      kit.panel(colors[Math.floor(random()*colors.length)],(i+.5)*cell-span*.5,.073+random()*.026,.069,cell-.031,.192+random()*.045,.081,'paint',anchor,.021);
    }
    kit.box('#c3ab8c',0,.228,.085,span+.065,.049,.082,'paint',anchor);
  }
}

function cedarRoof(kit,w,d,h,gable,roof,trim,random) {
  const slant = Math.atan2(gable,w*.5+.36);
  const length = Math.hypot(w*.5+.36,gable);
  const width = d+.67;
  const shadow = blend(roof,INK,.52);
  const seam = blend(roof,INK,.18);
  for (const side of [-1,1]) {
    const slope = pose(side*(w*.25+.18),h+gable/2+.153,0,0,0,-side*slant);
    kit.box(shadow,0,0,0,length,.185,width,'wood',slope);
    const rows = Math.max(5,Math.ceil(length/.51));
    const columns = Math.ceil(width/.46);
    const cellX = length / rows;
    const cellZ = width / columns;
    for (let row=0; row<rows; row++) {
      const shiftedRow = row%2===0;
      for (let col=0; col<columns+Number(shiftedRow); col++) {
        const start = Math.max(0,(col-(shiftedRow ? .5 : 0))*cellZ);
        const end = Math.min(width,(col+(shiftedRow ? .5 : 1))*cellZ);
        const sx = side*(length*.5-(row+.5)*cellX);
        const sz = (start+end)*.5-width*.5;
        const tileColor = blend(roof, random()>.48 ? CREAM : INK,random()*.23);
        const tileDepth = end-start-.014;
        kit.box(tileColor,sx,.126+row*.004,sz,cellX*1.025,.069,tileDepth,'paint',slope,side*.035);
        kit.box(blend(tileColor,INK,.23),sx+side*cellX*.48,.106+row*.004,sz,.024,.048,tileDepth,'paint',slope);
        if (random()>.68) kit.box(blend(tileColor,CREAM,.23),sx-.028,.161+row*.004,sz-.018,cellX*.37,.009,tileDepth*.53,'paint',slope);
      }
    }
    for (const front of [-1,1]) {
      const fasz = front*(width*.5+.037);
      kit.box(shadow,0,.016,fasz,length+.093,.207,.094,'wood',slope);
      kit.box(blend(trim,INK,.29),0,.053,fasz+front*.037,length+.052,.049,.024,'wood',slope);
      kit.box(trim,0,-.043,fasz+front*.037,length+.027,.034,.028,'wood',slope);
    }
    kit.box(shadow,side*(length*.5+.019),-.019,0,.095,.211,width+.148,'wood',slope);
    kit.box(blend(trim,INK,.31),side*(length*.5+.069),-.016,0,.026,.048,width+.146,'wood',slope);
  }
  const count = Math.ceil(width/.45);
  for (let i=0;i<count;i++) {
    const z = ((i+.5)/count-.5)*width;
    const ring = pose(0,h+gable+.237,z,Math.PI/2);
    kit.pin(i%3===1 ? seam : blend(roof,CREAM,.13),0,0,0,.158,width/count-.021,.134,'paint',ring);
  }
}

function chimney(kit,w,d,h,gable,roof,random) {
  const x = w*.29;
  const z = -d*.23;
  const y = h+gable*.83;
  const clay = ['#946e62','#a67c6b','#ae826c','#9d7362'];
  kit.box('#664e45',x,y,z,.486,1.135,.61);
  for (let row=0; row<5; row++) {
    const cy = y-.43+row*.192;
    for (const direction of [-1,1]) {
      for (const face of [[x,z+direction*.299, .455,.06], [x+direction*.235,z,.054,.57]]) {
        const hue = clay[Math.floor(random()*clay.length)];
        kit.box(hue,face[0],cy,face[1],face[2],.16,face[3]);
      }
      const split = (row%2===0 ? -.085 : .10);
      kit.box('#785f52',x+split,cy,z+direction*.333,.018,.152,.009);
      kit.box('#785f52',x+direction*.265,cy,z+split,.009,.152,.019);
    }
  }
  kit.panel(INK,x,y+.541,z,.598,.131,.722,'paint',STILL,.022);
  kit.panel(blend(roof,CREAM,.12),x,y+.627,z,.628,.069,.746,'paint',STILL,.018);
  kit.box('#4f413b',x,y+.669,z,.4,.015,.46);
  for (const direction of [-1,1]) {
    kit.box('#7b665b',x+direction*.203,y+.667,z,.069,.038,.592);
    kit.box('#9a8070',x,y+.668,z+direction*.267,.419,.04,.068);
  }
}

function buildingBones(kit,w,d,h,gable,wall,trim,role,random) {
  kit.box(wall,0,h*.5+.12,0,w,h,d);
  const shape = new THREE.Shape();
  shape.moveTo(-w*.5,0).lineTo(w*.5,0).lineTo(0,gable-.035).lineTo(-w*.5,0);
  kit.plate(shape,wall,0,h+.117,0,d,.012);
  const band = blend(trim,INK,.48);
  for (const [span, anchor] of [[w,pose(0,0,d*.5)], [w,pose(0,0,-d*.5,0,Math.PI)], [d,pose(w*.5,0,0,0,Math.PI/2)], [d,pose(-w*.5,0,0,0,-Math.PI/2)]]) {
    kit.box(band,0,h+.082,.046,span+.088,.159,.118,'wood',anchor);
    kit.box(trim,0,h+.076,.112,span+.103,.062,.046,'wood',anchor);
    kit.box(blend(trim,CREAM,.25),0,h+.094,.145,span+.081,.024,.023,'wood',anchor);
    const seams = Math.ceil(span/.52);
    if (role === 'store') {
      for (let j=1; j<=6; j++) {
        const tap = .4 + j * .344;
        kit.box(blend(wall,INK,.25),0,tap,.008,span,.016,.012,'wood',anchor);
        kit.box(blend(wall,CREAM,.21),0,tap+.016,.009,span,.016,.011,'wood',anchor);
      }
    } else {
      for (let i=0;i<seams;i++) {
        const grainX = (random()-.5)*(span-.22);
        const grainY = .38+random()*(h-.72);
        kit.box(blend(wall,random()>.43 ? CREAM : INK,random()*.19),grainX,grainY,.009,.08+random()*.23,.018+random()*.021,.012,'paint',anchor, (random()-.5)*.045);
      }
    }
    for (const side of [-1,1]) {
      const offset = side*(span*.5-.047);
      kit.box(band,offset,(h+.3)*.5,.035,.115,h-.13,.101,'wood',anchor);
      kit.box(trim,offset,(h+.3)*.5,.097,.069,h-.13,.05,'wood',anchor);
    }
  }
}

function paintSign(parent, headline, subtitle, x, y, z, w, h, field, ink, accent) {
  const sheet = document.createElement('canvas');
  sheet.width = 768;
  sheet.height = Math.round(768*h/w);
  const ctx = sheet.getContext('2d');
  const edge = Math.min(35,sheet.height*.17);
  ctx.fillStyle = field;
  ctx.fillRect(0,0,sheet.width,sheet.height);
  const random = seeded(headline.charCodeAt(0) + 423);
  for (let i=0;i<104;i++) {
    ctx.fillStyle = i%3===0 ? 'rgba(83,56,48,.10)' : 'rgba(255,245,207,.20)';
    ctx.fillRect(random()*sheet.width,random()*sheet.height,4+random()*22,.5+random()*2.5);
  }
  ctx.lineWidth = edge*.145;
  ctx.strokeStyle = accent;
  ctx.strokeRect(edge,edge,sheet.width-edge*2,sheet.height-edge*2);
  for (const side of [-1,1]) {
    const center = (side < 0 ? .087 : .913)*sheet.width;
    ctx.beginPath();
    ctx.moveTo(center,sheet.height*.51-edge*.3);
    ctx.lineTo(center+edge*.19,sheet.height*.51);
    ctx.lineTo(center,sheet.height*.51+edge*.3);
    ctx.lineTo(center-edge*.19,sheet.height*.51);
    ctx.closePath();
    ctx.fillStyle = accent;
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = ink;
  ctx.font = `700 ${sheet.height*(subtitle ? .53 : .57)}px 'Noto Sans CJK SC', 'PingFang SC', 'Microsoft YaHei', Georgia, serif`;
  ctx.fillText(headline,sheet.width*.5,sheet.height*(subtitle ? .4 : .526),sheet.width*.71);
  if (subtitle) {
    ctx.fillStyle = accent;
    ctx.font = `700 ${sheet.height*.12}px Georgia, 'PingFang SC', serif`;
    ctx.fillText(subtitle,sheet.width*.5,sheet.height*.746,sheet.width*.70);
  }
  const texture = new THREE.CanvasTexture(sheet);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: .83 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);
  face.position.set(x,y,z);
  face.receiveShadow = true;
  parent.add(face);
}

function storefront(home,kit,d,h,role,trim) {
  if (role === 'home') {
    const z = d*.5;
    kit.panel('#567269',0,2.31,z+.089,1.62,.358,.12,'wood',STILL,.022);
    kit.panel('#deceb0',0,2.31,z+.155,1.49,.294,.036,'wood',STILL,.015);
    paintSign(home,'SEASIDE COTTAGE','',0,2.31,z+.178,1.39,.254,'#deceb0','#394f44','#6f8a79');
    return;
  }
  const post = role === 'post';
  const hobbies = role === 'hobbies';
  const w = post ? 3.39 : 2.31;
  const z = d*.5;
  const y = h + .519;
  const board = post ? '#d8b879' : '#b1b489';
  const border = post ? '#725041' : '#4b604f';
  kit.panel(INK,0,y,z+.073,w+.134,.664,.16,'wood',STILL,.025);
  kit.panel(board,0,y,z+.156,w+.036,.577,.099,'wood',STILL,.016);
  const titles = {
    post: ['ISLAND POST OFFICE','H E R I S L A N D  P O S T   &   C A F É'],
    store: ['GENERAL STORE','I S L A N D   P R O V I S I O N S'],
    hobbies: ['HOBBY WORKSHOP','CONCH TOWN COMMUNITY STUDIO'],
  };
  paintSign(home,...titles[role],0,y,z+.207,w-.096,.488,post ? '#e5ca94' : '#dbcfaa',post ? '#543f36' : '#3e5748',border);
  for (const side of [-1,1]) kit.ball(BRASS,side*(w*.5+.018),y,z+.209,.027,.027,.016);

  const awningW = post ? 2.76 : 2.19;
  const awningY = 2.28;
  const stripe = awningW/9;
  const canvas = post ? '#ad6e64' : hobbies ? '#699387' : '#788c73';
  kit.box(INK,0,awningY+.04,z+.13,awningW+.14,.08,.111,'wood');
  kit.box(blend(trim,INK,.27),0,awningY+.06,z+.185,awningW+.13,.039,.039,'wood');
  for (let i=0;i<9;i++) {
    const x = (i-4)*stripe;
    const pigment = i%2 ? '#ead8b5' : canvas;
    const plank = pose(x,awningY-.084,z+.52,.252);
    kit.box(pigment,0,0,0,stripe-.004,.038,.769,'paint',plank);
    kit.box(blend(pigment,CREAM,.23),0,.023,-.128,stripe*.81,.012,.131,'paint',plank);
    kit.box(blend(pigment,INK,.26),stripe*.47,.019,-.001,.011,.012,.774,'paint',plank);
    const valance = new THREE.Shape();
    valance.moveTo(-stripe*.498,.045).lineTo(stripe*.498,.045).lineTo(stripe*.498,-.025);
    valance.quadraticCurveTo(stripe*.24,-.147,0,-.143).quadraticCurveTo(-stripe*.37,-.132,-stripe*.498,-.027).lineTo(-stripe*.498,.045);
    kit.plate(valance,blend(pigment,INK,.23),x,awningY-.2,z+.901,.059,.007);
    kit.plate(valance,pigment,x,awningY-.187,z+.932,.016,.003);
  }
  for (const side of [-1,1]) {
    const sash = side*(awningW*.5-.092);
    const support = pose(sash,awningY-.225,z+.466,-.181);
    kit.box(TIMBER_INK,0,0,0,.05,.052,.72,'wood',support);
    kit.ball(BRASS,sash,awningY-.251,z+.839,.037,.035,.036);
  }
}

function gableBadge(kit,d,h,gable,variant,trim) {
  const post = variant === 'post';
  const z = d*.5+.035;
  const y = h+gable*(post ? .75 : .43);
  if (post) {
    const anchor = pose(0,y,z,Math.PI/2);
    kit.pin(INK,0,0,0,.256,.103,.271,'paint',anchor);
    kit.pin('#c8a978',0,.055,0,.236,.061,.232,'paint',anchor);
    kit.panel('#67574b',0,y,z+.104,.342,.232,.026,'paint',STILL,.008);
    kit.panel('#e9cf9f',0,y,z+.123,.313,.204,.016,'paint',STILL,.007);
    kit.box('#a17256',-.062,y+.026,z+.139,.179,.027,.012,'paint',STILL,-.51);
    kit.box('#a17256',.066,y+.026,z+.139,.176,.027,.012,'paint',STILL,.51);
  } else {
    const rotated = pose(0,y,z,0,0,Math.PI*.25);
    kit.panel(INK,0,0,0,.393,.393,.106,'wood',rotated,.021);
    kit.panel(trim,0,0,.058,.341,.341,.068,'wood',rotated,.016);
    kit.panel(GLASS,0,0,.103,.238,.238,.045,'glass',rotated,.011);
    kit.box(CREAM,0,0,0,.309,.035,.022,'wood',pose(0,y,z+.135));
    kit.box(CREAM,0,0,0,.037,.309,.022,'wood',pose(0,y,z+.135));
  }
}

function pierBoard(kit,x,y,z,width,length,hue,angle=0) {
  const anchor = pose(x,y,z,0,0,angle).multiply(pose(0,0,0,0,Math.PI/2));
  kit.panel('#6a5145',0,0,0,length,.194,width,'wood',anchor,.018);
  kit.panel(hue,0,.067,0,length-.013,.067,width-.009,'wood',anchor,.014);
  kit.box(blend(hue,CREAM,.21),0,.102,-width*.32,length*.91,.013,.018,'wood',anchor);
  kit.box(blend(hue,TIMBER_INK,.34),(x%1-.2)*.5,.103,width*.12,length*.32,.009,.013,'wood',anchor);
  for (const edge of [-1,1]) {
    kit.pin('#543e36',edge*(length*.5-.153),.098,-width*.21,.018,.014,.017,'wood',anchor);
    kit.pin('#88726a',edge*(length*.5-.188),.101,width*.22,.017,.014,.017,'wood',anchor);
  }
}

export function createArchitecture(renderer, groupAt, ground, walkHeight, obstacles) {
  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  const materials = {
    paint: new THREE.MeshStandardMaterial({ vertexColors: true, map: paintTexture(false,maxAnisotropy), roughness: .91 }),
    wood: new THREE.MeshStandardMaterial({ vertexColors: true, map: paintTexture(true,maxAnisotropy), roughness: .87 }),
    glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .58, emissive: '#455c55', emissiveIntensity: .23 }),
  };
  function house(x,z,{w,d,h,wall,roof,trim,door,shutter,role,arch=false}) {
    const y = ground(x,z);
    const home = groupAt(x,y,z);
    const kit = workshop(home,materials);
    const random = seeded(764 + Math.round((x+31)*61) + Math.round((z+40)*31));
    const gable = .97+w*.12;
    buildingBones(kit,w,d,h,gable,wall,trim,role,random);
    mortarBase(kit,w,d,random);
    cedarRoof(kit,w,d,h,gable,roof,trim,random);
    chimney(kit,w,d,h,gable,roof,random);
    for (const side of [-1,1]) {
      shadeWindow(kit,side*w*.295,h*.559,d*.5+.029,role ? .975 : .79,shutter,0,arch,true);
      shadeWindow(kit,side*(w*.5+.024),h*.583,.25,.73,shutter,Math.PI*.5*side,arch,false);
      shadeWindow(kit,side*w*.23,h*.531,-d*.5-.024,.66,shutter,Math.PI,false,false);
    }
    plankDoor(kit,d*.5,door,arch);
    frontSteps(kit,d*.5,1.42);
    if (role) storefront(home,kit,d,h,role,trim);
    if (role !== 'store' && role !== 'hobbies') gableBadge(kit,d,h,gable,role,trim);
    kit.finish();
    obstacles.push({x,z,hx:w/2+.29,hz:d/2+.23,cameraTop:y+h+gable+.45});
    return home;
  }
  function dock() {
    const pier = groupAt(21,0,10);
    const kit = workshop(pier,materials);
    const hues = ['#b89071','#aa7e62','#c3a07b','#b39376','#92735f','#bea384'];
    for (let i=0;i<5;i++) {
      const x = 15.91+i*.365;
      const derivative = (walkHeight(x+.04,10)-walkHeight(x-.04,10))/.08;
      pierBoard(kit,x-21,walkHeight(x,10)-.105,0,.358,2.26,hues[(i+1)%hues.length],Math.atan(derivative));
    }
    for (let i=0;i<18;i++) pierBoard(kit,-3.32+i*.354,.18,0,.346,2.28,hues[i%hues.length]);
    for (const edge of [-1,1]) {
      kit.panel(TIMBER_INK,-.82,.068,edge*.91,6.15,.248,.187,'wood',STILL,.019);
      kit.box('#916d57',-.84,.101,edge*.997,6.07,.091,.037,'wood');
      for (let i=0;i<4;i++) {
        const x = -2.92+i*1.87;
        const pz = edge*1.03;
        kit.panel('#725848',x,-.024,pz,.249,1.51,.237,'wood',STILL,.027);
        kit.box('#9f7b5d',x-.057,.183,pz+edge*.118,.035,.96,.019,'wood');
        kit.panel('#816557',x,.605,pz,.286,.098,.266,'wood',STILL,.019);
        kit.panel('#bd9672',x,.736,pz,.295,.115,.282,'wood',STILL,.023);
        kit.panel('#ceaa7e',x,.79,pz,.254,.034,.246,'wood',STILL,.012);
        kit.ball('#d7b78a',x-.046,.809,pz+.026,.021,.012,.022);
        kit.box('#5f4e45',x,.182,pz+edge*.128,.14,.041,.024,'wood');
      }
    }
    for (let i=0;i<3;i++) {
      kit.panel('#79614d',-2.33+i*1.96,-.198,0,.188,.229,2.1,'wood',STILL,.019);
      kit.box('#97735e',-2.33+i*1.96,-.242,.01,.212,.077,2.134,'wood');
    }
    kit.finish();
    const sign = groupAt(18.18,walkHeight(18.18,8.9),8.6);
    sign.rotation.y = -.48;
    const signKit = workshop(sign,materials);
    signKit.panel('#644e42',0,.645,0,.139,1.26,.134,'wood',STILL,.017);
    signKit.box('#ac875f',-.031,.662,.071,.022,1.16,.016,'wood');
    signKit.panel(INK,0,1.434,0,1.61,.396,.135,'wood',STILL,.022);
    signKit.panel('#b89569',0,1.434,.062,1.533,.333,.083,'wood',STILL,.012);
    for (const side of [-1,1]) signKit.ball(BRASS,side*.757,1.429,.116,.027,.026,.017);
    paintSign(sign,'SAILING PIER','',0,1.432,.105,1.443,.279,'#ddc497','#55463e','#82684e');
    signKit.finish();
  }
  return {house,dock};
}
