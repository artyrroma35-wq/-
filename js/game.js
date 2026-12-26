export const COLS = 20;
export const ROWS = 20;
export const START_TICK_MS = 150;
export const MIN_TICK_MS = 70;
export const GOLDEN_EVERY = 5;
export const GOLDEN_TTL_MS = 8000;

export const DIRS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export function sameCell(a, b) {
  return a.x === b.x && a.y === b.y;
}

export function opposite(a, b) {
  return a.x + b.x === 0 && a.y + b.y === 0;
}

export function tickMsForScore(score) {
  return Math.max(MIN_TICK_MS, START_TICK_MS - score * 3);
}

function occupiedSet(snake) {
  const set = new Set();
  for (const cell of snake) set.add(`${cell.x},${cell.y}`);
  return set;
}

export function emptyCells(snake, extra = null) {
  const taken = occupiedSet(snake);
  if (extra) taken.add(`${extra.x},${extra.y}`);
  const cells = [];
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      if (!taken.has(`${x},${y}`)) cells.push({ x, y });
    }
  }
  return cells;
}

export function pickCell(cells, rng) {
  if (cells.length === 0) return null;
  const index = Math.min(cells.length - 1, Math.floor(rng() * cells.length));
  return { ...cells[index] };
}

export function createGame(rng = Math.random) {
  const midX = Math.floor(COLS / 2);
  const midY = Math.floor(ROWS / 2);
  const snake = [
    { x: midX, y: midY },
    { x: midX - 1, y: midY },
    { x: midX - 2, y: midY },
  ];
  const state = {
    snake,
    prevSnake: snake.map((cell) => ({ ...cell })),
    dir: { ...DIRS.right },
    queued: [],
    food: null,
    golden: null,
    score: 0,
    apples: 0,
    alive: true,
    won: false,
    grew: false,
    tickMs: START_TICK_MS,
    rng,
  };
  state.food = pickCell(emptyCells(state.snake), rng);
  return state;
}

export function queueDirection(state, name) {
  const next = DIRS[name];
  if (!next || !state.alive) return false;
  const last = state.queued.length ? state.queued[state.queued.length - 1] : state.dir;
  if (sameCell(last, next) || opposite(last, next)) return false;
  if (state.queued.length >= 2) return false;
  state.queued.push({ ...next });
  return true;
}

function spawnFood(state) {
  const extra = state.golden;
  const cells = emptyCells(state.snake, extra);
  state.food = pickCell(cells, state.rng);
  if (!state.food) {
    state.won = true;
    state.alive = false;
  }
}

function spawnGolden(state, now) {
  const cells = emptyCells(state.snake, state.food);
  const cell = pickCell(cells, state.rng);
  state.golden = cell ? { ...cell, until: now + GOLDEN_TTL_MS } : null;
}

export function expireGolden(state, now) {
  if (state.golden && now >= state.golden.until) state.golden = null;
}

export function tick(state, now = 0) {
  if (!state.alive) return state;

  expireGolden(state, now);
  state.prevSnake = state.snake.map((cell) => ({ ...cell }));
  state.grew = false;

  if (state.queued.length) state.dir = state.queued.shift();

  const head = state.snake[0];
  const next = { x: head.x + state.dir.x, y: head.y + state.dir.y };

  if (next.x < 0 || next.y < 0 || next.x >= COLS || next.y >= ROWS) {
    state.alive = false;
    return state;
  }

  const eating = state.food && sameCell(next, state.food);
  const eatingGolden = state.golden && sameCell(next, state.golden);
  const grow = Boolean(eating || eatingGolden);
  const body = grow ? state.snake : state.snake.slice(0, -1);
  if (body.some((cell) => sameCell(cell, next))) {
    state.alive = false;
    return state;
  }

  state.snake = [next, ...state.snake];
  if (!grow) state.snake.pop();
  else state.grew = true;

  if (eating) {
    state.score += 1;
    state.apples += 1;
    state.tickMs = tickMsForScore(state.score);
    spawnFood(state);
    if (state.alive && state.apples % GOLDEN_EVERY === 0) spawnGolden(state, now);
  } else if (eatingGolden) {
    state.score += 3;
    state.golden = null;
    state.tickMs = tickMsForScore(state.score);
    if (emptyCells(state.snake, state.food).length === 0) {
      state.won = true;
      state.alive = false;
    }
  }

  return state;
}
