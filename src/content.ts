export type AspectId = 'blade' | 'orbit' | 'pulse';

export type UpgradeId =
  | 'keen'
  | 'fleet'
  | 'secondWind'
  | 'trail'
  | 'chain'
  | 'leech'
  | 'glass'
  | 'bulwark'
  | 'crit'
  | 'execute'
  | 'flow'
  | 'magnet'
  | 'resonance'
  | 'tempo'
  | 'guard';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  desc: string;
  max: number;
}

export const UPGRADES: UpgradeDef[] = [
  { id: 'keen', name: '锋芒', desc: '造成的伤害提高 12%。', max: 4 },
  { id: 'fleet', name: '迅步', desc: '移动速度提高 8%。', max: 3 },
  { id: 'secondWind', name: '再息', desc: '冲刺冷却缩短 15%。', max: 3 },
  { id: 'trail', name: '余烬', desc: '冲刺留下会灼伤敌人的余焰。', max: 2 },
  { id: 'chain', name: '链光', desc: '命中跃向附近敌人。环星之间会拉出持续伤害的光链。', max: 3 },
  { id: 'leech', name: '汲光', desc: '你造成的一部分伤害化为生命。', max: 2 },
  { id: 'glass', name: '琉璃', desc: '伤害提高 32%，但受到的伤害提高 18%。', max: 1 },
  { id: 'bulwark', name: '垒壁', desc: '最大生命提高 22，并立即回复等量生命。', max: 3 },
  { id: 'crit', name: '折光', desc: '脉冲光矢命中后弹向另一名敌人。层数增加弹射次数。', max: 3 },
  { id: 'execute', name: '终裁', desc: '处决伤害提高。切换连携技会额外炸开一圈震荡。', max: 2 },
  { id: 'flow', name: '顺流', desc: '完美闪避后，下一次攻击强化并返还冲刺。二层额外回复。', max: 2 },
  { id: 'magnet', name: '引潮', desc: '治疗光屑会从更远处被吸过来。', max: 2 },
  { id: 'resonance', name: '剑气', desc: '曜刃与环星的斩击放出追踪剑气。', max: 3 },
  { id: 'tempo', name: '残影', desc: '出招更快。完美闪避在原地留下延迟引爆的残影。', max: 3 },
  { id: 'guard', name: '守环', desc: '受到的伤害降低 8%。', max: 3 },
];

export type Offer =
  | { type: 'upgrade'; id: UpgradeId }
  | { type: 'heal'; amount: number };

export const ASPECTS: {
  id: AspectId;
  index: string;
  name: string;
  blurb: string;
  points: string[];
}[] = [
  {
    id: 'blade',
    index: '01',
    name: '曜刃',
    blurb: '宽弧三连，终结与重击都能劈开正面的盾。技能裂空斩会沿瞄准方向突进。',
    points: ['生命 112', '近身范围最大', '技能：裂空斩'],
  },
  {
    id: 'orbit',
    index: '02',
    name: '环星',
    blurb: '两颗星体绕着你旋转并持续造成伤害。技能在短时间里再召三颗，并加快旋转。',
    points: ['生命 100', '持续环绕伤害', '技能：增星'],
  },
  {
    id: 'pulse',
    index: '03',
    name: '脉冲',
    blurb: '按住攻击射出光矢，可射落敌方弹幕。重击贯虹会穿透一行敌人，技能星潮把周围推开。',
    points: ['生命 86', '远程，移速更快', '技能：星潮'],
  },
];

export const RINGS: { name: string; line: string }[] = [
  { name: '微茫', line: '站进共鸣光阵可以回能。先习惯斩击，再用 E 切换形态。' },
  { name: '疾羽', line: '能量光束会扫过战场。金线刺来时用冲刺穿过。' },
  { name: '远棘', line: '击碎晶柱会爆炸并削韧。远处的晶体仍会瞄准。' },
  { name: '坚壁', line: '外环会亮起危险带。正面的盾要绕后，或用重击与连携破开。' },
  { name: '涌潮', line: '光阵、晶柱和光束叠在一起。别被小光粒淹没。' },
  { name: '蚀核', line: '守望者分三相。打空韧性后处决，阶段切换时先看前摇。' },
];

export const RING_MOODS: { sky: string; ui: string }[] = [
  { sky: '#7ec8d4', ui: '#8ee7f2' },
  { sky: '#f0a0c4', ui: '#f3b4d2' },
  { sky: '#e7b15a', ui: '#e7c78a' },
  { sky: '#c9a6ff', ui: '#d2c0ff' },
  { sky: '#ff7a55', ui: '#ff8d68' },
  { sky: '#ffd0aa', ui: '#ffd7a1' },
];

export const CONTROLS: [string, string, string][] = [
  ['移动', 'W A S D 或方向键', '左侧摇杆'],
  ['瞄准', '自动锁定最近的敌人。按住鼠标左键改为指向光标', '攻击键自动锁定；右摇杆可手动'],
  ['攻击', '按住鼠标左键，或 J', '推动右摇杆，或点「斩」'],
  ['重击', '鼠标右键，或 K', '「重」'],
  ['冲刺', '空格或 Shift', '「冲」'],
  ['技能', 'Q', '「技」'],
  ['切换', 'E 或 Tab。战斗中也可按 1  2  3', '「换」，或 LB'],
  ['暂停', 'Esc', '右上角暂停'],
  ['构筑', '数字键 1  2  3', '点选卡牌'],
];

export const BESTIARY: [string, string][] = [
  ['尘', '直线走近。数量多时不要站在它们中间。'],
  ['羽', '绕圈后会停顿，金线标出刺击方向。冲刺有无敌。'],
  ['棘', '保持距离并射击。预警线还在摆动时躲开，或把光矢砍掉。'],
  ['壁', '盾面向你的一侧免疫普通斩击。绕后，或用重击与技能打破。'],
  ['潮', '又小又快，单独很脆。留出脚步，别被贴身叠在一起。'],
  ['巨像', '脚下会亮起一个圆。圆亮满之前离开。'],
  ['守望', '三相。扇形、光环、冲锋和十字斩都有前摇。打空韧性条后进入失衡，可以处决。'],
];

export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];

export function upgradeById(id: UpgradeId): UpgradeDef {
  const found = UPGRADES.find((u) => u.id === id);
  if (!found) throw new Error(id);
  return found;
}

export function offerCopy(offer: Offer, currentRank: number): { kicker: string; title: string; body: string } {
  if (offer.type === 'heal') {
    return { kicker: '回复', title: '凝光', body: `立即回复 ${offer.amount} 点生命。` };
  }
  const def = upgradeById(offer.id);
  const next = currentRank + 1;
  return {
    kicker: `${ROMAN[next]} / ${ROMAN[def.max]}`,
    title: def.name,
    body: def.desc,
  };
}
