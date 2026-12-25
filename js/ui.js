import { CLOTH_COLORS, HATS, SKIN_COLORS } from './constants.js';
import { hatById } from './storage.js';

export class UI {
  constructor(game) {
    this.game = game;
    this.menu = document.getElementById('menu');
    this.hud = document.getElementById('hud');
    this.banner = document.getElementById('banner');
    this.chatLog = document.getElementById('chat-log');
    this.chatForm = document.getElementById('chat-form');
    this.chatInput = document.getElementById('chat-input');
    this.placeName = document.getElementById('place-name');
    this.coinCount = document.getElementById('coin-count');
    this.playerList = document.getElementById('player-list');
    this.hotbar = document.getElementById('hotbar');
    this.crosshair = document.getElementById('crosshair');
    this.touch = document.getElementById('touch');
    this.avatarModal = document.getElementById('modal-avatar');
    this.shopModal = document.getElementById('modal-shop');
    this.bannerTimer = 0;

    document.getElementById('btn-play').onclick = () => game.startPlay();
    document.getElementById('btn-avatar').onclick = () => this.openAvatar();
    document.getElementById('btn-look').onclick = () => this.openAvatar();
    document.getElementById('btn-shop').onclick = () => this.openShop();
    document.getElementById('btn-menu').onclick = () => game.toMenu();
    document.getElementById('avatar-done').onclick = () => this.closeAvatar();
    document.getElementById('shop-done').onclick = () => this.closeShop();

    this.chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = this.chatInput.value.trim();
      if (text) game.sendChat('Вы', text);
      this.chatInput.value = '';
      this.chatInput.blur();
    });

    const jump = document.getElementById('btn-jump');
    jump.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      game.input.jumpQueued = true;
      game.input.jumpHeldTouch = true;
    });
    jump.addEventListener('pointerup', () => { game.input.jumpHeldTouch = false; });
    jump.addEventListener('pointercancel', () => { game.input.jumpHeldTouch = false; });

    document.getElementById('btn-use').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      game.input.interactQueued = true;
      game.input.placeQueued = true;
    });

    this.fillSwatches();
    this.renderHats();
  }

  fillSwatches() {
    this.makeSwatches('skin-swatches', SKIN_COLORS, 'skin');
    this.makeSwatches('shirt-swatches', CLOTH_COLORS, 'shirt');
    this.makeSwatches('pants-swatches', CLOTH_COLORS, 'pants');
  }

  makeSwatches(id, colors, key) {
    const root = document.getElementById(id);
    root.innerHTML = '';
    colors.forEach((color) => {
      const btn = document.createElement('button');
      btn.style.background = color;
      btn.dataset.color = color;
      btn.onclick = () => {
        this.game.save.avatar[key] = color;
        this.game.applyAvatar();
        this.refreshSwatches();
      };
      root.appendChild(btn);
    });
  }

  refreshSwatches() {
    const avatar = this.game.save.avatar;
    for (const [id, key] of [['skin-swatches', 'skin'], ['shirt-swatches', 'shirt'], ['pants-swatches', 'pants']]) {
      document.querySelectorAll(`#${id} button`).forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.color === avatar[key]);
      });
    }
  }

  renderHats() {
    const list = document.getElementById('hat-list');
    const save = this.game.save;
    document.getElementById('shop-coins').textContent = `Монеты: ${save.coins}`;
    list.innerHTML = '';
    HATS.forEach((hat) => {
      const owned = save.ownedHats.includes(hat.id);
      const row = document.createElement('div');
      row.className = 'hat-row';
      row.innerHTML = `<span>${hat.name}${owned ? '' : ` — ${hat.price}`}</span>`;
      const btn = document.createElement('button');
      if (save.avatar.hat === hat.id) {
        btn.textContent = 'Надето';
        btn.disabled = true;
      } else if (owned) {
        btn.textContent = 'Надеть';
        btn.onclick = () => this.game.wearHat(hat.id);
      } else {
        btn.textContent = 'Купить';
        btn.onclick = () => this.game.buyHat(hat.id);
      }
      row.appendChild(btn);
      list.appendChild(row);
    });
  }

  showMenu(show) {
    this.menu.classList.toggle('hidden', !show);
    this.hud.classList.toggle('hidden', show);
  }

  setPlace(name) {
    this.placeName.textContent = name;
  }

  setCoins(n) {
    this.coinCount.textContent = `${n} монет`;
  }

  showBanner(text, ms = 2200) {
    this.banner.textContent = text;
    this.banner.classList.add('show');
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => this.banner.classList.remove('show'), ms);
  }

  addChat(name, text) {
    const line = document.createElement('div');
    line.className = 'chat-line';
    line.textContent = `${name}: ${text}`;
    this.chatLog.appendChild(line);
    this.chatLog.scrollTop = this.chatLog.scrollHeight;
    while (this.chatLog.children.length > 40) this.chatLog.firstChild.remove();
  }

  setPlayers(names, show) {
    this.playerList.classList.toggle('show', show);
    this.playerList.innerHTML = names.map((n) => `<div>${n}</div>`).join('');
  }

  setCrosshair(show) {
    this.crosshair.classList.toggle('hidden', !show);
  }

  setHotbar(colors, active, show) {
    this.hotbar.classList.toggle('show', show);
    if (!show) return;
    this.hotbar.innerHTML = '';
    colors.forEach((color, i) => {
      const el = document.createElement('button');
      el.className = `swatch${i === active ? ' active' : ''}`;
      el.style.background = color;
      el.onclick = () => this.game.setBuildColor(i);
      this.hotbar.appendChild(el);
    });
  }

  setTouch(show) {
    this.touch.classList.toggle('show', show);
  }

  openAvatar() {
    this.refreshSwatches();
    this.avatarModal.classList.remove('hidden');
    document.exitPointerLock?.();
  }

  closeAvatar() {
    this.avatarModal.classList.add('hidden');
    this.game.persist();
  }

  openShop() {
    this.renderHats();
    this.shopModal.classList.remove('hidden');
    document.exitPointerLock?.();
  }

  closeShop() {
    this.shopModal.classList.add('hidden');
  }

  modalOpen() {
    return !this.avatarModal.classList.contains('hidden')
      || !this.shopModal.classList.contains('hidden')
      || !this.menu.classList.contains('hidden');
  }

  focusChat() {
    this.chatInput.focus();
    document.exitPointerLock?.();
  }
}

export { hatById };
