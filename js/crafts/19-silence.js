window.KANUN.register({
  order: 19,
  id: "silence",
  name: "Хранитель тишины",
  craft: "бережёт паузы",
  color: "#aeb6c2",
  star: { x: 0.46, y: 0.62 },
  lines: [
    "Между двумя звуками я оставляю узкую паузу.",
    "Тишина стоит ровно и не просит лишнего света.",
    "Пока пауза на месте, ночь может вдохнуть."
  ],
  whisper: "В паузе ещё слышен шаг, который так и не сделали.",
  sound: { freq: 110, freq2: 165, wave: "sine", dur: 2.4, gain: 0.018 },
  accent: function accent(api) {
    const ctx = api.ctx;
    const level = api.level || 0;
    if (!ctx || level <= 0) return;

    ctx.save();

    const pointer = api.pointer || { x: 0.5, y: 0.4 };
    const x = api.w * 0.46 + (pointer.x - 0.5) * 3;
    const y = api.h * 0.62 + (pointer.y - 0.5) * 2;
    const span = Math.max(14, Math.min(api.w, api.h) * 0.022);
    const opacity = 0.34;

    ctx.globalAlpha = opacity * level * 0.5;
    ctx.strokeStyle = "#aeb6c2";
    ctx.lineWidth = 1;
    ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.moveTo(x - span, y);
    ctx.lineTo(x + span, y);
    ctx.stroke();

    ctx.restore();
  }
});
