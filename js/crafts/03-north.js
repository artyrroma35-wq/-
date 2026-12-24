window.KANUN.register({
  order: 3,
  id: "north",
  name: "Север",
  craft: "ведёт сияние",
  color: "#8fcdb8",
  star: { x: 0.48, y: 0.24 },
  lines: [
    "Север ведёт по небу тонкую ленту сияния.",
    "Зелёно-голубой свет ложится выше холмов и не касается крыш.",
    "Ночь принимает этот холодный огонь и становится шире."
  ],
  whisper: "Сияние дышит тихо, будто небо само вспоминает северный ветер.",
  sound: { freq: 220, freq2: 277, wave: "triangle", dur: 1.8, gain: 0.028 },
  accent: function accent(api) {
    var ctx = api.ctx;
    var w = api.w;
    var h = api.h;
    var t = api.t;
    var pointer = api.pointer;
    var level = api.level;
    var drift = (pointer.x - 0.5) * 22;
    var lift = (pointer.y - 0.4) * 12;
    var opacity = 0.16 * level;
    var x;
    var y;
    var base;
    var ribbon;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ribbon = ctx.createLinearGradient(0, 0, w, 0);
    ribbon.addColorStop(0, "rgba(92, 158, 196, " + opacity + ")");
    ribbon.addColorStop(0.48, "rgba(143, 205, 184, " + opacity + ")");
    ribbon.addColorStop(1, "rgba(108, 176, 188, " + opacity + ")");

    ctx.beginPath();
    base = h * 0.15 + lift;
    for (x = 0; x <= w; x += 6) {
      y =
        base +
        Math.sin(x * 0.007 + t * 0.38 + drift * 0.03) * 20 +
        Math.sin(x * 0.017 - t * 0.24) * 8;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = ribbon;
    ctx.lineWidth = 16;
    ctx.stroke();

    ctx.restore();
  }
});
