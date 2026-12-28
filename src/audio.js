const NOTE = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.0,
};

export class GameAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.playing = false;
    this.bpm = 128;
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
    this.pattern = null;
    this.beatPulse = 0;
  }

  ensure() {
    if (this.ctx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.22;
    this.sfxGain.gain.value = 0.35;
    this.musicGain.connect(this.master);
    this.sfxGain.connect(this.master);
    this.master.connect(this.ctx.destination);
    this.applyMute();
  }

  async resume() {
    this.ensure();
    if (this.ctx.state !== 'running') await this.ctx.resume();
  }

  setMuted(muted) {
    this.muted = muted;
    this.applyMute();
  }

  applyMute() {
    if (!this.master) return;
    this.master.gain.value = this.muted ? 0 : 1;
  }

  startMusic(level) {
    this.ensure();
    this.stopMusic();
    this.bpm = level.bpm;
    this.pattern = level.music;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.05;
    this.playing = true;
    this.scheduler();
  }

  stopMusic() {
    this.playing = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  scheduler() {
    if (!this.playing || !this.ctx) return;
    const secondsPerStep = 60 / this.bpm / 4;
    while (this.nextTime < this.ctx.currentTime + 0.12) {
      this.playStep(this.step, this.nextTime);
      this.nextTime += secondsPerStep;
      this.step += 1;
    }
    this.timer = setTimeout(() => this.scheduler(), 25);
  }

  playStep(step, time) {
    const p = this.pattern;
    const i = step % 16;
    if (i % 4 === 0) this.kick(time);
    if (i === 4 || i === 12) this.snare(time);
    if (i % 2 === 0) this.hat(time, i % 4 === 0 ? 0.03 : 0.05);
    const bass = p.bass[i];
    if (bass) this.tone(NOTE[bass], time, 0.16, 'sawtooth', 0.09, this.musicGain);
    const lead = p.lead[step % p.lead.length];
    if (lead) this.tone(NOTE[lead], time, 0.12, 'square', 0.045, this.musicGain);
    if (i === 0) this.beatPulse = 1;
  }

  kick(time) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.frequency.setValueAtTime(140, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);
    gain.gain.setValueAtTime(0.9, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.18);
  }

  snare(time) {
    const buffer = this.noiseBuffer(0.12);
    const src = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    src.buffer = buffer;
    filter.type = 'highpass';
    filter.frequency.value = 1200;
    gain.gain.setValueAtTime(0.35, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(time);
  }

  hat(time, vol) {
    const buffer = this.noiseBuffer(0.04);
    const src = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    src.buffer = buffer;
    filter.type = 'highpass';
    filter.frequency.value = 6000;
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(time);
  }

  tone(freq, time, dur, type, vol, dest) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  noiseBuffer(duration) {
    const length = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  jump() {
    this.blip(520, 0.08, 'square', 0.08);
  }

  orb() {
    this.blip(740, 0.1, 'triangle', 0.1);
  }

  portal() {
    this.blip(300, 0.16, 'sawtooth', 0.08);
    this.blip(600, 0.12, 'square', 0.05);
  }

  pad() {
    this.blip(420, 0.1, 'triangle', 0.1);
  }

  coin() {
    this.blip(880, 0.08, 'square', 0.08);
    this.blip(1320, 0.12, 'triangle', 0.06);
  }

  death() {
    if (!this.ctx) return;
    const time = this.ctx.currentTime;
    const buffer = this.noiseBuffer(0.28);
    const src = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    src.buffer = buffer;
    gain.gain.setValueAtTime(0.4, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
    src.connect(gain);
    gain.connect(this.sfxGain);
    src.start(time);
    this.tone(180, time, 0.22, 'sawtooth', 0.12, this.sfxGain);
  }

  win() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [523, 659, 784, 1046].forEach((freq, i) => {
      this.tone(freq, t + i * 0.09, 0.16, 'square', 0.08, this.sfxGain);
    });
  }

  blip(freq, dur, type, vol) {
    if (!this.ctx) return;
    this.tone(freq, this.ctx.currentTime, dur, type, vol, this.sfxGain);
  }
}
