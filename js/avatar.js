import * as THREE from 'three';

const faceCache = new Map();

function faceTexture(skin) {
  if (faceCache.has(skin)) return faceCache.get(skin);
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = skin;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#1b1b1b';
  ctx.beginPath();
  ctx.ellipse(42, 54, 8, 12, 0, 0, Math.PI * 2);
  ctx.ellipse(86, 54, 8, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(45, 50, 3, 0, Math.PI * 2);
  ctx.arc(89, 50, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1b1b1b';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(64, 78, 18, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  faceCache.set(skin, tex);
  return tex;
}

function mat(color) {
  return new THREE.MeshLambertMaterial({ color });
}

function limb(w, h, d, color, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createAvatar(look) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skin = look.skin;
  const shirt = look.shirt;
  const pants = look.pants;

  const torso = limb(2, 2, 1, shirt, 0, 3, 0);
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 1.2, 1.2),
    [
      mat(skin), mat(skin), mat(skin), mat(skin),
      new THREE.MeshLambertMaterial({ map: faceTexture(skin) }),
      mat(skin),
    ],
  );
  head.position.set(0, 4.6, 0);
  head.castShadow = true;

  const leftArm = new THREE.Group();
  leftArm.position.set(-1.5, 4, 0);
  leftArm.add(limb(1, 2, 1, shirt, 0, -1, 0));

  const rightArm = new THREE.Group();
  rightArm.position.set(1.5, 4, 0);
  rightArm.add(limb(1, 2, 1, shirt, 0, -1, 0));

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.5, 2, 0);
  leftLeg.add(limb(1, 2, 1, pants, 0, -1, 0));

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.5, 2, 0);
  rightLeg.add(limb(1, 2, 1, pants, 0, -1, 0));

  const hat = new THREE.Group();
  hat.position.set(0, 5.25, 0);
  body.add(torso, head, leftArm, rightArm, leftLeg, rightLeg, hat);

  const avatar = {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    hat,
    look: { ...look },
    walk: 0,
  };
  applyHat(avatar, look.hat);
  return avatar;
}

export function applyLook(avatar, look) {
  avatar.look = { ...look };
  const rebuilt = createAvatar(look);
  const parent = avatar.root.parent;
  const pos = avatar.root.position.clone();
  const rot = avatar.root.rotation.y;
  if (parent) {
    parent.remove(avatar.root);
    parent.add(rebuilt.root);
  }
  rebuilt.root.position.copy(pos);
  rebuilt.root.rotation.y = rot;
  return rebuilt;
}

export function applyHat(avatar, hatId) {
  while (avatar.hat.children.length) {
    const child = avatar.hat.children[0];
    avatar.hat.remove(child);
    child.geometry?.dispose();
  }
  if (!hatId || hatId === 'none') return;

  if (hatId === 'cap') {
    const brim = limb(1.7, 0.12, 1.7, '#c0392b', 0, 0.05, 0.15);
    const top = limb(1.25, 0.45, 1.25, '#e74c3c', 0, 0.3, 0);
    avatar.hat.add(brim, top);
  } else if (hatId === 'phones') {
    const band = limb(1.5, 0.18, 0.18, '#222', 0, 0.35, 0);
    const l = limb(0.28, 0.55, 0.55, '#111', -0.75, 0, 0);
    const r = limb(0.28, 0.55, 0.55, '#111', 0.75, 0, 0);
    avatar.hat.add(band, l, r);
  } else if (hatId === 'horns') {
    const l = limb(0.28, 0.8, 0.28, '#f1c40f', -0.4, 0.35, 0);
    const r = limb(0.28, 0.8, 0.28, '#f1c40f', 0.4, 0.35, 0);
    l.rotation.z = 0.35;
    r.rotation.z = -0.35;
    avatar.hat.add(l, r);
  } else if (hatId === 'crown') {
    const base = limb(1.3, 0.28, 1.3, '#f1c40f', 0, 0.1, 0);
    const p1 = limb(0.22, 0.45, 0.22, '#f39c12', -0.45, 0.4, 0);
    const p2 = limb(0.22, 0.55, 0.22, '#f39c12', 0, 0.45, 0);
    const p3 = limb(0.22, 0.45, 0.22, '#f39c12', 0.45, 0.4, 0);
    avatar.hat.add(base, p1, p2, p3);
  } else if (hatId === 'cone') {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.7, 1.3, 8),
      mat('#e67e22'),
    );
    cone.position.y = 0.55;
    cone.castShadow = true;
    avatar.hat.add(cone);
  }
}

export function animateAvatar(avatar, dt, speed, grounded) {
  const moving = speed > 1.2;
  if (moving && grounded) avatar.walk += dt * (8 + speed * 0.15);
  else avatar.walk += dt * 2;

  const swing = moving && grounded ? Math.sin(avatar.walk) * 0.7 : Math.sin(avatar.walk) * 0.05;
  avatar.leftArm.rotation.x = swing;
  avatar.rightArm.rotation.x = -swing;
  avatar.leftLeg.rotation.x = -swing;
  avatar.rightLeg.rotation.x = swing;

  if (!grounded) {
    avatar.leftArm.rotation.x = -0.6;
    avatar.rightArm.rotation.x = -0.6;
    avatar.leftLeg.rotation.x = 0.25;
    avatar.rightLeg.rotation.x = -0.15;
  }
}

export function syncAvatar(avatar, pos, yaw) {
  avatar.root.position.set(pos.x, pos.y, pos.z);
  avatar.root.rotation.y = yaw;
}
