import assert from 'node:assert/strict';
import test from 'node:test';
import {
  STEP,
  acceptOffer,
  createSim,
  hurtEnemy,
  hurtPlayer,
  idleInput,
  spawnEnemy,
  stepSim,
  type Hazard,
} from '../src/sim.ts';

function blank(aspect: 'blade' | 'orbit' | 'pulse' = 'blade') {
  const sim = createSim(aspect, 'descent', 7);
  sim.queue = [];
  sim.enemies = [];
  sim.hazards = [];
  sim.projectiles = [];
  sim.grace = 0;
  sim.player.invuln = 0;
  sim.player.dashT = 0;
  sim.phase = 'combat';
  return sim;
}

test('锋芒按层数提高伤害', () => {
  const sim = blank();
  const e = spawnEnemy(sim, 'mote', 2, 0, false);
  const before = e.hp;
  hurtEnemy(sim, e, 10, 0, 0, {});
  assert.equal(before - e.hp, 10);
  e.maxHp = 40;
  e.hp = 40;
  sim.ranks.keen = 4;
  hurtEnemy(sim, e, 10, 0, 0, {});
  assert.equal(40 - e.hp, 15);
});

test('坚壁正面格挡，重击破盾', () => {
  const sim = blank();
  const e = spawnEnemy(sim, 'aegis', 1.4, 0, false);
  e.facing = Math.PI;
  e.shield = 1;
  const hp = e.hp;
  const blocked = hurtEnemy(sim, e, 20, sim.player.x, sim.player.z, {});
  assert.equal(blocked, false);
  assert.equal(e.hp, hp);
  hurtEnemy(sim, e, 20, sim.player.x, sim.player.z, { breakShield: true });
  assert.ok(e.hp < hp);
  assert.equal(e.shield, 0);
});

test('冲刺无敌会记为完美闪避且不掉血', () => {
  const sim = blank();
  sim.player.dashT = 0.12;
  sim.player.perfectUsed = false;
  const hp = sim.player.hp;
  hurtPlayer(sim, 30, 1, 0);
  assert.equal(sim.player.hp, hp);
  assert.equal(sim.perfects, 1);
  assert.ok(sim.player.empowerT === 0);
});

test('顺流会在完美闪避后强化下一次攻击', () => {
  const sim = blank();
  sim.ranks.flow = 1;
  sim.player.dashT = 0.1;
  sim.player.dashMax = 1;
  sim.player.dashCd = 0.4;
  hurtPlayer(sim, 10, 1, 0);
  assert.ok(sim.player.empowerT > 0);
  assert.ok(sim.player.dashCd < 0.4);
});

test('琉璃提高受到的伤害', () => {
  const sim = blank();
  sim.ranks.glass = 1;
  const hp = sim.player.hp;
  hurtPlayer(sim, 10, 0, 1);
  assert.equal(hp - sim.player.hp, 12);
});

test('曜刃可以在身前砍倒尘', () => {
  const sim = blank();
  spawnEnemy(sim, 'mote', 1.25, 0, false);
  const input = idleInput();
  input.attack = true;
  input.aimActive = true;
  input.aimX = 1;
  input.aimZ = 0;
  let guard = 0;
  while (sim.kills < 1 && sim.player.hp > 0 && guard < 240) {
    stepSim(sim, input, STEP);
    guard += 1;
  }
  assert.ok(sim.kills >= 1);
  assert.ok(sim.player.hp > 0);
});

test('清空战场后进入构筑，选择后进入下一环', () => {
  const sim = blank();
  stepSim(sim, idleInput(), STEP);
  assert.equal(sim.phase, 'ceremony');
  for (let i = 0; i < 80; i++) stepSim(sim, idleInput(), STEP);
  assert.equal(sim.phase, 'upgrade');
  assert.equal(sim.offers.length, 3);
  acceptOffer(sim, 0);
  assert.equal(sim.ring, 1);
  assert.equal(sim.phase, 'combat');
  assert.ok(sim.queue.length > 0);
});

test('坠环的第六环清空后胜利', () => {
  const sim = blank();
  sim.ring = 5;
  const score = sim.score;
  stepSim(sim, idleInput(), STEP);
  assert.equal(sim.ceremony, 'win');
  for (let i = 0; i < 100; i++) stepSim(sim, idleInput(), STEP);
  assert.equal(sim.phase, 'victory');
  assert.ok(sim.score > score);
});

test('光环缺口是安全的，环带其余部分会命中', () => {
  const safe = blank();
  safe.player.x = 4.2;
  safe.player.z = 0;
  safe.hazards.push(ringAt(0));
  const hp = safe.player.hp;
  stepSim(safe, idleInput(), STEP);
  assert.equal(safe.player.hp, hp);

  const hit = blank();
  hit.player.x = 0;
  hit.player.z = 4.2;
  hit.hazards.push(ringAt(1));
  stepSim(hit, idleInput(), STEP);
  assert.ok(hit.player.hp < hit.player.maxHp);
});

test('守望者半血进入蚀相并缩小星环', () => {
  const sim = blank();
  const boss = spawnEnemy(sim, 'boss', 0, -4, false);
  boss.hp = boss.maxHp * 0.5;
  boss.phase = 1;
  boss.ai = 'idle';
  boss.aiT = 2;
  stepSim(sim, idleInput(), STEP);
  assert.equal(boss.phase, 2);
  assert.ok(sim.arenaR < 12);
});

test('垒壁增加最大生命', () => {
  const sim = blank();
  sim.phase = 'upgrade';
  sim.offers = [{ type: 'upgrade', id: 'bulwark' }];
  const max = sim.player.maxHp;
  acceptOffer(sim, 0);
  assert.equal(sim.player.maxHp, max + 22);
  assert.equal(sim.ranks.bulwark, 1);
});

test('自动攻击打向更近的敌人', () => {
  const sim = blank();
  sim.player.facing = 0;
  const near = spawnEnemy(sim, 'mote', -1.3, 0, false);
  const far = spawnEnemy(sim, 'mote', 5, 0, false);
  near.hp = 500;
  near.maxHp = 500;
  far.hp = 500;
  far.maxHp = 500;
  for (let i = 0; i < 40; i++) stepSim(sim, idleInput(), STEP);
  assert.equal(sim.lockId, near.id);
  assert.ok(near.hp < 500);
  assert.equal(far.hp, 500);
});

test('等距目标保持锁定，明显更近才会换', () => {
  const sim = blank();
  const first = spawnEnemy(sim, 'mote', 4, 0, false);
  const second = spawnEnemy(sim, 'mote', 0, 4, false);
  first.speed = 0;
  second.speed = 0;
  stepSim(sim, idleInput(), STEP);
  assert.equal(sim.lockId, first.id);
  for (let i = 0; i < 30; i++) {
    second.z = 3.35;
    stepSim(sim, idleInput(), STEP);
  }
  assert.equal(sim.lockId, first.id);
  second.z = 2.2;
  stepSim(sim, idleInput(), STEP);
  assert.equal(sim.lockId, second.id);
});

test('没有敌人时朝向移动方向', () => {
  const sim = blank();
  sim.player.facing = 0;
  const input = idleInput();
  input.moveX = 0;
  input.moveZ = -1;
  stepSim(sim, input, STEP);
  assert.equal(sim.lockId, 0);
  assert.ok(Math.abs(sim.player.facing + Math.PI / 2) < 0.05);
});

test('瞄准摇杆不会抢走自动锁定', () => {
  const sim = blank();
  const mote = spawnEnemy(sim, 'mote', -3, 0, false);
  const input = idleInput();
  input.aimActive = true;
  input.aimX = 1;
  input.aimZ = 0;
  stepSim(sim, input, STEP);
  assert.equal(sim.lockId, mote.id);
  assert.ok(Math.abs(Math.abs(sim.player.facing) - Math.PI) < 0.05);
});

test('环星斩击朝向锁定的敌人', () => {
  const sim = blank('orbit');
  sim.player.facing = 0;
  const e = spawnEnemy(sim, 'mote', 0, -1.5, false);
  const input = idleInput();
  input.attack = true;
  stepSim(sim, input, STEP);
  assert.equal(sim.lockId, e.id);
  assert.ok(Math.abs(sim.player.facing + Math.PI / 2) < 0.05);
});

test('脉冲光矢飞向最近的敌人，首领也会被锁定', () => {
  const sim = blank('pulse');
  const boss = spawnEnemy(sim, 'boss', 0, 4.5, false);
  const mote = spawnEnemy(sim, 'mote', -2.2, 0, false);
  const input = idleInput();
  input.attack = true;
  stepSim(sim, input, STEP);
  assert.equal(sim.lockId, mote.id);
  const shot = sim.projectiles.find((pr) => pr.friendly);
  assert.ok(shot);
  assert.ok(shot.vx < 0);
  mote.dead = true;
  mote.dying = 1;
  stepSim(sim, idleInput(), STEP);
  assert.equal(sim.lockId, boss.id);
});

function ringAt(id: number): Hazard {
  return {
    id,
    kind: 'ring',
    x: 0,
    z: 0,
    ang: 0,
    r: 5,
    inner: 3.5,
    arc: 0,
    gap: 1,
    life: 1,
    max: 1,
    delay: 0,
    armed: true,
    dmg: 20,
    mode: 'once',
    follow: 0,
    spin: 0,
    expand: 0,
    orbit: 0,
    orbitAng: 0,
    color: 'ember',
    resolved: false,
    tick: 0,
  };
}
