window.KANUN.register({
  order: 6,
  id: "glazier",
  name: "Стеклодув",
  craft: "зажигает окна",
  color: "#e2b15a",
  star: { x: 0.84, y: 0.40 },
  lines: [
    "Стеклодув ставит в тёмные проёмы тонкое тёплое стекло.",
    "Окна вспыхивают одно за другим, будто в домах зажгли свечи.",
    "Над горизонтом остаются крошечные золотые огоньки."
  ],
  whisper: "За тёплыми окнами ночь становится тише и ближе.",
  sound: { freq: 262, freq2: 330, wave: "sine", dur: 1.2, gain: 0.03 },
  accent: function accent(api) {
    var ctx = api.ctx;
    var w = api.w;
    var h = api.h;
    var t = api.t;
    var pointer = api.pointer || { x: 0.5, y: 0.4 };
    var level = api.level;
    if (!ctx || !(level > 0)) return;

    var glints = [
      { x: 0.09, y: 0.652, s: 1.5, p: 0.3 },
      { x: 0.21, y: 0.664, s: 1.2, p: 1.2 },
      { x: 0.34, y: 0.646, s: 1.7, p: 2.1 },
      { x: 0.47, y: 0.658, s: 1.3, p: 2.8 },
      { x: 0.59, y: 0.670, s: 1.6, p: 3.5 },
      { x: 0.72, y: 0.650, s: 1.4, p: 4.2 },
      { x: 0.84, y: 0.662, s: 1.8, p: 5.0 },
      { x: 0.93, y: 0.648, s: 1.1, p: 5.7 }
    ];

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    for (var i = 0; i < glints.length; i++) {
      var g = glints[i];
      var flicker = 0.52 + 0.48 * Math.sin(t * (1.15 + g.p * 0.12) + g.p);
      var near = 1 - Math.min(1, Math.hypot(g.x - pointer.x, g.y - pointer.y) * 1.35);
      var alpha = level * flicker * (0.42 + near * 0.28);
      var x = g.x * w;
      var y = h * g.y;
      var ww = g.s * 2.1;
      var hh = g.s * 2.7;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#e2b15a";
      ctx.fillRect(x, y, ww, hh);

      var glow = ctx.createRadialGradient(x + ww * 0.5, y + hh * 0.5, 0.4, x + ww * 0.5, y + hh * 0.5, 11);
      glow.addColorStop(0, "rgba(226, 177, 90, 0.55)");
      glow.addColorStop(1, "rgba(226, 177, 90, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x + ww * 0.5, y + hh * 0.5, 11, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
});
