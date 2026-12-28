import { GameAudio } from './audio.js';
import { Game } from './game.js';
import { CUBE_COLORS, LEVELS } from './levels.js';

const audio = new GameAudio();
const canvas = document.getElementById('game');
const menu = document.getElementById('menu');
const hud = document.getElementById('hud');
const pauseScreen = document.getElementById('pause-screen');
const completeScreen = document.getElementById('complete-screen');
const levelList = document.getElementById('level-list');
const swatches = document.getElementById('swatches');
const playBtn = document.getElementById('play-btn');
const practiceToggle = document.getElementById('practice-toggle');
const attemptLabel = document.getElementById('attempt-label');
const progressBar = document.getElementById('progress-bar');
const progressText = document.getElementById('progress-text');
const modeLabel = document.getElementById('mode-label');
const hintLabel = document.getElementById('hint-label');
const practiceBtn = document.getElementById('practice-btn');
const muteBtn = document.getElementById('mute-btn');
const pauseBtn = document.getElementById('pause-btn');

let selected = 0;
let practice = false;
let color = CUBE_COLORS[0];
let muted = false;

const game = new Game(canvas, audio, {
  onHud(info) {
    attemptLabel.textContent = `Попытка ${info.attempt}`;
    progressBar.style.width = `${info.progress}%`;
    progressText.textContent = `${Math.floor(info.progress)}%`;
    modeLabel.textContent = info.mode;
    hintLabel.textContent = info.hint;
    practiceBtn.classList.toggle('active', info.practice);
  },
  onComplete(info) {
    hud.classList.add('hidden');
    completeScreen.classList.remove('hidden');
    document.getElementById('complete-title').textContent = info.name;
    document.getElementById('complete-stats').textContent =
      `Попыток: ${info.attempts}. Монеты: ${info.coins}/3.`;
    document.getElementById('next-btn').style.display = info.next ? 'inline-flex' : 'none';
  },
});

function renderMenu() {
  const best = game.loadBest();
  levelList.innerHTML = LEVELS.map((level, i) => {
    const pct = best[level.id] || 0;
    return `<button type="button" class="level-card ${i === selected ? 'active' : ''}" data-level="${i}">
      <strong>${level.name}</strong>
      <span>${'★'.repeat(level.stars)}</span>
      <span class="level-meta">${level.difficulty}</span>
      <span class="level-meta">${pct}%</span>
    </button>`;
  }).join('');
  practiceToggle.textContent = practice ? 'Практика: вкл' : 'Практика: выкл';
}

function renderSwatches() {
  swatches.innerHTML = CUBE_COLORS.map(
    (c) => `<button type="button" class="swatch ${c === color ? 'active' : ''}" data-color="${c}" style="background:${c};color:${c}"></button>`,
  ).join('');
}

function showMenu() {
  game.quit();
  menu.classList.remove('hidden');
  hud.classList.add('hidden');
  pauseScreen.classList.add('hidden');
  completeScreen.classList.add('hidden');
  renderMenu();
}

async function startGame() {
  menu.classList.add('hidden');
  completeScreen.classList.add('hidden');
  pauseScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  game.start(selected, practice, color);
  await audio.resume();
  audio.setMuted(muted);
  audio.startMusic(game.level);
}

levelList.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-level]');
  if (!btn) return;
  selected = Number(btn.dataset.level);
  renderMenu();
});

swatches.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-color]');
  if (!btn) return;
  color = btn.dataset.color;
  renderSwatches();
});

playBtn.addEventListener('click', startGame);
practiceToggle.addEventListener('click', () => {
  practice = !practice;
  renderMenu();
});

pauseBtn.addEventListener('click', () => {
  game.pause();
  pauseScreen.classList.remove('hidden');
});
document.getElementById('resume-btn').addEventListener('click', () => {
  pauseScreen.classList.add('hidden');
  game.resume();
});
document.getElementById('restart-btn').addEventListener('click', () => {
  pauseScreen.classList.add('hidden');
  game.retry();
  game.attempts = 1;
});
document.getElementById('quit-btn').addEventListener('click', showMenu);
document.getElementById('complete-menu-btn').addEventListener('click', showMenu);
document.getElementById('next-btn').addEventListener('click', async () => {
  selected = Math.min(selected + 1, LEVELS.length - 1);
  await startGame();
});

practiceBtn.addEventListener('click', () => {
  if (!game.practice) game.setPractice(true);
  else game.placeCheckpoint();
});
muteBtn.addEventListener('click', () => {
  muted = !muted;
  audio.setMuted(muted);
  muteBtn.textContent = muted ? '×' : '♪';
});

function isTypingTarget(el) {
  return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA');
}

const heldKeys = new Set();
let pointerHeld = false;

function syncHold() {
  const want = heldKeys.size > 0 || pointerHeld;
  if (want && !game.holding) game.press();
  if (!want && game.holding) game.release();
}

window.addEventListener('keydown', (e) => {
  if (isTypingTarget(e.target)) return;
  if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) {
    e.preventDefault();
    if (!e.repeat) {
      heldKeys.add(e.code);
      syncHold();
    }
  }
  if (e.code === 'Escape') {
    if (game.state === 'play') {
      game.pause();
      pauseScreen.classList.remove('hidden');
    } else if (game.state === 'pause') {
      pauseScreen.classList.add('hidden');
      game.resume();
    }
  }
  if (e.code === 'KeyZ') game.placeCheckpoint();
  if (e.code === 'KeyR' && (game.state === 'play' || game.state === 'dead')) game.retry();
});

window.addEventListener('keyup', (e) => {
  if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) {
    heldKeys.delete(e.code);
    syncHold();
  }
});

function pointerDown(e) {
  if (e.target.closest('button')) return;
  if (game.state === 'menu' || game.state === 'pause' || game.state === 'complete') return;
  e.preventDefault();
  pointerHeld = true;
  syncHold();
}
function pointerUp() {
  pointerHeld = false;
  syncHold();
}

window.addEventListener('pointerdown', pointerDown);
window.addEventListener('pointerup', pointerUp);
window.addEventListener('pointercancel', pointerUp);

renderMenu();
renderSwatches();
window.__neonDash = { game, audio, startGame, showMenu };
setInterval(() => {
  if (game.state === 'play' || game.state === 'dead') syncHold();
}, 32);
game.loop(performance.now());
