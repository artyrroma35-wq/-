(function () {
  const canvas = document.getElementById("sky");
  const ctx = canvas.getContext("2d");

  const state = {
    w: 0,
    h: 0,
    dpr: 1,
    t: 0,
    lastNow: 0,
    seed: 1,
    rng: Math.random,
    pointer: { x: 0.5, y: 0.4 },
    wake: 0,
    all: false,
    selected: null,
    snow: [],
    stars: [],
    houses: [],
    flakesFrost: [],
    running: true,
    frameId: 0,
  };

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function resize() {
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    state.dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2);
    state.w = window.innerWidth;
    state.h = window.innerHeight;
    canvas.width = Math.floor(state.w * state.dpr);
    canvas.height = Math.floor(state.h * state.dpr);
    canvas.style.width = state.w + "px";
    canvas.style.height = state.h + "px";
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  }

  function rebuild(seed) {
    state.seed = seed >>> 0;
    state.rng = mulberry32(state.seed);
    const rnd = state.rng;
    state.stars = Array.from({ length: 160 }, () => ({
      x: rnd(),
      y: rnd() * 0.72,
      r: 0.4 + rnd() * 1.4,
      p: rnd() * Math.PI * 2,
      s: 0.4 + rnd() * 1.2,
    }));
    state.snow = Array.from({ length: state.w < 700 ? 90 : 160 }, () => ({
      x: rnd(),
      y: rnd(),
      r: 0.6 + rnd() * 1.8,
      v: 0.012 + rnd() * 0.03,
      drift: (rnd() - 0.5) * 0.02,
    }));
    const count = state.w < 700 ? 7 : 11;
    state.houses = Array.from({ length: count }, (_, i) => {
      const w = 0.06 + rnd() * 0.07;
      return {
        x: 0.04 + (i / count) * 0.9 + rnd() * 0.02,
        w,
        h: 0.08 + rnd() * 0.1,
        roof: 0.03 + rnd() * 0.03,
        windows: 1 + Math.floor(rnd() * 3),
        warm: rnd(),
        smoke: rnd() > 0.45,
      };
    });
    state.flakesFrost = Array.from({ length: 18 }, () => ({
      x: rnd(),
      y: 0.78 + rnd() * 0.18,
      s: 4 + rnd() * 8,
      a: rnd() * Math.PI,
    }));
  }

  function craftLevel(index, total) {
    if (state.all) return 1;
    const start = index / total;
    return Math.max(0, Math.min(1, (state.wake - start) * total));
  }

  function levelOf(id) {
    const crafts = window.KANUN.crafts;
    const i = crafts.findIndex((c) => c.id === id);
    if (i < 0) return 0;
    return craftLevel(i, crafts.length);
  }

  function horizonY() {
    return state.h * 0.68;
  }

  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, state.h);
    const light = levelOf("light");
    g.addColorStop(0, "#050814");
    g.addColorStop(0.45, light > 0.2 ? "#10182c" : "#0a1020");
    g.addColorStop(0.72, "#1a2233");
    g.addColorStop(1, "#0c1018");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, state.w, state.h);
  }

  function drawStars(amount) {
    if (amount <= 0) return;
    for (const s of state.stars) {
      const tw = 0.45 + 0.55 * Math.sin(state.t * s.s + s.p);
      ctx.globalAlpha = amount * tw;
      ctx.fillStyle = "#f4efe2";
      ctx.beginPath();
      ctx.arc(s.x * state.w, s.y * state.h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawAurora(amount) {
    if (amount <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let band = 0; band < 3; band++) {
      ctx.beginPath();
      const base = state.h * (0.16 + band * 0.05);
      for (let x = 0; x <= state.w; x += 8) {
        const y =
          base +
          Math.sin(x * 0.008 + state.t * 0.35 + band) * 18 +
          Math.sin(x * 0.02 + state.t * 0.2) * 8;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle =
        band === 1
          ? `rgba(120, 196, 168, ${0.16 * amount})`
          : `rgba(92, 140, 196, ${0.12 * amount})`;
      ctx.lineWidth = 18 - band * 3;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMoon(amount) {
    if (amount <= 0) return;
    const x = state.w * 0.78 + (state.pointer.x - 0.5) * 12;
    const y = state.h * 0.16 + (state.pointer.y - 0.5) * 8;
    const r = Math.min(state.w, state.h) * 0.055;
    ctx.globalAlpha = amount;
    const glow = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.2);
    glow.addColorStop(0, "rgba(244, 236, 214, 0.35)");
    glow.addColorStop(1, "rgba(244, 236, 214, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f3ead2";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(180, 168, 140, 0.35)";
    ctx.beginPath();
    ctx.arc(x - r * 0.25, y - r * 0.1, r * 0.18, 0, Math.PI * 2);
    ctx.arc(x + r * 0.2, y + r * 0.22, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawHills(amount) {
    if (amount <= 0) return;
    const y0 = horizonY();
    ctx.globalAlpha = amount;
    ctx.fillStyle = "#121826";
    ctx.beginPath();
    ctx.moveTo(0, state.h);
    ctx.lineTo(0, y0 + 20);
    for (let x = 0; x <= state.w; x += 12) {
      const y =
        y0 +
        Math.sin(x * 0.006 + state.seed) * 16 +
        Math.sin(x * 0.015) * 8;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(state.w, state.h);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawVillage(amount, windows, smoke, lamps) {
    if (amount <= 0) return;
    const y0 = horizonY() + 8;
    for (const h of state.houses) {
      const x = h.x * state.w;
      const w = h.w * state.w;
      const ht = h.h * state.h;
      const top = y0 - ht;
      ctx.globalAlpha = amount;
      ctx.fillStyle = "#0b0f18";
      ctx.fillRect(x, top, w, ht + 8);
      ctx.beginPath();
      ctx.moveTo(x - 4, top);
      ctx.lineTo(x + w / 2, top - h.roof * state.h);
      ctx.lineTo(x + w + 4, top);
      ctx.closePath();
      ctx.fillStyle = "#090d14";
      ctx.fill();

      if (windows > 0) {
        for (let i = 0; i < h.windows; i++) {
          const wx = x + 8 + i * ((w - 16) / h.windows);
          const wy = top + ht * 0.38;
          const flicker = 0.65 + 0.35 * Math.sin(state.t * (1.2 + h.warm) + i);
          ctx.fillStyle = `rgba(226, 177, 90, ${windows * flicker})`;
          ctx.fillRect(wx, wy, 7, 9);
        }
      }

      if (smoke > 0 && h.smoke) {
        ctx.strokeStyle = `rgba(210, 214, 220, ${0.18 * smoke})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        const sx = x + w * 0.7;
        const sy = top - h.roof * state.h;
        ctx.moveTo(sx, sy);
        for (let k = 1; k <= 8; k++) {
          ctx.lineTo(
            sx + Math.sin(state.t * 0.8 + k + h.warm * 6) * 6,
            sy - k * 8
          );
        }
        ctx.stroke();
      }

      if (lamps > 0) {
        const lx = x + w + 6;
        ctx.fillStyle = `rgba(226, 177, 90, ${0.8 * lamps})`;
        ctx.beginPath();
        ctx.arc(lx, y0 - 16, 2.2, 0, Math.PI * 2);
        ctx.fill();
        const lg = ctx.createRadialGradient(lx, y0 - 16, 1, lx, y0 - 16, 22);
        lg.addColorStop(0, `rgba(226, 177, 90, ${0.22 * lamps})`);
        lg.addColorStop(1, "rgba(226, 177, 90, 0)");
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx, y0 - 16, 22, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawRiver(amount) {
    if (amount <= 0) return;
    const y = state.h * 0.84;
    ctx.globalAlpha = amount;
    const g = ctx.createLinearGradient(0, y, 0, state.h);
    g.addColorStop(0, "rgba(28, 42, 64, 0.9)");
    g.addColorStop(1, "rgba(8, 12, 20, 0.95)");
    ctx.fillStyle = g;
    ctx.fillRect(0, y, state.w, state.h - y);
    ctx.strokeStyle = "rgba(226, 177, 90, 0.18)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 7; i++) {
      const yy = y + 10 + i * 8;
      ctx.beginPath();
      for (let x = 0; x <= state.w; x += 10) {
        const wobble = Math.sin(x * 0.03 + state.t * 0.7 + i) * 2;
        if (x === 0) ctx.moveTo(x, yy + wobble);
        else ctx.lineTo(x, yy + wobble);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawSnow(amount) {
    if (amount <= 0) return;
    ctx.fillStyle = "#e4eef6";
    for (const f of state.snow) {
      f.y += f.v * 0.22;
      f.x += f.drift * 0.35 + (state.pointer.x - 0.5) * 0.0008;
      if (f.y > 1.05) {
        f.y = -0.05;
        f.x = Math.random();
      }
      if (f.x < -0.05) f.x = 1.05;
      if (f.x > 1.05) f.x = -0.05;
      ctx.globalAlpha = amount * 0.85;
      ctx.beginPath();
      ctx.arc(f.x * state.w, f.y * state.h, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFrost(amount) {
    if (amount <= 0) return;
    ctx.strokeStyle = `rgba(220, 230, 236, ${0.35 * amount})`;
    ctx.lineWidth = 1;
    for (const f of state.flakesFrost) {
      const x = f.x * state.w;
      const y = f.y * state.h;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(f.a);
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, f.s);
        ctx.moveTo(0, f.s * 0.55);
        ctx.lineTo(f.s * 0.25, f.s * 0.75);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function starPos(craft) {
    const s = craft.star || { x: 0.5, y: 0.3 };
    return { x: s.x * state.w, y: s.y * state.h };
  }

  function drawWeaver(amount) {
    if (amount <= 0) return;
    const crafts = window.KANUN.crafts;
    ctx.strokeStyle = `rgba(243, 234, 216, ${0.22 * amount})`;
    ctx.lineWidth = 1;
    for (let i = 0; i < crafts.length - 1; i++) {
      if (craftLevel(i, crafts.length) < 0.4) continue;
      if (craftLevel(i + 1, crafts.length) < 0.2) continue;
      const a = starPos(crafts[i]);
      const b = starPos(crafts[i + 1]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }

  function drawCraftStars() {
    const crafts = window.KANUN.crafts;
    crafts.forEach((craft, i) => {
      const lvl = craftLevel(i, crafts.length);
      if (lvl <= 0) return;
      const p = starPos(craft);
      const selected = state.selected === craft.id;
      const pulse = 1 + Math.sin(state.t * 2 + i) * 0.08;
      const r = (selected ? 7 : 4.2) * pulse;
      ctx.globalAlpha = 0.35 + lvl * 0.65;
      ctx.fillStyle = craft.color || "#f3ead8";
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = "rgba(243, 234, 216, 0.8)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 6, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    });
  }

  function drawClock() {
    /* The HTML counter shows how many masters are awake. */
  }

  function drawGround(amount) {
    if (amount <= 0) return;
    const y = state.h * 0.9;
    ctx.globalAlpha = amount;
    const g = ctx.createLinearGradient(0, y, 0, state.h);
    g.addColorStop(0, "rgba(232, 228, 218, 0)");
    g.addColorStop(1, "rgba(232, 228, 218, 0.16)");
    ctx.fillStyle = g;
    ctx.fillRect(0, y, state.w, state.h - y);
    ctx.globalAlpha = 1;
  }

  function drawVignette() {
    const g = ctx.createRadialGradient(
      state.w * 0.5,
      state.h * 0.42,
      Math.min(state.w, state.h) * 0.2,
      state.w * 0.5,
      state.h * 0.5,
      Math.max(state.w, state.h) * 0.72
    );
    g.addColorStop(0, "rgba(0, 0, 0, 0)");
    g.addColorStop(1, "rgba(0, 0, 0, 0.38)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, state.w, state.h);
  }

  function drawAccents() {
    const api = {
      ctx,
      w: state.w,
      h: state.h,
      t: state.t,
      pointer: state.pointer,
      level: 0,
    };
    window.KANUN.crafts.forEach((craft, i) => {
      if (typeof craft.accent !== "function") return;
      const lvl = craftLevel(i, window.KANUN.crafts.length);
      if (lvl <= 0) return;
      api.level = lvl;
      ctx.save();
      try {
        craft.accent(api);
      } catch (err) {
        /* a broken accent must not stop the night */
      }
      ctx.restore();
    });
  }

  function frame(now) {
    state.frameId = 0;
    if (!state.running) return;
    try {
      const dt = state.lastNow ? Math.min(0.05, (now - state.lastNow) / 1000) : 0.016;
      state.lastNow = now;
      state.t = now / 1000;
      if (!state.all) state.wake = Math.min(1, state.wake + dt * 0.038);
      ctx.clearRect(0, 0, state.w, state.h);
      drawSky();
      drawStars(Math.max(levelOf("astronomer"), 0.15));
      drawAurora(levelOf("north"));
      drawMoon(levelOf("shadow"));
      drawHills(levelOf("cartographer"));
      drawVillage(
        levelOf("architect"),
        levelOf("glazier"),
        levelOf("baker"),
        levelOf("lamplighter")
      );
      drawRiver(levelOf("river"));
      drawFrost(levelOf("gardener"));
      drawSnow(levelOf("snow"));
      drawGround(Math.max(levelOf("snow"), levelOf("cartographer") * 0.4));
      drawWeaver(levelOf("weaver"));
      drawCraftStars();
      drawClock(levelOf("clock"));
      drawAccents();
      drawVignette();
    } catch (err) {
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }
    state.frameId = requestAnimationFrame(frame);
  }

  function scheduleFrame() {
    if (!state.running || state.frameId) return;
    state.frameId = requestAnimationFrame(frame);
  }

  function hitTest(clientX, clientY) {
    const crafts = window.KANUN.crafts;
    let best = null;
    let bestD = 36;
    crafts.forEach((craft, i) => {
      if (craftLevel(i, crafts.length) <= 0) return;
      const p = starPos(craft);
      const d = Math.hypot(p.x - clientX, p.y - clientY);
      if (d < bestD) {
        bestD = d;
        best = craft;
      }
    });
    return best;
  }

  window.KanunEngine = {
    state,
    resize,
    rebuild,
    start() {
      resize();
      rebuild((Date.now() % 100000) + 17);
      scheduleFrame();
    },
    setPointer(x, y) {
      state.pointer.x = x / state.w;
      state.pointer.y = y / state.h;
    },
    hitTest,
    revealAll() {
      state.all = true;
      state.wake = 1;
    },
    newNight() {
      state.all = false;
      state.wake = 0;
      state.selected = null;
      rebuild((Math.random() * 1e9) >>> 0);
    },
    levelOf,
    craftLevel,
  };

  window.addEventListener("resize", () => {
    const prevW = state.w;
    resize();
    if (state.snow.length && (prevW < 700) !== (state.w < 700)) rebuild(state.seed);
  });
  document.addEventListener("visibilitychange", () => {
    state.running = document.visibilityState === "visible";
    if (state.running) {
      state.lastNow = 0;
      scheduleFrame();
    }
  });
})();
