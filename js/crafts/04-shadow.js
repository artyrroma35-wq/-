window.KANUN.register({
  order: 4,
  id: "shadow",
  name: "Художник теней",
  craft: "ставит луну",
  color: "#f0e2c0",
  star: { x: 0.63, y: 0.27 },
  lines: [
    "Луна встаёт над крышами и кладёт на снег первую длинную тень.",
    "Художник теней оставляет свету край, где ночь ещё дышит.",
    "Каждый дом получает тихую полосу, уходящую прочь от луны."
  ],
  whisper: "Лунный свет ложится тонкой чертой, и тень идёт следом, едва касаясь снега.",
  sound: { freq: 233, freq2: 294, wave: "sine", dur: 1.6, gain: 0.03 },
  accent: function accent(api) {
    const ctx = api.ctx;
    const w = api.w;
    const h = api.h;
    const t = api.t;
    const pointer = api.pointer || { x: 0.5, y: 0.4 };
    const level = api.level || 0;
    if (!ctx || level <= 0) return;

    ctx.save();

    const mx = w * 0.78 + (pointer.x - 0.5) * 12;
    const my = h * 0.16 + (pointer.y - 0.5) * 8;
    const sway = Math.sin(t * 0.28) * 7;
    const x0 = mx - 6;
    const y0 = my + 16;
    const x1 = w * 0.2 + sway + (pointer.x - 0.5) * 22;
    const y1 = h * 0.73;

    const shadow = ctx.createLinearGradient(x0, y0, x1, y1);
    shadow.addColorStop(0, "rgba(16, 20, 32, 0)");
    shadow.addColorStop(0.18, "rgba(16, 20, 32, " + 0.14 * level + ")");
    shadow.addColorStop(1, "rgba(16, 20, 32, 0)");
    ctx.strokeStyle = shadow;
    ctx.lineWidth = Math.max(9, Math.min(w, h) * 0.026);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(w * 0.5 + sway, h * 0.43, x1, y1);
    ctx.stroke();

    const moonlit = ctx.createLinearGradient(mx, my, x1 + 8, y1 - 6);
    moonlit.addColorStop(0, "rgba(240, 226, 192, " + 0.16 * level + ")");
    moonlit.addColorStop(0.55, "rgba(240, 226, 192, " + 0.08 * level + ")");
    moonlit.addColorStop(1, "rgba(240, 226, 192, 0)");
    ctx.strokeStyle = moonlit;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(mx + 3, my + 11);
    ctx.quadraticCurveTo(w * 0.54 + sway * 0.55, h * 0.41, x1 + 8, y1 - 7);
    ctx.stroke();

    ctx.restore();
  }
});
