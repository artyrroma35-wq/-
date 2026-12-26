import {
  COLS,
  ROWS,
  createGame,
  queueDirection,
  tick,
  expireGolden,
} from "./game.js";
import {
  unlockAudio,
  setMuted,
  isMuted,
  playEat,
  playGolden,
  playTurn,
  playDie,
  playStart,
} from "./audio.js";

const BEST_KEY = "zmeyka-best";
const MUTE_KEY = "zmeyka-mute";

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const overlayStart = document.getElementById("overlay-start");
const overlayPause = document.getElementById("overlay-pause");
const overlayEnd = document.getElementById("overlay-end");
const endKicker = document.getElementById("end-kicker");
const endTitle = document.getElementById("end-title");
const endText = document.getElementById("end-text");
const endScore = document.getElementById("end-score");
const btnSound = document.getElementById("btn-sound");
const btnPause = document.getElementById("btn-pause");

const particles = [];
let game = createGame();
let mode = "menu";
let best = Number(localStorage.getItem(BEST_KEY) || 0);
let lastTick = 0;
let acc = 0;
let swipe = null;

bestEl.textContent = String(best);
setMuted(localStorage.getItem(MUTE_KEY) === "1");
syncSoundButton();

function syncSoundButton() {
  btnSound.setAttribute("aria-pressed", String(!isMuted()));
  btnSound.textContent = isMuted() ? "Без звука" : "Звук";
}

function show(el, visible) {
  el.classList.toggle("hidden", !visible);
}

function setMode(next) {
  mode = next;
  show(overlayStart, mode === "menu");
  show(overlayPause, mode === "paused");
  show(overlayEnd, mode === "over");
  btnPause.textContent = mode === "paused" ? "Дальше" : "Пауза";
  btnPause.disabled = mode === "menu" || mode === "over";
}

function updateHud() {
  scoreEl.textContent = String(game.score);
  if (game.score > best) {
    best = game.score;
    localStorage.setItem(BEST_KEY, String(best));
  }
  bestEl.textContent = String(best);
}

function startGame() {
  unlockAudio();
  playStart();
  game = createGame();
  particles.length = 0;
  acc = 0;
  lastTick = performance.now();
  updateHud();
  setMode("playing");
}

function pauseGame() {
  if (mode !== "playing") return;
  setMode("paused");
}

function resumeGame() {
  if (mode !== "paused") return;
  lastTick = performance.now();
  setMode("playing");
}

function finishGame() {
  playDie();
  updateHud();
  if (game.won) {
    endKicker.textContent = "Победа";
    endTitle.textContent = "Поле заполнено";
    endText.textContent = "Змейка заняла каждую клетку. Это редкий финал.";
  } else {
    endKicker.textContent = "Игра окончена";
    endTitle.textContent = "Столкновение";
    endText.textContent = "Змейка врезалась. Попробуйте ещё раз.";
  }
  endScore.textContent = String(game.score);
  setMode("over");
}

function turn(name) {
  if (mode === "menu") startGame();
  if (mode !== "playing") return;
  if (queueDirection(game, name)) playTurn();
}

function fitBoard() {
  const stage = canvas.parentElement;
  const size = Math.max(1, Math.floor(Math.min(stage.clientWidth, stage.clientHeight, 640)));
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
}

function resize() {
  fitBoard();
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const size = Math.max(1, Math.round(Math.min(rect.width, rect.height) * dpr));
  if (canvas.width !== size || canvas.height !== size) {
    canvas.width = size;
    canvas.height = size;
  }
}

function cellSize() {
  return canvas.width / COLS;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function segmentAt(index, t) {
  const current = game.snake[index];
  const previous = game.prevSnake[index] || game.prevSnake[game.prevSnake.length - 1] || current;
  return {
    x: lerp(previous.x, current.x, t),
    y: lerp(previous.y, current.y, t),
  };
}

function burst(cell, color) {
  const size = cellSize();
  for (let i = 0; i < 12; i += 1) {
    const angle = (Math.PI * 2 * i) / 12;
    particles.push({
      x: (cell.x + 0.5) * size,
      y: (cell.y + 0.5) * size,
      vx: Math.cos(angle) * (1.4 + Math.random()),
      vy: Math.sin(angle) * (1.4 + Math.random()),
      life: 1,
      color,
    });
  }
}

function drawBoard() {
  const size = cellSize();
  ctx.fillStyle = "#102016";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      ctx.fillStyle = (x + y) % 2 === 0 ? "#13261b" : "#112218";
      ctx.fillRect(x * size, y * size, size, size);
    }
  }

  ctx.strokeStyle = "rgba(186, 224, 176, 0.05)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= COLS; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * size, 0);
    ctx.lineTo(i * size, canvas.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * size);
    ctx.lineTo(canvas.width, i * size);
    ctx.stroke();
  }
}

function drawApple(cell, golden, now) {
  const size = cellSize();
  const cx = (cell.x + 0.5) * size;
  const cy = (cell.y + 0.5) * size;
  const pulse = 1 + Math.sin(now / 180) * 0.06;
  const r = size * 0.28 * pulse;

  ctx.fillStyle = golden ? "#f0c14a" : "#e24b3b";
  ctx.beginPath();
  ctx.arc(cx, cy + size * 0.03, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = golden ? "#ffe08a" : "#ff8a78";
  ctx.beginPath();
  ctx.arc(cx - r * 0.28, cy - r * 0.18, r * 0.28, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#6b3a1f";
  ctx.lineWidth = Math.max(2, size * 0.05);
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.7);
  ctx.quadraticCurveTo(cx + size * 0.04, cy - r * 1.15, cx + size * 0.02, cy - r * 1.25);
  ctx.stroke();

  ctx.fillStyle = "#3dcc7a";
  ctx.beginPath();
  ctx.ellipse(cx + r * 0.45, cy - r * 0.95, r * 0.38, r * 0.2, 0.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawSnake(t) {
  const size = cellSize();
  const radius = size * 0.36;

  for (let i = game.snake.length - 1; i >= 0; i -= 1) {
    const pos = segmentAt(i, t);
    const cx = (pos.x + 0.5) * size;
    const cy = (pos.y + 0.5) * size;
    const shade = i === 0 ? "#7dffb0" : i % 2 === 0 ? "#3dcc7a" : "#2ea866";
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(cx, cy, i === 0 ? radius * 1.08 : radius, 0, Math.PI * 2);
    ctx.fill();
  }

  const head = segmentAt(0, t);
  const hx = (head.x + 0.5) * size;
  const hy = (head.y + 0.5) * size;
  const dx = game.dir.x;
  const dy = game.dir.y;
  const eyeOffset = size * 0.16;
  const eyeSpread = size * 0.13;
  const px = -dy;
  const py = dx;

  for (const side of [-1, 1]) {
    const ex = hx + dx * eyeOffset + px * eyeSpread * side;
    const ey = hy + dy * eyeOffset + py * eyeSpread * side;
    ctx.fillStyle = "#f4fff6";
    ctx.beginPath();
    ctx.arc(ex, ey, size * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#102016";
    ctx.beginPath();
    ctx.arc(ex + dx * size * 0.03, ey + dy * size * 0.03, size * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.x += p.vx * dt * 0.06;
    p.y += p.vy * dt * 0.06;
    p.life -= dt / 420;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function render(now, dt) {
  resize();
  const t = mode === "playing" ? Math.min(1, acc / game.tickMs) : 1;
  drawBoard();
  if (mode !== "menu") {
    if (game.food) drawApple(game.food, false, now);
    if (game.golden) drawApple(game.golden, true, now);
    drawSnake(mode === "playing" ? t : 1);
    drawParticles(dt);
  }
}

function step(now) {
  const dt = Math.min(40, now - lastTick);
  lastTick = now;

  if (mode === "playing") {
    expireGolden(game, now);
    acc += dt;
    while (acc >= game.tickMs && game.alive) {
      acc -= game.tickMs;
      const beforeScore = game.score;
      const food = game.food;
      const golden = game.golden;
      tick(game, now);
      if (!game.alive) {
        finishGame();
        break;
      }
      if (game.score > beforeScore) {
        updateHud();
        if (golden && game.score === beforeScore + 3) {
          playGolden();
          burst(golden, "#f0c14a");
        } else if (food) {
          playEat();
          burst(food, "#e24b3b");
        }
      }
    }
  }

  render(now, dt);
  requestAnimationFrame(step);
}

document.getElementById("btn-start").addEventListener("click", startGame);
document.getElementById("btn-resume").addEventListener("click", resumeGame);
document.getElementById("btn-restart").addEventListener("click", startGame);
document.getElementById("btn-restart-pause").addEventListener("click", startGame);

btnPause.addEventListener("click", () => {
  if (mode === "playing") pauseGame();
  else if (mode === "paused") resumeGame();
});

btnSound.addEventListener("click", () => {
  unlockAudio();
  setMuted(!isMuted());
  localStorage.setItem(MUTE_KEY, isMuted() ? "1" : "0");
  syncSoundButton();
});

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  const map = {
    arrowup: "up",
    arrowdown: "down",
    arrowleft: "left",
    arrowright: "right",
    w: "up",
    a: "left",
    s: "down",
    d: "right",
  };
  if (map[key]) {
    event.preventDefault();
    turn(map[key]);
    return;
  }
  if (key === " " || key === "p") {
    event.preventDefault();
    if (mode === "playing") pauseGame();
    else if (mode === "paused") resumeGame();
    else if (mode === "menu") startGame();
    return;
  }
  if (key === "r") startGame();
  if (key === "enter" && mode !== "playing") startGame();
});

for (const button of document.querySelectorAll(".pad button")) {
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    turn(button.dataset.dir);
  });
}

canvas.addEventListener("pointerdown", (event) => {
  swipe = { x: event.clientX, y: event.clientY };
});

canvas.addEventListener("pointerup", (event) => {
  if (!swipe) return;
  const dx = event.clientX - swipe.x;
  const dy = event.clientY - swipe.y;
  swipe = null;
  if (Math.hypot(dx, dy) < 24) {
    if (mode === "menu") startGame();
    return;
  }
  if (Math.abs(dx) > Math.abs(dy)) turn(dx > 0 ? "right" : "left");
  else turn(dy > 0 ? "down" : "up");
});

canvas.addEventListener("pointercancel", () => {
  swipe = null;
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) pauseGame();
});

window.addEventListener("blur", pauseGame);
window.addEventListener("resize", resize);
new ResizeObserver(resize).observe(canvas.parentElement);

setMode("menu");
updateHud();
resize();
requestAnimationFrame(step);
