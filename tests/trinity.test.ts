import assert from 'node:assert/strict';
import test from 'node:test';
import {
  STEP,
  acceptOffer,
  awardBadges,
  createSim,
  dailySeed,
  hurtPlayer,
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

test('不按攻击也会砍向最近的敌人', () => {
  const sim = blank();
  sim.queue = ['mote'];
  sim.spawnT = 30;
  const mote = spawnEnemy(sim, 'mote', 1.2, 0, false);
  mote.hp = 80;
  mote.maxHp = 80;
  for (let i = 0; i < 30; i++) stepSim(sim, idleInput(), STEP);
  assert.ok(mote.hp < 80);
  assert.ok(Math.abs(sim.player.facing) < 0.2);
});

test('经验球会被吸走并触发升级，选卡不进入下一环', () => {
  const sim = blank();
  sim.queue = ['mote'];
  sim.spawnT = 30;
  sim.xpNext = 10;
  sim.pickups.push({ id: 99, x: 1.2, z: 0, amount: 10, life: 12, kind: 'xp' });
  let guard = 0;
  while (sim.phase === 'combat' && guard < 90) {
    stepSim(sim, idleInput(), STEP);
    guard++;
  }
  assert.equal(sim.phase, 'upgrade');
  assert.equal(sim.levelUp, true);
  assert.equal(sim.level, 2);
  assert.equal(sim.offers.length, 3);
  const ring = sim.ring;
  acceptOffer(sim, 0);
  assert.equal(sim.levelUp, false);
  assert.equal(sim.phase, 'combat');
  assert.equal(sim.ring, ring);
});

test('磁铁球会吸干场上的经验球', () => {
  const sim = blank();
  sim.queue = ['mote'];
  sim.spawnT = 30;
  sim.pickups.push({ id: 1, x: 0.2, z: 0, amount: 0, life: 8, kind: 'magnet' });
  sim.pickups.push({ id: 2, x: 6, z: 6, amount: 8, life: 12, kind: 'xp' });
  for (let i = 0; i < 8; i++) stepSim(sim, idleInput(), STEP);
  assert.ok(sim.xp >= 8);
});

test('环星和脉冲可以同时自动开火', () => {
  const sim = blank();
  sim.queue = ['mote'];
  sim.spawnT = 30;
  sim.ranks.fleet = 1;
  sim.ranks.crit = 1;
  spawnEnemy(sim, 'mote', 1.2, 0, false);
  for (let i = 0; i < 20; i++) stepSim(sim, idleInput(), STEP);
  assert.ok(sim.orbiters.some((o) => !o.temp));
  assert.ok(sim.events.some((ev) => ev.t === 'shoot' && ev.friendly));
});

test('清屏大招充满后清掉周围小怪，没充满不会释放', () => {
  const sim = blank();
  sim.queue = ['mote'];
  sim.spawnT = 30;
  const mote = spawnEnemy(sim, 'mote', 1, 0, false);
  mote.hp = 80;
  sim.ult = 10;
  const early = idleInput();
  early.abilityPressed = true;
  stepSim(sim, early, STEP);
  assert.equal(sim.ult, 10);
  assert.equal(mote.hp, 80);
  const a = spawnEnemy(sim, 'mote', 1.1, 0.2, false);
  const b = spawnEnemy(sim, 'mote', -0.8, 1, false);
  sim.ult = sim.ultMax;
  const go = idleInput();
  go.abilityPressed = true;
  stepSim(sim, go, STEP);
  assert.ok(sim.player.abilityCd > 0);
  assert.ok(a.hp <= 0);
  assert.ok(b.hp <= 0);
});

test('冲刺无敌期间不受伤', () => {
  const sim = blank();
  sim.player.dashT = 0.2;
  sim.player.hp = 100;
  hurtPlayer(sim, 30, 1, 0);
  assert.equal(sim.player.hp, 100);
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
