import * as THREE from 'three';
import { CAMERA_DISTANCE, CAMERA_MAX, CAMERA_MIN } from './constants.js';

export class FollowCamera {
  constructor() {
    this.yaw = 0;
    this.pitch = 0.38;
    this.distance = CAMERA_DISTANCE;
    this.targetDistance = CAMERA_DISTANCE;
    this.look = new THREE.Vector3();
    this.desired = new THREE.Vector3();
  }

  addLook(dx, dy) {
    this.yaw -= dx * 0.005;
    this.pitch += dy * 0.004;
    this.pitch = Math.max(-0.2, Math.min(1.15, this.pitch));
  }

  zoom(delta) {
    this.targetDistance = Math.max(CAMERA_MIN, Math.min(CAMERA_MAX, this.targetDistance + delta));
  }

  update(camera, playerPos, dt) {
    this.distance += (this.targetDistance - this.distance) * Math.min(1, 10 * dt);
    this.look.set(playerPos.x, playerPos.y + 3.5, playerPos.z);
    const cp = Math.cos(this.pitch);
    this.desired.set(
      this.look.x + Math.sin(this.yaw) * cp * this.distance,
      this.look.y + Math.sin(this.pitch) * this.distance,
      this.look.z + Math.cos(this.yaw) * cp * this.distance,
    );
    camera.position.lerp(this.desired, Math.min(1, 12 * dt));
    camera.lookAt(this.look);
  }

  wishFromInput(moveX, moveY) {
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    // moveY is -1 for W. Camera sits on +sin/+cos, so forward is the opposite way.
    const x = moveX * cos + moveY * sin;
    const z = -moveX * sin + moveY * cos;
    const len = Math.hypot(x, z);
    if (len < 0.001) return { x: 0, z: 0 };
    return { x: x / len, z: z / len };
  }
}
