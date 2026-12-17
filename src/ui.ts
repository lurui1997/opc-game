import { ASPECTS, BESTIARY, CONTROLS, RINGS, offerCopy, type AspectId } from './content.ts';
import { awardBadges, grade, todayKey, type Mode, type Sim } from './sim.ts';
import type { QualityLevel, Save, ShakeLevel } from './save.ts';

export type Screen = 'title' | 'help' | 'aspect' | 'play' | 'pause' | 'upgrade' | 'result' | 'fail';

export interface UIHandlers {
  start: (mode: Mode, aspect: AspectId) => void;
  offer: (index: number) => void;
  retry: () => void;
  title: () => void;
  sound: () => void;
  shake: () => void;
  quality: () => void;
}

interface SyncOpts {
  touch: boolean;
  sound: boolean;
  project: (x: number, y: number, z: number) => { x: number; y: number } | null;
}

export class GameUI {
  screen: Screen = 'title';

  get holding(): boolean {
    return this.screen === 'pause'
      || this.screen === 'title'
      || this.screen === 'aspect'
      || this.screen === 'result'
      || this.screen === 'fail'
      || (this.screen === 'help' && this.helpBack === 'pause');
  }
  private pending: Mode = 'descent';
  private helpBack: Screen = 'title';
  private offerKey = '';
  private resultSim: Sim | null = null;
  private hpLag = 1;
  private readonly root: HTMLElement;
  private readonly handlers: UIHandlers;

  constructor(root: HTMLElement, handlers: UIHandlers) {
    this.root = root;
    this.handlers = handlers;
    root.insertAdjacentHTML('beforeend', markup());
    this.bind();
    this.show('title');
  }

  show(screen: Screen) {
    this.screen = screen;
    this.root.querySelectorAll<HTMLElement>('.screen').forEach((el) => {
      el.classList.toggle('is-on', el.dataset.screen === screen);
    });
    const hud = this.el<HTMLElement>('#hud');
    hud.hidden = screen === 'title' || screen === 'help' || screen === 'aspect' || screen === 'result' || screen === 'fail';
    this.el<HTMLElement>('#touch').hidden = screen !== 'play';
  }

  openHelp(from: Screen) {
    this.helpBack = from;
    this.show('help');
  }

  closeHelp() {
    this.show(this.helpBack);
  }

  remember(mode: Mode) {
    this.pending = mode;
  }

  chooseMode(mode: Mode) {
    this.pending = mode;
    this.el<HTMLElement>('#aspect-mode').textContent = mode === 'daily'
      ? '每日挑战 · 今日种子固定'
      : mode === 'descent'
        ? '坠环 · 六环与守望者'
        : '深渊 · 环不会终止';
    this.show('aspect');
  }

  sync(sim: Sim | null, save: Save, opts: SyncOpts) {
    this.el<HTMLElement>('#touch').classList.toggle('is-on', opts.touch && this.screen === 'play');
    this.paintSound(opts.sound);
    this.paintShake(save.shake);
    this.paintQuality(save.quality);
    if (this.screen === 'title') {
      const descent = save.bestDescent > 0 ? `坠环 ${save.bestDescent}` : '坠环尚无记录';
      const abyss = save.bestAbyss > 0 ? `深渊 ${save.bestAbyss}` : '深渊尚无记录';
      const day = todayKey();
      const daily = save.dailyKey === day && save.dailyBest > 0 ? `今日 ${save.dailyBest}` : '今日尚无记录';
      this.el('#best-line').textContent = `${descent}  ·  ${abyss}  ·  ${daily}`;
      const owned = save.badges.map((id) => BADGE_NAME[id] ?? id);
      this.el('#badge-line').textContent = owned.length ? owned.join('  ·  ') : '尚未获得徽章';
    }
    if (!sim) {
      this.el<HTMLElement>('#banner').hidden = true;
      this.el<HTMLElement>('#hint').hidden = true;
      this.clearFloats();
      return;
    }
    if ((sim.phase === 'victory' || sim.phase === 'defeat') && this.resultSim !== sim) {
      this.fillResult(sim);
      this.resultSim = sim;
      this.show('result');
    } else if (sim.phase === 'upgrade' && this.screen === 'play') {
      this.renderOffers(sim);
      this.show('upgrade');
    } else if (sim.phase === 'combat' && this.screen === 'upgrade') {
      this.show('play');
    }
    this.paintHud(sim);
    this.paintFloats(sim, opts.project);
  }

  private paintHud(sim: Sim) {
    const p = sim.player;
    const ratio = p.maxHp > 0 ? p.hp / p.maxHp : 0;
    this.hpLag += (ratio - this.hpLag) * 0.12;
    this.el<HTMLElement>('#hp-fill').style.transform = `scaleX(${Math.max(0, ratio)})`;
    this.el<HTMLElement>('#hp-lag').style.transform = `scaleX(${Math.max(ratio, this.hpLag)})`;
    this.el('#hp-num').textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`;
    this.el('#score').textContent = sim.score.toLocaleString('zh-CN');
    const cycle = sim.ring % 6;
    const prefix = sim.mode === 'daily' ? `每日 ${sim.day || todayKey()} · ` : sim.mode === 'abyss' ? '深渊 · ' : '';
    this.el('#ring-name').textContent = `${prefix}第 ${sim.ring + 1} 环 · ${RINGS[cycle].name}`;
    this.el('#aspect-name').textContent = ASPECTS.find((a) => a.id === sim.aspect)?.name ?? '';
    this.root.querySelectorAll<HTMLElement>('#pips i').forEach((pip, i) => {
      pip.classList.toggle('done', i < cycle || (sim.phase === 'victory' && i <= cycle));
      pip.classList.toggle('now', i === cycle && sim.phase !== 'victory');
    });
    const boss = sim.enemies.find((e) => e.kind === 'boss' && !e.dead);
    const bossBar = this.el<HTMLElement>('#boss');
    bossBar.hidden = !boss;
    const poise = this.el<HTMLElement>('#boss-poise');
    if (boss) {
      this.el<HTMLElement>('#boss-fill').style.transform = `scaleX(${Math.max(0, boss.hp / boss.maxHp)})`;
      const phase = boss.phase >= 3 ? '守望者 · 归尘' : boss.phase === 2 ? '守望者 · 蚀相' : '守望者';
      this.el('#boss-label').textContent = boss.broken > 0 ? `${phase} · 失衡` : phase;
      poise.hidden = boss.poiseMax <= 0;
      const ratio = boss.poiseMax > 0 ? (boss.broken > 0 ? 0 : boss.poise / boss.poiseMax) : 0;
      this.el<HTMLElement>('#poise-fill').style.transform = `scaleX(${Math.max(0, ratio)})`;
    } else {
      poise.hidden = true;
    }
    const combo = this.el<HTMLElement>('#combo');
    combo.hidden = sim.combo < 2;
    this.el('#combo-num').textContent = String(sim.combo);
    const banner = this.el<HTMLElement>('#banner');
    banner.hidden = sim.bannerT <= 0;
    this.el('#banner-title').textContent = sim.banner;
    this.el('#banner-sub').textContent = sim.sub;
    this.el<HTMLElement>('#hint').hidden = sim.hintT <= 0 || this.screen !== 'play';
    const hurt = Math.min(1, p.hurt * 5);
    const low = ratio < 0.3 ? 0.45 : 0;
    this.el<HTMLElement>('#hurt').style.opacity = String(Math.max(hurt, low));
    this.paintCd('#cd-dash', p.dashCd, p.dashMax);
    this.paintCd('#cd-ability', p.abilityCd, p.abilityMax);
    this.paintCd('#cd-attack', sim.aspect === 'pulse' ? p.fireCd : 0, sim.aspect === 'pulse' ? p.fireMax : 1);
    this.paintCd('#cd-heavy', p.heavyWind, 0.32);
    this.paintCd('#cd-swap', sim.linkCd, 2.5);
  }

  private paintCd(sel: string, remain: number, max: number) {
    const el = this.root.querySelector<HTMLElement>(sel);
    if (!el) return;
    const ratio = max > 0 ? Math.min(1, Math.max(0, remain / max)) : 0;
    el.style.setProperty('--p', String(ratio));
  }

  private renderOffers(sim: Sim) {
    const key = sim.offers.map((o) => (o.type === 'heal' ? `h${o.amount}` : o.id)).join('|');
    if (key === this.offerKey) return;
    this.offerKey = key;
    const wrap = this.el('#offers');
    wrap.replaceChildren();
    sim.offers.forEach((offer, index) => {
      const copy = offerCopy(offer, offer.type === 'upgrade' ? (sim.ranks[offer.id] ?? 0) : 0);
      const btn = document.createElement('button');
      btn.className = 'card';
      btn.type = 'button';
      btn.innerHTML = `<i>${index + 1}</i><strong>${copy.title}</strong><em>${copy.kicker}</em><p>${copy.body}</p>`;
      btn.addEventListener('click', () => this.handlers.offer(index));
      wrap.append(btn);
    });
  }

  private fillResult(sim: Sim) {
    const win = sim.phase === 'victory';
    this.el('#result-kicker').textContent = win ? '星环重明' : '光熄灭了';
    this.el('#result-grade').textContent = grade(sim);
    this.el('#result-grade').dataset.grade = grade(sim);
    this.el('#result-heading').textContent = win ? '你走完了坠落。' : `停在第 ${sim.ring + 1} 环 · ${RINGS[sim.ring % 6].name}`;
    const rows: [string, string][] = [
      ['得分', sim.score.toLocaleString('zh-CN')],
      ['击败', String(sim.kills)],
      ['最高连击', String(sim.maxCombo)],
      ['受击', String(sim.hitsTaken)],
      ['完美闪避', String(sim.perfects)],
      ['造成伤害', Math.round(sim.dealt).toLocaleString('zh-CN')],
      ['用时', formatTime(sim.time)],
      ['形态', ASPECTS.find((a) => a.id === sim.aspect)?.name ?? ''],
      ['连携', String(sim.links)],
      ['处决', String(sim.executes)],
      ['徽章', awardBadges(sim).map((id) => BADGE_NAME[id] ?? id).join('、') || '无'],
    ];
    const list = this.el('#result-stats');
    list.replaceChildren();
    for (const [k, v] of rows) {
      const row = document.createElement('div');
      row.innerHTML = `<span>${k}</span><b>${v}</b>`;
      list.append(row);
    }
  }

  private paintFloats(sim: Sim, project: SyncOpts['project']) {
    const layer = this.el('#floats');
    const nodes = [...layer.children] as HTMLElement[];
    while (nodes.length < sim.floats.length) {
      const el = document.createElement('span');
      el.className = 'float';
      layer.append(el);
      nodes.push(el);
    }
    nodes.forEach((el, i) => {
      const f = sim.floats[i];
      if (!f) {
        el.hidden = true;
        return;
      }
      const at = project(f.x, 1.15 + (0.78 - f.life) * 1.5, f.z);
      if (!at) {
        el.hidden = true;
        return;
      }
      el.hidden = false;
      el.className = `float ${f.kind}`;
      el.textContent = f.text;
      el.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -50%)`;
      el.style.opacity = String(Math.min(1, f.life * 2.2));
    });
  }

  private clearFloats() {
    this.el('#floats').replaceChildren();
  }

  private paintShake(level: ShakeLevel) {
    const label = level === 'off' ? '震动 关' : level === 'full' ? '震动 浓' : '震动 轻';
    this.root.querySelectorAll<HTMLElement>('[data-shake]').forEach((el) => {
      el.textContent = label;
      el.setAttribute('aria-pressed', level === 'off' ? 'false' : 'true');
    });
  }

  private paintQuality(level: QualityLevel) {
    const label = level === 'low' ? '画质 省' : '画质 高';
    this.root.querySelectorAll<HTMLElement>('[data-quality]').forEach((el) => {
      el.textContent = label;
      el.setAttribute('aria-pressed', level === 'high' ? 'true' : 'false');
    });
  }

  private paintSound(on: boolean) {
    const label = on ? '声音 开' : '声音 关';
    this.root.querySelectorAll<HTMLElement>('[data-sound]').forEach((el) => {
      el.textContent = label;
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  private bind() {
    this.el('#go-descent').addEventListener('click', () => this.chooseMode('descent'));
    this.el('#go-abyss').addEventListener('click', () => this.chooseMode('abyss'));
    this.el('#go-daily').addEventListener('click', () => this.chooseMode('daily'));
    this.el('#go-help').addEventListener('click', () => this.openHelp('title'));
    this.el('#help-back').addEventListener('click', () => this.closeHelp());
    this.el('#aspect-back').addEventListener('click', () => this.show('title'));
    this.root.querySelectorAll<HTMLButtonElement>('[data-aspect]').forEach((btn) => {
      btn.addEventListener('click', () => this.handlers.start(this.pending, btn.dataset.aspect as AspectId));
    });
    this.el('#btn-pause').addEventListener('click', () => {
      if (this.screen === 'play') this.show('pause');
    });
    this.el('#resume').addEventListener('click', () => this.show('play'));
    this.el('#pause-help').addEventListener('click', () => this.openHelp('pause'));
    this.el('#quit').addEventListener('click', () => this.handlers.title());
    this.el('#retry').addEventListener('click', () => this.handlers.retry());
    this.el('#result-aspect').addEventListener('click', () => this.chooseMode(this.pending));
    this.el('#result-home').addEventListener('click', () => this.handlers.title());
    this.root.querySelectorAll('[data-sound]').forEach((el) => {
      el.addEventListener('click', () => this.handlers.sound());
    });
    this.root.querySelectorAll('[data-shake]').forEach((el) => {
      el.addEventListener('click', () => this.handlers.shake());
    });
    this.root.querySelectorAll('[data-quality]').forEach((el) => {
      el.addEventListener('click', () => this.handlers.quality());
    });
  }

  private el<T extends HTMLElement>(sel: string): T {
    const node = this.root.querySelector<T>(sel);
    if (!node) throw new Error(sel);
    return node;
  }
}

const BADGE_NAME: Record<string, string> = {
  flawless: '无伤通关',
  swift: '速通',
  link: '高频连携',
  execute: '处决大师',
  daily: '每日完成',
};

function formatTime(t: number): string {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function markup(): string {
  const aspects = ASPECTS.map((a) => `
    <button class="card aspect" type="button" data-aspect="${a.id}">
      <i>${a.index}</i>
      <strong>${a.name}</strong>
      <p>${a.blurb}</p>
      <ul>${a.points.map((p) => `<li>${p}</li>`).join('')}</ul>
    </button>`).join('');
  const controls = CONTROLS.map(([name, key, touch]) => `<div><b>${name}</b><span>${key}</span><span>${touch}</span></div>`).join('');
  const bestiary = BESTIARY.map(([name, text]) => `<li><b>${name}</b><span>${text}</span></li>`).join('');
  return `
    <div id="vignette"></div>
    <div id="hurt"></div>
    <div id="floats"></div>
    <div id="banner" hidden><strong id="banner-title"></strong><em id="banner-sub"></em></div>
    <div id="hud" hidden>
      <div class="hud-left">
        <p class="hud-kicker"><span id="aspect-name"></span><i id="ring-name"></i></p>
        <div class="hp"><span id="hp-lag"></span><span id="hp-fill"></span></div>
        <p class="hp-num"><span id="hp-num"></span></p>
        <div id="pips">${'<i></i>'.repeat(6)}</div>
      </div>
      <div id="boss" hidden>
        <span id="boss-label">守望者</span>
        <div class="hp boss"><span id="boss-fill"></span></div>
        <div class="hp poise" id="boss-poise" hidden><span id="poise-fill"></span></div>
      </div>
      <div class="hud-right">
        <p class="score-label">得分</p>
        <p id="score">0</p>
        <button id="btn-pause" type="button">暂停</button>
        <button type="button" data-sound>声音 开</button>
        <button type="button" data-shake>震动 轻</button>
        <button type="button" data-quality>画质 高</button>
      </div>
      <div id="combo" hidden><span>连击</span><b id="combo-num">0</b></div>
      <div id="skills">
        <button id="cd-attack" type="button"><b>斩</b><small>J</small></button>
        <button id="cd-heavy" type="button"><b>重</b><small>K</small></button>
        <button id="cd-dash" type="button"><b>冲</b><small>空格</small></button>
        <button id="cd-ability" type="button"><b>技</b><small>Q</small></button>
        <button id="cd-swap" type="button"><b>换</b><small>E</small></button>
      </div>
      <p id="hint">WASD 移动 · 自动锁定 · J 攻击 · E 或 1/2/3 切换连携 · 空格冲刺 · 按住鼠标才手动瞄准</p>
    </div>
    <div id="touch">
      <div id="stick-move" class="stick"><i class="nub"></i></div>
      <div id="stick-aim" class="stick"><i class="nub"></i></div>
      <div class="touch-actions">
        <button id="btn-dash" type="button">冲</button>
        <button id="btn-ability" type="button">技</button>
        <button id="btn-heavy" type="button">重</button>
        <button id="btn-aspect" type="button">换</button>
        <button id="btn-attack" type="button">斩</button>
      </div>
    </div>
    <section class="screen is-on" data-screen="title">
      <div class="scrim"></div>
      <div class="title-block">
        <p class="eyebrow"><span>星环纪</span><i></i><span id="best-line">尚无记录</span></p>
        <h1><span class="cn">流光坠</span><span class="en">Lumenfall</span></h1>
        <p class="lede">一缕光穿过正在熄灭的星环。战斗中随时切换形态，打空韧性后处决。每日挑战用当天的种子。</p>
        <p id="badge-line" class="badges">尚未获得徽章</p>
        <div class="actions">
          <button id="go-descent" class="primary" type="button">开始坠环</button>
          <button id="go-abyss" type="button">进入深渊</button>
          <button id="go-daily" type="button">每日挑战</button>
          <button id="go-help" class="ghost" type="button">战斗说明</button>
        </div>
      </div>
      <footer class="title-foot">
        <span>键盘 · 鼠标 · 触屏 · 手柄</span>
        <button type="button" data-shake>震动 轻</button>
        <button type="button" data-quality>画质 高</button>
        <button type="button" data-sound>声音 开</button>
      </footer>
    </section>
    <section class="screen" data-screen="help">
      <div class="panel prose">
        <p class="eyebrow"><span>说明</span></p>
        <h2>怎么战斗</h2>
        <p>俯视操作。不按住鼠标时，攻击自动朝向最近的敌人。松开鼠标后立刻回到自动锁定。战斗中按 E、Tab，或 1、2、3 切换曜刃、环星、脉冲，切换瞬间打出连携技，并有短暂冷却。构筑界面的 1、2、3 仍然是选卡。精英和守望者有韧性条，打空后失衡，可以处决。每环有自己的机关：共鸣光阵、扫射光束、晶柱、外环危险带。每日挑战按当天日期固定波次和构筑顺序。徽章和每日最佳记在这台浏览器里。震动分关、轻、浓，画质分高、省。省画质会关掉光柱、石拱和调色。</p>
        <div class="table">${controls}</div>
        <h3>环上的东西</h3>
        <ul class="bestiary">${bestiary}</ul>
        <p>坠环共六环，最后是守望者。每清一环，从三道光里带走一道。深渊没有终点，威胁会一直升高。记录只留在这台浏览器里。</p>
        <button id="help-back" class="primary" type="button">返回</button>
      </div>
    </section>
    <section class="screen" data-screen="aspect">
      <div class="sheet">
        <p class="eyebrow"><span id="aspect-mode">坠环</span></p>
        <h2>选择形态</h2>
        <div class="cards">${aspects}</div>
        <button id="aspect-back" class="ghost" type="button">返回</button>
      </div>
    </section>
    <section class="screen" data-screen="pause">
      <div class="panel narrow">
        <p class="eyebrow"><span>暂停</span></p>
        <h2>星环停住了</h2>
        <div class="actions col">
          <button id="resume" class="primary" type="button">继续</button>
          <button id="pause-help" type="button">战斗说明</button>
          <button type="button" data-shake>震动 轻</button>
          <button type="button" data-quality>画质 高</button>
          <button id="quit" class="ghost" type="button">结束本局</button>
        </div>
      </div>
    </section>
    <section class="screen" data-screen="upgrade">
      <div class="sheet">
        <p class="eyebrow"><span>构筑</span></p>
        <h2>带走一道光</h2>
        <p class="lede tight">三选一。数字键 1、2、3 同样有效。</p>
        <div id="offers" class="cards"></div>
      </div>
    </section>
    <section class="screen" data-screen="result">
      <div class="panel result">
        <p class="eyebrow"><span id="result-kicker"></span></p>
        <p id="result-grade" data-grade="B">B</p>
        <h2 id="result-heading"></h2>
        <div id="result-stats" class="stats"></div>
        <div class="actions">
          <button id="retry" class="primary" type="button">再来一局</button>
          <button id="result-aspect" type="button">更换形态</button>
          <button id="result-home" class="ghost" type="button">返回标题</button>
        </div>
      </div>
    </section>
    <section class="screen" data-screen="fail">
      <div class="panel narrow">
        <h2>无法创建 WebGL</h2>
        <p>这台浏览器没有可用的图形上下文。请换用较新的 Chrome、Firefox、Safari 或 Edge。</p>
      </div>
    </section>
  `;
}
