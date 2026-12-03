import * as THREE from './assets/three.module.js';

const ease=(lo,hi,n)=>THREE.MathUtils.smoothstep(n,lo,hi);
export const Sports = { minX:-50,maxX:-14,minZ:-111,maxZ:-89,x:-32,z:-100 };
export const sportsOutline=[[Sports.minX,Sports.minZ],[Sports.maxX,Sports.minZ],[Sports.maxX,Sports.maxZ],[Sports.minX,Sports.maxZ]];
export const inSports=(x,z)=>x>Sports.minX&&x<Sports.maxX&&z>Sports.minZ&&z<Sports.maxZ;
const outside=(x,z,minX,maxX,minZ,maxZ)=>Math.hypot(Math.max(0,minX-x,x-maxX),Math.max(0,minZ-z,z-maxZ));

function profile(nodes,width,shoulder,color) {
  const curve=new THREE.CatmullRomCurve3(nodes.map(([x,z,y])=>new THREE.Vector3(x,y,z)));
  const samples=curve.getSpacedPoints(Math.ceil(curve.getLength()/.39));
  const extents=new THREE.Box3().setFromPoints(samples);
  return {width,shoulder,color,samples,extents,points:nodes.map(([x,z])=>[x,z])};
}

export const waterfallRidge=profile([
  [-32.0,-35.1,2.73],[-35.2,-36.45,3.28],[-38.3,-37.85,3.91],[-41.0,-39.72,4.37],
  [-43.55,-41.10,4.82],[-45.07,-43.30,5.23],[-45.36,-46.30,5.69],[-44.82,-49.48,6.16],
  [-42.10,-51.55,6.64],[-37.72,-51.89,7.08],[-34.4,-50.76,7.24],
],1.68,5.85,'#c6ae88');
export const coopSlope=profile([
  [-34.4,-50.76,7.24],[-34.2,-54.4,6.70],[-36.35,-57.8,5.98],[-39.5,-60.06,5.16],[-41.25,-59.3,4.75],
  [-41.72,-56.78,4.31],[-43.5,-54.74,3.82],[-45.7,-54.70,3.49],
],1.75,5.1,'#c9b18e');
export const pastureBypass=profile([
  [-45.7,-54.70,3.49],[-50,-54.65,3.53],[-54.6,-55,3.60],[-55.95,-57.70,3.79],
  [-56.4,-60.80,4.09],[-56.6,-62.6,4.26],[-59.2,-64.70,4.63],
],1.75,3.8,'#c7af88');
export const pastureEntry=profile([
  [-59.2,-64.70,4.63],[-62.15,-66.65,4.66],[-65.4,-66.7,4.66],
],1.28,3.12,'#bdae8c');
export const coopGate=profile([[-45.7,-54.70,3.49],[-45.7,-55.72,3.46],[-45.7,-56.80,3.44],[-45.7,-58.22,3.46]],1.67,2.3,'#c9b58e');
const mountainFork=profile([
  [-36.35,-57.8,5.98],[-34.74,-60.8,5.26],[-35.3,-62.7,4.94],[-36.9,-62.1,4.66],
],1.35,3.62,'#c4b693');
export const mountainRoute=profile([
  [-36.9,-62.1,4.66],[-36.45,-64.5,4.6],[-37.0,-66.2,4.7],[-39.15,-68.8,4.94],
  [-42.7,-72.6,5.59],[-46.2,-76.2,6.25],[-49.8,-78.0,6.81],[-52.3,-78.3,7.02],[-54.2,-80.5,7.10],
],1.38,5.10,'#c4b88d');
export const westRanchRoad=profile([
  [-56.6,-62.6,4.26],[-55.68,-66.13,4.38],[-55.51,-68.5,4.72],[-55.8,-71.5,5.20],[-56.4,-74.6,5.74],
  [-55.85,-76.42,6.10],[-55.53,-78.7,6.65],[-54.2,-80.5,7.10],
],1.42,5.10,'#c2ae89');
const orchardEntrance=profile([
  [-54.2,-80.5,7.10],[-57.7,-84.8,6.10],[-62.7,-87.12,5.18],[-65.8,-88.3,4.97],
  [-68.7,-88.0,4.88],[-71.83,-86.53,4.85],[-75.3,-86.28,4.82],
],1.86,4.98,'#cbb791');
const orchardOutsidePasture=profile([
  [-57.7,-84.8,6.10],[-61.3,-83.93,5.78],[-66.1,-84.15,5.20],[-68.0,-86.2,5.00],[-68.7,-88.0,4.88],
],1.49,3.8,'#bfb18e');
export const sportsApproach=profile([
  [-39.15,-68.8,4.94],[-36.1,-70.0,5.11],[-33.25,-72.65,5.12],[-32.15,-76.4,4.65],
  [-31.20,-80.25,3.94],[-29.9,-84.3,3.12],[-29.75,-88.35,2.44],[-29.8,-92.35,2.25],
],2.12,4.95,'#cbb994');
export const sportsOrchardLink=profile([
  [-57.7,-84.8,6.10],[-56.0,-87.4,5.5],[-55.7,-91.8,4.58],[-54.9,-96.25,3.63],
  [-53.0,-99.83,2.79],[-49.65,-102.7,2.17],[-46.8,-103.0,2.12],
],1.68,4.4,'#c8b991');
export const gradingTrails=[waterfallRidge,coopSlope,pastureBypass,coopGate,mountainFork,pastureEntry,sportsApproach,sportsOrchardLink];
const gradedRoads=[...gradingTrails,mountainRoute,westRanchRoad,orchardEntrance,orchardOutsidePasture];

function gradeAt(road,x,z) {
  const {extents,shoulder,samples}=road;
  if(x<extents.min.x-shoulder||x>extents.max.x+shoulder||z<extents.min.z-shoulder||z>extents.max.z+shoulder)return null;
  let nearest=shoulder*shoulder,grade;
  for(let i=1;i<samples.length;i++) {
    const a=samples[i-1],b=samples[i];
    const dx=b.x-a.x,dz=b.z-a.z;
    const t=THREE.MathUtils.clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1);
    const sq=(x-a.x-dx*t)**2+(z-a.z-dz*t)**2;
    if(sq>=nearest)continue;
    nearest=sq;
    grade=THREE.MathUtils.lerp(a.y,b.y,t);
  }
  if(grade===undefined)return null;
  const distance=Math.sqrt(nearest);
  const strength=1-ease(road.width*.46,shoulder,distance);
  return {grade,strength,distance};
}

export function sportsDeckHeight(x,z) {
  return 2.22+(x-Sports.x)*.006+(z-Sports.z)*.007;
}
export function gradedGround(x,z,previous,wet) {
  if(z>-27||z<-117||x<-83||x>0)return previous;
  if(wet(x,z,.49))return previous;
  const apron=outside(x,z,Sports.minX,Sports.maxX,Sports.minZ,Sports.maxZ);
  const coopApron=outside(x,z,-54.05,-42.95,-67.10,-56.76);
  let surface=previous;
  if(apron<5.5)surface=THREE.MathUtils.lerp(surface,sportsDeckHeight(x,z),1-ease(0,5.5,apron));
  if(coopApron<3.90)surface=THREE.MathUtils.lerp(surface,3.47-(z+56.8)*.014+(x+46.9)*.008,1-ease(.15,3.9,coopApron));
  let top=null;
  for(const road of gradedRoads) {
    const hit=gradeAt(road,x,z);
    if(hit&&(!top||hit.strength>top.strength||hit.strength===top.strength&&hit.distance<top.distance))top=hit;
  }
  const preserveCoopPlatform=ease(.06,1.12,coopApron);
  return top?THREE.MathUtils.lerp(surface,top.grade,top.strength*preserveCoopPlatform):surface;
}

export function isGradedWalkway(x,z,extra=0) {
  for(const road of gradedRoads) {
    const {extents,width,samples}=road;
    const reach=width*.55+extra;
    if(x<extents.min.x-reach||x>extents.max.x+reach||z<extents.min.z-reach||z>extents.max.z+reach)continue;
    if(samples.some(p=>(x-p.x)**2+(z-p.z)**2<reach*reach))return true;
  }
  return false;
}
