import * as THREE from 'three';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { BUILD_COLORS, PLACES } from './constants.js';
import { AudioBus } from './audio.js';
import { animateAvatar, applyLook, createAvatar, syncAvatar } from './avatar.js';
import { createBots, nearestItDistance, setBotPlace, updateBots } from './bots.js';
import { FollowCamera } from './camera.js';
import { Input } from './input.js';
import {
  createPlayer,
  makeBox,
  overlaps,
  playerBox,
  raycastBoxes,
  stepPlayer,
  touching,
} from './physics.js';
import {
  buildPlace,
  placeBuildBlock,
  removeBuildBlock,
  serializeBuilder,
  undoBuild,
} from './places.js';
import { hatById, loadSave, writeSave } from './storage.js';
import { UI } from './ui.js';

export class Game {
  constructor() {
    this.canvas = document.getElementById('view');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.labelRenderer = new CSS2DRenderer({ element: document.getElementById('css2d') });
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#87c4f0');
    this.scene.fog = new THREE.Fog('#87c4f0', 70, 170);

    this.camera = new THREE.PerspectiveCamera(70, 1, 0.1, 300);
    this.follow = new FollowCamera();
    this.input = new Input(this.canvas);
    this.audio = new AudioBus();
    this.save = loadSave();
    this.ui = new UI(this);

    this.hemi = new THREE.HemisphereLight('#dcefff', '#5d7a3a', 1.05);
    this.sun = new THREE.DirectionalLight('#fff4d6', 1.15);
    this.sun.position.set(40, 60, 20);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = -70;
    this.sun.shadow.camera.right = 70;
    this.sun.shadow.camera.top = 70;
    this.sun.shadow.camera.bottom = -70;
    this.scene.add(this.hemi, this.sun);

    this.player = createPlayer({ x: 0, y: 0, z: 14 });
    this.avatar = createAvatar(this.save.avatar);
    this.scene.add(this.avatar.root);
    this.playerTag = this.makeTag('Вы');
    this.avatar.root.add(this.playerTag);

    this.bots = createBots(this.scene);
    this.place = null;
    this.playing = false;
    this.buildColor = 0;
    this.speedMul = 1;
    this.boostTime = 0;
    this.portalLock = 0;
    this.shopLock = 0;
    this.raceTime = 0;
    this.obbyTime = 0;
    this.clock = new THREE.Clock();
    this.buildGhost = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.15, 1.15),
      new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.42 }),
    );
    this.buildGhost.visible = false;
    this.scene.add(this.buildGhost);
    this.resize();
    window.addEventListener('resize', () => this.resize());

    this.loadPlace('hub');
    this.ui.setCoins(this.save.coins);
    this.loop();
  }

  makeTag(name) {
    const el = document.createElement('div');
    el.className = 'nametag';
    el.textContent = name;
    const obj = new CSS2DObject(el);
    obj.position.set(0, 6.1, 0);
    return obj;
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.labelRenderer.setSize(w, h);
    this.ui.setTouch(this.input.touch || w < 820);
  }

  persist() {
    if (this.place?.id === 'builder') this.save.builder = serializeBuilder(this.place);
    writeSave(this.save);
    this.ui.setCoins(this.save.coins);
  }

  applyAvatar() {
    const parentVisible = this.avatar.root.visible;
    this.scene.remove(this.avatar.root);
    this.playerTag.element?.remove();
    this.avatar = applyLook(this.avatar, this.save.avatar);
    this.playerTag = this.makeTag('Вы');
    this.avatar.root.add(this.playerTag);
    this.avatar.root.visible = parentVisible;
    this.scene.add(this.avatar.root);
    this.persist();
  }

  wearHat(id) {
    this.save.avatar.hat = id;
    this.applyAvatar();
    this.ui.renderHats();
  }

  buyHat(id) {
    const hat = hatById(id);
    if (this.save.ownedHats.includes(id)) return this.wearHat(id);
    if (this.save.coins < hat.price) {
      this.ui.showBanner('Не хватает монет');
      return;
    }
    this.save.coins -= hat.price;
    this.save.ownedHats.push(id);
    this.wearHat(id);
    this.audio.coin();
  }

  setBuildColor(i) {
    this.buildColor = i;
    this.ui.setHotbar(BUILD_COLORS, this.buildColor, this.place?.id === 'builder');
  }

  startPlay() {
    this.audio.resume();
    this.playing = true;
    this.ui.showMenu(false);
    this.loadPlace('hub');
    this.ui.addChat('Блокмир', 'Добро пожаловать на площадь. Зайди в портал.');
  }

  toMenu() {
    this.playing = false;
    this.persist();
    this.ui.showMenu(true);
    document.exitPointerLock?.();
  }

  sendChat(name, text) {
    this.ui.addChat(name, text);
  }

  loadPlace(id) {
    if (this.place) {
      this.scene.remove(this.place.group);
      this.place.dispose();
    }
    this.place = buildPlace(id, this.save);
    this.scene.add(this.place.group);
    this.player = createPlayer(this.place.spawn);
    this.player.yaw = this.place.spawn.yaw ?? Math.PI;
    this.place.checkpoint = { ...this.place.spawn };
    this.follow.yaw = this.player.yaw + Math.PI;
    this.follow.pitch = this.place.id === 'builder' ? 0.28 : 0.38;
    this.camera.position.set(
      this.place.spawn.x + Math.sin(this.follow.yaw) * 14,
      this.place.spawn.y + 8,
      this.place.spawn.z + Math.cos(this.follow.yaw) * 14,
    );
    setBotPlace(this.bots, id);
    this.ui.setPlace(PLACES[id].name);
    this.ui.setHotbar(BUILD_COLORS, this.buildColor, id === 'builder');
    this.ui.setCrosshair(id === 'builder');
    this.buildGhost.visible = false;
    this.portalLock = 0.8;
    this.obbyTime = 0;
    this.raceTime = 0;
    this.speedMul = 1;
    this.boostTime = 0;
    if (id === 'race') {
      this.place.race.started = true;
      this.place.race.nextCp = 1;
      this.place.race.startTime = performance.now();
      this.ui.showBanner('Гонка началась! Пройди жёлтые метки и вернись на старт.');
    }
    if (id === 'obby') this.ui.showBanner('Дойди до золотого финиша. Лава возвращает на чекпоинт.');
    if (id === 'tag') {
      this.place.tag.active = true;
      this.place.tag.timeLeft = 45;
      this.place.tag.grace = 6;
      this.ui.showBanner('Догонялки: продержись 45 секунд!');
    }
    if (id === 'builder') this.ui.showBanner('Кликни по грани, чтобы поставить блок. ПКМ или Q — убрать.');
    this.audio.portal();
  }

  respawn(reason) {
    const cp = this.place.checkpoint;
    this.player.pos = { x: cp.x, y: cp.y, z: cp.z };
    this.player.vel = { x: 0, y: 0, z: 0 };
    this.audio.hurt();
    if (reason) this.ui.showBanner(reason);
  }

  addCoins(n) {
    this.save.coins += n;
    this.persist();
    this.audio.coin();
  }

  handleTriggers(dt) {
    this.portalLock = Math.max(0, this.portalLock - dt);
    this.shopLock = Math.max(0, this.shopLock - dt);
    if (this.player.pos.y < -18) this.respawn('Падение');

    for (const t of this.place.triggers) {
      if (!touching(this.player, t)) continue;
      if (t.kill) this.respawn('Лава!');
      if (t.checkpoint) {
        const pos = t.checkpointPos;
        if (!this.place.checkpoint || this.place.checkpoint.x !== pos.x || this.place.checkpoint.z !== pos.z) {
          this.place.checkpoint = { ...pos, yaw: this.player.yaw };
          this.audio.checkpoint();
          this.ui.showBanner('Чекпоинт');
        }
      }
      if (t.portal && this.portalLock <= 0) {
        if (this.place.id === 'builder') this.persist();
        this.loadPlace(t.portal);
        return;
      }
      if (t.shop && this.shopLock <= 0) {
        this.ui.showBanner('Нажми E — магазин шляп');
        this.shopLock = 2.4;
      }
      if (t.finish === 'obby') this.finishObby();
      if (t.raceCp && this.place.race && t.raceCp === this.place.race.nextCp) {
        this.place.race.nextCp += 1;
        this.audio.checkpoint();
        this.ui.showBanner(`Метка ${t.raceCp}/3`);
      }
      if (t.raceStart && this.place.race && this.place.race.nextCp > 3) this.finishRace();
      if (t.boost) {
        this.boostTime = 1.4;
        this.speedMul = 1.55;
      }
    }

    if (this.player.ground?.bounce) {
      this.player.vel.y = this.player.ground.bounce;
      this.player.grounded = false;
      this.audio.jump();
    }
  }

  finishObby() {
    if (this.place.finished) return;
    this.place.finished = true;
    const time = this.obbyTime;
    if (this.save.bestObby == null || time < this.save.bestObby) this.save.bestObby = time;
    this.addCoins(40);
    this.audio.win();
    this.ui.showBanner(`Обби пройден за ${time.toFixed(1)} с! +40 монет`);
    setTimeout(() => this.playing && this.loadPlace('hub'), 1800);
  }

  finishRace() {
    if (this.place.finished) return;
    this.place.finished = true;
    const time = (performance.now() - this.place.race.startTime) / 1000;
    if (this.save.bestRace == null || time < this.save.bestRace) this.save.bestRace = time;
    this.addCoins(30);
    this.audio.win();
    this.ui.showBanner(`Круг за ${time.toFixed(1)} с! +30 монет`);
    setTimeout(() => this.playing && this.loadPlace('hub'), 1800);
  }

  buildTarget(hit) {
    const forwardX = -Math.sin(this.follow.yaw);
    const forwardZ = -Math.cos(this.follow.yaw);
    const rightX = Math.cos(this.follow.yaw);
    const rightZ = -Math.sin(this.follow.yaw);
    let x = Math.round(this.player.pos.x + forwardX * 4 + rightX * 7);
    let y = Math.max(0, Math.round(this.player.pos.y));
    let z = Math.round(this.player.pos.z + forwardZ * 4 + rightZ * 7);
    if (hit?.box.build) {
      x = Math.round(hit.box.cx + hit.normal.x);
      y = Math.round(hit.box.cy + hit.normal.y - 0.5);
      z = Math.round(hit.box.cz + hit.normal.z);
    }
    x = Math.max(-20, Math.min(20, x));
    z = Math.max(-20, Math.min(20, z));
    y = Math.max(0, Math.min(20, y));
    const next = makeBox(x, y + 0.5, z, 1, 1, 1);
    if (overlaps(playerBox(this.player.pos), next)) {
      x = Math.max(-20, Math.min(20, Math.round(this.player.pos.x + forwardX * 5 + rightX * 8)));
      z = Math.max(-20, Math.min(20, Math.round(this.player.pos.z + forwardZ * 5 + rightZ * 8)));
    }
    return { x, y, z };
  }

  updateBuildGhost(hit) {
    const target = this.buildTarget(hit);
    if (!target || this.place.id !== 'builder') {
      this.buildGhost.visible = false;
      return;
    }
    this.buildGhost.visible = true;
    this.buildGhost.position.set(target.x, target.y + 0.5, target.z);
    this.buildGhost.material.color.set(BUILD_COLORS[this.buildColor]);
  }

  handleBuilder(input) {
    if (this.place.id !== 'builder') {
      this.buildGhost.visible = false;
      return;
    }
    const origin = this.camera.position;
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    const hit = raycastBoxes(origin, dir, this.place.colliders, 36);
    this.updateBuildGhost(hit);

    if (input.remove) {
      const target = this.buildTarget(hit);
      const key = hit?.box.build ? hit.box.key : `${target.x},${target.y},${target.z}`;
      if (removeBuildBlock(this.place, key)) {
        this.persist();
        this.audio.place();
      }
    }

    if (input.place) {
      const target = this.buildTarget(hit);
      if (!target) {
        this.ui.showBanner('Смотри на землю или блок');
        return;
      }
      if (placeBuildBlock(this.place, target.x, target.y, target.z, BUILD_COLORS[this.buildColor])) {
        this.persist();
        this.audio.place();
      } else {
        this.ui.showBanner('Сюда блок не встанет');
      }
    }

    if (input.undo) {
      undoBuild(this.place);
      this.persist();
    }
  }

  keepCameraClear() {
    const look = this.follow.look;
    const offset = this.camera.position.clone().sub(look);
    const dist = offset.length();
    if (dist < 0.2) return;
    const dir = offset.multiplyScalar(1 / dist);
    const hit = raycastBoxes(look, dir, this.place.colliders, dist);
    if (hit && hit.dist < dist) {
      this.camera.position.copy(look).addScaledVector(dir, Math.max(3.2, hit.dist - 0.6));
    }
  }

  updateTag(dt) {
    if (this.place.id !== 'tag' || !this.place.tag.active) return;
    this.place.tag.timeLeft -= dt;
    this.place.tag.grace = Math.max(0, (this.place.tag.grace || 0) - dt);
    this.ui.setPlace(`Догонялки · ${Math.ceil(this.place.tag.timeLeft)}с`);
    if (this.place.tag.grace <= 0 && nearestItDistance(this.bots, this.player.pos) < 1.9) {
      this.place.tag.active = false;
      this.audio.hurt();
      this.ui.showBanner('Тебя поймали!');
      setTimeout(() => this.playing && this.loadPlace('hub'), 1400);
      return;
    }
    if (this.place.tag.timeLeft <= 0) {
      this.place.tag.active = false;
      this.save.tagWins += 1;
      this.addCoins(25);
      this.audio.win();
      this.ui.showBanner('Ты убежал! +25 монет');
      setTimeout(() => this.playing && this.loadPlace('hub'), 1600);
    }
  }

  update(dt) {
    const input = this.input.sample();
    if (input.menu && this.playing) this.toMenu();
    if (input.chat && this.playing) this.ui.focusChat();

    const names = ['Вы', ...this.bots.map((b) => b.name)];
    this.ui.setPlayers(names, input.players);

    if (!this.playing || this.ui.modalOpen() || document.activeElement === this.ui.chatInput) {
      this.follow.update(this.camera, this.player.pos, dt);
      this.keepCameraClear();
      syncAvatar(this.avatar, this.player.pos, this.player.yaw);
      return;
    }

    if (input.look.dx || input.look.dy) this.follow.addLook(input.look.dx, input.look.dy);
    if (input.wheel) this.follow.zoom(input.wheel * 0.01);

    this.place.update(dt);
    this.boostTime = Math.max(0, this.boostTime - dt);
    if (this.boostTime <= 0) this.speedMul = 1;

    const wish = this.follow.wishFromInput(input.moveX, input.moveY);
    if (wish.x || wish.z) this.player.yaw = Math.atan2(wish.x, wish.z);

    stepPlayer(this.player, { x: wish.x, z: wish.z, jump: input.jump }, this.place.colliders, dt, {
      sprint: input.sprint,
      speedMul: this.speedMul,
      onJump: () => this.audio.jump(),
      onLand: () => this.audio.land(),
    });

    const placeBefore = this.place.id;
    this.handleTriggers(dt);
    if (this.place.id !== placeBefore) {
      syncAvatar(this.avatar, this.player.pos, this.player.yaw);
      this.follow.update(this.camera, this.player.pos, dt);
      this.keepCameraClear();
      return;
    }
    this.handleBuilder(input);
    if (input.interact && this.place.id === 'hub') {
      const shop = this.place.triggers.find((t) => t.shop);
      if (shop && touching(this.player, shop)) this.ui.openShop();
    }

    if (this.place.id === 'obby') this.obbyTime += dt;
    if (this.place.id === 'race') {
      this.raceTime = (performance.now() - this.place.race.startTime) / 1000;
      this.ui.setPlace(`Кольцо · ${this.raceTime.toFixed(1)}с`);
    }
    this.updateTag(dt);

    const speed = Math.hypot(this.player.vel.x, this.player.vel.z);
    syncAvatar(this.avatar, this.player.pos, this.player.yaw);
    animateAvatar(this.avatar, dt, speed, this.player.grounded);
    updateBots(this.bots, dt, this.place.id, this.player.pos, (name, text) => this.ui.addChat(name, text), this.place.tag);
    this.follow.update(this.camera, this.player.pos, dt);
    this.keepCameraClear();
    if (this.place.id === 'builder') {
      const dir = new THREE.Vector3();
      this.camera.getWorldDirection(dir);
      this.updateBuildGhost(raycastBoxes(this.camera.position, dir, this.place.colliders, 36));
    } else {
      this.buildGhost.visible = false;
    }
  }

  loop() {
    const dt = Math.min(0.05, this.clock.getDelta());
    this.update(dt);
    this.renderer.render(this.scene, this.camera);
    this.labelRenderer.render(this.scene, this.camera);
    requestAnimationFrame(() => this.loop());
  }
}
