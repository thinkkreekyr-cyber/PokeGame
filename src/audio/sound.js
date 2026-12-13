// Lightweight Web Audio Chiptune / Synth Sound Engine (zero external assets)

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmTimer = null;
    this.currentTrack = null;
    this.step = 0;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopBGM();
    else if (this.currentTrack) this.playBGM(this.currentTrack, true);
    return this.muted;
  }

  tone(freq, dur, type = 'triangle', vol = 0.08, delay = 0, slideTo = null) {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  click() {
    this.tone(660, 0.055, 'triangle', 0.07, 0, 880);
  }

  stepGrass() {
    this.tone(180 + Math.random() * 70, 0.05, 'sawtooth', 0.02, 0, 90);
  }

  encounter() {
    const notes = [330, 440, 554, 659, 880, 659, 880];
    notes.forEach((n, i) => this.tone(n, 0.08, 'square', 0.07, i * 0.055));
  }

  hit(mult = 1) {
    if (mult >= 2) {
      this.tone(240, 0.14, 'sawtooth', 0.11, 0, 90);
      this.tone(520, 0.12, 'square', 0.08, 0.05, 840);
    } else if (mult <= 0.5) {
      this.tone(180, 0.12, 'triangle', 0.07, 0, 120);
    } else {
      this.tone(220, 0.11, 'sawtooth', 0.09, 0, 100);
    }
  }

  heal() {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) =>
      this.tone(n, 0.18, 'sine', 0.09, i * 0.1)
    );
  }

  orbThrow() {
    this.tone(360, 0.18, 'sine', 0.07, 0, 760);
  }

  orbShake() {
    this.tone(260, 0.08, 'triangle', 0.07, 0, 320);
  }

  catchSuccess() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) =>
      this.tone(n, 0.18, 'triangle', 0.09, i * 0.09)
    );
  }

  levelUp() {
    [440, 554.37, 659.25, 880].forEach((n, i) =>
      this.tone(n, 0.14, 'square', 0.07, i * 0.08)
    );
  }

  victory() {
    const mel = [523, 659, 784, 1046, 784, 1046];
    mel.forEach((n, i) => this.tone(n, 0.18, 'triangle', 0.09, i * 0.11));
  }

  stopBGM() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  playBGM(track, force = false) {
    if (!force && this.currentTrack === track && this.bgmTimer) return;
    this.currentTrack = track;
    this.stopBGM();
    if (this.muted) return;

    const tracks = {
      town: {
        bpm: 112,
        lead: [523, 0, 659, 587, 523, 0, 392, 440, 523, 659, 784, 0, 659, 587, 523, 0],
        bass: [262, 0, 262, 0, 196, 0, 196, 0, 220, 0, 220, 0, 196, 0, 262, 0],
        wave: 'triangle',
      },
      route: {
        bpm: 132,
        lead: [392, 440, 523, 0, 587, 659, 587, 523, 440, 523, 587, 0, 659, 523, 440, 392],
        bass: [196, 0, 262, 0, 220, 0, 196, 0, 175, 0, 220, 0, 196, 0, 147, 0],
        wave: 'triangle',
      },
      battle: {
        bpm: 158,
        lead: [440, 440, 523, 494, 440, 392, 440, 587, 523, 494, 440, 392, 330, 392, 440, 0],
        bass: [110, 110, 131, 131, 147, 147, 131, 123, 110, 110, 165, 165, 147, 131, 123, 110],
        wave: 'square',
      },
      gym: {
        bpm: 168,
        lead: [330, 392, 494, 523, 494, 392, 440, 494, 587, 659, 587, 523, 494, 440, 392, 494],
        bass: [165, 165, 196, 196, 147, 147, 165, 165, 131, 131, 147, 147, 165, 147, 123, 165],
        wave: 'square',
      },
    };
    const cfg = tracks[track] || tracks.town;
    const ms = Math.round((60 / cfg.bpm / 2) * 1000);
    this.step = 0;

    this.bgmTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const i = this.step % cfg.lead.length;
      const ln = cfg.lead[i];
      const bn = cfg.bass[i];
      if (ln) this.tone(ln, (ms / 1000) * 0.85, cfg.wave, 0.028);
      if (bn) this.tone(bn, (ms / 1000) * 0.9, 'sine', 0.035);
      this.step++;
    }, ms);
  }
}

export const sound = new SoundEngine();
