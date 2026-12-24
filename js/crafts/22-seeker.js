window.KANUN.register({
  order: 22,
  id: "seeker",
  name: "Искатель",
  craft: "прячет мелкую находку",
  color: "#e8c98a",
  star: { x: 0.38, y: 0.36 },
  lines: [
    "Я прячу в ночи одну мелкую находку и не зову к ней по имени.",
    "Она лежит тихо, тёплая, как искра на холодном снегу.",
    "Если подойти ближе, точка чуть светлеет и выдаёт себя."
  ],
  whisper: "Где-то среди этой ночи спрятана маленькая тёплая находка.",
  sound: { freq: 330, freq2: 415, wave: "triangle", dur: 1.0, gain: 0.024 },
  accent: function accent(api) {
    const ctx = api.ctx;
    const w = api.w;
    const h = api.h;
    const t = api.t;
    const level = api.level;
    const pointer = api.pointer || { x: 0.5, y: 0.4 };

    ctx.save();

    const sx = w * 0.273;
    const sy = h * 0.742;
    const px = pointer.x * w;
    const py = pointer.y * h;
    const reach = Math.max(72, Math.min(w, h) * 0.14);
    const dist = Math.hypot(px - sx, py - sy);
    const near = Math.max(0, 1 - dist / reach);
    const glow = near * near;
    const pulse = 0.94 + 0.06 * Math.sin(t * 1.35);
    const haloR = 5.5 + glow * 4.5;

    const halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, haloR);
    halo.addColorStop(0, "rgba(232, 201, 138, " + (0.16 + glow * 0.22) * level + ")");
    halo.addColorStop(1, "rgba(232, 201, 138, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sx, sy, haloR, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = (0.2 + glow * 0.28) * level * pulse;
    ctx.fillStyle = "#e8c98a";
    ctx.beginPath();
    ctx.arc(sx, sy, 1.05 + glow * 0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
});
