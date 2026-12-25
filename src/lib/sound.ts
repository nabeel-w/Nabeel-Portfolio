"use client";

/** Every sound is made in the browser, so there are no audio files to download. */
let context: AudioContext | null = null;

function audio() {
  context ??= new AudioContext();
  void context.resume();
  return context;
}

function play(samples: Float32Array<ArrayBuffer>, volume: number, delay = 0) {
  const ctx = audio();
  const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
  buffer.copyToChannel(samples, 0);
  const source = new AudioBufferSourceNode(ctx, { buffer });
  source.connect(new GainNode(ctx, { gain: volume })).connect(ctx.destination);
  source.start(ctx.currentTime + delay);
}

/** Karplus-Strong: a burst of noise going round a short loop, losing its edge each time, sounds like a plucked string. */
export function pluck(frequency: number, rate: number, seconds: number, random = Math.random) {
  const out = new Float32Array(Math.floor(rate * seconds));
  const loop = Math.max(2, Math.round(rate / frequency));
  for (let i = 0; i < out.length; i++) out[i] = i < loop ? random() * 2 - 1 : 0.498 * (out[i - loop] + out[i - loop + 1]);
  // Fade the last tenth, so it never ends with a click
  const fade = out.length * 0.1;
  for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade;
  return out;
}

/** An E minor chord, low string first. */
export function strum() {
  const { sampleRate } = audio();
  [82.4, 123.5, 164.8, 196, 246.9, 329.6].forEach((note, i) => play(pluck(note, sampleRate, 2.6), 0.16, i * 0.035));
}

/** A typewriter key: a very short knock. */
export function key() {
  const { sampleRate } = audio();
  const knock = Float32Array.from(
    { length: Math.floor(sampleRate * 0.03) },
    (_, i) => (Math.random() * 2 - 1) * Math.exp(-i / (sampleRate * 0.004)),
  );
  play(knock, 0.12);
}
