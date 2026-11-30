// Ember Clash — synthesized sound effects. One clear job: every sound the
// game makes is built here with WebAudio oscillators and filtered noise, so
// the game ships no audio files and never touches the network.
let audioCtx = null;
let muted = false;

export function ensureAudio() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  } catch {
    audioCtx = null;
  }
  return audioCtx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
  } catch { /* audio is decoration; a failure never breaks the fight */ }
}

function noiseBurst(dur, vol, cutoff) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
  } catch { /* ignore */ }
}

export const sfx = {
  punch() { noiseBurst(0.09, 0.5, 900); tone(160, 0.1, 'sine', 0.5, 60); },
  kick() { noiseBurst(0.12, 0.55, 700); tone(120, 0.14, 'sine', 0.55, 45); },
  uppercut() { tone(220, 0.18, 'sawtooth', 0.22, 520); noiseBurst(0.12, 0.4, 1200); },
  block() { tone(1400, 0.05, 'square', 0.14, 900); noiseBurst(0.04, 0.2, 3000); },
  whiff() { noiseBurst(0.07, 0.16, 1800); },
  jump() { tone(300, 0.12, 'sine', 0.12, 640); },
  fireball() { tone(880, 0.22, 'sawtooth', 0.16, 180); noiseBurst(0.18, 0.22, 2400); },
  fireballHit() { noiseBurst(0.16, 0.5, 1100); tone(200, 0.16, 'sine', 0.45, 55); },
  ko() { tone(90, 0.7, 'sine', 0.7, 30); noiseBurst(0.5, 0.6, 500); tone(55, 0.9, 'triangle', 0.5, 28); },
  roundStart() { tone(660, 0.12, 'square', 0.18); setTimeout(() => tone(880, 0.2, 'square', 0.2), 130); },
  roundWin() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.22), i * 110)); },
  select() { tone(520, 0.08, 'square', 0.16, 780); },
};
