// All sound is synthesised: granite rumble on pebbled ice, the clack of a
// take-out, brush swishes while sweeping, and a small chime for points.
let ctx = null, master = null, muted = false, rumble = null, rumbleGain = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
  } catch { ctx = null; }
}
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function noiseBuffer(seconds = 1) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

// The low rolling roar of a stone, started at release and faded at rest.
export function startRumble() {
  if (!ctx || rumble) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(2); src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 240;
  rumbleGain = ctx.createGain(); rumbleGain.gain.value = 0.0;
  rumbleGain.gain.linearRampToValueAtTime(0.20, ctx.currentTime + 0.25);
  src.connect(filter).connect(rumbleGain).connect(master);
  src.start();
  rumble = src;
}
export function setRumble(speed, sweeping) {
  if (!ctx || !rumbleGain) return;
  const level = Math.min(0.24, speed / 1600) + (sweeping > 0.2 ? 0.05 : 0);
  rumbleGain.gain.setTargetAtTime(level, ctx.currentTime, 0.08);
}
export function stopRumble() {
  if (!ctx || !rumble) return;
  rumbleGain.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
  const src = rumble; rumble = null;
  setTimeout(() => { try { src.stop(); } catch { /* already stopped */ } }, 500);
}

export function clack(power) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1150 + Math.min(700, power * 2), t);
  osc.frequency.exponentialRampToValueAtTime(420, t + 0.09);
  gain.gain.setValueAtTime(Math.min(0.5, 0.12 + power / 500), t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
  osc.connect(gain).connect(master);
  osc.start(t); osc.stop(t + 0.16);
}

export function swish() {
  if (!ctx) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(0.25);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = 2600; filter.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.10, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
  src.connect(filter).connect(gain).connect(master);
  src.start();
}

export function chime(points) {
  if (!ctx) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  for (let i = 0; i < Math.min(4, 1 + points); i++) {
    const t = ctx.currentTime + i * 0.13;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = notes[i];
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(gain).connect(master);
    osc.start(t); osc.stop(t + 0.55);
  }
}

export function releaseThump() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(150, t);
  osc.frequency.exponentialRampToValueAtTime(70, t + 0.18);
  gain.gain.setValueAtTime(0.25, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
  osc.connect(gain).connect(master);
  osc.start(t); osc.stop(t + 0.25);
}
