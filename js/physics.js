import {
  COYOTE_TIME,
  GRAVITY,
  JUMP_BUFFER,
  JUMP_SPEED,
  PLAYER_HALF_D,
  PLAYER_HALF_W,
  PLAYER_HEIGHT,
  RUN_SPEED,
  STEP_HEIGHT,
  WALK_SPEED,
} from './constants.js';

export function makeBox(cx, cy, cz, sx, sy, sz, extra = {}) {
  return {
    minX: cx - sx / 2,
    maxX: cx + sx / 2,
    minY: cy - sy / 2,
    maxY: cy + sy / 2,
    minZ: cz - sz / 2,
    maxZ: cz + sz / 2,
    cx, cy, cz, sx, sy, sz,
    solid: extra.solid !== false,
    ...extra,
  };
}

export function playerBox(pos) {
  return {
    minX: pos.x - PLAYER_HALF_W,
    maxX: pos.x + PLAYER_HALF_W,
    minY: pos.y,
    maxY: pos.y + PLAYER_HEIGHT,
    minZ: pos.z - PLAYER_HALF_D,
    maxZ: pos.z + PLAYER_HALF_D,
  };
}

export function overlaps(a, b) {
  return a.minX < b.maxX && a.maxX > b.minX
    && a.minY < b.maxY && a.maxY > b.minY
    && a.minZ < b.maxZ && a.maxZ > b.minZ;
}

export function createPlayer(spawn) {
  return {
    pos: { x: spawn.x, y: spawn.y, z: spawn.z },
    vel: { x: 0, y: 0, z: 0 },
    yaw: spawn.yaw ?? 0,
    grounded: false,
    ground: null,
    coyote: 0,
    jumpBuf: 0,
    wasGrounded: false,
  };
}

function solidHits(box, colliders) {
  const hits = [];
  for (const c of colliders) {
    if (c.solid === false) continue;
    if (overlaps(box, c)) hits.push(c);
  }
  return hits;
}

function resolveX(player, colliders) {
  const hits = solidHits(playerBox(player.pos), colliders);
  for (const c of hits) {
    if (player.vel.x > 0) player.pos.x = c.minX - PLAYER_HALF_W - 0.001;
    else if (player.vel.x < 0) player.pos.x = c.maxX + PLAYER_HALF_W + 0.001;
    else {
      const left = player.pos.x + PLAYER_HALF_W - c.minX;
      const right = c.maxX - (player.pos.x - PLAYER_HALF_W);
      player.pos.x += left < right ? -left - 0.001 : right + 0.001;
    }
    player.vel.x = 0;
  }
}

function resolveZ(player, colliders) {
  const hits = solidHits(playerBox(player.pos), colliders);
  for (const c of hits) {
    if (player.vel.z > 0) player.pos.z = c.minZ - PLAYER_HALF_D - 0.001;
    else if (player.vel.z < 0) player.pos.z = c.maxZ + PLAYER_HALF_D + 0.001;
    else {
      const near = player.pos.z + PLAYER_HALF_D - c.minZ;
      const far = c.maxZ - (player.pos.z - PLAYER_HALF_D);
      player.pos.z += near < far ? -near - 0.001 : far + 0.001;
    }
    player.vel.z = 0;
  }
}

function resolveY(player, colliders) {
  player.grounded = false;
  player.ground = null;
  const hits = solidHits(playerBox(player.pos), colliders);
  for (const c of hits) {
    if (player.vel.y <= 0) {
      player.pos.y = c.maxY;
      player.vel.y = 0;
      player.grounded = true;
      player.ground = c;
    } else {
      player.pos.y = c.minY - PLAYER_HEIGHT - 0.001;
      player.vel.y = 0;
    }
  }
}

function tryStep(player, colliders, axis, delta) {
  if (!player.grounded || Math.abs(delta) < 1e-6) return false;
  const before = { ...player.pos };
  player.pos.y += STEP_HEIGHT;
  if (solidHits(playerBox(player.pos), colliders).length) {
    player.pos.y = before.y;
    return false;
  }
  if (axis === 'x') player.pos.x += delta;
  else player.pos.z += delta;
  if (solidHits(playerBox(player.pos), colliders).length) {
    player.pos.x = before.x;
    player.pos.z = before.z;
    player.pos.y = before.y;
    return false;
  }
  player.vel.y = Math.min(player.vel.y, 0);
  return true;
}

export function stepPlayer(player, wish, colliders, dt, opts = {}) {
  const speed = (opts.sprint ? RUN_SPEED : WALK_SPEED) * (opts.speedMul || 1);
  const accel = player.grounded ? 18 : 8;
  const targetX = wish.x * speed;
  const targetZ = wish.z * speed;
  player.vel.x += (targetX - player.vel.x) * Math.min(1, accel * dt);
  player.vel.z += (targetZ - player.vel.z) * Math.min(1, accel * dt);

  if (player.grounded) player.coyote = COYOTE_TIME;
  else player.coyote = Math.max(0, player.coyote - dt);

  if (wish.jump) player.jumpBuf = JUMP_BUFFER;
  else player.jumpBuf = Math.max(0, player.jumpBuf - dt);

  if (player.jumpBuf > 0 && player.coyote > 0) {
    player.vel.y = JUMP_SPEED;
    player.grounded = false;
    player.coyote = 0;
    player.jumpBuf = 0;
    player.ground = null;
    opts.onJump?.();
  }

  player.vel.y += GRAVITY * dt;
  if (player.vel.y < -70) player.vel.y = -70;

  const dx = player.vel.x * dt;
  const dz = player.vel.z * dt;

  player.pos.x += dx;
  if (solidHits(playerBox(player.pos), colliders).length) {
    if (!tryStep(player, colliders, 'x', 0)) {
      player.pos.x -= dx;
      resolveX(player, colliders);
    }
  }

  player.pos.z += dz;
  if (solidHits(playerBox(player.pos), colliders).length) {
    if (!tryStep(player, colliders, 'z', 0)) {
      player.pos.z -= dz;
      resolveZ(player, colliders);
    }
  }

  player.wasGrounded = player.grounded;
  player.pos.y += player.vel.y * dt;
  resolveY(player, colliders);

  if (!player.wasGrounded && player.grounded) opts.onLand?.();

  if (player.ground && player.ground.moverDelta) {
    player.pos.x += player.ground.moverDelta.x;
    player.pos.y += player.ground.moverDelta.y;
    player.pos.z += player.ground.moverDelta.z;
  }

  return player;
}

export function touching(player, box) {
  return overlaps(playerBox(player.pos), box);
}

export function raycastBoxes(origin, dir, boxes, maxDist = 40) {
  let best = null;
  for (const box of boxes) {
    const hit = rayAabb(origin, dir, box, maxDist);
    if (hit && (!best || hit.dist < best.dist)) best = { ...hit, box };
  }
  return best;
}

function rayAabb(origin, dir, box, maxDist) {
  let tmin = 0;
  let tmax = maxDist;
  let hitNormal = { x: 0, y: 0, z: 0 };

  const axes = [
    ['x', box.minX, box.maxX],
    ['y', box.minY, box.maxY],
    ['z', box.minZ, box.maxZ],
  ];

  for (const [axis, min, max] of axes) {
    const o = origin[axis];
    const d = dir[axis];
    if (Math.abs(d) < 1e-8) {
      if (o < min || o > max) return null;
      continue;
    }
    let t1 = (min - o) / d;
    let t2 = (max - o) / d;
    let n1 = -1;
    let n2 = 1;
    if (t1 > t2) {
      [t1, t2] = [t2, t1];
      [n1, n2] = [n2, n1];
    }
    if (t1 > tmin) {
      tmin = t1;
      hitNormal = { x: 0, y: 0, z: 0 };
      hitNormal[axis] = n1;
    }
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }

  if (tmin < 0 || tmin > maxDist) return null;
  return {
    dist: tmin,
    point: {
      x: origin.x + dir.x * tmin,
      y: origin.y + dir.y * tmin,
      z: origin.z + dir.z * tmin,
    },
    normal: hitNormal,
  };
}
