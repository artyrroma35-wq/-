export class AudioBus {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.master = null;
  }

  ensure() {
    if (this.ctx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.18;
    this.master.connect(this.ctx.destination);
  }

  resume() {
    this.ensure();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  setEnabled(on) {
    this.enabled = on;
    if (this.master) this.master.gain.value = on ? 0.18 : 0;
  }

  tone(freq, dur, type = 'square', gain = 0.2, slide = 0) {
    if (!this.enabled) return;
    this.ensure();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  jump() { this.tone(420, 0.12, 'square', 0.12, 180); }
  land() { this.tone(140, 0.08, 'triangle', 0.1); }
  coin() { this.tone(880, 0.1, 'square', 0.12); this.tone(1320, 0.16, 'square', 0.08); }
  checkpoint() { this.tone(520, 0.12, 'triangle', 0.14, 200); }
  portal() { this.tone(240, 0.22, 'sawtooth', 0.08, 320); }
  hurt() { this.tone(160, 0.2, 'sawtooth', 0.12, -80); }
  place() { this.tone(300, 0.07, 'square', 0.1); }
  win() {
    this.tone(523, 0.12, 'square', 0.12);
    setTimeout(() => this.tone(659, 0.12, 'square', 0.12), 90);
    setTimeout(() => this.tone(784, 0.2, 'square', 0.12), 180);
  }
}
