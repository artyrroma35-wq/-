window.KANUN.register({
  order: 10,
  id: "snow",
  name: "Мастер снега",
  craft: "сыплет снег",
  color: "#f4efe6",
  star: { x: 0.28, y: 0.42 },
  lines: [
    "Я сыплю снег над крышами, и воздух становится гуще и тише.",
    "Каждая снежинка идёт своим медленным путём и ложится на своё место.",
    "Когда белый слой закроет улицу, деревня уснёт под ровным покровом."
  ],
  whisper: "Снег падает тихо, будто ночь сама считает каждую снежинку.",
  sound: { freq: 349, freq2: 440, wave: "sine", dur: 0.9, gain: 0.022 },
  accent: function accent(api) {
    const ctx = api.ctx;
    const w = api.w;
    const h = api.h;
    const t = api.t;
    const pointer = api.pointer || { x: 0.5, y: 0.4 };
    const level = Math.max(0, Math.min(1, api.level || 0));
    if (!ctx || level <= 0) return;

    const count = 16;
    const drift = (pointer.x - 0.5) * 14;
    const lift = (pointer.y - 0.4) * 8;

    ctx.save();
    ctx.fillStyle = "#f4efe6";

    for (let i = 0; i < count; i++) {
      const seed = i * 1.73;
      const fall = 0.028 + (i % 5) * 0.006;
      const sway = Math.sin(t * 0.18 + seed) * 0.016;
      const xNorm = ((i * 0.061 + sway + pointer.x * 0.012) % 1 + 1) % 1;
      const yNorm = ((t * fall + i * 0.067) % 1.14) - 0.07;
      const x = xNorm * w + drift;
      const y = yNorm * h + lift;
      const r = 0.85 + (i % 4) * 0.32;
      const breath = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(t * 0.55 + seed));

      ctx.globalAlpha = 0.7 * level * breath;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
});
