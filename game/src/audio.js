// Emberfall Vale — small sounds from WebAudio oscillators only.
// No audio files, no network: every blip is a synthesized tone. The audio
// context is created lazily on the first real interaction (browsers demand
// a gesture), and every call is guarded so a headless or blocked context
// simply stays silent instead of throwing.

export class AudioSys {
  constructor() {
    this.ctx = null;
    this.master = null;
  }

  // Create (or resume) the context. Safe to call any time; does nothing
  // when the browser will not give us audio.
  ensure() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.22;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch (err) {
      // Headless, blocked, or unsupported: the game plays on silently.
    }
  }

  // One short tone, optionally sliding to another pitch.
  tone(freq, dur, type = 'sine', vol = 0.15, slideTo = 0) {
    if (!this.ctx || !this.master) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (err) {
      // A tone that cannot play is not worth crashing over.
    }
  }

  chop() { this.tone(170, 0.09, 'square', 0.14, 90); }
  pickup() { this.tone(660, 0.08, 'sine', 0.14, 990); }
  craft() { this.tone(440, 0.12, 'triangle', 0.16, 660); }
  eat() { this.tone(520, 0.1, 'sine', 0.14, 780); }
  hurt() { this.tone(140, 0.25, 'sawtooth', 0.2, 60); }
  swing() { this.tone(300, 0.12, 'sine', 0.11, 120); }
  click() { this.tone(880, 0.05, 'sine', 0.11); }

  // A long, low howl when a wolf pack arrives with the dusk.
  howl() {
    this.tone(620, 0.9, 'sawtooth', 0.05, 380);
    this.tone(930, 0.7, 'sine', 0.03, 620);
  }
}
