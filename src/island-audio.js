import { landOutline, uplandLandmarks } from './uplands.js';
import { Sports } from './terrain-works.js';
import shore from './assets/audio/shore.mp3';
import townMurmur from './assets/audio/town-murmur.mp3';
import gullA from './assets/audio/gull-a.mp3';
import gullB from './assets/audio/gull-b.mp3';
import sheepA from './assets/audio/sheep-a.mp3';
import sheepB from './assets/audio/sheep-b.mp3';
import fieldA from './assets/audio/field-a.mp3';
import fieldB from './assets/audio/field-b.mp3';

const callRecordings = {
  gulls: [gullA, gullB],
  sheep: [sheepA, sheepB],
  sports: [fieldA, fieldB],
};

const TWO_PI = Math.PI * 2;
const clamp = (value, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, value));
const smooth = (value) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

const FOREST = [[-16,-13],[-9,-20],[-19,-22],[-25,-29],[-49,-79],[-76,-90],[-83,-101]];
const SOUTH_BEACH = [[-22,14],[-18,16.9],[-10,19.6],[-5,21.7],[5,22.2]];
const SEA = [...landOutline, landOutline[0]];
const LAKE = uplandLandmarks.lake;
const LAKESHORE = Array.from({length:25}, (_, i) => {
  const angle = TWO_PI * i / 24;
  return [LAKE.x + Math.cos(angle) * LAKE.rx, LAKE.z + Math.sin(angle) * LAKE.rz];
});

const LAYERS = [
  { id:'forest',  near:2.5, far:16, volume:.78, duration:14, kind:'leaves' },
  { id:'surf',    near:2.4, far:15, volume:.78, duration:22, kind:'surf' },
  { id:'falls',   near:3.2, far:19, volume:.86, duration:15, kind:'falls' },
  { id:'river',   near:1.4, far:9,  volume:.58, duration:12, kind:'river' },
  { id:'lake',    near:1.1, far:8.5,volume:.27, duration:16, kind:'lake' },
  { id:'town',    near:3.2, far:10, volume:.66, duration:19, kind:'town' },
  { id:'sports',  near:4.0, far:14, volume:.42, calls:[14,27], firstCall:2.2, recordingOnly:true },
  { id:'chicken', near:2.2, far:12, volume:.72, calls:[1.1,3.5] },
  { id:'sheep',   near:2.4, far:13, volume:.51, calls:[8,16], firstCall:1.25, recordingOnly:true },
  { id:'gulls',   near:3.2, far:17, volume:.57, calls:[3.7,9.4] },
];

function nearestPoint(x,z,points) {
  let distance = Infinity;
  let nearestX = x;
  let nearestZ = z;
  for (const point of points) {
    const [px,pz] = Array.isArray(point) ? point : [point.x,point.z];
    const d = Math.hypot(x-px,z-pz);
    if (d < distance) {
      distance = d;
      nearestX = px;
      nearestZ = pz;
    }
  }
  return { distance, x:nearestX, z:nearestZ };
}

function nearestLine(x,z,path) {
  let distance = Infinity;
  let nearestX = x;
  let nearestZ = z;
  for (let i=1; i<path.length; i++) {
    const [ax,az] = path[i-1];
    const [bx,bz] = path[i];
    const dx = bx-ax;
    const dz = bz-az;
    const t = clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz));
    const px = ax + dx*t;
    const pz = az + dz*t;
    const d = Math.hypot(x-px,z-pz);
    if (d < distance) {
      distance = d;
      nearestX = px;
      nearestZ = pz;
    }
  }
  return { distance, x:nearestX, z:nearestZ };
}

function pointByType(frame, types, fallback) {
  const points = frame.points?.filter(({type}) => types.includes(type));
  return points?.length ? points : fallback;
}

export function islandSoundLevels(frame) {
  const {x,z,weather,phase,sailing} = frame;
  const falls = nearestPoint(x,z,[[uplandLandmarks.waterfall.x,uplandLandmarks.waterfall.z],[-33.8,-43.2]]);
  const surf = nearestLine(x,z,SEA);
  const beach = nearestLine(x,z,SOUTH_BEACH);
  const harbor = nearestPoint(x,z,[[21,10],[25,12]]);
  const seaside = [beach, harbor, surf].reduce((nearest,candidate) =>
    candidate.distance < nearest.distance ? candidate : nearest);
  const town = nearestPoint(x,z,pointByType(frame,['post','shop'],[[0,1],[-12,-5]]));
  const sports = nearestPoint(x,z,[
    [Sports.x-8,Sports.z+2],[Sports.x+8,Sports.z+1],[Sports.x,Sports.z-5],
  ]);
  const liveSources = typeof frame.audioSources === 'function' ? frame.audioSources() : frame.audioSources;
  const chickens = liveSources?.chicken ?? pointByType(frame,['chicken'],[[-50,-61],[-46,-60]])
    .filter(({id}) => !id || !frame.used?.includes(id));
  const sheep = liveSources?.sheep ?? [[-66,-67],[-68,-71],[-64,-74],[-77,-73]];
  const anchor = {
    forest:nearestPoint(x,z,FOREST), surf:seaside, falls,
    river:nearestLine(x,z,uplandLandmarks.river), lake:nearestLine(x,z,LAKESHORE),
    town, sports, chicken:nearestPoint(x,z,chickens), sheep:nearestPoint(x,z,sheep),
    gulls:seaside,
  };
  const yaw = frame.camera?.yaw ?? 0;
  const wet = weather === 'rain';
  const afterDark = phase === 'evening';
  const conditions = {
    forest:wet ? 1.07 : 1,
    surf:wet ? 1.10 : 1,
    town:afterDark ? .86 : 1,
    sports:wet ? .38 : afterDark ? .53 : 1,
    gulls:wet ? .56 : afterDark ? .67 : 1,
    chicken:afterDark ? .66 : 1,
  };
  return Object.fromEntries(LAYERS.map((layer) => {
    const source = anchor[layer.id];
    let distance = source.distance;
    if (layer.id === 'surf' && sailing) distance = Math.min(5, distance);
    const proximity = 1 - smooth((distance-layer.near)/(layer.far-layer.near));
    const pan = ((source.x-x)*Math.cos(yaw) - (source.z-z)*Math.sin(yaw)) / Math.max(2, source.distance);
    return [layer.id,{
      level:layer.volume * proximity ** 1.48 * (conditions[layer.id] ?? 1),
      pan:clamp(pan,-1,1)*.63*smooth(source.distance/4),
    }];
  }));
}

function randomFrom(seed) {
  let state = seed;
  return () => {
    state = (Math.imul(state,1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function addDroplet(samples, rate, position, pitch, strength, duration) {
  const first = Math.floor(rate*position);
  const length = Math.floor(rate*duration);
  for (let i=0;i<length;i++) {
    const t = i/rate;
    const u = i/length;
    const tone = Math.sin(TWO_PI*pitch*t*(1-.22*u)) + .16*Math.sin(TWO_PI*pitch*2.16*t);
    samples[(first+i)%samples.length] += tone*strength*(1-Math.exp(-u*41))*Math.exp(-u*6);
  }
}

function weatherBed(samples, rate, style, random) {
  const speed = samples.length / rate;
  const alpha = [80,350,1300,4100].map(hz => 1 - Math.exp(-TWO_PI*hz/rate));
  const bands = [0,0,0,0];
  for (let i=0;i<samples.length;i++) {
    const t = i/rate;
    const angle = TWO_PI*t/speed;
    const source = random()*2-1;
    for (let b=0;b<bands.length;b++) bands[b] += (source-bands[b])*alpha[b];
    const [rumble,warm,bright,fizz] = bands;
    const wash = .30 + .70*(.5+.5*Math.cos(angle*3+.41*Math.sin(angle*2)))**2.65;
    const gust = .49 + .22*Math.sin(angle*2+.5) + .15*Math.sin(angle*5+.4) + .10*Math.sin(angle*11);
    switch (style) {
      case 'leaves': samples[i] = rumble*.16*gust + (bright-warm)*.24*gust + (fizz-bright)*.14*gust**1.5; break;
      case 'surf': samples[i] = (rumble*.24 + warm*.083 + (fizz-warm)*.095) * wash; break;
      case 'falls': samples[i] = (rumble*.18 + warm*.088 + (bright-warm)*.19 + (fizz-bright)*.089) * (.91+.08*Math.sin(angle*7)); break;
      case 'river': samples[i] = (warm*.073 + (bright-warm)*.173 + (fizz-bright)*.089) * (.83+.13*Math.cos(angle*8)); break;
      case 'lake': samples[i] = (warm*.13 + (fizz-warm)*.088)*(.46 + .54*wash); break;
    }
  }
  if (style === 'river' || style === 'lake') {
    const count = style === 'river' ? 290 : 84;
    for (let i=0;i<count;i++) addDroplet(samples,rate,random()*speed,415+random()*1780,
      (.023+random()*.056)*(style === 'river' ? 1 : .7),.033+random()*.076);
  }
}

const VOWELS = {
  ah:[650,1240,2510], eh:[485,1770,2440], oh:[492,895,2520],
  ee:[306,1980,2640], oe:[519,1390,2370],
};

function resonance(hz, vowel) {
  const bell = (center,width) => Math.exp(-(((hz-center)/width)**2));
  return .16*bell(vowel[0],185) + .095*bell(vowel[1],258) + .037*bell(vowel[2],350) + .03*(260/(hz+190));
}

function phoneme(samples, rate, start, settings, random, loop=false) {
  const { duration, pitch, to=pitch, vibrato=5, flutter=.04, vowel='ah',
    gain=1, rasp=.10, swell=1 } = settings;
  const first = Math.floor(start*rate);
  const length = Math.floor(duration*rate);
  const harmonics = Array.from({length:Math.min(23,Math.floor(4050/pitch))}, (_,i) =>
    resonance((i+1)*(.6*pitch+.4*to),VOWELS[vowel]) / (i+1)**.38);
  let phase = 0;
  let noise = 0;
  for (let i=0;i<length;i++) {
    const t = i/rate;
    const q = i/length;
    const hz = (pitch+(to-pitch)*q) * (1+flutter*Math.sin(TWO_PI*vibrato*t));
    phase += hz*TWO_PI/rate;
    noise += (random()*2-1-noise)*.40;
    let voice = 0;
    for (let h=0;h<harmonics.length;h++) voice += Math.sin(phase*(h+1)+h*.61)*harmonics[h];
    const edge = (1-Math.exp(-q*23))*(1-Math.exp(-(1-q)*15))*(1-(1-swell)*q);
    const index = loop ? (first+i)%samples.length : first+i;
    if (index < samples.length) samples[index] += (voice + noise*rasp*.12)*edge*gain;
  }
}

function townBed(samples, rate, random) {
  const duration = samples.length/rate;
  for (let i=0;i<42;i++) {
    const start = random()*duration;
    const pitch = i%3 === 0 ? 145+random()*46 : 195+random()*67;
    const words = 2+Math.floor(random()*3);
    for (let syllable=0;syllable<words;syllable++) {
      phoneme(samples,rate,start+syllable*(.165+random()*.052),{
        duration:.13+random()*.16,pitch:pitch*(1+syllable*.035),
        to:pitch*(.83+random()*.32), vowel:['ah','eh','oh','oe','ee'][Math.floor(random()*5)],
        gain:.09+random()*.14, rasp:.24, flutter:.026, swell:.65,
      },random,true);
    }
  }
  let muffle = 0;
  const scale = 1-Math.exp(-TWO_PI*860/rate);
  for(let i=0;i<samples.length;i++) {
    muffle += (samples[i]-muffle)*scale;
    samples[i] = muffle;
  }
}

function vocalCall(samples, rate, kind, random) {
  switch (kind) {
    case 'chicken': {
      const count = 3 + Math.floor(random()*4);
      for (let n=0; n<count; n++) {
        const end = n === count-1;
        phoneme(samples,rate,.033+n*.13+random()*.035,{
          duration:end ? .216 : .092+random()*.045,pitch:407+random()*145,to:end ? 709 : 275+random()*72,
          vowel:'oh', gain:1.08, flutter:.12, vibrato:19, rasp:.22, swell:.50,
        },random);
      }
      break;
    }
    case 'gulls': {
      const tune = random()*190;
      for (const [start,duration,pitch,to,gain] of [[.05,.28,936,626,1.02],[.34,.30,968,741,1.15],[.65,.20,802,677,.85]]) {
        phoneme(samples,rate,start,{duration,pitch:pitch+tune,to:to+tune,vowel:'ee',gain,
          flutter:.12,vibrato:19,rasp:.42,swell:.64},random);
      }
      break;
    }
  }
}

function makeClip(context, duration, name, seed) {
  const rate = 24000;
  const source = context.createBuffer(1,Math.floor(duration*rate),rate);
  const samples = source.getChannelData(0);
  const random = randomFrom(seed);
  const looping = !name.endsWith('Call');
  const kind = name.replace(/Call$/,'');
  if (!looping) vocalCall(samples,rate,kind,random);
  else if (kind === 'town') townBed(samples,rate,random);
  else weatherBed(samples,rate,kind,random);
  if (looping) {
    const cross = Math.floor(rate*.080);
    for (let i=0;i<cross;i++) {
      const last = samples.length-cross+i;
      const t = smooth(i/cross);
      const overlap = samples[i]*t + samples[last]*(1-t);
      samples[i] *= t;
      samples[last] = overlap*(1-t);
    }
  }
  for (let i=0;i<samples.length;i++) samples[i] = Math.tanh(samples[i]*.88);
  return source;
}

async function decodeRecording(context, source, loop) {
  try {
    const bytes = globalThis.atob(source.slice(source.indexOf(',')+1));
    const encoded = Uint8Array.from(bytes, (char) => char.charCodeAt(0));
    const buffer = await context.decodeAudioData(encoded.buffer);
    const overlap = loop ? Math.floor(buffer.sampleRate*.35) : 0;
    for (let channel=0;channel<buffer.numberOfChannels&&overlap;channel++) {
      const samples = buffer.getChannelData(channel);
      for (let i=0;i<overlap;i++) {
        const end = samples.length-overlap+i;
        const mix = smooth(i/overlap);
        samples[end] = samples[end]*(1-mix) + samples[i]*mix;
      }
    }
    return { buffer, loopStart:overlap/buffer.sampleRate };
  } catch {
    return null;
  }
}

export function createIslandAudio() {
  let context;
  let master;
  let recordings;
  let enabled = true;
  let lastUpdate = -Infinity;
  const channels = [];
  const random = randomFrom(51399);

  async function unlock() {
    try {
      if (!context) {
        const AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!AudioContext) return false;
        context = new AudioContext();
        master = context.createGain();
        master.gain.value = enabled ? .82 : 0;
        master.connect(context.destination);
        for (const layer of LAYERS) {
          const volume = context.createGain();
          volume.gain.value = 0;
          const stereo = context.createStereoPanner?.();
          volume.connect(stereo ?? master);
          if (stereo) stereo.connect(master);
          channels.push({ layer, volume, stereo, calls:new Map(), nextCall:Infinity });
        }
        const sounds = { calls:{} };
        recordings = sounds;
        (async () => {
          const [sea, talking] = await Promise.all([
            decodeRecording(context,shore,true), decodeRecording(context,townMurmur,true),
          ]);
          sounds.surf = sea;
          sounds.town = talking;
        })();
        for (const [id, files] of Object.entries(callRecordings)) {
          void Promise.all(files.map((file) => decodeRecording(context,file,false)))
            .then((clips) => { sounds.calls[id] = clips.filter(Boolean).map(({ buffer }) => buffer); });
        }
      }
      if (context.state === 'suspended' || context.state === 'interrupted') await context.resume();
      return context.state === 'running';
    } catch {
      return false;
    }
  }

  function setEnabled(value) {
    enabled = Boolean(value);
    if (context && master) master.gain.setTargetAtTime(enabled ? .82 : 0,context.currentTime,.19);
  }

  function update(frame) {
    if (!context || context.state !== 'running' || !Number.isFinite(frame.x) || !Number.isFinite(frame.z)) return;
    const now = context.currentTime;
    if (now - lastUpdate < .087) return;
    lastUpdate = now;
    const levels = islandSoundLevels(frame);
    for (const [i,channel] of channels.entries()) {
      const {layer,volume,stereo} = channel;
      const {level,pan} = levels[layer.id];
      volume.gain.setTargetAtTime(level,now,.25);
      stereo?.pan.setTargetAtTime(pan,now,.24);
      if (!enabled) continue;
      if (level < .019) {
        channel.nextCall = Infinity;
        continue;
      }
      const recorded = recordings[layer.id];
      if (layer.duration && !channel.bed && (recorded !== undefined || (layer.id !== 'surf' && layer.id !== 'town'))) {
        const bed = context.createBufferSource();
        bed.buffer = recorded?.buffer ?? makeClip(context,layer.duration,layer.kind,19319+i*317);
        bed.loopStart = recorded?.loopStart ?? 0;
        bed.loop = true;
        bed.connect(volume);
        bed.start(now,bed.loopStart + bed.buffer.duration*.22*random());
        channel.bed = bed;
      }
      if (!layer.calls) continue;
      const samples = recordings.calls[layer.id];
      if (layer.recordingOnly && !samples?.length) continue;
      if (channel.nextCall === Infinity) channel.nextCall = now + (layer.firstCall ?? .38) + random()*.95;
      if (now < channel.nextCall) continue;
      const variant = Math.floor(random()*5);
      let recording;
      if (samples?.length) {
        let index = variant % samples.length;
        if (layer.recordingOnly && index === channel.lastRecording) index = (index + 1) % samples.length;
        channel.lastRecording = index;
        recording = samples[index];
      }
      if (!recording && !channel.calls.has(variant)) {
        channel.calls.set(variant,makeClip(context,1.45,layer.id+'Call',7729+i*326+variant*29));
      }
      const call = context.createBufferSource();
      call.buffer = recording ?? channel.calls.get(variant);
      if (!layer.recordingOnly) call.playbackRate.value = .93 + random()*.14;
      const gain = context.createGain();
      gain.gain.value = .61 + random()*.23;
      call.connect(gain);
      gain.connect(volume);
      call.start(now);
      call.onended = () => { call.disconnect(); gain.disconnect(); };
      const [min,max] = layer.calls;
      channel.nextCall = now + call.buffer.duration*.4 + min + random()*(max-min);
    }
  }

  function dispose() {
    if (!context) return;
    for (const {bed,volume,stereo} of channels) {
      bed?.stop();
      volume.disconnect();
      stereo?.disconnect();
    }
    context.close().catch(()=>{});
    context = null;
    master = null;
    recordings = null;
    lastUpdate = -Infinity;
    channels.length = 0;
  }

  return {unlock,update,setEnabled,dispose};
}
