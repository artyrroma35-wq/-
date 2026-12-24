window.KANUN.register({
  order: 24,
  id: "threshold",
  name: "Хозяин порога",
  craft: "открывает ночь",
  color: "#f3ead8",
  star: { x: 0.66, y: 0.36 },
  lines: [
    "Я открываю порог: ночь собрана и ждёт вашего шага.",
    "За этой чертой стоят все мастера, и свет уже не спорит с тенью.",
    "Входите спокойно: готовая ночь держит дверь открытой."
  ],
  whisper: "Останьтесь ещё немного: за порогом ночь не торопит и хранит тёплый след.",
  sound: { freq: 262, freq2: 330, wave: "sine", dur: 1.8, gain: 0.032 },
  accent: function accent(api) {
    const ctx = api.ctx;
    if (!ctx) return;

    const w = api.w;
    const h = api.h;
    const t = api.t;
    const level = Math.max(0, Math.min(1, api.level || 0));
    if (level <= 0) return;

    const pointer = api.pointer || { x: 0.5, y: 0.5 };
    const sway = (pointer.x - 0.5) * 8;
    const lift = (pointer.y - 0.5) * 3;
    const breath = 0.88 + 0.12 * Math.sin(t * 0.7);

    const cx = w * 0.5 + sway;
    const sillY = h * 0.92 + lift;
    const doorW = Math.min(w, h) * 0.11;
    const doorH = Math.min(w, h) * 0.16;
    const left = cx - doorW / 2;
    const right = cx + doorW / 2;
    const top = sillY - doorH;
    const arch = doorW * 0.18;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#f3ead8";

    const glow = ctx.createLinearGradient(cx, top, cx, sillY);
    glow.addColorStop(0, "rgba(243, 234, 216, 0)");
    glow.addColorStop(1, "rgba(243, 234, 216, " + (0.08 * level * breath) + ")");
    ctx.fillStyle = glow;
    ctx.fillRect(left, top, doorW, doorH);

    ctx.globalAlpha = 0.34 * level * breath;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(left, sillY);
    ctx.lineTo(left, top + arch);
    ctx.quadraticCurveTo(left, top, cx, top);
    ctx.quadraticCurveTo(right, top, right, top + arch);
    ctx.lineTo(right, sillY);
    ctx.stroke();

    ctx.globalAlpha = 0.42 * level;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(cx - doorW * 0.72, sillY);
    ctx.lineTo(cx + doorW * 0.72, sillY);
    ctx.stroke();

    ctx.globalAlpha = 0.18 * level;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - doorW * 0.42, sillY + 6);
    ctx.lineTo(cx + doorW * 0.42, sillY + 6);
    ctx.stroke();

    ctx.restore();
  }
});
