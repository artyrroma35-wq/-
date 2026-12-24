window.KANUN.register({
  order: 15,
  id: "composer",
  name: "Композитор",
  craft: "держит тон ночи",
  color: "#c9b7d6",
  star: { x: 0.72, y: 0.50 },
  lines: [
    "Композитор держит тон ночи, чтобы голоса мастеров не расходились.",
    "Одна нота тянется над крышами и не спешит погаснуть.",
    "Когда тон встанет ровно, пауза между звуками тоже станет музыкой."
  ],
  whisper: "Удержанная нота звучит тише ветра, и тишина между нотами бережёт её след.",
  sound: { freq: 196, freq2: 294, wave: "sine", dur: 2.0, gain: 0.034 },
  accent: function accent(api) {
    const ctx = api.ctx;
    const w = api.w;
    const h = api.h;
    const t = api.t;
    const pointer = api.pointer || { x: 0.5, y: 0.4 };
    const level = Math.max(0, Math.min(1, api.level || 0));
    if (!ctx || level <= 0) return;

    const cx = w * 0.72 + (pointer.x - 0.5) * 10;
    const cy = h * 0.5 + (pointer.y - 0.5) * 8;
    const span = Math.min(w * 0.2, 168);
    const amp = 6.4 + Math.sin(t * 0.48) * 1.1;
    const x0 = cx - span;
    const x1 = cx + span;
    const step = 3;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    for (let x = x0; x <= x1; x += step) {
      const u = (x - x0) / (x1 - x0);
      const envelope = Math.sin(u * Math.PI);
      const y =
        cy +
        Math.sin(x * 0.046 + t * 1.08) * amp * envelope +
        Math.sin(x * 0.092 - t * 0.62) * 1.8 * envelope;
      if (x === x0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "rgba(201, 183, 214, " + 0.26 * level + ")";
    ctx.lineWidth = 1.05;
    ctx.stroke();

    ctx.beginPath();
    for (let x = x0; x <= x1; x += step + 1) {
      const u = (x - x0) / (x1 - x0);
      const envelope = Math.sin(u * Math.PI);
      const y = cy + 10 + Math.sin(x * 0.031 + t * 0.74) * 3.4 * envelope;
      if (x === x0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "rgba(201, 183, 214, " + 0.11 * level + ")";
    ctx.lineWidth = 0.8;
    ctx.stroke();

    const notes = [
      { u: 0.24, lift: -15, stem: 10.5 },
      { u: 0.5, lift: -19, stem: 12.5 },
      { u: 0.76, lift: -14, stem: 10 }
    ];
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i];
      const nx = x0 + (x1 - x0) * n.u;
      const envelope = Math.sin(n.u * Math.PI);
      const ny =
        cy +
        Math.sin(nx * 0.046 + t * 1.08) * amp * envelope +
        n.lift +
        Math.sin(t * 0.86 + i * 1.4) * 1.1;
      const pulse = 0.72 + 0.28 * Math.sin(t * 1.05 + i * 1.6);

      ctx.globalAlpha = 0.32 * level * pulse;
      ctx.fillStyle = "#c9b7d6";
      ctx.beginPath();
      ctx.ellipse(nx, ny, 3.0, 2.15, -0.42, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.strokeStyle = "rgba(201, 183, 214, " + 0.3 * level * pulse + ")";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(nx + 2.5, ny - 0.3);
      ctx.lineTo(nx + 2.5, ny - n.stem);
      ctx.stroke();
    }

    ctx.restore();
  }
});
