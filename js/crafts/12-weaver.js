window.KANUN.register({
  order: 12,
  id: "weaver",
  name: "Ткач",
  craft: "связывает созвездие",
  color: "#e8dcc4",
  star: { x: 0.30, y: 0.52 },
  lines: [
    "Ткач ведёт нить от одной звезды к другой и собирает созвездие.",
    "Связь ложится тонко, чтобы свет держался вместе и не рассыпался.",
    "Когда узор сомкнётся, небо узнает свой ночной рисунок."
  ],
  whisper: "Между звёздами тянутся тихие нити, и ночь держится на них.",
  sound: { freq: 247, freq2: 311, wave: "sine", dur: 1.4, gain: 0.028 },
  accent: function accent(api) {
    var ctx = api.ctx;
    var w = api.w;
    var h = api.h;
    var t = api.t;
    var pointer = api.pointer || { x: 0.5, y: 0.4 };
    var level = Math.max(0, Math.min(1, api.level || 0));
    var driftX;
    var driftY;
    var sway;
    var opacity;
    var threads;
    var i;
    var a;
    var b;
    var mx;
    var my;

    if (!ctx || level <= 0) return;

    driftX = (pointer.x - 0.5) * 10;
    driftY = (pointer.y - 0.4) * 6;
    sway = Math.sin(t * 0.55) * 4;
    opacity = 0.16 * level;

    threads = [
      [
        { x: 0.30, y: 0.52 },
        { x: 0.18, y: 0.48 },
        { x: 0.23, y: 0.46 }
      ],
      [
        { x: 0.30, y: 0.52 },
        { x: 0.28, y: 0.42 },
        { x: 0.26, y: 0.47 }
      ],
      [
        { x: 0.30, y: 0.52 },
        { x: 0.42, y: 0.44 },
        { x: 0.37, y: 0.50 }
      ]
    ];

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 0.85;
    ctx.strokeStyle = "rgba(232, 220, 196, " + opacity + ")";

    for (i = 0; i < threads.length; i++) {
      a = threads[i][0];
      b = threads[i][1];
      mx = threads[i][2].x * w + driftX + sway * (i - 1);
      my = threads[i][2].y * h + driftY + Math.cos(t * 0.4 + i) * 3;
      ctx.beginPath();
      ctx.moveTo(a.x * w + driftX, a.y * h + driftY);
      ctx.quadraticCurveTo(mx, my, b.x * w + driftX, b.y * h + driftY);
      ctx.stroke();
    }

    ctx.restore();
  }
});
