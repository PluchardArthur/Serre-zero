// Un morceau par ville, dans l'ordre de DISTRICTS. Tout est composé ici, rien n'est enregistré ni samplé.
// bpm, key (demi-tons), len : doubles croches par mesure (16, ou 12 pour une valse), sw : swing.
// A, B : accords [fondamentale, notes] sur quatre mesures ; P : phrases de deux mesures [pas, note, durée] ; fa, fb : ordre des phrases en A et en B.
// lead, arp, pad, comp : timbres (VOICE) ; dr : batterie [grosse caisse, caisse claire, charleston, percussion] en pas ; amb : fond [fréquence, volume].
const SONGS = [
  { // Néo-Shinjuku : lofi de minuit
    bpm: 72, key: 0, sw: .22, A: [[5, [0, 4, 7, 11, 14]], [7, [0, 4, 9, 14]], [4, [0, 3, 7, 10]], [9, [0, 3, 7, 10, 14]]], B: [[2, [0, 3, 7, 10, 14]], [7, [0, 5, 10, 14]], [0, [0, 4, 7, 11, 14]], [9, [0, 3, 7, 10]]],
    P: [[[0, 16, 3], [3, 14, 1], [4, 12, 4], [10, 9, 2], [12, 12, 4], [18, 14, 2], [20, 16, 3], [23, 19, 1], [24, 16, 7]], [[2, 14, 2], [4, 16, 2], [6, 14, 2], [8, 12, 5], [16, 9, 3], [19, 7, 1], [20, 9, 4], [26, 12, 5]], [[0, 19, 4], [4, 21, 2], [6, 19, 2], [8, 16, 5], [15, 14, 1], [16, 16, 3], [19, 14, 1], [20, 12, 8]], [[4, 21, 2], [6, 24, 4], [12, 21, 2], [14, 19, 2], [16, 21, 6], [24, 19, 2], [26, 16, 6]], [[0, 12, 2], [2, 14, 2], [4, 19, 6], [12, 16, 3], [18, 14, 2], [20, 12, 2], [22, 9, 2], [24, 12, 8]]],
    fa: [0, 1, 2, 1], fb: [3, 4], lead: 'pulse', arp: 'koto', bass: { 0: [0, 5], 7: [0, 1], 8: [7, 3], 14: [12, 2] }, dr: [[0, 7, 10], [4, 12], [0, 2, 4, 6, 8, 10, 12, 14], []], amb: [2600, .004] },
  { // Baie d'Umi : bossa au bord de l'eau
    bpm: 86, key: 0, sw: .1, A: [[0, [0, 4, 7, 11, 14]], [9, [0, 3, 7, 10, 14]], [2, [0, 3, 7, 10, 14]], [7, [0, 4, 10, 14]]], B: [[5, [0, 4, 7, 11]], [5, [0, 3, 7, 9]], [4, [0, 3, 7, 10]], [9, [0, 4, 7, 10]]],
    P: [[[0, 16, 3], [3, 19, 3], [6, 21, 4], [12, 19, 2], [16, 16, 3], [19, 14, 3], [22, 12, 6]], [[0, 14, 3], [3, 17, 3], [6, 21, 4], [12, 17, 2], [16, 16, 3], [19, 14, 3], [22, 11, 6]], [[2, 19, 2], [4, 23, 3], [7, 24, 5], [16, 24, 3], [19, 23, 2], [21, 19, 3], [24, 16, 6]], [[0, 21, 3], [3, 19, 3], [6, 17, 4], [12, 14, 2], [16, 19, 6], [24, 17, 3], [27, 14, 4]], [[0, 21, 6], [8, 19, 2], [10, 17, 4], [16, 20, 6], [24, 17, 6]], [[0, 19, 6], [8, 16, 2], [10, 14, 4], [16, 13, 6], [24, 16, 6]]],
    fa: [0, 1, 2, 3], fb: [4, 5], lead: 'steel', arp: 0, comp: [[0, 3, 6, 11], [2, 5, 10, 13], 'nylon'], bass: { 0: [0, 5], 6: [7, 2], 8: [7, 5], 14: [0, 2] }, dr: [[0, 8], [], [2, 6, 10, 14], [0, 3, 6, 10, 12]], amb: [520, .075, 1] },
  { // Canal d'Akane : koto et tambour, gamme miyako-bushi
    bpm: 64, key: -3, sw: 0, A: [[0, [0, 7, 12]], [0, [0, 7, 13]], [5, [0, 3, 7]], [0, [0, 5, 7]]], B: [[8, [0, 4, 11]], [1, [0, 4, 7]], [5, [0, 3, 7]], [0, [0, 7, 12]]],
    P: [[[0, 12, 4], [6, 13, 1], [7, 12, 3], [12, 8, 3], [16, 7, 8], [28, 5, 2], [30, 7, 2]], [[0, 8, 4], [4, 7, 2], [6, 5, 6], [14, 1, 2], [16, 0, 10]], [[2, 19, 3], [5, 20, 1], [6, 19, 4], [12, 17, 3], [16, 13, 4], [20, 12, 8]], [[0, 20, 4], [4, 19, 4], [8, 12, 6], [16, 13, 6], [24, 17, 6]], [[0, 17, 4], [4, 20, 4], [8, 17, 4], [16, 12, 10]]],
    fa: [0, 1, 2, 1], fb: [3, 4], lead: 'koto2', arp: 'koto', bass: { 0: [0, 10], 12: [0, 3] }, dr: [[0, 11], [], [], [6, 14]], taiko: 1, amb: [900, .03, 1] },
  { // Parc Hoshi : valse pour boîte à musique
    bpm: 92, key: 2, len: 12, sw: 0, A: [[0, [0, 4, 7, 11]], [9, [0, 3, 7, 10]], [5, [0, 4, 7, 11]], [7, [0, 4, 7, 9]]], B: [[2, [0, 3, 7, 10]], [7, [0, 4, 7, 10]], [4, [0, 3, 7, 10]], [9, [0, 3, 7, 10]]],
    P: [[[0, 19, 4], [4, 16, 4], [8, 12, 4], [12, 16, 6], [18, 14, 2], [20, 12, 4]], [[0, 21, 4], [4, 17, 4], [8, 16, 4], [12, 14, 8], [20, 11, 4]], [[0, 24, 6], [6, 23, 2], [8, 19, 4], [12, 21, 6], [18, 19, 2], [20, 16, 4]], [[0, 17, 4], [4, 21, 4], [8, 24, 4], [12, 23, 8]], [[0, 17, 4], [4, 14, 4], [8, 21, 4], [12, 19, 10]], [[0, 19, 4], [4, 16, 4], [8, 14, 4], [12, 12, 10]]],
    fa: [0, 1, 2, 3], fb: [4, 5], lead: 'box', arp: 0, comp: [[4, 8], [4, 8], 'nylon'], bass: { 0: [0, 5] }, dr: [[0], [], [4, 8], []], amb: [4200, .006, 1] },
  { // Halles de Midori : groove de marché
    bpm: 94, key: 2, sw: .3, A: [[0, [0, 3, 7, 10]], [0, [0, 3, 7, 10, 14]], [5, [0, 4, 7, 10]], [0, [0, 3, 7, 10]]], B: [[8, [0, 4, 7, 11]], [10, [0, 4, 7, 9]], [0, [0, 3, 7, 10]], [0, [0, 3, 7, 10, 14]]],
    P: [[[0, 12, 2], [3, 15, 2], [6, 17, 2], [8, 19, 4], [14, 17, 2], [16, 15, 3], [19, 12, 3], [24, 10, 2], [26, 12, 5]], [[0, 21, 3], [3, 19, 3], [6, 17, 4], [12, 15, 2], [16, 12, 3], [19, 15, 3], [22, 12, 8]], [[2, 22, 2], [4, 24, 4], [10, 22, 2], [12, 19, 3], [16, 17, 2], [18, 19, 6], [26, 15, 4]], [[0, 24, 6], [8, 20, 6], [16, 22, 6], [24, 19, 2], [26, 17, 5]], [[0, 19, 3], [3, 15, 3], [6, 12, 6], [16, 10, 3], [19, 12, 10]]],
    fa: [0, 1, 2, 1], fb: [3, 4], lead: 'pulse', arp: 0, comp: [[2, 7, 10], [3, 6, 14], 'clav'], bass: { 0: [0, 2], 3: [0, 1], 6: [10, 2], 8: [12, 1], 10: [7, 2], 14: [10, 2] }, dr: [[0, 6, 10], [4, 12], [0, 2, 3, 4, 6, 8, 10, 11, 12, 14], [7]], amb: [0, 0] },
  { // Nuits de Kabuki : synthwave
    vol: 1.3, bpm: 106, key: -5, sw: 0, A: [[0, [0, 3, 7, 14]], [8, [0, 4, 7, 11]], [3, [0, 4, 7, 11]], [10, [0, 4, 7, 14]]], B: [[5, [0, 3, 7, 10]], [7, [0, 3, 7, 10]], [8, [0, 4, 7]], [10, [0, 4, 7]]],
    P: [[[0, 19, 6], [6, 15, 2], [8, 14, 4], [12, 12, 4], [16, 15, 6], [22, 14, 2], [24, 12, 6]], [[0, 10, 4], [4, 15, 4], [8, 19, 6], [16, 17, 6], [22, 14, 2], [24, 10, 6]], [[0, 24, 3], [3, 22, 3], [6, 19, 8], [16, 20, 3], [19, 19, 3], [22, 15, 8]], [[0, 22, 3], [3, 19, 3], [6, 15, 6], [16, 22, 6], [24, 26, 6]], [[0, 20, 8], [8, 17, 6], [16, 19, 8], [24, 22, 6]], [[0, 24, 8], [8, 20, 6], [16, 22, 14]]],
    fa: [0, 1, 2, 3], fb: [4, 5], lead: 'saw', arp: 'pluck', dens: 6, bass: { 0: [0, 1], 2: [0, 1], 4: [12, 1], 6: [0, 1], 8: [0, 1], 10: [0, 1], 12: [12, 1], 14: [7, 1] }, bw: 'sawtooth', dr: [[0, 4, 8, 12], [4, 12], [2, 6, 10, 14], []], amb: [0, 0] },
  { // Port d'Aoi : quai désert, sonar et corne de brume
    vol: 0.8, bpm: 62, key: -4, sw: .1, A: [[0, [0, 4, 7, 11, 14]], [4, [0, 3, 7, 10]], [5, [0, 4, 7, 11]], [5, [0, 3, 7, 9]]], B: [[9, [0, 3, 7, 10, 14]], [2, [0, 3, 7, 10]], [5, [0, 4, 7, 11]], [7, [0, 5, 7, 10]]],
    P: [[[0, 19, 8], [10, 16, 4], [16, 14, 10]], [[0, 12, 6], [8, 16, 6], [16, 17, 4], [20, 14, 8]], [[4, 23, 4], [8, 19, 6], [16, 23, 4], [20, 19, 8]], [[0, 21, 8], [10, 16, 4], [16, 20, 8], [26, 17, 4]], [[0, 16, 8], [10, 12, 4], [16, 17, 12]], [[0, 21, 8], [10, 19, 4], [16, 19, 4], [20, 17, 8]]],
    fa: [0, 1, 2, 3], fb: [4, 5], lead: 'flute', arp: 'sonar', dens: 1, bass: { 0: [0, 10], 12: [7, 3] }, dr: [[0, 10], [8], [4, 12], []], horn: 1, amb: [380, .085, 1] },
  { // Onsen de Yuki : cloches sous la neige
    vol: 0.9, bpm: 58, key: 5, sw: 0, A: [[0, [0, 7, 11, 16]], [7, [0, 4, 7, 9]], [5, [0, 4, 7, 11]], [0, [0, 4, 7, 14]]], B: [[9, [0, 3, 7, 10]], [4, [0, 3, 7, 10]], [5, [0, 4, 7, 11]], [7, [0, 5, 7]]],
    P: [[[0, 16, 4], [4, 19, 4], [8, 23, 8], [16, 21, 4], [20, 19, 10]], [[0, 21, 4], [4, 16, 4], [8, 12, 6], [16, 14, 4], [20, 12, 10]], [[0, 28, 6], [8, 23, 6], [16, 26, 6], [24, 19, 6]], [[0, 24, 6], [8, 21, 6], [16, 19, 14]], [[0, 24, 4], [4, 21, 4], [8, 16, 6], [16, 23, 4], [20, 19, 8]], [[0, 17, 4], [4, 21, 4], [8, 24, 6], [16, 19, 4], [20, 24, 8]]],
    fa: [0, 1, 2, 3], fb: [4, 5], lead: 'bell', arp: 'box', dens: 2, bass: { 0: [0, 12] }, dr: [[], [], [], []], amb: [300, .06, 1] },
  { // Colline Sakura : shamisen et flûte
    vol: 0.75, bpm: 78, key: 3, sw: .18, A: [[5, [0, 4, 7, 11]], [4, [0, 3, 7, 10]], [2, [0, 3, 7, 10]], [0, [0, 4, 7, 14]]], B: [[9, [0, 3, 7, 10]], [7, [0, 4, 7, 9]], [5, [0, 4, 7, 11]], [7, [0, 5, 7, 10]]],
    P: [[[0, 16, 2], [2, 19, 2], [4, 21, 5], [10, 19, 2], [12, 16, 4], [16, 14, 5], [22, 12, 2], [24, 14, 6]], [[0, 14, 3], [3, 12, 3], [6, 9, 7], [16, 7, 3], [19, 12, 3], [22, 16, 8]], [[0, 24, 4], [4, 21, 2], [6, 19, 4], [12, 21, 3], [16, 19, 6], [24, 14, 6]], [[0, 21, 3], [3, 24, 3], [6, 26, 6], [14, 24, 2], [16, 19, 4], [20, 16, 8]], [[0, 21, 6], [8, 19, 4], [12, 16, 4], [16, 14, 6], [24, 19, 6]], [[0, 16, 4], [4, 19, 4], [8, 21, 6], [16, 26, 6], [24, 24, 6]]],
    fa: [0, 1, 2, 3], fb: [4, 5], lead: 'flute', arp: 'koto', dens: 4, bass: { 0: [0, 6], 8: [7, 4], 14: [0, 2] }, dr: [[0, 8], [12], [2, 6, 10, 14], [4, 7]], amb: [2000, .012, 1] },
  { // Akiba Électrique : chiptune
    vol: 1.1, bpm: 124, key: 0, sw: 0, A: [[0, [0, 4, 7]], [7, [0, 4, 7]], [9, [0, 3, 7]], [5, [0, 4, 7]]], B: [[2, [0, 3, 7]], [4, [0, 3, 7]], [5, [0, 4, 7]], [7, [0, 4, 7]]],
    P: [[[0, 24, 2], [2, 19, 2], [4, 16, 2], [6, 19, 2], [8, 24, 3], [12, 26, 2], [14, 28, 2], [16, 26, 4], [20, 23, 2], [22, 19, 6], [30, 19, 2]], [[0, 21, 2], [2, 24, 2], [4, 28, 4], [8, 26, 2], [10, 24, 4], [16, 21, 3], [19, 24, 3], [22, 21, 2], [24, 17, 6]], [[0, 28, 3], [3, 28, 3], [6, 24, 4], [12, 19, 2], [14, 24, 2], [16, 23, 3], [19, 26, 3], [22, 23, 8]], [[0, 24, 2], [4, 24, 2], [6, 21, 2], [8, 28, 6], [16, 29, 2], [18, 28, 2], [20, 24, 4], [26, 21, 4]], [[0, 26, 4], [4, 21, 4], [8, 17, 6], [16, 28, 4], [20, 23, 4], [24, 19, 6]], [[0, 24, 4], [4, 21, 4], [8, 24, 6], [16, 26, 4], [20, 23, 4], [24, 26, 6]]],
    fa: [0, 1, 2, 3], fb: [4, 5], lead: 'chip', arp: 'chip2', dens: 9, bass: { 0: [0, 1], 2: [12, 1], 4: [0, 1], 6: [12, 1], 8: [0, 1], 10: [12, 1], 12: [0, 1], 14: [7, 1] }, dr: [[0, 6, 8], [4, 12], [0, 2, 4, 6, 8, 10, 12, 14], []], amb: [0, 0] },
  { // Tokyo Zéro : le grand final
    vol: 0.9, bpm: 82, key: -1, sw: .08, A: [[9, [0, 3, 7, 14]], [5, [0, 4, 7, 11]], [0, [0, 4, 7, 14]], [7, [0, 4, 7, 14]]], B: [[5, [0, 4, 7, 11]], [7, [0, 4, 7, 9]], [4, [0, 3, 7, 10]], [9, [0, 3, 7, 10]]],
    P: [[[0, 16, 6], [6, 19, 2], [8, 21, 8], [16, 24, 6], [22, 21, 2], [24, 19, 6]], [[0, 19, 6], [6, 16, 2], [8, 12, 6], [16, 14, 10]], [[0, 28, 6], [8, 26, 4], [12, 24, 4], [16, 21, 6], [24, 24, 6]], [[0, 24, 6], [8, 19, 6], [16, 23, 4], [20, 26, 8]], [[0, 21, 4], [4, 24, 4], [8, 28, 6], [16, 26, 10]], [[0, 23, 6], [8, 19, 6], [16, 24, 4], [20, 21, 8]]],
    fa: [0, 1, 2, 3], fb: [4, 5], lead: 'saw', arp: 'box', dens: 5, bass: { 0: [0, 6], 8: [0, 3], 11: [7, 2], 14: [12, 2] }, dr: [[0, 7, 8], [4, 12], [0, 2, 4, 6, 8, 10, 12, 14], [3, 11]], amb: [2600, .003] },
];
// Le moteur : nappe, basse, arpège, batterie qui arrive avec le courant, mélodie, écho et craquement de vinyle.
const Mus = {
  on: true, c: null, step: 0, next: 0, bpm: 72, lit: 0, key: 0, city: -1, song: null,
  build(c, out) {
    const G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    this.c = c; this.master = G(.0001, out); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3600; lp.Q.value = .3; lp.connect(this.master); this.bus = lp;
    const d = c.createDelay(2), fb = G(.34, d), dl = c.createBiquadFilter(); d.delayTime.value = 60 / this.bpm * .75; dl.type = 'lowpass'; dl.frequency.value = 1700; this.dly = d; d.connect(dl); dl.connect(fb); dl.connect(G(.5, lp)); this.echo = d;
    // bande un peu voilée : une même oscillation lente désaccorde tout
    const lfo = c.createOscillator(); lfo.frequency.value = .55; this.wow = c.createGain(); this.wow.gain.value = 7; lfo.connect(this.wow); lfo.start();
    const pulse = w => { const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) im[i] = 2 / (i * Math.PI) * Math.sin(Math.PI * i * w); return c.createPeriodicWave(re, im); };
    this.w25 = pulse(.25); this.w12 = pulse(.125); this.w50 = pulse(.5);
    const nb = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const vb = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), vd = vb.getChannelData(0); for (let i = 0; i < vd.length; i++) vd[i] = (Math.random() * 2 - 1) * .05 + (Math.random() < .00016 ? (Math.random() - .5) * 1.6 : 0);
    const v = c.createBufferSource(); v.buffer = vb; v.loop = true; const vf = c.createBiquadFilter(); vf.type = 'bandpass'; vf.frequency.value = 2400; vf.Q.value = .4; v.connect(vf); vf.connect(G(.1, this.master)); v.start();
    this.duck = G(1, lp); // fond propre à la ville : vagues, vent, pluie
    const an = c.createBufferSource(); an.buffer = nb; an.loop = true; const af = this.af = c.createBiquadFilter(), ag = this.ag = G(0, this.master), sw = G(.6, ag), so = c.createOscillator(), sd = c.createGain(); af.type = 'lowpass'; an.connect(af); af.connect(sw); so.frequency.value = .11; sd.gain.value = .4; so.connect(sd); sd.connect(sw.gain); so.start(); an.start();
    if (this.city < 0) this.city = 0; this.load();
  },
  note(m, t, d, o) { // m en demi-tons MIDI
    const c = this.c, s = c.createOscillator(), g = c.createGain(); o.w ? s.setPeriodicWave(o.w) : s.type = o.type || 'triangle'; s.frequency.value = 440 * Math.pow(2, (m - 69) / 12); this.wow.connect(s.detune);
    const a = o.a || .008, r = o.r || .12; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v, t + a); o.pluck ? g.gain.exponentialRampToValueAtTime(.0004, t + d + r) : (g.gain.setTargetAtTime(o.v * .65, t + a, .18), g.gain.setTargetAtTime(0, t + d, r / 3));
    s.connect(g); g.connect(o.to || this.duck); if (o.e) { const e = c.createGain(); e.gain.value = o.e; g.connect(e); e.connect(this.echo); } s.start(t); s.stop(t + d + r * 2 + .1); s.onended = () => { this.wow.disconnect(s.detune); g.disconnect(); };
  },
  hit(t, f, type, v, d, q = .8) { const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(b); b.connect(g); g.connect(this.bus); s.start(t, Math.random() * .8); s.stop(t + d + .02); s.onended = () => g.disconnect(); },
  kick(t, v) { const c = this.c, s = c.createOscillator(), g = c.createGain(); s.frequency.setValueAtTime(118, t); s.frequency.exponentialRampToValueAtTime(44, t + .12); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + .3); s.connect(g); g.connect(this.bus); s.start(t); s.stop(t + .32); this.duck.gain.setValueAtTime(.72, t); this.duck.gain.linearRampToValueAtTime(1, t + .26); },
  // timbres : [réglages de note, octave ajoutée, partiel supplémentaire [écart, volume]]
  VOICE: {
    pulse: [{ w: 'w25', v: .088, a: .012, r: .22, e: .45 }], chip: [{ w: 'w50', v: .05, a: .004, r: .06, e: .2 }], chip2: [{ w: 'w12', v: .03, a: .003, r: .04, pluck: true }], saw: [{ type: 'sawtooth', v: .05, a: .03, r: .3, e: .5 }, 0, [.12, .8]],
    koto: [{ type: 'triangle', v: .1, r: .8, pluck: true, e: .5 }], koto2: [{ w: 'w25', v: .15, r: 1.1, pluck: true, e: .55 }, 0, [12, .3]], steel: [{ type: 'triangle', v: .2, r: .55, pluck: true, e: .4 }, 0, [12, .35]], nylon: [{ type: 'triangle', v: .05, r: .3, pluck: true, e: .12 }], clav: [{ w: 'w12', v: .035, r: .07, pluck: true, e: .15 }],
    box: [{ type: 'sine', v: .13, r: 1, pluck: true, e: .45 }, 12, [12, .3]], bell: [{ type: 'sine', v: .15, r: 2.2, pluck: true, e: .6 }, 0, [19.02, .28]], flute: [{ type: 'sine', v: .13, a: .07, r: .3, e: .5 }, 0, [12, .12]], pluck: [{ type: 'sawtooth', v: .034, r: .16, pluck: true, e: .3 }], sonar: [{ type: 'sine', v: .085, r: 2.4, pluck: true, e: .8 }, 12],
  },
  play(n, m, t, d, q = 1) { const [o, up = 0, part] = this.VOICE[n], O = { ...o, v: o.v * q }; if (o.w) O.w = this[o.w]; this.note(m + up, t, O.pluck ? .05 : d, O); if (part) this.note(m + up + part[0], t, O.pluck ? .04 : d, { ...O, v: O.v * part[1], e: 0 }); },
  load() { const g = this.song = SONGS[this.city]; this.bpm = g.bpm; this.step = 0; const t = this.c.currentTime; this.dly.delayTime.setTargetAtTime(Math.min(1.5, 60 / g.bpm * .75), t, .05); this.af.frequency.setTargetAtTime(g.amb[0] || 400, t, .2); this.ag.gain.setTargetAtTime(g.amb[1], t, .6); },
  // change de morceau en fondu ; sans effet si c'est déjà le bon
  go(i) { if (i === this.city) return; this.city = i; if (!this.c) return; const c = this.c, g = this.master.gain, t = c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(.0001, t, .28); clearTimeout(this.swap); this.swap = setTimeout(() => { this.load(); this.next = this.c.currentTime + .25; this.set(this.on); }, 1300); this.hush = t + 1.3; },
  // une double croche ; i avance sans fin, forme de 32 mesures A A B A
  tick(i, t) {
    const G = this.song, len = G.len || 16, s16 = 60 / this.bpm / 4, k = i % len, bar = Math.floor(i / len), sec = Math.floor(bar / 8) % 4, isB = sec === 2, [root, ch] = (isB ? G.B : G.A)[bar % 4], base = 48 + G.key, L = this.lit, has = (l, q) => l.includes(q);
    if (k % 2) t += s16 * G.sw;
    t += Math.random() * .006;
    if (k === 0) ch.forEach((n, j) => this.note(base + ((root + n) % 24), t + j * .022, s16 * (len - 2), { type: 'triangle', v: .04, a: .09, r: .7 }));
    if (G.comp) { if (has(G.comp[bar % 2], k)) ch.slice(0, 4).forEach((n, j) => this.play(G.comp[2], base + 12 + ((root + n) % 12), t + j * .012, s16)); }
    else if (k === 10 && bar % 2) ch.slice(1, 4).forEach((n, j) => this.note(base + ((root + n) % 24), t + j * .015, s16 * 4, { w: this.w25, v: .016, a: .02, r: .3 }));
    const bl = G.bass[k]; if (bl && (k !== 14 || bar % 2 || G.bw)) this.note(36 + G.key + (root > 6 ? root - 12 : root) + (bl[0] === 10 && ch.includes(11) ? 12 : bl[0]), t, s16 * bl[1], G.bw ? { type: G.bw, v: .05, r: .08, pluck: true } : { type: 'triangle', v: .105, r: .09 });
    // arpège clairsemé, toujours le même pour une mesure donnée
    const h = (bar * 7 + k * 5 + sec * 3) % 11; if (G.arp && k % 2 === 0 && h < (G.dens || 3)) this.play(G.arp, base + 24 + ((root + ch[(k / 2 + bar) % ch.length]) % 12), t, s16);
    // batterie : arrive avec le courant
    const [K, C, H, R0] = G.dr; if (L > .04 && bar > 1) {
      if (has(K, k) && !(k === 10 && bar % 2)) G.taiko ? (this.kick(t, k ? .2 : .34), this.hit(t, 260, 'lowpass', .2, .22)) : this.kick(t, k ? .16 : .22);
      if (has(C, k)) { this.hit(t, 1500, 'bandpass', .13, .16); this.hit(t, 5200, 'highpass', .03, .09); }
      if (has(R0, k)) this.hit(t, 1900, 'bandpass', .11, .045, 6);
      if (L > .12 && has(H, k)) this.hit(t, 7400, 'highpass', k % 4 === 2 ? .06 : .03, k === 14 ? .12 : .035);
    }
    if (G.horn && k === 0 && bar % 16 === 5) this.note(36 + G.key, t, 3.2, { type: 'sawtooth', v: .028, a: .5, r: 1.2, e: .5 });
    // mélodie : une phrase sur deux au début, presque toujours quand la ville est allumée
    const pr = Math.floor(bar / 2), ph = G.P[isB ? G.fb[pr % G.fb.length] : G.fa[pr % G.fa.length]], q = i % (len * 2), sing = sec !== 0 || bar >= 32; if ((sing && (L > .3 || pr % 2 === 0)) || (!sing && bar >= 4)) for (const [a, m, d] of ph) if (a === q) { this.play(G.lead, base + 12 + m, t, s16 * d * .9); if (L > .6 && sec > 1) this.note(base + 24 + m, t, s16 * d * .7, { type: 'sine', v: .012, a: .03, r: .3, e: .3 }); }
  },
  start(c) {
    if (this.c || !c) return; this.build(c, c.destination); this.next = c.currentTime + .15;
    setInterval(() => { if (c.state !== 'running') return; if (this.next < c.currentTime) this.next = c.currentTime + .08; while (this.next < c.currentTime + .45) { if (this.on && !(this.next < this.hush)) this.tick(this.step, this.next); this.step++; this.next += 60 / this.bpm / 4; } }, 120);
    this.set(this.on);
  },
  set(on) { this.on = on; if (this.c) { const g = this.master.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(on ? 1.15 * (this.song && this.song.vol || 1) : .0001, t, on ? .8 : .15); } },
};
