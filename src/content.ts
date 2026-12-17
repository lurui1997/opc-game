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
  { id: 'fleet', name: '环星', desc: '多一颗环星绕身旋转，移动也更快。', max: 3 },
  { id: 'secondWind', name: '再息', desc: '冲刺冷却缩短 15%。', max: 3 },
  { id: 'trail', name: '余烬', desc: '冲刺留下会灼伤敌人的余焰。', max: 2 },
  { id: 'chain', name: '链光', desc: '命中会跳出闪电，环星之间拉出持续伤害的光链。', max: 3 },
  { id: 'leech', name: '汲光', desc: '你造成的一部分伤害化为生命。', max: 2 },
  { id: 'glass', name: '琉璃', desc: '伤害提高 32%，但受到的伤害提高 18%。', max: 1 },
  { id: 'bulwark', name: '垒壁', desc: '最大生命提高 22，并立即回复等量生命。', max: 3 },
  { id: 'crit', name: '脉冲', desc: '自动射出脉冲光矢。层数增加数量，并让光矢弹向下一只敌人。', max: 3 },
  { id: 'execute', name: '终裁', desc: '处决和大招对精英、守望者的伤害提高。', max: 2 },
  { id: 'flow', name: '顺流', desc: '完美闪避后，下一次攻击强化并返还冲刺。二层额外回复。', max: 2 },
  { id: 'magnet', name: '引潮', desc: '星尘经验球从更远处高速飞入体内。', max: 2 },
  { id: 'resonance', name: '剑气', desc: '自动剑气变得更宽，并更坚决地追着敌人。', max: 3 },
  { id: 'tempo', name: '律动', desc: '出手更快，冲刺冷却也更短。完美闪避留下延迟残影。', max: 3 },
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
  { name: '微茫', line: '走位收割。星尘会自己飞过来，经验满了就选一张卡。' },
  { name: '疾羽', line: '能量光束会扫过。红圈亮起时用冲刺穿过。' },
  { name: '远棘', line: '砍碎晶柱会爆炸。走圈把小怪聚到一起。' },
  { name: '坚壁', line: '外环会亮起危险带。大招和自动火力会打空韧性。' },
  { name: '涌潮', line: '怪群更密。吸干经验球，让武器叠满。' },
  { name: '蚀核', line: '守望者。躲开红圈，火力打空韧性后自动处决。大招可以削掉一大截。' },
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
  ['攻击', '自动。始终砍向最近的敌人', '自动'],
  ['冲刺', '空格、Shift，或鼠标右键', '「冲」'],
  ['大招', 'Q。杀敌和吸球充能', '「大招」'],
  ['暂停', 'Esc', '右上角暂停'],
  ['构筑', '数字键 1  2  3', '点选卡牌'],
];

export const BESTIARY: [string, string][] = [
  ['尘', '直线走近。数量多时不要站在它们中间。'],
  ['羽', '绕圈后会停顿，金线标出刺击方向。冲刺有无敌。'],
  ['棘', '保持距离并射击。预警线还在摆动时躲开，或把光矢砍掉。'],
  ['壁', '盾面向你的一侧免疫普通斩击。绕后，或用大招与密集火力打破。'],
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
