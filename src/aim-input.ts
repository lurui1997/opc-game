export interface AimLatch {
  mouseHeld: boolean;
  pointerAttack: boolean;
  rightHeld: boolean;
  pointerActive: boolean;
}

export interface PointerSample {
  type: 'down' | 'up' | 'move' | 'cancel' | 'blur';
  pointerType?: string;
  button?: number;
  buttons?: number;
  interactive?: boolean;
}

export function initialLatch(): AimLatch {
  return { mouseHeld: false, pointerAttack: false, rightHeld: false, pointerActive: false };
}

function releaseMouse(state: AimLatch): AimLatch {
  return { ...state, mouseHeld: false, pointerAttack: false, rightHeld: false };
}

export function reducePointer(state: AimLatch, sample: PointerSample): AimLatch {
  if (sample.type === 'blur') return releaseMouse(state);
  const mouse = !sample.pointerType || sample.pointerType === 'mouse';
  if (!mouse) return state;
  if (sample.type === 'move') {
    const next = { ...state, pointerActive: !sample.interactive };
    return (sample.buttons ?? 0) === 0 ? releaseMouse(next) : next;
  }
  if (sample.type === 'cancel') return releaseMouse(state);
  if (sample.type === 'down') {
    if (sample.interactive) return state;
    const next = { ...state, pointerActive: true };
    if (sample.button === 0) next.pointerAttack = true;
    if (sample.button === 2) next.rightHeld = true;
    if (sample.button === 0 || sample.button === 2) next.mouseHeld = true;
    return next;
  }
  const next = { ...state };
  if (sample.button === 0) next.pointerAttack = false;
  if (sample.button === 2) next.rightHeld = false;
  if (!next.pointerAttack && !next.rightHeld) next.mouseHeld = false;
  return next;
}

export function wantsAttack(flags: { key: boolean; touch: boolean; pointer: boolean; pad: boolean; stick: boolean }): boolean {
  return flags.key || flags.touch || flags.pointer || flags.pad || flags.stick;
}
