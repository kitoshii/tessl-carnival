/**
 * The carnival's screams, howls and splats, synthesized in the browser with the
 * Web Audio API, so there are no sound files to ship. Browsers keep audio muted
 * until the first click or key press: call `unlockSound` from one.
 */
let audio: AudioContext | undefined;

function context(): AudioContext | undefined {
  if (typeof AudioContext === 'undefined') return undefined;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') void audio.resume();
  return audio.state === 'closed' ? undefined : audio;
}

/** Wakes the audio up. Call it from a click or key press handler. */
export function unlockSound(): void {
  context();
}

function noise(ctx: AudioContext, seconds: number): AudioBufferSourceNode {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  return source;
}

function envelope(ctx: AudioContext, peak: number, attack: number, length: number): GainNode {
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
  gain.connect(ctx.destination);
  return gain;
}

/** A long wolf howl that rises, holds and falls away. */
export function howl(volume = 0.25): void {
  const ctx = context();
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  const length = 2.6;
  const out = envelope(ctx, volume, 0.4, length);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1400;
  filter.connect(out);

  const voice = ctx.createOscillator();
  voice.type = 'sawtooth';
  voice.frequency.setValueAtTime(280, now);
  voice.frequency.exponentialRampToValueAtTime(620, now + 0.7);
  voice.frequency.exponentialRampToValueAtTime(560, now + 1.8);
  voice.frequency.exponentialRampToValueAtTime(240, now + length);
  const wobble = ctx.createOscillator();
  wobble.frequency.value = 5;
  const depth = ctx.createGain();
  depth.gain.value = 12;
  wobble.connect(depth).connect(voice.frequency);
  voice.connect(filter);
  for (const node of [voice, wobble]) {
    node.start(now);
    node.stop(now + length);
  }
}

/** A shrill, shaking scream with a rasp of breath behind it. */
export function scream(volume = 0.2): void {
  const ctx = context();
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  const length = 1.3;
  const pitch = 800 + Math.random() * 400;
  const out = envelope(ctx, volume, 0.05, length);

  const voice = ctx.createOscillator();
  voice.type = 'sawtooth';
  voice.frequency.setValueAtTime(pitch, now);
  voice.frequency.exponentialRampToValueAtTime(pitch * 1.6, now + 0.25);
  voice.frequency.exponentialRampToValueAtTime(pitch * 0.7, now + length);
  const shake = ctx.createOscillator();
  shake.frequency.value = 28;
  const depth = ctx.createGain();
  depth.gain.value = pitch * 0.08;
  shake.connect(depth).connect(voice.frequency);
  const throat = ctx.createBiquadFilter();
  throat.type = 'bandpass';
  throat.frequency.value = pitch * 2;
  throat.Q.value = 1.5;
  voice.connect(throat).connect(out);

  const breath = noise(ctx, length);
  const breathFilter = ctx.createBiquadFilter();
  breathFilter.type = 'highpass';
  breathFilter.frequency.value = 2500;
  const breathGain = ctx.createGain();
  breathGain.gain.value = 0.3;
  breath.connect(breathFilter).connect(breathGain).connect(out);

  for (const node of [voice, shake, breath]) {
    node.start(now);
    node.stop(now + length);
  }
}

/** A short, wet splat. */
export function splat(volume = 0.4): void {
  const ctx = context();
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  const length = 0.35;
  const out = envelope(ctx, volume, 0.005, length);
  const thud = noise(ctx, length);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1800, now);
  filter.frequency.exponentialRampToValueAtTime(120, now + length);
  thud.connect(filter).connect(out);
  thud.start(now);
  thud.stop(now + length);
}

/** Seconds until the next cry out of the dark: somewhere between 6 and 14. */
export function nextCryDelay(random: () => number = Math.random): number {
  return 6 + random() * 8;
}

/** Picks a howl or a scream at random and plays it, quietly, from far away. */
export function distantCry(random: () => number = Math.random): void {
  if (random() < 0.5) howl(0.12);
  else scream(0.06);
}
