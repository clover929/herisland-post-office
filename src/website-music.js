// Original HerIsland website score, from her-community/src/features/audio/engine.ts.
const notes = [261.63, 329.63, 392, 493.88, 220, 261.63, 329.63, 440,
  174.61, 220, 261.63, 349.23, 196, 246.94, 293.66, 392];
const loopSeconds = 80;
const beats = 1.25;
const volume = .15;
const tau = 2 * Math.PI;

function musicSample(time) {
  let value = 0;
  const current = Math.floor(time / beats);
  for (let previous = 0; previous < 5; previous++) {
    const index = current - previous;
    const age = time - index * beats;
    const frequency = notes[((index % 64) + 64) % 16];
    value += Math.sin(tau * frequency * age) * Math.exp(-age * 1.4) * (1 - Math.exp(-age * 20)) * .12;
    value += Math.sin(tau * frequency * .5 * time) * .008;
  }
  return value;
}

async function buildMusic(context, stillActive) {
  const sampleRate = context.sampleRate;
  const frames = Math.floor(sampleRate * loopSeconds);
  const overlap = Math.min(Math.floor(sampleRate * beats), Math.floor(frames / 4));
  const buffer = context.createBuffer(1, frames - overlap, sampleRate);
  const output = buffer.getChannelData(0);
  // Yield between batches so synthesis can run alongside the loading animation.
  for (let start = 0; start < output.length; start += 84000) {
    await new Promise((resolve) => globalThis.setTimeout(resolve, 0));
    if (!stillActive()) return null;
    const end = Math.min(start + 84000, output.length);
    for (let frame = start; frame < end; frame++) {
      const leading = musicSample(frame / sampleRate);
      if (frame < overlap) {
        const trailing = musicSample((frames - overlap + frame) / sampleRate);
        const mix = frame / overlap;
        output[frame] = Math.fround(leading) * mix + Math.fround(trailing) * (1 - mix);
      } else output[frame] = leading;
    }
  }
  return buffer;
}

export function createWebsiteMusic() {
  let context;
  let gain;
  let preparation;
  let source;
  let enabled = true;
  let disposed = false;

  async function unlock() {
    const SoundContext = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!SoundContext || disposed) return false;
    try {
      if (!context) {
        context = new SoundContext();
        gain = context.createGain();
        gain.gain.value = enabled ? volume : 0;
        gain.connect(context.destination);
      }
      const active = context;
      // Resume before yielding to keep the browser's user-gesture authorization.
      await active.resume();
      if (disposed || active.state !== 'running') return false;
      if (source) return true;
      preparation ??= buildMusic(active, () => context === active).then((buffer) => {
        if (!buffer || context !== active) return false;
        source = active.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(gain);
        source.start();
        return true;
      }).finally(() => { preparation = null; });
      return await preparation;
    } catch {
      return false;
    }
  }

  function setEnabled(value) {
    enabled = Boolean(value);
    if (context && gain) gain.gain.setTargetAtTime(enabled ? volume : 0, context.currentTime, .035);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (source) {
      source.stop();
      source.disconnect();
      source = null;
    }
    gain?.disconnect();
    void context?.close().catch(() => {});
    context = null;
    gain = null;
  }

  return { unlock, setEnabled, dispose };
}
