import { awardBadges, todayKey, type Sim } from './sim.ts';

const KEY = 'lumenfall.v1';

export type ShakeLevel = 'off' | 'soft' | 'full';
export type QualityLevel = 'high' | 'low';

export interface Save {
  bestDescent: number;
  bestAbyss: number;
  runs: number;
  wins: number;
  bestCombo: number;
  sound: boolean;
  shake: ShakeLevel;
  quality: QualityLevel;
  badges: string[];
  dailyKey: string;
  dailyBest: number;
  dailyHistory: Record<string, number>;
}

export function emptySave(): Save {
  return {
    bestDescent: 0,
    bestAbyss: 0,
    runs: 0,
    wins: 0,
    bestCombo: 0,
    sound: true,
    shake: 'soft',
    quality: 'high',
    badges: [],
    dailyKey: '',
    dailyBest: 0,
    dailyHistory: {},
  };
}

function finiteNonNegative(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;
}

function sanitizeDailyHistory(value: unknown): Record<string, number> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out: Record<string, number> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    if (typeof item === 'number' && Number.isFinite(item) && item >= 0) out[key] = item;
  }
  return out;
}

export function loadSave(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptySave();
    const parsed = JSON.parse(raw) as Partial<Save> | null;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return emptySave();
    const shake = parsed.shake === 'off' || parsed.shake === 'full' ? parsed.shake : 'soft';
    const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    const quality = parsed.quality === 'high' || parsed.quality === 'low' ? parsed.quality : (coarse ? 'low' : 'high');
    const badges = Array.isArray(parsed.badges) ? parsed.badges.filter((id) => typeof id === 'string') : [];
    const base = emptySave();
    return {
      ...base,
      bestDescent: finiteNonNegative(parsed.bestDescent, base.bestDescent),
      bestAbyss: finiteNonNegative(parsed.bestAbyss, base.bestAbyss),
      runs: finiteNonNegative(parsed.runs, base.runs),
      wins: finiteNonNegative(parsed.wins, base.wins),
      bestCombo: finiteNonNegative(parsed.bestCombo, base.bestCombo),
      sound: parsed.sound !== false,
      shake,
      quality,
      badges,
      dailyKey: typeof parsed.dailyKey === 'string' ? parsed.dailyKey : '',
      dailyBest: finiteNonNegative(parsed.dailyBest, 0),
      dailyHistory: sanitizeDailyHistory(parsed.dailyHistory),
    };
  } catch {
    return emptySave();
  }
}

export function writeSave(save: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* private mode or a full disk should not break the run */
  }
}

export function recordRun(save: Save, sim: Sim): Save {
  if (sim.settled) return save;
  sim.settled = true;
  const earned = awardBadges(sim);
  const badges = [...new Set([...save.badges, ...earned])];
  let dailyKey = save.dailyKey;
  let dailyBest = save.dailyBest;
  const dailyHistory = { ...save.dailyHistory };
  if (sim.mode === 'daily') {
    const day = sim.day || todayKey();
    if (dailyKey && dailyKey !== day) dailyHistory[dailyKey] = dailyBest;
    if (dailyKey !== day) dailyBest = sim.score;
    else dailyBest = Math.max(dailyBest, sim.score);
    dailyKey = day;
    dailyHistory[day] = dailyBest;
  }
  const next: Save = {
    ...save,
    runs: save.runs + 1,
    wins: save.wins + (sim.phase === 'victory' ? 1 : 0),
    bestCombo: Math.max(save.bestCombo, sim.maxCombo),
    bestDescent: sim.mode === 'descent' ? Math.max(save.bestDescent, sim.score) : save.bestDescent,
    bestAbyss: sim.mode === 'abyss' ? Math.max(save.bestAbyss, sim.score) : save.bestAbyss,
    badges,
    dailyKey,
    dailyBest,
    dailyHistory,
  };
  writeSave(next);
  return next;
}
