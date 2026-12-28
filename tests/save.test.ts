import assert from 'node:assert/strict';
import test from 'node:test';
import { loadSave } from '../src/save.ts';

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
  setItem: (key: string, value: string) => {
    store.set(key, String(value));
  },
};

test('loadSave drops corrupt numeric fields and array saves', () => {
  store.set('lumenfall.v1', JSON.stringify({
    bestDescent: 'oops',
    runs: -3,
    wins: null,
    bestCombo: '9',
    dailyBest: 'bad',
    dailyHistory: [1, 2],
    badges: ['ok', 3],
  }));
  const save = loadSave();
  assert.equal(save.bestDescent, 0);
  assert.equal(save.runs, 0);
  assert.equal(save.wins, 0);
  assert.equal(save.bestCombo, 0);
  assert.equal(save.dailyBest, 0);
  assert.deepEqual(save.dailyHistory, {});
  assert.deepEqual(save.badges, ['ok']);

  store.set('lumenfall.v1', JSON.stringify([1, 2, 3]));
  const fromArray = loadSave() as unknown as Record<string, unknown>;
  assert.equal(fromArray['0'], undefined);
  assert.equal(fromArray.runs, 0);

  store.set('lumenfall.v1', JSON.stringify({ bestDescent: 12, runs: 4, dailyHistory: { '2026-12-01': 8, bad: 'x' } }));
  const kept = loadSave();
  assert.equal(kept.bestDescent, 12);
  assert.equal(kept.runs, 4);
  assert.deepEqual(kept.dailyHistory, { '2026-12-01': 8 });
});
