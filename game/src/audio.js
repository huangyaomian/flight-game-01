// Synthesised sound: engine hum tied to throttle, ring chimes, wind and
// a little dawn chorus arpeggio. No audio files, everything WebAudio.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engine = null;
  }

  ensure() {
    if (this.ctx || typeof AudioContext === 'undefined') return;
    try {
      this.ctx = new AudioContext();
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth'; osc2.type = 'square';
      osc.frequency.value = 58; osc2.frequency.value = 116;
      gain.gain.value = 0;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 420;
      osc.connect(filter); osc2.connect(filter);
      filter.connect(gain); gain.connect(this.ctx.destination);
      osc.start(); osc2.start();
      this.engine = { osc, osc2, gain };
    } catch { this.ctx = null; }
  }

  setEngine(throttle, flying) {
    if (!this.engine || !this.ctx) return;
    const t = this.ctx.currentTime;
    const level = this.muted || !flying ? 0 : 0.018 + throttle * 0.05;
    this.engine.gain.gain.setTargetAtTime(level, t, 0.12);
    this.engine.osc.frequency.setTargetAtTime(52 + throttle * 64, t, 0.1);
    this.engine.osc2.frequency.setTargetAtTime(104 + throttle * 128, t, 0.1);
  }

  tone(freq, dur = 0.18, type = 'sine', vol = 0.16, when = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  ring(centre) {
    this.tone(880, 0.22, 'sine', 0.18);
    this.tone(1318, 0.3, 'sine', 0.14, 0.07);
    if (centre) this.tone(1760, 0.42, 'triangle', 0.16, 0.14);
  }

  star() { this.tone(1568, 0.16, 'triangle', 0.12); this.tone(2093, 0.2, 'triangle', 0.1, 0.06); }
  thud() { this.tone(72, 0.3, 'sine', 0.3); this.tone(48, 0.4, 'triangle', 0.22, 0.03); }
  warning() { this.tone(660, 0.12, 'square', 0.05); }
  fanfare() {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
      this.tone(f, 0.34, 'triangle', 0.16, i * 0.13));
  }
}
