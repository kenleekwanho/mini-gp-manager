// Web Audio API 合成賽車與維修牆音效（免外部音檔、支援靜音開關）

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur = 0.12, type = 'sine', gainVal = 0.08, delay = 0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(gainVal, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  playClick() {
    this.tone(620, 0.045, 'triangle', 0.05);
  }

  playStartLight(isGo = false) {
    if (isGo) {
      this.tone(880, 0.35, 'sawtooth', 0.09);
      this.tone(1108, 0.35, 'triangle', 0.06, 0.02);
    } else {
      this.tone(440, 0.14, 'square', 0.06);
    }
  }

  playRadioChime() {
    this.tone(920, 0.06, 'sine', 0.07, 0);
    this.tone(1240, 0.09, 'sine', 0.07, 0.07);
  }

  playFlagAlert(isSC = false) {
    if (isSC) {
      this.tone(740, 0.11, 'sawtooth', 0.08, 0);
      this.tone(587, 0.11, 'sawtooth', 0.08, 0.13);
      this.tone(740, 0.14, 'sawtooth', 0.08, 0.26);
    } else {
      this.tone(660, 0.1, 'triangle', 0.07, 0);
      this.tone(660, 0.1, 'triangle', 0.07, 0.14);
    }
  }

  playPitGun() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    // Two quick pneumatic wheel-gun bursts
    for (const d of [0, 0.14]) {
      const t = ctx.currentTime + d;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(420, t + 0.08);
      g.gain.setValueAtTime(0.06, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.11);
    }
  }

  playFanfare() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.08, i * 0.11));
  }
}

export const sfx = new SoundEngine();
