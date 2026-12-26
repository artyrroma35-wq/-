import test from "node:test";
import assert from "node:assert/strict";
import {
  COLS,
  ROWS,
  createGame,
  queueDirection,
  tick,
  emptyCells,
  tickMsForScore,
  MIN_TICK_MS,
} from "../js/game.js";

function seq(values) {
  let i = 0;
  return () => {
    const value = values[Math.min(i, values.length - 1)];
    i += 1;
    return value;
  };
}

test("new game starts with a three-cell snake facing right", () => {
  const game = createGame(() => 0);
  assert.equal(game.snake.length, 3);
  assert.deepEqual(game.dir, { x: 1, y: 0 });
  assert.equal(game.alive, true);
  assert.ok(game.food);
  assert.equal(
    game.snake.some((cell) => cell.x === game.food.x && cell.y === game.food.y),
    false,
  );
});

test("snake moves one cell per tick", () => {
  const game = createGame(() => 0.99);
  const head = { ...game.snake[0] };
  tick(game);
  assert.deepEqual(game.snake[0], { x: head.x + 1, y: head.y });
  assert.equal(game.snake.length, 3);
});

test("cannot reverse into itself", () => {
  const game = createGame(() => 0.5);
  assert.equal(queueDirection(game, "left"), false);
  assert.equal(queueDirection(game, "up"), true);
  tick(game);
  assert.deepEqual(game.snake[0], { x: 10, y: 9 });
});

test("queued turns apply on later ticks", () => {
  const game = createGame(() => 0.5);
  queueDirection(game, "up");
  queueDirection(game, "left");
  tick(game);
  tick(game);
  assert.deepEqual(game.dir, { x: -1, y: 0 });
});

test("hitting a wall ends the game", () => {
  const game = createGame(() => 0.5);
  game.snake = [
    { x: COLS - 1, y: 4 },
    { x: COLS - 2, y: 4 },
    { x: COLS - 3, y: 4 },
  ];
  game.dir = { x: 1, y: 0 };
  game.food = { x: 0, y: 0 };
  tick(game);
  assert.equal(game.alive, false);
});

test("hitting the body ends the game", () => {
  const game = createGame(() => 0.5);
  game.snake = [
    { x: 5, y: 5 },
    { x: 5, y: 6 },
    { x: 4, y: 6 },
    { x: 4, y: 5 },
    { x: 4, y: 4 },
  ];
  game.dir = { x: -1, y: 0 };
  game.food = { x: 0, y: 0 };
  tick(game);
  assert.equal(game.alive, false);
});

test("moving into the vacating tail is allowed", () => {
  const game = createGame(() => 0.5);
  game.snake = [
    { x: 5, y: 5 },
    { x: 5, y: 6 },
    { x: 6, y: 6 },
    { x: 6, y: 5 },
  ];
  game.dir = { x: 1, y: 0 };
  game.food = { x: 0, y: 0 };
  tick(game);
  assert.equal(game.alive, true);
  assert.deepEqual(game.snake[0], { x: 6, y: 5 });
});

test("eating food grows the snake and raises the score", () => {
  const game = createGame(() => 0);
  const head = game.snake[0];
  game.food = { x: head.x + 1, y: head.y };
  tick(game);
  assert.equal(game.alive, true);
  assert.equal(game.snake.length, 4);
  assert.equal(game.score, 1);
  assert.equal(game.grew, true);
  assert.ok(game.food);
  assert.equal(
    game.snake.some((cell) => cell.x === game.food.x && cell.y === game.food.y),
    false,
  );
});

test("golden apple appears every five apples and is worth three points", () => {
  const game = createGame(seq([0, 0, 0, 0, 0, 0]));
  game.apples = 4;
  game.score = 4;
  const head = game.snake[0];
  game.food = { x: head.x + 1, y: head.y };
  tick(game, 1000);
  assert.equal(game.apples, 5);
  assert.ok(game.golden);
  game.snake = [
    { x: game.golden.x - 1, y: game.golden.y },
    { x: game.golden.x - 2, y: game.golden.y },
    { x: game.golden.x - 3, y: game.golden.y },
  ];
  game.dir = { x: 1, y: 0 };
  game.queued = [];
  game.food = { x: 0, y: 0 };
  const before = game.score;
  tick(game, 1200);
  assert.equal(game.score, before + 3);
  assert.equal(game.golden, null);
  assert.equal(game.snake.length, 4);
});

test("speed increases with score and never drops below the floor", () => {
  assert.ok(tickMsForScore(4) < tickMsForScore(0));
  assert.equal(tickMsForScore(1000), MIN_TICK_MS);
});

test("board can be filled completely", () => {
  const snake = [];
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) snake.push({ x, y });
  }
  assert.equal(emptyCells(snake).length, 0);
});
