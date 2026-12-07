import * as THREE from './assets/three.module.js';
import { createVisitor } from './people.js';
import { part } from './props.js';
import { orchardPaths, orchardZones, pastureOutline } from './orchard.js';
import { Sports, sportsOutline } from './terrain-works.js';

const TWO_PI = Math.PI * 2;
const LAKE = { x: -20, z: -41, rx: 7.85, rz: 6.36, y: 1.11 };
const BRIDGE = { x: .25, z: -35.95, width: 1.80, length: 6.6, y: 1.02 };
const RIVER = [[-13.9,-39.3,1.11],[-10.7,-38.65,1.02],[-6,-37.65,.85],[-2.1,-36.9,.69],[1.9,-35.65,.51],[5.7,-34.4,.35],[9.6,-32.7,.23],[13.2,-31.1,.09],[16.6,-29.2,-.13],[20.3,-27.75,-.35],[23.2,-26.4,-.62],[27,-25.5,-.79]];
const FALLS = [[-39.2,-43.7,5.76],[-36.85,-43.5,5.62],[-34.25,-43.2,5.44],[-32.58,-42.93,5.29],[-31.73,-42.72,4.75],[-31.25,-42.58,3.05],[-30.78,-42.42,1.70],[-29.7,-42.12,1.15],[-27.32,-41.72,1.11],[-25.5,-41.32,1.11]];
const smooth = (lo, hi, value) => THREE.MathUtils.smoothstep(value,lo,hi);

export function coreCoastMultiplier(angle) {
  return 1 + .04*Math.sin(angle*3+.7) + .037*Math.cos(angle*5+.4) + .014*Math.sin(angle*9);
}

export function uplandCoastMultiplier(angle) {
  const northwesternHeadland = Math.max(0,Math.cos(angle+2.13));
  return coreCoastMultiplier(angle)*(1+1.34*northwesternHeadland**1.65);
}

export function highlandCoastMultiplier(angle) {
  const upperCoast=Math.max(0,Math.cos(angle+2.09));
  return uplandCoastMultiplier(angle)*(1+.666*upperCoast**1.47);
}

export function coastMultiplier(angle) {
  const northwest=Math.max(0,Math.cos(angle+2.19));
  return highlandCoastMultiplier(angle)*(1+.565*northwest**1.54);
}

export function uplandCoast(x,z) {
  const nx=(x+3)/28;
  const nz=(z+5)/27;
  return Math.hypot(nx,nz)/uplandCoastMultiplier(Math.atan2(nz,nx));
}

export function islandCoast(x,z) {
  const nx=(x+3)/28,nz=(z+5)/27;
  return Math.hypot(nx,nz)/coastMultiplier(Math.atan2(nz,nx));
}

export function highlandCoast(x,z) {
  const nx=(x+3)/28,nz=(z+5)/27;
  return Math.hypot(nx,nz)/highlandCoastMultiplier(Math.atan2(nz,nx));
}

export const landOutline = Array.from({length: 288},(_,i)=>{
  const angle=i/288*TWO_PI;
  const radius=coastMultiplier(angle)*.998;
  return [-3+Math.cos(angle)*28*radius,-5+Math.sin(angle)*27*radius];
});
export const uplandLandmarks = {
  lake:{ x:LAKE.x,z:LAKE.z,rx:LAKE.rx,rz:LAKE.rz },
  waterfall:{ x:-31.2,z:-42.65 },
  hill:{ x:-34,z:-51 },
  river:RIVER.map(([x,z])=>[x,z]),
  bridge:{ x:BRIDGE.x,z:BRIDGE.z },
};

function lakeRadius(x,z) {
  const a=(x-LAKE.x)/LAKE.rx;
  const b=(z-LAKE.z)/LAKE.rz;
  const angle=Math.atan2(b,a);
  return Math.hypot(a,b)/(1+.053*Math.sin(angle*3+.5)+.029*Math.cos(angle*6));
}

function makeStream(coords, count, widthAt) {
  const curve=new THREE.CatmullRomCurve3(coords.map(([x,z,y])=>new THREE.Vector3(x,y,z)));
  const nodes = curve.getSpacedPoints(count).map((point,i)=>({point, width:widthAt(i/count)}));
  const box = new THREE.Box3().setFromPoints(nodes.map(({point})=>point));
  function locate(x,z) {
    if(x<box.min.x-4||x>box.max.x+4||z<box.min.z-4||z>box.max.z+4) return null;
    let best=Infinity;
    let hit;
    for(let i=1;i<nodes.length;i++) {
      const a=nodes[i-1];
      const b=nodes[i];
      const dx=b.point.x-a.point.x;
      const dz=b.point.z-a.point.z;
      const t=THREE.MathUtils.clamp(((x-a.point.x)*dx+(z-a.point.z)*dz)/(dx*dx+dz*dz),0,1);
      const offsetX=x-a.point.x-dx*t;
      const offsetZ=z-a.point.z-dz*t;
      const d=offsetX*offsetX+offsetZ*offsetZ;
      if(d>=best) continue;
      best=d;
      hit={ y:THREE.MathUtils.lerp(a.point.y,b.point.y,t), width:THREE.MathUtils.lerp(a.width,b.width,t), progress:(i-1+t)/count };
    }
    if(!hit) return null;
    hit.distance=Math.sqrt(best);
    return hit;
  }
  return {curve,nodes,locate};
}
const river=makeStream(RIVER,57,t=>1.27+.39*t+.19*Math.sin(t*12.3));
const falls=makeStream(FALLS,52,t=>.74+smooth(.52,.89,t)*.54+.21*Math.sin(t*4.3));

function hollow(height, hit, hardness) {
  if (!hit || hit.distance>hit.width+hardness) return height;
  const bankRatio=hit.distance/hit.width;
  const bed=hit.y-.64+.66*Math.min(1,bankRatio)**2.2;
  return THREE.MathUtils.lerp(bed,height,smooth(.89,1+hardness/hit.width,bankRatio));
}

export function uplandGround(x,z,base,radius) {
  const swell=5.35*Math.exp(-((x+35)**2/63+(z+44.8)**2/122));
  const ridge=3.68*Math.exp(-((x+28)**2/123+(z+53)**2/52));
  const meadow=1.23*Math.exp(-((x+13)**2/198+(z+31)**2/81));
  const bluff=3.48*Math.exp(-((x+45)**2/136+(z+46)**2/64))*(1-smooth(.925,.986,radius));
  const rugged=.46*Math.sin(x*.48+z*.10)*Math.sin(x*.13-z*.37) * (1-smooth(-48,-28,z));
  const high=((swell+ridge+meadow+rugged)*(1-smooth(.87,1.045,radius))+bluff)*(1-smooth(-32,-23,z));
  let y=base+high;
  if(z<-29&&z>-52&&x>-33&&x<-7) {
    const lr=lakeRadius(x,z);
    const bowl=LAKE.y+(lr-1)*1.11;
    y=THREE.MathUtils.lerp(bowl,y,smooth(1.065,1.49,lr));
  }
  y=hollow(y,river.locate(x,z),.87);
  y=hollow(y,falls.locate(x,z),1.5);
  return y;
}

export function highlandGround(x,z,previous,oldRadius,newRadius) {
  const extension=smooth(.88,1.21,oldRadius)*smooth(.031,.24,oldRadius-newRadius);
  if(extension<.001)return previous;
  const coast=1-smooth(.84,1.06,newRadius);
  const bank=.27-1.12*smooth(.84,1.065,newRadius);
  const folds=1.63+.83*Math.sin(x*.171+z*.147)*Math.cos(x*.13-z*.27);
  const summit=9.21*Math.exp(-((x+48)**2/207+(z+81)**2/151));
  const west=5.67*Math.exp(-((x+70)**2/204+(z+70)**2/213));
  let high=bank+coast*(folds+summit+west);
  const ranch=Math.hypot((x+60)/10.4,(z+70)/10.8);
  const coop=Math.hypot((x+46.5)/7.5,(z+60)/8.0);
  high=THREE.MathUtils.lerp(high,4.64+(z+70)*.023,1-smooth(.53,1.27,ranch));
  high=THREE.MathUtils.lerp(high,3.16+(z+60)*.022,1-smooth(.51,1.23,coop));
  return THREE.MathUtils.lerp(previous,high,extension);
}

export function nearTrailBridge(x,z,margin=0) {
  return Math.abs(x-BRIDGE.x)<BRIDGE.width*.53+margin && Math.abs(z-BRIDGE.z)<BRIDGE.length*.5+margin;
}
function bridgeSurface(x,z) {
  return nearTrailBridge(x,z) ? BRIDGE.y-.39*smooth(2.48,BRIDGE.length*.5,Math.abs(z-BRIDGE.z)) : null;
}
export function raisedTrail(x,z,land) {
  const bridge=bridgeSurface(x,z);
  return bridge===null ? land : Math.max(bridge,land);
}
export function uplandBoundary(x,z,radius=0) {
  if (z>-23) return 0;
  const lake = (1.001-lakeRadius(x,z))*6.3+radius*.24;
  const riverHere=river.locate(x,z);
  const fallsHere=falls.locate(x,z);
  const riverBlock=bridgeSurface(x,z)!==null || !riverHere ? 0 : riverHere.width*.916-riverHere.distance+radius*.18;
  const fallBlock=!fallsHere ? 0 : fallsHere.width*.933-fallsHere.distance+radius*.18;
  const headland=Math.exp(-((x+46)**2/88+(z+46)**2/75));
  const cliff=(islandCoast(x,z)-(.95+(1-headland)*.15))*27;
  return Math.max(lake,riverBlock,fallBlock,cliff,0);
}
export function uplandWet(x,z,margin=.35) {
  if (z>-23) return false;
  const riverHere=river.locate(x,z);
  const fallsHere=falls.locate(x,z);
  return lakeRadius(x,z)<1+margin/6.35 || Boolean(riverHere&&riverHere.distance<riverHere.width+margin || fallsHere&&fallsHere.distance<fallsHere.width+margin);
}

export const uplandPoints = [
  {id:'field-potato',name:'Hillside potatoes',type:'forage',item:'potato',amount:2,x:-17,z:-27},
  {id:'garden-tomato',name:'Riverside tomatoes',type:'forage',item:'tomato',x:-7.9,z:-30.34},
  {id:'npc-swimmer',name:'Acheng the Swimmer',type:'npc',x:-21,z:-34.2,dialog:[
    'Moli skipped her swim today, so I came to listen to the falls on my own. The surface looks still, but underwater you hear all these tiny bubbles.',
    'If you take a break by the lake, leave your shoes by the sun-warmed rock on the shore. It’s more comfortable than a bench.',
  ]},
  {id:'npc-paddler',name:'Wenxi the Boatwoman',type:'npc',x:-5,z:-34.5,dialog:[
    'I can ride the current downstream in one go. I usually only notice the reeds on my way back. I think I’ll take it slower today.',
    'The wooden bridge takes you to the north bank. Turn left after crossing and you’ll find a trail up the mountain behind the lake.',
  ]},
  {id:'npc-hiker',name:'Jinglan the Hiker',type:'npc',x:-34,z:-51,dialog:[
    'From up here, the harbor roof is just a fleck of red. I used to rush for the summit. These days I like to stop and look at the bends.',
    'The mountain trail goes darker after a rain. Take your time going down. There’s still a little sun on the grass facing the lake.',
  ]},
];

function lakeOutline(steps) {
  return Array.from({length:steps},(_,i)=>{
    const angle=i/steps*TWO_PI;
    const boundary=1+.053*Math.sin(angle*3+.5)+.029*Math.cos(angle*6);
    return [LAKE.x+Math.cos(angle)*LAKE.rx*boundary,LAKE.z+Math.sin(angle)*LAKE.rz*boundary];
  });
}
export const mapData={
  bounds:{minX:-147,maxX:64,minZ:-176,maxZ:53},
  lake:lakeOutline(46),
  river:river.nodes.filter((_,index)=>index%3===0).map(({point})=>[point.x,point.z]),
  orchards:orchardZones,
  orchardPaths:orchardPaths.map(trail=>trail.points),
  pasture:pastureOutline,
  sports:sportsOutline,
  landmarks:[
    {x:-20,z:-41,label:'Stillwater Lake',kind:'lake'},
    {x:-31.2,z:-42.65,label:'Windveil Falls',kind:'waterfall'},
    {x:-34,z:-51,label:'Northwest Hills',kind:'hill'},
    {x:-43,z:-45,label:'Listening Cliff',kind:'cliff'},
    {x:5,z:-34.6,label:'Reed River',kind:'river'},
    {x:BRIDGE.x,z:BRIDGE.z,label:'Wooden Bridge',kind:'bridge'},
    {x:-59.1,z:-67.2,label:'Highland Pasture',kind:'ranch'},
    {x:-48.5,z:-61.9,label:'Chicken Coop',kind:'coop'},
    {x:-48.2,z:-81,label:'Pinecrest Mountain',kind:'mountain'},
    {x:-78.6,z:-94,label:'Hillside Orchard',kind:'orchard'},
    {x:Sports.x,z:Sports.z,label:'Sports Fields',kind:'sports'},
  ],
};

function inlandMaterial(kind) {
  return new THREE.ShaderMaterial({
    uniforms:{time:{value:0},shade:{value:new THREE.Color('#589c98')},fog:{value:new THREE.Color('#b6cbd7')},rapid:{value:kind==='falls'?1:0},still:{value:kind==='lake'?1:0}},
    side:THREE.DoubleSide,
    vertexShader:`varying vec2 brush; varying vec3 world; varying float viewDepth;
      void main(){brush=uv; vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;vec4 v=viewMatrix*p;viewDepth=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader:`uniform float time,rapid,still;uniform vec3 shade,fog;varying vec2 brush;varying vec3 world;varying float viewDepth;
      float hash(vec2 p){return fract(sin(dot(p,vec2(83.19,173.8)))*43758.54);}
      float grain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      void main(){
        vec3 base=shade;vec3 light=vec3(.74,.84,.72);vec2 uv=brush;
        float depth=grain(world.xz*vec2(.26,.33))*.17;
        base*=.89+depth;
        float strength;
        if(still>.5){
          vec2 swash=world.xz*vec2(.69,4.3)+vec2(time*.12,sin(world.x*.62+time*.41)*.62);
          strength=smoothstep(.55,.79,grain(swash))*smoothstep(.45,.8,grain(swash*.32+.9));
          float shore=1.-smoothstep(.002,.064,abs(1.-length((uv-.5)*2.)));
          strength+=shore*(.18+.15*sin(world.x*3.4+time*.88));
        } else {
          vec2 stroke=vec2(uv.x*(5.8+rapid*4.1),uv.y*(13.+rapid*13.)-time*(1.35+rapid*4.3));
          strength=smoothstep(.54,.81,grain(stroke))*smoothstep(.13,.78,grain(stroke*vec2(2.15,.67)));
          float edges=smoothstep(.61,.99,abs(uv.x*2.-1.));
          strength+=edges*.16;
          if(rapid>0.5){
            float sheet=smoothstep(1.23,4.96,world.y);
            strength+=sheet*(.42+.34*grain(stroke*.67+vec2(.8,time*.2)));
            light=vec3(.82,.87,.80);
          }
        }
        vec3 pigment=mix(base,light,clamp(strength*.79,0.,.90));
        gl_FragColor=vec4(mix(pigment,fog,smoothstep(19.,92.,viewDepth)),1.);
        #include <colorspace_fragment>
      }`,
  });
}

function meshFromData(coords,uvs,faces,material) {
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry,material);
}

function lakeMesh(material) {
  const shore=lakeOutline(84);
  const coords=[LAKE.x,LAKE.y,LAKE.z];
  const uvs=[.5,.5];
  const faces=[];
  for(const [index,[x,z]] of shore.entries()) {
    coords.push(x,LAKE.y,z);
    const angle=index/shore.length*TWO_PI;
    uvs.push(.5+.5*Math.cos(angle),.5+.5*Math.sin(angle));
    faces.push(0,(index+1)%shore.length+1,index+1);
  }
  return meshFromData(coords,uvs,faces,material);
}

function streamMesh(stream,material,waterfall=false) {
  const coords=[],uvs=[],faces=[];
  for(const [i,{point,width}] of stream.nodes.entries()) {
    const progress=i/(stream.nodes.length-1);
    const tangent=stream.curve.getTangentAt(progress);
    const scale=Math.hypot(tangent.x,tangent.z)||1;
    for(let j=0;j<=6;j++) {
      const u=j/6;
      const offset=(u-.5)*2*width;
      let y=point.y;
      if(waterfall)y+=.037+Math.sin(progress*20+u*7.0)*.016;
      coords.push(point.x-tangent.z/scale*offset,y,point.z+tangent.x/scale*offset);
      uvs.push(u,progress);
      if(i&&j) {
        const a=(i-1)*7+j-1;
        faces.push(a,a+1,a+8,a,a+8,a+7);
      }
    }
  }
  return meshFromData(coords,uvs,faces,material);
}

function polarMarker(scene,x,y,z,tint,radius) {
  const material=new THREE.MeshBasicMaterial({color:tint,transparent:true,opacity:.53,depthWrite:false,side:THREE.DoubleSide});
  const ring=new THREE.Mesh(new THREE.RingGeometry(radius*.91,radius,36),material);
  ring.rotation.x=-Math.PI/2;
  ring.position.set(x,y,z);
  scene.add(ring);
  return ring;
}

function canoeBody(scene) {
  const canoe=new THREE.Group();
  scene.add(canoe);
  const positions=[],uvs=[],faces=[];
  const segments=34;
  for(let i=0;i<=segments;i++) {
    const ratio=i/segments;
    const t=ratio*TWO_PI;
    const x=Math.cos(t)*.47*(.88+.12*Math.abs(Math.cos(t)));
    const z=Math.sin(t)*1.07;
    positions.push(x*.69,-.16,z*.942,x,.115+.101*Math.abs(Math.sin(t))**2,z,x*.84,.091+.098*Math.abs(Math.sin(t))**2,z*.92);
    uvs.push(ratio,0,ratio,.55,ratio,1);
    if(i){const a=(i-1)*3;faces.push(a,a+1,a+4,a,a+4,a+3,a+1,a+2,a+5,a+1,a+5,a+4);}
  }
  const hull=meshFromData(positions,uvs,faces,new THREE.MeshStandardMaterial({color:'#915e45',roughness:.91,side:THREE.DoubleSide}));
  hull.castShadow=true;
  hull.material.userData.paintSurface='sculpted';
  canoe.add(hull);
  const floor=new THREE.Mesh(new THREE.SphereGeometry(1,20,7),new THREE.MeshStandardMaterial({color:'#b18762',roughness:.86}));
  floor.scale.set(.394,.10,.955);
  floor.position.y=-.011;
  canoe.add(floor);
  return canoe;
}

function trailBridge(scene,props,height,blockBox) {
  const bridge=new THREE.Group();
  bridge.position.set(BRIDGE.x,0,BRIDGE.z);
  scene.add(bridge);
  const boards=[];
  for(let i=0;i<22;i++) {
    const z=(i-10.5)*BRIDGE.length/22;
    const deck=bridgeSurface(BRIDGE.x,BRIDGE.z+z)??BRIDGE.y;
    boards.push(part(props.wood,['#ad8b62','#c09971','#b48c66','#bf9c74'][i%4],[0,deck-.065,z],[BRIDGE.width,.13,.298]));
    if(i%4===1) {
      for(const dir of [-1,1]) {
        const x=dir*.822;
        boards.push(part(props.wood,'#855e46',[x,deck+.26,z],[.105,.66,.129]));
        boards.push(part(props.wood,'#c8a47a',[x,deck+.576,z],[.128,.064,.147]));
      }
    }
  }
  for(const dir of [-1,1]) {
    const x=BRIDGE.width*.475*dir;
    boards.push(part(props.wood,'#b68a62',[x,BRIDGE.y+.478,0],[.095,.096,5.12]));
    boards.push(part(props.wood,'#7d604b',[x,BRIDGE.y-.17,0],[.125,.178,6.23]));
    const base=height(BRIDGE.x+x,BRIDGE.z+.12);
    boards.push(part(props.wood,'#785d4b',[x,(base+BRIDGE.y)*.5-.12,.12],[.22,BRIDGE.y-base+.22,.25]));
    blockBox(BRIDGE.x+x,BRIDGE.z,.05,2.66);
  }
  props.add(bridge,boards);
}

function fallsMist(scene) {
  const geometry=new THREE.BufferGeometry();
  const positions=new Float32Array(64*3);
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const mist=new THREE.Points(geometry,new THREE.ShaderMaterial({
    depthWrite:false,transparent:true,
    vertexShader:`varying float strength; void main(){vec4 p=modelViewMatrix*vec4(position,1.);strength=clamp(1.-(position.y-1.1)*.58,.13,.77); gl_PointSize=clamp(116./(-p.z),3.,20.);gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying float strength; void main(){float brush=1.-smoothstep(.09,.52,length(gl_PointCoord-.5));gl_FragColor=vec4(.87,.92,.81,brush*strength*.59);}`,
  }));
  mist.frustumCulled=false;
  scene.add(mist);
  return t=>{
    for(let i=0;i<64;i++) {
      const age=(t*.59+i*.073)%1;
      positions[i*3]=-29.7+(i%11-5)*.153+age*1.62;
      positions[i*3+1]=1.14+Math.sin(age*2.92)*(i%9)*.17;
      positions[i*3+2]=-42.16+Math.cos(i*2.399)*(.32+age*.42)+age*.19;
    }
    geometry.attributes.position.needsUpdate=true;
  };
}

function coastalScumble(scene,ground) {
  const geometry=new THREE.BufferGeometry();
  const positions=[],uvs=[],indices=[],segments=[];
  const pieces=111;
  for(let i=0;i<=pieces;i++) {
    const angle=-3.70+i/pieces*3.10;
    const shape=coastMultiplier(angle);
    const east=Math.cos(angle)*shape*28,north=Math.sin(angle)*shape*27;
    const offset=level=>{
      let inside=.83,outside=1.074;
      for(let j=0;j<12;j++){
        const mid=(inside+outside)*.5;
        if(ground(-3+east*mid,-5+north*mid)>level)inside=mid;else outside=mid;
      }
      return (inside+outside)*.5;
    };
    segments.push({east,north,low:offset(-.69),high:offset(-.32)});
    positions.push(0,0,0,0,0,0);
    uvs.push(i/pieces,0,i/pieces,1);
    if(i>0){const a=(i-1)*2;indices.push(a,a+1,a+3,a,a+3,a+2);}
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.setIndex(indices);
  const sheet=new THREE.Mesh(geometry,new THREE.ShaderMaterial({
    uniforms:{time:{value:0}},side:THREE.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`varying vec2 line; varying float dist; void main(){line=uv;vec4 p=modelViewMatrix*vec4(position,1.);dist=-p.z;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`uniform float time;varying vec2 line;varying float dist;void main(){
      float ragged=.033*sin(line.x*1378.+time*.65)+.071*sin(line.x*390.+time*.36)+.073*sin(line.x*114.+time*.84);
      float lace=1.-smoothstep(.025,.122,abs(line.y-.42-ragged));
      float fade=smoothstep(.02,.14,line.x)*(1.-smoothstep(.84,1.,line.x));
      float distanceFade=1.-smoothstep(16.,72.,dist);
      float broken=.58+.42*sin(line.x*535.+sin(line.x*116.));
      gl_FragColor=vec4(.77,.84,.76,lace*fade*distanceFade*broken*.54);
      #include <colorspace_fragment>
    }`,
  }));
  sheet.frustumCulled=false;
  scene.add(sheet);
  let previous=Infinity;
  return (time,level)=>{
    sheet.material.uniforms.time.value=time;
    if(Math.abs(level-previous)<.002)return;
    previous=level;
    const blend=THREE.MathUtils.clamp((level+.69)/.37,0,1);
    for(const [i,segment] of segments.entries()) {
      const {east,north,low,high}=segment;
      const edge=THREE.MathUtils.lerp(low,high,blend);
      for(let j=0;j<2;j++) {
        const r=edge+.003+j*.013;
        geometry.attributes.position.setXYZ(i*2+j,-3+east*r,level+.009,-5+north*r);
      }
    }
    geometry.attributes.position.needsUpdate=true;
  };
}

export function buildUplands(scene,props,ground,blockBox,blockDisc,nearTravelSurface) {
  const lakePaint=inlandMaterial('lake');
  const riverPaint=inlandMaterial('river');
  const fallsPaint=inlandMaterial('falls');
  scene.add(lakeMesh(lakePaint),streamMesh(river,riverPaint),streamMesh(falls,fallsPaint,true));
  trailBridge(scene,props,ground,blockBox);
  const updateMist=fallsMist(scene);
  const updateCoast=coastalScumble(scene,ground);
  const geo=new THREE.Group();
  scene.add(geo);
  const rocks=[[-32.46,-44.33,1.38,2.01,.76],[-31.31,-44.12,.84,1.7,.73],[-30.30,-43.85,.74,1.18,.76],[-32.81,-41.24,1.33,1.71,.73],[-31.77,-41.17,.91,1.53,.58],[-30.8,-41.02,.54,1.08,.66],[-42.65,-45.98,1.43,1.09,1.22],[-42.88,-46.93,1.38,1.24,1.03],[-42.9,-48.12,1.0,.89,.94],[-40.93,-46.3,.78,.55,.64],[-24.32,-34.97,1.23,.59,.74]];
  const colours=['#9d9b99','#969597','#a5958c','#8b9387','#b0a297'];
  props.add(geo,rocks.flatMap(([x,z,w,h,d],i)=>{
    // Include the tilted rock, its cap and the collision footprint in the road clearance.
    if(nearTravelSurface(x,z,Math.max(w,d)*1.3+h*.27+.12)) return [];
    const y=ground(x,z);
    blockBox(x,z,w*.72,d*.72,i*.53);
    return [part(props.skerry,colours[i%5],[x,y-h*.18,z],[w,h,d],[.24,i*.53,.16]),part(props.stone,colours[(i+2)%5],[x-.085,y+h*.21,z+.085],[w*.67,h*.57,d*.72],[.08,i*.77,.22])];
  }));
  const swimmer=createVisitor(3);
  swimmer.root.scale.setScalar(.94);
  scene.add(swimmer.root);
  const paddler=createVisitor(1);
  paddler.root.scale.set(.71,.59,.71);
  const canoe=canoeBody(scene);
  paddler.root.position.set(0,-.206,.12);
  canoe.add(paddler.root);
  const oar=new THREE.Group();
  oar.position.set(.14,.36,.12);
  canoe.add(oar);
  props.add(oar,[part(props.wood,'#93734f',[.10,0,0],[1.46,.046,.052]),part(props.wood,'#bd8d5d',[.78,0,.016],[.34,.059,.16])]);
  const hiker=createVisitor(5);
  const hikerX=-33.31,hikerZ=-51.55;
  hiker.root.position.set(hikerX,ground(hikerX,hikerZ),hikerZ);
  hiker.root.scale.setScalar(1.03);
  scene.add(hiker.root);
  blockDisc(hikerX,hikerZ,.253);
  const swimmerRing=polarMarker(scene,-21,LAKE.y+.012,-36.06,'#cdded1',.74);
  const canoeRing=polarMarker(scene,0,0,0,'#bdd0b5',.69);
  const morningColor=new THREE.Color('#5d9c94');
  const eveningColor=new THREE.Color('#818ca1');
  const rainColor=new THREE.Color('#6f929b');
  return ({time,dt,weather,phase,x,z,sea})=>{
    for(const material of [lakePaint,riverPaint,fallsPaint]) {
      material.uniforms.time.value=time;
      material.uniforms.shade.value.copy(phase==='evening'?eveningColor:weather==='rain'?rainColor:morningColor);
      material.uniforms.fog.value.copy(scene.fog.color);
    }
    updateMist(time);
    updateCoast(time,sea);
    const swimX=-21+.67*Math.sin(time*.48);
    const swimZ=-36.46+.2*Math.cos(time*.54);
    swimmer.root.position.set(swimX,LAKE.y-.57+.041*Math.sin(time*2.6),swimZ);
    swimmer.root.rotation.set(1.06,Math.PI*.37+Math.sin(time*.48)*.32,.14*Math.sin(time*1.9),'YXZ');
    swimmer.animate({idle:.17,walk:.80,run:.03,dt,time,sailing:false});
    swimmerRing.position.x=swimX;
    swimmerRing.position.z=swimZ;
    swimmerRing.scale.setScalar(1+.14*Math.sin(time*2.9));
    const t=.232+.038*Math.sin(time*.64);
    const streamPoint=river.curve.getPointAt(t);
    const direction=river.curve.getTangentAt(t);
    canoe.position.set(streamPoint.x,streamPoint.y+.052+.024*Math.sin(time*2.53),streamPoint.z);
    canoe.rotation.set(.019*Math.cos(time*2.1),Math.atan2(direction.x,direction.z),.06*Math.sin(time*2.27));
    oar.rotation.set(.07,Math.sin(time*2.7)*.55,Math.sin(time*2.7+.82)*-.46);
    paddler.root.rotation.z=.074*Math.sin(time*2.7);
    paddler.animate({idle:.92,walk:.08,run:0,dt,time,sailing:true});
    canoeRing.position.set(streamPoint.x-.39,streamPoint.y+.016,streamPoint.z-.11);
    canoeRing.scale.setScalar(.91+.14*Math.sin(time*2.21));
    if(Math.hypot(x-hikerX,z-hikerZ)<7){
      const angle=Math.atan2(x-hikerX,z-hikerZ)-hiker.root.rotation.y;
      hiker.root.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,4*dt);
    } else hiker.root.rotation.y=-.24;
    hiker.animate({idle:1,walk:0,run:0,dt,time,sailing:false});
  };
}
