import assert from 'node:assert/strict';
import test from 'node:test';
import { initialLatch, reducePointer, wantsAttack } from '../src/aim-input.ts';

test('鼠标停在画面上时，按 J 攻击且不进入鼠标瞄准', () => {
  const hovered = reducePointer(initialLatch(), {
    type: 'move',
    pointerType: 'mouse',
    buttons: 0,
    interactive: false,
  });
  assert.equal(hovered.pointerActive, true);
  assert.equal(hovered.mouseHeld, false);
  assert.equal(wantsAttack({ key: true, touch: false, pointer: hovered.pointerAttack, pad: false, stick: false }), true);
});

test('松开鼠标后立刻取消鼠标瞄准，随后的 J 仍自动攻击', () => {
  const held = reducePointer(initialLatch(), {
    type: 'down',
    pointerType: 'mouse',
    button: 0,
    interactive: false,
  });
  assert.equal(held.mouseHeld, true);
  assert.equal(held.pointerAttack, true);
  const released = reducePointer(held, { type: 'up', pointerType: 'mouse', button: 0 });
  assert.equal(released.mouseHeld, false);
  assert.equal(released.pointerAttack, false);
  assert.equal(wantsAttack({ key: true, touch: false, pointer: released.pointerAttack, pad: false, stick: false }), true);
});

test('丢失松开事件时，下一次移动或失焦会取消卡住的鼠标瞄准', () => {
  const held = reducePointer(initialLatch(), {
    type: 'down',
    pointerType: 'mouse',
    button: 0,
    interactive: false,
  });
  const moved = reducePointer(held, { type: 'move', pointerType: 'mouse', buttons: 0, interactive: false });
  assert.equal(moved.mouseHeld, false);
  assert.equal(moved.pointerAttack, false);
  const blurred = reducePointer(held, { type: 'blur' });
  assert.equal(blurred.mouseHeld, false);
  assert.equal(reducePointer(held, { type: 'cancel', pointerType: 'mouse' }).mouseHeld, false);
});

test('按住鼠标并移动时仍保持手动瞄准', () => {
  const held = reducePointer(initialLatch(), {
    type: 'down',
    pointerType: 'mouse',
    button: 0,
    interactive: false,
  });
  const moved = reducePointer(held, { type: 'move', pointerType: 'mouse', buttons: 1, interactive: false });
  assert.equal(moved.mouseHeld, true);
  assert.equal(moved.pointerAttack, true);
});

test('点界面按钮不会把攻击指向按钮所在的地面', () => {
  const clicked = reducePointer(initialLatch(), {
    type: 'down',
    pointerType: 'mouse',
    button: 0,
    interactive: true,
  });
  assert.equal(clicked.mouseHeld, false);
  assert.equal(clicked.pointerAttack, false);
  assert.equal(wantsAttack({ key: false, touch: true, pointer: clicked.pointerAttack, pad: false, stick: false }), true);
});
