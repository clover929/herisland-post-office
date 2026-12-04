import * as THREE from './assets/three.module.js';

const ovalGeometry = new THREE.SphereGeometry(1, 16, 10);
const detailGeometry = new THREE.SphereGeometry(1, 10, 7);
const colorMaterials = new Map();
const bakedMaterials = new Map();
const tau = Math.PI * 2;

function paint(color, roughness = .88) {
  const key = color + roughness;
  if (!colorMaterials.has(key)) {
    colorMaterials.set(key, new THREE.MeshStandardMaterial({ color, roughness }));
  }
  return colorMaterials.get(key);
}

function joint(parent, x = 0, y = 0, z = 0) {
  const part = new THREE.Group();
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}

function solid(parent, geometry, material, x = 0, y = 0, z = 0) {
  const part = new THREE.Mesh(geometry, typeof material === 'string' ? paint(material) : material);
  part.position.set(x, y, z);
  part.castShadow = true;
  parent.add(part);
  return part;
}

function oval(parent, color, x, y, z, width, height, depth, detail = false) {
  const part = solid(parent, detail ? detailGeometry : ovalGeometry, color, x, y, z);
  part.scale.set(width, height, depth);
  return part;
}

function cord(parent, color, points, radius, steps = 10) {
  const path = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return solid(parent, new THREE.TubeGeometry(path, steps, radius, 5, false), color);
}

function loft(rows, { sides = 24, pleats = 0, power = 1, open = 0 } = {}) {
  const positions = [];
  const indices = [];
  const width = sides + 1;
  const start = open ? Math.PI / 2 + open : -Math.PI / 2;
  for (const [y, rx, rz, cx = 0, cz = 0, fold = 0] of rows) {
    for (let side = 0; side <= sides; side++) {
      const a = !open && side === sides ? start : start + (tau - open * 2) * side / sides;
      const variation = 1 + fold * (.66 * Math.cos(a * pleats) + .34 * Math.cos(a * pleats * 2));
      const x = Math.cos(a);
      const z = Math.sin(a);
      positions.push(
        cx + rx * Math.sign(x) * Math.abs(x) ** power * variation,
        y + .032 * fold * Math.cos(a * pleats),
        cz + rz * Math.sign(z) * Math.abs(z) ** power * variation,
      );
    }
  }
  for (let row = 0; row < rows.length - 1; row++) {
    for (let side = 0; side < sides; side++) {
      const a = row * width + side;
      const b = a + width;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  if (!open) {
    for (const row of [0, rows.length - 1]) {
      const [y, , , x = 0, z = 0] = rows[row];
      const cap = positions.length / 3;
      positions.push(x, y, z);
      for (let side = 0; side < sides; side++) {
        const a = row * width + side;
        indices.push(cap, row ? a + 1 : a, row ? a : a + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const normals = geometry.getAttribute('normal');
  if (!open) {
    for (let row = 0; row < rows.length; row++) {
      const a = row * width;
      const b = a + sides;
      const joined = new THREE.Vector3(
        normals.getX(a) + normals.getX(b),
        normals.getY(a) + normals.getY(b),
        normals.getZ(a) + normals.getZ(b),
      ).normalize();
      normals.setXYZ(a, joined.x, joined.y, joined.z);
      normals.setXYZ(b, joined.x, joined.y, joined.z);
    }
  }
  return geometry;
}

function garment(parent, shade, rows, options) {
  return solid(parent, loft(rows, options), shade);
}

function block(parent, color, x, y, z, width, height, depth, roundness = .025) {
  const shape = new THREE.Shape();
  const a = width / 2;
  const b = height / 2;
  const r = Math.min(roundness, a / 2, b / 2);
  shape.moveTo(-a + r, -b);
  shape.lineTo(a - r, -b);
  shape.quadraticCurveTo(a, -b, a, -b + r);
  shape.lineTo(a, b - r);
  shape.quadraticCurveTo(a, b, a - r, b);
  shape.lineTo(-a + r, b);
  shape.quadraticCurveTo(-a, b, -a, b - r);
  shape.lineTo(-a, -b + r);
  shape.quadraticCurveTo(-a, -b, -a + r, -b);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depth * .68, bevelEnabled: true, bevelSegments: 2, curveSegments: 3,
    bevelThickness: depth * .16, bevelSize: r * .34, steps: 1,
  });
  geo.translate(0, 0, -depth * .34);
  return solid(parent, geo, color, x, y, z);
}

// Bake pigments into vertex colors for one draw call per rigid part and surface finish.
function bake(part) {
  for (const child of part.children.slice()) {
    if (child.isGroup) bake(child);
  }
  const byFinish = new Map();
  for (const child of part.children) {
    if (!child.isMesh) continue;
    const finish = child.material.roughness;
    const current = byFinish.get(finish) || [];
    current.push(child);
    byFinish.set(finish, current);
  }
  for (const [roughness, shapes] of byFinish) {
    if (shapes.length < 2) continue;
    const vertices = [];
    const directions = [];
    const pigments = [];
    const indices = [];
    const p = new THREE.Vector3();
    const n = new THREE.Vector3();
    const m = new THREE.Matrix3();
    for (const shape of shapes) {
      shape.updateMatrix();
      m.getNormalMatrix(shape.matrix);
      const { position, normal } = shape.geometry.attributes;
      const { r, g, b } = shape.material.color;
      const first = vertices.length / 3;
      for (let index = 0; index < position.count; index++) {
        p.fromBufferAttribute(position, index).applyMatrix4(shape.matrix);
        n.fromBufferAttribute(normal, index).applyNormalMatrix(m);
        vertices.push(p.x, p.y, p.z);
        directions.push(n.x, n.y, n.z);
        pigments.push(r, g, b);
      }
      const faces = shape.geometry.getIndex();
      for (let index = 0; index < (faces?.count ?? position.count); index++) {
        indices.push(first + (faces ? faces.getX(index) : index));
      }
      part.remove(shape);
      if (shape.geometry !== ovalGeometry && shape.geometry !== detailGeometry) shape.geometry.dispose();
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    merged.setAttribute('normal', new THREE.Float32BufferAttribute(directions, 3));
    merged.setAttribute('color', new THREE.Float32BufferAttribute(pigments, 3));
    merged.setIndex(indices);
    if (!bakedMaterials.has(roughness)) {
      bakedMaterials.set(roughness, new THREE.MeshStandardMaterial({roughness, vertexColors:true}));
    }
    solid(part, merged, bakedMaterials.get(roughness));
  }
}

const hero = {
  skin: '#ecaa7c', blush: '#e58874', ear: '#b36654', hair: '#30201d', lightHair: '#4e3026',
  iris: '#3b2420', lip: '#955240', shirt: '#29231f', coat: '#d99a55', seams: '#a76c3b',
  lightCoat: '#e8ac68', skirt: '#d79a59', sole: '#322520', boots: '#50382c', bootTrim: '#6c4a38',
  hat: '#302824', hatTrim: '#483831', button: '#37241d',
  hairStyle: 'long', glasses: true, bag: true, style: 'postmaster',
};

const homeOutfits = {
  original: hero,
  sea: { coat: '#718b9f', seams: '#4d657a', lightCoat: '#abc0c6', skirt: '#668194', shirt: '#e5d4b6',
    hat: '#3c526c', hatTrim: '#759798', boots: '#404d63', bootTrim: '#5a7286' },
  moss: { coat: '#7e9673', seams: '#52684f', lightCoat: '#b1bd92', skirt: '#738563', shirt: '#443c34',
    hat: '#3f5442', hatTrim: '#6f8565', boots: '#514333', bootTrim: '#786643' },
  berry: { coat: '#a75e70', seams: '#763c51', lightCoat: '#cd8794', skirt: '#975569', shirt: '#eee0c7',
    hat: '#694152', hatTrim: '#99677a', boots: '#58414a', bootTrim: '#895c66' },
};

const outfitParts = ['coat','seams','lightCoat','skirt','shirt','hat','hatTrim','boots','bootTrim'];

function buildOutfitRecolor(model) {
  const pigmentKey = (r,g,b) => `${Math.fround(r)}/${Math.fround(g)}/${Math.fround(b)}`;
  const base = new Map(outfitParts.map((part) => {
    const { r,g,b } = new THREE.Color(hero[part]);
    return [pigmentKey(r,g,b),part];
  }));
  const colorGroups = [];
  const singleMaterials = [];
  model.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const vertices = mesh.geometry.getAttribute('color');
    if (!vertices) {
      const { r,g,b } = mesh.material.color;
      const part = base.get(pigmentKey(r,g,b));
      if (part) {
        const original = mesh.material;
        const local = original.clone();
        local.onBeforeCompile = original.onBeforeCompile;
        local.customProgramCacheKey = original.customProgramCacheKey;
        mesh.material = local;
        singleMaterials.push({ mesh,part });
      }
      return;
    }

    const slots = new Map();
    for (let index=0;index<vertices.count;index++) {
      const part = base.get(pigmentKey(vertices.getX(index),vertices.getY(index),vertices.getZ(index)));
      if (!part) continue;
      if (!slots.has(part)) slots.set(part,[]);
      slots.get(part).push(index);
    }
    if (slots.size) colorGroups.push({ vertices,slots });
  });

  return (palette) => {
    const colors = new Map(outfitParts.map((part) => [part,new THREE.Color(palette[part])]));
    for (const { mesh,part } of singleMaterials) mesh.material.color.copy(colors.get(part));
    for (const { vertices,slots } of colorGroups) {
      for (const [part,indices] of slots) {
        const { r,g,b } = colors.get(part);
        for (const index of indices) vertices.setXYZ(index,r,g,b);
      }
      vertices.needsUpdate = true;
    }
  };
}

function homeWardrobe(model,torso) {
  const seaPin = joint(torso,.084,.358,.107);
  oval(seaPin,'#ece0bd',0,0,0,.025,.028,.010,true);
  cord(seaPin,'#718ea2',[[-.016,-.001,.009],[-.006,.006,.012],[.006,-.003,.012],[.017,.003,.009]],.003,8);

  const scarf = joint(torso);
  cord(scarf,'#d0ad76',[[-.068,.545,.033],[-.054,.528,.052],[0,.521,.063],[.048,.529,.053],[.064,.547,.022]],.018,18);
  block(scarf,'#d0ad76',.034,.469,.077,.037,.124,.015,.008).rotation.z = -.21;

  const bow = joint(torso,0,.507,.077);
  oval(bow,'#edc9b5',-.032,0,0,.037,.020,.010,true).rotation.z = .22;
  oval(bow,'#edc9b5',.032,0,0,.037,.020,.010,true).rotation.z = -.22;
  oval(bow,'#b66e7a',0,0,.008,.016,.014,.009,true);
  const accessories = { sea: seaPin,moss: scarf,berry: bow };
  for (const accessory of Object.values(accessories)) accessory.visible = false;

  let outfit = 'original';
  let recolor;
  return (id) => {
    const next = Object.hasOwn(homeOutfits,id) ? id : 'original';
    if (next === outfit) return;
    recolor ??= buildOutfitRecolor(model);
    recolor(homeOutfits[next]);
    for (const [key,accessory] of Object.entries(accessories)) accessory.visible = key === next;
    outfit = next;
  };
}

const islanders = [
  { skin:'#d09771', blush:'#bc715e', ear:'#a45d4d', hair:'#40322b', lightHair:'#60463a', iris:'#3b2924', lip:'#884b46', coat:'#879377', lightCoat:'#acb396', shirt:'#d9cab4', seams:'#566344', skirt:'#82735e', boots:'#775449', bootTrim:'#956c59', sole:'#4a3631', button:'#e1c997', hairStyle:'bun', style:'apron', height:.96 },
  { skin:'#a46a50', blush:'#a1574f', ear:'#884b40', hair:'#2e2525', lightHair:'#4d3631', iris:'#3e2923', lip:'#844841', coat:'#a87883', lightCoat:'#c89596', shirt:'#e9d7bc', seams:'#745666', skirt:'#646f6a', boots:'#67544b', bootTrim:'#82645a', sole:'#493831', button:'#e5c8a4', hairStyle:'bob', style:'skirt', height:.93 },
  { skin:'#e2a77f', blush:'#d98772', ear:'#bd6e58', hair:'#6d4733', lightHair:'#95664a', iris:'#594033', lip:'#a45a50', coat:'#b88a58', lightCoat:'#cda876', shirt:'#e6d9a9', seams:'#7b5b49', skirt:'#6b7774', boots:'#75544e', bootTrim:'#986d58', sole:'#513d35', button:'#dfba82', hat:'#908167', hatTrim:'#baaa86', hairStyle:'pixie', style:'trousers', height:1.02 },
  { skin:'#ba7d5d', blush:'#b67061', ear:'#945744', hair:'#372b25', lightHair:'#604239', iris:'#362924', lip:'#8f4e4a', coat:'#729697', lightCoat:'#a2bbb0', shirt:'#ded7be', seams:'#4c7477', skirt:'#5f706d', boots:'#755549', bootTrim:'#8d6b54', sole:'#4e3c34', button:'#c8b792', hairStyle:'ponytail', style:'trousers', height:1.04 },
  { skin:'#ecbd91', blush:'#dc8d79', ear:'#c18c66', hair:'#9c644a', lightHair:'#c48a5f', iris:'#775347', lip:'#a56a59', coat:'#c5a56a', lightCoat:'#d8bd85', shirt:'#ded3b8', seams:'#a48654', skirt:'#8a8561', boots:'#71574b', bootTrim:'#997260', sole:'#4f3e36', button:'#735744', hat:'#b7a172', hatTrim:'#dfbf87', hairStyle:'bob', style:'skirt', height:.91 },
  { skin:'#835647', blush:'#94584e', ear:'#674139', hair:'#2c2221', lightHair:'#553631', iris:'#302325', lip:'#733d3e', coat:'#9485a1', lightCoat:'#b2a6b6', shirt:'#d9c5b2', seams:'#776581', skirt:'#675d72', boots:'#644d4e', bootTrim:'#846169', sole:'#493938', button:'#d4b687', hairStyle:'cropped', style:'apron', height:1.05 },
];

function makeFace(parent, p) {
  const skull = [
    [-.151,.037,.044,0,.026],[-.139,.063,.064,0,.036],[-.113,.092,.077,0,.032],
    [-.077,.124,.102,0,.018],[-.030,.143,.123,0,.004],[.031,.144,.125,0,.004],
    [.088,.137,.117,0,.000],[.124,.115,.102,0,-.001],[.152,.057,.059,0,-.002],
    [.157,.016,.017,0,0],
  ];
  garment(parent, p.skin, skull, {sides:28});
  for (const side of [-1, 1]) {
    oval(parent, p.skin, side * .140, -.043,.013,.032,.047,.026).rotation.z = side * .22;
    oval(parent, p.ear, side * .155,-.040,.035,.015,.026,.006,true).rotation.z = side * .20;
    oval(parent, p.skin, side * .15,-.042,.040,.009,.019,.006,true);
    const orbit = joint(parent, side * .059,.015,.119);
    orbit.rotation.y = side * .185;
    oval(orbit, '#fae7cc', 0, 0, 0, .042,.035,.013);
    oval(orbit, p.iris, -side*.005,-.001,.012,.025,.031,.007);
    oval(orbit, '#241b19',-side*.005,0,.018,.015,.024,.004,true);
    oval(orbit, '#fff8e8',-.011,.012,.021,.006,.008,.002,true);
    cord(orbit, p.hair, [[-.037,.010,.004],[-.027,.026,.011],[0,.037,.012],[.025,.028,.011],[.040,.009,.004]],.0041);
    cord(parent,p.hair,[[side*.024,.064,.122],[side*.052,.074,.122],[side*.074,.072,.112],[side*.095,.064,.103]],.0045);
    const cheek = oval(parent,p.blush,side*.097,-.046,.099,.025,.015,.004,true);
    cheek.rotation.y = side*.52;
  }
  oval(parent, p.skin, 0,-.022,.130,.017,.024,.021);
  oval(parent, p.blush, 0,-.034,.147,.009,.006,.004,true);
  cord(parent,p.lip,[[-.037,-.070,.111],[-.024,-.077,.119],[0,-.080,.127],[.023,-.076,.119],[.037,-.068,.112]],.0037);
  const lowerLip = new THREE.Color(p.blush).lerp(new THREE.Color(p.skin), .43).getStyle();
  oval(parent,lowerLip,0,-.085,.121,.020,.006,.005,true);
}

function makeHair(parent, p) {
  oval(parent, p.hair, 0,.048,-.040,.153,.123,.133);
  oval(parent, p.hair, 0,-.018,-.082,.149,.154,.090);
  if (p.hairStyle === 'cropped') {
    for (let index = 0; index < 8; index++) {
      const angle = index * tau / 8;
      oval(parent, index%2 ? p.hair : p.lightHair, Math.cos(angle)*.105,.107,Math.sin(angle)*.066-.038,.062,.062,.063);
    }
    return [];
  }
  const locks = [];
  for (const side of [-1, 1]) {
    const cap = oval(parent, p.hair, side*.094,.076,.053,.063,.111,.058);
    cap.rotation.z = side*.53;
    cord(parent,p.lightHair,[
      [side*.018,.154,.076],[side*.069,.127,.102],[side*.110,.065,.111],[side*.134,.011,.069],
    ],.0068);
    if (p.hairStyle === 'long') {
      const lock = joint(parent, side*.119,-.050,-.021);
      garment(lock, p.hair, [
        [-.206,.008,.018,side*.088,-.064],[-.181,.043,.043,side*.053,-.079],
        [-.133,.071,.074,side*.036,-.078],[-.075,.078,.081,side*.045,-.075],
        [-.018,.061,.075,side*.012,-.055],[.046,.043,.058,0,-.019],
        [.111,.025,.034,-side*.019,.006],[.133,.009,.011,-side*.029,.001],
      ], {sides:18});
      const shoulderCurl = oval(lock,p.hair,side*.039,-.124,-.028,.050,.090,.043);
      shoulderCurl.rotation.z = side*.35;
      cord(lock,p.lightHair,[
        [-side*.001,.059,.038],[side*.004,.005,.017],[side*.033,-.055,-.003],
        [side*.045,-.098,.005],[side*.033,-.137,-.015],[side*.054,-.174,-.043],
        [side*.079,-.191,-.063],
      ],.008);
      cord(lock,p.hair,[
        [side*.027,.034,.016],[side*.052,-.028,.008],[side*.082,-.072,-.018],[side*.070,-.119,-.025],
      ],.009);
      locks.push(lock);
    }
    if (p.hairStyle === 'bob') {
      const bob = oval(parent, p.hair, side*.12,-.029,-.024,.048,.132,.087);
      bob.rotation.z = side*.13;
      cord(parent,p.lightHair,[[side*.130,.053,.047],[side*.150,-.009,.045],[side*.142,-.094,.030]],.005);
    }
    if (p.hairStyle === 'pixie') {
      const fringe = oval(parent, side < 0 ? p.hair : p.lightHair, side*.056,.112,.075,.071,.043,.043);
      fringe.rotation.z = side*.37;
    }
  }
  if (p.hairStyle === 'long') {
    const back = joint(parent,0,-.043,-.099);
    garment(back,p.hair,[
      [-.212,.087,.029,0,-.01],[-.180,.145,.051,0,-.015],[-.112,.143,.054,0,-.025],
      [-.045,.114,.061,0,-.025],[.023,.130,.054,0,-.021],[.086,.098,.046,0,0],
    ],{sides:24});
    for (let i = -2; i <= 2; i++) {
      const x = i * .044;
      cord(back, p.lightHair, [[x*.72,.053,-.054],[x*.79,-.012,-.082],
        [x*.89+.011,-.077,-.079],[x*1.22,-.139,-.069],[x*1.10,-.183,-.057]], .0065);
    }
    locks.push(back);
  }
  if (p.hairStyle === 'bun') {
    const bun = oval(parent,p.hair,.019,.055,-.143,.086,.077,.067);
    bun.rotation.z = -.3;
    cord(parent,p.lightHair,[[.067,.094,-.187],[.036,.104,-.205],[-.009,.074,-.218],[-.033,.033,-.186]],.008);
  }
  if (p.hairStyle === 'ponytail') {
    const tail = joint(parent, 0,.043,-.130);
    oval(tail,p.seams,0,-.004,-.032,.048,.030,.035);
    garment(tail,p.hair,[
      [-.236,.010,.012,.037,-.082],[-.200,.039,.035,.025,-.094],
      [-.142,.066,.044,.004,-.092],[-.054,.055,.049,-.012,-.077],
      [.010,.034,.034,0,-.043],
    ],{sides:18});
    locks.push(tail);
  }
  return locks;
}

function makeHat(parent, p) {
  const hat = joint(parent, -.019,.139,-.013);
  hat.rotation.z = .23;
  hat.rotation.x = -.10;
  if (p.glasses) {
    garment(hat,p.hat,[
      [-.015,.132,.113,0,.004],[-.005,.162,.135,-.016,.003],
      [.015,.183,.147,-.025,.004],[.047,.175,.132,-.018,-.008],
      [.075,.131,.096,-.011,-.017],[.095,.063,.052,-.026,-.020],
      [.103,.019,.016,-.040,-.021],
    ],{sides:32});
    garment(hat,p.hatTrim,[[-.016,.132,.112,0,.004],[-.007,.155,.129,-.012,.004]],{sides:28});
    cord(hat,p.hat,[[-.043,.09,-.021],[-.048,.113,-.025],[-.060,.129,-.029]], .009);
  } else {
    garment(hat,p.hat,[
      [-.031,.143,.124,0,.002],[-.013,.156,.137,0,.002],[.034,.134,.120,0,-.002],
      [.066,.089,.074,0,-.004],[.085,.019,.019,0,-.006],
    ],{sides:22});
    oval(hat,p.hat,.008,-.019,.085,.120,.016,.102);
    garment(hat,p.hatTrim,[[-.019,.151,.132],[.003,.152,.133]],{sides:22});
  }
}

function makeGlasses(parent, p) {
  const rim = paint('#30221e', .58);
  for (const side of [-1,1]) {
    const frame = joint(parent,side*.064,.014,.144);
    frame.rotation.y = side*.21;
    const ring = solid(frame, new THREE.TorusGeometry(1,.094,8,32), rim);
    ring.scale.set(.051,.044,.060);
    cord(frame,rim,[[side*.041,.024,-.001],[side*.058,.027,-.003],[side*.086,.021,-.046],[side*.090,.002,-.098]],.0052);
    oval(frame,p.lightCoat,side*.042,.018,.004,.004,.003,.002,true);
  }
  cord(parent,rim,[[-.020,.023,.146],[-.012,.032,.149],[.012,.032,.149],[.020,.023,.146]],.0053);
}

function makeJacket(parent,p) {
  const post = p.style === 'postmaster';
  const hem = post ? .247 : .139;
  garment(parent,p.coat,[
    [hem,.132,.103,0,.008],[hem+.017,.141,.105,0,.012],
    [.337,.148,.112,0,.008],[.407,.169,.106,0,0],
    [.454,.173,.092,0,-.003],[.494,.109,.063,0,-.002],
    [.507,.064,.054,0,-.004],
  ],{sides:28, open:post ? .245 : .11});
  for (const side of [-1,1]) {
    const path = [
      [side*.021,.507,.047],[side*.031,.467,.070],[side*.031,.410,.103],
      [side*.032,.343,.119],[side*.027,hem+.011,.109],
    ];
    cord(parent,p.seams,path,.0058);
    const collar = [
      [side*.015,.487,.064],[side*.036,.501,.061],[side*.064,.526,.025],
      [side*.062,.530,-.024],[side*.040,.525,-.046],
    ];
    cord(parent,p.coat,collar,.015,12);
    cord(parent,p.lightCoat,collar.map(([x,y,z])=>[x,y+.009,z+.004]),.005,12);
    for (const y of post ? [.399,.319] : [.396,.314,.223]) {
      const x = side * (post ? .072 : .056);
      const button = oval(parent,p.button,x,y,.114,.017,.016,.010,true);
      button.rotation.y = side*.14;
      oval(parent,post ? p.hatTrim : p.lightCoat,x-.003,y+.004,.124,.006,.006,.002,true);
    }
  }
  if (p.style === 'apron') {
    const apron = garment(parent,p.shirt,[
      [-.344,.155,.030,0,.105],[-.326,.169,.036,0,.114],[-.110,.126,.027,0,.122],
      [.178,.109,.020,0,.112],[.274,.098,.016,0,.128],[.304,.092,.012,0,.123],
    ],{sides:22});
    apron.position.z = .004;
    block(parent,p.lightCoat,.034,-.120,.15,.078,.062,.012,.009);
    for (const side of [-1,1]) {
      cord(parent,p.shirt,[[side*.087,.295,.127],[side*.109,.433,.088],[side*.103,.451,.041],[side*.095,.427,-.084]],.009);
    }
  }
}

function makeSkirt(parent, p) {
  const main = p.style === 'postmaster';
  const hem = main ? -.509 : -.451;
  const width = main ? .322 : .241;
  const depth = main ? .228 : .177;
  const opt = {sides:64,pleats:8};
  garment(parent,p.skirt,[
    [hem,width*.984,depth*.992,0,-.013,.096],[hem+.014,width,depth,0,-.013,.094],
    [hem+.071,width*.90,depth*.94,0,-.009,.090],[-.295,width*.76,depth*.81,0,-.009,.085],
    [-.157,width*.60,depth*.67,0,-.004,.063],[-.043,.139,.106,0,0,.030],
    [.071,.111,.091,0,-.001,.015],[.099,.102,.089,0,-.001,0],
  ],opt);
  garment(parent,p.seams,[
    [hem-.001,width*.981,depth*.988,0,-.013,.096],
    [hem+.007,width*.998,depth*.999,0,-.013,.095],
  ],{...opt,open:.00001});
  if (main) {
    garment(parent,p.lightCoat,[[.061,.113,.095,0,-.002],[.105,.107,.091,0,-.001]],{sides:30});
    const tie = block(parent,p.lightCoat,.082,.070,.094,.064,.048,.016,.009);
    tie.rotation.y = .20;
    const hanging = block(parent,p.coat,.105,-.019,.106,.043,.156,.014,.008);
    hanging.rotation.set(-.24,.20,.14);
  }
}

function makeBag(parent) {
  const bag = joint(parent,-.019,-.032,.007);
  garment(bag,'#573329',[
    [-.251,.064,.041,0,0],[-.241,.096,.050,0,.001],[-.209,.106,.058,0,.001],
    [-.164,.098,.053,0,0],[-.130,.079,.040,0,0],[-.116,.060,.033,0,0],
  ],{sides:24,power:.65});
  for (const depth of [-.025,.031]) {
    const handle = [[-.060,-.131,depth],[-.055,-.078,depth],[-.034,-.024,depth],[0,-.005,depth],
      [.034,-.024,depth],[.055,-.078,depth],[.060,-.131,depth]];
    cord(bag,'#402923',handle,.011,16);
    cord(bag,'#84604b',handle.map(([x,y,z])=>[x,y,z+.004]),.0036,14);
    for (const side of [-1,1]) {
      block(bag,'#b58d51',side*.061,-.109,depth,.025,.030,.016,.007);
      block(bag,'#50342a',side*.061,-.109,depth+.009,.011,.015,.006,.003);
      oval(bag,'#cf9a51',side*.070,-.156,depth*1.55,.008,.008,.005,true);
    }
  }
  cord(bag,'#956a50',[[-.074,-.135,.037],[-.082,-.172,.051],[-.082,-.210,.051],[-.067,-.238,.040]],.0035);
  cord(bag,'#3a2623',[[.074,-.135,.040],[.083,-.172,.052],[.082,-.210,.053],[.069,-.238,.040]],.0042);
  for (const side of [-1,1]) oval(bag,'#b38b55',side*.076,-.223,.051,.006,.006,.003,true);
  return bag;
}

function makeArm(parent,p,side) {
  const shoulder = joint(parent,side*.161,.424,0);
  const elbow = joint(shoulder,0,-.206,0);
  const wrist = joint(elbow,0,-.176,0);
  const post = p.style === 'postmaster';
  const cuffLength = post ? .234 : .214;
  garment(shoulder,p.coat,[
    [-cuffLength,.067,.058,0,0],[-cuffLength+.013,.068,.060,0,0],
    [-.133,.061,.051,0,-.001],[-.048,.062,.057,0,.000],
    [.007,.064,.057,0,0],[.036,.046,.045,0,0],[.047,.023,.025,0,0],
  ],{sides:18});
  cord(shoulder,p.lightCoat,[[side*.042,.022,.041],[side*.054,-.031,.033],
    [side*.051,-.107,.034],[side*.047,-.176,.041],[side*.047,-cuffLength+.012,.042]],.005);
  if (post) {
    garment(shoulder,p.seams,[
      [-cuffLength-.003,.066,.057],[-cuffLength+.004,.0685,.059],
    ],{sides:18});
  }
  garment(elbow,post ? p.shirt : p.coat,[
    [-.177,.030,.032],[-.164,.035,.035],[-.099,.044,.042],
    [-.032,.049,.049],[.017,.045,.048],[.046,.032,.032],
  ],{sides:16});
  if (!post) {
    garment(elbow,p.seams,[[-.175,.031,.031],[-.162,.035,.034]],{sides:16});
  }
  const palm = oval(wrist,p.skin,side*.003,-.039,.003,.037,.050,.024);
  palm.rotation.z = side*.17;
  for (let finger = 0; finger < 3; finger++) {
    const x = side * (-.016 + finger * .015);
    const tip = oval(wrist,p.skin,x,-.066-(finger===1 ? .010 : .003),.009,.012,.029,.014,true);
    tip.rotation.z = side * (.23 + finger*.045);
  }
  const thumb = oval(wrist,p.skin,-side*.027,-.033,.019,.015,.030,.017,true);
  thumb.rotation.z = side*.45;
  const bag = p.bag && side < 0 ? makeBag(wrist) : null;
  return { shoulder, elbow, wrist, bag };
}

const thighLength = .392;
const shinLength = .416;
const hipHeight = .877;

function makeLeg(parent,p,side) {
  const thigh = joint(parent,side*.087,0,0);
  const knee = joint(thigh,0,-thighLength,0);
  const ankle = joint(knee,0,-shinLength,0);
  const pants = p.style === 'trousers';
  const post = p.style === 'postmaster';
  if (pants) {
    garment(thigh,p.skirt,[
      [-.433,.047,.043,0,.007],[-.387,.056,.057,0,.003],
      [-.245,.064,.063,0,0],[-.078,.079,.070],[.044,.075,.066],
    ],{sides:18});
  } else {
    // The waist and upper thighs are completely dressed by the skirt.
    garment(thigh,p.shirt,[
      [-.433,.046,.044,0,.007],[-.388,.051,.052,0,.003],
      [-.260,.054,.049],[-.180,.045,.042],
    ],{sides:18});
  }
  garment(knee,post ? p.boots : pants ? p.skirt : p.shirt,[
    [-.437,.044,.051,0,.007],[-.406,.042,.046,0,.007],
    [-.359,.041,.043,0,.002],[-.294,.043,.044,0,0],
    [-.203,.056,.052,0,-.002],[-.123,.060,.057,0,-.006],
    [-.047,.057,.052,0,0],[.003,.051,.047,0,.003],
    [.020,.046,.045,0,.003],
  ],{sides:18});
  if (!pants) {
    const bootTop = post ? .011 : -.236;
    garment(knee,p.bootTrim,[[bootTop-.025,.056,.054],[bootTop,.058,.056]],{sides:18});
    if (post) {
      cord(knee,p.bootTrim,[[side*.020,-.03,.049],[side*.022,-.12,.047],
        [side*.017,-.233,.043],[side*.015,-.335,.037]],.004);
    }
  }
  const shoe = joint(ankle);
  garment(shoe,p.sole,[
    [-.075,.055,.092,0,.031],[-.066,.060,.101,0,.034],[-.051,.060,.098,0,.032],
  ],{sides:22,power:.78});
  garment(shoe,p.boots,[
    [-.052,.057,.095,0,.034],[-.028,.054,.090,0,.030],
    [.006,.049,.073,0,.020],[.042,.044,.048,0,.006],[.074,.042,.043,0,.001],
  ],{sides:22,power:.82});
  cord(shoe,p.bootTrim,[[-.039,-.032,.092],[-.025,-.022,.109],[0,-.020,.115],
    [.026,-.022,.106],[.038,-.031,.090]],.0037);
  return { thigh, knee, ankle };
}

function placeLeg(leg,y,z,pelvisY) {
  const down = pelvisY-y;
  const distance = Math.min(thighLength + shinLength - .0001,Math.hypot(down,z));
  const front = -Math.atan2(z,down);
  const hinge = Math.acos(THREE.MathUtils.clamp(
    (thighLength**2 + distance**2 - shinLength**2)/(2*thighLength*distance),-1,1,
  ));
  const knee = Math.PI-Math.acos(THREE.MathUtils.clamp(
    (thighLength**2 + shinLength**2-distance**2)/(2*thighLength*shinLength),-1,1,
  ));
  leg.thigh.rotation.x = front - hinge;
  leg.knee.rotation.x = knee;
  leg.ankle.rotation.x = -leg.thigh.rotation.x-knee;
}

function createPerson(p,index,withWardrobe = false) {
  const root = new THREE.Group();
  root.name = p.bag ? 'Postmaster' : 'Island Visitor '+(index+1);
  // Scale the model rather than its world-owned root, so navigation keeps shared units.
  const model = joint(root);
  model.scale.setScalar(p.height ?? 1);
  const pelvis = joint(model,0,hipHeight,0);
  const torso = joint(pelvis);
  const skirt = p.style === 'trousers' ? null : joint(pelvis);
  if (skirt) makeSkirt(skirt,p);
  garment(torso,p.shirt,[
    [.092,.102,.086],[.115,.105,.087],[.196,.111,.090],
    [.243,.116,.090],[.276,.113,.087,0,-.004],
    [.355,.107,.087,0,-.008],[.430,.109,.075,0,-.013],
    [.478,.086,.059,0,-.010],[.502,.048,.051,0,-.011],
  ],{sides:22});
  garment(torso,p.skin,[
    [.464,.059,.058,0,.007],[.492,.061,.054,0,.008],
    [.530,.050,.044,0,-.001],[.565,.052,.043,0,-.003],[.607,.052,.042,0,-.004],
  ],{sides:20});
  if (p.style === 'trousers') {
    garment(pelvis,p.skirt,[[-.125,.148,.093],[-.040,.139,.092],[.064,.114,.090]],{sides:19});
    garment(pelvis,p.sole,[[.066,.116,.093],[.089,.111,.091]],{sides:20});
  }
  makeJacket(torso,p);
  const head = joint(torso,0,.647,-.004);
  makeFace(head,p);
  const hair = makeHair(head,p);
  if (p.hat) makeHat(head,p);
  if (p.glasses) makeGlasses(head,p);
  const arms = [-1,1].map((side)=>makeArm(torso,p,side));
  const legs = [-1,1].map((side)=>makeLeg(pelvis,p,side));
  bake(model);
  const setOutfit = withWardrobe ? homeWardrobe(model,torso) : undefined;

  let cycle = 0;
  const phaseOffset = p.bag ? 0 : (index+.4)*1.16;
  function animate({idle = 1, walk = 0, run = 0, dt = 0, time = 0, sailing = false, activity = null, stage = null} = {}) {
    const pace = walk+run;
    cycle += Math.min(dt,.08) * (8.7 * walk + 13.5 * run);
    const phase = cycle + phaseOffset;
    const breath = Math.sin(time*2+phaseOffset);
    const stride = Math.sin(phase);
    const sailingWeight = sailing ? 1 : 0;
    pelvis.position.y = hipHeight - .014*walk - .040*run + pace*Math.cos(2*phase)*.011
      + idle*breath*.002 - sailingWeight*.019;
    torso.rotation.y = stride * (.064 * walk + .11 * run);
    torso.rotation.x = .055*walk + .16*run + sailingWeight*.09;
    torso.rotation.z = idle*breath*.013 - stride * (.021*walk + .046*run);
    head.rotation.x = -.026*walk - .080*run + Math.sin(time*1.8+phaseOffset)*.021*idle;
    head.rotation.y = idle*Math.sin(time*.72+phaseOffset)*.083 - torso.rotation.y*.7;
    head.rotation.z = idle*Math.sin(time*1.15+phaseOffset)*.018 + stride*.024*pace;
    if (skirt) {
      skirt.rotation.y = -stride*(.030*walk+.061*run);
      skirt.rotation.z = idle*breath*.006 + stride * (.025*walk+.053*run);
      skirt.scale.z = 1+.07*run*Math.abs(stride);
    }
    for (const [index, arm] of arms.entries()) {
      const side = index ? 1 : -1;
      const carry = arm.bag ? .48 : 1;
      arm.shoulder.rotation.set(
        -side*stride*(.44*walk + .65*run)*carry + idle*Math.sin(time*1.6+index)*.022 - sailingWeight*.26,
        -side*.06,
        side*((arm.bag ? .32 : .18)+pace*.038 + idle*breath*.012 + sailingWeight*.09),
      );
      arm.elbow.rotation.x = -.10 - .11*walk - .29*run - sailingWeight*.16 - .12*side*stride*pace;
      arm.wrist.rotation.z = -side*(.10 + .015*Math.sin(time*1.4+index));
      arm.wrist.rotation.x = .08+side*.09*stride*pace;
      if (arm.bag) {
        arm.bag.visible = !activity && !stage;
        arm.bag.rotation.set(
          -arm.shoulder.rotation.x*.8-arm.elbow.rotation.x*.62+Math.cos(phase)*.09*pace,
          -.34 + Math.sin(phase)*.08*pace,
          -.12 + Math.sin(time*2.3)*.04*idle + Math.sin(phase+.8)*.17*pace,
        );
      }
    }
    for (const [index, leg] of legs.entries()) {
      const step = phase + index*Math.PI;
      const travel = Math.sin(step)*(.178*walk+.249*run);
      const lift = Math.max(0,Math.cos(step))*(.105*walk+.199*run);
      placeLeg(leg,.075+lift,travel+sailingWeight*(index ? .027 : -.030),pelvis.position.y);
      leg.ankle.rotation.x -= Math.max(0,Math.cos(step))*(walk*.16+run*.27);
      leg.ankle.rotation.y = (index ? 1 : -1)*.088;
    }
    if (activity) {
      const moving = pace > 0;
      const reach = moving ? Math.sin(phase) : 0;
      for (const [i, arm] of arms.entries()) {
        const side = i ? 1 : -1;
        if (arm.bag) arm.bag.visible = false;
        if (activity === 'climb') {
          arm.shoulder.rotation.set(-2.27 + reach * side * .58, side * .02, -side * .22);
          arm.elbow.rotation.x = -.47 + .23 * reach * side;
        } else if (activity === 'swim') {
          const stroke = (phase + i * Math.PI) % tau;
          arm.shoulder.rotation.set(moving ? -stroke : -1.9, 0, side * .22);
          arm.elbow.rotation.x = moving ? -.21 - .50 * Math.max(0, Math.sin(stroke)) : -.19;
        } else {
          arm.shoulder.rotation.set(-.97 + reach * side * .22, side * .13, side * .40);
          arm.elbow.rotation.x = -.63 + reach * side * .28;
        }
      }
      if (activity === 'climb') {
        torso.rotation.x = -.10;
        head.rotation.x = -.24;
        legs.forEach((leg,i) => placeLeg(leg,.14+.16*Math.max(0,reach*(i ? 1 : -1)),.18,pelvis.position.y));
      } else if (activity === 'swim') {
        torso.rotation.x = 0;
        head.rotation.x = -.36;
        legs.forEach((leg,i) => {
          leg.thigh.rotation.x = reach * (i ? 1 : -1) * .18;
          leg.knee.rotation.x = .18 + reach * (i ? -1 : 1) * .12;
          leg.ankle.rotation.x = .14;
        });
      } else {
        pelvis.position.y = hipHeight * .58;
        torso.rotation.x = .12;
        legs.forEach((leg) => placeLeg(leg,.12,.38,pelvis.position.y));
      }
    }
    if (stage) {
      const seconds = stage.elapsed / 1000;
      const showing = stage.phase === 'performance';
      const envelope = Math.sin(Math.PI * Math.min(1, seconds / 2.2)) ** .62;
      if (showing) {
        torso.rotation.y = Math.sin(seconds * 2.2) * .095;
        for (const [index, arm] of arms.entries()) {
          arm.shoulder.rotation.x = -.42 - .45 * Math.max(0, Math.sin(seconds * 3.4 + index * 1.4));
          arm.elbow.rotation.x = -.79 + .21 * Math.cos(seconds * 4 + index);
        }
      } else if (stage.won) {
        for (const [index, arm] of arms.entries()) {
          const side = index ? 1 : -1;
          arm.shoulder.rotation.x = (-2.14 + .21 * Math.sin(seconds * 10 + index)) * envelope;
          arm.shoulder.rotation.z = side * (.19 + .42 * envelope);
          arm.elbow.rotation.x = -.16 - .44 * envelope;
          arm.wrist.rotation.z = side * Math.sin(seconds * 13) * .29 * envelope;
        }
        torso.rotation.z = Math.sin(seconds * 6) * .085 * envelope;
        head.rotation.x = -.13 * envelope;
      } else {
        torso.rotation.x = .71 * envelope;
        head.rotation.x = .23 * envelope;
        for (const [index, arm] of arms.entries()) {
          arm.shoulder.rotation.x = -.25 * envelope;
          arm.shoulder.rotation.z = (index ? 1 : -1) * (.18 - .22 * envelope);
          arm.elbow.rotation.x = -.16 - .71 * envelope;
        }
      }
    }
    for (const [index, lock] of hair.entries()) {
      lock.rotation.x = -.060*pace + Math.sin(phase-.61+index*.6)*.059*pace
        + Math.sin(time*1.9+index)*.015;
      lock.rotation.z = .026*pace*Math.cos(phase+index*.68)
        + Math.sin(time*1.8+index*.71)*.012;
    }
  }
  animate();
  return { root, animate, setOutfit };
}

const travelWardrobe = {
  climb: { hat: null, skirt: '#514f45' },
  row: { hat: null, skirt: '#5a6063' },
  swim: { hat: null, glasses: false, hairStyle: 'ponytail', coat: '#567e83',
    lightCoat: '#83a4a0', seams: '#456770', shirt: '#688e8e', skirt: '#506c76',
    boots: '#587782', bootTrim: '#6f9293', sole: '#405862' },
};

export function createPlayer(activity = null) {
  const wardrobe = travelWardrobe[activity];
  return createPerson(wardrobe ? { ...hero, style: 'trousers', bag: false, ...wardrobe } : hero, 0, !wardrobe);
}

export function createVisitor(index = 0) {
  const slot = ((index % islanders.length)+islanders.length)%islanders.length;
  return createPerson(islanders[slot],slot);
}

export function createSailor() {
  return createPerson({ ...islanders[3], coat: '#627f95', lightCoat: '#91adbc', shirt: '#e5d4b0',
    seams: '#465f70', skirt: '#536777', boots: '#675954', hat: '#78949f', hatTrim: '#ddd0aa',
    button: '#e6c383', hairStyle: 'ponytail' }, 3);
}
