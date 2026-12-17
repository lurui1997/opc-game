import '@fontsource/outfit/latin-300.css';
import '@fontsource/outfit/latin-400.css';
import '@fontsource/outfit/latin-500.css';
import '@fontsource/syne/latin-700.css';
import '@fontsource/syne/latin-800.css';
import './style.css';
import { AudioBus } from './audio.ts';
import { InputController, type RawInput } from './input.ts';
import { createView } from './render.ts';
import { loadSave, recordRun, writeSave, type Save } from './save.ts';
import { STEP, acceptOffer, coolShake, createSim, dailySeed, debugScene, debugWipe, stepSim, todayKey, type Input, type Mode, type Sim } from './sim.ts';
import type { AspectId } from './content.ts';
import { GameUI } from './ui.ts';

const root = document.querySelector<HTMLElement>('#game');
if (!root) throw new Error('missing #game');

const audio = new AudioBus();
let save: Save = loadSave();
let sim: Sim | null = null;
audio.setMuted(!save.sound);

const view = createView(root);
const input = new InputController({
  onPause: () => {
    if (!sim) {
      if (ui.screen === 'help') ui.closeHelp();
      return;
    }
    if (sim.phase === 'upgrade' || sim.phase === 'victory' || sim.phase === 'defeat') return;
    if (ui.screen === 'pause') ui.show('play');
    else if (ui.screen === 'play') ui.show('pause');
    else if (ui.screen === 'help') ui.closeHelp();
  },
  onDigit: (index) => {
    if (sim?.phase === 'upgrade' && ui.screen === 'upgrade') choose(index);
  },
  onMute: () => toggleSound(),
});

const ui = new GameUI(root, {
  start: (mode, aspect) => begin(mode, aspect),
  offer: (index) => choose(index),
  retry: () => {
    if (!sim) return;
    begin(sim.mode, sim.aspect);
  },
  title: () => {
    settle();
    sim = null;
    view?.setAspect(null);
    ui.show('title');
  },
  sound: () => toggleSound(),
  shake: () => toggleShake(),
  quality: () => toggleQuality(),
});
view?.setShake(save.shake);
view?.setQuality(save.quality);
input.bindTouch(root);

if (!view) ui.show('fail');

const scene = import.meta.env.DEV ? new URLSearchParams(location.search).get('scene') : null;
if (view && scene && (scene === 'boss' || scene === 'swarm' || scene === 'upgrade')) {
  begin('descent', 'blade');
  if (sim) debugScene(sim, scene);
}

window.addEventListener('lumenfall-wipe', () => {
  if (import.meta.env.DEV && sim) debugWipe(sim);
});
if (import.meta.env.DEV) {
  Object.defineProperty(window, '__sim', { get: () => sim });
  Object.assign(window, {
    __step(n: number, auto = true) {
      if (!sim || !view) return;
      for (let i = 0; i < n; i++) {
        const t = sim.time;
        stepSim(sim, {
          moveX: Math.cos(t * 1.3),
          moveZ: Math.sin(t * 1.3),
          aimX: 0,
          aimZ: 0,
          aimActive: false,
          attack: false,
          heavyPressed: false,
          dashPressed: i % 70 === 20,
          abilityPressed: false,
          aspectSlot: -1,
        }, STEP);
        if (auto && sim.phase === 'upgrade') acceptOffer(sim, 0);
      }
      for (const ev of sim.events) view.burst(ev);
      sim.events.length = 0;
      view.update(sim, STEP, performance.now() / 1000);
      ui.sync(sim, save, {
        touch: input.touchMode,
        sound: !audio.muted,
        project: (x, y, z) => view.toScreen(x, y, z),
      });
    },
  });
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && sim && ui.screen === 'play' && sim.phase === 'combat') ui.show('pause');
});
window.addEventListener('pointerdown', () => audio.resume(), { once: false });

let acc = 0;
let last = performance.now();

function frame(now: number) {
  const real = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (view && sim && !ui.holding) {
    const raw = aimWithMouse(input.capture());
    let live = true;
    acc += real;
    let steps = 0;
    while (acc >= STEP && steps < 5) {
      const used = stepSim(sim, toInput(raw, live), STEP);
      if (used) live = false;
      acc -= STEP;
      steps += 1;
    }
    if (!live) input.consumeEdges();
    coolShake(sim, real);
    for (const ev of sim.events) {
      audio.play(ev);
      view.burst(ev);
    }
    sim.events.length = 0;
    if (sim.phase === 'victory' || sim.phase === 'defeat') settle();
  } else {
    acc = 0;
  }
  audio.update(sim?.combo ?? 0, ui.holding || ui.screen === 'upgrade', musicMood(sim));
  view?.update(sim, real, now / 1000);
  view?.noteFrame(real);
  ui.sync(sim, save, {
    touch: input.touchMode,
    sound: !audio.muted,
    project: (x, y, z) => view?.toScreen(x, y, z) ?? null,
  });
  requestAnimationFrame(frame);
}

if (view) requestAnimationFrame(frame);

function begin(mode: Mode, aspect: AspectId) {
  settle();
  audio.resume();
  const day = todayKey();
  sim = createSim(aspect, mode, mode === 'daily' ? dailySeed(day) : (Math.random() * 1e9) | 0);
  if (mode === 'daily') sim.day = day;
  ui.remember(mode);
  view?.setAspect(aspect);
  ui.show('play');
}

function choose(index: number) {
  if (!sim || sim.phase !== 'upgrade') return;
  audio.ui();
  acceptOffer(sim, index);
}

function settle() {
  if (!sim) return;
  save = recordRun(save, sim);
}

function toggleShake() {
  const next = save.shake === 'off' ? 'soft' : save.shake === 'soft' ? 'full' : 'off';
  save = { ...save, shake: next };
  writeSave(save);
  view?.setShake(next);
  audio.ui();
}

function toggleQuality() {
  const next = save.quality === 'high' ? 'low' : 'high';
  save = { ...save, quality: next };
  writeSave(save);
  view?.setQuality(next);
  audio.ui();
}

function toggleSound() {
  audio.resume();
  audio.setMuted(!audio.muted);
  save = { ...save, sound: !audio.muted };
  writeSave(save);
  audio.ui();
}

function aimWithMouse(raw: RawInput): RawInput {
  return raw;
}

function toInput(raw: RawInput, edges: boolean): Input {
  return {
    moveX: raw.moveX,
    moveZ: raw.moveZ,
    aimX: raw.aimX,
    aimZ: raw.aimZ,
    aimActive: raw.aimActive,
    attack: raw.attack,
    heavyPressed: edges && raw.heavyPressed,
    dashPressed: edges && raw.dashPressed,
    abilityPressed: edges && raw.abilityPressed,
    aspectSlot: edges && raw.aspectSlot >= 0 ? raw.aspectSlot : -1,
  };
}

function musicMood(sim: Sim | null): 'calm' | 'surge' | 'boss' {
  if (!sim || sim.phase !== 'combat') return 'calm';
  const boss = sim.enemies.find((e) => e.kind === 'boss' && !e.dead);
  if (boss) return boss.phase >= 2 ? 'boss' : 'surge';
  return sim.ring % 6 >= 3 ? 'surge' : 'calm';
}
