import * as THREE from './assets/three.module.js';
import {makeCatCoat} from './cat-coats.js';

const materials = new Map();
const smooth = new THREE.SphereGeometry(1, 24, 16);
const eyeSphere = new THREE.SphereGeometry(1, 16, 12);

function paint(color, roughness = .82, vertexColors = false) {
  const key = [color, roughness, vertexColors].join('/');
  if (!materials.has(key)) {
    materials.set(key, new THREE.MeshStandardMaterial({ color, roughness, vertexColors }));
  }
  return materials.get(key);
}

function mesh(parent, geometry, material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const part = new THREE.Mesh(geometry, typeof material === 'string' ? paint(material) : material);
  part.position.set(x, y, z);
  part.scale.set(sx, sy, sz);
  part.castShadow = true;
  part.receiveShadow = true;
  parent.add(part);
  return part;
}

function ellipsoid(parent, shade, x, y, z, sx, sy, sz, geometry = smooth) {
  return mesh(parent, geometry, shade, x, y, z, sx, sy, sz);
}

function joint(parent, x = 0, y = 0, z = 0) {
  const part = new THREE.Group();
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}

function curveFrom(points) {
  return new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
}

function strand(parent, shade, points, radius, taper = 1, radial = 8) {
  const curve = curveFrom(points);
  const segments = Math.max(9, points.length * 3);
  const geometry = new THREE.TubeGeometry(curve, segments, radius, radial, false);
  const positions = geometry.attributes.position;
  const vertex = new THREE.Vector3();
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const center = curve.getPointAt(t);
    for (let side = 0; side <= radial; side += 1) {
      const index = i * (radial + 1) + side;
      vertex.fromBufferAttribute(positions, index).lerp(center, t * (1 - taper));
      positions.setXYZ(index, vertex.x, vertex.y, vertex.z);
    }
  }
  geometry.computeVertexNormals();
  return mesh(parent, geometry, shade);
}

const blueShape = {
  profile: [
    [-.454,.331,.005,.007],[-.428,.331,.113,.100],[-.365,.327,.192,.154],
    [-.247,.324,.225,.178],[-.066,.325,.218,.172],[.101,.332,.204,.168],
    [.226,.361,.175,.164],[.322,.395,.126,.132],[.389,.412,.008,.009],
  ],
  skull: [
    [-.192,.009,.005,.006],[-.166,.012,.110,.111],[-.113,.014,.177,.151],
    [-.032,.012,.199,.161],[.034,.004,.191,.154],[.095,-.011,.158,.133],
    [.133,-.029,.126,.107],[.164,-.045,.092,.079],[.197,-.052,.055,.055],[.218,-.055,.004,.008],
  ],
  headY: .485, headZ: .248, eyeX: .088, eyeY: .033, eyeSize: [.057,.033], muzzleOffset: .008,
  earX: .135, earY: .116, earWidth: .125, earHeight: .150,
  hipY: .280, hipX: .125, frontZ: .218, backZ: -.271, boneLengths: [.132,.132],
  nose: '#47434a', noseRim: '#393840', lip: '#353138', ear: '#787078', iris: '#ba9a54', irisDark: '#77724f',
  eyelid: '#343337', whisker: '#a5a39e', pawPad: '#68616a',
};

const tabbyShape = {
  profile: [
    [-.479,.327,.006,.008],[-.453,.327,.121,.106],[-.376,.330,.192,.164],
    [-.250,.326,.211,.182],[-.055,.334,.193,.164],[.106,.346,.181,.159],
    [.234,.370,.166,.165],[.336,.413,.118,.129],[.401,.429,.008,.009],
  ],
  skull: [
    [-.200,.011,.005,.006],[-.177,.014,.104,.105],[-.116,.011,.151,.139],
    [-.037,.006,.173,.156],[.023,.000,.170,.152],[.085,-.010,.147,.133],
    [.124,-.024,.127,.102],[.161,-.039,.092,.073],[.199,-.052,.061,.052],[.224,-.056,.005,.006],
  ],
  headY: .503, headZ: .247, eyeX: .077, eyeY: .034, eyeSize: [.056,.031], muzzleOffset: 0,
  earX: .128, earY: .109, earWidth: .123, earHeight: .177,
  hipY: .291, hipX: .121, frontZ: .225, backZ: -.287, boneLengths: [.140,.132],
  nose: '#916451', noseRim: '#563a34', lip: '#553d36', ear: '#a37c72', iris: '#939452', irisDark: '#646745',
  eyelid: '#443b30', whisker: '#e8ded0', pawPad: '#9d7a73',
};

function sampledLoft(stations, shade, rings = 47, segments = 56) {
  const section = curveFrom(stations.map(([z,y,width]) => [z,y,width]));
  const height = curveFrom(stations.map(([z,y,,rise]) => [z,y,rise]));
  const points = [];
  const colors = [];
  const triangles = [];
  const minZ = stations[0][0];
  const maxZ = stations.at(-1)[0];
  for (let i = 0; i <= rings; i += 1) {
    const t = i / rings;
    const sample = section.getPoint(t);
    const radiusY = height.getPoint(t).z;
    for (let j = 0; j < segments; j += 1) {
      const angle = j / segments * Math.PI * 2;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const softContour = 1 + .012 * Math.sin(angle*5.0 + t*12.4) + .007 * Math.sin(angle*9.0 - t*16.2);
      const x = c * sample.z * softContour;
      const y = sample.y + s * radiusY * softContour;
      const z = sample.x;
      const tint = shade(x, y, z, c, s, 2 * (z - minZ) / (maxZ - minZ) - 1);
      points.push(x, y, z);
      colors.push(tint.r, tint.g, tint.b);
      if (i === rings) continue;
      const here = i * segments + j;
      const next = i * segments + (j + 1) % segments;
      triangles.push(here, next, next+segments, here, next+segments, here+segments);
    }
  }
  for (let j = 1; j < segments - 1; j += 1) {
    triangles.push(0,j+1,j, rings*segments,rings*segments+j,rings*segments+j+1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(triangles);
  geo.computeVertexNormals();
  return geo;
}

function paintedOval(parent, picker, [x, y, z], [width, height, length], detail = smooth, reshape) {
  const geometry = detail.clone();
  const p = geometry.attributes.position;
  const shades = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 1) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
    const [dx,dy,dz] = reshape ? reshape(px,py,pz) : [px,py,pz];
    const pigment = picker(px,py,pz, x + dx * width,y + dy * height,z + dz * length);
    p.setXYZ(i,dx*width,dy*height,dz*length);
    shades.set([pigment.r,pigment.g,pigment.b],i*3);
  }
  geometry.setAttribute('color',new THREE.BufferAttribute(shades,3));
  if (reshape) geometry.computeVertexNormals();
  else {
    const normal = geometry.attributes.normal;
    const n = new THREE.Vector3();
    for (let i = 0; i < normal.count; i += 1) {
      n.set(normal.getX(i)/width,normal.getY(i)/height,normal.getZ(i)/length).normalize();
      normal.setXYZ(i,n.x,n.y,n.z);
    }
  }
  return mesh(parent,geometry,paint('#fff',.91,true),x,y,z);
}

function eyeLens(width,height,depth,shade) {
  const positions = [0,0,depth];
  const colors = [];
  const interior = shade(0,0,0);
  colors.push(interior.r,interior.g,interior.b);
  const sides = 32;
  const rings = 6;
  const index = [];
  for (let i=1;i<=rings;i+=1) {
    const r = i/rings;
    for (let j=0;j<sides;j+=1) {
      const angle = j/sides*Math.PI*2;
      const x = Math.cos(angle)*r;
      const y = Math.sin(angle)*r*(1-.30*Math.abs(x));
      const tint = shade(x,y,angle);
      positions.push(x*width,y*height,depth*(1-r*r));
      colors.push(tint.r,tint.g,tint.b);
      const a = 1+(i-1)*sides+j;
      const b = 1+(i-1)*sides+(j+1)%sides;
      if (i===1) index.push(0,a,b);
      else index.push(a-sides,a,b,a-sides,b,b-sides);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

function profileAt(geometry,x,y) {
  const scan = new THREE.Raycaster(new THREE.Vector3(x,y,.60),new THREE.Vector3(0,0,-1));
  const hit = scan.intersectObject(geometry,false)[0];
  return hit?.point.z ?? .128;
}

function catEar(parent,side,shape,coat) {
  const positions = [];
  const colors = [];
  const indices = [];
  const rows=15, columns=18;
  const lining = new THREE.Color(shape.ear);
  for (let back=0;back<=1;back+=1) {
    const base = positions.length/3;
    for (let i=0;i<=rows;i+=1) {
      const t=i/rows;
      const half=(shape.earWidth*.54)*(1-t)**.68+.0015;
      for(let j=0;j<=columns;j+=1) {
        const sideOfEar=2*j/columns-1;
        const inner = (1-THREE.MathUtils.smoothstep(.65,.91, Math.abs(sideOfEar))) *
          THREE.MathUtils.smoothstep(.09,.37,t) * (1-THREE.MathUtils.smoothstep(.80,.99,t));
        const x = side * .035 * t + sideOfEar * half;
        const y = shape.earHeight * t - .030;
        const curve = .030*Math.sin(t*2.3) - .013*t*t;
        const z = curve + (back ? -.029*(1-t) : .029*(1-t) - .024*inner);
        const outer = coat.head(side * .65 + sideOfEar * .26, .81 + .18 * t, back ? -.35 : .34);
        if (!back) outer.lerp(lining, inner * (.48 + .16*t));
        positions.push(x,y,z);
        colors.push(outer.r,outer.g,outer.b);
        const p=base+i*(columns+1)+j;
        if(i<rows&&j<columns) {
          const q=p+columns+1;
          if(back) indices.push(p,q,p+1,p+1,q,q+1);
          else indices.push(p,p+1,q,p+1,q+1,q);
        }
      }
    }
  }
  const backStart=(rows+1)*(columns+1);
  for (let i=0;i<rows;i+=1) {
    const left=i*(columns+1), next=left+columns+1, right=left+columns, nextRight=next+columns;
    indices.push(left,next,left+backStart,next,next+backStart,left+backStart);
    indices.push(right,right+backStart,nextRight,nextRight,right+backStart,nextRight+backStart);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return mesh(parent,geo,paint('#fff',.92,true));
}

function noseGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(-.029,.008);
  shape.quadraticCurveTo(-.020,.017,0,.012);
  shape.quadraticCurveTo(.020,.017,.029,.008);
  shape.quadraticCurveTo(.019,-.002,.008,-.013);
  shape.quadraticCurveTo(0,-.019,-.009,-.012);
  shape.quadraticCurveTo(-.020,-.005,-.029,.008);
  return new THREE.ExtrudeGeometry(shape,{depth:.005,curveSegments:6,bevelEnabled:true,bevelSegments:3,bevelSize:.004,bevelThickness:.003});
}

function buildEyes(head,skull,shape,tabby) {
  const eyes=[];
  const dark = new THREE.Color(shape.eyelid);
  const pupil = '#211f24';
  const olive = new THREE.Color(shape.irisDark);
  const gold = new THREE.Color(shape.iris);
  for (const side of [-1,1]) {
    const x=side*shape.eyeX;
    const z=profileAt(skull,x,shape.eyeY);
    const eye = joint(head,x,shape.eyeY,z+.018);
    eye.rotation.y=side*.43;
    eye.rotation.z=side*.14;
    const [width,height]=shape.eyeSize;
    mesh(eye,eyeLens(width,height,.011,()=>dark),paint('#fff',.59,true)).castShadow=false;
    const irisColor = (u,v)=>{
      const angle = Math.atan2(v,u);
      const radius = Math.hypot(u,v);
      const stripes = Math.sin(37*angle+2.3*Math.sin(8.4*angle))*Math.sin(2.3+radius*6);
      return gold.clone().lerp(olive, .10 + .29*THREE.MathUtils.smoothstep(.62,1,radius)+stripes*.13);
    };
    paintedOval(eye,irisColor,[-.002,0,.019],[width*.78,height*.92,.007],eyeSphere).castShadow=false;
    ellipsoid(eye,pupil,0,0,.026,width*(tabby ? .24 : .28),height*.74,.0038,eyeSphere).castShadow=false;
    ellipsoid(eye,'#f2e9dc',-.013,.010,.027,.0051,.0059,.0035,eyeSphere).castShadow=false;
    ellipsoid(eye,'#c1c6c1',.010,-.010,.028,.0025,.0024,.0021,eyeSphere).castShadow=false;
    eyes.push(eye);
  }
  return eyes;
}

function buildTail(body,coat,tabby) {
  const root = joint(body,0,tabby?.349:.346,tabby?-.426:-.412);
  const rings=33, sides=13;
  const positions=new Float32Array((rings+1)*sides*3);
  const normals=new Float32Array(positions.length);
  const colors=new Float32Array(positions.length);
  const indices=[];
  for(let i=0;i<=rings;i+=1) {
    for(let j=0;j<sides;j+=1) {
      const k=i*sides+j, angle=j/sides*Math.PI*2;
      const tint=coat.tail(i/rings,angle);
      colors.set([tint.r,tint.g,tint.b],3*k);
      if(i<rings) {
        const b=i*sides+(j+1)%sides;
        indices.push(k,b,b+sides,k,b+sides,k+sides);
      }
    }
  }
  for(let j=1;j<sides-1;j+=1) {
    indices.push(0,j+1,j,rings*sides,rings*sides+j,rings*sides+j+1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('normal',new THREE.BufferAttribute(normals,3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.2,-.23),.70);
  mesh(root,geo,paint('#fff',.88,true));
  const curve=curveFrom([[0,0,0],[0,.07,-.09],[0,.16,-.19],[0,.27,-.30],[0,.40,-.38],[0,.44,-.43]]);
  const center=new THREE.Vector3(),dir=new THREE.Vector3(),cross=new THREE.Vector3(),tilt=new THREE.Vector3();
  const reference=new THREE.Vector3(1,0,0);
  const length=tabby?.47:.405;
  function pose(time,run,sailing) {
    const wave = Math.sin(time*(tabby?2.4:1.95));
    for(let i=1;i<curve.points.length;i+=1) {
      const t=i/(curve.points.length-1);
      const curveX=(tabby?.108:.151)*t*t + Math.sin(time*2.31-t*2.45)*(.032*t+.072*t*t);
      const y=(sailing?.39:tabby?.43:.36)*t + .057*Math.sin(t*2.7) - (t**9)*.071 + wave*t*t*.04 + run*t*.035;
      const z=-length*t*(sailing?.58:(1.0-run*.04)) - Math.sin(t*3)*.045;
      curve.points[i].set(curveX,y,z);
    }
    for(let i=0;i<=rings;i+=1) {
      const t=i/rings;
      curve.getPoint(t,center);
      curve.getTangent(t,dir);
      cross.crossVectors(reference,dir).normalize();
      tilt.crossVectors(dir,cross).normalize();
      const roundTip=Math.sqrt(Math.max(.0006,1-THREE.MathUtils.smoothstep(.91,1,t)));
      const radius=(tabby?.045:.061)*(.98-.49*t)*roundTip;
      for(let j=0;j<sides;j+=1) {
        const angle=j/sides*Math.PI*2;
        const s=Math.sin(angle),c=Math.cos(angle),k=3*(i*sides+j);
        const nx=cross.x*c + tilt.x*s, ny=cross.y*c + tilt.y*s, nz=cross.z*c + tilt.z*s;
        positions[k]=center.x+radius*nx; positions[k+1]=center.y+radius*ny; positions[k+2]=center.z+radius*nz;
        normals[k]=nx; normals[k+1]=ny; normals[k+2]=nz;
      }
    }
    geo.attributes.position.needsUpdate=true;
    geo.attributes.normal.needsUpdate=true;
  }
  pose(0,0,false);
  return pose;
}

export function createCat(tabby) {
  const shape=tabby?tabbyShape:blueShape;
  const coat=makeCatCoat(tabby?'tabby':'blue');
  const root=new THREE.Group();
  root.name=tabby?'White and brown tabby':'Blue-grey cat';
  const body=joint(root);
  const furMaterial=paint('#fff',.90,true);
  mesh(body,sampledLoft(shape.profile,(_x,_y,_z,c,s,t)=>coat.torso(c,s,t)),furMaterial);

  const head=joint(body,0,shape.headY,shape.headZ);
  head.name='Head';
  const faceX=tabby?.175:.199;
  const faceY=tabby?.156:.161;
  const sampleHead=(x,y,z)=>coat.head(THREE.MathUtils.clamp(x/faceX,-1,1),
    THREE.MathUtils.clamp(y/faceY,-1,1),THREE.MathUtils.clamp(z/.21,-1,1));
  const skull=mesh(head,sampledLoft(shape.skull,sampleHead,52,64),furMaterial);
  skull.name='Face';
  for(const side of [-1,1]) {
    const ear=joint(head,side*shape.earX,shape.earY,-.024);
    ear.rotation.y=side*(tabby?.24:.20);
    ear.rotation.z=-side*(tabby?.37:.30);
    catEar(ear,side,shape,coat);
  }
  const eyes=buildEyes(head,skull,shape,tabby);

  const muzzlePicker=(_u,_v,_w,x,y,z)=>coat.muzzle(
    THREE.MathUtils.clamp(x/faceX,-1,1),THREE.MathUtils.clamp(y/faceY,-1,1),THREE.MathUtils.clamp(z/.213,-1,1),
  );
  for(const side of [-1,1]){
    paintedOval(head,muzzlePicker,[side*.040,-.064,.167+shape.muzzleOffset],[.067,.043,.052],smooth);
    for(let i=0;i<3;i+=1) {
      const y=-.060-i*.016;
      const reach=(tabby?.224:.231)+i*.006;
      const whisker=strand(head,shape.whisker,[
        [side*(.068+i*.007),y,.207],
        [side*.147,y+.016-i*.006,.205],
        [side*reach,y+.010-i*.026,.151-i*.009],
      ],.0018,.25,4);
      whisker.castShadow=false;
    }
  }
  paintedOval(head,muzzlePicker,[0,-.098,.153],[.064,.031,.054],smooth);
  ellipsoid(head,shape.noseRim,0,-.049,.205+shape.muzzleOffset,.031,.019,.014,eyeSphere);
  mesh(head,noseGeometry(),shape.nose,0,-.047,.214+shape.muzzleOffset).castShadow=false;
  strand(head,shape.lip,[[0,-.060,.224],[0,-.078,.224],[0,-.089,.214]],.0029,.75,5).castShadow=false;
  for(const side of [-1,1]){
    strand(head,shape.lip,[[0,-.089,.215],[side*.028,-.096,.214],[side*.054,-.087,.205]],.0022,.41,5).castShadow=false;
  }

  const legs=[];
  for(const side of [-1,1]){
    for(const front of [-1,1]){
      const x=side*(shape.hipX+(front<0?.012:0));
      const z=front>0?shape.frontZ:shape.backZ;
      const [upper,lower] = shape.boneLengths;
      const hip=joint(body,x,shape.hipY,z);
      const knee=joint(hip,0,-upper,0);
      const foot=joint(knee,0,-lower,0);
      foot.name=(front>0?'Front':'Rear')+(side>0?' right':' left')+' paw';
      const skin=(u,v,w)=>coat.leg(u,v,w,front,side);
      const upperFur=(u,v,w)=>skin(u,.59+.40*v,w);
      const legFur=(u,v,w)=>skin(u,-.21+.60*v,w);
      const pawFur=(u,v,w)=>skin(u,-.90+.10*v,w);
      const pawHeight=tabby?.029:.031;
      const pawWidth=tabby?.049:.054;
      paintedOval(hip,upperFur,[0,-.052,front<0?-.009:0],
        [front>0?.047:tabby?.056:.068, (front>0?.099:.110), front>0?.064:.102]);
      paintedOval(knee,legFur,[0,-.054,0],[tabby?.033:.040,.084,tabby?.039:.047]);
      paintedOval(foot,pawFur,[0,0,.018],[pawWidth,pawHeight,.062],smooth,
        (u,v,w)=>[u,Math.max(-.92,v),w*(1+.036*Math.cos(u*10)*Math.max(0,w))]);
      const pad=tabby&&((front===1&&side===-1)||(front===-1&&side===1))?'#4b4139':shape.pawPad;
      ellipsoid(foot,pad,0,-pawHeight*.89,.004,.025,.004,.024,eyeSphere).castShadow=false;
      for(let toe=-1;toe<=1;toe+=1){
        const color=tabby&&toe===side?'#a47f73':pad;
        ellipsoid(foot,color,toe*.021,-pawHeight*.91,.036,.010,.004,.013,eyeSphere).castShadow=false;
      }
      legs.push({hip,knee,foot,z,side,front,upper,lower,pawHeight});
    }
  }
  const tail=buildTail(body,coat,tabby);

  let cycle=0;
  function animate({idle=1,walk=0,run=0,dt=0,time=0,sailing=false}={}) {
    if(sailing) { idle=1; walk=run=0; }
    cycle+=dt*(walk*(tabby?9.4:8.6)+run*15.8);
    const effort=walk+run;
    body.position.y=idle*Math.sin(time*2.9)*.004+run*(.012+.012*Math.sin(2*cycle));
    body.rotation.x=-run*.048+Math.sin(2*cycle)*.019*effort;
    head.rotation.x=(tabby?.026:.019)*Math.sin(time*2.3)-body.rotation.x*.79;
    head.rotation.y=idle*(tabby?.16:.115)*Math.sin(time*(tabby?1.61:1.32));
    head.rotation.z=.025*Math.sin(time*1.45)*idle;
    const pitch=body.rotation.x, leanCos=Math.cos(pitch), leanSin=Math.sin(pitch);
    for(const {hip,knee,foot,z,side,front,upper,lower,pawHeight} of legs){
      const walkPhase=(front>0?0:1.38)+(side>0?Math.PI:0);
      const runPhase=side*front>0?0:Math.PI;
      const stride=Math.cos(cycle+walkPhase)*walk*.073+Math.cos(cycle+runPhase)*run*.125;
      const lift=Math.max(0,Math.sin(cycle+walkPhase))*walk*.045+Math.max(0,Math.sin(cycle+runPhase))*run*.080;
      const footY=pawHeight+lift-body.position.y+.001;
      const footZ=z+stride+(front<0?-.019:.014);
      const dy=leanCos*footY+leanSin*footZ-hip.position.y;
      const strideLimit = Math.sqrt(Math.max(0, (upper + lower - .003) ** 2 - dy ** 2));
      const dz = THREE.MathUtils.clamp(-leanSin*footY+leanCos*footZ-z, -strideLimit, strideLimit);
      const reach=Math.min(upper+lower-.002, Math.hypot(dy,dz));
      const kneeAngle=(front>0?-1:1)*Math.acos(THREE.MathUtils.clamp((reach*reach-upper*upper-lower*lower)/(2*upper*lower),-1,1));
      hip.rotation.x=Math.atan2(-dz,-dy)-Math.atan2(lower*Math.sin(kneeAngle),upper+lower*Math.cos(kneeAngle));
      knee.rotation.x=kneeAngle;
      foot.rotation.x=-pitch-hip.rotation.x-kneeAngle+Math.sin(cycle)*lift*.68;
    }
    const blinkAt=(time+(tabby?2.9:.54))%(tabby?5.0:6.1);
    const blink=Math.max(0,1-Math.abs(blinkAt-.095)/.095);
    for(const eye of eyes) eye.scale.y=1-blink*.93;
    tail(time,run,sailing);
  }
  animate();
  return {root,animate};
}

const boatProfile = [
  [-1.31,.035,.119],[-1.16,.28,-.003],[-.93,.53,-.14],[-.56,.688,-.186],[-.17,.737,-.203],
  [.23,.696,-.202],[.57,.58,-.15],[.91,.391,-.084],[1.16,.195,.005],[1.30,.020,.146],
];

function hullGeometry(profile, inward = false) {
  const rings = 32;
  const radial = 18;
  const stations = curveFrom(profile);
  const positions = [];
  const colors = [];
  const indices = [];
  const cream = new THREE.Color(inward ? '#ad875d' : '#a4aaa0');
  const deep = new THREE.Color(inward ? '#715841' : '#365950');
  for (let ring = 0; ring <= rings; ring += 1) {
    const t = ring / rings;
    const { x:z, y:w, z:bottom } = stations.getPoint(t);
    const top = .227 + .107 * Math.abs(z / 1.32) ** 3;
    for (let slot = 0; slot <= radial; slot += 1) {
      const angle = Math.PI * (slot / radial - .5);
      const x = Math.sin(angle) * w;
      const y = top - Math.cos(angle) ** .86 * (top - bottom);
      const shade = deep.clone().lerp(cream, THREE.MathUtils.smoothstep(y, -.19, .24));
      shade.multiplyScalar(.95 + .035 * Math.sin(slot * 1.53) + .025 * Math.sin(ring * .51 + slot));
      positions.push(x, y, z);
      colors.push(shade.r, shade.g, shade.b);
      if (ring < rings && slot < radial) {
        const a = ring * (radial + 1) + slot;
        const b = a + radial + 1;
        if (inward) indices.push(a, b + 1, a + 1, a, b, b + 1);
        else indices.push(a, a + 1, b + 1, a, b + 1, b);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function roundedTimber(width, length) {
  const shape = new THREE.Shape();
  const halfW = width / 2;
  const halfL = length / 2;
  const r = Math.min(halfW, halfL) * .22;
  shape.moveTo(-halfW + r, -halfL);
  shape.lineTo(halfW - r, -halfL);
  shape.quadraticCurveTo(halfW, -halfL, halfW, -halfL + r);
  shape.lineTo(halfW, halfL - r);
  shape.quadraticCurveTo(halfW, halfL, halfW - r, halfL);
  shape.lineTo(-halfW + r, halfL);
  shape.quadraticCurveTo(-halfW, halfL, -halfW, halfL - r);
  shape.lineTo(-halfW, -halfL + r);
  shape.quadraticCurveTo(-halfW, -halfL, -halfW + r, -halfL);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: .039, steps: 1, bevelEnabled: true, bevelSegments: 2, bevelSize: .008, bevelThickness: .006, curveSegments: 4,
  });
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

function canvasAt(u, v) {
  const strip = (1 - v) * u;
  return [
    .014 + Math.sin(u * Math.PI) * (1 - v) * .175 + Math.sin(v * 2.9) * .020,
    .77 + 1.63 * v + .07 * strip,
    -.24 - 1.14 * strip,
  ];
}

function sailGeometry() {
  const positions = [];
  const colors = [];
  const indices = [];
  const columns = 22;
  const rows = 22;
  const cotton = new THREE.Color('#e5d7b4');
  for (let row = 0; row <= rows; row += 1) {
    for (let col = 0; col <= columns; col += 1) {
      const u = col / columns;
      const v = row / rows;
      positions.push(...canvasAt(u, v));
      const fleck = .010 * Math.sin(col * 1.8 + row * 1.3) + .012 * Math.sin(col * .95 - row * 1.63);
      const light = .91 + .12 * Math.sin(u * 2.5) * (1 - v) + fleck;
      const shade = cotton.clone().multiplyScalar(light);
      colors.push(shade.r, shade.g, shade.b);
      if (row < rows && col < columns) {
        const a = row * (columns + 1) + col;
        const b = a + columns + 1;
        indices.push(a, a + 1, b + 1, a, b + 1, b);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function sampleCurve(map, count) {
  return Array.from({ length: count + 1 }, (_, i) => map(i / count));
}

export function createSailboat() {
  const root = new THREE.Group();
  const body = joint(root);
  mesh(body, hullGeometry(boatProfile), paint('#fff', .86, true));
  const inside = boatProfile.map(([z, w, bottom]) => [z * .986, w * .94, bottom + .055]);
  mesh(body, hullGeometry(inside, true), paint('#fff', .94, true));

  for (const side of [-1, 1]) {
    const topRail = boatProfile.map(([z, width]) => [side * width, .231 + .107 * Math.abs(z / 1.32) ** 3, z]);
    strand(body, '#8c7358', topRail, .033, .79);
    const accent = boatProfile.map(([z, width]) => [side * width * .998, .182 + .113 * Math.abs(z / 1.32) ** 3, z]);
    strand(body, '#a9b7a4', accent, .018, .70, 6);
  }

  const deckTones = ['#b59472','#c39d78','#b99270'];
  for (let index = 0; index < 11; index += 1) {
    const z = -.90 + index * .18;
    const width = .965 * Math.sqrt(1 - (z / 1.07) ** 2);
    mesh(body, roundedTimber(width, .164), deckTones[index % deckTones.length], 0, .111, z);
  }
  mesh(body, roundedTimber(.92, .20), '#ad7b55', 0, .239, -.77);
  mesh(body, roundedTimber(.89, .21), '#c69f72', 0, .231, .70);
  strand(body, '#89634c', [[0,.142,-1.25],[0,.227,-1.28],[0,.312,-1.31],[0,.358,-1.31]], .032);
  strand(body, '#946f51', [[0,.139,1.25],[0,.245,1.285],[0,.331,1.3],[0,.371,1.29]], .035);
  const mast = new THREE.CylinderGeometry(.029, .043, 2.28, 12);
  mesh(body, mast, '#8a644a', 0, 1.26, -.24);
  ellipsoid(body, '#b7966c', 0, 2.404, -.24, .042, .033, .042, eyeSphere);
  strand(body, '#896c50', [[0,.773,-.21],[0,.778,-.84],[0,.844,-1.414]], .025, .74);

  const fabric = joint(body);
  mesh(fabric, sailGeometry(), new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .95, side: THREE.DoubleSide,
  }));
  for (const u of [0, .33, .67, 1]) {
    strand(fabric, u > 0 && u < 1 ? '#d1bb8d' : '#bb9b70', sampleCurve(v => canvasAt(u, v * .981), 9),
      u > 0 && u < 1 ? .004 : .008, .60, 5).castShadow = false;
  }
  strand(fabric, '#c0a877', sampleCurve(u => canvasAt(u, 0), 12), .007, .83, 5).castShadow = false;
  const flagGeometry = new THREE.BufferGeometry();
  flagGeometry.setAttribute('position', new THREE.Float32BufferAttribute([
    .00,2.365,-.247, .01,2.242,-.253, .043,2.313,-.508,
  ], 3));
  flagGeometry.computeVertexNormals();
  const pennant = mesh(body, flagGeometry, new THREE.MeshStandardMaterial({ color:'#af725c', side:THREE.DoubleSide, roughness:.95 }));

  function animate({ wave, moving, sailing, time }) {
    body.rotation.z = wave * (moving && sailing ? .060 : .039);
    body.rotation.x = Math.sin(time * 1.22) * .019;
    fabric.rotation.y = (Math.sin(time * 2.1) * .021 + Math.sin(time * 2.87) * .014);
    pennant.rotation.y = Math.sin(time * 3.3) * .063;
  }
  return { root, deck: body, animate };
}
