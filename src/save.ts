import type { Sim } from './sim.ts';

const KEY = 'lumenfall.v1';

export interface Save {
  bestDescent: number;
  bestAbyss: number;
  runs: number;
  wins: number;
  bestCombo: number;
  sound: boolean;
}

export function emptySave(): Save {
  return { bestDescent: 0, bestAbyss: 0, runs: 0, wins: 0, bestCombo: 0, sound: true };
}

export function loadSave(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptySave();
    const parsed = JSON.parse(raw) as Partial<Save>;
    return { ...emptySave(), ...parsed, sound: parsed.sound !== false };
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
  const next: Save = {
    ...save,
    runs: save.runs + 1,
    wins: save.wins + (sim.phase === 'victory' ? 1 : 0),
    bestCombo: Math.max(save.bestCombo, sim.maxCombo),
    bestDescent: sim.mode === 'descent' ? Math.max(save.bestDescent, sim.score) : save.bestDescent,
    bestAbyss: sim.mode === 'abyss' ? Math.max(save.bestAbyss, sim.score) : save.bestAbyss,
  };
  writeSave(next);
  return next;
}
