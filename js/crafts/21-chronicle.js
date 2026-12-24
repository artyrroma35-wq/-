window.KANUN.register({
  order: 21,
  id: "chronicle",
  name: "Летописец",
  craft: "записывает, что успели",
  color: "#d2c4ae",
  star: { x: 0.20, y: 0.58 },
  lines: [
    "К полуночи холмы уже стояли на своём месте.",
    "Окна зажглись, и улица перестала прятаться.",
    "Снег лёг тихо, и ночь успела собраться."
  ],
  whisper: "Ночь запомнит тихие дела, которые успели дописать до рассвета.",
  sound: { freq: 156, freq2: 196, wave: "triangle", dur: 1.4, gain: 0.028 },
  accent: function accent(api) {
    const ctx = api.ctx;
    const w = api.w;
    const h = api.h;
    const t = api.t;
    const pointer = api.pointer || { x: 0.5, y: 0.4 };
    const level = api.level;
    if (!ctx || !(level > 0)) return;

    ctx.save();

    const sway = (pointer.x - 0.5) * 8;
    const lift = (pointer.y - 0.5) * 5;
    const ox = w * 0.20 + sway;
    const oy = h * 0.58 + 26 + lift + Math.sin(t * 0.35) * 1.1;

    ctx.lineCap = "round";
    ctx.strokeStyle = "#d2c4ae";
    ctx.lineWidth = 1.05;

    ctx.globalAlpha = 0.4 * level;
    ctx.beginPath();
    ctx.moveTo(ox - 24, oy);
    ctx.lineTo(ox + 30, oy);
    ctx.stroke();

    ctx.globalAlpha = 0.2 * level;
    ctx.beginPath();
    ctx.moveTo(ox - 24, oy + 7);
    ctx.lineTo(ox + 18, oy + 7);
    ctx.stroke();

    ctx.globalAlpha = 0.58 * level;
    ctx.lineWidth = 1.2;
    const marks = [-18, -12, -6, 0];
    for (let i = 0; i < marks.length; i++) {
      const x = ox + marks[i];
      ctx.beginPath();
      ctx.moveTo(x, oy - 9);
      ctx.lineTo(x, oy + 3);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(ox - 20, oy + 2);
    ctx.lineTo(ox + 2, oy - 8);
    ctx.stroke();

    ctx.restore();
  }
});
