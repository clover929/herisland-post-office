import * as THREE from './assets/three.module.js';
import { createPlayer } from './people.js';
import { createCat } from './companions.js';

const { clamp, lerp, smoothstep } = THREE.MathUtils;

function shotOf(mode, progress) {
  const p = clamp(progress, 0, 1);
  const film = mode === 'transition' || mode === 'cutscene';
  const walk = mode === 'still' ? 0 : film ? 1 - smoothstep(p,.72,.96) : 1 - smoothstep(p,.97,1);
  return { film, walk, travel: film ? smoothstep(p,0,.92) : .5 };
}

function makeShadow() {
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1,1),
    new THREE.ShaderMaterial({
      transparent:true,
      depthWrite:false,
      uniforms:{ opacity:{value:.19} },
      vertexShader:`varying vec2 positionInShadow;
        void main(){positionInShadow=2.0*uv-1.0;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader:`uniform float opacity;
        varying vec2 positionInShadow;
        void main(){float edge=1.0-smoothstep(0.05,1.0,length(positionInShadow));
          gl_FragColor=vec4(0.20,0.24,0.19,edge*edge*opacity);}
      `,
    }),
  );
  shadow.rotation.x = -Math.PI/2;
  return shadow;
}

function createWebGLActors(canvas, context) {
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha:true, antialias:true, powerPreference:'low-power' });
  renderer.setClearColor(0,0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-2,2,1.5,-1.5,.03,24);
  const warm = new THREE.DirectionalLight('#ffebc9',2.39);
  warm.position.set(3.3,5.7,4.1);
  const bounce = new THREE.DirectionalLight('#bad2d5',1.27);
  bounce.position.set(-3.4,3.7,-3.6);
  scene.add(warm,bounce,new THREE.HemisphereLight('#fff5df','#829f9d',1.77));
  const group = new THREE.Group();
  scene.add(group);
  const cast = [
    { actor:createPlayer(), x:0, z:-.02, shadowWidth:.89, shadowDepth:.76, angle:1.02 },
    { actor:createCat(false), x:-.82, z:.16, shadowWidth:.96, shadowDepth:.62, angle:1.18 },
    { actor:createCat(true), x:.70, z:.38, shadowWidth:.94, shadowDepth:.57, angle:1.27 },
  ];
  for (const member of cast) {
    const { actor,x,z,shadowWidth,shadowDepth } = member;
    const shadow = makeShadow();
    shadow.position.set(x,.008,z);
    shadow.scale.set(shadowWidth,shadowDepth,1);
    group.add(shadow,actor.root);
    actor.root.position.set(x,0,z);
  }
  let previousWidth = 0;
  let previousHeight = 0;
  let previousDensity = 0;
  canvas.dataset.introRenderer = 'webgl';
  return {
    frame({ mode,progress=0,time=0,dt=0 }={}) {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (!width || !height) return;
      const density = Math.min(window.devicePixelRatio || 1,1.75);
      if (width !== previousWidth || height !== previousHeight || density !== previousDensity) {
        renderer.setPixelRatio(density);
        renderer.setSize(width,height,false);
        previousWidth = width;
        previousHeight = height;
        previousDensity = density;
      }
      const { film,walk,travel } = shotOf(mode,progress);
      const aspect = width/height;
      const halfHeight = Math.max(film ? 1.56 : 1.19,(film ? 2.01 : 1.33)/aspect);
      camera.left = -halfHeight*aspect;
      camera.right = halfHeight*aspect;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.updateProjectionMatrix();
      const targetY = film ? 1.28 : .96;
      const pan = film ? lerp(-.19,.15,travel) : 0;
      camera.position.set(pan,film ? 2.01 : 1.74,5.9);
      camera.lookAt(pan,targetY,0);
      const traverse = Math.min(1.76,halfHeight*aspect - 1.30);
      group.position.x = film ? lerp(-.65,.73,travel)*traverse : 0;
      for (const [index,{ actor,angle }] of cast.entries()) {
        actor.root.rotation.y = film ? lerp(index ? .22 : .34,angle,walk) : angle;
        actor.animate({ idle:1-walk,walk,time:time+index*.18,dt:clamp(dt,0,.06) });
      }
      renderer.render(scene,camera);
    },
    dispose() {
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

function oval(ctx,x,y,rx,ry,color,tilt=0) {
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,tilt,0,2*Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
}
function shape(ctx,color,draw) {
  ctx.beginPath();
  draw(ctx);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}
function line(ctx,color,width,draw) {
  ctx.beginPath();
  draw(ctx);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function paintPostmaster(ctx,time,gait) {
  ctx.save();
  ctx.translate(0,Math.sin(time*18)*gait*.65);
  for(const side of [-1,1]) {
    const stride = side*Math.sin(time*9)*gait;
    const toe = side*6+stride*8;
    line(ctx,side === -1 ? '#42302a' : '#614638',6,c=>{
      c.moveTo(side*5,-27); c.lineTo(side*6+stride*5,-16); c.lineTo(toe,-4-Math.max(0,-stride)*3);
    });
    oval(ctx,toe+2,-3-Math.max(0,-stride)*3,5,2.9,'#382a27');
  }
  shape(ctx,'#49352c',c=>{
    c.moveTo(-9,-78); c.bezierCurveTo(-22,-70,-10,-58,-22,-53);
    c.bezierCurveTo(-19,-46,-9,-47,-7,-54); c.bezierCurveTo(3,-46,15,-62,10,-75);
  });
  shape(ctx,'#e3a75e',c=>{
    c.moveTo(-8,-48); c.lineTo(8,-48); c.bezierCurveTo(11,-40,17,-31,21,-22);
    c.bezierCurveTo(15,-17,-10,-17,-21,-23); c.bezierCurveTo(-14,-32,-11,-41,-8,-48);
  });
  line(ctx,'#b87e45',1.25,c=>{c.moveTo(-5,-44);c.quadraticCurveTo(-8,-28,-13,-22);});
  shape(ctx,'#dd9e58',c=>{
    c.moveTo(-8,-58);c.quadraticCurveTo(-16,-54,-11,-44);c.lineTo(11,-45);
    c.quadraticCurveTo(15,-55,8,-58);c.lineTo(2,-61);
  });
  shape(ctx,'#352b29',c=>{c.moveTo(2,-58);c.lineTo(7,-58);c.lineTo(7,-45);c.lineTo(-3,-45);});
  line(ctx,'#8a583a',1.8,c=>{c.moveTo(-8,-45);c.lineTo(10,-45);});
  oval(ctx,-5.7,-53.6,1.3,1.3,'#4b362a');
  oval(ctx,-6.5,-49.3,1.3,1.3,'#4b362a');
  const arm = Math.sin(time*9)*gait*3;
  line(ctx,'#44302a',4.6,c=>{c.moveTo(-9,-52);c.quadraticCurveTo(-14,-42,-14-arm,-37);});
  line(ctx,'#d79d5a',6,c=>{c.moveTo(-8,-55);c.lineTo(-11,-48);});
  oval(ctx,-14-arm,-36.8,2.6,2.4,'#e7aa80');
  line(ctx,'#503529',2,c=>{c.moveTo(-20-arm,-28);c.quadraticCurveTo(-19-arm,-39,-15-arm,-36);c.lineTo(-11-arm,-28);});
  shape(ctx,'#694533',c=>{c.moveTo(-22-arm,-30);c.lineTo(-11-arm,-30);c.quadraticCurveTo(-8-arm,-26,-8-arm,-22);c.quadraticCurveTo(-15-arm,-19,-23-arm,-22);});
  oval(ctx,-19-arm,-26.8,1,1,'#c9a067');
  oval(ctx,3,-67.4,11.7,13,'#edb489',.06);
  oval(ctx,0,-67.4,3.3,4.15,'#dfa17b');
  oval(ctx,8.6,-74,6.2,6.1,'#efba8c');
  oval(ctx,14.1,-66.2,2.65,2.1,'#ecad7e');
  shape(ctx,'#483127',c=>{c.moveTo(-9,-66);c.quadraticCurveTo(-13,-85,5,-86);c.quadraticCurveTo(14,-86,13,-74);c.quadraticCurveTo(10,-81,6,-79);c.quadraticCurveTo(2,-71,-9,-66);});
  oval(ctx,9.5,-68.7,3.8,3.3,'#47342d',-.26);
  oval(ctx,9.8,-68.8,2.7,2.45,'#f3d59d',-.25);
  oval(ctx,11,-68.8,1.4,2.0,'#3b302e');
  line(ctx,'#48372f',1.15,c=>{c.moveTo(2,-70.1);c.lineTo(6,-70);c.moveTo(10,-62);c.quadraticCurveTo(14,-61.8,14.5,-63.2);});
  oval(ctx,-1.2,-82.4,14.6,6.3,'#3f3130',-.43);
  oval(ctx,-5,-86.9,2.2,1.2,'#3c2e29',.55);
  ctx.restore();
}

function paintCat(ctx,scale,tabby,time,gait) {
  ctx.save();
  ctx.scale(scale,scale);
  const coat = tabby ? '#f2eadb' : '#66717b';
  const dark = tabby ? '#5c4740' : '#495660';
  line(ctx,dark,4,c=>{c.moveTo(-13,-12);c.bezierCurveTo(-23,-18,-28,-14+Math.sin(time*4)*2,-26,-27);});
  for (const side of [-1,1]) {
    for (const curve of [-1,1]) {
      const x = side*10;
      const step = Math.sin(time*10+(side+curve)*1.8)*gait;
      line(ctx,curve===1 ? coat : dark,4.1,c=>{c.moveTo(x-2*curve,-12);c.lineTo(x+4*step-2*curve,-3-Math.max(0,-step)*2.8);});
    }
  }
  oval(ctx,0,-12,17,7.2,coat,-.11);
  if (tabby) {
    oval(ctx,-4.5,-16.3,12.1,3.3,dark,-.06);
    line(ctx,'#a18062',1.2,c=>{c.moveTo(-7,-19);c.quadraticCurveTo(-11,-16,-10,-15);c.moveTo(-2,-19.4);c.lineTo(-4,-15.2);});
  }
  oval(ctx,13,-16.3,9.8,8.5,coat,.18);
  shape(ctx,dark,c=>{c.moveTo(6,-21);c.quadraticCurveTo(6,-28,8,-29);c.lineTo(13,-23);c.lineTo(18,-24);c.quadraticCurveTo(19,-28,21,-27);c.lineTo(22,-20);});
  if (tabby) {
    oval(ctx,13,-21.8,6.3,2.8,dark,.09);
    line(ctx,coat,2,c=>{c.moveTo(16,-24);c.lineTo(18,-19);});
    oval(ctx,19.9,-13.4,3.1,2.2,'#eee5d8');
  }
  oval(ctx,19.3,-17.8,1.9,1.6,tabby?'#a6a153':'#caa860');
  oval(ctx,20,-17.9,.74,1.36,'#363232');
  oval(ctx,23.1,-15.4,1.15,.73,tabby?'#976f60':'#3c454d');
  ctx.restore();
}

function createPaintedActors(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.dataset.introRenderer = ctx ? 'canvas' : 'unavailable';
  return {
    frame({ mode,progress=0,time=0 }={}) {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (!ctx || !width || !height) return;
      const density = Math.min(window.devicePixelRatio || 1,1.75);
      const pixelsWide = Math.round(width*density), pixelsHigh = Math.round(height*density);
      if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
      if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
      ctx.setTransform(density,0,0,density,0,0);
      ctx.clearRect(0,0,width,height);
      const { film,walk,travel } = shotOf(mode,progress);
      const scale = Math.min(height/(film?138:109),width/(film?184:124));
      const offset = film ? lerp(-.25,.29,travel) * Math.max(0,width-116*scale) : 0;
      ctx.save();
      ctx.translate(width*.50+offset,height*(film?.81:.96));
      ctx.scale(scale,scale);
      oval(ctx,-38,0,16,2.4,'rgba(55,66,58,.20)');
      oval(ctx,0,0,13,2.4,'rgba(55,66,58,.22)');
      oval(ctx,34,0,16,2.6,'rgba(55,66,58,.22)');
      ctx.save();
      ctx.translate(-38,-1.5);
      paintCat(ctx,.78,false,time,walk);
      ctx.restore();
      paintPostmaster(ctx,time,walk);
      ctx.save();
      ctx.translate(35,0);
      paintCat(ctx,.81,true,time+.17,walk);
      ctx.restore();
      ctx.restore();
    },
    dispose() {},
  };
}

export function createIntroActors(canvas) {
  const context = canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  return context ? createWebGLActors(canvas,context) : createPaintedActors(canvas);
}
