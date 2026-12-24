window.KANUN.register({
  order: 13,
  id: "clock",
  name: "Часовщик",
  craft: "считает проснувшихся",
  color: "#cfc3ae",
  star: { x: 0.44, y: 0.54 },
  lines: [
    "Часовщик считает проснувшихся и не торопит никого из мастеров.",
    "Каждый, кто уже открыл глаза, ложится в его тихий счёт.",
    "Пока цифра не станет полной, ночь ещё собирает своих."
  ],
  whisper: "Время этой ночи проходит тихо, шаг за шагом, пока стрелка делает свой круг.",
  sound: { freq: 440, freq2: 554, wave: "square", dur: 0.12, gain: 0.012 },
  accent: function accent(api) {
    const ctx = api.ctx;
    const w = api.w;
    const h = api.h;
    const t = api.t;
    const pointer = api.pointer || { x: 0.5, y: 0.4 };
    const level = Math.max(0, Math.min(1, api.level || 0));
    if (!ctx || level <= 0) return;

    const driftX = (pointer.x - 0.5) * 5;
    const driftY = (pointer.y - 0.5) * 3;
    const cx = w * 0.44 + 18 + driftX;
    const cy = h * 0.54 + 16 + driftY;
    const r = Math.max(8, Math.min(w, h) * 0.014);
    const angle = t * 0.28 - Math.PI / 2;
    const tick = angle + Math.PI * 0.5;

    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#cfc3ae";
    ctx.lineWidth = 0.85;

    ctx.globalAlpha = 0.38 * level;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 0.52 * level;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(tick) * (r - 2.4), cy + Math.sin(tick) * (r - 2.4));
    ctx.lineTo(cx + Math.cos(tick) * (r + 0.6), cy + Math.sin(tick) * (r + 0.6));
    ctx.stroke();

    ctx.globalAlpha = 0.7 * level;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * (r - 2.2), cy + Math.sin(angle) * (r - 2.2));
    ctx.stroke();

    ctx.globalAlpha = 0.55 * level;
    ctx.fillStyle = "#cfc3ae";
    ctx.beginPath();
    ctx.arc(cx, cy, 1.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
});
