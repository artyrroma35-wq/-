import { LEVELS, MODE_LABELS } from './levels.js';

const BLOCK = 1;
const TICK = 1 / 240;
const SPEEDS = { 1: 10.386, 2: 12.91, 3: 15.6, 4: 19.27 };
const PLAYER = 0.9;
const HIT = 0.72;
const CEILING = 8;
const MODE_HINTS = {
  cube: 'Пробел, клик или касание — прыжок',
  ship: 'Удерживайте, чтобы лететь вверх',
  ball: 'Нажмите, чтобы сменить гравитацию',
  ufo: 'Нажимайте, чтобы подпрыгивать в воздухе',
  wave: 'Удерживайте — вверх, отпустите — вниз',
};

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class Game {
  constructor(canvas, audio, hooks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audio;
    this.hooks = hooks;
    this.levelIndex = 0;
    this.practice = false;
    this.color = '#3cf0ff';
    this.state = 'menu';
    this.holding = false;
    this.jumpQueued = false;
    this.keys = new Set();
    this.particles = [];
    this.trail = [];
    this.attempts = 1;
    this.best = this.loadBest();
    this.cameraX = 0;
    this.cameraY = 0;
    this.shake = 0;
    this.flash = 0;
    this.acc = 0;
    this.last = 0;
    this.deadTimer = 0;
    this.checkpoint = null;
    this.coins = new Set();
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  loadBest() {
    try {
      return JSON.parse(localStorage.getItem('neon-dash-best') || '{}');
    } catch {
      return {};
    }
  }

  saveBest() {
    localStorage.setItem('neon-dash-best', JSON.stringify(this.best));
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.scale = this.height / 12.2;
    this.groundScreen = this.height * 0.78;
  }

  start(levelIndex, practice, color) {
    this.levelIndex = levelIndex;
    this.practice = practice;
    this.color = color;
    this.level = LEVELS[levelIndex];
    this.attempts = 1;
    this.coins = new Set();
    this.checkpoint = null;
    this.resetPlayer(true);
    this.state = 'play';
    this.audio.startMusic(this.level);
    this.hooks.onHud(this.hud());
  }

  resetPlayer(full) {
    const start = this.checkpoint && !full ? this.checkpoint : null;
    this.player = start
      ? { ...start.player }
      : {
          x: 2,
          y: 0,
          vy: 0,
          mode: 'cube',
          gravity: 1,
          speed: this.level.speed,
          onGround: true,
          rotation: 0,
          alive: true,
        };
    this.used = start ? new Set(start.used) : new Set();
    this.coins = start ? new Set(start.coins) : this.coins;
    this.particles = [];
    this.trail = [];
    this.deadTimer = 0;
    this.cameraX = this.player.x - 4;
    this.cameraY = 0;
    this.holding = false;
    this.jumpQueued = false;
    if (full) this.audio.startMusic(this.level);
  }

  hud() {
    const finish = this.level.objects.find((o) => o.type === 'finish');
    const pct = clamp((this.player.x / finish.x) * 100, 0, 100);
    return {
      attempt: this.attempts,
      progress: pct,
      mode: MODE_LABELS[this.player.mode],
      hint: this.practice ? 'Практика: Z или ◆ — чекпоинт' : MODE_HINTS[this.player.mode],
      practice: this.practice,
    };
  }

  setPractice(on) {
    this.practice = on;
    if (!on) this.checkpoint = null;
    this.hooks.onHud(this.hud());
  }

  pause() {
    if (this.state !== 'play') return;
    this.state = 'pause';
    this.audio.stopMusic();
  }

  resume() {
    if (this.state !== 'pause') return;
    this.state = 'play';
    this.audio.startMusic(this.level);
    this.last = performance.now();
  }

  quit() {
    this.state = 'menu';
    this.audio.stopMusic();
  }

  press() {
    if (this.state === 'dead') {
      this.retry();
      return;
    }
    if (this.state !== 'play' || !this.player.alive) return;
    this.holding = true;
    this.jumpQueued = true;
    this.handlePress();
  }

  release() {
    this.holding = false;
  }

  retry() {
    this.attempts += 1;
    this.resetPlayer(false);
    this.state = 'play';
    this.audio.startMusic(this.level);
    this.hooks.onHud(this.hud());
  }

  placeCheckpoint() {
    if (!this.practice || this.state !== 'play' || !this.player.alive) return;
    this.checkpoint = {
      player: { ...this.player },
      used: new Set(this.used),
      coins: new Set(this.coins),
    };
    this.flash = 0.25;
    this.audio.orb();
  }

  handlePress() {
    const p = this.player;
    if (p.mode === 'cube' && p.onGround) this.jumpCube();
    else if (p.mode === 'ball') this.flipGravity();
    else if (p.mode === 'ufo') this.jumpUfo();
    else if (p.mode === 'cube' || p.mode === 'ufo') this.tryOrb();
  }

  jumpCube() {
    this.player.vy = 22.4 * this.player.gravity;
    this.player.onGround = false;
    this.audio.jump();
    this.burst(this.player.x + 0.4, this.player.y, 6, this.color);
  }

  jumpUfo() {
    this.player.vy = 16.5 * this.player.gravity;
    this.player.onGround = false;
    this.audio.jump();
  }

  flipGravity() {
    this.player.gravity *= -1;
    this.player.vy = 0;
    this.player.onGround = false;
    this.audio.portal();
  }

  tryOrb() {
    const box = this.hitbox();
    this.level.objects.forEach((obj, i) => {
      if (obj.type !== 'orb' || this.used.has(`orb-${i}`)) return;
      const orb = { x: obj.x + 0.15, y: obj.y + 0.15, w: 0.7, h: 0.7 };
      if (!overlap(box, orb)) return;
      this.used.add(`orb-${i}`);
      if (obj.kind === 'gravity') this.flipGravity();
      else {
        this.player.vy = 22.4 * this.player.gravity;
        this.player.onGround = false;
        this.audio.orb();
      }
    });
  }

  hitbox() {
    const inset = (PLAYER - HIT) / 2;
    return { x: this.player.x + inset, y: this.player.y + inset, w: HIT, h: HIT };
  }

  loop(now) {
    if (!this.last) this.last = now;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.audio.beatPulse = Math.max(0, this.audio.beatPulse - dt * 3.2);
    this.flash = Math.max(0, this.flash - dt);
    this.shake = Math.max(0, this.shake - dt * 8);

    if (this.state === 'play') {
      this.acc += dt;
      while (this.acc >= TICK) {
        this.update(TICK);
        this.acc -= TICK;
      }
      if (this.player?.alive) {
        const p = this.player;
        const targetCamX = p.x - 4.1;
        this.cameraX += (targetCamX - this.cameraX) * Math.min(1, dt * 10);
        const targetCamY = p.mode === 'ship' || p.mode === 'wave' ? clamp(p.y - 2.4, 0, 2.2) : 0;
        this.cameraY += (targetCamY - this.cameraY) * Math.min(1, dt * 8);
        this.hooks.onHud(this.hud());
      }
    } else if (this.state === 'dead') {
      this.deadTimer += dt;
      this.updateParticles(dt);
      if (this.deadTimer > 0.85) this.retry();
    } else {
      this.updateParticles(dt);
    }

    this.draw(now / 1000);
    requestAnimationFrame((t) => this.loop(t));
  }

  update(dt) {
    const p = this.player;
    if (!p.alive) return;

    const speed = SPEEDS[p.speed] || SPEEDS[1];
    p.x += speed * dt;

    if (p.mode === 'cube' || p.mode === 'ball' || p.mode === 'ufo') {
      const g = p.mode === 'ufo' ? 78 : 100;
      p.vy -= g * p.gravity * dt;
      p.vy = clamp(p.vy, -28, 28);
    } else if (p.mode === 'ship') {
      const thrust = this.holding ? 62 : -48;
      p.vy += thrust * p.gravity * dt;
      p.vy = clamp(p.vy, -16, 16);
    } else if (p.mode === 'wave') {
      p.vy = (this.holding ? 1 : -1) * speed * p.gravity;
    }

    p.y += p.vy * dt;
    this.collideWorld();
    this.collectTriggers();
    this.checkHazards();

    if (p.mode === 'cube' && this.holding && p.onGround && p.alive) this.jumpCube();
    if ((p.mode === 'cube' || p.mode === 'ufo') && this.jumpQueued) this.tryOrb();
    this.jumpQueued = false;

    if (p.mode === 'cube' && !p.onGround) p.rotation += 420 * dt * p.gravity;
    else if (p.mode === 'cube') p.rotation = Math.round(p.rotation / 90) * 90;
    else if (p.mode === 'ball') p.rotation += speed * 80 * dt * p.gravity;
    else if (p.mode === 'ship') p.rotation = clamp(-p.vy * 3.2, -28, 28);
    else if (p.mode === 'wave') p.rotation = this.holding ? -45 : 45;
    else if (p.mode === 'ufo') p.rotation = clamp(-p.vy * 1.6, -18, 18);

    this.trail.push({ x: p.x, y: p.y, mode: p.mode, rot: p.rotation });
    if (this.trail.length > 10) this.trail.shift();
    this.updateParticles(dt);

    const finish = this.level.objects.find((o) => o.type === 'finish');
    if (p.x >= finish.x) this.complete();
    if (p.y < -2.2 || p.y > CEILING + 2.4) this.die();
  }

  solidsNear() {
    const minX = this.player.x - 2;
    const maxX = this.player.x + 3;
    return this.level.objects.filter((o) => o.type === 'block' && o.x >= minX && o.x <= maxX);
  }

  overPit(x) {
    const cell = Math.floor(x + PLAYER / 2);
    return this.level.pits.has(cell);
  }

  collideWorld() {
    const p = this.player;
    p.onGround = false;

    if (p.gravity === 1) {
      if (!this.overPit(p.x) && p.y <= 0) {
        p.y = 0;
        if (p.vy < 0) p.vy = 0;
        p.onGround = true;
      }
    } else if (p.y + PLAYER >= CEILING) {
      p.y = CEILING - PLAYER;
      if (p.vy > 0) p.vy = 0;
      p.onGround = true;
    }

    for (const block of this.solidsNear()) {
      const current = { x: p.x, y: p.y, w: PLAYER, h: PLAYER };
      const rect = { x: block.x, y: block.y, w: BLOCK, h: BLOCK };
      if (!overlap(current, rect)) continue;
      if (p.mode === 'wave') {
        this.die();
        return;
      }

      const prevBottom = p.y - p.vy * TICK;
      const prevTop = prevBottom + PLAYER;
      const blockTop = block.y + BLOCK;
      const blockBottom = block.y;

      if (p.gravity === 1 && p.vy <= 0 && prevBottom >= blockTop - 0.18) {
        p.y = blockTop;
        p.vy = 0;
        p.onGround = true;
      } else if (p.gravity === -1 && p.vy >= 0 && prevTop <= blockBottom + 0.18) {
        p.y = blockBottom - PLAYER;
        p.vy = 0;
        p.onGround = true;
      } else if (p.gravity === 1 && p.vy > 0 && prevTop <= blockBottom + 0.12) {
        p.y = blockBottom - PLAYER;
        p.vy = 0;
      } else if (p.gravity === -1 && p.vy < 0 && prevBottom >= blockTop - 0.12) {
        p.y = blockTop;
        p.vy = 0;
      } else {
        this.die();
        return;
      }
    }

    if (p.mode === 'wave') {
      if (p.y <= 0.02 || p.y + PLAYER >= CEILING - 0.02) this.die();
    }
  }

  collectTriggers() {
    const p = this.player;
    const box = this.hitbox();
    this.level.objects.forEach((obj, i) => {
      if (obj.type === 'portal') {
        const portal = { x: obj.x, y: 0, w: 1.8, h: 8 };
        if (!overlap(box, portal) || this.used.has(`portal-${i}`)) return;
        this.used.add(`portal-${i}`);
        this.applyPortal(obj.kind);
      } else if (obj.type === 'pad') {
        const pad = { x: obj.x, y: obj.y, w: 1, h: 0.35 };
        if (!overlap({ x: p.x, y: p.y, w: PLAYER, h: PLAYER }, pad)) return;
        if (obj.kind === 'gravity') this.flipGravity();
        else {
          p.vy = 26 * p.gravity;
          p.onGround = false;
          this.audio.pad();
        }
      } else if (obj.type === 'coin') {
        const coin = { x: obj.x + 0.2, y: obj.y + 0.2, w: 0.6, h: 0.6 };
        if (overlap(box, coin) && !this.coins.has(i)) {
          this.coins.add(i);
          this.audio.coin();
          this.burst(obj.x + 0.5, obj.y + 0.5, 10, '#ffd24a');
        }
      }
    });
  }

  applyPortal(kind) {
    const p = this.player;
    this.audio.portal();
    this.flash = 0.18;
    if (kind === 'gravity') {
      p.gravity *= -1;
      p.vy = -8 * p.gravity;
      p.onGround = false;
      return;
    }
    if (['cube', 'ship', 'ball', 'ufo', 'wave'].includes(kind)) {
      p.mode = kind;
      p.vy = 0;
      if (kind === 'wave') p.y = 2.4;
      if (kind === 'ship' || kind === 'ufo') p.y = Math.max(p.y, 1.2);
    }
  }

  checkHazards() {
    const box = this.hitbox();
    for (const obj of this.level.objects) {
      if (obj.type !== 'spike') continue;
      if (Math.abs(obj.x - this.player.x) > 2) continue;
      const spike = {
        x: obj.x + 0.28,
        y: obj.dir === 1 ? obj.y + 0.08 : obj.y + 0.42,
        w: 0.44,
        h: 0.5,
      };
      if (overlap(box, spike)) {
        this.die();
        return;
      }
    }
  }

  die() {
    if (!this.player.alive || this.state !== 'play') return;
    this.player.alive = false;
    this.state = 'dead';
    this.deadTimer = 0;
    this.shake = 1;
    this.audio.death();
    this.audio.stopMusic();
    this.burst(this.player.x + 0.45, this.player.y + 0.45, 28, this.color);
    const finish = this.level.objects.find((o) => o.type === 'finish');
    const pct = Math.floor((this.player.x / finish.x) * 100);
    const id = this.level.id;
    this.best[id] = Math.max(this.best[id] || 0, pct);
    this.saveBest();
  }

  complete() {
    if (this.state !== 'play') return;
    this.state = 'complete';
    this.audio.stopMusic();
    this.audio.win();
    this.best[this.level.id] = 100;
    this.saveBest();
    this.hooks.onComplete({
      name: this.level.name,
      attempts: this.attempts,
      coins: this.coins.size,
      next: this.levelIndex < LEVELS.length - 1,
    });
  }

  burst(x, y, n, color) {
    for (let i = 0; i < n; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const s = 2 + Math.random() * 8;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 0.35 + Math.random() * 0.35,
        color,
        size: 0.08 + Math.random() * 0.12,
      });
    }
  }

  updateParticles(dt) {
    this.particles = this.particles.filter((pt) => {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy -= 10 * dt;
      return pt.life > 0;
    });
  }

  worldToScreen(x, y) {
    return {
      x: (x - this.cameraX) * this.scale,
      y: this.groundScreen - (y - this.cameraY) * this.scale,
    };
  }

  draw(time) {
    const ctx = this.ctx;
    const level = this.level || LEVELS[this.levelIndex];
    const pulse = 1 + this.audio.beatPulse * 0.08;
    ctx.save();
    if (this.shake) {
      ctx.translate((Math.random() - 0.5) * 10 * this.shake, (Math.random() - 0.5) * 10 * this.shake);
    }

    const g = ctx.createLinearGradient(0, 0, 0, this.height);
    g.addColorStop(0, level.colors.bg1);
    g.addColorStop(1, level.colors.bg2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.width, this.height);

    this.drawBackdrop(time, pulse, level);
    this.drawGround(level);
    if (this.state !== 'menu') this.drawLevel(time, level);
    if (this.state !== 'menu') this.drawPlayer();
    this.drawParticles();

    if (this.flash) {
      ctx.fillStyle = `rgba(255,255,255,${this.flash * 0.35})`;
      ctx.fillRect(0, 0, this.width, this.height);
    }
    ctx.restore();
  }

  drawBackdrop(time, pulse, level) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = 0.18;
    for (let i = 0; i < 18; i += 1) {
      const x = ((i * 180 - this.cameraX * 18) % (this.width + 200)) - 80;
      const y = 70 + ((i * 67) % 220);
      const s = (28 + (i % 5) * 10) * pulse;
      ctx.strokeStyle = level.colors.accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, s, s);
    }
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = '#ffffff';
    const offset = -((this.cameraX * this.scale * 0.35) % 48);
    for (let x = offset; x < this.width; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawGround(level) {
    const ctx = this.ctx;
    const groundY = this.groundScreen + this.cameraY * this.scale;
    ctx.fillStyle = level.colors.ground;
    ctx.fillRect(0, groundY, this.width, this.height - groundY + 40);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, groundY, this.width, 4);

    const start = Math.floor(this.cameraX) - 1;
    const end = start + Math.ceil(this.width / this.scale) + 3;
    for (let x = start; x < end; x += 1) {
      if (this.level && this.level.pits.has(x) && this.state !== 'menu') {
        const p = this.worldToScreen(x, 0);
        ctx.fillStyle = '#05060d';
        ctx.fillRect(p.x, groundY, this.scale + 1, this.height);
      } else {
        const p = this.worldToScreen(x, 0);
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.strokeRect(p.x, groundY, this.scale, this.scale);
      }
    }

    const ceil = this.worldToScreen(0, CEILING);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(0, 0, this.width, Math.max(0, ceil.y));
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, ceil.y, this.width, 4);
  }

  drawLevel(time, level) {
    const ctx = this.ctx;
    const minX = this.cameraX - 2;
    const maxX = this.cameraX + this.width / this.scale + 2;
    for (const obj of level.objects) {
      if (obj.x < minX || obj.x > maxX) continue;
      if (obj.type === 'block') this.drawBlock(obj, level);
      else if (obj.type === 'spike') this.drawSpike(obj);
      else if (obj.type === 'orb') this.drawOrb(obj, time);
      else if (obj.type === 'pad') this.drawPad(obj);
      else if (obj.type === 'portal') this.drawPortal(obj, time);
      else if (obj.type === 'coin') this.drawCoin(obj, time);
      else if (obj.type === 'finish') this.drawFinish(obj);
    }
  }

  drawBlock(obj, level) {
    const ctx = this.ctx;
    const p = this.worldToScreen(obj.x, obj.y + 1);
    const s = this.scale;
    ctx.fillStyle = '#0b1020';
    ctx.fillRect(p.x, p.y, s, s);
    ctx.strokeStyle = level.colors.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x + 1, p.y + 1, s - 2, s - 2);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(p.x + 6, p.y + 6, s - 12, s - 12);
  }

  drawSpike(obj) {
    const ctx = this.ctx;
    const s = this.scale;
    const topY = obj.dir === 1 ? obj.y + 1 : obj.y + 1;
    const p = this.worldToScreen(obj.x, topY);
    ctx.fillStyle = '#f4f7ff';
    ctx.beginPath();
    if (obj.dir === 1) {
      ctx.moveTo(p.x + 4, p.y + s);
      ctx.lineTo(p.x + s / 2, p.y + 4);
      ctx.lineTo(p.x + s - 4, p.y + s);
    } else {
      ctx.moveTo(p.x + 4, p.y);
      ctx.lineTo(p.x + s / 2, p.y + s - 4);
      ctx.lineTo(p.x + s - 4, p.y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9ad7ff';
    ctx.stroke();
  }

  drawOrb(obj, time) {
    const ctx = this.ctx;
    const p = this.worldToScreen(obj.x + 0.5, obj.y + 0.5);
    const r = this.scale * (0.28 + Math.sin(time * 8) * 0.03);
    ctx.beginPath();
    ctx.fillStyle = obj.kind === 'gravity' ? '#4aa3ff' : '#ffe14a';
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.stroke();
  }

  drawPad(obj) {
    const ctx = this.ctx;
    const p = this.worldToScreen(obj.x, obj.y + 0.22);
    ctx.fillStyle = '#ffe14a';
    ctx.fillRect(p.x + 4, p.y, this.scale - 8, this.scale * 0.18);
  }

  drawPortal(obj, time) {
    const ctx = this.ctx;
    const p = this.worldToScreen(obj.x + 0.7, 3.6);
    const colors = {
      cube: '#3cf0ff',
      ship: '#ff4fd8',
      ball: '#ff6b4a',
      ufo: '#7dff6b',
      wave: '#7aa2ff',
      gravity: '#ffe14a',
    };
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(time * 1.4);
    ctx.strokeStyle = colors[obj.kind] || '#fff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, this.scale * 0.42, this.scale * 1.7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawCoin(obj, time) {
    const ctx = this.ctx;
    const p = this.worldToScreen(obj.x + 0.5, obj.y + 0.5 + Math.sin(time * 4) * 0.08);
    ctx.fillStyle = '#ffd24a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, this.scale * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  drawFinish(obj) {
    const ctx = this.ctx;
    const p = this.worldToScreen(obj.x, 8);
    ctx.fillStyle = 'rgba(125,255,107,0.85)';
    ctx.fillRect(p.x, p.y, this.scale * 0.28, this.scale * 8);
  }

  drawPlayer() {
    if (!this.player.alive) return;
    const ctx = this.ctx;
    for (let i = 0; i < this.trail.length; i += 1) {
      const t = this.trail[i];
      const p = this.worldToScreen(t.x + PLAYER / 2, t.y + PLAYER / 2);
      ctx.globalAlpha = (i / this.trail.length) * 0.25;
      ctx.fillStyle = this.color;
      ctx.fillRect(p.x - 8, p.y - 8, 16, 16);
    }
    ctx.globalAlpha = 1;

    const p = this.worldToScreen(this.player.x + PLAYER / 2, this.player.y + PLAYER / 2);
    const s = this.scale * PLAYER;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate((this.player.rotation * Math.PI) / 180);
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 18;
    ctx.fillStyle = this.color;
    if (this.player.mode === 'ball') {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.48, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.player.mode === 'ship') {
      ctx.beginPath();
      ctx.moveTo(s * 0.5, 0);
      ctx.lineTo(-s * 0.45, -s * 0.32);
      ctx.lineTo(-s * 0.28, 0);
      ctx.lineTo(-s * 0.45, s * 0.32);
      ctx.closePath();
      ctx.fill();
    } else if (this.player.mode === 'wave') {
      ctx.beginPath();
      ctx.moveTo(s * 0.5, 0);
      ctx.lineTo(-s * 0.4, -s * 0.28);
      ctx.lineTo(-s * 0.18, 0);
      ctx.lineTo(-s * 0.4, s * 0.28);
      ctx.closePath();
      ctx.fill();
    } else if (this.player.mode === 'ufo') {
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.5, s * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#081018';
      ctx.beginPath();
      ctx.arc(0, -s * 0.08, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-s / 2, -s / 2, s, s);
      ctx.fillStyle = '#081018';
      ctx.fillRect(-s * 0.22, -s * 0.22, s * 0.44, s * 0.44);
      ctx.fillStyle = this.color;
      ctx.fillRect(-s * 0.12, -s * 0.12, s * 0.24, s * 0.24);
    }
    ctx.restore();
  }

  drawParticles() {
    const ctx = this.ctx;
    for (const pt of this.particles) {
      const p = this.worldToScreen(pt.x, pt.y);
      ctx.globalAlpha = clamp(pt.life * 2, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.fillRect(p.x, p.y, pt.size * this.scale, pt.size * this.scale);
    }
    ctx.globalAlpha = 1;
  }
}
