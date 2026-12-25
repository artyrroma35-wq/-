import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { BOT_LINES, BOTS } from './constants.js';
import { animateAvatar, createAvatar, syncAvatar } from './avatar.js';

function nametag(name) {
  const el = document.createElement('div');
  el.className = 'nametag';
  el.textContent = name;
  const obj = new CSS2DObject(el);
  obj.position.set(0, 6.1, 0);
  return obj;
}

export function createBots(scene) {
  return BOTS.map((look, i) => {
    const avatar = createAvatar(look);
    const tag = nametag(look.name);
    avatar.root.add(tag);
    scene.add(avatar.root);
    const angle = (i / BOTS.length) * Math.PI * 2;
    return {
      ...look,
      avatar,
      tag,
      pos: { x: Math.sin(angle + 0.7) * 24, y: 0, z: Math.cos(angle + 0.7) * 24 },
      yaw: angle,
      target: { x: Math.sin(angle) * 10, z: Math.cos(angle) * 10 },
      wait: Math.random() * 2,
      chatAt: 4 + Math.random() * 8,
      role: 'wander',
    };
  });
}

export function setBotPlace(bots, placeId) {
  bots.forEach((bot, i) => {
    const angle = (i / bots.length) * Math.PI * 2;
    if (placeId === 'hub') {
      bot.pos = { x: Math.sin(angle + 0.7) * 24, y: 0, z: Math.cos(angle + 0.7) * 24 };
      bot.role = 'wander';
    } else if (placeId === 'tag') {
      bot.pos = {
        x: Math.sin(angle + 0.4) * 16,
        y: 0,
        z: -14 + Math.cos(angle) * 4,
      };
      bot.role = i === 0 ? 'it' : 'runner';
    } else {
      bot.pos = { x: 40 + i, y: -40, z: 40 };
      bot.role = 'hidden';
    }
    bot.target = { x: bot.pos.x, z: bot.pos.z };
  });
}

function pickTarget(bot, placeId) {
  if (placeId === 'tag') {
    bot.target = {
      x: (Math.random() - 0.5) * 36,
      z: (Math.random() - 0.5) * 36,
    };
    return;
  }
  bot.target = {
    x: (Math.random() - 0.5) * 50,
    z: (Math.random() - 0.5) * 50,
  };
}

export function updateBots(bots, dt, placeId, playerPos, onChat, tagState = null) {
  for (const bot of bots) {
    if (bot.role === 'hidden') {
      bot.avatar.root.visible = false;
      continue;
    }
    bot.avatar.root.visible = true;
    bot.wait -= dt;
    bot.chatAt -= dt;

    if (placeId === 'tag' && bot.role === 'it') {
      if (tagState?.grace > 0) {
        bot.target = { x: bot.pos.x, z: bot.pos.z - 2 };
      } else {
        bot.target = { x: playerPos.x, z: playerPos.z };
      }
    } else if (placeId === 'tag' && bot.role === 'runner') {
      const dx = bot.pos.x - playerPos.x;
      const dz = bot.pos.z - playerPos.z;
      if (Math.hypot(dx, dz) < 10) {
        bot.target = { x: bot.pos.x + dx, z: bot.pos.z + dz };
      } else if (bot.wait <= 0) {
        pickTarget(bot, placeId);
        bot.wait = 1.5 + Math.random() * 2;
      }
    } else if (bot.wait <= 0) {
      pickTarget(bot, placeId);
      bot.wait = 2 + Math.random() * 3;
    }

    const dx = bot.target.x - bot.pos.x;
    const dz = bot.target.z - bot.pos.z;
    const dist = Math.hypot(dx, dz);
    let speed = 0;
    if (dist > 0.4) {
      const spd = bot.role === 'it' ? 8.5 : 9;
      bot.pos.x += (dx / dist) * spd * dt;
      bot.pos.z += (dz / dist) * spd * dt;
      bot.yaw = Math.atan2(dx, dz);
      speed = spd;
    }
    bot.pos.y = 0;
    syncAvatar(bot.avatar, bot.pos, bot.yaw);
    animateAvatar(bot.avatar, dt, speed, true);

    if (bot.chatAt <= 0 && placeId === 'hub') {
      bot.chatAt = 8 + Math.random() * 10;
      onChat?.(bot.name, BOT_LINES[Math.floor(Math.random() * BOT_LINES.length)]);
    }
  }
}

export function nearestItDistance(bots, playerPos) {
  let best = Infinity;
  for (const bot of bots) {
    if (bot.role !== 'it') continue;
    best = Math.min(best, Math.hypot(bot.pos.x - playerPos.x, bot.pos.z - playerPos.z));
  }
  return best;
}

export function disposeBots(bots, scene) {
  for (const bot of bots) {
    scene.remove(bot.avatar.root);
    bot.tag.element?.remove();
  }
}
