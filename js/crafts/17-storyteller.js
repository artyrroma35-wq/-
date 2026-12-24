window.KANUN.register({
  order: 17,
  id: "storyteller",
  name: "Сказитель",
  craft: "рассказывает короткую быль",
  color: "#dcc7a6",
  star: { x: 0.74, y: 0.58 },
  lines: [
    "В ту зиму колодец замёрз, и воду брали из проруби на реке.",
    "Мальчик нёс ведро домой и остановился, услышав дальний колокол.",
    "Когда он обернулся, на снегу уже не было его следов."
  ],
  whisper: "Ведро он донёс, а что услышал, так и не рассказал.",
  sound: { freq: 175, freq2: 220, wave: "triangle", dur: 1.5, gain: 0.03 },
  accent: function accent(api) {
    const ctx = api.ctx;
    const w = api.w;
    const h = api.h;
    const t = api.t;
    const pointer = api.pointer || { x: 0.5, y: 0.4 };
    const level = api.level;
    if (!ctx || !(level > 0) || !(w > 0) || !(h > 0)) return;

    ctx.save();

    const sway = (pointer.x - 0.5) * 10;
    const lift = (pointer.y - 0.5) * 4;
    const cx = w * 0.82 + sway;
    const cy = h * 0.88 + lift + Math.sin(t * 0.42) * 1.1;
    const open = 1 + Math.sin(t * 0.55) * 0.045;
    const ink = "#dcc7a6";

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;

    ctx.globalAlpha = 0.26 * level;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 52, cy + 12);
    ctx.quadraticCurveTo(
      cx - 28,
      cy + 8 + Math.sin(t * 0.28) * 1.6,
      cx - 10,
      cy + 5
    );
    ctx.stroke();

    ctx.globalAlpha = 0.18 * level;
    ctx.beginPath();
    ctx.moveTo(cx - 48, cy + 15);
    ctx.quadraticCurveTo(cx - 24, cy + 11, cx - 9, cy + 8);
    ctx.stroke();

    ctx.globalAlpha = 0.12 * level;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 7);
    ctx.lineTo(cx - 16 * open, cy - 5);
    ctx.lineTo(cx - 15 * open, cy + 8);
    ctx.lineTo(cx, cy + 6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx, cy - 7);
    ctx.lineTo(cx + 16 * open, cy - 5);
    ctx.lineTo(cx + 15 * open, cy + 8);
    ctx.lineTo(cx, cy + 6);
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = 0.58 * level;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 7);
    ctx.lineTo(cx - 16 * open, cy - 5);
    ctx.lineTo(cx - 15 * open, cy + 8);
    ctx.lineTo(cx, cy + 6);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - 7);
    ctx.lineTo(cx + 16 * open, cy - 5);
    ctx.lineTo(cx + 15 * open, cy + 8);
    ctx.lineTo(cx, cy + 6);
    ctx.closePath();
    ctx.stroke();

    ctx.globalAlpha = 0.46 * level;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 7);
    ctx.lineTo(cx, cy + 6);
    ctx.stroke();

    ctx.globalAlpha = 0.24 * level;
    ctx.lineWidth = 0.7;
    for (let i = 0; i < 3; i++) {
      const yy = cy - 2.2 + i * 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 12.2, yy);
      ctx.lineTo(cx - 3.2, yy + 0.35);
      ctx.moveTo(cx + 3.2, yy + 0.35);
      ctx.lineTo(cx + 12.2, yy);
      ctx.stroke();
    }

    ctx.restore();
  }
});
