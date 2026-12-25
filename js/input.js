export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.moveX = 0;
    this.moveY = 0;
    this.jumpHeld = false;
    this.jumpHeldTouch = false;
    this.jumpQueued = false;
    this.sprint = false;
    this.lookDX = 0;
    this.lookDY = 0;
    this.interactQueued = false;
    this.placeQueued = false;
    this.removeQueued = false;
    this.undoQueued = false;
    this.chatQueued = false;
    this.menuQueued = false;
    this.playersHeld = false;
    this.pointerLocked = false;
    this.rightLook = false;
    this.touch = false;
    this.joy = { active: false, id: null, x: 0, y: 0, ox: 0, oy: 0 };
    this.lookTouch = { active: false, id: null, x: 0, y: 0 };

    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onMouseMove = this.onMouseMove.bind(this);
    this.onMouseDown = this.onMouseDown.bind(this);
    this.onMouseUp = this.onMouseUp.bind(this);
    this.onWheel = this.onWheel.bind(this);
    this.onTouchStart = this.onTouchStart.bind(this);
    this.onTouchMove = this.onTouchMove.bind(this);
    this.onTouchEnd = this.onTouchEnd.bind(this);

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    canvas.addEventListener('wheel', this.onWheel, { passive: true });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('touchstart', this.onTouchStart, { passive: false });
    window.addEventListener('touchmove', this.onTouchMove, { passive: false });
    window.addEventListener('touchend', this.onTouchEnd);
    window.addEventListener('touchcancel', this.onTouchEnd);
    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === canvas;
    });
  }

  onKeyDown(e) {
    if (e.repeat) {
      this.keys.add(e.code);
      return;
    }
    this.keys.add(e.code);
    if (e.code === 'Space') {
      this.jumpQueued = true;
      e.preventDefault();
    }
    if (e.code === 'KeyE') this.interactQueued = true;
    if (e.code === 'KeyQ') this.removeQueued = true;
    if (e.code === 'KeyZ') this.undoQueued = true;
    if (e.code === 'Enter' || e.code === 'Slash') this.chatQueued = true;
    if (e.code === 'Escape') this.menuQueued = true;
    if (e.code === 'Tab') {
      this.playersHeld = true;
      e.preventDefault();
    }
  }

  onKeyUp(e) {
    this.keys.delete(e.code);
    if (e.code === 'Tab') this.playersHeld = false;
  }

  onMouseMove(e) {
    if (this.pointerLocked || this.rightLook) {
      this.lookDX += e.movementX;
      this.lookDY += e.movementY;
    }
  }

  onMouseDown(e) {
    if (e.button === 0) {
      this.placeQueued = true;
    }
    if (e.button === 2) {
      this.rightLook = true;
      this.removeQueued = true;
    }
  }

  onMouseUp(e) {
    if (e.button === 2) this.rightLook = false;
  }

  onWheel(e) {
    this.wheel = (this.wheel || 0) + e.deltaY;
  }

  onTouchStart(e) {
    this.touch = true;
    for (const t of e.changedTouches) {
      const el = document.elementFromPoint(t.clientX, t.clientY);
      if (el && el.closest('button, input, .panel, .modal, .topbar')) continue;
      if (t.clientX < window.innerWidth * 0.42 && !this.joy.active) {
        this.joy = { active: true, id: t.identifier, x: 0, y: 0, ox: t.clientX, oy: t.clientY };
      } else if (!this.lookTouch.active) {
        this.lookTouch = { active: true, id: t.identifier, x: t.clientX, y: t.clientY };
      }
    }
  }

  onTouchMove(e) {
    for (const t of e.changedTouches) {
      if (this.joy.active && t.identifier === this.joy.id) {
        const dx = t.clientX - this.joy.ox;
        const dy = t.clientY - this.joy.oy;
        const max = 56;
        const len = Math.hypot(dx, dy) || 1;
        const scale = Math.min(1, max / len);
        this.joy.x = (dx * scale) / max;
        this.joy.y = (dy * scale) / max;
        e.preventDefault();
      } else if (this.lookTouch.active && t.identifier === this.lookTouch.id) {
        this.lookDX += t.clientX - this.lookTouch.x;
        this.lookDY += t.clientY - this.lookTouch.y;
        this.lookTouch.x = t.clientX;
        this.lookTouch.y = t.clientY;
        e.preventDefault();
      }
    }
  }

  onTouchEnd(e) {
    for (const t of e.changedTouches) {
      if (this.joy.active && t.identifier === this.joy.id) {
        this.joy = { active: false, id: null, x: 0, y: 0, ox: 0, oy: 0 };
      }
      if (this.lookTouch.active && t.identifier === this.lookTouch.id) {
        this.lookTouch.active = false;
      }
    }
  }

  sample() {
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    if (this.joy.active) {
      x = this.joy.x;
      y = this.joy.y;
    }
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    this.moveX = x;
    this.moveY = y;
    this.jumpHeld = this.keys.has('Space') || this.jumpHeldTouch;
    this.sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const jump = this.jumpQueued || this.jumpHeldTouch;
    this.jumpQueued = false;
    const look = { dx: this.lookDX, dy: this.lookDY };
    this.lookDX = 0;
    this.lookDY = 0;
    const wheel = this.wheel || 0;
    this.wheel = 0;
    const out = {
      moveX: this.moveX,
      moveY: this.moveY,
      jump,
      jumpHeld: this.jumpHeld,
      sprint: this.sprint,
      look,
      wheel,
      interact: this.interactQueued,
      place: this.placeQueued,
      remove: this.removeQueued,
      undo: this.undoQueued,
      chat: this.chatQueued,
      menu: this.menuQueued,
      players: this.playersHeld,
    };
    this.interactQueued = false;
    this.placeQueued = false;
    this.removeQueued = false;
    this.undoQueued = false;
    this.chatQueued = false;
    this.menuQueued = false;
    return out;
  }
}
