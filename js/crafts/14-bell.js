window.KANUN.register({
  order: 14,
  id: "bell",
  name: "Колокольник",
  craft: "ударяет в колокол",
  color: "#e6d3a4",
  star: { x: 0.58, y: 0.52 },
  lines: [
    "Колокольник ударяет в колокол, и круг звука расходится по небу.",
    "Медный голос проходит над крышами и не сразу стихает.",
    "После удара ночь ещё держит тонкий след этого звона."
  ],
  whisper: "В зимнем воздухе колокол звучит дольше, будто мороз несёт его дальше.",
  sound: { freq: 523, freq2: 784, wave: "sine", dur: 2.2, gain: 0.04 },
  accent: function accent(api) {
    var ctx = api.ctx;
    var w = api.w;
    var h = api.h;
    var t = api.t;
    var pointer = api.pointer || { x: 0.5, y: 0.4 };
    var level = api.level || 0;
    var cx;
    var cy;
    var cycle;
    var phase;
    var maxR;
    var radius;
    var fade;
    var opacity;

    if (!ctx || level <= 0) return;

    cx = w * 0.58 + (pointer.x - 0.5) * 10;
    cy = h * 0.52 + (pointer.y - 0.4) * 8;
    cycle = 2.2;
    phase = (t % cycle) / cycle;
    maxR = Math.min(w, h) * 0.16;
    radius = 6 + phase * maxR;
    fade = 1 - phase;
    opacity = 0.22 * fade * level;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineWidth = 1.4 + fade * 1.2;
    ctx.strokeStyle = "rgba(230, 211, 164, " + opacity + ")";
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
});
