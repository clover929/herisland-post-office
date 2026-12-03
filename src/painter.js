import * as THREE from './assets/three.module.js';

const vertexShader = /* glsl */`
  varying vec2 imageUv;

  void main() {
    imageUv = position.xy * .5 + .5;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */`
  uniform sampler2D sceneColor;
  uniform sampler2D sceneDepth;
  uniform mat4 clipToWorld;
  uniform vec3 eye;
  uniform vec2 texel;
  uniform vec2 logicalSize;
  uniform float damp;
  uniform float evening;
  varying vec2 imageUv;

  float luma(vec3 color) {
    return dot(color, vec3(.2126, .7152, .0722));
  }

  // Mix in the HDR image, then use the display's existing tone curve once.
  vec3 displayTone(vec3 linearRgb) {
    #ifdef TONE_MAPPING
      return toneMapping(linearRgb);
    #else
      return clamp(linearRgb, 0.0, 1.0);
    #endif
  }

  vec2 hash2(vec2 p) {
    vec3 h = fract(p.xyx * vec3(.1031, .0973, .1099));
    h += dot(h, h.yzx + 17.27);
    return fract((h.xx + h.yz) * h.zy);
  }

  vec2 slant(vec2 p, float angle) {
    float s = sin(angle);
    float c = cos(angle);
    return mat2(c, -s, s, c) * p;
  }

  // Two crossed fields leave overlapping strokes. Each cell has a different
  // stroke length, angle, pressure, and a tail that feathers into the next.
  vec2 brush(vec2 p) {
    vec2 cell = floor(p);
    vec2 random = hash2(cell);
    vec2 at = fract(p) - .5 - (random - .5) * vec2(.16, .27);
    at.y -= at.x * (random.y - .5) * .86;
    float lengthwise = abs(at.x) / (.35 + .18 * random.x);
    float across = abs(at.y) / (.15 + .13 * random.y);
    float mask = 1.0 - smoothstep(.58, 1.0, lengthwise * lengthwise + across * across);
    float bristle = .78 + .22 * sin(at.y * 49.0 + at.x * 4.0);
    return vec2(mask * bristle * (.55 + .45 * random.x), random.y);
  }

  void main() {
    vec2 uv = imageUv;
    vec3 linearCenter = texture2D(sceneColor, uv).rgb;
    vec3 center = displayTone(linearCenter);
    float depth = texture2D(sceneDepth, uv).r;
    vec4 projected = clipToWorld * vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
    vec3 world = projected.xyz / max(projected.w, .000001);
    vec3 viewRay = world - eye;
    float distance = length(viewRay);
    float sky = step(.999998, depth);
    vec3 viewDir = viewRay / max(distance, .001);

    vec3 dx = dFdx(world);
    vec3 dy = dFdy(world);
    vec3 normal = cross(dx, dy);
    float floorFacing = abs(normal.y) * inversesqrt(max(dot(normal, normal), .00000001));
    float planar = smoothstep(.47, .84, floorFacing);
    vec2 faceSpace = vec2(world.x * .77 + world.z * .59, world.y * .99 + world.z * .097);
    vec2 surfaceSpace = mix(faceSpace, world.xz, planar);
    vec2 skySpace = vec2(atan(viewDir.z, viewDir.x) * 16.0, viewDir.y * 18.5);
    vec2 materialSpace = mix(surfaceSpace, skySpace, sky);

    vec2 horizontal = vec2(texel.x * 1.10, 0.0);
    vec2 vertical = vec2(0.0, texel.y * 1.10);
    vec3 west = texture2D(sceneColor, uv - horizontal).rgb;
    vec3 east = texture2D(sceneColor, uv + horizontal).rgb;
    vec3 south = texture2D(sceneColor, uv - vertical).rgb;
    vec3 north = texture2D(sceneColor, uv + vertical).rgb;
    vec2 gradient = vec2(luma(east) - luma(west), luma(north) - luma(south));
    gradient /= .26 + luma(linearCenter);
    float contrast = length(gradient);
    float colorEdge = smoothstep(.035, .23, contrast);
    float separation = length(vec2(dFdx(distance), dFdy(distance))) / max(distance, .4);
    float volumeEdge = smoothstep(.021, .13, separation);
    float rim = max(colorEdge * .74, volumeEdge * (.26 + colorEdge * .74));

    // Retain crisp silhouettes and letter signs. In open ground and walls,
    // gently pull adjacent paint along contours, a few pixels at a time.
    vec2 tangent = normalize(vec2(-gradient.y, gradient.x) + vec2(.001, .0002));
    vec2 pull = tangent * texel * (1.6 + planar * .46);
    vec3 dragged = (texture2D(sceneColor, uv + pull).rgb + texture2D(sceneColor, uv - pull).rgb) * .5;
    vec3 paint = mix(center, displayTone(dragged), (.12 + planar * .10) * (1.0 - rim * .82));

    // Broken local color, varied by medium and scale, falls away as a stroke
    // shrinks below a pixel. The sky uses camera rays rather than a flat mask.
    float isWater = (1.0 - sky) * planar * (1.0 - smoothstep(-.49, .16, world.y));
    float isGrass = smoothstep(.012, .108, paint.g - paint.r) *
      smoothstep(.021, .139, paint.g - paint.b) * (1.0 - isWater) * (1.0 - sky);
    vec2 broadSpace = slant(materialSpace, .26 + isGrass * .63 - isWater * .30);
    vec2 shortSpace = slant(materialSpace + vec2(.113, -.222), -.48 + isGrass * .72 + isWater * .37);
    vec2 broad = brush(broadSpace * mix(vec2(2.6, 7.8), vec2(1.7, 9.9), isWater));
    vec2 shortDab = brush(shortSpace * mix(vec2(6.4, 12.9), vec2(4.1, 15.4), isWater));
    vec2 stipple = brush(slant(materialSpace + vec2(.404, .731), .76) * vec2(18.2, 26.8));
    float spread = max(length(dx), length(dy));
    float detail = mix(1.0 - smoothstep(.036, .115, spread), 1.0, sky);
    float glazing = mix(1.0 - smoothstep(.085, .30, spread), 1.0, sky);
    float nearInk = 1.0 - volumeEdge * .91;
    float pigmentLoad = mix(1.0, .61, sky) * mix(1.0, .79, damp) * nearInk;
    float brightness = luma(paint);
    float pigmentRange = smoothstep(.045, .28, brightness) * (1.0 - smoothstep(.79, .98, brightness) * .67);
    vec3 ochre = mix(vec3(.027, .019, -.036), vec3(.032, .011, -.011), evening);
    vec3 violet = vec3(.021, -.016, .034);
    vec3 celadon = mix(vec3(-.025, .023, .034), vec3(-.034, .020, .019), isGrass);
    vec3 broadInk = mix(ochre, celadon, smoothstep(.26, .68, broad.y));
    vec3 shortInk = mix(violet, ochre * .82, smoothstep(.43, .73, shortDab.y));
    float relief = (broad.x - .18) * glazing * .036 + (shortDab.x - .19) * detail * .024;
    paint += pigmentLoad * pigmentRange * (
      broadInk * broad.x * glazing * (1.25 + isGrass * .45) +
      shortInk * shortDab.x * detail * (1.04 + isGrass * .42) +
      (stipple.x - .12) * detail * .027 +
      relief
    );

    // Use the local pigment for small boundary marks rather than drawing an
    // ink outline. Only parts of an edge retain the cooler shaded stroke.
    float brokenEdge = rim * (1.0 - sky * .74) * (.51 + .44 * shortDab.x);
    float side = clamp(dot(gradient, vec2(-.48, .88)), -1.0, 1.0);
    vec3 edgeInk = mix(vec3(-.041, -.032, -.012), vec3(.034, .024, .006), smoothstep(-.13, .36, side));
    paint += edgeInk * brokenEdge * smoothstep(.08, .33, brightness);
    vec2 canvasAt = uv * logicalSize;
    float weave = sin((canvasAt.x + canvasAt.y * .09) * 2.23) *
      sin((canvasAt.y - canvasAt.x * .04) * 2.84);
    paint += weave * .004 * (1.0 - rim * .72);
    gl_FragColor = vec4(clamp(paint, 0.0, 1.0), 1.0);
    #include <colorspace_fragment>
  }
`;

export function createPainter(renderer) {
  const hdr = renderer.extensions.has('EXT_color_buffer_float');
  const target = new THREE.WebGLRenderTarget(1, 1, {
    type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType,
    magFilter: THREE.LinearFilter,
    minFilter: THREE.LinearFilter,
    colorSpace: THREE.LinearSRGBColorSpace,
    depthBuffer: true,
    stencilBuffer: false,
  });
  target.texture.name = 'HerIsland scene paint';
  target.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
  target.depthTexture.name = 'HerIsland paint depth';
  target.depthTexture.format = THREE.DepthFormat;
  target.depthTexture.minFilter = THREE.NearestFilter;
  target.depthTexture.magFilter = THREE.NearestFilter;

  const fullscreen = new THREE.BufferGeometry();
  fullscreen.setAttribute('position', new THREE.Float32BufferAttribute([
    -1, -1, 0, 3, -1, 0, -1, 3, 0,
  ], 3));
  const uniforms = {
    sceneColor: { value: target.texture },
    sceneDepth: { value: target.depthTexture },
    clipToWorld: { value: new THREE.Matrix4() },
    eye: { value: new THREE.Vector3() },
    texel: { value: new THREE.Vector2(1, 1) },
    logicalSize: { value: new THREE.Vector2(1, 1) },
    damp: { value: 0 },
    evening: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    depthWrite: false,
    depthTest: false,
    toneMapped: true,
  });
  const sheet = new THREE.Mesh(fullscreen, material);
  sheet.frustumCulled = false;
  const composition = new THREE.Scene();
  composition.add(sheet);
  const fullscreenCamera = new THREE.Camera();
  const drawingSize = new THREE.Vector2();

  function resize(width, height) {
    renderer.getDrawingBufferSize(drawingSize);
    const pixelLimit = 2_100_000;
    const shrink = Math.min(1, Math.sqrt(pixelLimit / Math.max(1, drawingSize.x * drawingSize.y)));
    const targetWidth = Math.max(1, Math.floor(drawingSize.x * shrink));
    const targetHeight = Math.max(1, Math.floor(drawingSize.y * shrink));
    target.setSize(targetWidth, targetHeight);
    uniforms.texel.value.set(1 / targetWidth, 1 / targetHeight);
    uniforms.logicalSize.value.set(Math.max(1, width), Math.max(1, height));
  }

  function render(scene, camera, { weather, phase } = {}) {
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    uniforms.eye.value.setFromMatrixPosition(camera.matrixWorld);
    uniforms.clipToWorld.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    uniforms.damp.value = weather === 'rain' ? 1 : 0;
    uniforms.evening.value = phase === 'evening' ? 1 : 0;
    renderer.setRenderTarget(null);
    renderer.render(composition, fullscreenCamera);
  }

  return { resize, render };
}
