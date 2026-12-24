window.KANUN.register({
  order: 18,
  id: "birds",
  name: "Хранитель птиц",
  craft: "оставляет след крыла",
  color: "#c5d0d8",
  star: { x: 0.60, y: 0.60 },
  lines: [
    "Я выпускаю в небо две тихие птицы.",
    "Их крылья чертят след, который держится дольше полёта.",
    "Ночь принимает этот путь и хранит его до рассвета."
  ],
  whisper: "Дальняя птица молчит, а пустая ветка всё ещё ждёт её тени.",
  sound: { freq: 392, freq2: 494, wave: "sine", dur: 0.7, gain: 0.02 },
  accent: function accent(api) {
    const ctx = api.ctx;
    const w = api.w;
    const h = api.h;
    const t = api.t;
    const pointer = api.pointer || { x: 0.5, y: 0.4 };
    const level = api.level || 0;
    if (!ctx || level <= 0) return;

    function wrapX(x, margin) {
      const span = w + margin * 2;
      return ((x + margin) % span + span) % span - margin;
    }

    function drawBird(x, y, scale, flap, tilt) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt);
      ctx.scale(scale, scale);

      ctx.beginPath();
      ctx.moveTo(-7.2, 0.4);
      ctx.quadraticCurveTo(-2.4, -2.1, 3.6, -1.1);
      ctx.quadraticCurveTo(6.4, -0.4, 7.4, 0.2);
      ctx.quadraticCurveTo(5.2, 1.6, 1.4, 1.8);
      ctx.quadraticCurveTo(-3.6, 1.7, -7.2, 0.4);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(6.6, -0.2);
      ctx.lineTo(10.2, -0.7);
      ctx.lineTo(6.8, 0.7);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-0.6, -0.4);
      ctx.quadraticCurveTo(-1.8, -5.8 - flap * 5.4, -8.6, -3.2 - flap * 6.2);
      ctx.quadraticCurveTo(-4.2, -1.1, -0.6, -0.4);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0.8, 0.2);
      ctx.quadraticCurveTo(1.6, 4.4 + flap * 3.6, 7.2, 2.6 + flap * 4.4);
      ctx.quadraticCurveTo(3.4, 0.8, 0.8, 0.2);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    const driftX = (pointer.x - 0.5) * 18;
    const driftY = (pointer.y - 0.4) * 12;
    const leadX = wrapX(t * 46 + driftX, 48);
    const leadY = h * 0.17 + Math.sin(t * 0.52) * 13 + driftY;
    const followX = wrapX(t * 46 - 42 + driftX, 48);
    const followY = leadY + 20 + Math.sin(t * 0.68 + 1.1) * 7;
    const leadFlap = Math.sin(t * 7.4);
    const followFlap = Math.sin(t * 7.4 + 0.9);
    const size = Math.max(0.85, Math.min(w, h) / 780);

    ctx.save();
    ctx.fillStyle = "#c5d0d8";
    ctx.globalAlpha = 0.58 * level;
    drawBird(leadX, leadY, size, leadFlap, -0.08 + leadFlap * 0.04);
    ctx.globalAlpha = 0.42 * level;
    drawBird(followX, followY, size * 0.82, followFlap, -0.05 + followFlap * 0.04);
    ctx.restore();
  }
});
