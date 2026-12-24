window.KANUN.register({
  order: 1,
  id: "cartographer",
  name: "Картограф",
  craft: "чертит горизонт",
  color: "#c4b08a",
  star: { x: 0.22, y: 0.34 },
  lines: [
    "Я провожу горизонт, и ночь впервые узнаёт, где кончается небо.",
    "Холмы встают по этой черте, тихо и без лишнего света.",
    "Пока линия держится, деревне есть на что опереться."
  ],
  whisper: "У края деревни холмы ещё безымянны, но черта уже лежит на своём месте.",
  sound: { freq: 174, freq2: 220, wave: "sine", dur: 1.4, gain: 0.035 },
  accent: function accent(api) {
    const ctx = api.ctx;
    const w = api.w;
    const h = api.h;
    const t = api.t;
    const level = api.level;
    const pointer = api.pointer || { x: 0.5, y: 0.5 };

    ctx.save();

    const horizon = h * 0.68;
    const sway = (pointer.x - 0.5) * 10;
    const lift = (pointer.y - 0.5) * 4;

    function hillY(x) {
      return (
        horizon +
        lift +
        Math.sin(x * 0.006 + 0.4) * 16 +
        Math.sin(x * 0.015) * 8 +
        Math.sin(t * 0.15 + x * 0.002) * 1.2
      );
    }

    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = "#c4b08a";

    ctx.globalAlpha = 0.38 * level;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 6) {
      const y = hillY(x + sway);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.globalAlpha = 0.18 * level;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const y = hillY(x) + 18 + Math.sin(x * 0.01 + t * 0.08) * 3;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.globalAlpha = 0.28 * level;
    ctx.lineWidth = 1;
    const step = Math.max(36, w / 18);
    for (let x = step * 0.5; x < w; x += step) {
      const y = hillY(x);
      const tall = Math.round(x / step) % 4 === 0;
      ctx.beginPath();
      ctx.moveTo(x, y - (tall ? 7 : 4));
      ctx.lineTo(x, y + (tall ? 7 : 4));
      ctx.stroke();
    }

    const travel = ((t * 0.035) % 1) * w;
    const ty = hillY(travel);
    ctx.globalAlpha = 0.5 * level;
    ctx.fillStyle = "#e8d7b0";
    ctx.beginPath();
    ctx.arc(travel, ty, 1.6, 0, Math.PI * 2);
    ctx.fill();

    const bx = w * 0.08;
    const by = h * 0.9;
    ctx.globalAlpha = 0.32 * level;
    ctx.strokeStyle = "#c4b08a";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + 54, by);
    ctx.moveTo(bx, by - 4);
    ctx.lineTo(bx, by + 4);
    ctx.moveTo(bx + 27, by - 3);
    ctx.lineTo(bx + 27, by + 3);
    ctx.moveTo(bx + 54, by - 4);
    ctx.lineTo(bx + 54, by + 4);
    ctx.stroke();

    ctx.restore();
  }
});
