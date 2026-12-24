window.KANUN.register({
  order: 16,
  id: "poet",
  name: "Поэт",
  craft: "кладёт строку на снег",
  color: "#efe4cc",
  star: { x: 0.82, y: 0.48 },
  lines: [
    "Строка ложится на снег тонкой чертой.",
    "Буквы не тают, пока ночь их бережёт.",
    "След остаётся тише любого шага."
  ],
  whisper: "На снегу осталась строка, и ветер её почти не трогает.",
  sound: { freq: 277, freq2: 349, wave: "sine", dur: 1.6, gain: 0.026 },
  accent: function accent(api) {
    var ctx = api.ctx;
    var w = api.w;
    var h = api.h;
    var t = api.t;
    var pointer = api.pointer || { x: 0.5, y: 0.4 };
    var level = api.level;
    if (!ctx || !(level > 0) || !(w > 0) || !(h > 0)) return;

    var px = typeof pointer.x === "number" ? pointer.x : 0.5;
    var py = typeof pointer.y === "number" ? pointer.y : 0.4;
    var driftX = (px - 0.5) * 12;
    var driftY = (py - 0.4) * 5;
    var breath = Math.sin(t * 0.38) * 0.7;
    var x = w * 0.74 + driftX;
    var y = h * 0.805 + driftY + breath;
    var size = Math.max(11, Math.min(14, Math.min(w, h) * 0.02));
    var wordW;

    ctx.save();
    ctx.globalAlpha = 0.32 * level;
    ctx.fillStyle = "#efe4cc";
    ctx.font = "500 " + size + "px Palatino, Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("строка", x, y);

    wordW = ctx.measureText("строка").width;
    ctx.globalAlpha = 0.22 * level;
    ctx.strokeStyle = "#efe4cc";
    ctx.lineWidth = 0.7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - wordW * 0.48, y + size * 0.52);
    ctx.lineTo(x + wordW * 0.48, y + size * 0.52);
    ctx.stroke();
    ctx.restore();
  }
});
