window.KANUN.register({
  order: 5,
  id: "architect",
  name: "Архитектор",
  craft: "ставит дома",
  color: "#b7a48a",
  star: { x: 0.76, y: 0.33 },
  lines: [
    "Архитектор ставит дома вдоль тёмного горизонта.",
    "Стены поднимаются тихо, ряд за рядом.",
    "Крыши закрывают улицу, и деревня обретает форму."
  ],
  whisper: "Над спящей деревней крыши лежат ровно, как ладони.",
  sound: { freq: 147, freq2: 196, wave: "triangle", dur: 1.3, gain: 0.032 },
  accent: function accent(api) {
    const ctx = api.ctx;
    const w = api.w;
    const h = api.h;
    const level = api.level;
    if (!ctx || level <= 0) return;

    const horizon = h * 0.68;
    const drift = (api.pointer.x - 0.5) * 8;
    const breath = Math.sin(api.t * 0.35) * 1.2;
    const x = w * 0.31 + drift;
    const houseW = Math.max(16, w * 0.026);
    const wallH = h * 0.036;
    const roofH = h * 0.026;
    const base = horizon + h * 0.018 + breath;
    const top = base - wallH;
    const peak = top - roofH;

    ctx.save();
    ctx.globalAlpha = 0.78 * level;
    ctx.fillStyle = "#0a0e16";
    ctx.fillRect(x, top, houseW, wallH + 6);

    ctx.beginPath();
    ctx.moveTo(x - 3, top);
    ctx.lineTo(x + houseW / 2, peak);
    ctx.lineTo(x + houseW + 3, top);
    ctx.closePath();
    ctx.fillStyle = "#080c14";
    ctx.fill();

    ctx.fillStyle = "#0a0e16";
    ctx.fillRect(x + houseW * 0.7, peak + roofH * 0.28, 3.5, roofH * 0.62);
    ctx.restore();
  }
});
