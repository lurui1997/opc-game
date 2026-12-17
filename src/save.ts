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

export function loadSave(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptySave();
    const parsed = JSON.parse(raw) as Partial<Save>;
    const shake = parsed.shake === 'off' || parsed.shake === 'full' ? parsed.shake : 'soft';
    const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    const quality = parsed.quality === 'high' || parsed.quality === 'low' ? parsed.quality : (coarse ? 'low' : 'high');
    const badges = Array.isArray(parsed.badges) ? parsed.badges.filter((id) => typeof id === 'string') : [];
    const dailyHistory = parsed.dailyHistory && typeof parsed.dailyHistory === 'object' ? parsed.dailyHistory : {};
    return {
      ...emptySave(),
      ...parsed,
      sound: parsed.sound !== false,
      shake,
      quality,
      badges,
      dailyKey: typeof parsed.dailyKey === 'string' ? parsed.dailyKey : '',
      dailyBest: typeof parsed.dailyBest === 'number' ? parsed.dailyBest : 0,
      dailyHistory,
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
