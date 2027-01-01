import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

const FIXED_DT = 1 / 60;
const MAX_STEPS = 4;
const MAX_BODIES = 90;
const ARENA = 16;
const WALL_HEIGHT = 3.6;
const PALETTE = ['#e2a14a', '#6ec8c0', '#d97862', '#7ea0e0', '#c9d36a', '#d48ad4', '#f0c9a0'];

const SHAPES = {
  sphere: { radius: 0.46 },
  box: { hx: 0.42, hy: 0.42, hz: 0.42 },
  cylinder: { halfHeight: 0.48, radius: 0.38 },
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function shapeHalfHeight(kind) {
  if (kind === 'sphere') return SHAPES.sphere.radius;
  if (kind === 'box') return SHAPES.box.hy;
  return SHAPES.cylinder.halfHeight;
}

export async function startSandbox(canvas, hooks = {}) {
  await RAPIER.init();

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#151922');
  scene.fog = new THREE.Fog('#151922', 28, 52);

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 120);
  const orbit = {
    target: new THREE.Vector3(0, 1.1, 0),
    radius: 17,
    theta: 0.72,
    phi: 1.08,
  };

  const hemi = new THREE.HemisphereLight('#d9e6ff', '#3a2a1c', 0.85);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff1d6', 1.55);
  sun.position.set(8, 16, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 40;
  sun.shadow.camera.left = -18;
  sun.shadow.camera.right = 18;
  sun.shadow.camera.top = 18;
  sun.shadow.camera.bottom = -18;
  scene.add(sun);
  scene.add(new THREE.AmbientLight('#8ea0b8', 0.18));

  const floorMat = new THREE.MeshStandardMaterial({
    color: '#2a313c',
    roughness: 0.92,
    metalness: 0.04,
  });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(ARENA * 2, 0.5, ARENA * 2), floorMat);
  floor.position.y = -0.25;
  floor.receiveShadow = true;
  scene.add(floor);

  const grid = new THREE.GridHelper(ARENA * 2, 32, '#6d6254', '#3a414c');
  grid.position.y = 0.01;
  scene.add(grid);

  const curbMat = new THREE.MeshStandardMaterial({
    color: '#8d7354',
    roughness: 0.72,
    metalness: 0.06,
  });
  const curbHeight = 0.62;
  const curbX = new THREE.BoxGeometry(0.55, curbHeight, ARENA * 2 + 0.55);
  const curbZ = new THREE.BoxGeometry(ARENA * 2 + 0.55, curbHeight, 0.55);
  const curbs = [
    [curbX, ARENA + 0.28, 0],
    [curbX, -ARENA - 0.28, 0],
    [curbZ, 0, ARENA + 0.28],
    [curbZ, 0, -ARENA - 0.28],
  ];
  for (const [geo, x, z] of curbs) {
    const mesh = new THREE.Mesh(geo, curbMat);
    mesh.position.set(x, curbHeight / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  const glassMat = new THREE.MeshStandardMaterial({
    color: '#c9d7e6',
    roughness: 0.18,
    metalness: 0.04,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const glassX = new THREE.BoxGeometry(0.12, WALL_HEIGHT, ARENA * 2);
  const glassZ = new THREE.BoxGeometry(ARENA * 2, WALL_HEIGHT, 0.12);
  const glasses = [
    [glassX, ARENA, 0],
    [glassX, -ARENA, 0],
    [glassZ, 0, ARENA],
    [glassZ, 0, -ARENA],
  ];
  for (const [geo, x, z] of glasses) {
    const mesh = new THREE.Mesh(geo, glassMat);
    mesh.position.set(x, WALL_HEIGHT / 2, z);
    scene.add(mesh);
  }

  const world = new RAPIER.World({ x: 0, y: -9.8, z: 0 });
  world.timestep = FIXED_DT;
  world.numSolverIterations = 10;

  const staticBodies = [];
  function addStaticBox(hx, hy, hz, x, y, z) {
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z));
    const collider = world.createCollider(
      RAPIER.ColliderDesc.cuboid(hx, hy, hz)
        .setFriction(0.85)
        .setRestitution(0.35)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max),
      body,
    );
    staticBodies.push({ body, collider });
    return collider;
  }

  addStaticBox(ARENA, 0.25, ARENA, 0, -0.25, 0);
  addStaticBox(0.2, WALL_HEIGHT / 2, ARENA + 0.2, ARENA + 0.2, WALL_HEIGHT / 2, 0);
  addStaticBox(0.2, WALL_HEIGHT / 2, ARENA + 0.2, -ARENA - 0.2, WALL_HEIGHT / 2, 0);
  addStaticBox(ARENA + 0.2, WALL_HEIGHT / 2, 0.2, 0, WALL_HEIGHT / 2, ARENA + 0.2);
  addStaticBox(ARENA + 0.2, WALL_HEIGHT / 2, 0.2, 0, WALL_HEIGHT / 2, -ARENA - 0.2);

  const bodies = [];
  let colorIndex = 0;
  let gravity = 9.8;
  let restitution = 0.35;
  let tool = 'sphere';
  let lastStats = -1;

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const tmpVec = new THREE.Vector3();
  const tmpVec2 = new THREE.Vector3();
  const dragPlane = new THREE.Plane();
  const aimLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    new THREE.LineBasicMaterial({ color: '#ffe0a8' }),
  );
  aimLine.visible = false;
  scene.add(aimLine);

  const marker = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.4, 28),
    new THREE.MeshBasicMaterial({ color: '#e2a14a', side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
  );
  marker.rotation.x = -Math.PI / 2;
  marker.visible = false;
  scene.add(marker);

  const gesture = {
    active: false,
    pointerId: null,
    mode: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    moved: false,
    body: null,
    grabOffset: new THREE.Vector3(),
    grabDistance: 0,
    throwVel: new THREE.Vector3(),
    samples: [],
  };

  const cameraGesture = {
    active: false,
    pointerId: null,
    lastX: 0,
    lastY: 0,
    pinch: 0,
  };

  function updateCamera() {
    const { radius, theta, phi, target } = orbit;
    camera.position.set(
      target.x + radius * Math.sin(phi) * Math.sin(theta),
      target.y + radius * Math.cos(phi),
      target.z + radius * Math.sin(phi) * Math.cos(theta),
    );
    camera.lookAt(target);
  }

  function setPointerNdc(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
  }

  function castScene(maxToi = 80) {
    const ray = new RAPIER.Ray(
      { x: raycaster.ray.origin.x, y: raycaster.ray.origin.y, z: raycaster.ray.origin.z },
      { x: raycaster.ray.direction.x, y: raycaster.ray.direction.y, z: raycaster.ray.direction.z },
    );
    return world.castRay(ray, maxToi, true);
  }

  function hitPoint(hit) {
    const origin = raycaster.ray.origin;
    const dir = raycaster.ray.direction;
    return new THREE.Vector3(
      origin.x + dir.x * hit.timeOfImpact,
      origin.y + dir.y * hit.timeOfImpact,
      origin.z + dir.z * hit.timeOfImpact,
    );
  }

  function makeMesh(kind, color) {
    let geometry;
    if (kind === 'sphere') geometry = new THREE.SphereGeometry(SHAPES.sphere.radius, 28, 20);
    else if (kind === 'box') geometry = new THREE.BoxGeometry(SHAPES.box.hx * 2, SHAPES.box.hy * 2, SHAPES.box.hz * 2);
    else geometry = new THREE.CylinderGeometry(SHAPES.cylinder.radius, SHAPES.cylinder.radius, SHAPES.cylinder.halfHeight * 2, 28);
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.42,
      metalness: 0.12,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }

  function makeCollider(kind) {
    let desc;
    if (kind === 'sphere') desc = RAPIER.ColliderDesc.ball(SHAPES.sphere.radius);
    else if (kind === 'box') desc = RAPIER.ColliderDesc.cuboid(SHAPES.box.hx, SHAPES.box.hy, SHAPES.box.hz);
    else desc = RAPIER.ColliderDesc.cylinder(SHAPES.cylinder.halfHeight, SHAPES.cylinder.radius);
    return desc
      .setDensity(1.1)
      .setFriction(0.78)
      .setRestitution(restitution)
      .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max);
  }

  function syncEntry(entry) {
    const t = entry.body.translation();
    const r = entry.body.rotation();
    entry.mesh.position.set(t.x, t.y, t.z);
    entry.mesh.quaternion.set(r.x, r.y, r.z, r.w);
  }

  function spawnShape(kind, position, velocity = null, spin = null) {
    if (bodies.length >= MAX_BODIES) return null;
    const color = PALETTE[colorIndex % PALETTE.length];
    colorIndex += 1;
    const desc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(position.x, position.y, position.z)
      .setLinearDamping(0.06)
      .setAngularDamping(0.28)
      .setCcdEnabled(true)
      .setCanSleep(true);
    if (velocity) desc.setLinvel(velocity.x, velocity.y, velocity.z);
    if (spin) desc.setAngvel(spin);
    const body = world.createRigidBody(desc);
    const collider = world.createCollider(makeCollider(kind), body);
    const mesh = makeMesh(kind, color);
    const entry = { kind, body, collider, mesh };
    bodies.push(entry);
    syncEntry(entry);
    return entry;
  }

  function removeEntry(entry) {
    scene.remove(entry.mesh);
    entry.mesh.geometry.dispose();
    entry.mesh.material.dispose();
    world.removeRigidBody(entry.body);
  }

  function clearWorld() {
    endDrag(false);
    for (const entry of bodies) removeEntry(entry);
    bodies.length = 0;
    marker.visible = false;
    aimLine.visible = false;
  }

  function wakeAll() {
    for (const entry of bodies) entry.body.wakeUp();
  }

  function applyRestitution(value) {
    restitution = value;
    for (const entry of bodies) entry.collider.setRestitution(value);
    for (const item of staticBodies) item.collider.setRestitution(value);
    wakeAll();
  }

  function applyGravity(value) {
    gravity = value;
    world.gravity = { x: 0, y: -value, z: 0 };
    wakeAll();
  }

  function findEntry(body) {
    return bodies.find((entry) => entry.body.handle === body.handle) || null;
  }

  function dropPoint(clientX, clientY, kind) {
    setPointerNdc(clientX, clientY);
    const hit = castScene();
    const half = shapeHalfHeight(kind);
    if (hit) {
      const point = hitPoint(hit);
      point.y += half + 1.15;
      point.x = clamp(point.x, -ARENA + 1, ARENA - 1);
      point.z = clamp(point.z, -ARENA + 1, ARENA - 1);
      return point;
    }
    const fallback = raycaster.ray.origin.clone().add(raycaster.ray.direction.clone().multiplyScalar(12));
    fallback.y = Math.max(fallback.y, half + 2);
    return fallback;
  }

  function throwOrigin() {
    camera.getWorldDirection(tmpVec);
    const origin = camera.position.clone().add(tmpVec.multiplyScalar(3.2));
    origin.y = clamp(origin.y, 1.6, 7.5);
    origin.x = clamp(origin.x, -ARENA + 1.2, ARENA - 1.2);
    origin.z = clamp(origin.z, -ARENA + 1.2, ARENA - 1.2);
    return origin;
  }

  function throwVelocity(dx, dy) {
    camera.getWorldDirection(tmpVec);
    const right = tmpVec2.crossVectors(tmpVec, camera.up).normalize();
    const up = new THREE.Vector3().crossVectors(right, tmpVec).normalize();
    const power = clamp(Math.hypot(dx, dy) / 18, 4, 22);
    const vel = new THREE.Vector3()
      .addScaledVector(right, dx * 0.045)
      .addScaledVector(up, -dy * 0.045)
      .addScaledVector(tmpVec, power);
    if (vel.length() > 26) vel.setLength(26);
    return vel;
  }

  function updateAim(clientX, clientY) {
    const dx = clientX - gesture.startX;
    const dy = clientY - gesture.startY;
    const origin = throwOrigin();
    const vel = throwVelocity(dx, dy);
    const end = origin.clone().add(vel.clone().multiplyScalar(0.18));
    aimLine.geometry.setFromPoints([origin, end]);
    aimLine.visible = true;
  }

  function beginDrag(entry, clientX, clientY, point) {
    gesture.mode = 'drag';
    gesture.body = entry;
    const t = entry.body.translation();
    gesture.grabOffset.set(t.x - point.x, t.y - point.y, t.z - point.z);
    gesture.grabDistance = camera.position.distanceTo(point);
    entry.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true);
    entry.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    entry.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    camera.getWorldDirection(tmpVec);
    dragPlane.setFromNormalAndCoplanarPoint(tmpVec, point);
    gesture.samples = [{ x: clientX, y: clientY, t: performance.now(), point: point.clone() }];
    canvas.style.cursor = 'grabbing';
  }

  function dragTarget(clientX, clientY) {
    setPointerNdc(clientX, clientY);
    const point = new THREE.Vector3();
    if (!raycaster.ray.intersectPlane(dragPlane, point)) {
      point.copy(raycaster.ray.origin).add(raycaster.ray.direction.clone().multiplyScalar(gesture.grabDistance));
    }
    point.add(gesture.grabOffset);
    const half = shapeHalfHeight(gesture.body.kind);
    point.x = clamp(point.x, -ARENA + 0.6, ARENA - 0.6);
    point.z = clamp(point.z, -ARENA + 0.6, ARENA - 0.6);
    point.y = clamp(point.y, half + 0.02, 7.2);
    return point;
  }

  function applyDrag() {
    if (gesture.mode !== 'drag' || !gesture.body) return;
    const target = dragTarget(gesture.lastX, gesture.lastY);
    gesture.body.body.setNextKinematicTranslation({ x: target.x, y: target.y, z: target.z });
  }

  function sampleDrag(clientX, clientY) {
    const point = dragTarget(clientX, clientY);
    const now = performance.now();
    gesture.samples.push({ x: clientX, y: clientY, t: now, point });
    if (gesture.samples.length > 6) gesture.samples.shift();
  }

  function releaseVelocity() {
    const samples = gesture.samples;
    if (samples.length < 2) return { x: 0, y: 0, z: 0 };
    const first = samples[0];
    const last = samples[samples.length - 1];
    const dt = Math.max(0.016, (last.t - first.t) / 1000);
    const vel = last.point.clone().sub(first.point).multiplyScalar(1 / dt);
    if (vel.length() > 22) vel.setLength(22);
    return { x: vel.x, y: vel.y, z: vel.z };
  }

  function endDrag(applyThrow) {
    if (gesture.mode !== 'drag' || !gesture.body) return;
    const entry = gesture.body;
    const vel = applyThrow ? releaseVelocity() : { x: 0, y: 0, z: 0 };
    entry.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
    entry.body.setLinvel(vel, true);
    entry.body.wakeUp();
    gesture.body = null;
    gesture.mode = null;
    canvas.style.cursor = tool === 'drag' ? 'grab' : 'crosshair';
  }

  function updateMarker(clientX, clientY) {
    if (tool === 'drag' || gesture.active) {
      marker.visible = false;
      return;
    }
    setPointerNdc(clientX, clientY);
    const hit = castScene();
    if (!hit) {
      marker.visible = false;
      return;
    }
    const point = hitPoint(hit);
    marker.position.set(point.x, Math.max(0.03, point.y + 0.03), point.z);
    marker.visible = true;
  }

  function onPointerDown(event) {
    if (event.target.closest?.('#toolbar')) return;
    if (event.button === 2 || event.button === 1) {
      cameraGesture.active = true;
      cameraGesture.pointerId = event.pointerId;
      cameraGesture.lastX = event.clientX;
      cameraGesture.lastY = event.clientY;
      canvas.setPointerCapture(event.pointerId);
      return;
    }
    if (event.button !== 0) return;
    if (gesture.active) return;

    gesture.active = true;
    gesture.pointerId = event.pointerId;
    gesture.startX = event.clientX;
    gesture.startY = event.clientY;
    gesture.lastX = event.clientX;
    gesture.lastY = event.clientY;
    gesture.lastTime = performance.now();
    gesture.moved = false;
    gesture.mode = 'pending';
    canvas.setPointerCapture(event.pointerId);

    setPointerNdc(event.clientX, event.clientY);
    const hit = castScene();
    const body = hit?.collider.parent();
    if (body && (body.isDynamic() || body.bodyType() === RAPIER.RigidBodyType.KinematicPositionBased)) {
      const entry = findEntry(body);
      if (entry) {
        beginDrag(entry, event.clientX, event.clientY, hitPoint(hit));
        return;
      }
    }
    if (tool === 'drag') gesture.mode = 'idle';
  }

  function onPointerMove(event) {
    if (cameraGesture.active && event.pointerId === cameraGesture.pointerId) {
      const dx = event.clientX - cameraGesture.lastX;
      const dy = event.clientY - cameraGesture.lastY;
      cameraGesture.lastX = event.clientX;
      cameraGesture.lastY = event.clientY;
      orbit.theta -= dx * 0.005;
      orbit.phi = clamp(orbit.phi - dy * 0.005, 0.22, 1.42);
      updateCamera();
      return;
    }

    if (!gesture.active || event.pointerId !== gesture.pointerId) {
      updateMarker(event.clientX, event.clientY);
      return;
    }

    gesture.lastX = event.clientX;
    gesture.lastY = event.clientY;
    const dist = Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY);
    if (dist > 8) gesture.moved = true;

    if (gesture.mode === 'drag') {
      sampleDrag(event.clientX, event.clientY);
      return;
    }
    if (tool !== 'drag' && gesture.moved) {
      gesture.mode = 'aim';
      updateAim(event.clientX, event.clientY);
    }
  }

  function onPointerUp(event) {
    if (cameraGesture.active && event.pointerId === cameraGesture.pointerId) {
      cameraGesture.active = false;
      cameraGesture.pointerId = null;
      return;
    }
    if (!gesture.active || event.pointerId !== gesture.pointerId) return;

    if (gesture.mode === 'drag') {
      endDrag(true);
    } else if (gesture.mode === 'aim' && tool !== 'drag') {
      const vel = throwVelocity(event.clientX - gesture.startX, event.clientY - gesture.startY);
      const spin = { x: vel.z * 0.15, y: 0.4, z: -vel.x * 0.15 };
      spawnShape(tool, throwOrigin(), vel, spin);
    } else if (gesture.mode === 'pending' && tool !== 'drag') {
      spawnShape(tool, dropPoint(event.clientX, event.clientY, tool));
    }

    gesture.active = false;
    gesture.pointerId = null;
    gesture.mode = null;
    aimLine.visible = false;
    marker.visible = false;
  }

  function onWheel(event) {
    event.preventDefault();
    orbit.radius = clamp(orbit.radius + event.deltaY * 0.012, 7, 30);
    updateCamera();
  }

  function onTouchCamera(event) {
    if (event.touches.length !== 2) {
      cameraGesture.pinch = 0;
      return;
    }
    event.preventDefault();
    if (gesture.active) {
      endDrag(false);
      gesture.active = false;
      gesture.mode = null;
      aimLine.visible = false;
    }
    const a = event.touches[0];
    const b = event.touches[1];
    const midX = (a.clientX + b.clientX) / 2;
    const midY = (a.clientY + b.clientY) / 2;
    const pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    if (cameraGesture.pinch) {
      orbit.theta -= (midX - cameraGesture.lastX) * 0.005;
      orbit.phi = clamp(orbit.phi - (midY - cameraGesture.lastY) * 0.005, 0.22, 1.42);
      orbit.radius = clamp(orbit.radius * (cameraGesture.pinch / pinch), 7, 30);
      updateCamera();
    }
    cameraGesture.lastX = midX;
    cameraGesture.lastY = midY;
    cameraGesture.pinch = pinch;
  }

  function setTool(next) {
    tool = next;
    document.querySelectorAll('[data-tool]').forEach((button) => {
      const active = button.dataset.tool === next;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    canvas.style.cursor = next === 'drag' ? 'grab' : 'crosshair';
    const hint = document.getElementById('hint');
    hint.textContent =
      next === 'drag'
        ? 'Зажмите тело и перетащите его. Резкий жест в конце бросает фигуру. Правая кнопка или два пальца — камера.'
        : 'Клик — создать фигуру. Потяните по пустому месту — бросить. Клик по телу — перетащить. Правая кнопка или два пальца — камера.';
  }

  function seedScene() {
    const cube = 0.84;
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 3 - row; col += 1) {
        spawnShape('box', {
          x: (col - (2 - row) / 2) * cube,
          y: 0.42 + row * cube,
          z: 0,
        });
      }
    }
    spawnShape('cylinder', { x: -2.4, y: 0.48, z: 1.4 });
    spawnShape('cylinder', { x: -2.4, y: 1.46, z: 1.4 });
    spawnShape('sphere', { x: 2.3, y: 0.46, z: 1.1 });
    spawnShape('sphere', { x: 3.5, y: 0.46, z: -0.4 });
  }

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function publishStats() {
    if (bodies.length === lastStats) return;
    lastStats = bodies.length;
    hooks.onStats?.({ bodies: bodies.length, gravity, restitution, tool });
  }

  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    acc += dt;
    let steps = 0;
    while (acc >= FIXED_DT && steps < MAX_STEPS) {
      applyDrag();
      world.step();
      acc -= FIXED_DT;
      steps += 1;
    }
    if (steps === MAX_STEPS) acc = 0;
    for (const entry of bodies) syncEntry(entry);
    renderer.render(scene, camera);
    publishStats();
    requestAnimationFrame(frame);
  }

  document.querySelectorAll('[data-tool]').forEach((button) => {
    button.addEventListener('click', () => setTool(button.dataset.tool));
  });
  document.getElementById('clear-btn').addEventListener('click', () => {
    clearWorld();
    publishStats();
  });
  const gravityInput = document.getElementById('gravity');
  const bounceInput = document.getElementById('bounce');
  gravityInput.addEventListener('input', () => {
    const value = Number(gravityInput.value);
    document.getElementById('gravity-value').textContent = value.toFixed(1);
    applyGravity(value);
  });
  bounceInput.addEventListener('input', () => {
    const value = Number(bounceInput.value);
    document.getElementById('bounce-value').textContent = value.toFixed(2);
    applyRestitution(value);
  });

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('touchstart', onTouchCamera, { passive: false });
  canvas.addEventListener('touchmove', onTouchCamera, { passive: false });
  canvas.addEventListener('touchend', () => {
    cameraGesture.pinch = 0;
  });
  window.addEventListener('resize', resize);
  window.addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLInputElement) return;
    if (event.code === 'Digit1') setTool('sphere');
    if (event.code === 'Digit2') setTool('box');
    if (event.code === 'Digit3') setTool('cylinder');
    if (event.code === 'Digit4') setTool('drag');
    if (event.code === 'KeyC') {
      clearWorld();
      publishStats();
    }
  });

  updateCamera();
  seedScene();
  for (let i = 0; i < 90; i += 1) world.step();
  for (const entry of bodies) syncEntry(entry);
  publishStats();
  hooks.onReady?.();
  requestAnimationFrame(frame);

  const api = {
    spawn: spawnShape,
    clear: clearWorld,
    setGravity: (value) => {
      gravityInput.value = String(value);
      document.getElementById('gravity-value').textContent = Number(value).toFixed(1);
      applyGravity(Number(value));
    },
    setRestitution: (value) => {
      bounceInput.value = String(value);
      document.getElementById('bounce-value').textContent = Number(value).toFixed(2);
      applyRestitution(Number(value));
    },
    setTool,
    getState() {
      return {
        bodies: bodies.length,
        gravity,
        restitution,
        tool,
        items: bodies.map((entry) => {
          const t = entry.body.translation();
          const v = entry.body.linvel();
          return {
            kind: entry.kind,
            x: t.x,
            y: t.y,
            z: t.z,
            vx: v.x,
            vy: v.y,
            vz: v.z,
            sleeping: entry.body.isSleeping(),
          };
        }),
      };
    },
    step(count = 1) {
      for (let i = 0; i < count; i += 1) world.step();
      for (const entry of bodies) syncEntry(entry);
    },
  };
  window.__sandbox = api;
  return api;
}
