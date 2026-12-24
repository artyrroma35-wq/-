(function () {
  let ctx = null;
  let master = null;
  let wind = null;
  let enabled = false;

  function ensure() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.0;
    master.connect(ctx.destination);
  }

  function startWind() {
    if (!ctx || wind) return;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 8, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.4;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 420;
    filter.Q.value = 0.6;
    const gain = ctx.createGain();
    gain.gain.value = 0.024;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();
    wind = src;
  }

  function tone(freq, dur, type, gainValue) {
    if (!enabled || !ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.value = freq;
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainValue || 0.05, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  window.KanunAudio = {
    async enable() {
      ensure();
      if (!ctx) return false;
      if (ctx.state === "suspended" || ctx.state === "interrupted") {
        try {
          await Promise.race([
            ctx.resume(),
            new Promise((resolve) => setTimeout(resolve, 500)),
          ]);
        } catch (err) {
          return false;
        }
      }
      if (ctx.state === "suspended") return false;
      enabled = true;
      startWind();
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.58, ctx.currentTime + 0.4);
      return true;
    },
    disable() {
      enabled = false;
      if (!ctx || !master) return;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
    },
    isEnabled() {
      return enabled;
    },
    wake(craft) {
      if (!craft || !craft.sound) return;
      const s = craft.sound;
      const dur = Math.min(s.dur || 1.2, 1.6);
      const gain = Math.min(s.gain || 0.026, 0.026);
      tone(s.freq || 220, dur, s.wave === "square" ? "sine" : s.wave || "sine", gain);
      if (s.freq2) tone(s.freq2, dur, "sine", gain * 0.45);
    },
    bell() {
      tone(523.25, 1.8, "sine", 0.028);
      tone(784.0, 1.4, "sine", 0.014);
    },
    tick() {
      tone(880, 0.08, "square", 0.012);
    },
  };
})();
