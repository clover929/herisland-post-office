import * as THREE from './assets/three.module.js';
import { createVisitor } from './people.js';
import { createPainter } from './painter.js';
import { findHobby, hobbyLesson } from './hobby-courses.js';

const colorCache = new Map();
const cube = new THREE.BoxGeometry();
const globe = new THREE.SphereGeometry(1, 16, 9);
const column = new THREE.CylinderGeometry(1, 1, 1, 18);
const ring = new THREE.TorusGeometry(1, .07, 7, 24);
const vec = (x, y, z) => new THREE.Vector3(x, y, z);

function pigment(color) {
  if (!colorCache.has(color)) colorCache.set(color, new THREE.MeshStandardMaterial({ color, roughness: .84 }));
  return colorCache.get(color);
}
function place(parent, shape, color, x, y, z, sx, sy, sz) {
  const object = new THREE.Mesh(shape, typeof color === 'string' ? pigment(color) : color);
  object.position.set(x, y, z);
  object.scale.set(sx, sy, sz);
  parent.add(object);
  return object;
}
const box = (p, c, x, y, z, w, h, d) => place(p, cube, c, x, y, z, w, h, d);
const oval = (p, c, x, y, z, w, h, d) => place(p, globe, c, x, y, z, w, h, d);
const cyl = (p, c, x, y, z, r, h, depth = r) => place(p, column, c, x, y, z, r, h, depth);
function group(parent, x = 0, y = 0, z = 0) {
  const child = new THREE.Group();
  child.position.set(x, y, z);
  parent.add(child);
  return child;
}
function link(mesh, start, end, width, depth = width) {
  mesh.position.copy(start).lerp(end, .5);
  const direction = end.clone().sub(start);
  mesh.scale.set(width, direction.length(), depth);
  mesh.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, direction.normalize());
}
function line(p, c, a, b, r) {
  const o = cyl(p, c, 0, 0, 0, r, 1);
  link(o, vec(...a), vec(...b), r);
  return o;
}
function disk(p, c, x, y, z, radius, height) {
  return cyl(p, c, x, y, z, radius, height);
}
function coloredRing(p, c, x, y, z, radius) {
  return place(p, ring, c, x, y, z, radius, radius, radius);
}
function leaves(p, x, y, z, scale, potColor) {
  const holder = group(p, x, y, z);
  holder.scale.setScalar(scale);
  cyl(holder, potColor, 0, .103, 0, .103, .206);
  cyl(holder, '#b98060', 0, .198, 0, .115, .039);
  cyl(holder, '#6d5b43', 0, .220, 0, .097, .014);
  for (let i = 0; i < 9; i++) {
    const turn = i * 2.399;
    const reach = .055 + (i % 3) * .023;
    const px = Math.cos(turn) * reach;
    const pz = Math.sin(turn) * reach;
    const py = .285 + i * .016;
    line(holder, '#7d8d62', [0,.217,0], [px,py,pz], .008);
    const leaf = oval(holder, ['#8e9b66','#758f74','#9ca372'][i % 3], px, py, pz, .041, .086, .021);
    leaf.rotation.set(Math.sin(turn) * .64, turn, Math.cos(turn) * .68);
  }
  return holder;
}
function book(p, c, x, y, z, width, depth, turn = 0) {
  const item = group(p, x, y, z);
  item.rotation.y = turn;
  box(item, c, 0, 0, 0, width, .049, depth);
  box(item, '#f3dbab', .012, 0, 0, width * .87, .031, depth * .96);
  box(item, c, 0, .027, 0, width, .012, depth);
  box(item, '#b89768', -.045, .037, .034, width * .28, .003, .018);
  return item;
}

function decorate(scene) {
  const wood = '#a87e58';
  const gold = '#d7ac77';
  const floor = ['#c8a476','#b48e61','#c19b6f','#cfa678','#b9976d'];
  for (let i = 0; i < 20; i++) {
    box(scene, floor[i % floor.length], (i - 9.5) * .45, -.071, -.52, .442, .14, 9.76);
  }
  box(scene, '#e2cfab', 0, 1.44, -4.13, 9.2, 2.89, .14);
  box(scene, '#759283', 0, .38, -4.008, 9.2, .73, .12);
  box(scene, '#a38d68', 0, .76, -3.917, 9.2, .079, .088);
  box(scene, '#d2b78f', 4.51, 1.45, -.50, .13, 2.9, 7.26);
  box(scene, '#789583', 4.42, .38, -.50, .11, .73, 7.26);
  box(scene, '#d5c7a1', -4.53, 1.45, -.48, .16, 2.9, 7.27);
  box(scene, '#ead6ac', 0, 2.9, -.85, 9.25, .10, 7.04);
  for (const x of [-3.65, -.75, 2.59]) box(scene, '#b89771', x, 2.82, -.68, .11, .15, 7.0);

  const leftWindow = group(scene, -2.19, 1.62, -3.999);
  box(leftWindow, '#a17f5d', 0, 0, 0, 2.03, 1.52, .13);
  box(leftWindow, new THREE.MeshBasicMaterial({ color: '#a9cad2' }), 0, 0, .076, 1.84, 1.31, .01);
  box(leftWindow, new THREE.MeshBasicMaterial({ color: '#82abaf' }), 0, -.399, .088, 1.84, .49, .011);
  box(leftWindow, new THREE.MeshBasicMaterial({ color: '#c0d4c5' }), 0, -.146, .097, 1.84, .043, .014);
  for (let i = 0; i < 11; i++) {
    const x = .82 * Math.sin(i * 5.1);
    const y = -.22 - (i % 5) * .077;
    box(leftWindow, i % 3 === 1 ? '#a7c9c1' : '#d1d8bc', x, y, .108, .12 + i % 4 * .045, .012, .009);
    if (i < 5) oval(leftWindow, '#d9e1cd', x, .24 + i % 2 * .11, .09, .23, .047, .011);
  }
  for (const [x,y,w,h] of [[0,0,.06,1.35],[0,.07,1.85,.055],[-.951,0,.086,1.42],[.951,0,.086,1.42],[0,.674,1.92,.073],[0,-.674,1.95,.126]]) {
    box(leftWindow, gold, x, y, .145, w, h, .12);
  }
  const sill = box(leftWindow, '#b99567', 0, -.742, .235, 2.19, .084, .393);
  sill.rotation.z = .001;
  leaves(leftWindow, -.68, -.695, .27, .94, '#bd8269');
  leaves(leftWindow, .64, -.695, .24, .69, '#82a196');

  const board = group(scene, 1.39, 1.81, -3.956);
  box(board, '#937250', 0, 0, 0, 2.75, 1.40, .077);
  box(board, '#ceb17e', 0, 0, .048, 2.64, 1.29, .047);
  const dots = new THREE.InstancedMesh(globe, pigment('#9f7e56'), 15 * 7);
  const marker = new THREE.Object3D();
  marker.scale.set(.013, .013, .004);
  for (let c = 0; c < 15; c++) {
    for (let r = 0; r < 7; r++) {
      marker.position.set((c - 7) * .162, (r - 3) * .172, .076);
      marker.updateMatrix();
      dots.setMatrixAt(c * 7 + r, marker.matrix);
    }
  }
  board.add(dots);
  const paperColors = ['#ecd8af','#dca69e','#a9c2a3','#e8c38a','#bdc9cd','#eed6aa'];
  for (let i = 0; i < 6; i++) {
    const px = -.96 + i * .38;
    const py = .22 - (i % 3) * .257;
    const card = group(board, px, py, .106);
    card.rotation.z = (i % 4 - 1.8) * .12;
    box(card,paperColors[i],0,0,0,.235,.196,.012);
    oval(card,'#687966',.006,.09,.014,.023,.015,.006);
    if (i % 2 === 0) {
      for (let l = 0; l < 3; l++) box(card,'#8e8a6b',-.016,.037-l*.045,.013,.105+l*.018,.008,.005);
    } else {
      oval(card,'#829485',0,-.006,.013,.062,.041,.004);
      oval(card,'#b27d6a',.032,.005,.018,.029,.029,.004);
    }
  }

  for (const y of [.94, 1.71]) {
    box(scene, '#a37e58', 3.84, y, -3.73, 1.08, .079, .62);
    for (const x of [3.35, 4.31]) box(scene, '#aa8961', x, 1.14, -3.75, .068, 2.27, .558);
  }
  for (let i = 0; i < 8; i++) {
    const volume = book(scene, paperColors[i % 6], 3.45 + (i % 4) * .19, i < 4 ? 1.06 : 1.84, -3.64, .22, .27);
    volume.rotation.z = Math.PI / 2 - (i % 3) * .05;
  }
  leaves(scene, 4.06, .998, -3.68, .50, '#a6796d');
  leaves(scene, -3.87, 0, -2.83, 2.08, '#ba8175');

  box(scene, '#887c63', 0, .017, .42, 3.7, .012, 2.30);
  for (let i = 0; i < 27; i++) {
    const x = (i - 13) * .132;
    box(scene, ['#a2916b','#bba37d','#8c9f84','#c0af84'][i % 4], x, .026, .42, .091, .005, 2.23);
  }
  for (const x of [-1.65, 1.65]) {
    for (const z of [-.88,.77]) box(scene, wood, x, .434, z, .13, .859, .126);
  }
  for (const x of [-1.65,.04,1.65]) box(scene, '#a27b56', x, .785, -.06, .086, .162, 1.79);
  box(scene, wood, 0, .889, -.047, 3.68, .125, 1.97);
  for (let i = 0; i < 9; i++) box(scene, ['#c49c70','#cda87a','#bc9465'][i%3], 0, .963, .81 - i*.219, 3.69, .049, .215);
  box(scene, '#9d9f78', 0, .997, -.033, 1.71, .014, 1.34);
  for (let i = 0; i < 12; i++) box(scene,'#b9b58c',-.75 + i*.136, 1.006,.556,.07,.006,.016);
  leaves(scene, -1.40,.992,-.68,1.13,'#d0a575');
  book(scene, '#9b7990', 1.36, 1.00, -.51, .38,.49,-.14);
  book(scene, '#8ca498', 1.32, 1.062, -.54, .33,.41,.16);

  const lamp = group(scene,1.52,.992,.58);
  disk(lamp,'#98844f',0,.025,0,.102,.05);
  line(lamp,'#997942',[0,.05,0],[-.02,.36,0],.022);
  line(lamp,'#997942',[-.02,.36,0],[-.15,.445,-.01],.021);
  oval(lamp,'#b8a063',-.15,.438,-.01,.165,.072,.129);
  oval(lamp,'#f5cf82',-.15,.407,-.01,.118,.038,.085);
}

function hands(scene) {
  return [-1, 1].map((side) => {
    const root = group(scene);
    const upper = cyl(root, '#c99054', 0, 0, 0, 1, 1);
    const forearm = cyl(root, '#393029', 0, 0, 0, 1, 1);
    const sleeveEnd = disk(root, '#d6a671', 0, 0, 0, .082, .03);
    const hand = group(root);
    oval(hand, '#dda27c', 0, 0, 0, .087, .044, .11);
    for (let i = 0; i < 4; i++) {
      oval(hand, '#e1a989', (i - 1.5)*.034, -.006, -.082, .022, .022, .057-i*.004);
    }
    const thumb = oval(hand, '#dfa482', -side*.084, -.008, -.026, .041, .026, .053);
    thumb.rotation.y = -side*.44;
    return {
      root, hand,
      pose(x, y, z, rotation = 0) {
        hand.position.set(x,y,z);
        hand.rotation.set(Math.max(-.6, .25 + (1.2-y)*.65), rotation, 0);
        const shoulder = vec(side*.41, 1.38, 2.17);
        const elbow = vec(side*.40+x*.31, Math.min(1.20,y+.052), Math.min(1.49,z+.45));
        const wrist = vec(x,y-.009,z+.08);
        link(upper,shoulder,elbow,.092,.080);
        link(forearm,elbow,wrist,.056,.046);
        sleeveEnd.position.copy(elbow);
        sleeveEnd.quaternion.copy(upper.quaternion);
      },
    };
  });
}

function tray(root, color = '#c2ab7e') {
  box(root,color,0,.017,0,1.27,.032,.83);
}
function coloredPaper(root, colored) {
  tray(root,'#ded0a0');
  box(root, '#eadab7', 0,.041,0,1.12,.02,.72);
  const dabs = [];
  for (let i = 0; i < 38; i++) {
    const x = Math.sin(i*2.399)*.465;
    const z = -.19+(i%13)*.032;
    const tint = colored[i % colored.length];
    const dab = oval(root,tint,x,.053,z,.034+(i%7)*.013,.0035,.018+(i%5)*.008);
    dab.rotation.y = i*.31;
    dabs.push(dab);
  }
  return dabs;
}

function makeWatercolor(root) {
  const dabs = coloredPaper(root,['#83a5a5','#749398','#a6ada3','#7d9991','#cad1b6']);
  const rockyBrushes = group(root);
  for (let i = 0; i < 12; i++) oval(rockyBrushes,['#7e776b','#8e8476','#c9c1a4'][i%3],
    -.42+i*.034,.054,.064+Math.sin(i*1.7)*.047,.031,.004,.028).rotation.y=i*.62;
  const flowers = group(root);
  for (let i = 0; i < 14; i++) oval(flowers,['#c99a8b','#c5ab70','#9fa274'][i%3],
    .07+i*.028,.055,.24+Math.sin(i*1.6)*.077,.026,.004,.017);
  disk(root,'#b29470',-.53,.061,-.32,.151,.060);
  for (const [i,c] of ['#798fab','#9fb6a1','#bd9186','#d4ad6f'].entries()) {
    disk(root,c,-.58+(i%2)*.082,.094,-.36+Math.floor(i/2)*.082,.035,.013);
  }
  const cup = cyl(root,'#779b9a',.59,.113,-.32,.103,.223);
  cup.scale.z *= .94;
  disk(root,'#b5ccc4',.59,.230,-.32,.088,.012);
  const brush = group(root);
  line(brush,'#aa744f',[0,0,0],[0,0,-.29],.014);
  line(brush,'#bca28a',[0,0,-.29],[0,0,-.345],.017);
  oval(brush,'#657f82',0,-.001,-.373,.018,.012,.036);
  return (s) => {
    const dry = s.tier === 1 || (s.tier === 2 && s.progress > .34);
    const sweep = s.live ? Math.sin(s.wave * (dry ? .97 : .58)) : 0;
    const stroke = (dry ? .057 : .133) * Math.sin(s.wave * .79);
    const lift = .018 + .023 * Math.max(0, Math.sin(s.wave * 1.2));
    const x = s.live ? (dry ? (s.progress>.66&&s.tier===2?.31:-.22)+sweep*.18 : sweep*.39) : .24;
    brush.position.set(x,.108+lift,.14+stroke);
    brush.scale.setScalar(dry?.73:1);
    brush.rotation.x = -.23 - .09 * Math.cos(s.wave * .32);
    brush.rotation.y = .32+.28*Math.cos(s.wave*.38);
    for (const [i,dab] of dabs.entries()) dab.visible = i < (s.live ? 5+Math.round(s.progress*33) : 36);
    rockyBrushes.visible=s.tier>0&&(!s.live||s.progress>.28);
    flowers.visible=s.tier===2&&(!s.live||s.progress>.66);
    s.left.pose(-.39,1.061,.51);
    s.right.pose(x,1.145+lift,.185+stroke,.16);
  };
}

function makeCrochet(root) {
  tray(root,'#dabf9c');
  const ball = oval(root,'#bd818e',-.43,.11,-.20,.15,.108,.133);
  for (let i = 0; i < 10; i++) {
    const coil = coloredRing(root,['#d09ca4','#ab7889','#c08d99'][i%3],-.43,.115,-.20,.14);
    coil.rotation.set(i*.67,i*.37,0);
    coil.scale.z *= .75;
  }
  const loops = [];
  for (let i = 0; i < 19; i++) {
    const j = Math.floor(i/7);
    const loop = coloredRing(root,i%3 ? '#c9899b' : '#e0a6ae',-.21 + (i%7)*.072,.059,.18-j*.051,.036);
    loop.rotation.set(Math.PI/2,0,j%2 ? .4 : -.4);
    loop.scale.y *= .67;
    loops.push(loop);
  }
  const secondBall=oval(root,'#9ea8b0',.441,.094,-.16,.129,.092,.12);
  const newLoops=[];
  for(let i=0;i<17;i++){
    const x=i<7?-.21+i*.072:i<14?-.21+(i-7)*.072:i===14?-.224:.233;
    const z=i<7?.028:i<14?-.026:.078-(i-14)*.043;
    const stitch=coloredRing(root,i<7?'#9ca9ad':'#869c96',x,.058,z,.035);
    stitch.rotation.set(Math.PI/2,0,i*.36);
    stitch.scale.y*=.72;
    newLoops.push(stitch);
  }
  const fiber = line(root,'#c38898',[-.36,.11,-.11],[-.14,.064,.15],.007);
  const hook = group(root);
  line(hook,'#bf9a6f',[-.15,0,0],[.08,0,-.025],.011);
  line(hook,'#f0cc99',[.08,0,-.025],[.17,0,-.033],.008);
  line(hook,'#f0cc99',[.17,0,-.033],[.175,0,-.063],.008);
  return (s) => {
    const extra=s.tier>0, phase=s.live?s.progress:1;
    const slide=s.tier===2 ? -.21+.43*THREE.MathUtils.smoothstep(phase,.16,.89) : extra?.09:0;
    const shuttle = (s.live ? Math.sin(s.wave)*.085 : 0)+slide;
    const lift = s.live ? Math.max(0,Math.cos(s.wave))*.11 : 0;
    hook.position.set(.025+shuttle,.107+lift,.17-shuttle*.19);
    hook.rotation.y = .42 + shuttle*3.8;
    const point = vec(.07+shuttle,.086+lift,.13);
    secondBall.visible=extra;
    link(fiber,extra?secondBall.position:ball.position,point,.0065);
    s.right.pose(.145+shuttle,1.14+lift,.215-shuttle,.4);
    s.left.pose(-.10-shuttle*.45,1.095+lift*.44,.25,.03);
    for (const [i,loop] of loops.entries()) loop.visible = i < (s.live ? 6+Math.round(s.progress*13) : 6);
    for(const [i,loop] of newLoops.entries())loop.visible=extra&&i<(s.tier===2?8+phase*9:phase*7);
  };
}

function makeUkulele(root) {
  const lute = group(root,-.01,.087,-.005);
  oval(lute,'#9f6848',.212,.035,0,.192,.075,.255);
  oval(lute,'#bc8654',.222,.077,0,.179,.035,.248);
  oval(lute,'#a5724d',.064,.042,0,.180,.069,.170);
  oval(lute,'#c89060',.063,.080,0,.170,.027,.166);
  box(lute,'#896040',-.282,.074,0,.568,.050,.103);
  box(lute,'#a17953',-.579,.070,0,.156,.073,.152);
  for (let i = 0; i < 7; i++) box(lute,'#b69c75',-.04-i*.061,.105,0,.008,.005,.105);
  const hole = disk(lute,'#533c31',.102,.109,0,.066,.006);
  const edge = coloredRing(lute,'#d5ae7a',.102,.113,0,.068);
  edge.rotation.x = Math.PI/2;
  for (let i = 0; i < 4; i++) {
    const z=(i-1.5)*.018;
    line(lute,'#ebce9f',[-.62,.112,z],[.288,.112,z],.0037);
  }
  for (const x of [-.61,-.56]) for (const z of [-.084,.084]) disk(lute,'#d3b590',x,.076,z,.017,.034);
  const chart=book(root,'#9aab8c',.372,.042,-.308,.259,.212,-.23);
  for(let i=0;i<4;i++)box(chart,'#bcab83',0,.037,-.061+i*.036,.151,.006,.008);
  for(let i=0;i<6;i++)disk(chart,'#826a53',-.038+(i%3)*.034,.043,-.060+Math.floor(i/3)*.074,.010,.003);
  return (s) => {
    const beat = s.live ? Math.sin(s.wave * (s.tier===2?2.46:1.7)) : 0;
    const fret=s.tier>0&&s.live&&Math.sin(s.wave*.28)>0?.098:0;
    chart.visible=s.tier>0;
    lute.rotation.set(s.live ? -.17 : 0, -.15, s.live ? .025*beat : 0);
    hole.scale.y = .006;
    s.left.pose(-.35-fret+beat*.035,1.195,-.045-s.tier*.016,.29);
    s.right.pose(.152+fret*.52,1.205+(s.tier===2?.022*Math.max(0,beat):0),.007+beat*(s.tier===2?.049:.108),-.34);
  };
}

function makePhotography(root) {
  const camera = group(root);
  box(camera,'#565757',0,0,0,.49,.269,.170);
  box(camera,'#bf9e6e',0,.115,.002,.488,.054,.176);
  box(camera,'#566b66',0,-.015,.091,.432,.204,.01);
  box(camera,'#786858',.137,.131,.015,.157,.032,.125);
  for (const [color,r,z] of [['#776b5b',.120,-.091],['#444b48',.106,-.145],['#678d8f',.076,-.179]]) {
    const lens = disk(camera,color,-.025,-.015,z,r,.061);
    lens.rotation.x = Math.PI/2;
  }
  box(camera,'#b5bb9f',-.05,-.002,.103,.209,.13,.01);
  box(camera,'#7b9d9a',-.05,-.039,.109,.175,.041,.009);
  oval(camera,'#c8ad6f',.156,.021,.098,.017,.017,.008);
  const prints = group(root,-.14,.016,-.22);
  for (let i=0;i<3;i++){
    const print=group(prints,(i-1)*.273,.036,.040+(i%2)*.035);
    print.rotation.y=(1-i)*.14;
    box(print,'#e4d5b2',0,0,0,.242,.011,.209);
    box(print,['#547772','#9ab09e','#b0bdb0'][i],0,.009,-.013,.208,.007,.154);
    box(print,['#ad987b','#c4a58c','#8f9483'][i],.02,.013,.030,.176,.004,.047);
    box(print,'#9b714f',.099,.022,-.087,.025,.022,.058);
  }
  return (s) => {
    const advanced=s.tier===2;
    const sorted=advanced&&s.progress>.36;
    const lower=advanced?.43:.97;
    const raised=s.live ? THREE.MathUtils.smoothstep(s.progress,0,.20)*(1-THREE.MathUtils.smoothstep(s.progress,lower-.19,lower)) : 0;
    const click = s.live && s.progress>.66 && s.progress<.78 ? Math.sin((s.progress-.66)*28) : 0;
    const angle=s.tier>0 ? Math.sin(s.progress*Math.PI*2)*.22 : 0;
    camera.position.set(.035*Math.sin(s.wave*.26)*raised+(sorted?.28:0),.181 + .39*raised,.035+.80*raised);
    camera.rotation.set(.15*(1-raised),-.11*(1-raised)+angle*raised, click*.018);
    prints.visible=s.tier>0&&(!s.live||s.tier===1||sorted);
    s.left.pose(-.212,1.16+raised*.38,.17+raised*.79,.41);
    if(sorted)s.right.pose(-.25+.37*(s.progress-.36)*1.56,1.135+.086*Math.sin(s.progress*14),.145,.36);
    else s.right.pose(.228,1.16+raised*.39-click*.019,.169+raised*.79,-.41);
  };
}

function makeBaking(root) {
  tray(root,'#ad8057');
  const dough=oval(root,'#dcb481',0,.061,.008,.369,.036,.248);
  for (let i = 0; i < 12; i++) oval(root,'#efdcac',.47*Math.sin(i*2.399),.039,.28*Math.cos(i*2.399),.048,.008,.028);
  const roll = group(root);
  line(roll,'#b38257',[-.32,0,0],[.32,0,0],.054);
  line(roll,'#a57050',[-.48,0,0],[-.32,0,0],.031);
  line(roll,'#a57050',[.32,0,0],[.48,0,0],.031);
  const cookies=[];
  for (let i=0;i<5;i++) {
    const cookie=group(root,-.38+i*.18,.066,-.30);
    for(let petal=0; petal<5; petal++) {
      const angle=petal*2*Math.PI/5;
      oval(cookie,'#c3915c',.037*Math.cos(angle),0,.037*Math.sin(angle),.041,.017,.041);
    }
    cookies.push(cookie);
  }
  const cutter = group(root);
  for (let i=0;i<5;i++) {
    const angle=i*Math.PI*2/5;
    const edge=coloredRing(cutter,'#b9a990',.034*Math.cos(angle),0,.034*Math.sin(angle),.033);
    edge.rotation.x=Math.PI/2;
  }
  box(cutter,'#8c8774',0,.027,0,.078,.018,.028);
  const oven = group(root,0,.043,-.227);
  box(oven,'#77796a',0,.048,0,.96,.098,.58);
  box(oven,'#8b9a88',-.456,.267,0,.082,.410,.58);
  box(oven,'#8b9a88',.456,.267,0,.082,.410,.58);
  box(oven,'#839480',0,.470,0,.95,.101,.58);
  box(oven,'#5d6050',0,.265,-.27,.84,.405,.058);
  box(oven,'#a8a28a',0,.461,.301,.94,.086,.026);
  for (const x of [.24,.36]) {
    const dial=disk(oven,'#e0c19a',x,.460,.324,.031,.044);
    dial.rotation.x=Math.PI/2;
    box(oven,'#857763',x,.474,.347,.008,.017,.007);
  }
  const heat=new THREE.MeshStandardMaterial({color:'#d4a276',emissive:'#e3934f',emissiveIntensity:0,roughness:.81});
  box(oven,heat,0,.379,-.22,.62,.024,.08);
  for(let i=0;i<9;i++){
    box(oven,'#999486',(i-4)*.087,.130,0,.016,.014,.46);
  }
  const door=group(oven,0,.107,.309);
  box(door,'#798575',0,.013,.012,.96,.060,.041);
  box(door,'#91a08c',0,.278,.012,.96,.044,.041);
  for(const x of [-.448,.448])box(door,'#8b9986',x,.151,.012,.064,.24,.041);
  const glass=new THREE.MeshStandardMaterial({color:'#a4967b',transparent:true,opacity:.29,roughness:.28,depthWrite:false});
  box(door,glass,0,.150,.008,.84,.243,.019);
  box(door,'#c1aa87',0,.266,.066,.56,.031,.031);
  for(const x of [-.267,.267])box(door,'#867d64',x,.266,.039,.036,.038,.060);
  const batch=group(root);
  box(batch,'#72796f',0,.015,0,.755,.026,.44);
  for(const z of [-.219,.219])box(batch,'#8b8e7c',0,.035,z,.755,.037,.018);
  for(const x of [-.377,.377])box(batch,'#8b8e7c',x,.035,0,.025,.042,.44);
  box(batch,'#e8d6b2',0,.028,0,.67,.006,.382);
  const baked=new THREE.MeshStandardMaterial({color:'#e6ba7d',roughness:.91});
  const rawTint=new THREE.Color('#e6ba7d'), toastedTint=new THREE.Color('#b9804a');
  const batchCookies=[];
  for(let i=0;i<6;i++){
    const x=(i%3-1)*.196,z=(Math.floor(i/3)-.5)*.167;
    const cookie=group(batch,x,.045,z);
    disk(cookie,baked,0,0,0,.065,.031);
    for(let j=0;j<4;j++){
      const a=(i+j*1.58)*2.57;
      oval(cookie,'#795637',Math.cos(a)*.039,.016,Math.sin(a)*.039,.008,.004,.008);
    }
    batchCookies.push(cookie);
  }
  const mitts=[-1,1].map(side=>{
    const mitt=group(root);
    oval(mitt,'#ac7365',0,0,0,.090,.038,.096);
    oval(mitt,'#d19a82',0,.004,-.017,.075,.034,.084);
    oval(mitt,'#ac7365',-side*.059,.004,-.027,.037,.029,.055);
    return mitt;
  });
  return (s) => {
    const advanced=s.tier===2,middle=s.tier===1;
    const phase=s.live?s.progress:1;
    const cut=middle&&phase>.32;
    oven.visible=advanced;
    cutter.visible=cut;
    roll.visible=!advanced&&!cut;
    dough.visible=!advanced;
    batch.visible=advanced||middle;
    for(const mitt of mitts) mitt.visible=advanced&&s.live;
    if(advanced){
      const ease=(lo,hi)=>THREE.MathUtils.smoothstep(phase,lo,hi);
      const loaded=ease(.04,.26)-ease(.75,.94);
      const open=ease(0,.055)-ease(.25,.35)+ease(.65,.75)-ease(.94,1);
      const pause=ease(.29,.39)-ease(.63,.75);
      door.rotation.x=open*1.47;
      batch.rotation.y=0;
      batch.position.set(0,.052+.117*loaded,.425-.639*loaded);
      heat.emissiveIntensity=pause*1.85;
      baked.color.copy(rawTint).lerp(toastedTint,ease(.4,.70));
      for(const cookie of batchCookies) cookie.visible=true;
      for(const [i,hand] of [s.left,s.right].entries()){
        const x=(i*2-1)*(.355+.12*pause),y=.106+.166*loaded+.062*pause,z=batch.position.z+.158+.38*pause;
        mitts[i].position.set(x,y,z);
        mitts[i].rotation.y=(i*2-1)*.1;
        hand.pose(x,1.014+y-.016,z+.038,(i*2-1)*.13);
      }
      for(const cookie of cookies)cookie.visible=false;
      return;
    }
    const lane = s.live ? .18 * Math.sin(s.wave * .69) : .13;
    roll.position.set(0,.127,lane);
    roll.rotation.x = lane*9;
    dough.scale.x = .369 + .079*s.progress;
    batch.position.set(.32,.051,-.335);
    batch.rotation.y=middle?.07:0;
    baked.color.copy(rawTint);
    for(const [i,cookie] of batchCookies.entries())cookie.visible=phase>.42+i*.081;
    for (const [i,cookie] of cookies.entries()) cookie.visible = !middle && (s.live ? s.progress>.69+i*.055 : i===0);
    if(cut){
      const px=-.292+Math.min(4,Math.floor((phase-.32)*7))*.118;
      const press=s.live ? Math.max(0,Math.sin(s.wave*.70))*.114 : .11;
      cutter.position.set(px,.169-press,.070);
      s.left.pose(-.401,1.085,.266,.16);
      s.right.pose(px,1.228-press,.12,-.1);
    }else{
      s.left.pose(-.443,1.132,lane+.029,.04);
      s.right.pose(.443,1.133,lane+.029,-.04);
    }
  };
}

function makeElectronics(root) {
  tray(root,'#77978d');
  for (let i=0;i<6;i++) for(let j=0;j<5;j++) disk(root, '#55796d',-.39+i*.151,.039,-.31+j*.153,.030,.016);
  for(const x of [-.32,.31]) {
    box(root,'#b37c77',x,.104,-.095,.190,.133,.194);
    box(root,'#d8ba87',x,.178,-.10,.114,.034,.114);
  }
  box(root,'#b69e70',.01,.085,-.28,.292,.095,.112);
  const connector=box(root,'#cdab6b',0,.125,.20,.236,.064,.105);
  const lit=new THREE.MeshStandardMaterial({color:'#ead98f',emissive:'#e3a954',emissiveIntensity:.12,roughness:.48});
  const lamp=oval(root,lit,.318,.242,-.095,.071,.066,.071);
  const switchPart=box(root,'#715f80',-.31,.200,-.092,.082,.048,.127);
  const extraCircuit=group(root);
  box(extraCircuit,'#958bb0',.163,.103,.163,.160,.125,.165);
  box(extraCircuit,'#bba6b2',.164,.175,.161,.094,.030,.109);
  const violet=new THREE.MeshStandardMaterial({color:'#e6c5a9',emissive:'#e2b675',emissiveIntensity:0,roughness:.48});
  oval(extraCircuit,violet,.163,.232,.161,.058,.064,.062);
  const junction=box(extraCircuit,'#b4af86',-.10,.113,.219,.142,.047,.127);
  junction.rotation.y=-.39;
  const shade=group(root,0,.041,-.322);
  for (const x of [-.22,.22]) box(shade,'#92826d',x,.030,0,.027,.114,.08);
  box(shade,'#b3b297',0,.112,0,.465,.071,.139);
  box(shade,'#d9c7a0',0,.069,.057,.429,.041,.034);
  return (s) => {
    const phase=s.live?s.progress:1;
    const snap = s.live ? THREE.MathUtils.smoothstep(s.progress,.22,.57) : 0;
    const second=s.tier>0;
    const assembly=s.tier===2&&phase>.65;
    const cover=THREE.MathUtils.smoothstep(phase,.70,.93);
    connector.position.z = .22-snap*.30;
    connector.position.y = .125+Math.sin(snap*Math.PI)*.106;
    switchPart.rotation.x = s.live && s.progress>.68 ? -.34 : .05;
    lit.emissiveIntensity = phase > .68 ? 1.8 + Math.sin(s.wave)*.07 : .12;
    extraCircuit.visible=second;
    violet.emissiveIntensity=second&&phase>.78?1.5:0;
    shade.visible=assembly;
    shade.position.set(.20,.24+.064*Math.sin(cover*Math.PI),-.32+.18*cover);
    lamp.scale.y = .066;
    if(assembly){
      s.left.pose(-.02,1.30,shade.position.z+.060,.21);
      s.right.pose(.405,1.30,shade.position.z+.061,-.24);
    }else{
      s.left.pose(second?-.05:-.36,1.079,second?.237:.35);
      s.right.pose(phase>.65 ? -.27 : .071,1.14+Math.sin(snap*Math.PI)*.092,phase>.65 ? -.062 : .26-snap*.27,.17);
    }
  };
}

function makeGardening(root) {
  const pot = leaves(root,-.14,.004,-.024,1.3,'#b4785f');
  const receiver=group(root,.28,.003,.139);
  cyl(receiver,'#ad885f',0,.102,0,.145,.197);
  disk(receiver,'#c69c6c',0,.191,0,.155,.044);
  disk(receiver,'#74624a',0,.219,0,.135,.014);
  const seedling=group(root);
  oval(seedling,'#82725a',0,.069,0,.083,.074,.069);
  line(seedling,'#818d6a',[0,.104,0],[0,.255,0],.007);
  oval(seedling,'#a7a971',-.044,.211,-.01,.045,.031,.018).rotation.z=-.57;
  oval(seedling,'#8d986e',.033,.248,.01,.035,.023,.017).rotation.z=.64;
  const shears=group(root);
  const blades=[-1,1].map(side=>{
    const blade=group(shears);
    line(blade,'#aead9a',[0,0,0],[side*.058,.014,-.121],.014);
    const handle=coloredRing(blade,'#a06d58',-side*.038,0,.077,.039);
    handle.rotation.x=Math.PI/2;
    return blade;
  });
  const cutting=oval(root,'#a0a971',-.329,.046,.271,.056,.012,.029);
  const can = group(root,.38,.127,.033);
  cyl(can,'#839d92',0,0,0,.15,.206);
  disk(can,'#79968c',0,.109,0,.155,.020);
  disk(can,'#716f5a',-.035,.123,-.009,.069,.011);
  const handle = coloredRing(can,'#6f8c81',.121,.024,.01,.118);
  handle.scale.y *= .86;
  line(can,'#78958b',[-.12,.013,0],[-.36,.137,0],.034);
  const rose=disk(can,'#adc0a1',-.36,.148,0,.061,.031);
  rose.rotation.z=.91;
  const water=[];
  for(let i=0;i<17;i++) water.push(oval(root,'#9dc8c6',0,0,0,.014,.025,.014));
  return (s) => {
    const phase=s.live?s.progress:1;
    const repot=s.tier===1,prune=s.tier===2;
    can.visible=!repot&&!prune;
    receiver.visible=repot;
    seedling.visible=repot;
    shears.visible=prune;
    cutting.visible=prune&&phase>.49;
    if(repot||prune){
      for(const drop of water)drop.visible=false;
      if(repot){
        const carry=THREE.MathUtils.smoothstep(phase,.13,.76);
        seedling.position.set(-.14+.42*carry,.162+.216*Math.sin(carry*Math.PI),-.024+.163*carry);
        s.left.pose(-.139,1.178,.149,.21);
        s.right.pose(seedling.position.x,1.160+seedling.position.y,seedling.position.z+.085,-.26);
      }else{
        const clip=phase>.24&&phase<.75;
        const squeeze=clip ? Math.max(0,Math.sin(s.wave*.9)) : 0;
        const branch=THREE.MathUtils.smoothstep(phase,.20,.74);
        shears.position.set(.22-.31*branch,.162+.22*Math.sin(branch*Math.PI),.209-.080*branch);
        shears.rotation.y=.51;
        for(const [i,blade] of blades.entries())blade.rotation.y=(i*2-1)*(.15-squeeze*.12);
        s.left.pose(-.31,1.174,.159,.43);
        s.right.pose(shears.position.x,1.024+shears.position.y,shears.position.z+.111,-.19);
      }
      return;
    }
    const pour = s.live ? THREE.MathUtils.smoothstep(s.progress,.19,.36)*(1-THREE.MathUtils.smoothstep(s.progress,.76,.93)) : 0;
    can.position.set(.37-.09*pour,.154+.24*pour,.051);
    can.rotation.z = -.035 + pour*.57;
    pot.rotation.y = Math.max(0,s.progress-.72)*.52;
    for(const [i,drop] of water.entries()){
      drop.visible = pour>.52;
      const fraction=(i*.174+s.wave*.65)%1;
      drop.position.set(.005-fraction*.18+((i%3)-1)*.037,.37 - fraction*.21,.053+(i%5-2)*.026);
    }
    s.left.pose(-.274,1.128,.211);
    s.right.pose(.468-.10*pour,1.165+pour*.30,.15,-.39);
  };
}

function makeCollecting(root) {
  tray(root,'#a58461');
  box(root,'#d9bf8b',.12,.053,.019,.682,.042,.48);
  for(let i=0;i<6;i++) {
    const x=.12+(i%3-1)*.19;
    const z=-.104+Math.floor(i/3)*.213;
    disk(root,['#8ba398','#ba8169','#b8a471'][i%3],x,.086,z,.055,.018);
    disk(root,'#d6b97f',x,.10,z,.027,.012);
  }
  box(root,'#bb966b',-.42,.084,.15,.27,.058,.247);
  const medal = group(root,-.42,.13,.148);
  disk(medal,'#c2a161',0,0,0,.064,.023);
  disk(medal,'#7a9b95',0,.013,0,.048,.012);
  for(let i=0;i<6;i++) disk(medal,'#decb9d',.019*Math.sin(i*1.05),.020,.019*Math.cos(i*1.05),.008,.007);
  const ticket = group(root,-.23,.063,-.16);
  ticket.rotation.y=.15;
  box(ticket,'#ede0b9',0,0,0,.245,.022,.167);
  for(let i=0;i<3;i++) box(ticket,'#a38969',-.026,.013,-.041+i*.033,.099+i*.012,.004,.008);
  const display=group(root,.145,.307,-.23);
  box(display,'#9f8060',0,0,0,.78,.54,.086);
  box(display,'#d6c198',0,.004,.047,.711,.467,.016);
  box(display,'#b4946a',0,-.187,.059,.682,.026,.049);
  for(const x of [-.29,.29])box(display,'#9d8261',x,-.189,-.087,.035,.279,.19).rotation.x=.46;
  for(let i=0;i<3;i++){
    const x=(i-1)*.199;
    oval(display,['#82a6a0','#b68878','#a6a878'][i],x,.092,.059,.056,.058,.023);
    oval(display,'#e4c889',x,.092,.079,.021,.022,.008);
    box(display,'#e7d7ad',x,-.069,.066,.144,.072,.011);
    box(display,'#9c8d72',x,-.067,.074,.081,.006,.003);
  }
  const stamp=group(root);
  box(stamp,'#917054',0,.020,0,.133,.046,.079);
  cyl(stamp,'#9b744e',0,.067,0,.032,.068);
  oval(stamp,'#c39668',0,.105,0,.063,.029,.045);
  return (s) => {
    const phase=s.live?s.progress:1;
    const archive=s.tier===1,exhibit=s.tier===2;
    display.visible=exhibit;
    stamp.visible=archive;
    if(archive&&phase>.52){
      const press=s.live?Math.max(0,Math.sin(s.wave*.92))*.105:0;
      stamp.position.set(-.23,.160-press,-.153);
      s.right.pose(-.23,1.288-press,-.074,-.16);
      s.left.pose(-.37,1.083,.141,.23);
      return;
    }
    const placeStep=s.live ? THREE.MathUtils.smoothstep(s.progress,.12,.82) : 0;
    const rise=exhibit?.276*placeStep:.17*Math.sin(Math.PI*placeStep);
    const reach=exhibit?.293:.14;
    stamp.position.set(-.49,.057,-.25);
    medal.position.set(-.42+.70*placeStep,.13+rise,.148-reach*placeStep);
    medal.rotation.x=exhibit?placeStep*1.48:0;
    medal.rotation.z=Math.sin(s.wave*.3)*Math.sin(Math.PI*placeStep)*.27;
    s.left.pose(-.35,1.087,.27);
    s.right.pose(-.31+.70*placeStep,1.162+rise,.194-reach*placeStep,.24);
  };
}

function makeTennis(root) {
  const racket=group(root);
  racket.rotation.z=.68;
  const rim=coloredRing(racket,'#a77856',0,.304,0,.229);
  rim.scale.set(.14,.229,.130);
  const inside=coloredRing(racket,'#dfc496',0,.303,.002,.216);
  inside.scale.set(.128,.216,.12);
  line(racket,'#86744d',[0,-.115,0],[0,.092,0],.031);
  line(racket,'#9a7a50',[0,.037,0],[-.087,.153,0],.013);
  line(racket,'#9a7a50',[0,.037,0],[.087,.153,0],.013);
  for(let i=-4;i<=4;i++) {
    const chord=Math.sqrt(1-(i/4.6)**2);
    line(racket,'#c4b18b',[-.117*chord,.306+i*.042,.007],[.117*chord,.306+i*.042,.007],.0030);
    line(racket,'#c4b18b',[i*.024,.306-.205*chord,.009],[i*.024,.306+.205*chord,.009],.0026);
  }
  for(let i=0;i<5;i++) {
    const ball=oval(root,'#b6ad73',-.48+i*.132,.046,-.28,.037,.037,.037);
    const seam=coloredRing(root,'#e1cda2',ball.position.x,ball.position.y,ball.position.z,.036);
    seam.rotation.set(i*.42,.47,0);
  }
  const softBall=oval(root,'#c6b357',-.34,.07,.16,.046,.046,.046);
  const seam=coloredRing(softBall,'#f2e0a0',0,0,0,.91);
  seam.rotation.set(.47,.39,0);
  const pad=group(root,-.21,.019,.18);
  box(pad,'#97a286',0,0,0,.83,.026,.48);
  for(let i=0;i<3;i++)box(pad,'#c3c2a0',-.22+i*.206,.014,.02,.118,.007,.054);
  return (s) => {
    const cycle=(s.wave*.10)%1;
    const toss=s.tier===2 && s.live;
    const backswing=s.tier>0&&s.live&&Math.sin(s.wave*.18)>0;
    const swing=s.live ? Math.sin(s.wave*(backswing?.61:.49)) : -.23;
    pad.visible=s.tier>0;
    softBall.visible=s.tier===2;
    softBall.position.set(-.36+.49*cycle,.10+.50*Math.sin(cycle*Math.PI),.195-.35*cycle);
    if(!toss)softBall.position.set(-.485,.071,.302);
    const x=.36+swing*.316;
    const y=.209+(swing+1)*.189;
    const z=.17+swing*.22;
    const shoulder=backswing?x-.33:x;
    racket.position.set(shoulder,y,z);
    racket.rotation.set(.36+swing*.38,-.44+swing*.75,-.33+swing*(backswing?-1.21:1.27));
    s.right.pose(shoulder-.025,1.00+y,z+.072,-.31*swing);
    if(toss)s.left.pose(-.36,1.165+.17*Math.max(0,Math.sin(cycle*Math.PI*2)),.32,.26);
    else if(backswing)s.left.pose(shoulder-.119,1.01+y,z+.084,.28);
    else s.left.pose(-.24 + swing*.08,1.135 + (1+swing)*.085,.397,.14);
  };
}

const activities = {
  watercolor: makeWatercolor, crochet: makeCrochet, ukulele: makeUkulele, photography: makePhotography,
  baking: makeBaking, electronics: makeElectronics, gardening: makeGardening, collecting: makeCollecting, tennis: makeTennis,
};

export function createHobbyRoom(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(1.35, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.11;
  const painter = createPainter(renderer);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#d7c6a2');
  scene.add(new THREE.HemisphereLight('#fff3dc','#8a806e',2.02));
  const daylight = new THREE.DirectionalLight('#ffe1b6',2.07);
  daylight.position.set(-3.2,3.2,1.25);
  scene.add(daylight);
  const violet = new THREE.DirectionalLight('#d4d9f8',.29);
  violet.position.set(2.3,1.8,-2.5);
  scene.add(violet);
  decorate(scene);

  const owner = createVisitor(0);
  owner.root.position.set(-1.16,0,-2.22);
  owner.root.rotation.y = .08;
  owner.root.scale.setScalar(1.08);
  scene.add(owner.root);
  const instructors = Array.from({ length: 6 }, (_, index) => {
    const actor = createVisitor(index);
    actor.root.position.set(1.15,0,-2.14);
    actor.root.rotation.y = -.08;
    actor.root.visible = false;
    scene.add(actor.root);
    return actor;
  });
  const professors = new Map();

  const workspace = group(scene,0,1.014,-.055);
  const rooms = new Map();
  const playerHands = hands(scene);
  const camera = new THREE.PerspectiveCamera(49,1,.03,28);
  const pointer = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  const gaze = vec(0,1.28,-1.8);
  const cameraGoal = vec(0,1.62,2.64);
  const goal = vec(0,1.62,2.64);
  let lookYaw = 0;
  let lookPitch = 0;
  let current;
  let currentProfessor;
  let tool;
  let visibleInstructor;
  let isActive = false;
  const studyFrame = { live:false,progress:0,wave:0,tier:0,left:playerHands[0],right:playerHands[1] };
  const photoWidth = 448;
  const photoHeight = 288;
  const photoCamera = new THREE.PerspectiveCamera(42, photoWidth / photoHeight, .03, 28);
  let photoTarget;

  function allowProfessor(course, professor) {
    if (professors.has(course.id)) return professors.get(course.id);
    const senior = createVisitor(professor.visitor);
    senior.root.name = professor.name + ' · Professor';
    senior.root.position.set(1.08,0,-2.06);
    senior.root.rotation.y = -.13;
    senior.root.scale.setScalar(1.09 + (.019 * (professor.visitor % 3)));
    const pin = group(senior.root, .094,1.14,.172);
    oval(pin,'#d9b878',0,0,-.005,.045,.035,.016);
    oval(pin,professor.trim,0,0,.008,.036,.029,.013);
    box(pin,'#e4c690',0,.001,.021,.036,.012,.006);
    scene.add(senior.root);
    professors.set(course.id,senior);
    return senior;
  }

  function choose(course, professor) {
    if (current === course?.id && currentProfessor === professor) return;
    if (tool) tool.root.visible = false;
    current = course?.id;
    currentProfessor = professor;
    if (visibleInstructor) visibleInstructor.root.visible=false;
    visibleInstructor = course && (professor ? allowProfessor(course,professor) : instructors[course.visitor]);
    if (visibleInstructor) visibleInstructor.root.visible=true;
    if (!course) {
      tool = undefined;
      return;
    }
    if (!rooms.has(current)) {
      const root = group(workspace);
      rooms.set(current,{root,animate:activities[current](root)});
    }
    tool = rooms.get(current);
    tool.root.visible=true;
  }

  function resize() {
    const {clientWidth: width, clientHeight: height}=canvas;
    if (width <= 0 || height <= 0) return;
    camera.aspect=width/height;
    camera.updateProjectionMatrix();
    renderer.setSize(width,height,false);
    painter.resize(width,height);
  }

  function render(time, { course, professor, progress, active, tier = 0, speaker, weather, phase } = {}) {
    choose(course,professor);
    isActive = Boolean(active);
    const view = active ? 1 : 0;
    const focus = speaker === 'owner' ? -.36 : speaker === 'teacher' || speaker === 'professor' ? .42 : 0;
    studyFrame.live=view===1;
    studyFrame.progress=progress||0;
    studyFrame.wave=time*6.25;
    studyFrame.tier=tier;
    playerHands.forEach(({root})=>{root.visible=Boolean(active);});
    if(tool) tool.animate(studyFrame);
    owner.animate({idle:1,time});
    visibleInstructor?.animate({idle:1,time:time+.5});
    daylight.intensity = weather === 'rain' ? 1.32 : 2.07;
    goal.set(0,1.62-view*.075,2.64-view*.20);
    cameraGoal.lerp(goal,.105);
    const allowedYaw=THREE.MathUtils.clamp(lookYaw,view ? -.17 : -.52,view ? .17 : .52);
    gaze.set(focus+Math.sin(allowedYaw)*4.05,1.31-view*.46+lookPitch*(view ? .28 : .63),-1.75+view*1.62);
    camera.position.copy(cameraGoal);
    camera.lookAt(gaze);
    painter.render(scene,camera,{ weather,phase });
  }

  function snapshot(course, progress) {
    const paper = document.createElement('canvas');
    paper.width = photoWidth;
    paper.height = photoHeight;
    const context = paper.getContext('2d');
    if (!context) return '';

    photoTarget ??= new THREE.WebGLRenderTarget(photoWidth, photoHeight, {colorSpace:THREE.SRGBColorSpace});
    const previousTarget = renderer.getRenderTarget();
    const previousCourse = findHobby(current);
    const previousProfessor = currentProfessor;
    const previousDaylight = daylight.intensity;
    const previousHands = playerHands.map(({root})=>root.visible);
    const overTheShoulder = course.id === 'photography' || course.id === 'tennis';
    const angle = Math.sin(progress * .21) * .39;
    photoCamera.position.set(angle, overTheShoulder ? 1.92 : 2.12, 1.83);
    photoCamera.lookAt(0, overTheShoulder ? 1.32 : 1.09, -.12);

    const pixels = new Uint8Array(photoWidth * photoHeight * 4);
    try {
      choose(course);
      daylight.intensity = 2.07;
      playerHands.forEach(({root})=>{ root.visible = true; });
      const lesson = hobbyLesson(course.id, progress);
      const moment = course.id === 'photography' ? .73 : course.id === 'baking' ? .92 : .77 + progress / 900;
      tool.animate({...studyFrame, live:true, progress:moment, wave:2.7 + progress * .08, tier:lesson.tier});
      renderer.setRenderTarget(photoTarget);
      renderer.render(scene, photoCamera);
      renderer.readRenderTargetPixels(photoTarget, 0, 0, photoWidth, photoHeight, pixels);
    } finally {
      renderer.setRenderTarget(previousTarget);
      daylight.intensity = previousDaylight;
      playerHands.forEach(({root}, index)=>{ root.visible = previousHands[index]; });
      choose(previousCourse, previousProfessor);
    }
    const image = context.createImageData(photoWidth, photoHeight);
    const rowBytes = photoWidth * 4;
    for (let row = 0; row < photoHeight; row++) {
      const source = (photoHeight - 1 - row) * rowBytes;
      image.data.set(pixels.subarray(source, source + rowBytes), row * rowBytes);
    }
    context.putImageData(image, 0, 0);
    return paper.toDataURL('image/jpeg', .86);
  }

  function drag(dx,dy) {
    lookYaw = THREE.MathUtils.clamp(lookYaw-dx*.0042,-.52,.52);
    lookPitch = THREE.MathUtils.clamp(lookPitch+dy*.006,-.52,.52);
  }
  function reset() { lookYaw=0; lookPitch=0; }
  function pick(x,y) {
    if(isActive)return '';
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return '';
    pointer.set((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2);
    ray.setFromCamera(pointer,camera);
    const targets=[owner.root,visibleInstructor?.root,tool?.root].filter(Boolean);
    const hit=ray.intersectObjects(targets,true)[0];
    for(let parent=hit?.object;parent;parent=parent.parent){
      if(parent===owner.root)return 'owner';
      if(parent===visibleInstructor?.root)return currentProfessor ? 'professor' : 'teacher';
      if(parent===tool?.root)return 'workspace';
    }
    return '';
  }
  return { render,resize,drag,reset,pick,snapshot };
}
