window.KANUN.register({
  order: 7,
  id: "baker",
  name: "Пекарь",
  craft: "пускает дым",
  color: "#d7c4a8",
  star: { x: 0.70, y: 0.42 },
  lines: [
    "Пекарь ставит в печь последний каравай, и ночь принимает тёплый запах.",
    "Над крышами поднимается дым, тонкий, как нить от дальней зари.",
    "Пока хлеб доходит, деревня дышит ровно и тихо."
  ],
  whisper: "В глубине печи ещё тлеют угли, и из трубы тянется слабый дым.",
  sound: { freq: 165, freq2: 208, wave: "sine", dur: 1.5, gain: 0.03 },
  accent: function accent(api) {
    var ctx = api.ctx;
    var w = api.w;
    var h = api.h;
    var t = api.t;
    var pointer = api.pointer;
    var level = api.level;
    if (!ctx || !(level > 0) || !(w > 0) || !(h > 0)) return;

    ctx.save();

    var horizon = h * 0.68;
    var px = pointer && typeof pointer.x === "number" ? pointer.x : 0.5;
    var py = pointer && typeof pointer.y === "number" ? pointer.y : 0.4;
    var originX = w * 0.70 + (px - 0.5) * w * 0.03;
    var originY = horizon - h * 0.012 + (py - 0.4) * h * 0.01;
    var rise = h * 0.24;
    var steps = 36;
    var i;
    var u;
    var sway;
    var drift;
    var x;
    var y;
    var fade;
    var radius;

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.globalCompositeOperation = "source-over";

    ctx.beginPath();
    ctx.lineWidth = 1.15;
    for (i = 0; i <= steps; i++) {
      u = i / steps;
      sway = Math.sin(t * 0.72 + u * 5.4) * (4 + u * 16);
      drift = (px - 0.5) * u * 22 + Math.sin(t * 0.31 + u * 2.1) * u * 6;
      x = originX + sway + drift;
      y = originY - u * rise + Math.sin(t * 0.48 + u * 3.6) * (2 + u * 4);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "rgba(215, 196, 168, " + (0.38 * level) + ")";
    ctx.stroke();

    ctx.beginPath();
    ctx.lineWidth = 0.7;
    for (i = 0; i <= steps; i++) {
      u = i / steps;
      sway = Math.sin(t * 0.66 + 0.8 + u * 5.1) * (3 + u * 12);
      drift = (px - 0.5) * u * 16 + Math.cos(t * 0.27 + u * 2.4) * u * 5;
      x = originX + 3 + sway + drift;
      y = originY - u * rise * 0.92 + Math.sin(t * 0.41 + u * 3.2) * (2 + u * 3);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "rgba(232, 224, 210, " + (0.22 * level) + ")";
    ctx.stroke();

    for (i = 0; i < 14; i++) {
      u = ((t * 0.12 + i / 14) % 1);
      sway = Math.sin(t * 0.72 + u * 5.4) * (4 + u * 16);
      drift = (px - 0.5) * u * 22 + Math.sin(t * 0.31 + u * 2.1) * u * 6;
      x = originX + sway + drift;
      y = originY - u * rise + Math.sin(t * 0.48 + u * 3.6) * (2 + u * 4);
      fade = (1 - u) * (0.16 + 0.08 * Math.sin(t * 1.05 + i));
      radius = 0.9 + u * 2.6;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(215, 196, 168, " + (fade * level) + ")";
      ctx.fill();
    }

    ctx.restore();
  }
});
