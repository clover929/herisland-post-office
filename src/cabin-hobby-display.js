import * as THREE from './assets/three.module.js';
import { part } from './props.js';

const hoop = new THREE.TorusGeometry(1, .064, 8, 32);
const spool = new THREE.CylinderGeometry(1, 1, 1, 20);

const ukuleleShape = new THREE.Shape();
ukuleleShape.moveTo(0, -.142);
ukuleleShape.bezierCurveTo(-.18, -.142, -.192, -.044, -.152, .026);
ukuleleShape.bezierCurveTo(-.117, .085, -.149, .107, -.114, .149);
ukuleleShape.bezierCurveTo(-.070, .200, .069, .200, .114, .149);
ukuleleShape.bezierCurveTo(.149, .107, .119, .085, .152, .026);
ukuleleShape.bezierCurveTo(.192, -.044, .18, -.142, 0, -.142);
const ukuleleBody = new THREE.ExtrudeGeometry(ukuleleShape, { depth: .058, bevelThickness: .008, bevelSize: .009, bevelSegments: 2 });

const star = new THREE.Shape();
for (let i = 0; i < 10; i += 1) {
  const theta = i * Math.PI / 5 + Math.PI / 2;
  const radius = i % 2 ? .046 : .09;
  star[i ? 'lineTo' : 'moveTo'](Math.cos(theta) * radius, Math.sin(theta) * radius);
}
star.closePath();
const starCookie = new THREE.ExtrudeGeometry(star, { depth: .021, bevelThickness: .006, bevelSize: .008, bevelSegments: 2 });

export function createCabinHobbyDisplay(wall, { box, oval, cylinder, place, props }) {
  const makeGroup = (parent, x = 0, y = 0, z = 0) => {
    const model = new THREE.Group();
    model.position.set(x, y, z);
    parent.add(model);
    return model;
  };
  const ring = (model, color, x, y, z, rx, ry, rz = rx) => place(model, hoop, color, x, y, z, rx, ry, rz);
  const disk = (model, color, x, y, z, radius, depth) =>
    place(model, spool, color, x, y, z, radius, depth, radius).rotateX(Math.PI / 2);

  function watercolor(model) {
    const painting = makeGroup(model,-.208,.244,.107);
    painting.rotation.x = -.08;
    box(painting,'#976e51',0,0,0,.40,.373,.052);
    box(painting,'#eae1bf',0,0,.031,.366,.339,.014);
    box(painting,'#a6c1c0',0,.043,.040,.318,.208,.009);
    box(painting,'#719c9d',0,-.061,.046,.318,.091,.008);
    box(painting,'#c5bb92',0,-.117,.049,.318,.057,.009);
    for (let edge=0; edge<5; edge++) {
      oval(painting,'#e5dcc3',-.112+edge*.050,-.080+(edge%2)*.018,.053,.041,.005,.006);
    }
    const palette = makeGroup(model,.192,.130,.209);
    palette.rotation.z = -.16;
    oval(palette,'#dec491',0,0,0,.125,.091,.024);
    for (const [i,color] of ['#789aa8','#9fa778','#ac6c65','#cf9f63','#f1e3bf'].entries()) {
      const angle = i * .9 + .20;
      oval(palette,color,Math.cos(angle)*.082,Math.sin(angle)*.056,.023,.017,.014,.009);
    }
    const brush = makeGroup(model,.304,.220,.237);
    brush.rotation.z = -.43;
    cylinder(brush,'#a36e50',0,0,0,.011,.185);
    cylinder(brush,'#cbbba0',0,.098,0,.015,.032);
    oval(brush,'#486f71',0,.131,0,.015,.036,.012);
  }

  function crochet(model) {
    for (const [x,y,z,size,color] of [[-.181,.134,.132,.132,'#bf7887'],[.071,.100,.201,.097,'#9394ad']]) {
      oval(model,color,x,y,z,size,size*.88,size*.83);
      for (let i=0; i<7; i++) {
        ring(model,i%2 ? '#dfa8b3' : color,x,y,z,size*.97,size*.84,size*.87).rotation.set(i*.72,.18+i*.43,.10);
      }
    }
    const needle=makeGroup(model,.241,.198,.211);
    needle.rotation.z=-.38;
    cylinder(needle,'#ae8256',0,0,0,.015,.22);
    cylinder(needle,'#e1be85',0,.125,0,.010,.08);
    const hook=ring(needle,'#dfbc84',-.007,.157,0,.018,.023,.034);
    hook.rotation.z=.47;
    oval(model,'#d8afbb',.031,.022,.248,.176,.021,.097);
  }

  function ukulele(model) {
    const instrument=makeGroup(model,-.02,.192,.158);
    instrument.rotation.z=-.20;
    place(instrument,ukuleleBody,'#ae7047',0,0,0,1,1,1);
    oval(instrument,'#c68d58',0,-.014,.069,.135,.130,.009);
    disk(instrument,'#563f36',0,.057,.079,.047,.010);
    ring(instrument,'#e6be84',0,.057,.087,.050,.050);
    box(instrument,'#835b44',0,.254,.043,.060,.279,.066);
    box(instrument,'#a67152',0,.393,.043,.101,.068,.074);
    box(instrument,'#825138',0,-.082,.088,.116,.028,.021);
    for (const x of [-.019,-.006,.006,.019]) box(instrument,'#ece0ac',x,.149,.086,.003,.441,.003);
    for (let i=0; i<4; i++) {
      box(instrument,'#d5ab76',0,.170+i*.040,.083,.062,.003,.007);
      oval(instrument,'#e1c39a',i%2 ? .058 : -.058,.374+Math.floor(i/2)*.029,.054,.022,.009,.014);
    }
  }

  function photography(model) {
    const camera=makeGroup(model,-.03,.157,.154);
    camera.rotation.y=.13;
    box(camera,'#434e4c',0,0,0,.456,.213,.160);
    box(camera,'#b9ae90',0,.092,0,.463,.043,.166);
    box(camera,'#ac9e83',0,-.095,0,.459,.029,.167);
    box(camera,'#c5b99b',.031,.127,.011,.105,.060,.106);
    box(camera,'#6d9693',-.133,.051,.087,.073,.038,.015);
    disk(camera,'#777c70',-.016,-.006,.108,.109,.046);
    disk(camera,'#3f4948',-.016,-.006,.158,.086,.079);
    disk(camera,'#6a9b9d',-.016,-.006,.203,.057,.009);
    disk(camera,'#9ab8ad',-.029,.012,.210,.017,.006);
    cylinder(camera,'#d9c9a7',.146,.126,.015,.022,.013);
    cylinder(model,'#c89b61',.301,.070,.199,.039,.102);
    cylinder(model,'#777e72',.301,.127,.199,.041,.021);
  }

  function baking(model) {
    const tray=makeGroup(model,-.040,.145,.162);
    tray.rotation.x=-.48;
    box(tray,'#8e9391',0,0,0,.56,.312,.027);
    box(tray,'#dfc3a0',0,0,.021,.510,.261,.013);
    for (const [x,y] of [[-.178,-.058],[.173,-.053],[.058,.066]]) {
      disk(tray,'#bf8c59',x,y,.038,.060,.022);
      oval(tray,'#785a44',x-.013,y+.012,.049,.010,.008,.005);
      oval(tray,'#785a44',x+.016,y-.013,.049,.009,.007,.005);
    }
    place(tray,starCookie,'#cd9a61',-.065,.048,.031,.75,.75,.91);
    const pin=makeGroup(model,.104,.292,.144);
    pin.rotation.z=-1.32;
    cylinder(pin,'#ad7651',0,0,0,.048,.256);
    for (const direction of [-1,1]) cylinder(pin,'#d0a679',0,direction*.171,0,.022,.095);
  }

  function electronics(model) {
    box(model,'#779385',0,.027,.159,.53,.044,.258);
    const robot=makeGroup(model,-.073,.167,.151);
    box(robot,'#78988e',0,-.043,0,.189,.138,.122);
    box(robot,'#8ca7a6',0,.100,0,.235,.150,.154);
    box(robot,'#3c605b',0,.102,.084,.180,.093,.026);
    for (const x of [-.066,.066]) {
      box(robot,'#b7cd9e',x*.72,.106,.102,.032,.023,.015);
      box(robot,'#9d8faa',x,-.140,.015,.057,.060,.109);
      box(robot,'#789a9c',x*1.74,-.041,0,.046,.106,.066).rotation.z=x*6;
    }
    cylinder(robot,'#a09ba2',0,.202,0,.012,.073);
    oval(robot,'#c2ac72',0,.247,0,.024,.024,.024);
    for (const [i,color] of ['#bb8570','#859ba6','#c6a877'].entries()) {
      box(model,color,.154+i*.047,.055,.202,.050,.043,.072);
      oval(model,'#d7c1a2',.154+i*.047,.080,.201,.015,.009,.015);
    }
  }

  function gardening(model) {
    const plant=makeGroup(model,-.148,.008,.159);
    const parts=[part(props.pot,'#ac775c',[0,0,0],[.24,.189,.24]),part(props.dirt,'#75654d',[0,.134,0],[.216,.16,.216])];
    for (let i=0; i<8; i++) {
      const turn=i*2.399;
      const spread=.030+i*.007;
      parts.push(part(props.leaf,['#748e66','#9cab7e','#668975'][i%3],[Math.sin(turn)*spread,.238+.023*i,Math.cos(turn)*spread],
        [.090,.134,.066],[.18+Math.sin(turn)*.55,turn,.23*Math.cos(turn)]));
    }
    props.add(plant,parts);
    const can=makeGroup(model,.175,.008,.170);
    cylinder(can,'#79968c',0,.098,0,.100,.170);
    cylinder(can,'#99aa8c',0,.185,0,.074,.022);
    ring(can,'#819b8b',-.067,.119,0,.101,.085,.120);
    cylinder(can,'#78998f',.110,.126,0,.021,.188).rotation.z=-.90;
    disk(can,'#acbb9d',.189,.192,.010,.035,.024).rotation.z=.49;
  }

  function collecting(model) {
    const casework=makeGroup(model,0,.202,.146);
    casework.rotation.x=-.14;
    box(casework,'#9e7557',0,0,0,.58,.368,.057);
    box(casework,'#778e7f',0,0,.034,.526,.314,.024);
    for (const [x,y,color] of [[-.154,.079,'#cbac69'],[0,.086,'#8dadaa'],[.148,.060,'#bb8272'],[-.089,-.067,'#9d9bb1'],[.123,-.075,'#dfbe83']]) {
      disk(casework,'#ded1a4',x,y,.051,.043,.013);
      disk(casework,color,x,y,.060,.033,.016);
      ring(casework,'#e7d2a1',x,y,.070,.024,.026);
    }
  }

  function tennis(model) {
    const racket=makeGroup(model,-.038,.333,.160);
    racket.rotation.z=-.49;
    ring(racket,'#a98959',0,0,0,.126,.159,.222);
    ring(racket,'#d1ba83',0,0,.015,.118,.148,.144);
    for (const x of [-.080,-.040,0,.040,.080]) {
      box(racket,'#e2dbc1',x,0,0,.004,.28*Math.sqrt(1-(x/.116)**2),.006);
    }
    for (const y of [-.096,-.054,0,.054,.096]) {
      box(racket,'#e2dbc1',0,y,.003,.214*Math.sqrt(1-(y/.144)**2),.004,.006);
    }
    box(racket,'#a88457',0,-.202,0,.043,.124,.040);
    box(racket,'#5e7464',0,-.284,0,.050,.093,.044);
    for (const [x,z] of [[.211,.173],[.292,.225]]) {
      oval(model,'#b8bb75',x,.049,z,.048,.047,.045);
      ring(model,'#e0d7a3',x,.049,z,.042,.033,.040).rotation.y=.52+x;
    }
  }

  const makers={ watercolor, crochet, ukulele, photography, baking, electronics, gardening, collecting, tennis };
  const hidden = makeGroup(wall);
  hidden.visible = false;
  const models = new Map(Object.entries(makers).map(([id, make]) => {
    const model=makeGroup(hidden);
    model.name=`hobby-object:${id}`;
    make(model);
    return [id, model];
  }));
  const slots = [.009,-.607].flatMap(shelfY => [-.605,.605].map(x => {
    box(wall,'#a47c57',x,shelfY-.022,.276,1.155,.056,.360);
    box(wall,'#ba946a',x,shelfY-.026,.452,1.17,.067,.028);
    return makeGroup(wall,x,shelfY,.130);
  }));
  const selected = Array(slots.length);
  return (displays) => {
    for (const [index,slot] of slots.entries()) {
      const id = displays[index]?.id;
      if (selected[index] === id) continue;
      selected[index] = id;
      slot.clear();
      const model = models.get(id);
      if (model) slot.add(model.clone(true));
    }
  };
}
