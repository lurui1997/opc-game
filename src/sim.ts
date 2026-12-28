import { RINGS, UPGRADES, type AspectId, type Offer, type UpgradeId } from './content.ts';

export type Mode = 'descent' | 'abyss' | 'daily';
export type Phase = 'combat' | 'ceremony' | 'upgrade' | 'victory' | 'defeat';
export type EnemyKind = 'mote' | 'dart' | 'spire' | 'aegis' | 'wisp' | 'warden' | 'boss';
export type Tint = 'gold' | 'cyan' | 'ember' | 'violet';

export interface Input {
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
}

export interface Actor {
  id: number;
  kind: EnemyKind | 'player';
  x: number;
  z: number;
  vx: number;
  vz: number;
  r: number;
  hp: number;
  maxHp: number;
  facing: number;
  hurt: number;
  invuln: number;
  dashT: number;
  dashCd: number;
  dashMax: number;
  dashAng: number;
  perfectUsed: boolean;
  swingT: number;
  swingDur: number;
  swingStep: number;
  swingHit: boolean;
  comboWindow: number;
  heavyWind: number;
  abilityCd: number;
  abilityMax: number;
  empowerT: number;
  fireCd: number;
  fireMax: number;
  lungeT: number;
  lungeAng: number;
  lungeHit: number[];
  touchCd: number;
  touch: number;
  special: number;
  speed: number;
  ai: string;
  aiT: number;
  mark: number;
  elite: boolean;
  dying: number;
  dead: boolean;
  shield: number;
  shieldBreak: number;
  phase: number;
  stun: number;
  seq: number;
  poise: number;
  poiseMax: number;
  broken: number;
  brokenMax: number;
  executeReady: boolean;
}

export interface Proj {
  id: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  r: number;
  dmg: number;
  life: number;
  friendly: boolean;
  pierce: number;
  hit: number[];
  empower: boolean;
  breakShield: boolean;
  kind: 'bolt' | 'orb' | 'lance';
  bounces: number;
  home: boolean;
}

export interface Hazard {
  id: number;
  kind: 'circle' | 'ring' | 'sector' | 'line';
  x: number;
  z: number;
  ang: number;
  r: number;
  inner: number;
  arc: number;
  gap: number;
  life: number;
  max: number;
  delay: number;
  armed: boolean;
  dmg: number;
  mode: 'once' | 'dot' | 'warn';
  follow: number;
  spin: number;
  expand: number;
  orbit: number;
  orbitAng: number;
  color: Tint;
  resolved: boolean;
  tick: number;
  hp?: number;
  role?: 'pillar' | 'bless';
}

export interface Zone {
  x: number;
  z: number;
  r: number;
  life: number;
  tick: number;
  dmg: number;
  once?: boolean;
}

export interface Pickup {
  id: number;
  x: number;
  z: number;
  amount: number;
  life: number;
  kind: 'xp' | 'heal' | 'magnet';
}

export interface Orbiter {
  ang: number;
  temp: boolean;
  life: number;
  cool: Map<number, number>;
}

export interface FloatText {
  id: number;
  x: number;
  z: number;
  text: string;
  life: number;
  kind: 'dmg' | 'crit' | 'heal' | 'info';
}

export type FX =
  | { t: 'hit'; x: number; z: number; crit: boolean; heavy: boolean; target: 'enemy' | 'player'; quiet?: boolean }
  | { t: 'kill'; x: number; z: number; kind: string }
  | { t: 'dash'; x: number; z: number; ang: number }
  | { t: 'boom'; x: number; z: number; r: number; color: Tint }
  | { t: 'clang'; x: number; z: number }
  | { t: 'perfect'; x: number; z: number }
  | { t: 'hurt' }
  | { t: 'cast'; kind: string; x: number; z: number }
  | { t: 'swing'; x: number; z: number; ang: number; r: number; arc: number; color: Tint }
  | { t: 'pickup'; x: number; z: number }
  | { t: 'link'; x: number; z: number; x2: number; z2: number }
  | { t: 'shoot'; x: number; z: number; friendly: boolean }
  | { t: 'swap'; x: number; z: number; kind: string }
  | { t: 'break'; x: number; z: number }
  | { t: 'execute'; x: number; z: number };

export interface Sim {
  seed: number;
  time: number;
  mode: Mode;
  aspect: AspectId;
  phase: Phase;
  ring: number;
  arenaR: number;
  score: number;
  combo: number;
  comboT: number;
  maxCombo: number;
  kills: number;
  hitsTaken: number;
  perfects: number;
  dealt: number;
  ringHits: number;
  grace: number;
  spawnT: number;
  spawnN: number;
  queue: EnemyKind[];
  player: Actor;
  enemies: Actor[];
  projectiles: Proj[];
  hazards: Hazard[];
  zones: Zone[];
  pickups: Pickup[];
  orbiters: Orbiter[];
  floats: FloatText[];
  events: FX[];
  ranks: Partial<Record<UpgradeId, number>>;
  offers: Offer[];
  banner: string;
  sub: string;
  bannerT: number;
  hintT: number;
  hitstop: number;
  shake: number;
  slowT: number;
  spinBoost: number;
  ceremony: 'win' | 'clear';
  ceremonyT: number;
  nextId: number;
  settled: boolean;
  trailAcc: number;
  lockId: number;
  linkCd: number;
  links: number;
  executes: number;
  gadget: '' | 'beam' | 'rim';
  gadgetT: number;
  day: string;
  xp: number;
  xpNext: number;
  level: number;
  levelUp: boolean;
  ult: number;
  ultMax: number;
}

export const STEP = 1 / 60;
const ARENA = 13.6;

const BASE: Record<EnemyKind, { hp: number; r: number; speed: number; touch: number; special: number }> = {
  mote: { hp: 14, r: 0.46, speed: 2.35, touch: 8, special: 0 },
  dart: { hp: 20, r: 0.4, speed: 3.15, touch: 0, special: 12 },
  spire: { hp: 24, r: 0.42, speed: 2.05, touch: 7, special: 10 },
  aegis: { hp: 98, r: 0.64, speed: 1.7, touch: 11, special: 0 },
  wisp: { hp: 9, r: 0.28, speed: 4.35, touch: 6, special: 0 },
  warden: { hp: 260, r: 1.05, speed: 1.22, touch: 13, special: 20 },
  boss: { hp: 1180, r: 1.52, speed: 2.05, touch: 14, special: 0 },
};

export function idleInput(): Input {
  return {
    moveX: 0,
    moveZ: 0,
    aimX: 1,
    aimZ: 0,
    aimActive: false,
    attack: false,
    heavyPressed: false,
    dashPressed: false,
    abilityPressed: false,
    aspectSlot: -1,
  };
}

export function dailySeed(day: string): number {
  let h = 2166136261;
  for (let i = 0; i < day.length; i++) h = Math.imul(h ^ day.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function todayKey(date = new Date()): string {
  if (Number.isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  const d = `${date.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const ASPECT_ORDER: AspectId[] = ['blade', 'orbit', 'pulse'];

export type BadgeId = 'flawless' | 'swift' | 'link' | 'execute' | 'daily';

export function awardBadges(sim: Sim): BadgeId[] {
  const got: BadgeId[] = [];
  const win = sim.phase === 'victory';
  if (win && sim.hitsTaken === 0) got.push('flawless');
  if (win && sim.time > 0 && sim.time < 240) got.push('swift');
  if (sim.links >= 6) got.push('link');
  if (sim.executes >= 4) got.push('execute');
  if (win && sim.mode === 'daily') got.push('daily');
  return got;
}

export function grade(sim: Sim): string {
  const win = sim.phase === 'victory';
  if ((win || sim.ring >= 8) && sim.hitsTaken <= 3 && sim.maxCombo >= 18) return 'S';
  if (win && sim.hitsTaken <= 8) return 'A';
  if (win || sim.ring >= 5) return 'B';
  if (sim.ring >= 3) return 'C';
  return 'D';
}

export function coolShake(sim: Sim, dt: number) {
  sim.shake *= Math.exp(-3.1 * dt);
  if (sim.shake < 0.001) sim.shake = 0;
}

export function createSim(aspect: AspectId, mode: Mode, seed = 1): Sim {
  const hp = aspect === 'pulse' ? 86 : aspect === 'orbit' ? 100 : 112;
  const sim: Sim = {
    seed: seed | 0,
    time: 0,
    mode,
    aspect,
    phase: 'combat',
    ring: 0,
    arenaR: ARENA,
    score: 0,
    combo: 0,
    comboT: 0,
    maxCombo: 0,
    kills: 0,
    hitsTaken: 0,
    perfects: 0,
    dealt: 0,
    ringHits: 0,
    grace: 0,
    spawnT: 0,
    spawnN: 0,
    queue: [],
    player: makePlayer(hp),
    enemies: [],
    projectiles: [],
    hazards: [],
    zones: [],
    pickups: [],
    orbiters: [],
    floats: [],
    events: [],
    ranks: {},
    offers: [],
    banner: '',
    sub: '',
    bannerT: 0,
    hintT: 0,
    hitstop: 0,
    shake: 0,
    slowT: 0,
    spinBoost: 0,
    ceremony: 'clear',
    ceremonyT: 0,
    nextId: 2,
    settled: false,
    trailAcc: 0,
    lockId: 0,
    linkCd: 0,
    links: 0,
    executes: 0,
    gadget: '',
    gadgetT: 0,
    day: '',
    xp: 0,
    xpNext: 40,
    level: 1,
    levelUp: false,
    ult: 0,
    ultMax: 100,
  };
  sim.player.id = 1;
  if (aspect === 'orbit') {
    sim.orbiters.push(makeOrb(0, false), makeOrb(Math.PI, false));
  }
  startRing(sim);
  return sim;
}

export function stepSim(sim: Sim, input: Input, dt: number): boolean {
  if (sim.phase === 'victory' || sim.phase === 'defeat' || sim.phase === 'upgrade') return true;
  if (sim.hitstop > 0) {
    sim.hitstop = Math.max(0, sim.hitstop - dt);
    decayFloats(sim, dt, false);
    return false;
  }
  const slow = sim.slowT > 0 ? 0.42 : 1;
  if (sim.slowT > 0) sim.slowT = Math.max(0, sim.slowT - dt);
  sim.time += dt;
  const edt = dt * slow;

  if (sim.phase === 'ceremony') {
    stepPlayer(sim, input, dt, false);
    stepOrbiters(sim, dt, false);
    clampActor(sim, sim.player);
    stepPickups(sim, dt);
    decayFloats(sim, dt, true);
    sim.ceremonyT -= dt;
    if (sim.ceremonyT <= 0) finishCeremony(sim);
    return true;
  }

  stepPlayer(sim, input, dt, true);
  stepOrbiters(sim, edt, true);
  stepEnemies(sim, edt);
  stepProjectiles(sim, dt, edt);
  stepHazards(sim, edt);
  stepGadgets(sim, edt);
  stepZones(sim, edt);
  stepPickups(sim, dt);
  separate(sim);
  clampAll(sim);
  stepSpawner(sim, edt);
  if (sim.comboT > 0) {
    sim.comboT -= dt;
    if (sim.comboT <= 0) sim.combo = 0;
  }
  decayFloats(sim, dt, true);
  tryLevel(sim);
  if (sim.phase === 'combat') checkEnd(sim);
  return true;
}

export function acceptOffer(sim: Sim, index: number) {
  if (sim.phase !== 'upgrade') return;
  const offer = sim.offers[index];
  if (!offer) return;
  if (offer.type === 'heal') {
    const before = sim.player.hp;
    sim.player.hp = Math.min(sim.player.maxHp, sim.player.hp + offer.amount);
    const got = Math.round(sim.player.hp - before);
    if (got > 0) pushFloat(sim, sim.player.x, sim.player.z, `+${got}`, 'heal');
  } else {
    sim.ranks[offer.id] = rank(sim, offer.id) + 1;
    if (offer.id === 'bulwark') {
      sim.player.maxHp += 22;
      sim.player.hp += 22;
    }
  }
  sim.offers = [];
  if (sim.levelUp) {
    sim.levelUp = false;
    sim.phase = 'combat';
    return;
  }
  sim.ring += 1;
  sim.ringHits = 0;
  if (sim.combo > 0) sim.comboT = 2.35;
  startRing(sim);
}

export function spawnEnemy(sim: Sim, kind: EnemyKind, x: number, z: number, elite = false): Actor {
  const base = BASE[kind];
  const scale = threat(sim);
  const hp = Math.round(base.hp * scale * (elite ? 1.75 : 1));
  const e = makeActor(kind);
  e.id = sim.nextId++;
  e.x = x;
  e.z = z;
  e.r = base.r * (elite ? 1.12 : 1);
  e.hp = hp;
  e.maxHp = hp;
  e.speed = base.speed * (1 + sim.ring * 0.025) * (elite ? 1.05 : 1);
  e.touch = Math.max(0, Math.round(base.touch * (0.9 + sim.ring * 0.055) * (elite ? 1.12 : 1)));
  e.special = Math.round(base.special * (0.92 + sim.ring * 0.06));
  e.elite = elite;
  e.facing = Math.atan2(sim.player.z - z, sim.player.x - x);
  if (kind === 'aegis') e.shield = 1;
  if (elite || kind === 'boss' || kind === 'warden') {
    e.poiseMax = kind === 'boss' ? 150 : kind === 'warden' ? 64 : 46;
    e.poise = e.poiseMax;
  }
  if (kind === 'dart') {
    e.ai = 'skirmish';
    e.aiT = 0.75 + rand(sim) * 0.45;
  } else if (kind === 'spire') {
    e.ai = 'move';
    e.aiT = 1.15;
  } else if (kind === 'warden') {
    e.ai = 'move';
    e.aiT = 2.1;
  } else if (kind === 'boss') {
    e.ai = 'intro';
    e.aiT = 1.25;
    e.phase = 1;
  } else {
    e.ai = 'chase';
    e.aiT = 0;
  }
  sim.enemies.push(e);
  return e;
}

export function debugScene(sim: Sim, scene: string) {
  if (scene === 'boss') {
    sim.ring = 5;
    sim.score = 4280;
    sim.maxCombo = 16;
    sim.combo = 6;
    sim.comboT = 2;
    startRing(sim);
    sim.grace = 0;
    const boss = sim.enemies.find((e) => e.kind === 'boss');
    if (boss) {
      boss.ai = 'idle';
      boss.aiT = 10;
      boss.phase = 2;
      boss.hp = Math.round(boss.maxHp * 0.46);
      sim.arenaR = 11.15;
      startBossPattern(sim, boss, 'sweep');
      startBossPattern(sim, boss, 'ring');
    }
    sim.banner = '蚀核';
    sim.sub = RINGS[5].line;
    sim.bannerT = 2.4;
  } else if (scene === 'swarm') {
    sim.ring = 4;
    sim.queue = [];
    sim.enemies = [];
    sim.grace = 10;
    sim.phase = 'combat';
    sim.score = 2360;
    const kinds: EnemyKind[] = ['wisp', 'dart', 'wisp', 'spire', 'mote', 'wisp', 'dart', 'aegis'];
    kinds.forEach((kind, i) => {
      const a = (i / kinds.length) * Math.PI * 2;
      spawnEnemy(sim, kind, Math.cos(a) * 6.2, Math.sin(a) * 6.2, i === 3);
    });
    spawnEnemy(sim, 'warden', -2.4, 3.4, false);
    sim.hazards = [];
    placeGadgets(sim);
    sim.banner = '涌潮';
    sim.sub = RINGS[4].line;
    sim.bannerT = 2.2;
  } else if (scene === 'upgrade') {
    sim.queue = [];
    sim.enemies = [];
    sim.hazards = [];
    sim.projectiles = [];
    sim.grace = 0;
    sim.score = 1860;
    sim.combo = 12;
    sim.comboT = 2;
    sim.kills = 14;
    sim.ring = 2;
    sim.phase = 'upgrade';
    sim.offers = [
      { type: 'upgrade', id: 'flow' },
      { type: 'upgrade', id: 'glass' },
      { type: 'heal', amount: 28 },
    ];
    sim.banner = '';
    sim.bannerT = 0;
  }
}

export function debugWipe(sim: Sim) {
  for (const e of [...sim.enemies]) {
    if (!e.dead && e.dying <= 0) {
      hurtEnemy(sim, e, 99999, e.x, e.z, { final: true, breakShield: true, noChain: true, quiet: true });
    }
  }
  sim.queue = [];
}

function makePlayer(hp: number): Actor {
  const p = makeActor('player');
  p.hp = hp;
  p.maxHp = hp;
  p.r = 0.42;
  p.invuln = 0.55;
  p.abilityMax = 5.4;
  p.dashMax = 0.98;
  return p;
}

function makeActor(kind: Actor['kind']): Actor {
  return {
    id: 0,
    kind,
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    r: 0.4,
    hp: 1,
    maxHp: 1,
    facing: 0,
    hurt: 0,
    invuln: 0,
    dashT: 0,
    dashCd: 0,
    dashMax: 1,
    dashAng: 0,
    perfectUsed: false,
    swingT: 0,
    swingDur: 0.16,
    swingStep: 0,
    swingHit: false,
    comboWindow: 0,
    heavyWind: 0,
    abilityCd: 0,
    abilityMax: 5.4,
    empowerT: 0,
    fireCd: 0,
    fireMax: 0.23,
    lungeT: 0,
    lungeAng: 0,
    lungeHit: [],
    touchCd: 0,
    touch: 0,
    special: 0,
    speed: 0,
    ai: 'chase',
    aiT: 0,
    mark: 0,
    elite: false,
    dying: 0,
    dead: false,
    shield: 0,
    shieldBreak: 0,
    phase: 1,
    stun: 0,
    seq: 0,
    poise: 0,
    poiseMax: 0,
    broken: 0,
    brokenMax: 0,
    executeReady: false,
  };
}

function makeOrb(ang: number, temp: boolean): Orbiter {
  return { ang, temp, life: temp ? 6 : 999, cool: new Map() };
}

function startRing(sim: Sim) {
  sim.enemies = [];
  sim.projectiles = [];
  sim.hazards = [];
  sim.zones = [];
  sim.phase = 'combat';
  sim.grace = 0.4;
  sim.spawnT = 0.35;
  sim.arenaR = ARENA;
  const info = RINGS[sim.ring % 6];
  sim.banner = info.name;
  sim.sub = info.line;
  sim.bannerT = 2.7;
  sim.hintT = sim.ring === 0 ? 8 : 0;
  const p = sim.player;
  p.swingT = 0;
  p.heavyWind = 0;
  p.dashT = 0;
  p.lungeT = 0;
  p.invuln = Math.max(p.invuln, 0.35);
  if (sim.ring % 6 === 5) {
    sim.queue = [];
    spawnEnemy(sim, 'boss', 0, -5.6, false);
  } else {
    sim.queue = buildQueue(sim.ring);
    if (sim.mode === 'daily') shuffleQueue(sim);
  }
  placeGadgets(sim);
}

function buildQueue(ring: number): EnemyKind[] {
  const c = ring % 6;
  const q: EnemyKind[] = [];
  const add = (k: EnemyKind, n: number) => {
    for (let i = 0; i < n; i++) q.push(k);
  };
  if (c === 0) add('mote', 18);
  else if (c === 1) {
    add('mote', 10);
    add('dart', 8);
  } else if (c === 2) {
    add('dart', 6);
    add('spire', 6);
    add('mote', 6);
  } else if (c === 3) {
    add('mote', 1);
    add('spire', 1);
    add('aegis', 1);
    add('spire', 1);
    add('aegis', 1);
    add('mote', 1);
    add('aegis', 1);
    add('spire', 1);
  } else if (c === 4) {
    add('wisp', 8);
    add('warden', 1);
    add('wisp', 8);
    add('dart', 6);
    add('mote', 6);
  }
  return q;
}

function capFor(ring: number): number {
  return [9, 11, 11, 9, 14, 1][ring % 6];
}

function intervalFor(ring: number): number {
  return [0.38, 0.34, 0.36, 0.4, 0.26, 1][ring % 6];
}

function threat(sim: Sim): number {
  return 1 + sim.ring * 0.18;
}

function rank(sim: Sim, id: UpgradeId): number {
  return sim.ranks[id] ?? 0;
}

function damageMul(sim: Sim): number {
  let m = 1 + 0.12 * rank(sim, 'keen');
  if (rank(sim, 'glass')) m *= 1.32;
  return m;
}

function speedOf(sim: Sim): number {
  const base = sim.aspect === 'pulse' ? 7.7 : sim.aspect === 'orbit' ? 7.25 : 7.15;
  return base * (1 + 0.08 * rank(sim, 'fleet'));
}

function tempo(sim: Sim): number {
  return 1 + 0.12 * rank(sim, 'tempo');
}

function rand(sim: Sim): number {
  sim.seed = (sim.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(sim.seed ^ (sim.seed >>> 15), 1 | sim.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function angleDiff(a: number, b: number): number {
  let d = a - b;
  d = ((d + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return d;
}

function inSector(px: number, pz: number, ox: number, oz: number, facing: number, range: number, arc: number): boolean {
  const dx = px - ox;
  const dz = pz - oz;
  const dist = Math.hypot(dx, dz);
  if (dist <= 0.001) return true;
  if (dist > range) return false;
  return Math.abs(angleDiff(Math.atan2(dz, dx), facing)) <= arc * 0.5;
}

function approachAngle(current: number, target: number, maxStep: number): number {
  const d = angleDiff(target, current);
  return current + Math.max(-maxStep, Math.min(maxStep, d));
}

function pushFloat(sim: Sim, x: number, z: number, text: string, kind: FloatText['kind']) {
  sim.floats.push({ id: sim.nextId++, x, z, text, life: 0.78, kind });
  if (sim.floats.length > 18) sim.floats.shift();
}

function decayFloats(sim: Sim, dt: number, banners: boolean) {
  for (const f of sim.floats) f.life -= dt;
  sim.floats = sim.floats.filter((f) => f.life > 0);
  if (!banners) return;
  sim.bannerT = Math.max(0, sim.bannerT - dt);
  if (sim.hintT > 0) sim.hintT -= dt;
}

function aimPlayer(sim: Sim, input: Input, _dt: number) {
  const p = sim.player;
  const target = pickLock(sim);
  sim.lockId = target?.id ?? 0;
  if (target) {
    p.facing = Math.atan2(target.z - p.z, target.x - p.x);
    return;
  }
  if (Math.hypot(input.moveX, input.moveZ) > 0.25 && p.dashT <= 0 && p.lungeT <= 0) {
    p.facing = Math.atan2(input.moveZ, input.moveX);
  }
}

function pickLock(sim: Sim): Actor | null {
  const p = sim.player;
  let nearest: Actor | null = null;
  let nearestD = Infinity;
  let current: Actor | null = null;
  let currentD = Infinity;
  for (const e of sim.enemies) {
    if (e.dead || e.dying > 0) continue;
    const d = Math.hypot(e.x - p.x, e.z - p.z);
    if (e.id === sim.lockId) {
      current = e;
      currentD = d;
    }
    if (!nearest || d < nearestD || (d === nearestD && e.id < nearest.id)) {
      nearest = e;
      nearestD = d;
    }
  }
  if (!nearest) return null;
  if (!current) return nearest;
  if (nearest.id !== current.id && nearestD < currentD * 0.82) return nearest;
  return current;
}

function stepPlayer(sim: Sim, input: Input, dt: number, canFight: boolean) {
  const p = sim.player;
  p.vx *= Math.exp(-9 * dt);
  p.vz *= Math.exp(-9 * dt);
  p.x += p.vx * dt;
  p.z += p.vz * dt;
  p.invuln = Math.max(0, p.invuln - dt);
  p.hurt = Math.max(0, p.hurt - dt);
  p.empowerT = Math.max(0, p.empowerT - dt);
  p.dashCd = Math.max(0, p.dashCd - dt);
  p.abilityCd = Math.max(0, p.abilityCd - dt);
  p.fireCd = Math.max(0, p.fireCd - dt);
  p.comboWindow = Math.max(0, p.comboWindow - dt);
  if (sim.spinBoost > 0) sim.spinBoost = Math.max(0, sim.spinBoost - dt);
  if (sim.linkCd > 0) sim.linkCd = Math.max(0, sim.linkCd - dt);

  aimPlayer(sim, input, dt);

  if (canFight && input.aspectSlot >= 0) {
    const next = input.aspectSlot >= 3
      ? ASPECT_ORDER[(ASPECT_ORDER.indexOf(sim.aspect) + 1) % 3]
      : ASPECT_ORDER[input.aspectSlot];
    if (next) switchAspect(sim, next);
  }

  if (canFight && input.dashPressed && p.dashCd <= 0 && p.dashT <= 0) beginDash(sim, input);

  if (p.dashT > 0) {
    p.dashT -= dt;
    p.x += Math.cos(p.dashAng) * 34 * dt;
    p.z += Math.sin(p.dashAng) * 34 * dt;
    if (rank(sim, 'trail') > 0) dropTrail(sim, dt);
    if (p.dashT <= 0) p.perfectUsed = false;
    return;
  }

  if (p.lungeT > 0) {
    stepLunge(sim, dt);
    return;
  }

  if (canFight && input.abilityPressed && p.abilityCd <= 0) releaseUltimate(sim);
  if (canFight) stepWeapons(sim, input, dt);

  const mv = Math.hypot(input.moveX, input.moveZ);
  if (mv > 0.04 && p.lungeT <= 0) {
    const slowm = p.heavyWind > 0 ? 0.38 : p.swingT > 0 ? 0.62 : 1;
    const sp = speedOf(sim) * slowm * Math.min(1, mv);
    p.x += (input.moveX / mv) * sp * dt;
    p.z += (input.moveZ / mv) * sp * dt;
  }
}

function beginDash(sim: Sim, input: Input) {
  const p = sim.player;
  let ang = p.facing;
  if (Math.hypot(input.moveX, input.moveZ) > 0.2) ang = Math.atan2(input.moveZ, input.moveX);
  else if (input.aimActive && Math.hypot(input.aimX, input.aimZ) > 0.2) ang = Math.atan2(input.aimZ, input.aimX);
  p.dashAng = ang;
  p.dashT = 0.15;
  const cd = Math.max(0.22, 0.86 * (1 - 0.15 * rank(sim, 'secondWind')) * (1 - 0.08 * rank(sim, 'tempo')));
  p.dashCd = cd;
  p.dashMax = cd;
  p.perfectUsed = false;
  p.swingT = 0;
  p.heavyWind = 0;
  p.lungeT = 0;
  sim.trailAcc = 0;
  sim.events.push({ t: 'dash', x: p.x, z: p.z, ang });
}

function dropTrail(sim: Sim, dt: number) {
  sim.trailAcc += dt;
  if (sim.trailAcc < 0.05) return;
  sim.trailAcc = 0;
  const trails = rank(sim, 'trail');
  sim.zones.push({
    x: sim.player.x,
    z: sim.player.z,
    r: 0.74,
    life: 0.36 + trails * 0.14,
    tick: 0,
    dmg: 6 + trails * 3,
  });
  if (sim.zones.length > 28) sim.zones.shift();
}

function releaseUltimate(sim: Sim) {
  if (sim.ult < sim.ultMax) return;
  const p = sim.player;
  sim.ult = 0;
  p.abilityCd = 0.45;
  p.abilityMax = 0.45;
  const elite = 130 + rank(sim, 'execute') * 45;
  for (const e of sim.enemies) {
    if (e.dead || e.dying > 0) continue;
    const trash = e.kind === 'mote' || e.kind === 'wisp' || e.kind === 'dart' || e.kind === 'spire';
    hurtEnemy(sim, e, trash && !e.elite ? 240 : elite, p.x, p.z, {
      heavy: true,
      breakShield: true,
      knock: 7,
      link: true,
      noChain: true,
    });
  }
  sim.events.push({ t: 'boom', x: p.x, z: p.z, r: sim.arenaR, color: 'gold' });
  sim.events.push({ t: 'execute', x: p.x, z: p.z });
  sim.hitstop = Math.max(sim.hitstop, 0.1);
  sim.shake = 1;
}

function stepLunge(sim: Sim, dt: number) {
  const p = sim.player;
  p.lungeT -= dt;
  p.x += Math.cos(p.lungeAng) * 23 * dt;
  p.z += Math.sin(p.lungeAng) * 23 * dt;
  p.facing = p.lungeAng;
  for (const e of sim.enemies) {
    if (e.dead || e.dying > 0 || p.lungeHit.includes(e.id)) continue;
    if (Math.hypot(e.x - p.x, e.z - p.z) < e.r + 1.15) {
      p.lungeHit.push(e.id);
      hurtEnemy(sim, e, 44, p.x, p.z, { empower: true, breakShield: true, knock: 5.5, heavy: true });
    }
  }
  cutRadius(sim, 1.35);
  if (p.lungeT <= 0) sim.events.push({ t: 'swing', x: p.x, z: p.z, ang: p.lungeAng, r: 2.4, arc: 1.2, color: 'gold' });
}

function enemyNear(sim: Sim, range: number): boolean {
  const p = sim.player;
  for (const e of sim.enemies) {
    if (e.dead || e.dying > 0) continue;
    if (Math.hypot(e.x - p.x, e.z - p.z) < range) return true;
  }
  return false;
}

function stepWeapons(sim: Sim, input: Input, dt: number) {
  const p = sim.player;
  const rate = tempo(sim);
  syncOrbiters(sim);
  if (p.swingT > 0) {
    const prev = p.swingT;
    p.swingT -= dt;
    const hitAt = p.swingDur * 0.42;
    if (!p.swingHit && prev >= hitAt && p.swingT < hitAt) {
      p.swingHit = true;
      resolveSwing(sim);
    }
    if (p.swingT <= 0) {
      p.swingT = 0;
      p.comboWindow = 0.5;
    }
    return;
  }
  const engaged = enemyNear(sim, 3.2);
  const pulse = (sim.aspect === 'pulse' ? 1 : 0) + rank(sim, 'crit');
  if (pulse > 0 && (input.attack || engaged) && p.fireCd <= 0) {
    fireFan(sim, pulse);
    p.fireMax = 0.28 / rate;
    p.fireCd = p.fireMax;
  }
  if (input.attack || engaged) startLight(sim, rate);
}

function startLight(sim: Sim, rate: number) {
  const p = sim.player;
  if (p.comboWindow > 0) p.swingStep = (p.swingStep + 1) % 3;
  else p.swingStep = 0;
  const durs = [0.16, 0.16, 0.28];
  p.swingDur = durs[p.swingStep] / rate;
  p.swingT = p.swingDur;
  p.swingHit = false;
  p.comboWindow = 0;
}

function lightProfile(_sim: Sim, step: number) {
  return [
    { dmg: 16, range: 3.3, arc: 1.7, knock: 2.4, finisher: false },
    { dmg: 18, range: 3.5, arc: 1.9, knock: 2.8, finisher: false },
    { dmg: 28, range: 3.9, arc: 2.2, knock: 4.2, finisher: true },
  ][step];
}

function resolveSwing(sim: Sim) {
  const p = sim.player;
  const prof = lightProfile(sim, p.swingStep);
  const color: Tint = sim.aspect === 'orbit' ? 'cyan' : 'gold';
  for (const e of sim.enemies) {
    if (e.dead || e.dying > 0) continue;
    if (inSector(e.x, e.z, p.x, p.z, p.facing, prof.range + e.r * 0.65, prof.arc)) {
      hurtEnemy(sim, e, prof.dmg, p.x, p.z, {
        empower: true,
        breakShield: prof.finisher,
        knock: prof.knock,
        heavy: prof.finisher,
      });
    }
  }
  cutProjectiles(sim, prof.range + 0.3, prof.arc);
  strikeGadgets(sim, prof.dmg);
  launchQi(sim, prof.dmg);
  sim.events.push({ t: 'swing', x: p.x, z: p.z, ang: p.facing, r: prof.range, arc: prof.arc, color });
}

function fireFan(sim: Sim, n: number) {
  const p = sim.player;
  const span = n <= 1 ? 0 : 0.42;
  for (let i = 0; i < n; i++) {
    const off = n <= 1 ? 0 : (i / (n - 1) - 0.5) * span * 2;
    const ang = p.facing + off;
    addProj(sim, {
      x: p.x + Math.cos(ang) * 0.55,
      z: p.z + Math.sin(ang) * 0.55,
      vx: Math.cos(ang) * 26,
      vz: Math.sin(ang) * 26,
      r: 0.18,
      dmg: 11,
      life: 0.58,
      friendly: true,
      pierce: 1,
      empower: false,
      breakShield: false,
      kind: 'bolt',
      bounces: 0,
      home: false,
    });
  }
  sim.events.push({ t: 'shoot', x: p.x, z: p.z, friendly: true });
}

function syncOrbiters(sim: Sim) {
  const want = (sim.aspect === 'orbit' ? 2 : 0) + rank(sim, 'fleet');
  let have = sim.orbiters.filter((o) => !o.temp).length;
  while (have < want) {
    sim.orbiters.push(makeOrb((have / Math.max(want, 1)) * Math.PI * 2, false));
    have += 1;
  }
}

function stepOrbiters(sim: Sim, dt: number, damage: boolean) {
  syncOrbiters(sim);
  const p = sim.player;
  const spin = (2.5 + (sim.spinBoost > 0 ? 3.4 : 0)) * dt;
  for (const o of sim.orbiters) {
    o.ang += spin;
    if (o.temp) o.life -= dt;
    if (!damage) continue;
    const x = p.x + Math.cos(o.ang) * 1.48;
    const z = p.z + Math.sin(o.ang) * 1.48;
    for (const e of sim.enemies) {
      if (e.dead || e.dying > 0) continue;
      const last = o.cool.get(e.id) ?? -10;
      if (sim.time - last < 0.38) continue;
      if (Math.hypot(e.x - x, e.z - z) < e.r + 0.32) {
        o.cool.set(e.id, sim.time);
        const raw = 6.5 * (o.temp ? 1.2 : 1) * (sim.spinBoost > 0 ? 1.25 : 1);
        hurtEnemy(sim, e, raw, x, z, { knock: 0.6, noChain: true, quiet: true });
      }
    }
  }
  sim.orbiters = sim.orbiters.filter((o) => !o.temp || o.life > 0);
  if (damage && rank(sim, 'chain') > 0 && sim.orbiters.length >= 2) linkOrbiters(sim, dt);
}

function stepEnemies(sim: Sim, dt: number) {
  for (const e of sim.enemies) {
    if (e.dead) continue;
    if (e.dying > 0) {
      e.dying -= dt;
      if (e.dying <= 0) e.dead = true;
      continue;
    }
    e.hurt = Math.max(0, e.hurt - dt);
    if (e.kind === 'aegis') {
      if (e.shieldBreak > 0) {
        e.shieldBreak -= dt;
        e.shield = 0;
        if (e.shieldBreak <= 0) e.shield = 1;
      }
    }
    e.vx *= Math.exp(-8 * dt);
    e.vz *= Math.exp(-8 * dt);
    e.x += e.vx * dt;
    e.z += e.vz * dt;
    if (e.broken > 0) {
      e.broken = Math.max(0, e.broken - dt);
      e.stun = Math.max(e.stun, e.broken);
      if (e.executeReady && e.brokenMax - e.broken >= 0.28) performExecute(sim, e);
      if (e.broken <= 0) {
        e.poise = e.poiseMax;
        e.executeReady = false;
      }
    }
    if (e.stun > 0) {
      e.stun -= dt;
      continue;
    }
    if (e.kind === 'boss') stepBoss(sim, e, dt);
    else if (e.kind === 'dart') stepDart(sim, e, dt);
    else if (e.kind === 'spire') stepSpire(sim, e, dt);
    else if (e.kind === 'warden') stepWarden(sim, e, dt);
    else if (e.kind === 'wisp') stepWisp(sim, e, dt);
    else stepChaser(sim, e, dt);
    contact(sim, e, dt);
  }
  sim.enemies = sim.enemies.filter((e) => !e.dead);
}

function stepChaser(sim: Sim, e: Actor, dt: number) {
  const p = sim.player;
  moveToward(e, p.x, p.z, e.speed, dt);
}

function stepWisp(sim: Sim, e: Actor, dt: number) {
  const p = sim.player;
  const ang = Math.atan2(p.z - e.z, p.x - e.x);
  const wob = Math.sin(sim.time * 6.2 + e.id) * 1.15;
  e.x += (Math.cos(ang) * e.speed + Math.cos(ang + Math.PI / 2) * wob) * dt;
  e.z += (Math.sin(ang) * e.speed + Math.sin(ang + Math.PI / 2) * wob) * dt;
  e.facing = ang;
}

function stepDart(sim: Sim, e: Actor, dt: number) {
  const p = sim.player;
  if (e.ai === 'skirmish') {
    e.aiT -= dt;
    strafe(e, p.x, p.z, 4.5, e.speed, dt, e.id % 2 === 0 ? 1 : -1);
    if (e.aiT <= 0) {
      e.ai = 'windup';
      e.aiT = 0.46;
      e.dashAng = Math.atan2(p.z - e.z, p.x - e.x);
      e.facing = e.dashAng;
      addHazard(sim, { kind: 'line', x: e.x, z: e.z, ang: e.facing, r: 6.4, life: 0.46, mode: 'warn', color: 'gold' });
    }
  } else if (e.ai === 'windup') {
    e.aiT -= dt;
    e.facing = e.dashAng;
    if (e.aiT <= 0) {
      e.ai = 'lunge';
      e.aiT = 0.26;
      e.touchCd = 0;
    }
  } else if (e.ai === 'lunge') {
    e.aiT -= dt;
    e.x += Math.cos(e.dashAng) * 16.5 * dt;
    e.z += Math.sin(e.dashAng) * 16.5 * dt;
    e.facing = e.dashAng;
    if (e.aiT <= 0) {
      e.ai = 'recover';
      e.aiT = 0.4;
    }
  } else {
    e.aiT -= dt;
    if (e.aiT <= 0) {
      e.ai = 'skirmish';
      e.aiT = 0.65 + rand(sim) * 0.55;
    }
  }
}

function stepSpire(sim: Sim, e: Actor, dt: number) {
  const p = sim.player;
  const dx = p.x - e.x;
  const dz = p.z - e.z;
  const d = Math.hypot(dx, dz) || 1;
  if (e.ai === 'aim') {
    e.aiT -= dt;
    const ang = Math.atan2(dz, dx);
    e.facing = ang;
    const h = sim.hazards.find((item) => item.id === e.mark);
    if (h) {
      h.ang = ang;
      h.x = e.x;
      h.z = e.z;
      h.r = Math.min(11, d);
      h.life = Math.max(h.life, 0.1);
    }
    e.x += (-dz / d) * e.speed * 0.45 * dt;
    e.z += (dx / d) * e.speed * 0.45 * dt;
    if (e.aiT <= 0) {
      const sp = 9.4;
      addProj(sim, {
        x: e.x + Math.cos(ang) * 0.7,
        z: e.z + Math.sin(ang) * 0.7,
        vx: Math.cos(ang) * sp,
        vz: Math.sin(ang) * sp,
        r: 0.26,
        dmg: e.special,
        life: 2.5,
        friendly: false,
        pierce: 1,
        empower: false,
        breakShield: false,
        kind: 'orb',
      });
      sim.events.push({ t: 'shoot', x: e.x, z: e.z, friendly: false });
      e.ai = 'move';
      e.aiT = 1.65;
      e.mark = 0;
    }
    return;
  }
  if (d < 6.1) {
    e.x -= (dx / d) * e.speed * dt;
    e.z -= (dz / d) * e.speed * dt;
  } else if (d > 9) {
    e.x += (dx / d) * e.speed * dt;
    e.z += (dz / d) * e.speed * dt;
  } else {
    e.x += (-dz / d) * e.speed * 0.85 * dt;
    e.z += (dx / d) * e.speed * 0.85 * dt;
  }
  e.facing = Math.atan2(dz, dx);
  e.aiT -= dt;
  if (e.aiT <= 0 && d < 13.5) {
    e.ai = 'aim';
    e.aiT = 0.4;
    const ang = Math.atan2(dz, dx);
    const h = addHazard(sim, {
      kind: 'line',
      x: e.x,
      z: e.z,
      ang,
      r: Math.min(d, 11),
      life: 0.5,
      mode: 'warn',
      color: 'gold',
    });
    e.mark = h.id;
  }
}

function stepWarden(sim: Sim, e: Actor, dt: number) {
  const p = sim.player;
  if (e.ai === 'slam') {
    e.aiT -= dt;
    e.facing = Math.atan2(p.z - e.z, p.x - e.x);
    if (e.aiT <= 0) {
      e.ai = 'move';
      e.aiT = 2.5;
    }
    return;
  }
  moveToward(e, p.x, p.z, e.speed, dt);
  e.aiT -= dt;
  if (e.aiT <= 0) {
    e.ai = 'slam';
    e.aiT = 0.78;
    let x = p.x;
    let z = p.z;
    const rad = Math.hypot(x, z);
    const maxR = sim.arenaR - 2.3;
    if (rad > maxR && rad > 0) {
      x = (x / rad) * maxR;
      z = (z / rad) * maxR;
    }
    addHazard(sim, {
      kind: 'circle',
      x,
      z,
      r: 2.6,
      delay: 0.78,
      life: 0.2,
      mode: 'once',
      dmg: e.special,
      color: 'ember',
    });
  }
}

function stepBoss(sim: Sim, b: Actor, dt: number) {
  const p = sim.player;
  if (b.phase === 1 && b.hp <= b.maxHp * 0.52) {
    b.phase = 2;
    sim.arenaR = 11.15;
    sim.banner = '蚀相';
    sim.sub = '星环开始收缩。翅膀展开了。';
    sim.bannerT = 1.7;
    b.ai = 'intro';
    b.aiT = 0.95;
    sim.events.push({ t: 'boom', x: b.x, z: b.z, r: 4.2, color: 'gold' });
    sim.hitstop = Math.max(sim.hitstop, 0.08);
    sim.shake = Math.min(1, sim.shake + 0.72);
  }
  if (b.phase === 2 && b.hp <= b.maxHp * 0.28) {
    b.phase = 3;
    sim.arenaR = 9.7;
    sim.banner = '归尘';
    sim.sub = '守望者完全展开。前摇更短，缺口仍在。';
    sim.bannerT = 1.8;
    b.ai = 'intro';
    b.aiT = 1.15;
    sim.events.push({ t: 'boom', x: b.x, z: b.z, r: 5.4, color: 'ember' });
    sim.hitstop = Math.max(sim.hitstop, 0.1);
    sim.shake = Math.min(1, sim.shake + 0.9);
  }
  if (b.ai !== 'charge' && b.ai !== 'chargeWind') {
    const want = Math.atan2(p.z - b.z, p.x - b.x);
    b.facing = approachAngle(b.facing, want, dt * (b.phase === 2 ? 2.5 : 1.85));
  }
  if (sim.grace > 0 || b.ai === 'intro') {
    if (b.ai === 'intro') {
      b.aiT -= dt;
      if (b.aiT <= 0 && sim.grace <= 0) {
        b.ai = 'idle';
        b.aiT = 0.55;
      }
    }
    return;
  }
  const dist = Math.hypot(p.x - b.x, p.z - b.z);
  if (b.ai !== 'charge' && b.ai !== 'chargeWind') {
    if (dist > 5.8) moveToward(b, p.x, p.z, b.speed, dt);
    else if (dist < 3.25) moveToward(b, p.x, p.z, -b.speed * 0.75, dt);
  }
  b.aiT -= dt;
  if (b.ai === 'chargeWind') {
    if (b.aiT <= 0) {
      b.ai = 'charge';
      b.aiT = 0.4;
    }
  } else if (b.ai === 'charge') {
    b.x += Math.cos(b.dashAng) * 20 * dt;
    b.z += Math.sin(b.dashAng) * 20 * dt;
    b.facing = b.dashAng;
    if (b.aiT <= 0) {
      b.ai = 'idle';
      b.aiT = b.phase === 2 ? 0.36 : 0.6;
    }
  } else if (b.ai === 'idle' && b.aiT <= 0) {
    const list = b.phase >= 3
      ? ['sweep', 'cross', 'ring', 'charge', 'orbs']
      : b.phase === 2
        ? ['sweep', 'orbs', 'ring', 'charge', 'summon']
        : ['sweep', 'ring', 'charge', 'summon'];
    const name = list[b.seq % list.length];
    b.seq += 1;
    startBossPattern(sim, b, name);
  } else if (b.aiT <= 0 && b.ai !== 'idle') {
    b.ai = 'idle';
    b.aiT = b.phase === 2 ? 0.34 : 0.55;
  }
}

function startBossPattern(sim: Sim, b: Actor, name: string) {
  const p = sim.player;
  if (name === 'sweep') {
    b.ai = 'sweep';
    b.aiT = b.phase === 2 ? 2.15 : 2.5;
    const toP = Math.atan2(p.z - b.z, p.x - b.x);
    addHazard(sim, {
      kind: 'sector',
      x: b.x,
      z: b.z,
      ang: toP - 1.35,
      r: b.phase === 2 ? 10.4 : 9.1,
      arc: b.phase === 2 ? 1.12 : 0.98,
      life: b.aiT,
      mode: 'dot',
      dmg: b.phase === 2 ? 11 : 9,
      follow: b.id,
      spin: b.phase === 2 ? 1.62 : 1.18,
      color: 'ember',
    });
    return;
  }
  if (name === 'ring') {
    b.ai = 'ring';
    b.aiT = 2.3;
    addHazard(sim, {
      kind: 'ring',
      x: b.x,
      z: b.z,
      ang: rand(sim) * Math.PI * 2,
      r: 1.6,
      inner: 0.45,
      gap: 1.08,
      expand: 6.3,
      life: 2.15,
      delay: 0.26,
      mode: 'once',
      dmg: 16 + sim.ring,
      follow: b.id,
      color: 'ember',
    });
    return;
  }
  if (name === 'charge') {
    b.ai = 'chargeWind';
    b.aiT = 0.56;
    const ang = Math.atan2(p.z - b.z, p.x - b.x);
    b.facing = ang;
    b.dashAng = ang;
    addHazard(sim, { kind: 'line', x: b.x, z: b.z, ang, r: 12, life: 0.56, mode: 'warn', color: 'gold' });
    return;
  }
  if (name === 'cross') {
    b.ai = 'cross';
    b.aiT = 1.7;
    const toP = Math.atan2(p.z - b.z, p.x - b.x);
    for (const offset of [0, Math.PI / 2]) {
      addHazard(sim, {
        kind: 'sector',
        x: b.x,
        z: b.z,
        ang: toP + offset,
        r: 10.2,
        arc: 0.42,
        life: 1.15,
        delay: 0.48,
        mode: 'once',
        dmg: 18,
        follow: b.id,
        color: 'gold',
      });
    }
    return;
  }
  if (name === 'summon') {
    b.ai = 'summon';
    b.aiT = 0.35;
    const n = b.phase === 2 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand(sim);
      const kind = b.phase === 2 && i === 0 ? 'spire' : 'dart';
      spawnEnemy(sim, kind, b.x + Math.cos(a) * 4.4, b.z + Math.sin(a) * 4.4, false);
    }
    return;
  }
  b.ai = 'orbs';
  b.aiT = 4.1;
  for (let i = 0; i < 2; i++) {
    addHazard(sim, {
      kind: 'circle',
      x: b.x,
      z: b.z,
      r: 0.82,
      life: 4.1,
      mode: 'dot',
      dmg: 8,
      follow: b.id,
      orbit: 3.35,
      orbitAng: i * Math.PI,
      spin: 1.75,
      color: 'violet',
    });
  }
}

function contact(sim: Sim, e: Actor, dt: number) {
  e.touchCd = Math.max(0, e.touchCd - dt);
  const p = sim.player;
  if (Math.hypot(e.x - p.x, e.z - p.z) > e.r + p.r + 0.04) return;
  if (e.touchCd > 0) return;
  let dmg = e.touch;
  if (e.ai === 'lunge') dmg = e.special;
  if (e.kind === 'boss' && e.ai === 'charge') dmg = Math.round(e.touch * 1.45);
  if (dmg <= 0) return;
  e.touchCd = e.ai === 'lunge' ? 0.48 : 0.7;
  hurtPlayer(sim, dmg, e.x, e.z);
}

function moveToward(e: Actor, tx: number, tz: number, speed: number, dt: number) {
  const dx = tx - e.x;
  const dz = tz - e.z;
  const len = Math.hypot(dx, dz) || 1;
  e.x += (dx / len) * speed * dt;
  e.z += (dz / len) * speed * dt;
  if (len > 0.04) e.facing = Math.atan2(dz, dx);
}

function strafe(e: Actor, px: number, pz: number, want: number, speed: number, dt: number, dir: number) {
  const dx = e.x - px;
  const dz = e.z - pz;
  const d = Math.hypot(dx, dz) || 1;
  const radial = d - want;
  const rx = dx / d;
  const rz = dz / d;
  e.x += (-rz * dir * speed - rx * radial * 1.7) * dt;
  e.z += (rx * dir * speed - rz * radial * 1.7) * dt;
  e.facing = Math.atan2(pz - e.z, px - e.x);
}

function stepProjectiles(sim: Sim, dt: number, edt: number) {
  for (const pr of sim.projectiles) {
    const step = pr.friendly ? dt : edt;
    pr.life -= step;
    if (pr.home && pr.friendly) steerQi(sim, pr, step);
    pr.x += pr.vx * step;
    pr.z += pr.vz * step;
    if (pr.friendly) {
      for (const e of sim.enemies) {
        if (e.dead || e.dying > 0 || pr.hit.includes(e.id)) continue;
        if (Math.hypot(e.x - pr.x, e.z - pr.z) <= e.r + pr.r) {
          pr.hit.push(e.id);
          hurtEnemy(sim, e, pr.dmg, pr.x, pr.z, {
            empower: pr.empower,
            breakShield: pr.breakShield,
            knock: pr.kind === 'lance' ? 3.4 : 1.4,
            heavy: pr.kind === 'lance',
          });
          pr.empower = false;
          if (pr.kind === 'bolt' && ricochet(sim, pr, e)) {
            /* keep the bolt alive and pointed at the next target */
          } else if (pr.hit.length >= pr.pierce) pr.life = 0;
        }
      }
    } else if (Math.hypot(sim.player.x - pr.x, sim.player.z - pr.z) <= sim.player.r + pr.r) {
      hurtPlayer(sim, pr.dmg, pr.x, pr.z);
      pr.life = 0;
    }
  }
  const limit = sim.arenaR + 3;
  sim.projectiles = sim.projectiles.filter((pr) => pr.life > 0 && Math.hypot(pr.x, pr.z) < limit);
}

function stepHazards(sim: Sim, dt: number) {
  for (const h of sim.hazards) {
    if (h.follow) {
      const host = sim.enemies.find((e) => e.id === h.follow);
      if (host) {
        if (h.orbit > 0) {
          h.orbitAng += h.spin * dt;
          h.x = host.x + Math.cos(h.orbitAng) * h.orbit;
          h.z = host.z + Math.sin(h.orbitAng) * h.orbit;
        } else {
          h.x = host.x;
          h.z = host.z;
          h.ang += h.spin * dt;
        }
      }
    } else if (h.spin) {
      h.ang += h.spin * dt;
    }
    if (h.expand) {
      h.inner += h.expand * dt;
      h.r += h.expand * dt;
    }
    if (h.role === 'bless') {
      h.tick -= dt;
      if (h.tick <= 0 && playerInside(sim, h)) {
        h.tick = 0.45;
        const p = sim.player;
        const before = p.hp;
        p.hp = Math.min(p.maxHp, p.hp + 4);
        p.empowerT = Math.max(p.empowerT, 0.35);
        if (p.hp > before) pushFloat(sim, p.x, p.z, '+4', 'heal');
      }
      continue;
    }
    if (h.role === 'pillar') continue;
    if (h.delay > 0) {
      h.delay -= dt;
      continue;
    }
    h.armed = true;
    h.life -= dt;
    if (h.mode === 'warn' || h.dmg <= 0) continue;
    if (h.mode === 'once') {
      if (!h.resolved && playerInside(sim, h)) {
        h.resolved = true;
        hurtPlayer(sim, h.dmg, h.x, h.z);
      }
    } else if (h.mode === 'dot') {
      h.tick -= dt;
      if (h.tick <= 0 && playerInside(sim, h)) {
        h.tick = 0.28;
        hurtPlayer(sim, h.dmg, h.x, h.z);
      }
    }
  }
  sim.hazards = sim.hazards.filter((h) => {
    if (h.role === 'bless') return true;
    if (h.role === 'pillar') return (h.hp ?? 0) > 0;
    return h.delay > 0 || h.life > 0;
  });
}

function playerInside(sim: Sim, h: Hazard): boolean {
  const p = sim.player;
  const dx = p.x - h.x;
  const dz = p.z - h.z;
  const d = Math.hypot(dx, dz);
  const ang = Math.atan2(dz, dx);
  if (h.kind === 'circle') return d < h.r + p.r * 0.25;
  if (h.kind === 'ring') {
    const inBand = d + p.r * 0.15 >= h.inner && d - p.r * 0.15 <= h.r;
    if (!inBand) return false;
    if (h.gap > 0 && Math.abs(angleDiff(ang, h.ang)) < h.gap * 0.5) return false;
    return true;
  }
  if (h.kind === 'sector') {
    if (d > h.r + p.r * 0.2) return false;
    return Math.abs(angleDiff(ang, h.ang)) <= h.arc * 0.5;
  }
  if (h.kind === 'line') {
    const side = Math.abs(-dx * Math.sin(h.ang) + dz * Math.cos(h.ang));
    const along = dx * Math.cos(h.ang) + dz * Math.sin(h.ang);
    return side < 0.62 && Math.abs(along) < h.r;
  }
  return false;
}

function stepZones(sim: Sim, dt: number) {
  for (const z of sim.zones) {
    z.life -= dt;
    z.tick -= dt;
    if (z.tick > 0) continue;
    z.tick = 0.18;
    for (const e of sim.enemies) {
      if (e.dead || e.dying > 0) continue;
      if (Math.hypot(e.x - z.x, e.z - z.z) < z.r + e.r) {
        hurtEnemy(sim, e, z.dmg, z.x, z.z, { noChain: true, quiet: true, knock: 0.3 });
      }
    }
    if (z.once) z.life = 0;
  }
  sim.zones = sim.zones.filter((z) => z.life > 0);
}

function stepPickups(sim: Sim, dt: number) {
  const p = sim.player;
  const magnetMul = 1 + rank(sim, 'magnet');
  for (const it of sim.pickups) {
    it.life -= dt;
    const d = Math.hypot(it.x - p.x, it.z - p.z) || 0.0001;
    if (it.kind === 'magnet' && d < p.r + 0.7) {
      for (const other of sim.pickups) {
        if (other !== it && other.kind === 'xp') {
          other.x = p.x;
          other.z = p.z;
        }
      }
      sim.events.push({ t: 'boom', x: p.x, z: p.z, r: 4.2, color: 'cyan' });
      it.life = 0;
      continue;
    }
    const reach = (it.kind === 'xp' ? 5.2 : 1.7) * magnetMul;
    if (d < reach) {
      const pull = (it.kind === 'xp' ? 22 : 8) * (1 - d / reach);
      it.x += ((p.x - it.x) / d) * pull * dt;
      it.z += ((p.z - it.z) / d) * pull * dt;
    }
    if (d < p.r + 0.55) {
      if (it.kind === 'xp') {
        sim.xp += it.amount;
        sim.ult = Math.min(sim.ultMax, sim.ult + 3);
      } else if (it.kind === 'heal') {
        const before = p.hp;
        p.hp = Math.min(p.maxHp, p.hp + it.amount);
        const got = Math.round(p.hp - before);
        if (got > 0) pushFloat(sim, p.x, p.z, `+${got}`, 'heal');
      }
      sim.events.push({ t: 'pickup', x: p.x, z: p.z });
      it.life = 0;
    }
  }
  sim.pickups = sim.pickups.filter((it) => it.life > 0);
}

function tryLevel(sim: Sim) {
  if (sim.phase !== 'combat' || sim.xp < sim.xpNext) return;
  sim.xp -= sim.xpNext;
  sim.level += 1;
  sim.xpNext = Math.round(sim.xpNext * 1.35 + 8);
  sim.levelUp = true;
  sim.phase = 'upgrade';
  sim.offers = makeOffers(sim);
  sim.banner = `升到 ${sim.level} 级`;
  sim.sub = '选一道立刻能看见的变化。';
  sim.bannerT = 1.4;
}

function separate(sim: Sim) {
  const list = sim.enemies.filter((e) => !e.dead && e.dying <= 0);
  const p = sim.player;
  for (const e of list) {
    const dx = p.x - e.x;
    const dz = p.z - e.z;
    const d = Math.hypot(dx, dz) || 0.0001;
    const min = p.r + e.r;
    if (d >= min) continue;
    const push = min - d;
    const ux = dx / d;
    const uz = dz / d;
    const heavy = e.kind === 'boss' || e.kind === 'warden';
    const share = heavy ? 0.92 : 0.6;
    p.x += ux * push * share;
    p.z += uz * push * share;
    e.x -= ux * push * (1 - share);
    e.z -= uz * push * (1 - share);
  }
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i];
      const b = list[j];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d = Math.hypot(dx, dz) || 0.0001;
      const min = a.r + b.r + 0.08;
      if (d >= min) continue;
      const push = (min - d) * 0.5;
      const ux = dx / d;
      const uz = dz / d;
      a.x -= ux * push;
      a.z -= uz * push;
      b.x += ux * push;
      b.z += uz * push;
    }
  }
}

function clampAll(sim: Sim) {
  clampActor(sim, sim.player);
  for (const e of sim.enemies) clampActor(sim, e);
}

function clampActor(sim: Sim, a: Actor) {
  const max = Math.max(0.5, sim.arenaR - a.r - 0.15);
  const d = Math.hypot(a.x, a.z);
  if (d > max) {
    a.x = (a.x / d) * max;
    a.z = (a.z / d) * max;
  }
}

function stepSpawner(sim: Sim, dt: number) {
  if (sim.grace > 0) {
    sim.grace -= dt;
    return;
  }
  if (sim.ring % 6 === 5) return;
  if (sim.queue.length === 0) return;
  const alive = sim.enemies.filter((e) => !e.dead && e.dying <= 0).length;
  if (alive >= capFor(sim.ring)) return;
  sim.spawnT -= dt;
  if (sim.spawnT > 0) return;
  sim.spawnT = intervalFor(sim.ring);
  const kind = sim.queue.shift();
  if (!kind) return;
  sim.spawnN += 1;
  const elite = sim.spawnN % 5 === 0 && kind !== 'wisp' && kind !== 'warden';
  const spot = spawnPoint(sim);
  spawnEnemy(sim, kind, spot.x, spot.z, elite);
}

function spawnPoint(sim: Sim): { x: number; z: number } {
  const p = sim.player;
  for (let i = 0; i < 8; i++) {
    const a = rand(sim) * Math.PI * 2;
    const rad = sim.arenaR - 1.4;
    const x = Math.cos(a) * rad;
    const z = Math.sin(a) * rad;
    if (Math.hypot(x - p.x, z - p.z) > 5.2) return { x, z };
  }
  return { x: sim.arenaR - 1.6, z: 0 };
}

function checkEnd(sim: Sim) {
  if (sim.grace > 0 || sim.queue.length > 0) return;
  if (sim.enemies.some((e) => !e.dead)) return;
  if (sim.ring % 6 === 5 && sim.mode === 'descent') beginCeremony(sim, 'win');
  else beginCeremony(sim, 'clear');
}

function beginCeremony(sim: Sim, kind: 'win' | 'clear') {
  sim.phase = 'ceremony';
  sim.ceremony = kind;
  sim.ceremonyT = kind === 'win' ? 1.25 : 0.82;
  sim.projectiles = [];
  sim.hazards = [];
  sim.zones = [];
  if (kind === 'win') {
    sim.banner = '星环重明';
    sim.sub = '坠落停在你的光里。';
  } else {
    sim.banner = '此环已定';
    sim.sub = sim.ringHits === 0 ? '无伤通过。光记下一笔。' : '选择一道要带走的光。';
    if (sim.ringHits === 0) sim.score += 220;
  }
  sim.bannerT = sim.ceremonyT;
}

function finishCeremony(sim: Sim) {
  if (sim.ceremony === 'win') {
    const timeBonus = Math.max(0, Math.round(2600 - sim.time * 2.6));
    const clean = Math.max(0, 900 - sim.hitsTaken * 70);
    sim.score += timeBonus + clean + 1200;
    sim.phase = 'victory';
    sim.banner = '星环重明';
    sim.bannerT = 0;
    return;
  }
  sim.phase = 'upgrade';
  sim.offers = makeOffers(sim);
}

export function switchAspect(sim: Sim, next: AspectId): boolean {
  if (sim.phase !== 'combat' || sim.linkCd > 0 || next === sim.aspect) return false;
  const p = sim.player;
  sim.aspect = next;
  sim.linkCd = 2.5;
  sim.links++;
  if (next !== 'orbit') sim.orbiters = sim.orbiters.filter((o) => o.temp);
  if (next === 'orbit' && !sim.orbiters.some((o) => !o.temp)) {
    sim.orbiters.push(makeOrb(0, false), makeOrb(Math.PI, false));
  }
  sim.events.push({ t: 'swap', x: p.x, z: p.z, kind: next });
  if (next === 'blade') {
    const range = 3.05;
    const arc = 1.15;
    for (const e of sim.enemies) {
      if (e.dead || e.dying > 0) continue;
      if (!inSector(e.x, e.z, p.x, p.z, p.facing, range, arc)) continue;
      hurtEnemy(sim, e, 34, p.x, p.z, { heavy: true, breakShield: true, knock: 5.5, link: true });
    }
    p.lungeT = 0.16;
    p.lungeAng = p.facing;
    p.lungeHit = [];
    sim.events.push({ t: 'swing', x: p.x, z: p.z, ang: p.facing, r: range, arc, color: 'gold' });
  } else if (next === 'orbit') {
    for (const e of sim.enemies) {
      if (e.dead || e.dying > 0) continue;
      if (Math.hypot(e.x - p.x, e.z - p.z) > 3.5 + e.r) continue;
      hurtEnemy(sim, e, 22, p.x, p.z, { heavy: true, breakShield: true, knock: 4.2, link: true });
    }
    sim.events.push({ t: 'boom', x: p.x, z: p.z, r: 3.5, color: 'cyan' });
  } else {
    const base = p.facing;
    for (let i = -2; i <= 2; i++) {
      const ang = base + i * 0.22;
      addProj(sim, {
        x: p.x + Math.cos(ang) * 0.5,
        z: p.z + Math.sin(ang) * 0.5,
        vx: Math.cos(ang) * 24,
        vz: Math.sin(ang) * 24,
        r: 0.2,
        life: 0.7,
        dmg: 16,
        friendly: true,
        pierce: 2,
        empower: false,
        breakShield: true,
        kind: 'bolt',
        bounces: 0,
        home: false,
      });
    }
    sim.events.push({ t: 'shoot', x: p.x, z: p.z, friendly: true });
  }
  if (rank(sim, 'execute') > 0) {
    for (const e of sim.enemies) {
      if (e.dead || e.dying > 0) continue;
      if (Math.hypot(e.x - p.x, e.z - p.z) > 2.8 + e.r) continue;
      hurtEnemy(sim, e, 8 + rank(sim, 'execute') * 6, p.x, p.z, { knock: 2, link: true, noChain: true });
    }
    sim.events.push({ t: 'boom', x: p.x, z: p.z, r: 2.8, color: 'gold' });
  }
  sim.hitstop = Math.max(sim.hitstop, 0.045);
  sim.shake = Math.min(1, sim.shake + 0.34);
  return true;
}

function shuffleQueue(sim: Sim) {
  const list = sim.queue;
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand(sim) * (i + 1));
    const tmp = list[i]!;
    list[i] = list[j]!;
    list[j] = tmp;
  }
}

export function placeGadgets(sim: Sim) {
  const c = sim.ring % 6;
  sim.gadget = '';
  sim.gadgetT = 0;
  if (c === 5) return;
  if (c === 0 || c === 4) {
    addHazard(sim, { kind: 'circle', x: 3.4, z: 0.4, r: 1.35, role: 'bless', life: 999, mode: 'dot', color: 'cyan' });
    addHazard(sim, { kind: 'circle', x: -2.8, z: -1.6, r: 1.2, role: 'bless', life: 999, mode: 'dot', color: 'gold' });
  }
  if (c === 2 || c === 4) {
    for (const [x, z] of [[4.2, 0.2], [-3.6, 2.4], [0.4, -4.4]] as const) {
      addHazard(sim, { kind: 'circle', x, z, r: 0.55, role: 'pillar', hp: 30, life: 999, mode: 'warn', color: 'gold' });
    }
  }
  if (c === 1 || c === 4) {
    sim.gadget = 'beam';
    sim.gadgetT = 2.4;
  }
  if (c === 3) {
    sim.gadget = 'rim';
    sim.gadgetT = 3.2;
  }
}

function stepGadgets(sim: Sim, dt: number) {
  if (sim.phase !== 'combat' || sim.grace > 0 || !sim.gadget) return;
  sim.gadgetT -= dt;
  if (sim.gadgetT > 0) return;
  if (sim.gadget === 'beam') {
    sim.gadgetT = 4.4;
    addHazard(sim, {
      kind: 'line',
      x: 0,
      z: 0,
      ang: rand(sim) * Math.PI,
      r: sim.arenaR,
      delay: 0.7,
      life: 0.28,
      mode: 'once',
      dmg: 14,
      color: 'gold',
    });
  } else if (sim.gadget === 'rim') {
    sim.gadgetT = 5.2;
    addHazard(sim, {
      kind: 'ring',
      x: 0,
      z: 0,
      r: sim.arenaR - 0.35,
      inner: sim.arenaR - 1.55,
      gap: 0.9,
      ang: rand(sim) * Math.PI * 2,
      delay: 0.75,
      life: 0.35,
      mode: 'once',
      dmg: 16,
      color: 'ember',
    });
  }
}

function strikeGadgets(sim: Sim, dmg: number) {
  const p = sim.player;
  for (const h of sim.hazards) {
    if (h.role !== 'pillar' || (h.hp ?? 0) <= 0) continue;
    if (!inSector(h.x, h.z, p.x, p.z, p.facing, 2.9, 1.7)) continue;
    h.hp = (h.hp ?? 0) - dmg;
    if (h.hp <= 0) detonatePillar(sim, h);
  }
}

function detonatePillar(sim: Sim, h: Hazard) {
  h.hp = 0;
  h.life = 0;
  for (const e of sim.enemies) {
    if (e.dead || e.dying > 0) continue;
    if (Math.hypot(e.x - h.x, e.z - h.z) > 2.7 + e.r) continue;
    hurtEnemy(sim, e, 24, h.x, h.z, { heavy: true, breakShield: true, knock: 4, link: true, noChain: true });
  }
  sim.events.push({ t: 'boom', x: h.x, z: h.z, r: 2.7, color: 'gold' });
  sim.hitstop = Math.max(sim.hitstop, 0.04);
  sim.shake = Math.min(1, sim.shake + 0.4);
}

function launchQi(sim: Sim, dmg: number) {
  const p = sim.player;
  const layers = rank(sim, 'resonance');
  addProj(sim, {
    x: p.x + Math.cos(p.facing) * 0.6,
    z: p.z + Math.sin(p.facing) * 0.6,
    vx: Math.cos(p.facing) * 16,
    vz: Math.sin(p.facing) * 16,
    r: 0.42 + layers * 0.12,
    life: 0.85,
    dmg: Math.round(dmg * (0.45 + 0.12 * layers)),
    friendly: true,
    pierce: 3,
    empower: false,
    breakShield: false,
    kind: 'lance',
    bounces: 0,
    home: true,
  });
}

function ricochet(sim: Sim, pr: Proj, from: Actor): boolean {
  const cap = rank(sim, 'crit');
  if (cap <= 0 || pr.bounces >= cap) return false;
  let best: Actor | null = null;
  let bestD = 6.5;
  for (const e of sim.enemies) {
    if (e.dead || e.dying > 0 || e.id === from.id || pr.hit.includes(e.id)) continue;
    const d = Math.hypot(e.x - pr.x, e.z - pr.z);
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  if (!best) return false;
  const ang = Math.atan2(best.z - pr.z, best.x - pr.x);
  const spd = Math.hypot(pr.vx, pr.vz) || 22;
  pr.vx = Math.cos(ang) * spd;
  pr.vz = Math.sin(ang) * spd;
  pr.bounces++;
  pr.life = Math.max(pr.life, 0.45);
  sim.events.push({ t: 'link', x: pr.x, z: pr.z, x2: best.x, z2: best.z });
  return true;
}

function steerQi(sim: Sim, pr: Proj, dt: number) {
  let best: Actor | null = null;
  let bestD = 8;
  for (const e of sim.enemies) {
    if (e.dead || e.dying > 0 || pr.hit.includes(e.id)) continue;
    const d = Math.hypot(e.x - pr.x, e.z - pr.z);
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  if (!best) return;
  const want = Math.atan2(best.z - pr.z, best.x - pr.x);
  const now = Math.atan2(pr.vz, pr.vx);
  const turn = Math.max(-1.5 * dt, Math.min(1.5 * dt, angleDiff(want, now)));
  const ang = now + turn;
  const spd = Math.hypot(pr.vx, pr.vz) || 16;
  pr.vx = Math.cos(ang) * spd;
  pr.vz = Math.sin(ang) * spd;
}

function linkOrbiters(sim: Sim, dt: number) {
  const prev = sim.time - dt;
  if (Math.floor(sim.time / 0.34) === Math.floor(Math.max(0, prev) / 0.34)) return;
  const p = sim.player;
  const a = sim.orbiters[0];
  const b = sim.orbiters[1];
  if (!a || !b) return;
  const ax = p.x + Math.cos(a.ang) * 1.48;
  const az = p.z + Math.sin(a.ang) * 1.48;
  const bx = p.x + Math.cos(b.ang) * 1.48;
  const bz = p.z + Math.sin(b.ang) * 1.48;
  sim.events.push({ t: 'link', x: ax, z: az, x2: bx, z2: bz });
  const dmg = 4 + rank(sim, 'chain') * 2;
  for (const e of sim.enemies) {
    if (e.dead || e.dying > 0) continue;
    if (distToSeg(e.x, e.z, ax, az, bx, bz) > 0.55 + e.r) continue;
    hurtEnemy(sim, e, dmg, ax, az, { quiet: true, knock: 0.2, noChain: true });
  }
}

function distToSeg(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const abx = bx - ax;
  const abz = bz - az;
  const len2 = abx * abx + abz * abz || 0.0001;
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / len2));
  return Math.hypot(px - (ax + abx * t), pz - (az + abz * t));
}

function notePoise(sim: Sim, e: Actor, opts: HurtOpts, raw: number) {
  if (e.poiseMax <= 0 || e.broken > 0) {
    if (e.executeReady) performExecute(sim, e);
    return;
  }
  let cut = raw * (opts.heavy ? 1.15 : 0.42);
  if (opts.link) cut += 34;
  if (opts.empower) cut += 18;
  e.poise -= cut;
  if (e.poise > 0) return;
  e.poise = 0;
  e.brokenMax = e.kind === 'boss' ? 2.15 : 1.55;
  e.broken = e.brokenMax;
  e.stun = e.broken;
  e.executeReady = true;
  sim.events.push({ t: 'break', x: e.x, z: e.z });
  sim.hitstop = Math.max(sim.hitstop, 0.07);
  sim.shake = Math.min(1, sim.shake + 0.55);
  pushFloat(sim, e.x, e.z, '失衡', 'info');
}

function performExecute(sim: Sim, e: Actor) {
  if (!e.executeReady || e.dead) return;
  e.executeReady = false;
  e.broken = Math.min(e.broken, 0.35);
  const chunk = e.kind === 'boss' ? Math.round(e.maxHp * 0.16) : Math.max(40, Math.round(e.maxHp * 0.62));
  hurtEnemy(sim, e, chunk, e.x, e.z, { final: true, knock: 2.2, noChain: true, execute: true });
  for (const other of sim.enemies) {
    if (other.id === e.id || other.dead || other.dying > 0) continue;
    if (Math.hypot(other.x - e.x, other.z - e.z) > 3.2 + other.r) continue;
    hurtEnemy(sim, other, 22, e.x, e.z, { knock: 3, noChain: true });
  }
  sim.executes++;
  sim.hitstop = Math.max(sim.hitstop, 0.14);
  sim.shake = 1;
  sim.events.push({ t: 'execute', x: e.x, z: e.z });
  pushFloat(sim, e.x, e.z, '处决', 'crit');
}

function makeOffers(sim: Sim): Offer[] {
  const pool = UPGRADES.filter((u) => rank(sim, u.id) < u.max);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand(sim) * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  const offers: Offer[] = [];
  for (const u of pool) {
    if (offers.length >= 3) break;
    offers.push({ type: 'upgrade', id: u.id });
  }
  while (offers.length < 3) offers.push({ type: 'heal', amount: 26 });
  if (sim.player.hp < sim.player.maxHp * 0.72 && rand(sim) < 0.62) {
    offers[2] = { type: 'heal', amount: 28 };
  }
  return offers;
}

export interface HurtOpts {
  empower?: boolean;
  breakShield?: boolean;
  knock?: number;
  heavy?: boolean;
  noChain?: boolean;
  quiet?: boolean;
  final?: boolean;
  link?: boolean;
  execute?: boolean;
}

export function hurtEnemy(sim: Sim, e: Actor, raw: number, srcX: number, srcZ: number, opts: HurtOpts): boolean {
  if (e.dead || e.dying > 0) return false;
  if (blocked(e, srcX, srcZ) && !opts.breakShield) {
    e.hurt = 0.08;
    sim.events.push({ t: 'clang', x: e.x, z: e.z });
    sim.score += 2;
    return false;
  }
  if (opts.breakShield && e.kind === 'aegis') {
    e.shield = 0;
    e.shieldBreak = 2.7;
  }
  const p = sim.player;
  let dmg = raw;
  if (!opts.final) {
    dmg *= damageMul(sim);
    if (opts.empower && p.empowerT > 0) {
      dmg *= 1.8;
      p.empowerT = 0;
    }
    const cr = rank(sim, 'crit') * 0.1;
    let crit = false;
    if (cr > 0 && rand(sim) < cr) {
      crit = true;
      dmg *= 1.8;
    }
    const ex = rank(sim, 'execute');
    if (ex > 0 && e.hp / e.maxHp < 0.35) dmg *= 1 + 0.45 * ex;
    dmg = Math.max(1, Math.round(dmg));
    applyEnemyDamage(sim, e, dmg, srcX, srcZ, opts, crit);
    return true;
  }
  dmg = Math.max(1, Math.round(dmg));
  applyEnemyDamage(sim, e, dmg, srcX, srcZ, opts, false);
  return true;
}

function applyEnemyDamage(sim: Sim, e: Actor, dmg: number, srcX: number, srcZ: number, opts: HurtOpts, crit: boolean) {
  e.hp -= dmg;
  e.hurt = 0.18;
  sim.dealt += dmg;
  const dx = e.x - srcX;
  const dz = e.z - srcZ;
  const len = Math.hypot(dx, dz) || 1;
  let knock = opts.knock ?? 3.1;
  if (e.kind === 'boss') knock *= 0.12;
  else if (e.kind === 'warden') knock *= 0.35;
  e.vx += (dx / len) * knock;
  e.vz += (dz / len) * knock;
  if (opts.heavy && e.kind !== 'boss') e.stun = Math.max(e.stun, 0.1);
  if (!opts.quiet) {
    sim.combo += 1;
    sim.comboT = 2.35;
    sim.maxCombo = Math.max(sim.maxCombo, sim.combo);
    sim.score += crit ? 14 : 5;
    sim.hitstop = Math.max(sim.hitstop, opts.heavy ? 0.084 : 0.048);
    sim.shake = Math.min(1, sim.shake + (opts.heavy ? 0.38 : 0.16));
    pushFloat(sim, e.x, e.z + 0.2, `${dmg}`, crit ? 'crit' : 'dmg');
    const leach = rank(sim, 'leech');
    if (leach > 0) {
      const heal = Math.min(8, dmg * (0.045 + 0.03 * leach));
      sim.player.hp = Math.min(sim.player.maxHp, sim.player.hp + heal);
    }
  } else {
    sim.score += 1;
  }
  sim.events.push({
    t: 'hit',
    x: e.x,
    z: e.z,
    crit,
    heavy: !!opts.heavy,
    target: 'enemy',
    quiet: opts.quiet,
  });
  if (!opts.quiet && !opts.execute) notePoise(sim, e, opts, dmg);
  if (e.hp <= 0) killEnemy(sim, e);
  else if (!opts.noChain && !opts.quiet) tryChain(sim, e, dmg);
}

function tryChain(sim: Sim, src: Actor, amount: number) {
  const rnk = rank(sim, 'chain');
  if (!rnk) return;
  let best: Actor | null = null;
  let bestD = 4.1 + rnk * 0.4;
  for (const e of sim.enemies) {
    if (e === src || e.dead || e.dying > 0) continue;
    const d = Math.hypot(e.x - src.x, e.z - src.z);
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  if (!best) return;
  hurtEnemy(sim, best, Math.max(1, Math.round(amount * (0.4 + 0.08 * rnk))), src.x, src.z, {
    final: true,
    noChain: true,
    quiet: true,
    knock: 1.1,
  });
  sim.events.push({ t: 'link', x: src.x, z: src.z, x2: best.x, z2: best.z });
}

function killEnemy(sim: Sim, e: Actor) {
  e.hp = 0;
  e.dying = e.kind === 'boss' ? 0.9 : 0.32;
  sim.kills += 1;
  const bonus = Math.round((e.kind === 'boss' ? 900 : 42) * threat(sim) * (e.elite ? 1.8 : 1));
  sim.score += bonus;
  sim.events.push({ t: 'kill', x: e.x, z: e.z, kind: e.kind });
  const trash = e.kind === 'mote' || e.kind === 'wisp' || e.kind === 'dart';
  sim.hitstop = Math.max(sim.hitstop, e.kind === 'boss' ? 0.12 : trash ? 0.02 : 0.05);
  sim.shake = Math.min(1, sim.shake + (e.kind === 'boss' ? 0.62 : 0.16));
  sim.ult = Math.min(sim.ultMax, sim.ult + (e.kind === 'boss' ? 40 : e.elite || e.kind === 'warden' ? 22 : 14));
  if (e.kind === 'boss') {
    for (const other of sim.enemies) {
      if (other !== e && !other.dead && other.dying <= 0) {
        other.hp = 0;
        other.dying = 0.28;
      }
    }
    sim.queue = [];
    sim.hazards = [];
    sim.projectiles = [];
    sim.events.push({ t: 'boom', x: e.x, z: e.z, r: 6, color: 'gold' });
  }
  const xp = e.kind === 'boss' ? 24 : e.kind === 'warden' ? 16 : e.elite ? 14 : 8;
  sim.pickups.push({ id: sim.nextId++, x: e.x, z: e.z, amount: xp, life: 16, kind: 'xp' });
  if (e.elite || e.kind === 'warden' || e.kind === 'boss' || rand(sim) < 0.12) {
    sim.pickups.push({
      id: sim.nextId++,
      x: e.x + 0.25,
      z: e.z,
      amount: e.kind === 'boss' ? 36 : e.kind === 'warden' ? 24 : 16,
      life: 16,
      kind: 'heal',
    });
  }
  if ((e.elite || e.kind === 'warden' || rand(sim) < 0.05) && e.kind !== 'boss') {
    sim.pickups.push({ id: sim.nextId++, x: e.x, z: e.z + 0.25, amount: 0, life: 12, kind: 'magnet' });
  }
}

export function hurtPlayer(sim: Sim, amount: number, srcX: number, srcZ: number) {
  if (sim.phase !== 'combat') return;
  const p = sim.player;
  if (p.hp <= 0) return;
  if (p.dashT > 0) {
    if (!p.perfectUsed) {
      p.perfectUsed = true;
      sim.perfects += 1;
      sim.slowT = Math.max(sim.slowT, 0.32);
      sim.hitstop = Math.max(sim.hitstop, 0.078);
      sim.shake = Math.min(1, sim.shake + 0.22);
      sim.score += 40;
      const flow = rank(sim, 'flow');
      if (flow >= 1) {
        p.empowerT = Math.max(p.empowerT, 2.4);
        p.dashCd = Math.max(0, p.dashCd - p.dashMax * 0.45);
        if (flow >= 2) p.hp = Math.min(p.maxHp, p.hp + 8);
      }
      pushFloat(sim, p.x, p.z, '完美', 'info');
      sim.events.push({ t: 'perfect', x: p.x, z: p.z });
      const echo = rank(sim, 'tempo');
      if (echo > 0) {
        sim.zones.push({
          x: p.x,
          z: p.z,
          r: 1.55,
          life: 0.95,
          tick: 0.62,
          dmg: 16 + echo * 6,
          once: true,
        });
      }
    }
    return;
  }
  if (p.invuln > 0) return;
  let dmg = amount;
  if (rank(sim, 'glass')) dmg *= 1.18;
  dmg *= 1 - 0.08 * rank(sim, 'guard');
  dmg = Math.max(1, Math.round(dmg));
  p.hp -= dmg;
  p.invuln = 0.46;
  p.hurt = 0.16;
  sim.hitsTaken += 1;
  sim.ringHits += 1;
  sim.combo = 0;
  sim.comboT = 0;
  sim.hitstop = Math.max(sim.hitstop, 0.05);
  sim.shake = Math.min(1, sim.shake + 0.55);
  pushFloat(sim, p.x, p.z, `-${dmg}`, 'dmg');
  sim.events.push({ t: 'hit', x: p.x, z: p.z, crit: false, heavy: false, target: 'player' });
  sim.events.push({ t: 'hurt' });
  const dx = p.x - srcX;
  const dz = p.z - srcZ;
  const len = Math.hypot(dx, dz) || 1;
  p.vx += (dx / len) * 4.2;
  p.vz += (dz / len) * 4.2;
  if (p.hp <= 0) {
    p.hp = 0;
    sim.phase = 'defeat';
    sim.events.push({ t: 'boom', x: p.x, z: p.z, r: 2.2, color: 'ember' });
  }
}

function blocked(e: Actor, srcX: number, srcZ: number): boolean {
  if (e.kind !== 'aegis' || e.shield <= 0) return false;
  const ang = Math.atan2(srcZ - e.z, srcX - e.x);
  return Math.abs(angleDiff(ang, e.facing)) < 1.15;
}

function cutProjectiles(sim: Sim, range: number, arc: number) {
  const p = sim.player;
  sim.projectiles = sim.projectiles.filter((pr) => {
    if (pr.friendly) return true;
    if (!inSector(pr.x, pr.z, p.x, p.z, p.facing, range, arc)) return true;
    sim.score += 10;
    sim.events.push({ t: 'clang', x: pr.x, z: pr.z });
    return false;
  });
}

function cutRadius(sim: Sim, radius: number) {
  const p = sim.player;
  sim.projectiles = sim.projectiles.filter((pr) => {
    if (pr.friendly) return true;
    if (Math.hypot(pr.x - p.x, pr.z - p.z) > radius) return true;
    sim.score += 10;
    sim.events.push({ t: 'clang', x: pr.x, z: pr.z });
    return false;
  });
}

function addProj(sim: Sim, part: Omit<Proj, 'id' | 'hit' | 'bounces' | 'home'> & Partial<Pick<Proj, 'bounces' | 'home'>>): Proj {
  const pr: Proj = { ...part, bounces: part.bounces ?? 0, home: part.home ?? false, id: sim.nextId++, hit: [] };
  sim.projectiles.push(pr);
  if (sim.projectiles.length > 48) sim.projectiles.shift();
  return pr;
}

function addHazard(sim: Sim, part: Partial<Hazard> & Pick<Hazard, 'kind' | 'x' | 'z'>): Hazard {
  const life = part.life ?? 0.2;
  const h: Hazard = {
    id: sim.nextId++,
    kind: part.kind,
    x: part.x,
    z: part.z,
    ang: part.ang ?? 0,
    r: part.r ?? 1,
    inner: part.inner ?? 0,
    arc: part.arc ?? 1,
    gap: part.gap ?? 0,
    life,
    max: part.max ?? life,
    delay: part.delay ?? 0,
    armed: false,
    dmg: part.dmg ?? 0,
    mode: part.mode ?? 'warn',
    follow: part.follow ?? 0,
    spin: part.spin ?? 0,
    expand: part.expand ?? 0,
    orbit: part.orbit ?? 0,
    orbitAng: part.orbitAng ?? 0,
    color: part.color ?? 'ember',
    resolved: false,
    tick: 0,
    hp: part.hp,
    role: part.role,
  };
  sim.hazards.push(h);
  if (sim.hazards.length > 24) sim.hazards.shift();
  return h;
}
