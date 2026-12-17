import { initialLatch, reducePointer, wantsAttack, type AimLatch } from './aim-input.ts';

export interface RawInput {
  moveX: number;
  moveZ: number;
  aimX: number;
  aimZ: number;
  aimActive: boolean;
  attack: boolean;
  heavyPressed: boolean;
  dashPressed: boolean;
  abilityPressed: boolean;
  aspectSlot: number;
  pointerX: number;
  pointerY: number;
  pointerActive: boolean;
  mouseAim: boolean;
}

interface Hooks {
  onPause: () => void;
  onDigit: (index: number) => void;
  onMute: () => void;
}

export class InputController {
  touchMode: boolean;
  private keys = new Set<string>();
  private stickX = 0;
  private stickZ = 0;
  private padX = 0;
  private padZ = 0;
  private aimX = 0;
  private aimZ = 0;
  private touchAim = false;
  private padAim = false;
  private padAimX = 0;
  private padAimZ = 0;
  private touchAttack = false;
  private padAttack = false;
  private dashLatch = false;
  private heavyLatch = false;
  private abilityLatch = false;
  private aspectLatch = -1;
  private pointerX = 0;
  private pointerY = 0;
  private latch: AimLatch = initialLatch();
  private gpPrev: boolean[] = [];

  constructor(private hooks: Hooks) {
    this.touchMode = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 860;
    window.addEventListener('resize', () => {
      this.touchMode = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 860;
    });
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    window.addEventListener('blur', () => this.blur());
    window.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    window.addEventListener('pointerup', (e) => this.onPointerUp(e));
    window.addEventListener('pointercancel', (e) => {
      this.latch = reducePointer(this.latch, { type: 'cancel', pointerType: e.pointerType, button: e.button });
    });
    window.addEventListener('pointermove', (e) => this.onPointerMove(e));
    window.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  bindTouch(root: ParentNode) {
    const move = root.querySelector<HTMLElement>('#stick-move');
    const aim = root.querySelector<HTMLElement>('#stick-aim');
    if (move) this.bindStick(move, (x, y, active) => {
      this.stickX = active ? x : 0;
      this.stickZ = active ? y : 0;
    });
    if (aim) this.bindStick(aim, (x, y, active) => {
      this.touchAim = active && Math.hypot(x, y) > 0.28;
      this.aimX = x;
      this.aimZ = y;
    });
    this.bindHold(root.querySelector('#btn-attack'), (down) => {
      this.touchAttack = down;
    });
    this.bindHold(root.querySelector('#cd-attack'), (down) => {
      this.touchAttack = down;
    });
    this.bindTap(root.querySelector('#cd-heavy'), () => {
      this.heavyLatch = true;
    });
    this.bindTap(root.querySelector('#cd-dash'), () => {
      this.dashLatch = true;
    });
    this.bindTap(root.querySelector('#cd-ability'), () => {
      this.abilityLatch = true;
    });
    this.bindTap(root.querySelector('#cd-ult'), () => {
      this.abilityLatch = true;
    });
    this.bindTap(root.querySelector('#btn-heavy'), () => {
      this.heavyLatch = true;
    });
    this.bindTap(root.querySelector('#btn-dash'), () => {
      this.dashLatch = true;
    });
    this.bindTap(root.querySelector('#btn-ability'), () => {
      this.abilityLatch = true;
    });
    this.bindTap(root.querySelector('#btn-ult'), () => {
      this.abilityLatch = true;
    });
    this.bindTap(root.querySelector('#btn-aspect'), () => {
      this.aspectLatch = 3;
    });
    this.bindTap(root.querySelector('#cd-swap'), () => {
      this.aspectLatch = 3;
    });
    root.querySelectorAll<HTMLElement>('[data-aspect-switch]').forEach((el) => {
      const slot = Number(el.dataset.aspectSwitch);
      this.bindTap(el, () => {
        this.aspectLatch = slot;
      });
    });
  }

  capture(): RawInput {
    this.pollPad();
    let x = this.stickX + this.padX;
    let z = this.stickZ + this.padZ;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) z -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) z += 1;
    const len = Math.hypot(x, z);
    if (len > 1) {
      x /= len;
      z /= len;
    }
    const aimActive = this.touchAim || this.padAim;
    const aimX = this.padAim ? this.padAimX : this.aimX;
    const aimZ = this.padAim ? this.padAimZ : this.aimZ;
    const stickFires = this.touchAim && Math.hypot(aimX, aimZ) > 0.34;
    const attack = wantsAttack({
      key: this.keys.has('KeyJ') || this.keys.has('KeyZ'),
      touch: this.touchAttack,
      pointer: this.latch.pointerAttack,
      pad: this.padAttack,
      stick: stickFires,
    });
    return {
      moveX: x,
      moveZ: z,
      aimX,
      aimZ,
      aimActive,
      attack,
      heavyPressed: this.heavyLatch,
      dashPressed: this.dashLatch,
      abilityPressed: this.abilityLatch,
      aspectSlot: this.aspectLatch,
      pointerX: this.pointerX,
      pointerY: this.pointerY,
      pointerActive: this.latch.pointerActive,
      mouseAim: this.latch.mouseHeld,
    };
  }

  consumeEdges() {
    this.dashLatch = false;
    this.heavyLatch = false;
    this.abilityLatch = false;
    this.aspectLatch = -1;
  }

  private onKey(e: KeyboardEvent, down: boolean) {
    const move = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
    if (move.includes(e.code) || e.code === 'Tab') e.preventDefault();
    if (!down) {
      this.keys.delete(e.code);
      return;
    }
    if (e.repeat) return;
    this.keys.add(e.code);
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.dashLatch = true;
    if (e.code === 'KeyK' || e.code === 'KeyX') this.heavyLatch = true;
    if (e.code === 'KeyQ') this.abilityLatch = true;
    if (e.code === 'Escape') this.hooks.onPause();
    if (e.code === 'KeyM') this.hooks.onMute();
    if (e.code === 'Digit1') this.hooks.onDigit(0);
    if (e.code === 'Digit2') this.hooks.onDigit(1);
    if (e.code === 'Digit3') this.hooks.onDigit(2);
    if (import.meta.env.DEV && e.code === 'BracketRight') {
      window.dispatchEvent(new CustomEvent('lumenfall-wipe'));
    }
  }

  private onPointerDown(e: PointerEvent) {
    const onUi = interactive(e.target);
    this.latch = reducePointer(this.latch, {
      type: 'down',
      pointerType: e.pointerType,
      button: e.button,
      interactive: onUi,
    });
    if (e.pointerType !== 'mouse' || onUi) return;
    this.pointerX = e.clientX;
    this.pointerY = e.clientY;
    if (e.button === 2) this.dashLatch = true;
  }

  private onPointerUp(e: PointerEvent) {
    this.latch = reducePointer(this.latch, { type: 'up', pointerType: e.pointerType, button: e.button });
  }

  private onPointerMove(e: PointerEvent) {
    if (e.pointerType !== 'mouse') return;
    this.pointerX = e.clientX;
    this.pointerY = e.clientY;
    this.latch = reducePointer(this.latch, {
      type: 'move',
      pointerType: 'mouse',
      buttons: e.buttons,
      interactive: interactive(e.target),
    });
  }

  private blur() {
    this.keys.clear();
    this.latch = reducePointer(this.latch, { type: 'blur' });
    this.touchAttack = false;
    this.padAttack = false;
    this.stickX = 0;
    this.stickZ = 0;
    this.padX = 0;
    this.padZ = 0;
    this.touchAim = false;
    this.padAim = false;
  }

  private pollPad() {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    let pad: Gamepad | null = null;
    for (const candidate of pads) {
      if (candidate) pad = candidate;
    }
    if (!pad) {
      this.padX = 0;
      this.padZ = 0;
      this.padAttack = false;
      this.padAim = false;
      return;
    }
    const dead = (v: number) => (Math.abs(v) < 0.18 ? 0 : v);
    this.padX = dead(pad.axes[0] ?? 0);
    this.padZ = dead(pad.axes[1] ?? 0);
    const rx = dead(pad.axes[2] ?? 0);
    const ry = dead(pad.axes[3] ?? 0);
    this.padAim = Math.hypot(rx, ry) > 0.28;
    this.padAimX = rx;
    this.padAimZ = ry;
    const down = (i: number) => !!pad.buttons[i]?.pressed;
    const edge = (i: number) => {
      const now = down(i);
      const prev = this.gpPrev[i] ?? false;
      this.gpPrev[i] = now;
      return now && !prev;
    };
    this.padAttack = down(0) || down(7) || this.padAim;
    if (edge(1)) this.dashLatch = true;
    if (edge(2)) this.abilityLatch = true;
    if (edge(3)) this.heavyLatch = true;
    if (edge(4)) this.dashLatch = true;
    if (edge(9)) this.hooks.onPause();
  }

  private bindStick(el: HTMLElement, onChange: (x: number, y: number, active: boolean) => void) {
    const nub = el.querySelector<HTMLElement>('.nub');
    let id: number | null = null;
    let ox = 0;
    let oy = 0;
    const move = (e: PointerEvent) => {
      const dx = e.clientX - ox;
      const dy = e.clientY - oy;
      const max = 48;
      const len = Math.hypot(dx, dy) || 1;
      const k = Math.min(max, len);
      const nx = (dx / len) * k;
      const ny = (dy / len) * k;
      if (nub) nub.style.transform = `translate(calc(-50% + ${nx}px), calc(-50% + ${ny}px))`;
      onChange(nx / max, ny / max, true);
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = null;
      if (nub) nub.style.transform = 'translate(-50%, -50%)';
      onChange(0, 0, false);
    };
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      id = e.pointerId;
      el.setPointerCapture(e.pointerId);
      const rect = el.getBoundingClientRect();
      ox = rect.left + rect.width / 2;
      oy = rect.top + rect.height / 2;
      move(e);
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      move(e);
    });
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  private bindHold(el: Element | null, fn: (down: boolean) => void) {
    if (!el) return;
    const down = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      fn(true);
    };
    const up = (e: Event) => {
      e.preventDefault();
      fn(false);
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
  }

  private bindTap(el: Element | null, fn: () => void) {
    if (!el) return;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      fn();
    });
  }
}

function interactive(target: EventTarget | null): boolean {
  return target instanceof Element && !!target.closest('button, a, .card, .panel, .stick');
}
