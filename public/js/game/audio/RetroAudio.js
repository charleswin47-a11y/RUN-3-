(function (root) {
  'use strict';

  class RetroAudio {
    constructor() {
      this.ctx = null;
      this.muted = localStorage.getItem('ddt_muted') === '1';
      this.volume = Number(localStorage.getItem('ddt_volume') || 0.35);
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      localStorage.setItem('ddt_muted', this.muted ? '1' : '0');
    }

    setVolume(vol) {
      this.volume = Math.max(0, Math.min(1, Number(vol) || 0));
      localStorage.setItem('ddt_volume', String(this.volume));
    }

    playTone(freq, duration, type = 'square', slideTo = null, delay = 0, volMult = 1) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted || this.volume <= 0) return;

      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
      }

      const peak = Math.max(0.001, this.volume * 0.28 * volMult);
      gain.gain.setValueAtTime(peak, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playClick() {
      this.playTone(540, 0.06, 'square', 720, 0, 0.6);
    }

    playReady() {
      this.playTone(440, 0.08, 'square', 550, 0, 0.7);
      this.playTone(660, 0.12, 'square', 880, 0.07, 0.7);
    }

    playJump() {
      this.playTone(260, 0.14, 'square', 620, 0, 0.85);
    }

    playLand() {
      this.playTone(130, 0.06, 'triangle', 70, 0, 0.55);
    }

    playSlide() {
      this.playTone(340, 0.12, 'sawtooth', 140, 0, 0.65);
    }

    playCrouch() {
      this.playSlide();
    }

    playCollect() {
      this.playTone(587.33, 0.07, 'square', 880, 0, 0.75);
      this.playTone(880, 0.1, 'square', 1174.66, 0.06, 0.75);
    }

    playRevive() {
      const notes = [392.0, 523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this.playTone(n, 0.13, 'square', null, i * 0.08, 0.9);
      });
    }

    playTierUp() {
      this.playTone(440, 0.08, 'triangle', 587, 0, 0.6);
      this.playTone(587, 0.12, 'triangle', 880, 0.08, 0.6);
    }

    playSkill() {
      this.playTone(420, 0.09, 'sawtooth', 840, 0, 0.8);
      this.playTone(660, 0.14, 'square', 1120, 0.06, 0.8);
    }

    playDestroy() {
      this.playTone(320, 0.08, 'square', 120, 0, 0.9);
      this.playTone(580, 0.1, 'triangle', 880, 0.05, 0.8);
    }

    playHit() {
      this.playTone(170, 0.18, 'sawtooth', 55, 0, 1.0);
      this.playTone(110, 0.2, 'square', 45, 0.04, 0.9);
    }

    playDeath() {
      this.playTone(340, 0.14, 'sawtooth', 220, 0, 0.9);
      this.playTone(220, 0.16, 'sawtooth', 140, 0.13, 0.9);
      this.playTone(140, 0.28, 'square', 55, 0.26, 1.0);
    }

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this.playTone(n, 0.16, 'square', null, i * 0.11, 0.9);
      });
    }
  }

  root.RetroAudio = new RetroAudio();
}(typeof window !== 'undefined' ? window : this));
