const MUSIC = {
  start: {
    bass: ['C3', 0, 'C3', 0, 'G3', 0, 'G3', 0, 'A3', 0, 'A3', 0, 'F3', 0, 'G3', 0],
    lead: ['C5', 0, 'E5', 0, 'G5', 0, 'E5', 0, 'A5', 0, 'G5', 0, 'E5', 0, 'D5', 0],
  },
  flight: {
    bass: ['A3', 0, 'A3', 0, 'F3', 0, 'F3', 0, 'C3', 0, 'C3', 0, 'G3', 0, 'E3', 0],
    lead: ['A4', 0, 'C5', 'E5', 0, 'C5', 0, 'A4', 'G4', 0, 'E4', 0, 'G4', 0, 'A4', 0],
  },
  wave: {
    bass: ['E3', 'E3', 0, 'E3', 'G3', 0, 'B3', 0, 'A3', 'A3', 0, 'A3', 'C4', 0, 'B3', 0],
    lead: ['E5', 'G5', 'B4', 'E5', 'D5', 'G5', 'A5', 'G5', 'E5', 0, 'B4', 'D5', 'E5', 'G5', 'A5', 'B4'],
  },
};

function createBuilder() {
  const objects = [];
  let x = 12;

  const add = (obj) => objects.push(obj);

  const api = {
    get x() {
      return x;
    },
    run(n = 1) {
      x += n;
      return api;
    },
    spike(n = 1) {
      for (let i = 0; i < n; i += 1) add({ type: 'spike', x: x + i, y: 0, dir: 1 });
      x += n;
      return api;
    },
    ceilSpike(n = 1, y = 8) {
      for (let i = 0; i < n; i += 1) add({ type: 'spike', x: x + i, y, dir: -1 });
      x += n;
      return api;
    },
    gap(n = 3) {
      for (let i = 0; i < n; i += 1) add({ type: 'pit', x: x + i });
      x += n;
      return api;
    },
    block(dx, y, w = 1, h = 1) {
      for (let ix = 0; ix < w; ix += 1) {
        for (let iy = 0; iy < h; iy += 1) add({ type: 'block', x: x + dx + ix, y: y + iy });
      }
      return api;
    },
    pillar(h = 1, w = 1) {
      api.block(0, 0, w, h);
      x += w;
      return api;
    },
    stairs(up = true) {
      if (up) {
        api.block(0, 0, 2, 1);
        api.block(2, 0, 2, 1);
        x += 4;
      } else {
        api.block(0, 0, 2, 1);
        api.block(2, 0, 2, 1);
        x += 4;
      }
      return api;
    },
    pad(kind = 'yellow') {
      add({ type: 'pad', kind, x, y: 0 });
      x += 1;
      return api;
    },
    orb(kind = 'yellow', y = 2) {
      add({ type: 'orb', kind, x, y });
      x += 1;
      return api;
    },
    portal(kind) {
      add({ type: 'portal', kind, x, y: 1.4 });
      x += 2;
      return api;
    },
    coin(y = 2) {
      add({ type: 'coin', x, y });
      x += 1;
      return api;
    },
    ceiling(n, y = 7) {
      for (let i = 0; i < n; i += 1) add({ type: 'block', x: x + i, y, ceiling: true });
      return api;
    },
    tunnel(n, floorH, ceilY) {
      for (let i = 0; i < n; i += 1) {
        if (floorH > 0) add({ type: 'block', x: x + i, y: 0, h: floorH, w: 1 });
        add({ type: 'block', x: x + i, y: ceilY, ceiling: true });
      }
      x += n;
      return api;
    },
    finish() {
      add({ type: 'finish', x: x + 2 });
      x += 8;
      return api;
    },
    objects,
  };

  return api;
}

function makeStart() {
  const b = createBuilder();
  b.run(10)
    .spike()
    .run(6)
    .spike()
    .run(5)
    .spike(2)
    .run(6)
    .coin(2)
    .run(3)
    .pillar(1, 2)
    .run(5)
    .spike()
    .run(6)
    .spike()
    .run(4)
    .spike()
    .run(5)
    .block(0, 0, 3, 1)
    .run(6)
    .spike()
    .run(6)
    .pad('yellow')
    .gap(3)
    .run(5)
    .spike(2)
    .run(6)
    .orb('yellow', 2)
    .gap(3)
    .run(6)
    .stairs(true)
    .run(4)
    .stairs(false)
    .run(6)
    .spike(3)
    .run(7)
    .coin(3)
    .pillar(1, 1)
    .run(4)
    .pillar(1, 2)
    .run(5)
    .spike()
    .run(6)
    .spike()
    .run(4)
    .spike(2)
    .run(6)
    .pad('yellow')
    .gap(4)
    .run(5)
    .spike()
    .run(5)
    .orb('yellow', 2)
    .run(5)
    .spike(2)
    .run(7)
    .coin(2)
    .run(4)
    .spike(3)
    .run(8)
    .finish();
  return b.objects;
}

function makeFlight() {
  const b = createBuilder();
  b.run(8)
    .spike()
    .run(5)
    .spike(2)
    .run(6)
    .portal('ship')
    .run(2)
    .tunnel(10, 0, 7)
    .ceiling(8, 7)
    .block(2, 3, 2, 1)
    .run(8)
    .tunnel(8, 0, 7)
    .ceiling(10, 6)
    .block(3, 2, 2, 1)
    .run(10)
    .tunnel(12, 0, 7)
    .run(3)
    .portal('cube')
    .run(6)
    .spike()
    .run(5)
    .portal('gravity')
    .run(10)
    .ceilSpike(1, 7)
    .run(7)
    .ceilSpike(2, 7)
    .run(7)
    .coin(5)
    .run(5)
    .ceilSpike(1, 7)
    .run(7)
    .portal('gravity')
    .run(8)
    .portal('ball')
    .run(7)
    .spike()
    .run(7)
    .spike(2)
    .run(7)
    .portal('gravity')
    .run(10)
    .ceilSpike(1, 7)
    .run(7)
    .ceilSpike(2, 7)
    .run(7)
    .portal('gravity')
    .run(8)
    .spike()
    .run(5)
    .portal('cube')
    .run(5)
    .spike(2)
    .run(5)
    .pad('yellow')
    .gap(3)
    .run(6)
    .coin(2)
    .run(3)
    .spike(3)
    .run(7)
    .finish();
  return b.objects;
}

function makeWave() {
  const b = createBuilder();
  b.run(7)
    .spike()
    .run(4)
    .spike(2)
    .run(5)
    .portal('ufo')
    .run(3)
    .spike()
    .run(4)
    .spike()
    .run(5)
    .spike(2)
    .run(4)
    .orb('yellow', 3)
    .gap(3)
    .run(4)
    .portal('cube')
    .run(5)
    .portal('wave')
    .run(6);

  // Wave corridor: floor/ceiling blocks forming a readable zigzag.
  const wavePath = [
    [12, 0, 7],
    [12, 1, 7],
    [12, 1, 6],
    [12, 0, 6],
    [12, 0, 7],
    [12, 1, 7],
    [12, 1, 6],
    [12, 0, 7],
  ];
  for (const [len, floorH, ceilY] of wavePath) {
    b.tunnel(len, floorH, ceilY);
  }

  b.run(3)
    .portal('cube')
    .run(6)
    .spike()
    .run(5)
    .portal('ship')
    .run(2)
    .tunnel(8, 0, 7)
    .ceiling(8, 6)
    .block(2, 3, 2, 1)
    .run(8)
    .tunnel(8, 0, 7)
    .run(2)
    .portal('cube')
    .run(4)
    .spike(2)
    .run(4)
    .coin(3)
    .pad('yellow')
    .gap(3)
    .run(4)
    .spike(3)
    .run(5)
    .orb('yellow', 2)
    .gap(3)
    .run(5)
    .stairs(true)
    .run(5)
    .spike()
    .run(6)
    .coin(2)
    .run(3)
    .spike()
    .run(4)
    .spike(2)
    .run(6)
    .finish();
  return b.objects;
}

function normalize(objects) {
  const pits = new Set();
  const solids = [];
  for (const obj of objects) {
    if (obj.type === 'pit') pits.add(obj.x);
    if (obj.type === 'block') {
      const w = obj.w || 1;
      const h = obj.h || 1;
      for (let ix = 0; ix < w; ix += 1) {
        for (let iy = 0; iy < h; iy += 1) {
          solids.push({
            type: 'block',
            x: obj.x + ix,
            y: obj.y + iy,
            ceiling: Boolean(obj.ceiling),
          });
        }
      }
    }
  }
  const rest = objects.filter((obj) => obj.type !== 'pit' && obj.type !== 'block');
  return { objects: [...solids, ...rest], pits };
}

function levelLength(objects) {
  return objects.reduce((max, obj) => Math.max(max, obj.x + 1), 20);
}

const RAW = [
  {
    id: 'start',
    name: 'Первый импульс',
    difficulty: 'Лёгкий',
    stars: 1,
    bpm: 128,
    speed: 1,
    colors: { bg1: '#10205a', bg2: '#1d4ea3', ground: '#163a86', accent: '#3cf0ff' },
    music: MUSIC.start,
    objects: makeStart(),
  },
  {
    id: 'flight',
    name: 'Смена формы',
    difficulty: 'Обычный',
    stars: 2,
    bpm: 136,
    speed: 1,
    colors: { bg1: '#2a1048', bg2: '#6a1d8a', ground: '#4a1468', accent: '#ff4fd8' },
    music: MUSIC.flight,
    objects: makeFlight(),
  },
  {
    id: 'wave',
    name: 'Неоновый разлом',
    difficulty: 'Сложный',
    stars: 3,
    bpm: 142,
    speed: 1,
    colors: { bg1: '#3a120c', bg2: '#a33a16', ground: '#6e220e', accent: '#ffd24a' },
    music: MUSIC.wave,
    objects: makeWave(),
  },
];

export const LEVELS = RAW.map((level) => {
  const { objects, pits } = normalize(level.objects);
  return {
    ...level,
    objects,
    pits,
    length: levelLength(objects),
  };
});

export const MODE_LABELS = {
  cube: 'Куб',
  ship: 'Корабль',
  ball: 'Шар',
  ufo: 'НЛО',
  wave: 'Волна',
};

export const CUBE_COLORS = ['#3cf0ff', '#7dff6b', '#ffd24a', '#ff4fd8', '#ff6b4a', '#ffffff'];
