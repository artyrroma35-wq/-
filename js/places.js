import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { BUILD_COLORS, PLACES } from './constants.js';
import { makeBox } from './physics.js';

const mats = new Map();

function material(color, extras = {}) {
  const key = `${color}:${extras.transparent ? 1 : 0}:${extras.opacity ?? 1}:${extras.emissive || ''}`;
  if (!mats.has(key)) {
    mats.set(key, new THREE.MeshLambertMaterial({
      color,
      transparent: !!extras.transparent,
      opacity: extras.opacity ?? 1,
      emissive: extras.emissive || 0x000000,
      emissiveIntensity: extras.emissiveIntensity ?? 0,
    }));
  }
  return mats.get(key);
}

function studTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = 8; y < 64; y += 16) {
    for (let x = 8; x < 64; x += 16) {
      ctx.beginPath();
      ctx.arc(x, y, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const STUDS = studTexture();

function label(text, className = 'world-label') {
  const el = document.createElement('div');
  el.className = className;
  el.textContent = text;
  return new CSS2DObject(el);
}

class Place {
  constructor(id) {
    this.id = id;
    this.meta = PLACES[id];
    this.group = new THREE.Group();
    this.colliders = [];
    this.triggers = [];
    this.movers = [];
    this.spawn = { x: 0, y: 0, z: 8, yaw: Math.PI };
    this.checkpoint = { ...this.spawn };
    this.time = 0;
  }

  addMesh(mesh) {
    this.group.add(mesh);
    return mesh;
  }

  block(cx, cy, cz, sx, sy, sz, color, extra = {}) {
    const geo = new THREE.BoxGeometry(sx, sy, sz);
    let mat = material(color, extra);
    if (extra.studs) {
      const map = STUDS.clone();
      map.repeat.set(Math.max(1, sx / 4), Math.max(1, sz / 4));
      map.needsUpdate = true;
      mat = new THREE.MeshLambertMaterial({ color, map });
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = extra.castShadow !== false;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    const box = makeBox(cx, cy, cz, sx, sy, sz, { mesh, ...extra });
    if (extra.trigger) this.triggers.push(box);
    else this.colliders.push(box);
    return box;
  }

  sign(text, x, y, z) {
    const obj = label(text);
    obj.position.set(x, y, z);
    this.group.add(obj);
    return obj;
  }

  tree(x, z) {
    this.block(x, 2, z, 1.2, 4, 1.2, '#6d4c41');
    this.block(x, 5.2, z, 4, 2.4, 4, '#2e8b3a', { castShadow: true });
    this.block(x, 6.8, z, 2.6, 1.6, 2.6, '#3cb44a');
  }

  portal(placeId, x, z, color, title) {
    this.block(x - 3, 4, z, 1, 8, 1, color);
    this.block(x + 3, 4, z, 1, 8, 1, color);
    this.block(x, 8.2, z, 7, 1, 1, color);
    this.block(x, 4, z, 5, 7.2, 0.4, color, {
      solid: false,
      trigger: true,
      portal: placeId,
      transparent: true,
      opacity: 0.45,
      emissive: color,
      emissiveIntensity: 0.35,
    });
    this.sign(title, x, 9.4, z);
  }

  update(dt) {
    this.time += dt;
    for (const mover of this.movers) {
      const prev = { x: mover.box.cx, y: mover.box.cy, z: mover.box.cz };
      const wave = Math.sin(this.time * mover.speed + mover.phase);
      mover.box.cx = mover.base.x + (mover.axis === 'x' ? wave * mover.amp : 0);
      mover.box.cy = mover.base.y + (mover.axis === 'y' ? wave * mover.amp : 0);
      mover.box.cz = mover.base.z + (mover.axis === 'z' ? wave * mover.amp : 0);
      mover.box.minX = mover.box.cx - mover.box.sx / 2;
      mover.box.maxX = mover.box.cx + mover.box.sx / 2;
      mover.box.minY = mover.box.cy - mover.box.sy / 2;
      mover.box.maxY = mover.box.cy + mover.box.sy / 2;
      mover.box.minZ = mover.box.cz - mover.box.sz / 2;
      mover.box.maxZ = mover.box.cz + mover.box.sz / 2;
      mover.box.moverDelta = {
        x: mover.box.cx - prev.x,
        y: mover.box.cy - prev.y,
        z: mover.box.cz - prev.z,
      };
      mover.mesh.position.set(mover.box.cx, mover.box.cy, mover.box.cz);
    }
  }

  dispose() {
    this.group.traverse((obj) => {
      if (obj.element && obj.element.remove) obj.element.remove();
    });
  }
}

function addClouds(place) {
  for (let i = 0; i < 10; i += 1) {
    const x = (i * 37) % 140 - 70;
    const z = (i * 53) % 140 - 70;
    const y = 28 + (i % 4) * 2;
    place.block(x, y, z, 10, 1.4, 5, '#ffffff', { solid: false, castShadow: false });
    place.block(x + 3, y + 0.6, z, 6, 1.2, 4, '#f4f7fb', { solid: false, castShadow: false });
  }
}

export function buildHub() {
  const p = new Place('hub');
  p.spawn = { x: 0, y: 0, z: 14, yaw: Math.PI };
  p.checkpoint = { ...p.spawn };
  p.block(0, -1, 0, 96, 2, 96, '#5fbf4a', { studs: true });
  p.block(0, 0.05, 0, 18, 0.2, 18, '#d9c27a', { solid: false });

  // fountain
  p.block(0, 0.6, 0, 8, 1.2, 8, '#b0bec5');
  p.block(0, 1.5, 0, 5, 0.8, 5, '#4fc3f7', { solid: false, transparent: true, opacity: 0.8 });
  p.block(0, 3.2, 0, 1.2, 3.2, 1.2, '#90a4ae');
  p.block(0, 5, 0, 2.4, 0.4, 2.4, '#81d4fa');

  // shop
  p.block(-20, 3, -6, 10, 6, 8, '#f4e1b5');
  p.block(-20, 6.4, -6, 11, 0.8, 9, '#c0392b');
  p.block(-20, 2, -1.9, 3, 4, 0.3, '#6d4c41');
  p.block(-20, 1.6, -1.2, 6, 3.2, 2.4, '#ffeaa7', {
    solid: false,
    trigger: true,
    shop: true,
  });
  p.sign('Магазин шляп', -20, 8, -6);

  p.portal('obby', 24, -18, '#e74c3c', 'Небесный обби');
  p.portal('race', -24, -18, '#3498db', 'Кольцо');
  p.portal('builder', 24, 18, '#2ecc71', 'Мастерская');
  p.portal('tag', -24, 18, '#e67e22', 'Догонялки');

  for (const [x, z] of [[-36, -36], [36, -36], [-36, 36], [36, 36], [-40, 0], [40, 8], [8, -40], [-10, 40]]) {
    p.tree(x, z);
  }

  p.block(12, 0.6, 8, 4, 1.2, 1.4, '#8d6e63');
  p.block(-12, 0.6, 8, 4, 1.2, 1.4, '#8d6e63');
  addClouds(p);
  return p;
}

export function buildObby() {
  const p = new Place('obby');
  p.spawn = { x: 0, y: 2, z: 0, yaw: 0 };
  p.checkpoint = { ...p.spawn };
  p.block(0, -8, 40, 80, 2, 120, '#ff3b1f', {
    solid: false,
    trigger: true,
    kill: true,
    emissive: '#ff3b1f',
    emissiveIntensity: 0.4,
  });
  p.block(0, 1, 0, 10, 2, 10, '#5fbf4a', { studs: true });
  p.block(8, 1, 0, 8, 2, 6, '#5fbf4a', { studs: true });
  p.block(14, 1, 0, 8, 2, 8, '#5fbf4a', { studs: true });
  p.sign('Старт', 0, 4, 0);

  const stages = [
    [0, 2, 12, 6, 1, 6, '#3498db'],
    [5, 3, 20, 5, 1, 5, '#9b59b6'],
    [-4, 4, 28, 5, 1, 5, '#e67e22'],
    [0, 5, 36, 4, 1, 8, '#1abc9c'],
    [6, 6.5, 46, 3, 1, 3, '#f1c40f'],
    [0, 8, 54, 3, 1, 3, '#e74c3c'],
    [-6, 9.5, 62, 3, 1, 3, '#3498db'],
    [0, 11, 70, 8, 1, 4, '#2ecc71'],
  ];

  stages.forEach((s, i) => {
    p.block(s[0], s[1], s[2], s[3], s[4], s[5], s[6]);
    if (i === 2 || i === 5) {
      p.block(s[0], s[1] + 1.2, s[2], 2.2, 0.4, 2.2, '#f9ca24', {
        solid: false,
        trigger: true,
        checkpoint: true,
        checkpointPos: { x: s[0], y: s[1] + 0.6, z: s[2] },
      });
      p.sign('Чекпоинт', s[0], s[1] + 3, s[2]);
    }
  });

  const mover = p.block(0, 7, 46, 4, 1, 4, '#fd79a8');
  p.movers.push({
    box: mover,
    mesh: mover.mesh,
    axis: 'x',
    amp: 7,
    speed: 1.3,
    phase: 0,
    base: { x: 0, y: 7, z: 46 },
  });

  p.block(0, 11.5, 80, 4, 1, 4, '#00cec9', { bounce: 48 });
  p.block(0, 18, 90, 8, 1, 8, '#f1c40f');
  p.block(0, 19.4, 90, 3, 0.4, 3, '#2ecc71', {
    solid: false,
    trigger: true,
    finish: 'obby',
  });
  p.sign('Финиш', 0, 22, 90);
  p.portal('hub', 14, 0, '#ffffff', 'На площадь');
  addClouds(p);
  return p;
}

export function buildRace() {
  const p = new Place('race');
  p.spawn = { x: 0, y: 0, z: 28, yaw: Math.PI };
  p.checkpoint = { ...p.spawn };
  p.block(0, -1, 0, 90, 2, 90, '#3d8c40', { studs: true });

  const track = [];
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    const x = Math.sin(a) * 26;
    const z = Math.cos(a) * 26;
    p.block(x, 0.15, z, 8, 0.3, 8, i % 2 ? '#2c3e50' : '#34495e', { solid: false });
    track.push({ x, z });
  }

  p.block(0, 0.4, 28, 10, 0.4, 4, '#ffffff', { solid: false, trigger: true, raceStart: true });
  p.sign('Старт / финиш', 0, 3, 28);

  const cps = [6, 12, 18];
  cps.forEach((idx, n) => {
    const t = track[idx];
    p.block(t.x, 1.2, t.z, 3, 2.4, 3, '#f1c40f', {
      solid: false,
      trigger: true,
      raceCp: n + 1,
    });
    p.sign(`Круг ${n + 1}`, t.x, 4, t.z);
  });

  p.block(26, 0.5, 0, 4, 0.3, 4, '#00cec9', { solid: false, trigger: true, boost: true });
  p.block(-26, 0.5, 0, 4, 0.3, 4, '#00cec9', { solid: false, trigger: true, boost: true });

  p.block(0, 2, 0, 8, 4, 8, '#95a5a6');
  p.tree(0, 0);
  p.portal('hub', 16, 28, '#ffffff', 'На площадь');
  addClouds(p);
  p.race = { started: false, nextCp: 1, startTime: 0, lapsNeeded: 1 };
  return p;
}

export function buildBuilder(saved = {}) {
  const p = new Place('builder');
  p.spawn = { x: 0, y: 0, z: 18, yaw: Math.PI };
  p.checkpoint = { ...p.spawn };
  p.block(0, -1, 0, 48, 2, 48, '#7f8c8d', { studs: true });
  p.blocks = new Map();
  p.history = [];

  const addSaved = (key, color) => {
    const [x, y, z] = key.split(',').map(Number);
    placeBuildBlock(p, x, y, z, color, false);
  };
  Object.entries(saved).forEach(([key, color]) => addSaved(key, color));

  p.sign('Кликни — поставить, ПКМ или Q — убрать', 0, 4, 0);
  p.portal('hub', 16, 16, '#ffffff', 'На площадь');
  addClouds(p);
  return p;
}

export function placeBuildBlock(place, x, y, z, color, record = true) {
  const key = `${x},${y},${z}`;
  if (place.blocks.has(key)) return false;
  if (y < 0 || y > 20 || Math.abs(x) > 20 || Math.abs(z) > 20) return false;
  const box = place.block(x, y + 0.5, z, 1, 1, 1, color, { build: true, key });
  place.blocks.set(key, { box, color });
  if (record) place.history.push({ type: 'add', key, color });
  return true;
}

export function removeBuildBlock(place, key, record = true) {
  const item = place.blocks.get(key);
  if (!item) return false;
  place.group.remove(item.box.mesh);
  place.colliders = place.colliders.filter((c) => c !== item.box);
  place.blocks.delete(key);
  if (record) place.history.push({ type: 'remove', key, color: item.color });
  return true;
}

export function undoBuild(place) {
  const last = place.history.pop();
  if (!last) return null;
  if (last.type === 'add') removeBuildBlock(place, last.key, false);
  else {
    const [x, y, z] = last.key.split(',').map(Number);
    placeBuildBlock(place, x, y, z, last.color, false);
  }
  return last;
}

export function serializeBuilder(place) {
  const out = {};
  for (const [key, item] of place.blocks) out[key] = item.color;
  return out;
}

export function buildTag() {
  const p = new Place('tag');
  p.spawn = { x: 0, y: 0, z: 16, yaw: Math.PI };
  p.checkpoint = { ...p.spawn };
  p.block(0, -1, 0, 56, 2, 56, '#6ab04c', { studs: true });
  p.block(0, 2, 0, 6, 4, 6, '#95a5a6');
  p.block(-14, 1.5, -8, 4, 3, 10, '#7f8c8d');
  p.block(14, 1.5, 8, 10, 3, 4, '#7f8c8d');
  p.block(-10, 1, 12, 8, 2, 3, '#b2bec3');
  p.block(12, 1, -12, 3, 2, 8, '#b2bec3');
  p.sign('Убеги от водящего', 0, 6, 0);
  p.portal('hub', 16, 14, '#ffffff', 'На площадь');
  addClouds(p);
  p.tag = { active: false, timeLeft: 45, itIndex: 0 };
  return p;
}

export function buildPlace(id, save) {
  if (id === 'obby') return buildObby();
  if (id === 'race') return buildRace();
  if (id === 'builder') return buildBuilder(save?.builder || {});
  if (id === 'tag') return buildTag();
  return buildHub();
}

export { BUILD_COLORS };
