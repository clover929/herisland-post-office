import * as THREE from './assets/three.module.js';
import { createVisitor } from './people.js';
import { part } from './props.js';
import { Sports, sportsDeckHeight } from './terrain-works.js';

const BALL_SIZE=.131;
const FIELD={x:-41,z:-96.9,w:14.5,d:9.8};
const TENNIS={x:-19.4,z:-95.6,w:7.6,d:8.65};
const BASKET={x:-19.5,z:-105,w:7.7,d:5.7};
const STAGE={x:-29.8,z:-106.55,w:10.4,d:4.7,rise:.51,steps:3,stepRun:.42,stairsWidth:4.10};
export const stageContestPoint={
  id:'sports-contest',type:'contest',name:'Outdoor Stage',action:'View hobby contests',
  x:STAGE.x,z:STAGE.z+4.2,radius:3.2,
};
export const stagePerformanceSpot={x:STAGE.x,z:STAGE.z+.2,heading:0};
const CREAM='#e1d6b4';
const BOX=new THREE.BoxGeometry(1,1,1);
const SPHERE=new THREE.SphereGeometry(1,13,9);
const CYLINDER=new THREE.CylinderGeometry(1,1,1,20);
const PAINT=new Map();
const scratch=new THREE.Color();
function paint(color) {
  if(!PAINT.has(color)) {
    const material=new THREE.MeshStandardMaterial({color,roughness:.90});
    material.userData.paintSurface='sculpted';
    PAINT.set(color,material);
  }
  return PAINT.get(color);
}
function item(parent,geometry,color,x,y,z,sx,sy,sz) {
  const obj=new THREE.Mesh(geometry,typeof color==='string'?paint(color):color);
  obj.position.set(x,y,z);obj.scale.set(sx,sy,sz);
  obj.castShadow=true;obj.receiveShadow=true;
  parent.add(obj);
  return obj;
}
const block=(parent,color,x,y,z,w,h,d)=>item(parent,BOX,color,x,y,z,w,h,d);
function groundSurface(parent,xyz,ground,width,depth,pigment) {
  const [x,z]=xyz;
  const layout=new THREE.PlaneGeometry(width,depth,10,12);
  layout.rotateX(-Math.PI/2);
  const verts=layout.attributes.position;
  const colors=[];
  for(let i=0;i<verts.count;i++){
    const px=x+verts.getX(i),pz=z+verts.getZ(i);
    verts.setXYZ(i,px,ground(px,pz)+.037,pz);
    scratch.set(pigment).multiplyScalar(.96+.059*Math.sin(i*2.43)+.026*Math.sin(px*.81+pz*.73));
    colors.push(scratch.r,scratch.g,scratch.b);
  }
  layout.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  layout.computeVertexNormals();
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});
  material.userData.paintSurface='terrain';
  const mesh=new THREE.Mesh(layout,material);
  mesh.receiveShadow=true;parent.add(mesh);
}
function strokes(parent,ground,lines,color=CREAM) {
  const coords=[],indices=[];
  for(const [x0,z0,x1,z1,width=.048] of lines){
    const length=Math.hypot(x1-x0,z1-z0);
    if(length<.001)continue;
    const ux=(z1-z0)/length*width*.5,uz=(x0-x1)/length*width*.5;
    const count=Math.max(1,Math.ceil(length/.76));
    for(let i=0;i<=count;i++){
      const x=x0+(x1-x0)*i/count,z=z0+(z1-z0)*i/count;
      const a=coords.length/3;
      coords.push(x+ux,ground(x+ux,z+uz)+.048,z+uz,x-ux,ground(x-ux,z-uz)+.048,z-uz);
      if(i)indices.push(a-2,a,a+1,a-2,a+1,a-1);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  const mat=paint(color).clone();mat.side=THREE.DoubleSide;
  const mesh=new THREE.Mesh(geometry,mat);mesh.receiveShadow=true;parent.add(mesh);
}
function boxMarks({x,z,w,d},width=.062) {
  return [[x-w/2,z-d/2,x+w/2,z-d/2,width],[x+w/2,z-d/2,x+w/2,z+d/2,width],[x+w/2,z+d/2,x-w/2,z+d/2,width],[x-w/2,z+d/2,x-w/2,z-d/2,width]];
}
function arc(x,z,r,start,end,width=.049) {
  const lines=[];
  for(let i=0;i<24;i++){
    const a=start+(end-start)*i/24,b=start+(end-start)*(i+1)/24;
    lines.push([x+Math.cos(a)*r,z+Math.sin(a)*r,x+Math.cos(b)*r,z+Math.sin(b)*r,width]);
  }
  return lines;
}
function group(parent,x=0,y=0,z=0) {
  const form=new THREE.Group();form.position.set(x,y,z);parent.add(form);return form;
}
function cable(parent,paths,color,opacity) {
  const coords=paths.flatMap(([a,b])=>[...a,...b]);
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
  const wires=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color,transparent:opacity<1,opacity}));
  parent.add(wires);
}
function soccerGoal(parent,ground,x,z,side,solid){
  const y=ground(x,z),post=group(parent,x,y,z);
  const depth=.75*side;
  const height=1.19;
  for(const k of [-1,1]){
    block(post,'#e5dabc',0,height*.5,k*1.13,.075,height,.079);
    block(post,'#9d9f8e',depth,.4,k*1.13,.05,.86,.054);
  }
  block(post,CREAM,0,height,0,.080,.076,2.37);
  block(post,'#bcb29b',depth*.52,.81,0,.055,.055,2.31);
  const net=[];
  for(let i=0;i<=13;i++){
    const r=-1.10+i*2.20/13;
    net.push([[0,height-.035,r],[depth*.92,.084,r]]);
  }
  for(let j=0;j<=7;j++){
    const f=j/7;
    net.push([[depth*.92*f,height-.039-f*(height-.12),-1.105],[depth*.92*f,height-.039-f*(height-.12),1.105]]);
  }
  for(const s of [-1,1]){
    for(let i=1;i<6;i++){
      const f=i/6;
      net.push([[0,f*height,s*1.13],[depth*f*.71,.12+f*.68,s*1.13]]);
    }
  }
  cable(post,net,'#929b87',.65);
  solid(x,z-1.13,.057,.06);
  solid(x,z+1.13,.057,.06);
  solid(x+depth*.87,z,.065,1.10);
  solid(x+depth*.48,z-1.13,.35,.048);
  solid(x+depth*.48,z+1.13,.35,.048);
}
function football(parent,ground,solid){
  const {x,z,w,d}=FIELD;
  groundSurface(parent,[x,z],ground,w+.21,d+.26,'#879e75');
  strokes(parent,ground,[...boxMarks(FIELD),[x,z-d/2,x,z+d/2],...arc(x,z,1.1,0,Math.PI*2),
    ...boxMarks({x:x-w/2+.71,z,w:1.42,d:3.7}),...boxMarks({x:x+w/2-.71,z,w:1.42,d:3.7})]);
  for(const side of [-1,1])soccerGoal(parent,ground,x+side*w*.5,z,side,solid);
}
function courtNet(parent,ground,solid) {
  const {x,z,w,d}=TENNIS;
  groundSurface(parent,[x,z],ground,w+.25,d+.27,'#83a29a');
  strokes(parent,ground,[...boxMarks(TENNIS),...boxMarks({x,z,w:w-1.04,d:d-.73}),[x,z-2.19,x,z+2.19],[x-w/2+.5,z-2.19,x+w/2-.5,z-2.19],[x-w/2+.5,z+2.19,x+w/2-.5,z+2.19]],'#e3dec2');
  const net=[];
  for(let i=0;i<=39;i++){
    const f=i/39;
    const px=x+(f-.5)*(w-.17);
    const top=.692-.092*Math.sin(f*Math.PI);
    const y=ground(px,z);
    net.push([[px,y+.07,z],[px,y+top,z]]);
    if(i<39)for(let row=0;row<6;row++){
      const next=px+(w-.17)/39;
      const h=.075+row*.104;
      net.push([[px,y+h,z],[next,ground(next,z)+h,z]]);
    }
  }
  for(const sign of [-1,1]){
    const px=x+sign*(w*.503);
    const py=ground(px,z);
    block(parent,'#64746e',px,py+.401,z,.091,.81,.091);
    item(parent,SPHERE,'#dac79a',px,py+.829,z,.081,.069,.081);
    solid(px,z,.093,.087);
  }
  for(let i=0;i<10;i++){
    const u=(i+.5)/10;
    const px=x+(u-.5)*w;
    block(parent,'#e3d7b3',px,ground(px,z)+.698-.087*Math.sin(u*Math.PI),z,w/10+.003,.043,.047);
  }
  cable(parent,net,'#667c77',.68);
  solid(x,z,w*.486,.047);
}
function hoop(parent,ground,solid) {
  const {x,z,w,d}=BASKET;
  groundSurface(parent,[x,z],ground,w+.23,d+.24,'#b99b7d');
  strokes(parent,ground,[...boxMarks(BASKET),...boxMarks({x,z:z+.99,w:1.97,d:2.10}),...arc(x,z+.65,1.59,Math.PI,Math.PI*2,.063)],'#ede0bb');
  const outZ=z+d*.5+.21;
  const y=ground(x,outZ);
  const stand=group(parent,x,y,outZ);
  block(stand,'#7d877a',0,.12,0,.55,.243,.45);
  block(stand,'#837862',0,1.038,0,.143,2.07,.137);
  block(stand,'#887c69',0,1.96,-.245,.115,.114,.56).rotation.x=-.11;
  block(stand,'#927e6a',0,2.145,-.472,1.20,.645,.12);
  block(stand,'#d1bf9c',0,2.144,-.543,1.106,.559,.065);
  for(const side of [-1,1])block(stand,'#97846d',side*.22,2.13,-.581,.039,.283,.028);
  block(stand,'#97846d',0,2.25,-.581,.449,.032,.025);
  const rim=item(stand,new THREE.TorusGeometry(.224,.029,7,24),'#b47c61',0,1.958,-.772,1,1,1);
  rim.rotation.x=-Math.PI/2;
  const strands=[];
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,b=a+.134;
    strands.push([[Math.cos(a)*.207,1.939,-.772+Math.sin(a)*.207],[Math.cos(b)*.127,1.731,-.772+Math.sin(b)*.127]]);
  }
  cable(stand,strands,'#dcd1b6',.85);
  solid(x,outZ,.29,.24);
  return {x,z:outZ-.773,y:y+1.96};
}
function signFace(parent,label,x,y,z,w,h) {
  const canvas=document.createElement('canvas');
  canvas.width=640;canvas.height=168;
  const context=canvas.getContext('2d');
  context.fillStyle='#425e54';context.fillRect(0,0,640,168);
  context.strokeStyle='#b8a880';context.lineWidth=7;context.strokeRect(13,13,614,142);
  context.textAlign='center';context.textBaseline='middle';context.fillStyle='#ebdcbc';
  context.font='600 77px Georgia, serif';
  context.fillText(label,320,89,557);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map,roughness:.92}));
  face.position.set(x,y,z);
  parent.add(face);
}

function speakerStack(deck,x,z,rise) {
  block(deck,'#485450',x,rise+.40,z,1.03,.8,.83);
  block(deck,'#343f3d',x,rise+1.05,z,.87,.62,.72);
  for(const [offset,radius,width] of [[.42,.276,.95],[1.01,.176,.80],[1.26,.068,.80]]){
    const centerZ=z+(offset<.8?.422:.366);
    const face=block(deck,'#66716a',x,rise+offset,centerZ,width,.18+radius*1.46,.045);
    face.receiveShadow=false;
    const rim=item(deck,CYLINDER,'#384747',x,rise+offset,centerZ+.033,radius,.043,radius);
    rim.rotation.x=Math.PI/2;
    item(deck,SPHERE,'#5a6d65',x,rise+offset,centerZ+.058,radius*.42,radius*.42,.026);
  }
}

function stage(parent,props,ground,solid) {
  const {x,z,w,d,rise,steps,stepRun,stairsWidth}=STAGE;
  const halfW=w/2,halfD=d/2;
  const y=ground(x,z);
  const deck=group(parent,x,y,z);
  deck.name='Outdoor Stage';
  const lumber=[part(props.wood,'#755f50',[0,(rise-.14-.04)/2,0],[w,rise+.14-.04,d])];
  const colors=['#b99472','#c2a580','#bb9b75','#c8ad86'];
  const planks=27;
  for(let i=0;i<planks;i++){
    const px=(i+.5)*w/planks-halfW;
    lumber.push(part(props.wood,colors[i%colors.length],[px,rise-.053,0],[w/planks-.018,.106,d-.055]));
  }
  for(let i=0;i<steps;i++){
    const height=rise*(steps-i)/(steps+1);
    const pz=halfD+stepRun*(i+.5);
    lumber.push(part(props.wood,'#9a7f66',[0,(height-.06-.018)/2,pz],[stairsWidth,height+.06-.018,stepRun+.014]));
    lumber.push(part(props.wood,'#c1a37b',[0,height-.027,pz],[stairsWidth,.054,stepRun+.012]));
  }

  const lightZ=-1.82, lightX=halfW-.38;
  for(const side of [-1,1]){
    const px=side*lightX;
    lumber.push(part(props.wood,'#536b67',[px,1.84,lightZ],[.18,3.45,.18]));
    block(deck,'#857961',px,rise+.055,lightZ,.48,.11,.48);
    block(deck,'#617167',px,3.47,lightZ,.29,.16,.29);
    const speakerX=side*(halfW-.72), speakerZ=1.12;
    speakerStack(deck,speakerX,speakerZ,rise);
    solid(x+speakerX,z+speakerZ,.53,.43);
  }
  lumber.push(part(props.wood,'#687c70',[0,3.40,lightZ],[lightX*2,.154,.156]));
  for(const px of [-3.79,-1.9,1.9,3.79]){
    const lamp=item(deck,CYLINDER,'#5a655c',px,3.22,lightZ+.12,.143,.29,.143);
    lamp.rotation.x=1.13;
    const lens=item(deck,CYLINDER,new THREE.MeshStandardMaterial({
      color:'#dfc58b',emissive:'#7c592e',emissiveIntensity:.36,roughness:.7,
    }),px,3.152,lightZ+.254,.121,.026,.121);
    lens.rotation.x=1.13;
  }
  props.add(deck,lumber);
  block(deck,'#746550',0,3.09,lightZ,2.32,.61,.125);
  signFace(deck,'Outdoor Stage',0,3.09,lightZ+.072,2.22,.55);
  const cords=[], pennants=[], tones=[];
  for(const side of [-1,1]){
    const point=t=>[side*(1.22+(lightX-1.22)*t),3.05-.37*Math.sin(t*Math.PI),lightZ+.015];
    for(let i=0;i<10;i++){
      const a=point(i/10),b=point((i+1)/10);
      cords.push([a,b]);
      if(i%2===0){
        pennants.push(...point(i/10+.015),...b,(a[0]+b[0])*.5,(a[1]+b[1])*.5-.19,b[2]);
        scratch.set(['#b8796c','#869f87','#cbab6d','#8c9fb0'][(i/2)%4]);
        for(let j=0;j<3;j++)tones.push(scratch.r,scratch.g,scratch.b);
      }
    }
  }
  cable(deck,cords,'#655e50',1);
  const flagGeometry=new THREE.BufferGeometry();
  flagGeometry.setAttribute('position',new THREE.Float32BufferAttribute(pennants,3));
  flagGeometry.setAttribute('color',new THREE.Float32BufferAttribute(tones,3));
  flagGeometry.computeVertexNormals();
  deck.add(new THREE.Mesh(flagGeometry,new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.9,vertexColors:true})));
  for(const px of [-1.20,1.20]){
    const pz=-.43;
    block(deck,'#69594e',px,rise+.036,pz,.279,.072,.227);
    block(deck,'#6d6d60',px,rise+.56,pz,.047,1.07,.052);
    item(deck,SPHERE,'#4a5550',px,rise+1.102,pz+.026,.082,.077,.13);
    solid(x+px,z+pz,.142,.124);
  }
  const deskX=2.68,deskZ=-1.05;
  block(deck,'#88725c',deskX,rise+.41,deskZ,.91,.79,.63);
  block(deck,'#56635b',deskX,rise+.829,deskZ,.86,.10,.63);
  for(const dx of [-.23,-.12,0,.12,.23]) {
    block(deck,'#d0b78a',deskX+dx,rise+.888,deskZ+.02,.029,.023,.16);
  }
  solid(x+deskX,z+deskZ,.466,.327);
  solid(x,z-halfD,w/2,.065);
  for(const side of [-1,1]){
    solid(x+side*halfW,z,.065,d/2);
    solid(x+side*(halfW+stairsWidth/2)/2,z+halfD,(halfW-stairsWidth/2)/2,.065);
  }
}

export function sportsWalkHeight(x,z,land) {
  const dx=Math.abs(x-STAGE.x),dz=z-STAGE.z;
  const front=STAGE.d/2,base=sportsDeckHeight(STAGE.x,STAGE.z);
  if(dx>STAGE.w/2||dz < -front)return land;
  if(dz<=front)return Math.max(land,base+STAGE.rise);
  if(dx>=STAGE.stairsWidth/2)return land;
  const step=Math.floor((dz-front)/STAGE.stepRun);
  if(step>=STAGE.steps)return land;
  return Math.max(land,base+STAGE.rise*(STAGE.steps-step)/(STAGE.steps+1));
}

function stageLawn(parent,props,ground,solid) {
  groundSurface(parent,[STAGE.x,-101.25],ground,10.5,5.5,'#a2af83');
  const lumber=[];
  for(const px of [STAGE.x-3.52,STAGE.x+3.52]){
    for(const pz of [-100.17,-98.97]){
      const y=ground(px,pz);
      for(const dx of [-.92,.92]){
        lumber.push(part(props.wood,'#846c55',[px+dx,y+.19,pz],[.146,.40,.37]));
      }
      lumber.push(part(props.wood,'#a98d6e',[px,y+.425,pz],[2.47,.13,.43]));
      solid(px,pz,1.245,.224);
    }
  }
  props.add(parent,lumber);
}

function wayfinding(parent,props,ground,solid) {
  const signs=[
    [-33.15,-69.72,-.12,'Sports Fields ↗'],
    [-54.55,-86.05,-.47,'Outdoor Stage ↗'],
    [-27.5,-89.9,-.13,'Sports Fields'],
  ];
  for(const [x,z,yaw,label] of signs){
    const sign=group(parent,x,ground(x,z),z);
    sign.rotation.y=yaw;
    props.add(sign,[
      part(props.wood,'#866f58',[-.54,.64,0],[.12,1.38,.14]),
      part(props.wood,'#866f58',[.54,.64,0],[.12,1.38,.14]),
      part(props.wood,'#a98c67',[0,1.14,.05],[1.92,.54,.15]),
    ]);
    signFace(sign,label,0,1.14,.132,1.80,.451);
    solid(x,z,.97,.13,yaw);
  }
}

function ballMesh(parent,color,checkered=false,size=BALL_SIZE) {
  const geometry=new THREE.IcosahedronGeometry(size,1);
  if(!checkered)return item(parent,geometry,color,0,0,0,1,1,1);
  const position=geometry.attributes.position;
  const shades=[];
  for(let i=0;i<position.count;i+=3){
    scratch.set(i%21===0||i%27===0?'#6d6e66':'#eae1c6');
    for(let j=0;j<3;j++)shades.push(scratch.r,scratch.g,scratch.b);
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(shades,3));
  return item(parent,geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85}),0,0,0,1,1,1);
}

function racket(parent) {
  const model=group(parent,.232,1.016,.098);
  const loop=item(model,new THREE.TorusGeometry(.094,.015,6,18),'#a58368',0,.19,0,.88,1.22,.92);
  loop.rotation.z=.12;
  block(model,'#796e5c',0,.043,0,.031,.19,.031).rotation.z=.09;
  cable(model,Array.from({length:5},(_,i)=>{const t=(i-2)*.029;return [[t,.087,0],[t,.286,0]];}),'#daceb1',.85);
  return model;
}

export function buildSports({scene,props,ground,solid}) {
  const park=group(scene);park.name='North of Pinecrest Mountain · Sports Fields';
  football(park,ground,solid);
  courtNet(park,ground,solid);
  const basket=hoop(park,ground,solid);
  stageLawn(park,props,ground,solid);
  stage(park,props,ground,solid);
  wayfinding(park,props,ground,solid);
  const actors=[
    [FIELD.x-3.95,FIELD.z-.67,2,'soccer'],[FIELD.x+3.17,FIELD.z+1.32,3,'soccer'],
    [TENNIS.x-.67,TENNIS.z-2.33,4,'tennis'],[BASKET.x+.69,BASKET.z-1.54,1,'basket'],
    [FIELD.x,FIELD.z+6.6,5,'runner'],
  ];
  const people=actors.map(([x,z,index,name])=>{
    const actor=createVisitor(index);
    actor.root.position.set(x,ground(x,z),z);
    park.add(actor.root);
    return {...actor,x,z,originX:x,originZ:z,kind:name,radius:.235,accessory:name==='tennis'?racket(actor.root):null};
  });
  const footballModel=ballMesh(park,'#e1d3b2',true);
  const basketBall=ballMesh(park,'#bd845f',false,.145);
  footballModel.position.set(people[0].x+.253,ground(people[0].x+.253,people[0].z)+.144,people[0].z);
  basketBall.position.set(people[3].x+.34,ground(people[3].x+.34,people[3].z+.22)+.79,people[3].z+.22);
  const blockers=()=>people.map(({x,z,radius})=>({x,z,radius}));
  const between=THREE.MathUtils.lerp;
  const ease=(x)=>x*x*(3-2*x);
  const clamp=(x)=>Math.max(0,Math.min(1,x));
  function update({dt,time,x,z}) {
    if(Math.hypot(x-Sports.x,z-Sports.z)>58)return;
    for(const [i,actor] of people.entries()){
      const {originX,originZ,kind}=actor;
      const t=time*.74;
      let px=originX,pz=originZ;
      if(kind==='soccer'){
        px+=Math.sin(t+i*2.1)*1.22;
        pz+=Math.cos(t*.76+i*1.8)*1.04;
      } else if(kind==='tennis') px+=Math.sin(t*2)*1.26;
      else if(kind==='basket') px+=Math.cos(t*.54)*.333;
      else {px+=Math.sin(t*.53)*5.1;pz+=.33*Math.cos(t*.53);}
      const dx=px-actor.x,dz=pz-actor.z,distance=Math.hypot(dx,dz);
      const portion=Math.min(1,dt*(kind==='soccer'?2.23:1.73)/Math.max(.005,distance));
      const nextX=actor.x+dx*portion,nextZ=actor.z+dz*portion;
      const space=Math.hypot(nextX-x,nextZ-z);
      const stride=space>.53 ? Math.hypot(nextX-actor.x,nextZ-actor.z) : 0;
      if(stride>.0005){actor.x=nextX;actor.z=nextZ;}
      actor.root.position.set(actor.x,ground(actor.x,actor.z),actor.z);
      if(stride>.002){
        const next=Math.atan2(dx,dz)-actor.root.rotation.y;
        actor.root.rotation.y+=Math.atan2(Math.sin(next),Math.cos(next))*Math.min(1,dt*8.3);
      }
      if(actor.accessory)actor.accessory.rotation.z=.62+.83*Math.sin(time*2.32);
      const run=kind==='soccer'||kind==='runner';
      const effort=Math.min(1,stride/(Math.max(.004,dt)*1.15));
      actor.animate({idle:1-effort,walk:run?0:effort,run:run?effort:0,time,dt,sailing:false});
    }
    const phase=(time/3.65)%2;
    const kicker=Math.floor(phase),other=1-kicker;
    const k=phase%1;
    const from=people[kicker],to=people[other];
    const flight=ease(clamp((k-.36)/.64));
    const bx=between(from.x,to.x,flight)+(other-kicker)*.253;
    const bz=between(from.z,to.z,flight)+Math.sin(time*2.1)*.16;
    footballModel.position.set(bx,ground(bx,bz)+.144+Math.sin(flight*Math.PI)*.388,bz);
    footballModel.rotation.set(time*2.5,0,time*-2.8);
    const shot=(time%4.84)/4.84;
    const carrier=people[3];
    if(shot<.45){
      const fall=.225+.91*Math.abs(Math.sin(time*5.15));
      basketBall.position.set(carrier.x+.34,ground(carrier.x,carrier.z)+fall,carrier.z+.22);
    }else{
      const p=clamp((shot-.45)/.55);
      const targetX=between(carrier.x+.28,basket.x-.017,p);
      const targetZ=between(carrier.z+.22,basket.z+.18,p);
      const targetY=between(ground(carrier.x,carrier.z)+1.24,basket.y-.165,p)+Math.sin(p*Math.PI)*1.06;
      basketBall.position.set(targetX,targetY,targetZ);
    }
    basketBall.rotation.y=time*5.4;
  }
  return {update,blockers};
}
