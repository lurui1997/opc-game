import type { FX } from './sim.ts';

const NOTES = [220, 261.63, 293.66, 329.63, 392, 440];

export class AudioBus {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private music: GainNode | null = null;
  private sfx: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private noise: AudioBuffer | null = null;
  private nextNote = 0;
  private nextBeat = 0;
  private step = 0;
  private beat = 0;
  private lastHit = 0;
  private ding = 0;
  muted = false;
  private started = false;

  resume() {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.8;
      master.connect(ctx.destination);
      const music = ctx.createGain();
      music.gain.value = 0.9;
      const sfx = ctx.createGain();
      sfx.gain.value = 0.9;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      filter.Q.value = 0.4;
      music.connect(filter);
      filter.connect(master);
      sfx.connect(master);
      this.pad(ctx, music, 110, 0.045);
      this.pad(ctx, music, 164.81, 0.03);
      this.pad(ctx, music, 220, 0.018);
      const len = ctx.sampleRate;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noise = buf;
      this.ctx = ctx;
      this.master = master;
      this.music = music;
      this.sfx = sfx;
      this.filter = filter;
      this.started = true;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.8;
  }

  update(combo: number, ducked: boolean, mood: 'calm' | 'surge' | 'boss' = 'calm') {
    if (!this.ctx || !this.filter || !this.music || !this.started) return;
    const now = this.ctx.currentTime;
    const lfo = 0.5 + 0.5 * Math.sin(now * (mood === 'boss' ? 0.62 : 0.37));
    const base = mood === 'boss' ? 260 : mood === 'surge' ? 560 : 420;
    this.filter.frequency.setTargetAtTime((base + Math.min(combo, 24) * 28) * (0.75 + lfo * 0.55), now, 0.2);
    this.music.gain.setTargetAtTime(ducked ? 0.28 : mood === 'calm' ? 0.72 : 0.9, now, 0.2);
    if (now >= this.nextBeat) {
      this.beat += 1;
      const accent = this.beat % 4 === 0;
      const kick = mood === 'boss' ? 40 : accent ? 52 : 68;
      this.tone(kick, accent ? 0.14 : 0.06, 'sine', ducked ? 0.02 : accent ? 0.06 : 0.032, -20);
      if (mood === 'boss' && accent) this.tone(82, 0.18, 'triangle', 0.03, 40);
      if (this.beat % 2 === 0) this.hat(ducked ? 0.008 : mood === 'calm' ? 0.01 : 0.018);
      const gap = mood === 'boss' ? 0.3 : mood === 'surge' ? 0.36 : combo > 8 ? 0.38 : 0.5;
      this.nextBeat = now + gap;
    }
    if (now < this.nextNote) return;
    this.step = (this.step + (Math.random() < 0.55 ? 1 : NOTES.length - 1)) % NOTES.length;
    const freq = NOTES[this.step] * (Math.random() < 0.25 ? 2 : 1);
    this.tone(freq, 0.42, 'sine', 0.035, 0);
    this.nextNote = now + 0.52;
  }

  play(ev: FX) {
    if (this.muted || !this.ctx) return;
    if (ev.t === 'hit') {
      if (ev.quiet) return;
      if (ev.target === 'player') {
        this.tone(96, 0.16, 'sawtooth', 0.07, -70);
        this.tone(48, 0.2, 'sine', 0.08, -20);
      } else {
        if (this.ctx.currentTime - this.lastHit < 0.035) return;
        this.lastHit = this.ctx.currentTime;
        this.tone(ev.heavy ? 72 : 98, ev.heavy ? 0.11 : 0.06, 'sine', ev.heavy ? 0.12 : 0.07, -36);
        this.tone(ev.crit ? 880 : 320 + Math.random() * 140, ev.heavy ? 0.09 : 0.05, 'triangle', ev.crit ? 0.055 : 0.034, ev.crit ? 280 : 90);
        this.click(ev.heavy ? 0.05 : 0.028);
        this.hiss(ev.heavy ? 0.1 : 0.045, ev.heavy ? 0.06 : 0.035);
      }
    } else if (ev.t === 'hurt') {
      this.tone(64, 0.22, 'triangle', 0.08, -36);
      this.hiss(0.1, 0.04);
    } else if (ev.t === 'dash') {
      this.hiss(0.14, 0.06);
      this.tone(240, 0.1, 'sine', 0.03, 180);
    } else if (ev.t === 'swing') {
      this.hiss(0.1, 0.05);
      this.tone(160, 0.08, 'sine', 0.028, 260);
    } else if (ev.t === 'perfect') {
      this.tone(880, 0.1, 'sine', 0.045, 240);
      this.tone(1320, 0.14, 'sine', 0.03, 80);
      this.tone(1760, 0.16, 'sine', 0.018, 0);
    } else if (ev.t === 'shoot') this.tone(ev.friendly ? 640 : 210, 0.06, 'sine', 0.03, ev.friendly ? 80 : -30);
    else if (ev.t === 'clang') {
      this.tone(180, 0.05, 'sine', 0.05, -40);
      this.tone(620, 0.05, 'square', 0.03, 160);
    } else if (ev.t === 'kill') {
      const boss = ev.kind === 'boss';
      this.tone(boss ? 70 : 110, boss ? 0.32 : 0.18, 'sine', boss ? 0.11 : 0.07, -40);
      this.tone(boss ? 420 : 340, 0.16, 'triangle', 0.045, 220);
      this.hiss(boss ? 0.22 : 0.12, boss ? 0.08 : 0.05);
    } else if (ev.t === 'boom') {
      this.tone(96, 0.22, 'sine', 0.07, -50);
      this.hiss(0.14, 0.05);
    } else if (ev.t === 'pickup') {
      this.ding = (this.ding + 1) % 8;
      const f = 620 * 2 ** (this.ding / 12);
      this.tone(f, 0.07, 'sine', 0.05, 40);
      this.tone(f * 1.5, 0.09, 'sine', 0.028, 0);
    } else if (ev.t === 'cast') {
      this.tone(220, 0.12, 'sine', 0.04, 40);
      this.tone(560, 0.14, 'triangle', 0.035, 240);
    } else if (ev.t === 'swap') {
      this.tone(520, 0.08, 'triangle', 0.05, 220);
      this.tone(168, 0.14, 'sine', 0.06, -30);
      this.hiss(0.12, 0.05);
    } else if (ev.t === 'break') {
      this.tone(1480, 0.05, 'square', 0.035, 360);
      this.click(0.07);
      this.hiss(0.08, 0.045);
    } else if (ev.t === 'execute') {
      this.tone(46, 0.38, 'sine', 0.14, -6);
      this.tone(92, 0.26, 'sawtooth', 0.05, -24);
      this.hiss(0.24, 0.08);
    }
  }

  ui() {
    this.tone(740, 0.04, 'sine', 0.03, 0);
  }

  private pad(ctx: AudioContext, dest: AudioNode, freq: number, gain: number) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    osc.detune.value = (Math.random() - 0.5) * 8;
    g.gain.value = gain;
    osc.connect(g);
    g.connect(dest);
    osc.start();
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, slide: number) {
    if (!this.ctx || !this.sfx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.sfx);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private click(gain: number) {
    if (!this.ctx || !this.sfx || !this.noise || this.muted) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2800;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfx);
    src.start(t);
    src.stop(t + 0.04);
  }

  private hat(gain: number) {
    if (!this.ctx || !this.music || !this.noise || this.muted) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 5000;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.music);
    src.start(t);
    src.stop(t + 0.05);
  }

  private hiss(dur: number, gain: number) {
    if (!this.ctx || !this.sfx || !this.noise || this.muted) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfx);
    src.start(t);
    src.stop(t + dur);
  }
}
