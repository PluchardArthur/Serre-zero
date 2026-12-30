// Grandes révélations : espèce, variante, maîtrise d'or, capsule.
// Espèce : les parents se rapprochent, l'ADN s'enroule, puis la plante éclot en grand.
const Reveal = {
  q: [], on: false, t: 0, k: 0, big: {}, parts: [],
  sprite(k, st, sw) { const id = [k, st, sw].join(); return this.big[id] || (this.big[id] = plantSpr(k, st, SWAY[sw], 0)); },
  show(k, o = {}) { if (this.q.length > 3) return; this.q.push({ k, ...o }); if (!this.on) this.next(); },
  next() {
    const el = $('born'); if (!this.q.length) { this.on = false; el.hidden = true; return; }
    const o = this.o = this.q.shift(), k = this.k = o.k; this.col = o.col || PLANTS[k].col; this.on = true; this.t = calm ? 3 : o.kind && o.kind !== 'capsule' ? .85 : 0; this.parts = []; el.hidden = false; el.className = ''; el.style.setProperty('--c', this.col);
    $('bKind').textContent = o.top || 'Nouvelle espèce'; $('bName').textContent = o.name || PLANTS[k].name; $('bInfo').textContent = o.info || PLANTS[k].info; $('bCount').textContent = o.count || `${S.found.length} sur ${HYB.length} espèces créées. Bonus de collection : +${Math.round((collBonus(S) - 1) * 100)} %`;
    this.last = performance.now(); Snd.birth(); requestAnimationFrame(t => this.frame(t));
  },
  tap() { if (this.t < 1.1) this.t = 1.1; else if (this.t > 1.9) this.next(); },
  frame(now) {
    if (!this.on) return; requestAnimationFrame(t => this.frame(t)); const dt = Math.min(.05, (now - this.last) / 1000); if (dt < .025) return; this.last = now; this.t += dt;
    const cv = $('bCv'), b = cv.getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1), sc = Math.max(1, Math.round(Math.min(b.width / 150, b.height / 120) * dpr)), W = Math.ceil(b.width * dpr / sc), H = Math.ceil(b.height * dpr / sc);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const c = cv.getContext('2d'), T = this.t, O = this.o, P = { col: this.col }, [pa, pb] = O.kind ? [0, 0] : PLANTS[this.k].from, side = O.kind ? [this.col, '#ffffff'] : [PLANTS[pa].col, PLANTS[pb].col], wide = W > H * 1.3, cx = Math.round(W * (wide ? .32 : .5)), cy = Math.round(H * (wide ? .72 : .56)), dot = (x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
    c.clearRect(0, 0, W, H); c.imageSmoothingEnabled = false; const lit = (x, y, rad, col, a) => { c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, a); c.imageSmoothingEnabled = true; c.drawImage(lightSpr(col), x - rad, y - rad, rad * 2, rad * 2); c.imageSmoothingEnabled = false; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; };
    if (T < 1.15 && O.kind) { // capsule qui tremble et s'ouvre
      const u = T / 1.15, sh = Math.sin(T * 46) * 4 * u, q = 17, X = cx + sh, Y = cy - 16 - Math.abs(Math.sin(T * 9)) * 3; lit(cx, cy - 16, 30 + 50 * u, P.col, .3 + .6 * u);
      if (O.kind === 'capsule') for (let y = -q; y <= q; y++) { const h = Math.round(Math.sqrt(q * q - y * y)), gap = y < 0 ? -Math.round(u * u * 5) : Math.round(u * u * 5); dot(X - h, Y + y + gap, '#04101a', h * 2 + 1); if (h > 1) { dot(X - h + 1, Y + y + gap, y < -1 ? '#ff3f7e' : y > 1 ? '#e6f2f7' : '#30465a', h * 2 - 1); dot(X - h + 1 + h * .35, Y + y + gap, y < -1 ? '#ff9cc0' : y > 1 ? '#ffffff' : '#7ff0ff', Math.max(1, h * .3 | 0)); } }
      return;
    }
    if (T < 1.15) { // rapprochement
      const u = T / 1.15, e = u * u, gap = (1 - e) * Math.min(W * .32, 52), tw = Math.sin(T * 14) > 0 ? 3 : 1;
      lit(cx, cy - 14, 20 + 60 * e, '#ffffff', .2 + .7 * e);
      for (const [p, s] of [[pa, -1], [pb, 1]]) { lit(cx + s * gap, cy - 12, 34, PLANTS[p].col, .6); c.globalAlpha = 1 - e * .7; c.drawImage(this.sprite(p, STAGES - 1, tw).A, Math.round(cx + s * gap) - OX, cy - OY); c.globalAlpha = 1; }
      for (let i = -34; i <= 34; i++) { const a = i * .24 + T * 9, r = 9 * (1 - e * .4), y = cy - 14 + i * (1 + .3 * u); if (Math.abs(i) > 34 * Math.min(1, u * 2)) continue; dot(cx + Math.sin(a) * r, y, PLANTS[pa].col, 2, 1); dot(cx - Math.sin(a) * r, y, PLANTS[pb].col, 2, 1); if (i % 4 === 0) for (let j = -r; j < r; j += 2) dot(cx + Math.sin(a) * j, y, '#ffffff'); }
      for (let i = 0; i < 40; i++) { const a = i * 2.4 + T * 3, d = ((i * 17 % 60) + 70 * (1 - (u + i / 40) % 1)); dot(cx + Math.cos(a) * d, cy - 14 + Math.sin(a) * d * .8, i % 2 ? PLANTS[pa].col : PLANTS[pb].col); }
      return;
    }
    const v = T - 1.15, el = $('born'); if (!el.className) { el.className = 'open'; for (let i = 0; i < 130; i++) { const a = Math.random() * 6.28, q = 20 + Math.random() * 95; this.parts.push({ x: cx, y: cy - 16, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 22, l: .9 + Math.random() * 1.6, c: [P.col, side[0], side[1], '#ffffff'][i % 4] }); } }
    // rayons, halo et onde de choc
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7 + T * .22, w = .1 + .05 * Math.sin(T * 1.4 + i), g = c.createRadialGradient(cx, cy - 16, 6, cx, cy - 16, W * .7), q = rgb(i % 2 ? P.col : '#ffffff').join(); g.addColorStop(0, `rgba(${q},${.3 * Math.min(1, v * 2)})`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.beginPath(); c.moveTo(cx, cy - 16); c.arc(cx, cy - 16, W * .8, a - w, a + w); c.fill(); } c.globalCompositeOperation = 'source-over';
    lit(cx, cy - 18, 62 + 5 * Math.sin(T * 2), P.col, .85);
    for (const o of [0, .22]) { const q = (v - o) * 95; if (q > 0 && q < W) { c.globalAlpha = Math.max(0, 1 - (v - o) * 1.3); for (let a = 0; a < 6.28; a += .8 / Math.max(6, q) * 2) dot(cx + Math.cos(a) * q, cy - 14 + Math.sin(a) * q * .55, o ? '#ffffff' : P.col, 2, 2); c.globalAlpha = 1; } }
    // socle d'eau et plante qui pousse d'un coup, en double taille
    for (let i = -24; i <= 24; i++) { const h = Math.round(5 * Math.sqrt(1 - (i / 25) ** 2)); dot(cx + i, cy - h + 3, '#0d3a4a', 1, h * 2); if ((i + 40) % 7 < 3) dot(cx + i, cy + 3, P.col); }
    if (O.kind === 'capsule') { const z = Math.max(1, Math.round(5 * Math.min(1, v / .3))); if (O.deco !== undefined) drawDeco(c, null, O.deco, Math.round(cx - 4.5 * z), cy - 10 * z + 2, z); else { const h = ICONS[O.icon]; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (parseInt(h.substr(y * 2, 2), 16) >> (7 - x) & 1) { dot(cx - 4 * z + x * z, cy - 8 * z - 2 + y * z, x + y < 5 ? '#ffffff' : P.col, z, z); } } }
    else { const g = Math.min(1, v / .55), st = Math.min(STAGES - 1, Math.floor(g * STAGES)), z = 2 * (1 + .22 * Math.sin(Math.min(1, Math.max(0, v - .45) / .4) * Math.PI)), sv = calm ? 2 : Math.round(2 + 1.7 * Math.sin(T * 1.6)), sp = O.q ? varSpr(this.k, st, sv, O.q, 0) : this.sprite(this.k, st, sv), w = PW * z, h = PH * z;
    c.globalAlpha = .28; c.save(); c.translate(0, cy * 2 + 4); c.scale(1, -1); c.drawImage(sp.A, Math.round(cx - OX * z), Math.round(cy - OY * z), w, h * .999); c.restore(); c.globalAlpha = 1;
    c.drawImage(sp.A, Math.round(cx - OX * z), Math.round(cy - OY * z), Math.round(w), Math.round(h)); }
    this.parts = this.parts.filter(p => (p.l -= dt) > 0); for (const p of this.parts) { p.vx *= 1 - dt * 1.3; p.vy = p.vy * (1 - dt * 1.3) + 22 * dt; p.x += p.vx * dt; p.y += p.vy * dt; c.globalAlpha = Math.min(1, p.l * 1.5); dot(p.x, p.y, p.c, p.l > 1.4 ? 2 : 1, p.l > 1.4 ? 2 : 1); } c.globalAlpha = 1;
    for (let i = 0; i < 16; i++) { const a = i * 2.39 + T * .3, d = 26 + (i * 13 % 34), q = Math.sin(T * 3 + i * 1.7); if (q > .2) { const x = cx + Math.cos(a) * d, y = cy - 24 + Math.sin(a) * d * .8; dot(x, y, '#ffffff'); if (q > .7) { dot(x - 1, y, P.col, 3, 1); dot(x, y - 1, P.col, 1, 3); dot(x, y, '#ffffff'); } } }
    if (v < .35) { c.globalAlpha = 1 - v / .35; dot(0, 0, '#ffffff', W, H); c.globalAlpha = 1; }
  },
};
