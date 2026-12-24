window.KANUN.register({
  order: 11,
  id: "gardener",
  name: "Садовник",
  craft: "рисует иней",
  color: "#d5e2e6",
  star: { x: 0.18, y: 0.48 },
  lines: [
    "Садовник ведёт по траве тонкую кисть холода.",
    "Каждая былинка получает свой тихий белый узор.",
    "К полуночи сад стоит в серебряной тишине."
  ],
  whisper: "На оконном стекле уже проступил первый морозный лист.",
  sound: { freq: 311, freq2: 392, wave: "triangle", dur: 1.3, gain: 0.024 },
  accent: function accent(api) {
    const ctx = api.ctx;
    const w = api.w;
    const h = api.h;
    const t = api.t;
    const pointer = api.pointer || { x: 0.5, y: 0.5 };
    const level = api.level;
    if (!ctx || !(level > 0)) return;

    ctx.save();

    const sway = Math.sin(t * 0.65) * 0.035 + (pointer.x - 0.5) * 0.05;
    const lean = (pointer.y - 0.5) * 0.03;
    ctx.translate(w * 0.07, h * 0.93);
    ctx.rotate(-0.42 + sway + lean);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#d5e2e6";
    ctx.fillStyle = "#d5e2e6";
    ctx.lineWidth = 1.15;

    ctx.globalAlpha = 0.78 * level;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(3.2, -16, 1.4, -34);
    ctx.stroke();

    const twigs = [
      { y: -8, dir: 1, len: 13 },
      { y: -13, dir: -1, len: 11 },
      { y: -18, dir: 1, len: 12 },
      { y: -23, dir: -1, len: 10 },
      { y: -28, dir: 1, len: 8 },
      { y: -32, dir: -1, len: 6 }
    ];

    for (let i = 0; i < twigs.length; i++) {
      const twig = twigs[i];
      const tipX = 1.6 + twig.dir * twig.len;
      const tipY = twig.y - twig.len * 0.42;
      ctx.beginPath();
      ctx.moveTo(1.6, twig.y);
      ctx.lineTo(tipX, tipY);
      ctx.moveTo(1.6 + twig.dir * twig.len * 0.42, twig.y - twig.len * 0.16);
      ctx.lineTo(1.6 + twig.dir * twig.len * 0.52, twig.y - twig.len * 0.52);
      ctx.stroke();

      ctx.globalAlpha = 0.55 * level;
      ctx.beginPath();
      ctx.arc(tipX, tipY, 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.78 * level;
    }

    ctx.globalAlpha = 0.62 * level;
    ctx.beginPath();
    ctx.arc(1.4, -34, 1.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
});
