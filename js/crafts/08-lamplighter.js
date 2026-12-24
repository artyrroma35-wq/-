window.KANUN.register({
  order: 8,
  id: "lamplighter",
  name: "Фонарщик",
  craft: "зажигает улицу",
  color: "#f0c36a",
  star: { x: 0.56, y: 0.40 },
  lines: [
    "Фонарщик касается фитиля, и стекло отвечает теплом.",
    "Над мостовой встаёт маленький круг света.",
    "Улица больше не прячется в темноте."
  ],
  whisper: "Одинокий фонарь ещё дрожит на углу, и ночная улица держит его отблеск.",
  sound: { freq: 294, freq2: 370, wave: "triangle", dur: 1.1, gain: 0.028 },
  accent: function accent(api) {
    const ctx = api.ctx;
    const level = api.level;
    if (!ctx || level <= 0) return;

    ctx.save();

    const sway = (api.pointer.x - 0.5) * 10;
    const lift = (api.pointer.y - 0.5) * 4;
    const x = api.w * 0.56 + sway;
    const y = api.h * 0.71 + lift + Math.sin(api.t * 1.6) * 1.4;
    const flicker = 0.78 + 0.22 * Math.sin(api.t * 2.7);
    const radius = Math.min(api.w, api.h) * 0.038;
    const glow = ctx.createRadialGradient(x, y, 1.2, x, y, radius);

    glow.addColorStop(0, "rgba(240, 195, 106, " + 0.62 * level * flicker + ")");
    glow.addColorStop(0.4, "rgba(240, 195, 106, " + 0.24 * level * flicker + ")");
    glow.addColorStop(1, "rgba(240, 195, 106, 0)");

    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
});
