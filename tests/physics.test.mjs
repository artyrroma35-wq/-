import test from 'node:test';
import assert from 'node:assert/strict';
import { FollowCamera } from '../js/camera.js';
import { createPlayer, makeBox, stepPlayer, touching } from '../js/physics.js';

const floor = makeBox(0, -1, 0, 40, 2, 40);

test('player falls onto a platform and stops', () => {
  const player = createPlayer({ x: 0, y: 8, z: 0 });
  for (let i = 0; i < 90; i += 1) {
    stepPlayer(player, { x: 0, z: 0, jump: false }, [floor], 1 / 60);
  }
  assert.equal(player.grounded, true);
  assert.ok(Math.abs(player.pos.y - 0) < 0.05);
});

test('player cannot walk through a wall', () => {
  const wall = makeBox(3, 2.5, 0, 1, 5, 8);
  const player = createPlayer({ x: 0, y: 0, z: 0 });
  player.grounded = true;
  for (let i = 0; i < 90; i += 1) {
    stepPlayer(player, { x: 1, z: 0, jump: false }, [floor, wall], 1 / 60);
  }
  assert.ok(player.pos.x < 2.1);
});

test('jump leaves the ground', () => {
  const player = createPlayer({ x: 0, y: 0, z: 0 });
  player.grounded = true;
  player.coyote = 0.1;
  stepPlayer(player, { x: 0, z: 0, jump: true }, [floor], 1 / 60);
  assert.equal(player.grounded, false);
  assert.ok(player.vel.y > 0);
});

test('kill volume overlap is detected', () => {
  const lava = makeBox(0, -3, 0, 20, 2, 20, { solid: false, kill: true });
  const player = createPlayer({ x: 0, y: -3.2, z: 0 });
  assert.equal(touching(player, lava), true);
});

test('W walks away from a camera sitting behind the player', () => {
  const cam = new FollowCamera();
  cam.yaw = 0;
  const wish = cam.wishFromInput(0, -1);
  assert.ok(wish.z < -0.9);
  assert.ok(Math.abs(wish.x) < 0.05);
});
