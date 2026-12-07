import * as THREE from './assets/three.module.js';
import { part } from './props.js';
import { orchardGrowth } from './orchard-growth.js';

const smooth=(a,b,y)=>THREE.MathUtils.smoothstep(y,a,b);
const TAU=Math.PI*2;
const plots=[
  {id:'apple',label:'Apple Grove',tree:'Apple Tree',signAt:[-78.25,-87.93],x:-77.1,z:-93.0,rx:6.45,rz:5.85,level:5.1,
    colors:['#798f59','#91a36c','#a4a975','#718557'],soil:'#a39367',fruit:['#c8645a','#d38a6c','#b65458'],young:'#88a46e'},
  {id:'cherry',label:'Cherry Grove',tree:'Cherry Tree',signAt:[-67.05,-100.18],x:-68.3,z:-104.4,rx:6.0,rz:5.43,level:6.3,
    colors:['#768666','#8d9572','#9b987d','#80906e'],soil:'#9e8e76',fruit:['#ac556c','#b7647d','#934358'],young:'#97a96d'},
  {id:'lemon',label:'Lemon Grove',tree:'Lemon Tree',signAt:[-91.72,-85.89],x:-91.0,z:-90.4,rx:6.35,rz:5.65,level:3.55,
    colors:['#81996f','#9bab80','#b1ad72','#748b67'],soil:'#ae9871',fruit:['#dcc572','#ead47d','#d9b85d'],young:'#a9af6f'},
];
const Pasture={ left:-81.5,right:-61.5,top:-82,bottom:-63.5 };
export const inPasture=(x,z)=>x>Pasture.left&&x<Pasture.right&&z>Pasture.top&&z<Pasture.bottom;
export const pastureOutline=[[Pasture.left,Pasture.top],[Pasture.right,Pasture.top],[Pasture.right,Pasture.bottom],[Pasture.left,Pasture.bottom]];

function pointInPlot(plot,x,z) {
  return Math.abs(x-plot.x)<plot.rx&&Math.abs(z-plot.z)<plot.rz;
}
export function orchardRegion(x,z) {
  const plot=plots.find(plot=>pointInPlot(plot,x,z));
  if(plot)return plot.label;
  return x>-100&&x<-58.7&&z>-113.5&&z<-82.3 ? 'Orchard' : '';
}
export const orchardZones=plots.map(({id,label,x,z,rx,rz})=>({
  id,item:id,label,center:[x,z],outline:[[x-rx,z-rz],[x+rx,z-rz],[x+rx,z+rz],[x-rx,z+rz]],
}));
const trees=plots.flatMap((plot,variant)=>Array.from({length:9},(_,index)=>{
  const row=Math.floor(index/3);
  const col=index%3;
  const centerFront=row===2&&col===1;
  return {
    id:`orchard-${plot.id}-${row+1}-${col+1}`,
    plot,
    seed:variant*27+index,
    x:plot.x+(col-1)*3.63+(centerFront?0:Math.sin(row*2.6+col)*.17),
    z:plot.z+(row-1)*3.35+(centerFront?0:Math.cos(col*2.24+row)*.12),
  };
}));
export const orchardPoints=trees.map(({id,plot,x,z})=>({
  id,type:'forage',area:'orchard',orchard:true,name:plot.tree,item:plot.id,amount:2,radius:2.18,x,z:z+.78,
}));
export const orchardPaths=[
  {color:'#cbb791',width:1.86,points:[[-54.2,-80.5],[-57.7,-84.8],[-62.7,-87.12],[-65.8,-88.3],[-68.7,-88.0],[-71.83,-86.53],[-75.3,-86.28]]},
  {color:'#cbbc94',width:1.53,points:[[-75.3,-86.28],[-75.28,-89.34],[-75.33,-93.18],[-75.40,-96.52],[-74.49,-98.03],[-72.20,-98.23],[-70.22,-98.53],[-70.15,-99.78],[-70.14,-101.45],[-70.15,-104.7],[-70.1,-108.10]]},
  {color:'#ccb68a',width:1.52,points:[[-75.3,-86.28],[-79.55,-86.42],[-83.7,-85.65],[-87.6,-84.27],[-89.22,-84.12],[-89.15,-87.77],[-89.16,-90.94],[-89.17,-94.25]]},
  {color:'#bcad8b',width:1.38,points:[[-65.4,-66.7],[-66.8,-68.6],[-67.8,-71.0],[-69.3,-74.1],[-70.45,-77.6],[-70.45,-80.0]]},
  {color:'#bfb18e',width:1.49,points:[[-57.7,-84.8],[-61.3,-83.93],[-66.1,-84.15],[-68.0,-86.2],[-68.7,-88.0]]},
  {color:'#bcae8c',width:1.44,points:[[-72.20,-98.23],[-70.7,-97.62],[-66.8,-97.65],[-63.65,-99.03],[-61.15,-103.9],[-61.92,-110.40],[-64.48,-113.33],[-69.8,-117.3],[-75.7,-120.7],[-84.3,-123.4]]},
];

export function outskirtsGround(x,z,previous,oldRadius,newRadius) {
  const transition=smooth(.911,1.19,oldRadius)*smooth(.052,.27,oldRadius-newRadius);
  const shore=1-smooth(.853,1.055,newRadius);
  const base=.29-1.14*smooth(.842,1.07,newRadius);
  const ridge=7.6*Math.exp(-((x+83)**2/344+(z+121)**2/265));
  const summit=10.3*Math.exp(-((x+98)**2/571+(z+133)**2/294));
  const bank=2.4*Math.exp(-((x+90)**2/753+(z+93)**2/866));
  const wave=1.2+.74*Math.sin(x*.118-z*.071)*Math.cos(z*.14+x*.024);
  const target=base+shore*(ridge+summit+bank+wave);
  let blended=THREE.MathUtils.lerp(previous,target,transition);
  const expandedMeadow=Math.hypot((x+76.0)/11.7,(z+72.1)/12.9);
  const pastureBlend=(1-smooth(.50,1.09,expandedMeadow))*(1-smooth(-72,-68,x));
  blended=THREE.MathUtils.lerp(blended,4.50+(z+72)*.026+(x+74)*.027,pastureBlend);
  for(const plot of plots) {
    if(Math.abs(x-plot.x)>plot.rx*1.64||Math.abs(z-plot.z)>plot.rz*1.8)continue;
    const local=Math.hypot((x-plot.x)/(plot.rx*1.10),(z-plot.z)/(plot.rz*1.22));
    const terrace=plot.level+(z-plot.z)*.087+(x-plot.x)*(plot.id==='lemon' ? .074 : .021)+.115*Math.cos((x-plot.x)*.64+1.03);
    blended=THREE.MathUtils.lerp(blended,terrace,1-smooth(.55,1.45,local));
  }
  return blended;
}

const shapeSlots=Array.from({length:12},(_,i)=>{
  const a=i*2.399;
  const r=.57+.23*Math.sin(1.7*i+.4);
  return [Math.cos(a)*r,Math.sin(a)*r,Math.sin(i*.72)];
});

function treeLayers(plot,x,y,z,index,props,branches,fruit) {
  const s=.83+.235*(.5+.5*Math.cos(index*2.13));
  const tall=plot.id==='cherry' ? 1.19 : plot.id==='lemon' ? .79 : 1.0;
  const lean=index*.96;
  branches.push(part(props.trunk,plot.id==='cherry'?'#8c7560':'#8f7b5b',[x,y,z],[s*.88,s*tall,s*.86],[0,lean,.04*Math.sin(index)]));
  for(let j=0;j<7;j++){
    const [sx,sz,r]=shapeSlots[(j+2*index)%shapeSlots.length];
    const leafY=y+s*(1.78+(.2+.29*r)*tall);
    const size=plot.id==='apple' ? .68 : plot.id==='cherry' ? .60 : .584;
    branches.push(part(props.canopy,plot.colors[j%4],[x+sx*s*.68,leafY,z+sz*s*.75],
      [(size+.042*j% .105)*s,(.42+.083*(j%3))*s*tall,(size+.061*(j%3))*s],[.14*j,lean+j*.45,.022*j]));
  }
  branches.push(part(props.canopy,plot.colors[2],[x+s*.06,y+s*(1.88+.51*tall),z-s*.08],[.59*s,.41*s*tall,.63*s],[0,lean,0]));
  for(let j=0;j<13;j++){
    const a=j*2.399+lean;
    const r=(.56+(j%4)*.123)*s;
    const xx=x+r*Math.cos(a),zz=z+r*Math.sin(a);
    const yy=y+(1.49+(j%5)*.092)*s*tall;
    const lemon=plot.id==='lemon';
    const cherry=plot.id==='cherry';
    const w=(lemon ? .122 : cherry ? .079 : .145)*s;
    const h=(lemon ? .164 : cherry ? .096 : .136)*s;
    fruit.push(part(props.fruit,plot.fruit[j%3],[xx,yy,zz],[w*2.02,h*2,w*1.92],[j*.15,j*.37,.17*Math.cos(a)]));
    branches.push(part(props.leaf,plot.colors[(j+1)%4],[xx+.044*s,yy+h*.66,zz+.02*s],[w*1.09,h*.70,w*1.20],[.95,a*.71,-.21]));
    if(cherry&&j%2===0)fruit.push(part(props.fruit,plot.fruit[(j+1)%3],[xx+Math.sin(a)*.088,yy-.047,zz+Math.cos(a)*.082],[w*1.4,h*1.38,w*1.45],[j*.12,j*.18,.12]));
  }
}

function mulchSurface(ground,x,z,color,variation) {
  const positions=[x,ground(x,z)+.019,z];
  const shades=[];
  const triangles=[];
  const uv=[.5,.5];
  const palette=new THREE.Color(color);
  shades.push(palette.r,palette.g,palette.b);
  const count=15;
  for(let i=0;i<count;i++){
    const a=i/count*TAU;
    const r=.85+.16*Math.sin(a*3+variation)+.07*Math.cos(a*5);
    const wx=x+Math.cos(a)*r,wz=z+Math.sin(a)*r;
    positions.push(wx,ground(wx,wz)+.021,wz);
    uv.push(.5+.5*Math.cos(a),.5+.5*Math.sin(a));
    const tone=palette.clone().multiplyScalar(.86+.13*Math.sin(i*1.9+variation));
    shades.push(tone.r,tone.g,tone.b);
    triangles.push(0,(i+1)%count+1,i+1);
  }
  const surface=new THREE.BufferGeometry();
  surface.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  surface.setAttribute('color',new THREE.Float32BufferAttribute(shades,3));
  surface.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  surface.setIndex(triangles);
  surface.computeVertexNormals();
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});
  material.userData.paintSurface='terrain';
  const mesh=new THREE.Mesh(surface,material);
  mesh.receiveShadow=true;
  return mesh;
}

function sign(ground,plot,parent,props,solid) {
  const [x,z]=plot.signAt;
  const board=new THREE.Group();
  board.name='Orchard Sign · '+plot.label;
  board.position.set(x,ground(x,z),z);
  parent.add(board);
  props.add(board,[part(props.wood,'#856d55',[-.45,.48,0],[.088,1.03,.091]),part(props.wood,'#91765a',[.45,.48,0],[.086,1.05,.085]),
    part(props.wood,'#83694e',[0,.977,0],[1.18,.48,.125]),part(props.wood,'#c8ad82',[0,.977,.056],[1.124,.411,.056]),
    part(props.wood,'#8d765e',[0,1.233,.017],[1.27,.085,.162])]);
  solid(x,z,.59,.102);
  const canvas=document.createElement('canvas');
  canvas.width=468;canvas.height=152;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#d7bb8e';ctx.fillRect(0,0,468,152);
  ctx.strokeStyle='#a18863';ctx.lineWidth=7;ctx.strokeRect(13,13,441,126);
  ctx.font='bold 68px Georgia, serif';ctx.fillStyle='#544e3d';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(plot.label,234,74,427);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(1.061,.35),new THREE.MeshStandardMaterial({map:texture,roughness:.92}));
  face.position.set(0,.982,.09);board.add(face);
}

const berryFenceOutline=[
  [-96.65,-85.0],[-97.88,-88.3],[-98.18,-92.55],[-96.75,-96.88],[-89.0,-98.82],
  [-82.65,-100.0],[-76.4,-102.74],[-75.50,-108.22],[-72.1,-112.04],[-66.82,-112.55],
  [-63.10,-111.75],[-61.08,-111.10],[-59.88,-106.55],[-59.25,-100.2],[-62.36,-93.15],
  [-65.8,-88.3],[-70.6,-84.2],[-78.1,-83.58],[-86.5,-82.97],[-92.95,-83.30],
];

function routeBuffer() {
  const routes=orchardPaths.map(({points,width})=>{
    const curve=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,0,z)));
    return { half:width*.52, samples:curve.getSpacedPoints(Math.ceil(curve.getLength()/.21)) };
  });
  return (x,z,clearance)=>routes.some(({half,samples})=>samples.some(({x:px,z:pz})=>
    (x-px)**2+(z-pz)**2<(half+clearance)**2));
}

function traceBoundary(points,spacing,add) {
  let number=0;
  for(let edge=0;edge<points.length;edge++) {
    const [ax,az]=points[edge];
    const [bx,bz]=points[(edge+1)%points.length];
    const distance=Math.hypot(bx-ax,bz-az);
    const count=Math.ceil(distance/spacing);
    const turn=Math.atan2(az-bz,bx-ax);
    for(let i=0;i<count;i++) {
      const ratio=(i+.5)/count;
      add(ax+(bx-ax)*ratio,az+(bz-az)*ratio,distance/count,turn,number++);
    }
  }
}

function addStoneBoundary(plot,layers,props,ground,solid,inRoute) {
  const {x,z,rx,rz}=plot;
  const outline=[[x-rx+.22,z-rz+.22],[x+rx-.22,z-rz+.22],
    [x+rx-.22,z+rz-.22],[x-rx+.22,z+rz-.22]];
  const tints=['#9d9889','#aca18d','#b0a997','#a49482','#b9ae9b'];
  traceBoundary(outline,.79,(x,z,span,turn,i)=>{
    if(inRoute(x,z,.53))return;
    const y=ground(x,z);
    layers.push(part(props.stone,tints[i%5],[x,y+.128,z],
      [span*(.95+.08*Math.sin(i*2.1)),.228+.023*(i%3),.412],[.04*Math.sin(i),turn+.09*Math.sin(i*1.66),.09]));
    if(i%3!==2) {
      layers.push(part(props.stone,tints[(i+2)%5],[x+.045*Math.cos(turn),y+.268,z],
        [span*.68,.155,.363],[.066,turn-.14,.15*Math.cos(i)]));
    }
    solid(x,z,span*.52,.233,turn);
  });
}

function addHedge(parent,props,ground,solid,inRoute) {
  const layers=[];
  const varieties=['#688061','#76926e','#818d67','#789679','#8e9d77'];
  const berries=['#96576b','#a06777','#835375','#af7483'];
  traceBoundary(berryFenceOutline,.84,(x,z,span,turn,i)=>{
    if(inRoute(x,z,.75))return;
    const y=ground(x,z);
    const signed=.05*Math.cos(i*1.79);
    layers.push(part(props.shrub,varieties[i%5],[x,y+.235,z],
      [span*.74,.342+.036*(i%3),.405+.04*Math.sin(i)],[.12*Math.sin(i),turn+signed,.11*Math.cos(i)]));
    layers.push(part(props.shrub,varieties[(i+2)%5],
      [x+Math.cos(turn)*.14,y+.249,z-Math.sin(turn)*.14],[span*.40,.253,.316],[.11,turn-.18,.12]));
    for(let j=0;j<7;j++){
      const pulse=j*2.399+i*.91;
      const px=x+Math.cos(pulse)*(.23+.07*(j%3));
      const pz=z+Math.sin(pulse)*(.204+.056*(j%2));
      const py=y+.364+.052*Math.cos(pulse*1.42);
      const size=.067+.018*(j%3);
      layers.push(part(props.fruit,berries[(i+j)%4],[px,py,pz],[size,size*.94,size],[.07,.1*pulse,.012*j]));
    }
    solid(x,z,span*.52,.277,turn);
  });
  props.add(parent,layers);
}

function orchardGate(parent,ground,props,solid,x,z,heading) {
  const base=ground(x,z);
  const gate=new THREE.Group();
  gate.name='Orchard Entrance';
  gate.position.set(x,base,z);
  gate.rotation.y=heading;
  parent.add(gate);
  const width=1.39;
  const pillars=[];
  for(const side of [-1,1]) {
    const localX=side*width;
    const gx=x+Math.cos(heading)*localX;
    const gz=z-Math.sin(heading)*localX;
    const rise=ground(gx,gz)-base;
    pillars.push(part(props.stone,'#a5a094',[localX,rise+.121,0],[.422,.30,.42]));
    pillars.push(part(props.wood,'#977657',[localX,(rise+2.20)*.5,0],[.158,2.20-rise,.151],[0,.044*side,.018]));
    pillars.push(part(props.wood,'#b18c67',[localX,2.208,0],[.239,.094,.232],[0,.04*side,.032]));
    solid(gx,gz,.183,.17,heading);
  }
  pillars.push(part(props.wood,'#997758',[0,2.115,.025],[2.95,.142,.136],[0,0,.004]));
  pillars.push(part(props.wood,'#c6a176',[0,2.178,.060],[2.99,.047,.111]));
  props.add(gate,pillars);
}

function fruitBatch(parent,props,entries) {
  const material=new THREE.MeshStandardMaterial({vertexColors:false,roughness:.77});
  material.userData.paintSurface='sculpted';
  const count=entries.reduce((total,{fruit})=>total+fruit.length,0);
  const fruitMesh=new THREE.InstancedMesh(props.fruit,material,count);
  fruitMesh.name='Orchard · Individual Tree Fruit';
  fruitMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  fruitMesh.castShadow=true;
  fruitMesh.receiveShadow=true;
  parent.add(fruitMesh);
  const matrix=new THREE.Matrix4();
  const location=new THREE.Vector3();
  const scale=new THREE.Vector3();
  const angle=new THREE.Euler();
  const rotation=new THREE.Quaternion();
  const color=new THREE.Color();
  const ripeColor=new THREE.Color();
  for(const entry of entries) {
    entry.young=new THREE.Color(entry.plot.young);
    entry.stage=-1;
  }
  return ({day=1,orchardHarvests}={})=>{
    let changed=false;
    for(const entry of entries) {
      const growth=orchardGrowth(day,orchardHarvests?.[entry.id]);
      if(growth===entry.stage)continue;
      entry.stage=growth;
      changed=true;
    }
    if(!changed)return;
    let cursor=0;
    // Render only existing fruit. Compacting the instances avoids hidden zero-scale geometry.
    fruitMesh.count=count;
    for(const {stage,fruit,young} of entries) {
      if(stage<=0)continue;
      const maturity=smooth(.19,1,stage);
      const size=.082+stage*.918;
      for(const {shade,location:anchor,size:dimensions,angles} of fruit) {
        location.fromArray(anchor);
        scale.fromArray(dimensions).multiplyScalar(size);
        rotation.setFromEuler(angle.set(...angles));
        fruitMesh.setMatrixAt(cursor,matrix.compose(location,rotation,scale));
        fruitMesh.setColorAt(cursor,color.copy(young).lerp(ripeColor.set(shade),maturity));
        cursor++;
      }
    }
    fruitMesh.count=cursor;
    fruitMesh.instanceMatrix.needsUpdate=true;
    if(fruitMesh.instanceColor)fruitMesh.instanceColor.needsUpdate=true;
    fruitMesh.computeBoundingSphere();
  };
}

function pinePatch(scene,props,ground,solid) {
  const grove=new THREE.Group();
  grove.name='Matsutake Grove · Mature Pines';
  scene.add(grove);
  const mature=[[-50.21,-80.04,1.0],[-52.47,-81.63,.77],[-47.42,-81.68,.70]];
  const tones=['#536f5a','#62785a','#718465','#7f8a69','#5f7c68'];
  const parts=[];
  for(const [x,z,s] of mature){
    const y=ground(x,z);
    parts.push(part(props.trunk,'#816c53',[x,y,z],[s*1.18,s*1.48,s*1.12],[0,z*.24,.036]));
    for(let rung=0;rung<4;rung++){
      const arc=.97-rung*.17;
      for(let j=0;j<5;j++){
        const a=j*TAU/5+rung*.81+x*.07;
        const r=(.71+Math.sin(j*2.31)*.12)*s*arc;
        parts.push(part(props.canopy,tones[(j+rung)%5],[x+Math.cos(a)*r,y+s*(1.77+rung*.56+j*.021),z+Math.sin(a)*r],
          [(.70+Math.cos(j*2.01)*.1)*s*arc,.27*s*arc,.57*s*arc],[.24,a,.11]));
      }
    }
    parts.push(part(props.canopy,tones[2],[x+.12*s,y+3.68*s,z-.02*s],[.42*s,.43*s,.43*s]));
    solid(x,z,.255*s,.249*s,z*.24);
  }
  props.add(grove,parts);
}

export function buildOrchard({scene,props,ground,solid}) {
  const orchard=new THREE.Group();
  orchard.name='Orchard';
  scene.add(orchard);
  const harvest=[];
  const inRoute=routeBuffer();
  const hedge=new THREE.Group();
  hedge.name='Orchard · Low Berry Hedge';
  orchard.add(hedge);
  addHedge(hedge,props,ground,solid,inRoute);
  orchardGate(orchard,ground,props,solid,-65.8,-88.3,-1.62);
  orchardGate(orchard,ground,props,solid,-63.10,-111.75,-2.42);
  for(const plot of plots){
    const model=new THREE.Group();
    model.name=plot.label;
    orchard.add(model);
    const layers=[];
    for(const tree of trees.filter(tree=>tree.plot===plot)){
      const {x,z,seed}=tree;
      const fruit=[];
      treeLayers(plot,x,ground(x,z),z,seed,props,layers,fruit);
      harvest.push({...tree,fruit});
      model.add(mulchSurface(ground,x,z,plot.soil,seed*2.31));
      solid(x,z,.277,.259,seed*.63);
    }
    addStoneBoundary(plot,layers,props,ground,solid,inRoute);
    props.add(model,layers);
    sign(ground,plot,model,props,solid);
  }
  pinePatch(scene,props,ground,solid);
  const update=fruitBatch(orchard,props,harvest);
  update();
  return update;
}
