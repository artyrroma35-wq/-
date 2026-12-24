window.KANUN.register({
  order: 9,
  id: "river",
  name: "Речник",
  craft: "держит отражение",
  color: "#8eabc4",
  star: { x: 0.42, y: 0.44 },
  lines: [
    "Речник держит тёмную воду, чтобы в ней не погас огонь окон.",
    "Лёд принимает звёзды и не даёт им уйти на дно.",
    "Пока река молчит, отражение стоит ровнее самой ночи."
  ],
  whisper: "Под чёрным льдом река ещё помнит свет и тихо возвращает его небу.",
  sound: { freq: 185, freq2: 233, wave: "sine", dur: 1.7, gain: 0.03 },
  accent: function accent(api) {
    var ctx = api.ctx;
    var w = api.w;
    var h = api.h;
    var t = api.t;
    var pointer = api.pointer || { x: 0.5, y: 0.4 };
    var level = api.level || 0;
    var top;
    var band;
    var shift;
    var i;
    var x;
    var y;
    var wobble;
    var lights;
    var len;
    var alpha;

    if (!ctx || level <= 0) return;

    top = h * 0.8;
    band = h - top;
    shift = (pointer.x - 0.5) * w * 0.035 + (pointer.y - 0.4) * 4;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (i = 0; i < 5; i++) {
      y = top + band * (0.16 + i * 0.15) + Math.sin(t * 0.42 + i) * 1.3;
      alpha = (0.08 + (i % 3) * 0.018) * level;
      ctx.strokeStyle = "rgba(142, 171, 196, " + alpha + ")";
      ctx.lineWidth = 1 + (i % 2) * 0.35;
      ctx.beginPath();
      for (x = 0; x <= w; x += 12) {
        wobble =
          Math.sin(x * 0.018 + t * 0.5 + i * 0.65) * (2 + i * 0.22) +
          Math.sin(x * 0.007 - t * 0.26) * 1.05;
        if (x === 0) ctx.moveTo(x + shift * (0.35 + i * 0.07), y + wobble);
        else ctx.lineTo(x + shift * (0.35 + i * 0.07), y + wobble);
      }
      ctx.stroke();
    }

    lights = [0.19, 0.34, 0.49, 0.64, 0.78];
    for (i = 0; i < lights.length; i++) {
      x = lights[i] * w + shift + Math.sin(t * 0.32 + i) * 1.8;
      len = band * (0.26 + (i % 3) * 0.07);
      alpha = 0.1 * level;
      ctx.strokeStyle = "rgba(214, 188, 132, " + alpha + ")";
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(x, top + 7);
      ctx.lineTo(x + Math.sin(t * 0.55 + i) * 1.4, top + 7 + len);
      ctx.stroke();
    }

    ctx.restore();
  }
});
