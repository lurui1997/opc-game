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
  private step = 0;
  private lastHit = 0;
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

  update(combo: number, ducked: boolean) {
    if (!this.ctx || !this.filter || !this.music || !this.started) return;
    const now = this.ctx.currentTime;
    this.filter.frequency.setTargetAtTime(360 + Math.min(combo, 24) * 28, now, 0.25);
    this.music.gain.setTargetAtTime(ducked ? 0.35 : 0.9, now, 0.2);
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
        this.tone(ev.heavy ? 86 : 132, ev.heavy ? 0.09 : 0.05, 'sine', ev.heavy ? 0.1 : 0.055, -48);
        this.tone(ev.crit ? 860 : 300 + Math.random() * 160, ev.heavy ? 0.08 : 0.045, 'square', ev.crit ? 0.05 : 0.032, ev.crit ? 260 : 70);
        this.hiss(ev.heavy ? 0.09 : 0.04, ev.heavy ? 0.07 : 0.04);
      }
    } else if (ev.t === 'hurt') {
      this.tone(64, 0.22, 'triangle', 0.08, -36);
      this.hiss(0.1, 0.04);
    } else if (ev.t === 'dash') this.hiss(0.12, 0.05);
    else if (ev.t === 'perfect') {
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
      this.tone(660, 0.08, 'sine', 0.04, 0);
      this.tone(990, 0.1, 'sine', 0.03, 0);
    } else if (ev.t === 'cast') {
      this.tone(220, 0.12, 'sine', 0.04, 40);
      this.tone(560, 0.14, 'triangle', 0.035, 240);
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
