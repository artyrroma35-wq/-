window.KANUN.register({
  order: 20,
  id: "light",
  name: "Переводчик света",
  craft: "сводит цвета ночи",
  color: "#f2e6c8",
  star: { x: 0.32, y: 0.60 },
  lines: [
    "Переводчик света сводит холодные и тёплые краски ночи.",
    "У горизонта синева тихо переходит в мягкое золото.",
    "Небо остаётся глубоким, а край деревни уже теплеет."
  ],
  whisper: "Холодный свет у горизонта становится тёплым так тихо, что ночь едва это замечает.",
  sound: { freq: 208, freq2: 262, wave: "sine", dur: 1.7, gain: 0.028 },
  accent: function accent(api) {
    var ctx = api.ctx;
    var w = api.w;
    var h = api.h;
    var t = api.t;
    var pointer = api.pointer || { x: 0.5, y: 0.4 };
    var level = api.level;
    if (!ctx || !(level > 0) || !(w > 0) || !(h > 0)) return;

    ctx.save();

    var horizon = h * 0.68;
    var sway = (pointer.x - 0.5) * 16;
    var lift = (pointer.y - 0.5) * 5;
    var breath = 0.94 + 0.06 * Math.sin(t * 0.36);
    var opacity = breath;
    var alpha = opacity * api.level * 0.25;
    var top = horizon - h * 0.11 + lift;
    var bottom = horizon + h * 0.09 + lift;
    var wash = ctx.createLinearGradient(0, top, 0, bottom);

    wash.addColorStop(0, "rgba(242, 230, 200, 0)");
    wash.addColorStop(0.42, "rgba(242, 230, 200, " + alpha * 0.55 + ")");
    wash.addColorStop(0.58, "rgba(242, 230, 200, " + alpha + ")");
    wash.addColorStop(1, "rgba(242, 230, 200, 0)");

    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = wash;
    ctx.fillRect(0, top, w, bottom - top);

    var glowX = w * 0.32 + sway;
    var glowY = horizon + lift;
    var glowR = Math.min(w, h) * 0.22;
    var glow = ctx.createRadialGradient(glowX, glowY, 4, glowX, glowY, glowR);
    glow.addColorStop(0, "rgba(242, 230, 200, " + alpha * 0.7 + ")");
    glow.addColorStop(0.55, "rgba(232, 196, 140, " + alpha * 0.28 + ")");
    glow.addColorStop(1, "rgba(242, 230, 200, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(glowX, glowY, glowR * 1.35, glowR * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
});
