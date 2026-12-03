import * as THREE from './assets/three.module.js';

const color = value => new THREE.Color(value);
const noiseSource = `
  float seed(vec2 p) {
    vec3 h = fract(vec3(p.xyx) * .1031);
    h += dot(h, h.yzx + 33.33);
    return fract((h.x + h.y) * h.z);
  }
  float pigmentNoise(vec2 p) {
    vec2 tile = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(seed(tile), seed(tile + vec2(1.0, 0.0)), f.x),
               mix(seed(tile + vec2(0.0, 1.0)), seed(tile + 1.0), f.x), f.y);
  }
  float dab(vec2 p) {
    vec2 tile = floor(p);
    vec2 f = fract(p) - .5;
    f += vec2(seed(tile + 8.4), seed(tile + 21.7)) * .41 - .205;
    f.x += f.y * (seed(tile + 7.6) - .5) * .46;
    float width = mix(.26, .51, seed(tile + 3.7));
    float height = mix(.11, .25, seed(tile + 5.3));
    f.y += sin(f.x * 6.0 + tile.x * .73) * .043;
    float core = 1.0 - smoothstep(.50, 1.03, length(f / vec2(width, height)));
    return core * mix(.25, 1.0, seed(tile + 10.7));
  }
`;

const palette = Object.fromEntries(Object.entries({
  morning: [
    '#6297ca','#acc4d8','#f3e6d7','#b6cbd7',
    '#629e9b','#6c9cbb','#e1e3ce','#fff1d6','#e2edfa','#a8a5b1',
  ],
  afternoon: [
    '#6195c4','#b4c7d5','#f1dfcb','#bbcbd6',
    '#5e9697','#719fb6','#dce1ca','#ffe9cc','#deebf7','#ac9fae',
  ],
  evening: [
    '#818eaf','#d3b7b5','#efd0bd','#d3b7b5',
    '#738f9d','#939eb2','#e4d3bb','#ffd7b0','#aebddc','#a193a6',
  ],
  rain: [
    '#8a9fb3','#b3bfc5','#d0d2ca','#b3bfc5',
    '#709495','#8ca6ac','#c7d8c9','#ece2cd','#c7d7e3','#9fa3ac',
  ],
  rainyEvening: [
    '#7988a6','#b8a9b5','#d6c0bd','#b8a9b5',
    '#687e8b','#8b96a8','#d2c7c0','#efd0ba','#acb8d1','#938d9f',
  ],
}).map(([key, values]) => [key, values.map(color)]));

function makeSky() {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      top: { value: palette.morning[0].clone() },
      bottom: { value: palette.morning[1].clone() },
      cloudTint: { value: palette.morning[2].clone() },
      moisture: { value: 0 },
    },
    side: THREE.BackSide,
    depthWrite: false,
    fragmentShader: `
      uniform vec3 top, bottom, cloudTint;
      uniform float moisture;
      varying vec3 ray;
      ${noiseSource}
      float cloudMass(vec3 direction, float center, float height, float width, float depth, float grain) {
        float angle = atan(direction.x, -direction.z);
        float offset = atan(sin(angle - center), cos(angle - center));
        vec2 shape = vec2(offset / width, (direction.y - height + offset * .10) / depth);
        return 1.0 - smoothstep(.29, 1.13, length(shape) + grain * .58);
      }
      void main() {
        vec3 dir = normalize(ray);
        float y = dir.y;
        vec2 domain = dir.xz * (2.7 / (.54 + max(y, 0.0)));
        vec2 cloudUV = domain * vec2(1.01, 1.38) + vec2(y * 2.1, -y * 5.4);
        float shape = pigmentNoise(cloudUV) * .54 +
                      pigmentNoise(cloudUV * 2.19 + 19.7) * .285 +
                      pigmentNoise(cloudUV * 4.66 - 4.3) * .128 +
                      pigmentNoise(cloudUV * 9.6 + 7.7) * .047;
        float layer = smoothstep(.006, .073, y) * (1.0 - smoothstep(.55, .95, y));
        float ragged = pigmentNoise(cloudUV * 3.4) - .44;
        float shaped = max(
          cloudMass(dir, -.31, .087, .217, .053, ragged),
          cloudMass(dir, .20, .066, .233, .040, ragged)
        );
        shaped = max(shaped, cloudMass(dir, 1.49, .113, .34, .073, ragged));
        float cloud = max(shaped * (shape * .85 + .21),
          smoothstep(.55 - moisture * .105, .75 - moisture * .12, shape)) * layer;
        float milkyRim = smoothstep(.44, .65, shape) * layer;
        vec3 field = mix(bottom, top, smoothstep(-.011, .139, y));
        vec2 brushing = domain * vec2(15.0, 39.0) + vec2(y * 59.0, y * 88.0);
        float thinFleck = dab(brushing);
        float glaze = (pigmentNoise(brushing * vec2(.13,.19)) - .5) * .045;
        vec3 air = mix(field * (1.0 + glaze), cloudTint, min(.90, milkyRim * .11 + cloud * 1.06));
        air = mix(air, cloudTint * vec3(.95, .99, 1.04), thinFleck * (.065 + cloud * .13) * layer);
        gl_FragColor = vec4(air, 1.0);
        #include <colorspace_fragment>
      }`,
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(148, 32, 20), material);
  sky.renderOrder = -20;
  return sky;
}

function makeWater() {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      shallow: { value: palette.morning[4].clone() },
      deep: { value: palette.morning[5].clone() },
      foam: { value: palette.morning[6].clone() },
      horizon: { value: palette.morning[3].clone() },
      waterLevel: { value: -.57 },
    },
    vertexShader: `
      varying vec2 world;
      varying float viewDepth;
      void main() {
        vec4 location = modelMatrix * vec4(position, 1.0);
        world = location.xz;
        vec4 view = viewMatrix * location;
        viewDepth = -view.z;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      uniform float time, waterLevel;
      uniform vec3 shallow, deep, foam, horizon;
      varying vec2 world;
      varying float viewDepth;
      ${noiseSource}
      void main() {
        vec2 p = world;
        float distanceWash = smoothstep(10.0, 62.0, viewDepth);
        float washPattern = pigmentNoise(p * vec2(.12, .27) + vec2(0.0, time * .052));
        float curl = sin(p.x * .56 + p.y * .16) * .39 + sin(p.x * .14 - p.y * .85) * .18;
        vec2 wave = vec2(p.x + time * .14, p.y + curl + time * .058);
        float longDab = dab(wave * vec2(.57, 3.6));
        float shortDab = dab((wave + vec2(.31, .22)) * vec2(1.32, 7.5));
        float dabs = .68 * longDab + .32 * shortDab;
        float filtering = 1.0 - smoothstep(12.0, 65.0, viewDepth);
        float fleck = dabs * (.43 + .57 * filtering) * (washPattern * .60 + .39);
        vec3 wash = mix(shallow, deep, .15 + .53 * distanceWash + (washPattern - .5) * .32);
        wash *= 1.0 + (pigmentNoise(p * vec2(.44, 1.24)) - .5) * .13;
        vec3 water = mix(wash, foam, fleck * .64);
        water += vec3(.047, .035, .013) * longDab * filtering * (1.0 - washPattern);

        vec2 coast = (p + vec2(3.0, 5.0)) / vec2(28.0, 27.0);
        float angle = atan(coast.y, coast.x);
        float bank = 1.0 + .04 * sin(angle * 3.0 + .7) + .037 * cos(angle * 5.0 + .4) + .014 * sin(angle * 9.0);
        float radius = length(coast) / bank;
        float drift = .006 * sin(angle * 17.0 + time * .54) + (washPattern - .5) * .009;
        float rim = 1.0 - smoothstep(.002, .036, abs(radius - (.978 - (waterLevel + .57) * .25) + drift));
        water = mix(water, foam * vec3(.93, 1.0, .94), rim * (.12 + dabs * .22));
        gl_FragColor = vec4(mix(water, horizon, smoothstep(32.0, 124.0, viewDepth)), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(450, 450), material);
  water.rotation.x = -Math.PI / 2;
  water.position.y = -.57;
  return water;
}

export function createAtmosphere(scene, sunlight, ambient) {
  const sky = makeSky();
  const water = makeWater();
  scene.add(sky, water);
  const skyTone = sky.material.uniforms;
  const seaTone = water.material.uniforms;

  function update({ phase, weather, tide, time, blend }) {
    const wet = weather === 'rain';
    const dark = phase === 'evening';
    const colors = palette[wet ? dark ? 'rainyEvening' : 'rain' : phase] || palette.morning;
    const channels = [
      skyTone.top.value, skyTone.bottom.value, skyTone.cloudTint.value, scene.fog.color,
      seaTone.shallow.value, seaTone.deep.value, seaTone.foam.value, sunlight.color, ambient.color, ambient.groundColor,
    ];
    channels.forEach((channel, index) => channel.lerp(colors[index], blend));
    seaTone.horizon.value.copy(scene.fog.color);
    skyTone.moisture.value = THREE.MathUtils.lerp(skyTone.moisture.value, wet ? 1 : 0, blend);
    seaTone.time.value = time;
    sunlight.intensity = THREE.MathUtils.lerp(sunlight.intensity, wet ? .79 : dark ? 1.32 : 1.87, blend);
    ambient.intensity = THREE.MathUtils.lerp(ambient.intensity, dark ? 1.56 : 1.81, blend);
    water.position.y = THREE.MathUtils.lerp(water.position.y, tide === 'high' ? -.32 : -.69, blend);
    seaTone.waterLevel.value = water.position.y;
  }

  return { update, sky, water };
}

function brushTile() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  let seed = 1891837;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 415; i += 1) {
    const x = random() * size;
    const y = random() * size;
    const spread = 3.8 + random() ** 1.5 * 18.5;
    const width = .74 + spread * (.14 + random() * .11);
    const angle = random() * 2.55 - 1.275;
    const light = random() > .54;
    const tint = light ? '#dedede' : '#272727';
    const alpha = .11 + random() * .27;
    const bristles = 1 + Math.floor(random() * 4);
    for (let wrapX = -1; wrapX <= 1; wrapX += 1) {
      for (let wrapY = -1; wrapY <= 1; wrapY += 1) {
        const px = x + size * wrapX;
        const py = y + size * wrapY;
        if (px < -spread || px > size + spread || py < -spread || py > size + spread) continue;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle);
        ctx.fillStyle = tint;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(-spread * .61, width * .28);
        ctx.bezierCurveTo(-spread * .46, -width * .51, spread * .20, -width * .62, spread * .57, -width * .06);
        ctx.bezierCurveTo(spread * .79, width * .18, -spread * .2, width * .60, -spread * .61, width * .28);
        ctx.fill();
        for (let j = 0; j < bristles; j += 1) {
          ctx.fillStyle = light ? '#ffffff' : '#0c0c0c';
          ctx.globalAlpha = alpha * (.33 + j * .09);
          const bristleY = (j * .27 - .31) * width;
          ctx.fillRect(-spread * .49, bristleY, spread * (1.03 - j * .107), .49);
        }
        ctx.restore();
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

export function applyPaintSurface(scene) {
  const brush = brushTile();
  const processed = new Set();

  scene.traverse(object => {
    if (!object.isMesh) return;
    for (const material of [object.material].flat()) {
      if (!material.isMeshStandardMaterial || processed.has(material)) continue;
      processed.add(material);
      const kind = material.userData.paintSurface || 'object';
      const heavy = kind === 'terrain' || kind === 'path';
      const trail = kind === 'path';
      const strength = kind === 'terrain' ? .78 : kind === 'path' ? .54 : .28;

      material.onBeforeCompile = shader => {
        shader.uniforms.pigmentDabs = { value: brush };
        const trailVarying = trail ? '\nvarying float pigmentTrail;' : '';
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 pigmentPosition;' + trailVarying)
          .replace('#include <worldpos_vertex>', `
            #include <worldpos_vertex>
            vec4 pigmentPoint = vec4(transformed, 1.0);
            #ifdef USE_INSTANCING
              pigmentPoint = instanceMatrix * pigmentPoint;
            #endif
            pigmentPosition = (modelMatrix * pigmentPoint).xyz;
            ${trail ? 'pigmentTrail = uv.y;' : ''}
          `);
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec3 pigmentPosition;\nuniform sampler2D pigmentDabs;' + trailVarying)
          .replace('#include <color_fragment>', `
            #include <color_fragment>
            vec2 surface = ${heavy ? 'pigmentPosition.xz' :
              'vec2(pigmentPosition.x * .84 + pigmentPosition.z * .58, pigmentPosition.y + pigmentPosition.z * .65)'};
            vec2 uvDab = surface * ${heavy ? '.69' : '1.39'};
            float stroke = texture2D(pigmentDabs, uvDab).r - .5;
            float underpaint = texture2D(pigmentDabs, uvDab.yx * vec2(.43, -.29) + .21).r - .49;
            float paper = texture2D(pigmentDabs, uvDab * 2.43 - .33).r - .50;
            float depthOfPaint = stroke + underpaint * .60 + paper * .19;
            diffuseColor.rgb *= 1.0 + depthOfPaint * ${strength.toFixed(2)};
            vec3 warmPigment = vec3(.29, .20, .105);
            vec3 coolPigment = vec3(.115, .18, .23);
            diffuseColor.rgb = mix(diffuseColor.rgb, warmPigment, max(0.0, stroke + underpaint * .26) * ${(strength * .57).toFixed(2)});
            diffuseColor.rgb = mix(diffuseColor.rgb, coolPigment, max(0.0, -underpaint) * ${(strength * .53).toFixed(2)});
            ${trail ? `diffuseColor.a *= 1.0 - smoothstep(.73, 1.01,
              abs(pigmentTrail * 2.0 - 1.0) + underpaint * .38 + stroke * .14);` : ''}
          `);
      };
      material.customProgramCacheKey = () => 'herisland-oil-' + kind;
    }
  });
}
