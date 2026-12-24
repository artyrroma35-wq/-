window.KANUN.register({
  order: 2,
  id: "astronomer",
  name: "Астроном",
  craft: "расставляет звёзды",
  color: "#e7e1d2",
  star: { x: 0.34, y: 0.28 },
  lines: [
    "Я ставлю звёзды по одной, чтобы небо не сбилось со счёта.",
    "Каждая искра держит своё место и не спорит с соседней.",
    "Когда последняя точка встанет, ночь обретёт глубину."
  ],
  whisper: "Между двумя звёздами лежит тишина длиннее любой дороги.",
  sound: { freq: 196, freq2: 247, wave: "sine", dur: 1.5, gain: 0.03 },
  accent(api) {
    const ctx = api.ctx;
    const w = api.w;
    const h = api.h;
    const t = api.t;
    const level = Math.max(0, Math.min(1, api.level || 0));
    if (level <= 0) return;

    const px = (api.pointer && api.pointer.x) || 0.5;
    const py = (api.pointer && api.pointer.y) || 0.4;
    const driftX = (px - 0.5) * 6;
    const driftY = (py - 0.5) * 4;

    const asterism = [
      { x: 0.22, y: 0.11, r: 1.05, p: 0.2 },
      { x: 0.27, y: 0.08, r: 0.85, p: 1.1 },
      { x: 0.33, y: 0.12, r: 1.25, p: 2.4 },
      { x: 0.31, y: 0.18, r: 0.9, p: 0.7 },
      { x: 0.25, y: 0.17, r: 0.75, p: 3.0 },
      { x: 0.38, y: 0.09, r: 0.7, p: 1.8 },
      { x: 0.41, y: 0.15, r: 0.95, p: 2.9 }
    ];
    const links = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
      [2, 5],
      [5, 6],
      [6, 3]
    ];

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    for (let i = 0; i < links.length; i++) {
      const a = asterism[links[i][0]];
      const b = asterism[links[i][1]];
      ctx.moveTo(a.x * w + driftX, a.y * h + driftY);
      ctx.lineTo(b.x * w + driftX, b.y * h + driftY);
    }
    ctx.strokeStyle = "rgba(231, 225, 210, " + (0.22 * level) + ")";
    ctx.lineWidth = 0.8;
    ctx.stroke();

    for (let i = 0; i < asterism.length; i++) {
      const s = asterism[i];
      const tw = 0.55 + 0.45 * Math.sin(t * (0.9 + i * 0.13) + s.p);
      const x = s.x * w + driftX;
      const y = s.y * h + driftY;
      const r = s.r * (0.85 + 0.2 * tw);
      ctx.globalAlpha = level * tw;
      ctx.fillStyle = "#f4efe2";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = level * tw * 0.28;
      ctx.beginPath();
      ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
});
