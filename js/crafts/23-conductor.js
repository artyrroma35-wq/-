window.KANUN.register({
  order: 23,
  id: "conductor",
  name: "Дирижёр",
  craft: "держит общий темп",
  color: "#efe8d8",
  star: { x: 0.52, y: 0.32 },
  lines: [
    "Я поднимаю руку, и ночь берёт один общий такт.",
    "Каждое ремесло входит в долю, не обгоняя соседа.",
    "Пока жест держится, мастера звучат вместе."
  ],
  whisper: "Многие ремёсла сходятся в одном тихом темпе, и ночь идёт ровно.",
  sound: { freq: 240, freq2: 360, wave: "sine", dur: 1.3, gain: 0.03 },
  accent: function accent(api) {
    const ctx = api.ctx;
    const w = api.w;
    const h = api.h;
    const t = api.t;
    const pointer = api.pointer || { x: 0.5, y: 0.4 };
    const level = Math.max(0, Math.min(1, api.level || 0));
    if (!ctx || level <= 0) return;

    const driftX = (pointer.x - 0.5) * 8;
    const driftY = (pointer.y - 0.5) * 5;
    const cx = 0.52 * w + driftX;
    const cy = 0.32 * h + driftY;
    const rise = Math.sin(t * 1.55);
    const lift = rise * 9;
    const span = Math.min(w, h) * 0.026;
    const tipAngle = -Math.PI * 0.5 + rise * 0.55;
    const tipX = cx + Math.cos(tipAngle) * span * 1.15;
    const tipY = cy - lift + Math.sin(tipAngle) * span * 0.55;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.strokeStyle = "#efe8d8";
    ctx.lineWidth = 1.05;
    ctx.globalAlpha = 0.26 * level;
    ctx.beginPath();
    ctx.arc(cx, cy - lift, span, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    ctx.globalAlpha = 0.12 * level;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(cx, cy + lift * 0.35, span * 0.62, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();

    ctx.globalAlpha = 0.22 * level;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 6);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    ctx.globalAlpha = 0.42 * level;
    ctx.fillStyle = "#efe8d8";
    ctx.beginPath();
    ctx.arc(tipX, tipY, 1.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
});
