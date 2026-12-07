import * as THREE from './assets/three.module.js';
import { pastureOutline } from './orchard.js';
import { createVisitor, createSailor } from './people.js';
import { part } from './props.js';
import { mountainRoute, westRanchRoad } from './terrain-works.js';

export const coopYard = { x0:-54,x1:-43,z0:-67,z1:-56.8,gateX:-45.7,gateHalf:1.25 };
export const inCoop = (x,z) => x > coopYard.x0 && x < coopYard.x1 && z > coopYard.z0 && z < coopYard.z1;
const coopHut = { x:-50.25,z:-64.65 };
const hobbyEntrance = { id:'hobbies-island',type:'hobbies',name:'Hobby Workshop',action:'Enter the Hobby Workshop',x:-7.15,z:-.40,radius:2.65 };
export const highlandPoints = [
  { id:'ridge-chestnut',type:'forage',item:'chestnut',amount:2,name:'Ridge Chestnuts',x:-37.8,z:-65.4,radius:2.65 },
  { id:'ridge-pine-mushroom',type:'forage',item:'pineMushroom',amount:2,name:'Pinecrest Matsutake',x:-49.6,z:-79.6,radius:2.65 },
  { id:'ridge-berry',type:'forage',item:'berry',amount:2,name:'Hillside Wild Berries',x:-53.8,z:-76.6,radius:2.65 },
  { id:'fish-lake',type:'fish',mode:'shore',item:'trout',name:'Stillwater Lake Fishing Spot',action:'Fish at the lake',x:-23.8,z:-34.4,floatX:-23.30,floatZ:-36.62,waterY:1.11,radius:3.15 },
  { id:'npc-sailor',type:'npc',name:'Qiuwu the Sailor',x:16.68,z:5.37,radius:3.25,dialog:[
    'The tide has just dropped below the pilings, and it is still choppy past the dock. When you set out, head east and give the bridge pilings plenty of room.',
    'There are three buoys offshore. The closest is east of the harbor, Pine Bay is tucked away to the north, and you can find the tide buoy by following the southern sandbar.',
    'If you just want to listen to the water today, have a seat by Stillwater Lake. You can cast right from the shore.',
  ] },
  hobbyEntrance,
  { id:'ranch-herder',type:'ranch',name:'Ahe the Shepherd',action:'Talk to the shepherd',x:-59.1,z:-65.25,radius:3.25,dialog:[
    'The sheep know the way. Start in the meadow, take them to the stone trough, then lead them back to the north pen. Walk slowly and they will follow.',
    'Did you find anything up on the mountain? I have a little cheese to trade. We can sit and chat too.',
  ] },
  { id:'coop-keeper',type:'coop',name:'Shanshan the Coop Keeper',action:'Talk to Shanshan',x:-44.6,z:-59,radius:3.25,dialog:[
    'Both nests are in the yard. Tell me if you want to collect eggs, then reach in slowly.',
    'The hens run around the yard. Bring any you catch to me and we can settle up before you take one home.',
  ] },
  { id:'pasture-nest',type:'forage',coop:true,item:'egg',amount:2,name:'West Nest',action:'Collect eggs from the west nest',x:-51.5,z:-62.95,radius:2.55 },
  { id:'pasture-nest-2',type:'forage',coop:true,item:'egg',amount:2,name:'East Nest',action:'Collect eggs from the east nest',x:-47.6,z:-62.95,radius:2.55 },
  { id:'hen-white',type:'chicken',name:'White Hen',action:'Catch the hen',item:'poultry',amount:1,x:-51.45,z:-59.55,radius:1.68 },
  { id:'hen-russet',type:'chicken',name:'Russet Hen',action:'Catch the hen',item:'poultry',amount:1,x:-48.61,z:-59.57,radius:1.68 },
  { id:'hen-speckled',type:'chicken',name:'Speckled Hen',action:'Catch the hen',item:'poultry',amount:1,x:-45.16,z:-62.32,radius:1.68 },
  { id:'herd-meadow',type:'herd',name:'Sunny Meadow',action:'Lead the flock to the meadow',x:-65.4,z:-66.7,radius:2.50 },
  { id:'herd-creek',type:'herd',name:'Stone Trough',action:'Lead the flock to the trough',x:-68.8,z:-71.6,radius:2.50 },
  { id:'herd-fold',type:'herd',name:'North Sheep Pen',action:'Lead the flock back to the pen',x:-64.2,z:-74,radius:2.50 },
];

export const highlandPaths = [mountainRoute,westRanchRoad];

export const hobbyPath = {
  color:'#d8bea0',width:1.22,
  points:[[hobbyEntrance.x,2.65],[hobbyEntrance.x,1.13],[hobbyEntrance.x,hobbyEntrance.z],[hobbyEntrance.x,hobbyEntrance.z-.38]],
};

const boxGeo=new THREE.BoxGeometry(1,1,1);
const curveGeo=new THREE.SphereGeometry(1,15,10);
const clusterGeo=new THREE.IcosahedronGeometry(1,1);
const eyeGeo=new THREE.SphereGeometry(1,9,7);
const beakGeo=new THREE.ConeGeometry(1,1,7);
const materialLibrary=new Map();
function paint(value) {
  if(!materialLibrary.has(value)) {
    const material=new THREE.MeshStandardMaterial({color:value,roughness:.87});
    material.userData.paintSurface='sculpted';
    materialLibrary.set(value,material);
  }
  return materialLibrary.get(value);
}
function add(parent,color,geometry,x,y,z,width,height,length) {
  const mesh=new THREE.Mesh(geometry,paint(color));
  mesh.position.set(x,y,z);
  mesh.scale.set(width,height,length);
  mesh.castShadow=true;
  mesh.receiveShadow=true;
  parent.add(mesh);
  return mesh;
}
function group(parent,x=0,y=0,z=0) {
  const model=new THREE.Group();
  model.position.set(x,y,z);
  parent.add(model);
  return model;
}
const sphere=(parent,color,x,y,z,w,h,d)=>add(parent,color,curveGeo,x,y,z,w,h,d);
const block=(parent,color,x,y,z,w,h,d)=>add(parent,color,boxGeo,x,y,z,w,h,d);

function createHen(scene,i) {
  const tones=[['#e1d4bb','#b9b397','#d3c8ad'],['#ba8864','#a06651','#d5a785'],['#999b91','#676e6b','#c7bfa9']][i];
  const root=group(scene);
  const body=group(root);
  sphere(body,tones[0],0,.29,-.015,.267,.253,.337);
  sphere(body,tones[2],0,.345,.13,.209,.223,.262).rotation.x=.23;
  const head=group(body,0,.444,.172);
  sphere(head,tones[0],0,.071,.054,.119,.177,.11).rotation.x=.28;
  sphere(head,tones[2],0,.154,.099,.105,.099,.108);
  for(let n=0;n<4;n++) sphere(head,n%2?'#bc6a64':'#a95558',0,.236+Math.sin(n*1.04)*.027,.04+n*.032,.031,.044,.036).rotation.x=.14;
  sphere(head,'#b56a64',.023,.097,.166,.027,.044,.022);
  sphere(head,'#bb6b66',-.026,.096,.164,.028,.043,.024);
  const beak=add(head,'#d9aa6a',beakGeo,0,.144,.203,.038,.079,.03);
  beak.rotation.x=Math.PI/2;
  for(const side of [-1,1]) {
    add(head,'#493a35',eyeGeo,side*.083,.173,.144,.021,.022,.019);
    add(head,'#ead8ad',eyeGeo,side*.093,.183,.153,.006,.008,.004);
    const wing=sphere(body,tones[1],side*.224,.313,-.01,.073,.152,.252);
    wing.rotation.x=-.16;
    wing.rotation.z=side*.16;
    for(let j=0;j<5;j++) {
      const speck=sphere(body,(i===2 && j%2?'#e1d6b9':tones[(j+2)%3]),side*(.272-j*.009),.324+(j%3)*.037,-.12+(j%2)*.095,.010,.024,.058);
      speck.rotation.x=.22+j*.053;
    }
  }
  for(let j=0;j<5;j++) {
    const plume=sphere(body,tones[j%3],(j-2)*.055,.399+Math.sin(j*.74)*.05,-.302,.041,.206,.056);
    plume.rotation.x=-.60-j*.033;
    plume.rotation.z=(j-2)*.14;
  }
  const legs=[];
  for(const side of [-1,1]) {
    const pivot=group(root,side*.11,.19,.044);
    block(pivot,'#b89063',0,-.089,0,.026,.16,.028);
    for(let j=0;j<3;j++) block(pivot,'#c49b67',(j-1)*.022,-.173,.045,.019,.018,.112).rotation.y=(j-1)*.33;
    legs.push(pivot);
  }
  return {root,animate(time,pace){
    const pulse=Math.sin(time*9.7+i*1.6);
    const peck=Math.max(0,Math.sin(time*1.55+i*2.2)-.53)*1.6;
    body.position.y=.021*Math.abs(pulse)*pace;
    body.rotation.z=.033*pulse*pace;
    head.rotation.x=.075+peck*(1-pace)*.95;
    for(const [j,leg] of legs.entries()) leg.rotation.x=(j===0?1:-1)*pulse*.58*pace;
  }};
}

function createEwe(scene,i) {
  const root=group(scene);
  const body=group(root);
  const ivory=['#dad0b9','#cbbfac','#e1d5bb'][i%3];
  sphere(body,'#bcb09b',0,.47,-.015,.336,.302,.584);
  for(let j=0;j<19;j++) {
    const angle=j*2.399;
    const z=-.47+(j%7)*.146;
    const x=Math.sin(angle)*(.22+.05*Math.cos(z*3));
    const y=.54+Math.cos(angle)*.18;
    add(body,j%3===0?'#c7baa3':ivory,clusterGeo,x,y,z,.147,.154,.18).rotation.y=j*.63;
  }
  const head=group(body,0,.54,.517);
  sphere(head,'#756b62',0,0,.064,.116,.131,.158);
  sphere(head,'#9d8b7b',0,-.055,.152,.09,.075,.093);
  add(head,ivory,clusterGeo,0,.101,.009,.119,.091,.092);
  for(const side of [-1,1]) {
    sphere(head,'#8f7d6d',side*.111,.058,.037,.090,.038,.046).rotation.z=side*-.31;
    add(head,'#483f3b',eyeGeo,side*.088,.018,.126,.017,.019,.017);
  }
  const legs=[];
  for(const x of [-.144,.144]) for(const z of [-.355,.35]) {
    const leg=group(root,x,.31,z);
    block(leg,'#927f6d',0,-.133,0,.052,.266,.058);
    block(leg,'#5c544d',0,-.282,.016,.064,.054,.084);
    legs.push(leg);
  }
  return {root,animate(time,pace){
    const swing=Math.sin(time*6.9+i*1.8);
    body.position.y=.025*Math.abs(swing)*pace;
    head.rotation.x=.102+Math.max(0,Math.sin(time*.84+i*.9)-.0)*(1-pace)*.91;
    for(const [j,leg] of legs.entries()) leg.rotation.x=(j===0||j===3?1:-1)*swing*.37*pace;
  }};
}

function makeBoard(scene,props,ground,x,z,title,subtitle) {
  const base=group(scene,x,ground(x,z),z);
  const parts=[part(props.wood,'#8e735c',[-.57,.69,0],[.087,1.46,.094]),part(props.wood,'#8e735c',[.57,.69,0],[.087,1.46,.094]),
    part(props.wood,'#766255',[0,1.25,0],[1.62,.64,.145]),part(props.wood,'#bda580',[0,1.25,.075],[1.56,.58,.08]),part(props.wood,'#8c7460',[0,1.598,0],[1.69,.11,.251])];
  props.add(base,parts);
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=180;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#d8bf91';ctx.fillRect(0,0,512,180);
  ctx.strokeStyle='#866b54';ctx.lineWidth=7;ctx.strokeRect(15,15,482,150);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#4b4b3d';
  ctx.font='bold 65px Georgia, serif';ctx.fillText(title,256,71,428);
  ctx.font='500 25px Georgia, serif';ctx.fillText(subtitle,256,131,428);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(1.48,.521),new THREE.MeshStandardMaterial({map,roughness:.86}));
  face.position.set(0,1.25,.118);base.add(face);
  return base;
}

export function buildHobbyWorkshop({scene,props,ground,house,solid}) {
  const {x,z,name}=hobbyEntrance;
  house(x,z-2.43,{w:4.25,d:2.58,h:2.43,wall:'#c5a58c',roof:'#507976',trim:'#ecce9e',
    door:'#547b6f',shutter:'#678a7c',role:'hobbies',arch:true});
  const signX=x-1.65,signZ=z+.63,yaw=.56;
  makeBoard(scene,props,ground,signX,signZ,name,'Workshop entrance ↗').rotation.y=yaw;
  solid(signX,signZ,.79,.091,yaw);
}

function buildFence(scene,props,ground,solid,segments,tall=false) {
  const parts=[];
  const posts=new Set();
  const beamColors=tall?['#997b61','#ad9273','#9f886a']:['#ab9073','#b7a07e','#a68c6f'];
  const railHeights=tall?[.29,.64,.95]:[.28,.57];
  const postHeight=tall?1.23:.78;
  for(const [x0,z0,x1,z1] of segments) {
    const length=Math.hypot(x1-x0,z1-z0);
    const count=Math.max(1,Math.ceil(length/(tall?1.57:1.38)));
    const angle=Math.atan2(z0-z1,x1-x0);
    const stride=length/count;
    const endX=Math.cos(angle)*stride*.5,endZ=-Math.sin(angle)*stride*.5;
    for(let i=0;i<count;i++) {
      const t=(i+.5)/count;
      const x=THREE.MathUtils.lerp(x0,x1,t),z=THREE.MathUtils.lerp(z0,z1,t);
      const fromY=ground(x-endX,z-endZ),toY=ground(x+endX,z+endZ);
      const slope=Math.atan2(toY-fromY,stride);
      const railLength=Math.hypot(stride,toY-fromY)+.03;
      for(const [j,h] of railHeights.entries()) {
        parts.push(part(props.wood,beamColors[(i+j)%3],[x,(fromY+toY)*.5+h,z],
          [railLength,tall?.092:.074,tall?.081:.064],[0,angle,slope]));
      }
      for(const dir of i===count-1?[-1,1]:[-1]) {
        const xx=x+dir*endX,zz=z+dir*endZ,y=dir<0?fromY:toY;
        const key=xx.toFixed(3)+','+zz.toFixed(3);
        if(posts.has(key))continue;
        posts.add(key);
        const width=tall?.156:.125;
        parts.push(part(props.wood,'#81684f',[xx,y+postHeight*.5-.046,zz],[width,postHeight+.094,width],[0,angle,.016]));
        if(tall)parts.push(part(props.wood,'#b09a79',[xx,y+postHeight+.012,zz],[width+.038,.062,width+.036],[0,angle,0]));
      }
      solid(x,z,stride*.51,tall?.105:.079,angle);
    }
  }
  props.add(scene,parts);
}

function coopModel(scene,props,ground,solid) {
  const {x,z}=coopHut;
  const center=group(scene,x,ground(x,z),z);
  const parts=[];
  for(const xx of [-1.17,1.17])for(const zz of [-.685,.685]) {
    const foot=ground(x+xx,z+zz)-center.position.y-.16;
    parts.push(part(props.wood,'#80614e',[xx,(foot+.68)*.5,zz],[.13,.68-foot,.145]));
  }
  parts.push(part(props.wood,'#8d6b54',[0,.57,0],[2.58,.137,1.68]));
  parts.push(part(props.wood,'#af7d60',[0,1.07,0],[2.56,1.01,1.66]));
  for(const side of [-1,1]) {
    for(let i=0;i<13;i++)parts.push(part(props.wood,i%3===1?'#bb8b67':'#ad795d',[-1.179+i*.196,1.095,side*.847],[.181,1.035,.085]));
    for(let i=0;i<8;i++)parts.push(part(props.wood,i%3===1?'#b88665':'#a5745b',[side*1.275,1.095,-.777+i*.222],[.082,1.025,.214]));
    const roofX=side*.722;
    parts.push(part(props.wood,'#687970',[roofX,1.814,0],[1.63,.139,1.92],[0,0,-side*.28]));
    for(let i=0;i<6;i++) parts.push(part(props.wood,['#839485','#718377','#8d9887'][i%3],[roofX,1.892,-.83+i*.333],[1.602,.079,.309],[0,0,-side*.28]));
    parts.push(part(props.wood,'#7f6a55',[side*1.28,1.15,.888],[.124,1.187,.12]));
  }
  parts.push(part(props.wood,'#88725b',[0,2.072,0],[.13,.119,1.993]));
  parts.push(part(props.wood,'#654b42',[-.33,1.008,.915],[.70,.745,.073]));
  parts.push(part(props.wood,'#d3af7b',[-.33,1.412,.953],[.87,.11,.13]));
  parts.push(part(props.wood,'#bc9b70',[-.33,.345,1.34],[.55,.080,1.02],[.48,0,0]));
  for(let i=0;i<6;i++) parts.push(part(props.wood,'#8c6c53',[-.33,.105+i*.081,1.74-i*.164],[.565,.043,.065]));
  parts.push(part(props.wood,'#dbbc8a',[.65,1.213,.93],[.56,.509,.079]));
  parts.push(part(props.wood,'#788477',[.65,1.209,.979],[.411,.383,.025]));
  for(let i=0;i<4;i++)parts.push(part(props.wood,'#b6a581',[.487+i*.107,1.209,.996],[.022,.381,.027]));
  props.add(center,parts);
  solid(x,z,1.35,.92);
  solid(x-.33,z+1.34,.283,.48);
}

function buildFixedNest(scene,props,ground,solid,{x,z}) {
  const nest=group(scene,x,ground(x,z),z);
  const parts=[part(props.wood,'#ac855d',[0,.009,0],[.86,.086,.77]),
    part(props.wood,'#cab37e',[0,.047,0],[.69,.026,.59])];
  for(const side of [-1,1]) {
    parts.push(part(props.wood,'#987456',[side*.396,.091,0],[.079,.154,.765]),
      part(props.wood,'#a88761',[0,.091,side*.353],[.786,.154,.074]));
  }
  props.add(nest,parts);
  solid(x,z,.43,.39);
}

function sheepShelter(scene,props,ground,solid,{x,z,w,d,height}) {
  const shelter=group(scene,x,0,z);
  const posts=[];
  const pitch=-.185;
  const slope=-Math.tan(pitch);
  for(const sx of [-1,1])for(const sz of [-1,1]) {
    const u=sx*w*.5,v=sz*d*.5;
    posts.push({u,v,groundY:ground(x+u,z+v)});
  }
  const baseY=Math.max(ground(x,z),...posts.map(({v,groundY})=>groundY-slope*v))+height;
  const parts=[];
  for(const {u,v,groundY} of posts) {
    // Embed the feet across the terrain mesh's interpolation between vertices.
    const foot=groundY-.23;
    const top=baseY+slope*v+.037;
    parts.push(part(props.wood,'#80664e',[u,(foot+top)*.5,v],[.151,top-foot,.157]));
    parts.push(part(props.stone,'#a39a87',[u,groundY-.060,v],[.242,.29,.24],[0,.28,.08]));
    solid(x+u,z+v,.119,.119);
  }
  for(const side of [-1,1]) {
    const v=side*d*.5;
    parts.push(part(props.wood,'#9a795f',[0,baseY+slope*v-.075,v],[w+.19,.129,.116]));
    parts.push(part(props.wood,'#90775e',[side*w*.5,baseY-.095,0],[.115,.10,d+.13],[pitch,0,0]));
  }
  const roofW=w+.48;
  const roofD=(d+.48)/Math.cos(pitch);
  parts.push(part(props.wood,'#47615a',[0,baseY+.034,0],[roofW,.116,roofD],[pitch,0,0]));
  const columns=Math.ceil(roofW/.32);
  for(let i=0;i<columns;i++) {
    const xx=roofW*((i+.5)/columns-.5);
    parts.push(part(props.wood,['#728677','#819080','#698177'][i%3],[xx,baseY+.104,0],
      [roofW/columns-.013,.055,roofD+.015],[pitch,0,0]));
  }
  const backZ=-d*.5;
  const backY=baseY+slope*backZ;
  for(const drop of [.22,.44,.66]) {
    parts.push(part(props.wood,'#a48669',[0,backY-drop,backZ],[w,.107,.080]));
  }
  solid(x,z+backZ,w*.52,.086);
  props.add(shelter,parts);
}

function pastureShrubs(scene,props,ground,solid) {
  const clumps=[[-80.65,-65.8],[-80.6,-70.7],[-80.7,-77.75],[-79.6,-81.12],[-76.2,-81.21],
    [-73.2,-81.2],[-67.5,-81.28],[-64.72,-81.27],[-62.35,-77.6],[-62.35,-72.9],
    [-79.65,-64.35],[-76.5,-64.21],[-73.4,-64.42],[-70.4,-64.27],[-65.1,-64.37]];
  const parts=[];
  for(const [index,[x,z]] of clumps.entries()) {
    for(let i=0;i<5;i++) {
      const angle=i*2.399+index*.51;
      const offset=(.19+.039*i);
      const u=x+Math.cos(angle)*offset,v=z+Math.sin(angle)*offset*.82;
      const size=.26+.061*((index+i)%3);
      parts.push(part(props.shrub,['#6e815d','#84906a','#919a71'][(index+i)%3],
        [u,ground(u,v)+size*.64,v],[size*1.18,size*.88,size],[.07,angle,.17]));
    }
    solid(x,z,.42,.36,index*.78);
  }
  props.add(scene,parts);
}

export function buildHighlands({scene,props,ground,house,solid,points}) {
  const byId=new Map(points.map(point=>[point.id,point]));
  const ranch=byId.get('ranch-herder');
  house(ranch.x,-69.48,{w:5.35,d:4.38,h:2.57,wall:'#ba9775',roof:'#778882',trim:'#dbbc94',door:'#637c73',shutter:'#aa8f70',arch:true});
  coopModel(scene,props,ground,solid);
  for(const point of points.filter(({coop,item})=>coop&&item==='egg'))buildFixedNest(scene,props,ground,solid,point);
  const {x0,x1,z0,z1,gateX,gateHalf}=coopYard;
  buildFence(scene,props,ground,solid,[[x0,z0,x0,z1],[x0,z0,x1,z0],[x1,z0,x1,z1],
    [x0,z1,gateX-gateHalf,z1],[gateX+gateHalf,z1,x1,z1]]);
  const [[west,north],[east],[,south]]=pastureOutline;
  buildFence(scene,props,ground,solid,[[west,north,west,south],[west,north,east,north],
    [west,south,east,south],[east,north,east,-67.98],[east,-64.94,east,south]],true);
  pastureShrubs(scene,props,ground,solid);
  const trough=group(scene,-70,ground(-70,-71.5),-71.5);
  block(trough,'#8c8979',0,.18,0,1.41,.36,.67);
  block(trough,'#a39c86',0,.32,-.277,1.48,.132,.123);
  block(trough,'#aaa28b',0,.32,.277,1.48,.132,.123);
  block(trough,'#879e97',0,.355,0,1.31,.033,.51);
  for(const side of [-1,1])block(trough,'#9e9a87',side*.711,.32,0,.106,.132,.64);
  solid(-70,-71.5,.755,.336);
  sheepShelter(scene,props,ground,solid,{x:-64.24,z:-76.12,w:1.92,d:.94,height:1.03});
  sheepShelter(scene,props,ground,solid,{x:-78.2,z:-79.6,w:2.25,d:1.28,height:1.30});
  const notices=[[-44.05,-56.25,'Shanshan’s Coop','Walk slowly down the path',.28],[-57.59,-65.16,'Highland Pasture','Come see the sheep',.48]];
  for(const [x,z,title,tag,yaw] of notices) {
    makeBoard(scene,props,ground,x,z,title,tag).rotation.y=yaw;
    solid(x,z,.79,.091,yaw);
  }
  const actors=[];
  for(const [id,variant,heading] of [['npc-sailor',4,-.12],['ranch-herder',3,.25],['coop-keeper',1,-.22]]) {
    const location=byId.get(id);
    const visitor=id==='npc-sailor'?createSailor():createVisitor(variant);
    visitor.root.position.set(location.x,ground(location.x,location.z),location.z);
    visitor.root.rotation.y=heading;
    scene.add(visitor.root);
    actors.push({visitor,location,heading});
  }
  const hens=points.filter(point=>point.type==='chicken').map((point,i)=>{
    const span=[[1.22,1.15], [1.17,1.05], [.78,1.24]];
    const [rx,rz]=span[i];
    return { ...createHen(scene,i),point,cx:point.x,cz:point.z,rx,rz,radius:.235 };
  });
  const sheep=[[-66.18,-66.91],[-67.53,-67.49],[-68.84,-65.67],[-67.9,-69.3],[-77.1,-73.2],[-75.4,-77.3],[-78.9,-68.35]].map(([x,z],i)=>({
    ...createEwe(scene,i),x,z,ox:x,oz:z,radius:.37,tendsWithPlayer:i<4,
  }));
  const targets=points.filter(point=>point.type==='herd').map(point=>{
    const material=new THREE.MeshBasicMaterial({color:'#e8c780',transparent:true,opacity:.73,depthWrite:false,side:THREE.DoubleSide});
    const marker=new THREE.Mesh(new THREE.RingGeometry(.63,.72,30),material);
    marker.rotation.x=-Math.PI/2;
    marker.position.set(point.x,ground(point.x,point.z)+.065,point.z);
    marker.visible=false;
    scene.add(marker);
    return {point,marker};
  });
  const steering=(node,angle,dt,speed=6)=>{
    const turn=angle-node.rotation.y;
    node.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*speed);
  };
  const blockers=()=>[
    ...actors.map(({location})=>({x:location.x,z:location.z,radius:.25})),
    ...hens.filter(hen=>hen.root.visible).map(({point,radius})=>({x:point.x,z:point.z,radius})),
    ...sheep.map(({x,z,radius})=>({x,z,radius})),
  ];
  function update({time,dt,x,z,used,herding}) {
    for(const {visitor,location,heading} of actors) {
      const near=Math.hypot(x-location.x,z-location.z)<6;
      steering(visitor.root,near?Math.atan2(x-location.x,z-location.z):heading,dt,4);
      visitor.animate({idle:1,walk:0,run:0,time,dt,sailing:false});
    }
    for(const [i,hen] of hens.entries()) {
      hen.root.visible=!used?.includes(hen.point.id);
      if(!hen.root.visible)continue;
      const age=time*(.58+i*.068)+i*1.968;
      const tx=hen.cx+Math.sin(age)*hen.rx;
      const tz=hen.cz+Math.sin(age*.83+.62)*hen.rz;
      const dx=tx-hen.point.x,dz=tz-hen.point.z;
      const old=Math.hypot(x-hen.point.x,z-hen.point.z);
      const next=Math.hypot(x-tx,z-tz);
      const speed=(Math.sin(time*1.3+i*1.49)>.54 ? .44 : 1.04)*(old<.95&&next<old ? .45 : 1);
      const ratio=Math.min(1,dt*speed/Math.max(.011,Math.hypot(dx,dz)));
      const mx=dx*ratio,mz=dz*ratio;
      if(old>.47 || Math.hypot(x-hen.point.x-mx,z-hen.point.z-mz)>old){hen.point.x+=mx;hen.point.z+=mz;}
      hen.root.position.set(hen.point.x,ground(hen.point.x,hen.point.z),hen.point.z);
      if(Math.hypot(mx,mz)>.002)steering(hen.root,Math.atan2(mx,mz),dt);
      hen.animate(time,Math.min(1,Math.hypot(mx,mz)/Math.max(.001,dt*.8)));
    }
    const next=byId.get(herding?.nextId);
    for(const [i,ewe] of sheep.entries()) {
      const span=1.14+i*.07;
      const follows=next&&ewe.tendsWithPlayer;
      const aimX=follows?next.x+Math.cos(i*2.4)*span:ewe.ox+Math.sin(time*.19+i)*.75;
      const aimZ=follows?Math.max(-74.60,next.z+Math.sin(i*2.4)*span):ewe.oz+Math.cos(time*.17+i)*.55;
      const dx=aimX-ewe.x,dz=aimZ-ewe.z;
      const ratio=Math.min(1,dt*(follows ? .82 : .28)/Math.max(.001,Math.hypot(dx,dz)));
      const mx=dx*ratio,mz=dz*ratio;
      const current=Math.hypot(x-ewe.x,z-ewe.z);
      if(current>.68 || Math.hypot(x-ewe.x-mx,z-ewe.z-mz)>current){ewe.x+=mx;ewe.z+=mz;}
      if(Math.hypot(mx,mz)>.001)steering(ewe.root,Math.atan2(mx,mz),dt,3.75);
      ewe.root.position.set(ewe.x,ground(ewe.x,ewe.z),ewe.z);
      ewe.animate(time,Math.min(1,Math.hypot(mx,mz)/Math.max(.001,dt*.73)));
    }
    for(const {point,marker} of targets) {
      marker.visible=point===next;
      if(marker.visible)marker.scale.setScalar(1+.10*Math.sin(time*2.2));
    }
  }
  const soundSources=()=>({
    chicken:hens.filter(({root})=>root.visible).map(({point:{x,z}})=>({x,z})),
    sheep:sheep.map(({x,z})=>({x,z})),
  });
  return {update,blockers,soundSources};
}
