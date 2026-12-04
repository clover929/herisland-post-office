import * as THREE from './assets/three.module.js';
import { createCat } from './companions.js';
import { applyPaintSurface } from './landscape.js';
import { createPainter } from './painter.js';
import { createPlayer } from './people.js';
import { createPropLibrary, part } from './props.js';
import { createCabinHobbyDisplay } from './cabin-hobby-display.js';
import { box as collisionBox, disk } from './collision.js';
import { createCabinWalk } from './cabin-walk.js';

const cube = new THREE.BoxGeometry();
const globe = new THREE.SphereGeometry(1, 16, 10);
const post = new THREE.CylinderGeometry(1, 1, 1, 22);
const cup = new THREE.LatheGeometry([[0,.0],[.65,.0],[.73,.12],[.88,.68],[.84,.76],[.75,.74],
  [.71,.57],[.60,.17],[0,.17]].map(([x,y]) => new THREE.Vector2(x,y)),28);
const tileColors = ['#cbad88','#d4ba97','#bb9a77','#d0b08d','#c2a482'];
const basewood = '#9f7959';
const sage = '#65867b';

function roomModels(scene) {
  const materials = new Map();
  const props = createPropLibrary();
  const furniture = [];
  function pigment(color) {
    if (!materials.has(color)) materials.set(color,new THREE.MeshStandardMaterial({ color, roughness: .88 }));
    return materials.get(color);
  }
  function place(parent, shape, color, x,y,z, w,h,d) {
    const mesh = new THREE.Mesh(shape,typeof color === 'string' ? pigment(color) : color);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const box = (p,c,x,y,z,w,h,d) => place(p,cube,c,x,y,z,w,h,d);
  const oval = (p,c,x,y,z,w,h,d) => place(p,globe,c,x,y,z,w,h,d);
  const cylinder = (p,c,x,y,z,w,h,d=w) => place(p,post,c,x,y,z,w,h,d);
  function group(x=0,y=0,z=0) {
    const group = new THREE.Group();
    group.position.set(x,y,z);
    scene.add(group);
    return group;
  }

  box(scene,'#b88f68',0,-.17,-.03,7.34,.31,5.86);
  for (let i=0;i<16;i++) {
    const x = -3.43+i*.456;
    const breakAt = .55+(i*7%9)*.40;
    box(scene,tileColors[i%tileColors.length],x,-.004,-2.91+breakAt*.5,.445,.022,breakAt);
    box(scene,tileColors[(i+2)%tileColors.length],x,-.004,2.9-(5.81-breakAt)*.5,.445,.022,5.795-breakAt);
  }
  box(scene,'#e9dec4',0,1.37,-2.91,7.32,2.74,.14);
  box(scene,'#d4c5ae',-3.64,1.37,-.04,.14,2.74,5.85);
  box(scene,'#92a69b',0,.42,-2.81,7.2,.84,.10);
  box(scene,'#809b8f',-3.55,.42,-.05,.08,.84,5.58);
  box(scene,'#56766c',0,.86,-2.742,7.2,.075,.11);
  box(scene,'#56766c',-3.48,.86,-.05,.10,.075,5.58);
  for (let i=0;i<24;i++) box(scene,'#7c9688',-3.45+i*.30,.42,-2.751,.025,.75,.021);
  for (let i=0;i<18;i++) box(scene,'#6c8980',-3.495,.42,-2.74+i*.30,.021,.75,.025);

  const windowPaper = document.createElement('canvas');
  windowPaper.width = 512;
  windowPaper.height = 288;
  const windowInk = windowPaper.getContext('2d');
  const sky = windowInk.createLinearGradient(0,0,0,183);
  sky.addColorStop(0,'#9fbfbe');
  sky.addColorStop(1,'#dce0be');
  windowInk.fillStyle = sky;
  windowInk.fillRect(0,0,512,184);
  const sea = windowInk.createLinearGradient(0,155,0,288);
  sea.addColorStop(0,'#82ada3');
  sea.addColorStop(1,'#4d8d8b');
  windowInk.fillStyle = sea;
  windowInk.fillRect(0,154,512,134);
  windowInk.fillStyle = '#a0b29d';
  windowInk.beginPath();
  windowInk.moveTo(0,156);
  windowInk.quadraticCurveTo(58,114,109,140);
  windowInk.quadraticCurveTo(125,132,179,157);
  windowInk.fill();
  for (let i=0;i<100;i++) {
    const y = 160+(i*1489%125);
    windowInk.fillStyle = i%3 ? '#acc4b980' : '#e4e1bc6c';
    windowInk.fillRect(i*403%511,y,4+(i*7%34),1+y*.003);
  }
  windowInk.fillStyle='#f6ecd2';
  windowInk.beginPath();
  windowInk.moveTo(359,125);
  windowInk.lineTo(342,172);
  windowInk.lineTo(363,169);
  windowInk.fill();
  windowInk.beginPath();
  windowInk.moveTo(363,137);
  windowInk.lineTo(381,169);
  windowInk.lineTo(365,169);
  windowInk.fill();
  windowInk.fillStyle = '#755d50';
  windowInk.fillRect(342,175,40,4);
  const windowTexture=new THREE.CanvasTexture(windowPaper);
  windowTexture.colorSpace=THREE.SRGBColorSpace;
  const windowGlass=new THREE.Mesh(new THREE.PlaneGeometry(2.9,1.37),new THREE.MeshBasicMaterial({map:windowTexture}));
  windowGlass.position.set(-1.57,1.88,-2.798);
  scene.add(windowGlass);
  for (const x of [-3.045,-1.57,-.095]) box(scene,'#eedcbb',x,1.88,-2.719,.095,1.52,.175);
  for (const y of [1.148,1.90,2.595]) box(scene,'#eedcbb',-1.57,y,-2.718,3.01,.094,.177);
  box(scene,basewood,-1.57,1.133,-2.63,3.11,.096,.33);
  for (const side of [-1,1]) {
    for (let i=0;i<6;i++) {
      const x=-1.57+side*(1.13+i*.058);
      oval(scene,i%2 ? '#dfc19b' : '#e9cda6',x,1.96,-2.57,.065,.585+i*.015,.044).rotation.z=side*.081;
    }
    box(scene,'#bd8c6a',-1.57+side*1.30,1.705,-2.523,.40,.036,.049).rotation.z=-side*.08;
  }

  const bench=group(-1.48,0,-2.06);
  furniture.push(collisionBox(bench.position.x,bench.position.z,1.40,.43));
  box(bench,'#9b7056',0,.28,0,2.64,.37,.74);
  box(bench,'#6e9083',0,.514,0,2.64,.134,.75);
  box(bench,'#9b7056',0,.76,-.366,2.65,.32,.094);
  for (const x of [-1.24,1.24]){
    box(bench,'#b9916d',x,.54,0,.122,.47,.74);
    box(bench,'#bb9a73',x,.79,0,.134,.075,.83);
  }
  oval(bench,'#dcb184',-.76,.70,-.19,.34,.195,.155).rotation.z=-.16;
  oval(bench,'#b1716d',.75,.68,-.18,.25,.175,.166).rotation.z=.16;
  box(bench,'#dcc299',.36,.585,.13,.48,.036,.40).rotation.y=-.15;

  const wardrobe=group(-2.83,0,.19);
  furniture.push(collisionBox(wardrobe.position.x+.048,wardrobe.position.z,.38,.66));
  wardrobe.rotation.y=Math.PI*.5;
  box(wardrobe,'#916f50',0,1.00,0,1.23,1.92,.61);
  box(wardrobe,'#aa815b',0,1.955,.01,1.32,.099,.66);
  box(wardrobe,'#759085',0,1.014,.331,1.124,1.64,.083);
  for (const x of [-.275,.275]) {
    box(wardrobe,'#a5afa0',x,1.01,.383,.46,1.485,.021);
    for (const y of [.692,1.37]) box(wardrobe,'#829d8e',x,y,.400,.379,.556,.029);
    oval(wardrobe,'#d9b479',x*.238,.965,.429,.037,.036,.023);
  }
  box(wardrobe,'#a47f5f',0,.131,.319,1.14,.105,.078);

  const wall=group(1.72,1.79,-2.76);
  box(wall,'#94684d',0,0,0,2.63,1.43,.13);
  box(wall,'#d0b896',0,0,.078,2.49,1.28,.056);
  box(wall,'#af8964',0,0,.268,.075,1.29,.356);
  const updateWall=createCabinHobbyDisplay(wall,{ box,oval,cylinder,place,props });

  const desk=group(1.72,0,-2.16);
  furniture.push(collisionBox(desk.position.x,desk.position.z,1.22,.37));
  box(desk,'#ac815b',0,.807,0,2.44,.096,.74);
  box(desk,'#9b7051',0,.686,0,2.27,.145,.64);
  for (const side of [-1,1]) for (const z of [-.27,.26]) box(desk,'#936a50',side*1.08,.356,z,.091,.740,.096);
  for (let i=0;i<4;i++) box(desk,['#a36f68','#769186','#d0a978','#ede0b9'][i],-.55,.883+i*.042,.024,.46-i*.024,.040,.28).rotation.y=.12-i*.08;
  place(desk,cup,'#70948b',.36,.855,.13,.14,.20,.14);
  cylinder(desk,'#715645',.36,1.002,.13,.102,.009,.102);
  function potted(parent,x,y,z,scale) {
    const plant=new THREE.Group();
    plant.position.set(x,y,z);
    plant.scale.setScalar(scale);
    parent.add(plant);
    const parts=[part(props.pot,'#ba8062',[0,0,0],[.33,.32,.33]),part(props.dirt,'#75624d',[0,.252,0],[.31,.14,.31])];
    for (let i=0;i<10;i++) {
      const angle=i*2.399;
      const radius=.032+.013*i;
      parts.push(part(props.leaf,['#789879','#99a67a','#6f9376'][i%3],
        [Math.cos(angle)*radius,.345+i*.017,Math.sin(angle)*radius],[.165,.225,.099],[.35+Math.sin(angle)*.57,angle,.29]));
    }
    props.add(plant,parts);
  }
  potted(desk,.91,.86,-.17,.89);
  potted(scene,3.12,0,-1.66,1.78);
  furniture.push(disk(3.12,-1.66,.36));

  const catMat=group(1.20,0,.65);
  box(catMat,'#a7b9ab',0,.015,0,2.35,.020,1.93);
  for (let i=0;i<8;i++) box(catMat,i%2?'#809f95':'#c6c4a6',0,.030,-.83+i*.233,2.25,.012,.063);
  const foodPositions = [{id:'gray',x:.74,z:.13},{id:'tabby',x:1.58,z:.13}];
  const pellets = foodPositions.map(({x,z},index)=>{
    furniture.push(disk(x,z,.238));
    const food=group(x,0,z);
    place(food,cup,index?'#bb8175':'#6d9895',0,.016,0,.270,.174,.270);
    const portion=new THREE.Group();
    food.add(portion);
    for (let i=0;i<13;i++) {
      const a=i*2.399;
      const r=.022+Math.sqrt(i/13)*.103;
      oval(portion,i%3?'#b98257':'#9c6f4b',Math.cos(a)*r,.061+i%3*.015,Math.sin(a)*r,.031,.021,.028).rotation.y=a;
    }
    return portion;
  });
  const water=group(-.04,0,.13);
  furniture.push(disk(water.position.x,water.position.z,.22));
  place(water,cup,'#d4bd94',0,.016,0,.253,.145,.253);
  cylinder(water,'#a5c0b6',0,.081,0,.176,.021,.176);

  const litter=group(2.88,0,1.33);
  litter.rotation.y=.123;
  furniture.push(collisionBox(litter.position.x,litter.position.z,.443,.365,litter.rotation.y));
  box(litter,'#b58a76',0,.078,0,.84,.146,.687);
  box(litter,'#d3bb99',0,.149,0,.711,.049,.569);
  for (const side of [-1,1]) {
    box(litter,'#bc9a80',side*.41,.173,0,.064,.159,.683);
    box(litter,'#bc9a80',0,.133,side*.319,.818,.094,.063);
  }
  const litterDirt=new THREE.Group();
  litter.add(litterDirt);
  for (const [i,[x,z]] of [[-.21,.08],[.08,-.09],[.223,.13]].entries()) {
    oval(litterDirt,'#806347',x,.182,z,.067,.026,.039).rotation.y=i*.45;
  }
  box(litter,'#799486',.504,.035,.08,.084,.071,.145).rotation.y=.35;
  box(litter,'#799486',.573,.023,.019,.036,.040,.195).rotation.y=.35;

  return { foodPositions,pellets,litterDirt,updateWall,furniture };
}

const viewAngles={
  skills: { from:[4.42,3.49,7.13], at:[-.22,1.12,-.52] },
  walk: { from:[5.30,5.50,9.00], at:[-.12,.72,.05] },
  wardrobe: { from:[1.1,2.11,4.27], at:[-1.54,1.03,-.36] },
  cats: { from:[3.24,2.22,4.20], at:[1.53,.45,.69] },
  wall: { from:[3.12,2.53,2.08], at:[1.54,1.51,-2.17] },
};

const walkForward = new THREE.Vector2(
  viewAngles.walk.at[0] - viewAngles.walk.from[0], viewAngles.walk.at[2] - viewAngles.walk.from[2],
).normalize();
const playerStart={ x:-1.30, z:.48 };

export function createCabinRoom(canvas) {
  const renderer=new THREE.WebGLRenderer({ canvas, antialias:true, powerPreference:'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.4));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.08;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  const painter=createPainter(renderer);
  const scene=new THREE.Scene();
  scene.background=new THREE.Color('#b6c4ac');
  scene.add(new THREE.HemisphereLight('#fdf0d7','#887d69',2.16));
  const daylight=new THREE.DirectionalLight('#ffebc2',2.18);
  daylight.position.set(-3.2,5.5,3.18);
  daylight.castShadow=true;
  daylight.shadow.mapSize.set(1024,1024);
  daylight.shadow.camera.left=daylight.shadow.camera.bottom=-4.7;
  daylight.shadow.camera.top=daylight.shadow.camera.right=4.7;
  daylight.shadow.normalBias=.026;
  daylight.shadow.bias=-.00008;
  scene.add(daylight);
  const fill=new THREE.DirectionalLight('#c1d6d2',.42);
  fill.position.set(3.7,3.2,-1.3);
  scene.add(fill);
  const room=roomModels(scene);
  const walk=createCabinWalk(room.furniture);
  const actor=createPlayer();
  scene.add(actor.root);
  const cats=room.foodPositions.map(({id,x,z},index)=>{
    const model=createCat(index===1);
    model.root.scale.setScalar(.93);
    scene.add(model.root);
    return { ...model,id, x,z, idleX:x+(index ? .28 : -.27), idleZ:z+1.05, fed:undefined, since:-Infinity, head:model.root.getObjectByName('Head') };
  });
  applyPaintSurface(scene);
  const camera=new THREE.PerspectiveCamera(45,1,.05,36);
  const goal=new THREE.Vector3(), target=new THREE.Vector3(), gaze=new THREE.Vector3();
  let walkBlend=0, runBlend=0;
  let started=false;

  function resetWalk() {
    actor.root.position.set(playerStart.x,0,playerStart.z);
    actor.root.rotation.y=0;
    walkBlend=0;
    runBlend=0;
    started=false;
  }
  resetWalk();

  function resize() {
    const width=canvas.clientWidth;
    const height=canvas.clientHeight;
    if (!width || !height) return;
    camera.aspect=width/height;
    camera.updateProjectionMatrix();
    renderer.setSize(width,height,false);
    painter.resize(width,height);
  }

  function update({ outfit, cats:care=[], litterClean, wall=[], tab='skills', movement, time=0, dt=0 }={}) {
    const view=viewAngles[tab] || viewAngles.skills;
    const blend=started ? 1-Math.exp(-Math.max(.016,Math.min(.10,dt))*6.5) : 1;
    target.fromArray(view.at);
    const fit=tab==='walk' ? 1.06 : .96;
    goal.fromArray(view.from).sub(target).multiplyScalar(Math.max(1,fit/camera.aspect)).add(target);
    if (tab==='wardrobe') {
      const offsetX=actor.root.position.x-playerStart.x;
      const offsetZ=actor.root.position.z-playerStart.z;
      target.x+=offsetX;
      target.z+=offsetZ;
      goal.x+=offsetX;
      goal.z+=offsetZ;
    }
    camera.position.lerp(goal,blend);
    gaze.lerp(target,blend);
    camera.lookAt(gaze);

    room.updateWall(wall);
    room.litterDirt.visible=!litterClean;
    for (const [index, cat] of cats.entries()) {
      const fed=care.find((entry)=>entry.id===cat.id)?.fed === true;
      if (cat.fed===false && fed) cat.since=time;
      cat.fed=fed;
      room.pellets[index].visible=fed;
      const seconds=time-cat.since;
      const arrives=THREE.MathUtils.smoothstep(seconds,0,1.05);
      const away=THREE.MathUtils.smoothstep(seconds,3.45,4.8);
      const near=arrives*(1-away);
      const walking=seconds>=0 && (seconds<1.05 || seconds>=3.45 && seconds<4.8);
      const bowlZ=cat.z+.47;
      cat.root.position.set(THREE.MathUtils.lerp(cat.idleX,cat.x,near),0,THREE.MathUtils.lerp(cat.idleZ,bowlZ,near));
      cat.root.rotation.y=seconds>=3.45 && seconds<4.8 ? .20 : Math.PI + (index ? .07 : -.12);
      cat.animate({ idle:walking ? 0 : 1,walk:walking ? .77 : 0,time:time+index*.6,dt });
      if (seconds>1.05 && seconds<3.45) cat.head.rotation.x += .46+.085*Math.sin(seconds*11);
    }

    const across=movement?.across ?? 0;
    const forward=movement?.forward ?? 0;
    const running=movement?.running ?? false;
    const direction={ x:-walkForward.y*across+walkForward.x*forward, z:walkForward.x*across+walkForward.y*forward, running };
    const companions=cats.map(({root}) => disk(root.position.x,root.position.z,.25));
    const next=walk(actor.root.position,direction,dt,companions);
    actor.root.position.set(next.x,0,next.z);
    if (next.heading!==null) {
      const angle=next.heading-actor.root.rotation.y;
      actor.root.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*17));
    }
    const motion=1-Math.exp(-dt*14);
    walkBlend=THREE.MathUtils.lerp(walkBlend,Number(next.heading!==null&&!running),motion);
    runBlend=THREE.MathUtils.lerp(runBlend,Number(next.heading!==null&&running),motion);
    actor.setOutfit(outfit);
    actor.animate({ idle:1-walkBlend-runBlend,walk:walkBlend,run:runBlend,time,dt });
    painter.render(scene,camera);
    started=true;
  }

  return { resize,update,resetWalk };
}
