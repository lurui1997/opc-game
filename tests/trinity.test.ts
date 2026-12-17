import assert from 'node:assert/strict';
import test from 'node:test';
import {
  STEP,
  awardBadges,
  createSim,
  dailySeed,
  idleInput,
  placeGadgets,
  spawnEnemy,
  stepSim,
  switchAspect,
} from '../src/sim.ts';

function blank(aspect: 'blade' | 'orbit' | 'pulse' = 'blade') {
  const sim = createSim(aspect, 'descent', 7);
  sim.queue = [];
  sim.enemies = [];
  sim.hazards = [];
  sim.projectiles = [];
  sim.zones = [];
  sim.grace = 0;
  sim.phase = 'combat';
  return sim;
}

function offersFor(day: string) {
  const sim = createSim('blade', 'daily', dailySeed(day));
  sim.queue = [];
  sim.enemies = [];
  sim.grace = 0;
  let guard = 0;
  while (sim.phase !== 'upgrade' && guard < 120) {
    stepSim(sim, idleInput(), STEP);
    guard += 1;
  }
  return sim.offers.map((offer) => (offer.type === 'heal' ? `heal:${offer.amount}` : offer.id));
}

test('切换到环星会打中身前的敌人，冷却中不能再切', () => {
  const sim = blank('blade');
  const mote = spawnEnemy(sim, 'mote', 2.2, 0, false);
  sim.player.facing = 0;
  const hp = mote.hp;
  assert.equal(switchAspect(sim, 'orbit'), true);
  assert.equal(sim.aspect, 'orbit');
  assert.ok(mote.hp < hp);
  assert.ok(sim.links >= 1);
  assert.equal(switchAspect(sim, 'blade'), false);
  assert.equal(sim.aspect, 'orbit');
});

test('守望者打空韧性后会进入失衡并被处决', () => {
  const sim = blank('orbit');
  const warden = spawnEnemy(sim, 'warden', 2, 0, false);
  sim.player.facing = 0;
  const hp = warden.hp;
  assert.equal(switchAspect(sim, 'blade'), true);
  assert.ok(warden.broken > 0);
  assert.equal(sim.executes, 0);
  for (let i = 0; i < 48; i++) stepSim(sim, idleInput(), STEP);
  assert.ok(sim.executes >= 1);
  assert.ok(warden.dead || warden.hp < hp - 40);
});

test('每日种子按日期固定，同一天的构筑顺序相同', () => {
  assert.equal(dailySeed('2026-12-17'), dailySeed('2026-12-17'));
  assert.notEqual(dailySeed('2026-12-17'), dailySeed('2026-12-18'));
  const first = offersFor('2026-12-17');
  const second = offersFor('2026-12-17');
  assert.deepEqual(first, second);
  assert.equal(first.length, 3);
  const other = offersFor('2026-12-18');
  assert.equal(other.length, 3);
});

test('晶柱会被斩击削血，打空后爆炸消失', () => {
  const sim = blank();
  sim.ring = 2;
  sim.queue = ['mote'];
  sim.spawnT = 30;
  placeGadgets(sim);
  const pillar = sim.hazards.find((h) => h.role === 'pillar');
  assert.ok(pillar);
  sim.player.x = pillar.x - 1.5;
  sim.player.z = pillar.z;
  sim.player.facing = 0;
  const hp = pillar.hp ?? 0;
  const input = idleInput();
  input.attack = true;
  for (let i = 0; i < 40; i++) stepSim(sim, input, STEP);
  assert.ok((pillar.hp ?? hp) < hp);
  assert.equal(sim.hazards.includes(pillar), false);
});

test('光束环会周期扫出一条会伤人的线', () => {
  const sim = blank();
  sim.ring = 1;
  placeGadgets(sim);
  assert.equal(sim.gadget, 'beam');
  spawnEnemy(sim, 'mote', 10, 10, false);
  sim.gadgetT = 0.02;
  for (let i = 0; i < 8; i++) stepSim(sim, idleInput(), STEP);
  assert.ok(sim.hazards.some((h) => h.kind === 'line' && h.dmg > 0));
});

test('剑气构筑会在斩击时放出追踪剑气', () => {
  const sim = blank();
  sim.queue = ['mote'];
  sim.spawnT = 30;
  sim.ranks.resonance = 1;
  const input = idleInput();
  input.attack = true;
  for (let i = 0; i < 16; i++) stepSim(sim, input, STEP);
  assert.ok(sim.projectiles.some((shot) => shot.friendly && shot.home));
});

test('守望者低血从蚀相进入归尘，并留下前摇', () => {
  const sim = blank();
  const boss = spawnEnemy(sim, 'boss', 0, -4, false);
  boss.phase = 2;
  boss.hp = boss.maxHp * 0.2;
  boss.ai = 'idle';
  boss.aiT = 2;
  stepSim(sim, idleInput(), STEP);
  assert.equal(boss.phase, 3);
  assert.ok(sim.arenaR < 10.5);
  assert.equal(boss.ai, 'intro');
});

test('胜利、连携和处决会记成徽章', () => {
  const sim = blank();
  sim.phase = 'victory';
  sim.mode = 'daily';
  sim.hitsTaken = 0;
  sim.time = 40;
  sim.links = 6;
  sim.executes = 4;
  const got = awardBadges(sim);
  for (const id of ['flawless', 'swift', 'link', 'execute', 'daily']) {
    assert.ok(got.includes(id as never));
  }
});
