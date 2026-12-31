// Petits sons synthétiques : chaque espèce a sa note, une récolte joue donc une mélodie.
const Snd = {
  c: null, on: true, last: 0,
  wake() { if (!this.on && !Mus.on) return; try { this.c = this.c || new (window.AudioContext || window.webkitAudioContext)(); if (this.c.state === 'suspended') this.c.resume(); } catch (e) { this.c = null; } },
  tone(f, d = .25, v = .08, type = 'triangle', to = f, at = 0) {
    if (!this.on || !this.c || this.c.state !== 'running') return;
    const t = this.c.currentTime + at, o = this.c.createOscillator(), g = this.c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(this.c.destination); o.start(t); o.stop(t + d + .02);
  },
  pluck(k, soft) { const n = performance.now(); if (n - this.last < 55) return; this.last = n; const f = [659, 523, 440, 392, 330, 262][k % 6] * [1, 1.5, 2][Math.random() * 3 | 0]; this.tone(f, .4, soft ? .025 : .07); this.tone(f * 2, .2, soft ? .008 : .025, 'sine'); },
  link(n) { n = Math.min(14, Math.max(0, n)); const f = 523 * Math.pow(2, [0, 2, 4, 7, 9][n % 5] / 12 + (n / 5 | 0)); this.tone(f, .16, .05); if (n > 3) this.tone(f * 1.5, .14, .012 + n * .002, 'square'); }, // la gamme monte à chaque plante reliée
  strike(n) { this.tone(70 + n * 6, .5, .1, 'sawtooth', 40); [1, 1.25, 1.5, 2].slice(0, n - 2).forEach((q, i) => this.tone(392 * q, .5, .05, 'triangle', 392 * q, .03 + i * .05)); },
  fever() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, .28, .06, 'square', f * 1.01, i * .06)); this.tone(98, 1.4, .1, 'sawtooth', 392); },
  zap() { this.tone(1400, .12, .05, 'sawtooth', 200); },
  birth() { [262, 330, 392, 523].forEach((f, i) => this.tone(f, .9 - i * .12, .05, 'triangle', f * 2, i * .16)); [784, 988, 1175, 1568, 1976].forEach((f, i) => { this.tone(f, .5, .06, 'square', f, 1.15 + i * .075); this.tone(f / 2, .8, .05, 'triangle', f / 2, 1.15 + i * .075); }); },
  glass() { [2637, 3520, 4186, 3136, 4699, 2093].forEach((f, i) => this.tone(f, .5 + i * .06, .035, 'triangle', f * .97, i * .028)); this.tone(5200, .07, .04, 'square', 1500); },
  thunder() { this.tone(90, .9, .12, 'sawtooth', 34); this.tone(1800, .06, .05, 'square', 300); },
  plant() { this.tone(180, .12, .07, 'sine', 320); },
  tick() { this.tone(900, .04, .02, 'square'); },
  buy() { [392, 587, 784].forEach((f, i) => this.tone(f, .18, .05, 'square', f, i * .06)); },
  no() { this.tone(140, .12, .05, 'square', 110); },
  garland() { [523, 659, 784, 988, 1175, 1319, 1568].forEach((f, i) => this.tone(f, .22, .05, 'triangle', f, i * .1)); [784, 988, 1175, 1568].forEach(f => this.tone(f, .9, .045, 'triangle', f, 2.15)); [2093, 2637, 3136].forEach((f, i) => this.tone(f, .2, .025, 'sine', f, 2.3 + i * .09)); },
  gold() { [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, .3, .06, 'triangle', f, i * .07)); },
  surge() { this.tone(60, 2.4, .16, 'sawtooth', 900); this.tone(90, 2.4, .1, 'triangle', 1400); this.tone(52, 1.6, .2, 'sine', 40, 2.4); },
};
