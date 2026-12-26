let ctx = null;
let muted = false;

function context() {
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, duration, type, gainValue) {
  if (muted) return;
  const audio = context();
  if (!audio) return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(gainValue, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + duration);
}

export function unlockAudio() {
  context();
}

export function setMuted(value) {
  muted = Boolean(value);
}

export function isMuted() {
  return muted;
}

export function playEat() {
  tone(620, 0.09, "triangle", 0.08);
  tone(880, 0.12, "sine", 0.05);
}

export function playGolden() {
  tone(740, 0.1, "triangle", 0.08);
  tone(980, 0.16, "sine", 0.06);
  tone(1240, 0.2, "sine", 0.04);
}

export function playTurn() {
  tone(240, 0.04, "sine", 0.025);
}

export function playDie() {
  tone(180, 0.28, "sawtooth", 0.06);
  tone(90, 0.4, "triangle", 0.05);
}

export function playStart() {
  tone(420, 0.08, "triangle", 0.05);
  tone(640, 0.12, "sine", 0.04);
}
