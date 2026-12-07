/** Procedural WebAudio stingers and UI tones. No audio files. */

let ctx = null;
let master = null;
let muted = false;
let started = false;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.22;
  master.connect(ctx.destination);
  return ctx;
}

export function startAudio() {
  const audio = ensure();
  if (!audio) return;
  if (audio.state === "suspended") audio.resume();
  started = true;
}

export function isMuted() {
  return muted;
}

export function setMuted(next) {
  muted = Boolean(next);
  if (master) master.gain.value = muted ? 0 : 0.22;
}

export function toggleMute() {
  setMuted(!muted);
  return muted;
}

function tone({
  type = "sine",
  freq = 440,
  freqEnd = 0,
  dur = 0.2,
  gain = 0.2,
  delay = 0,
  filterFreq = 0,
}) {
  const audio = ensure();
  if (!audio || !started || muted) return;
  const t0 = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const g = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (freqEnd > 0) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + dur);
  }
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  let node = osc;
  if (filterFreq > 0) {
    const f = audio.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(filterFreq, t0);
    osc.connect(f);
    node = f;
  }
  node.connect(g);
  g.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst({ dur = 0.18, gain = 0.16, freq = 180 }) {
  const audio = ensure();
  if (!audio || !started || muted) return;
  const n = 2048;
  const buffer = audio.createBuffer(1, n, audio.sampleRate);
  const data = buffer.getChannelData(0);
  let s = 7919;
  for (let i = 0; i < n; i++) {
    s = (s * 16807) % 2147483647;
    data[i] = (s / 2147483647) * 2 - 1;
  }
  const src = audio.createBufferSource();
  src.buffer = buffer;
  const f = audio.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = freq;
  const g = audio.createGain();
  const t0 = audio.currentTime;
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f);
  f.connect(g);
  g.connect(master);
  src.start(t0);
  src.stop(t0 + dur);
}

export function playScanSweep() {
  tone({ type: "sine", freq: 420, freqEnd: 1480, dur: 0.42, gain: 0.09, filterFreq: 2400 });
  tone({ type: "triangle", freq: 840, freqEnd: 1960, dur: 0.38, gain: 0.05, delay: 0.04 });
}

export function playScanTick() {
  tone({ type: "sine", freq: 880, dur: 0.06, gain: 0.05 });
}

export function playDiscovery() {
  tone({ type: "sine", freq: 523.25, dur: 0.22, gain: 0.12 });
  tone({ type: "sine", freq: 659.25, dur: 0.24, gain: 0.1, delay: 0.08 });
  tone({ type: "triangle", freq: 783.99, dur: 0.32, gain: 0.09, delay: 0.16 });
  tone({ type: "sine", freq: 1046.5, dur: 0.4, gain: 0.06, delay: 0.22 });
}

export function playCollision() {
  noiseBurst({ dur: 0.22, gain: 0.22, freq: 140 });
  tone({ type: "square", freq: 90, freqEnd: 42, dur: 0.18, gain: 0.08, filterFreq: 220 });
}

export function playPickup() {
  tone({ type: "sine", freq: 660, dur: 0.1, gain: 0.1 });
  tone({ type: "triangle", freq: 990, dur: 0.16, gain: 0.08, delay: 0.06 });
  tone({ type: "sine", freq: 1320, dur: 0.2, gain: 0.05, delay: 0.12 });
}

export function playWin() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => {
    tone({ type: "sine", freq, dur: 0.45, gain: 0.1, delay: i * 0.12 });
    tone({ type: "triangle", freq: freq * 2, dur: 0.35, gain: 0.04, delay: i * 0.12 + 0.04 });
  });
}

export function playLose() {
  tone({ type: "sawtooth", freq: 220, freqEnd: 80, dur: 0.7, gain: 0.08, filterFreq: 600 });
  tone({ type: "triangle", freq: 165, freqEnd: 55, dur: 0.85, gain: 0.07, delay: 0.1 });
  noiseBurst({ dur: 0.4, gain: 0.08, freq: 90 });
}

export function playUi() {
  tone({ type: "sine", freq: 740, dur: 0.08, gain: 0.06 });
}
