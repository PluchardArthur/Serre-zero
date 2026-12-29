// Lofi 8 bits composé par le code : accords doux façon « royal road », basse triangle, mélodie en gamme yonanuki
// (do ré mi sol la), koto en écho, batterie feutrée et craquement de vinyle. Rien n'est enregistré ni samplé.
const Mus = {
  on: true, c: null, step: 0, next: 0, bpm: 72, lit: 0, key: 0,
  A: [[5, [0, 4, 7, 11, 14]], [7, [0, 4, 9, 14]], [4, [0, 3, 7, 10]], [9, [0, 3, 7, 10, 14]]],
  B: [[2, [0, 3, 7, 10, 14]], [7, [0, 5, 10, 14]], [0, [0, 4, 7, 11, 14]], [9, [0, 3, 7, 10]]],
  // phrases originales de deux mesures : [double croche, degré, durée]
  P: [
    [[0, 16, 3], [3, 14, 1], [4, 12, 4], [10, 9, 2], [12, 12, 4], [18, 14, 2], [20, 16, 3], [23, 19, 1], [24, 16, 7]],
    [[2, 14, 2], [4, 16, 2], [6, 14, 2], [8, 12, 5], [16, 9, 3], [19, 7, 1], [20, 9, 4], [26, 12, 5]],
    [[0, 19, 4], [4, 21, 2], [6, 19, 2], [8, 16, 5], [15, 14, 1], [16, 16, 3], [19, 14, 1], [20, 12, 8]],
    [[4, 21, 2], [6, 24, 4], [12, 21, 2], [14, 19, 2], [16, 21, 6], [24, 19, 2], [26, 16, 6]],
    [[0, 12, 2], [2, 14, 2], [4, 19, 6], [12, 16, 3], [18, 14, 2], [20, 12, 2], [22, 9, 2], [24, 12, 8]],
  ],
  F: [0, 1, 2, 1, 3, 4, 0, 1], // ordre des phrases
  build(c, out) {
    const G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    this.c = c; this.master = G(.0001, out); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3600; lp.Q.value = .3; lp.connect(this.master); this.bus = lp;
    const d = c.createDelay(2), fb = G(.34, d), dl = c.createBiquadFilter(); d.delayTime.value = 60 / this.bpm * .75; dl.type = 'lowpass'; dl.frequency.value = 1700; d.connect(dl); dl.connect(fb); dl.connect(G(.5, lp)); this.echo = d;
    // bande un peu voilée : une même oscillation lente désaccorde tout
    const lfo = c.createOscillator(); lfo.frequency.value = .55; this.wow = c.createGain(); this.wow.gain.value = 7; lfo.connect(this.wow); lfo.start();
    const pulse = w => { const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) im[i] = 2 / (i * Math.PI) * Math.sin(Math.PI * i * w); return c.createPeriodicWave(re, im); };
    this.w25 = pulse(.25); this.w12 = pulse(.125);
    const nb = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const vb = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), vd = vb.getChannelData(0); for (let i = 0; i < vd.length; i++) vd[i] = (Math.random() * 2 - 1) * .05 + (Math.random() < .00016 ? (Math.random() - .5) * 1.6 : 0);
    const v = c.createBufferSource(); v.buffer = vb; v.loop = true; const vf = c.createBiquadFilter(); vf.type = 'bandpass'; vf.frequency.value = 2400; vf.Q.value = .4; v.connect(vf); vf.connect(G(.1, this.master)); v.start();
    this.duck = G(1, lp);
  },
  note(m, t, d, o) { // m en demi-tons MIDI
    const c = this.c, s = c.createOscillator(), g = c.createGain(); o.w ? s.setPeriodicWave(o.w) : s.type = o.type || 'triangle'; s.frequency.value = 440 * Math.pow(2, (m - 69) / 12); this.wow.connect(s.detune);
    const a = o.a || .008, r = o.r || .12; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v, t + a); o.pluck ? g.gain.exponentialRampToValueAtTime(.0004, t + d + r) : (g.gain.setTargetAtTime(o.v * .65, t + a, .18), g.gain.setTargetAtTime(0, t + d, r / 3));
    s.connect(g); g.connect(o.to || this.duck); if (o.e) { const e = c.createGain(); e.gain.value = o.e; g.connect(e); e.connect(this.echo); } s.start(t); s.stop(t + d + r * 2 + .1); s.onended = () => { this.wow.disconnect(s.detune); g.disconnect(); };
  },
  hit(t, f, type, v, d, q = .8) { const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(b); b.connect(g); g.connect(this.bus); s.start(t, Math.random() * .8); s.stop(t + d + .02); s.onended = () => g.disconnect(); },
  kick(t, v) { const c = this.c, s = c.createOscillator(), g = c.createGain(); s.frequency.setValueAtTime(118, t); s.frequency.exponentialRampToValueAtTime(44, t + .12); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + .3); s.connect(g); g.connect(this.bus); s.start(t); s.stop(t + .32); this.duck.gain.setValueAtTime(.72, t); this.duck.gain.linearRampToValueAtTime(1, t + .26); },
  // une double croche ; i avance sans fin, forme de 32 mesures A A B A
  tick(i, t) {
    const s16 = 60 / this.bpm / 4, k = i % 16, bar = Math.floor(i / 16), sec = Math.floor(bar / 8) % 4, prog = sec === 2 ? this.B : this.A, [root, ch] = prog[bar % 4], base = 48 + this.key, L = this.lit;
    if (k % 2) t += s16 * .22; // swing
    t += Math.random() * .006;
    if (k === 0) ch.forEach((n, j) => this.note(base + ((root + n) % 24), t + j * .022, s16 * 14, { type: 'triangle', v: .04, a: .09, r: .7 }));
    if (k === 10 && bar % 2) ch.slice(1, 4).forEach((n, j) => this.note(base + ((root + n) % 24), t + j * .015, s16 * 4, { w: this.w25, v: .016, a: .02, r: .3 }));
    const bl = { 0: [0, 5], 7: [0, 1], 8: [7, 3], 14: [12, 2] }[k]; if (bl && (k !== 14 || bar % 2)) this.note(36 + this.key + (root > 6 ? root - 12 : root) + bl[0], t, s16 * bl[1], { type: 'triangle', v: .105, r: .09 });
    // koto : arpège clairsemé, toujours le même pour une mesure donnée
    const h = (bar * 7 + k * 5 + sec * 3) % 11; if (k % 2 === 0 && h < 3) this.note(base + 24 + ((root + ch[(k / 2 + bar) % ch.length]) % 12), t, .05, { type: 'triangle', v: .1, r: .8, pluck: true, e: .5 });
    // batterie : arrive avec le courant
    if (L > .04 && bar > 1) { if (k === 0 || k === 7 || (k === 10 && bar % 2 === 0)) this.kick(t, k ? .16 : .22); if (k === 4 || k === 12) { this.hit(t, 1500, 'bandpass', .13, .16); this.hit(t, 5200, 'highpass', .03, .09); } if (L > .12 && k % 2 === 0) this.hit(t, 7400, 'highpass', k % 4 === 2 ? .06 : .03, k === 14 ? .12 : .035); }
    // mélodie : une phrase sur deux au début, presque toujours quand la ville est allumée
    const ph = this.P[this.F[Math.floor(bar / 2) % 8]], q = i % 32, sing = sec !== 0 || bar >= 32; if ((sing && (L > .3 || Math.floor(bar / 2) % 2 === 0)) || (!sing && bar >= 4)) for (const [a, m, d] of ph) if (a === q) { this.note(base + 12 + m, t, s16 * d * .9, { w: sec === 2 ? this.w12 : this.w25, v: .088, a: .012, r: .22, e: .45 }); if (d >= 5) this.note(base + 12 + m - 2, t - .045 < 0 ? t : t - .045, .03, { w: this.w25, v: .014, r: .04 }); if (L > .6 && sec > 1) this.note(base + 24 + m, t, s16 * d * .7, { type: 'sine', v: .012, a: .03, r: .3, e: .3 }); }
  },
  start(c) {
    if (this.c || !c) return; this.build(c, c.destination); this.next = c.currentTime + .15;
    setInterval(() => { if (c.state !== 'running') return; if (this.next < c.currentTime) this.next = c.currentTime + .08; while (this.next < c.currentTime + .45) { if (this.on) this.tick(this.step, this.next); this.step++; this.next += 60 / this.bpm / 4; } }, 120);
    this.set(this.on);
  },
  set(on) { this.on = on; if (this.c) { const g = this.master.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(on ? 1.15 : .0001, t, on ? .8 : .15); } },
};
