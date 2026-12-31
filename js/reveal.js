// Grandes révélations : espèce, variante, maîtrise d'or, capsule.
// Espèce : les parents se rapprochent, l'ADN s'enroule, puis la plante éclot en grand.
const Reveal = {
  q: [], on: false, t: 0, k: 0, big: {}, parts: [],
  sprite(k, st, sw) { const id = [k, st, sw].join(); return this.big[id] || (this.big[id] = plantSpr(k, st, SWAY[sw], 0)); },
  show(k, o = {}) { if (this.q.length > 3) return; this.q.push({ k, ...o }); if (!this.on) this.next(); },
  next() {
    const el = $('born'); if (!this.q.length) { this.on = false; el.hidden = true; return; }
    const o = this.o = this.q.shift(), k = this.k = o.k; this.col = o.col || PLANTS[k].col; this.on = true; this.t = calm ? 3 : o.kind === 'capsule' ? -.9 : o.kind ? .85 : 0; this.parts = []; this.glass = []; this.crack = 0; el.hidden = false; el.className = ''; el.style.setProperty('--c', this.col);
    $('bKind').textContent = o.top || 'Nouvelle espèce'; $('bName').textContent = o.name || PLANTS[k].name; $('bInfo').textContent = o.info ?? PLANTS[k].info; $('bCount').textContent = o.count || `${S.found.length} sur ${HYB.length} espèces créées. Bonus de collection : +${Math.round((collBonus(S) - 1) * 100)} %`;
    const L = $('bLoot'); el.classList.toggle('tout', !!o.loot); L.hidden = !o.loot; L.innerHTML = ''; L.scrollTop = 0;
    (o.loot || []).forEach((x, i) => { const t = document.createElement('figure'); t.style.setProperty('--c', x.col); t.style.setProperty('--i', i); if (x.decos) t.className = 'decos'; t.innerHTML = `${x.decos ? '<div></div>' : icon(x.icon)}<strong></strong><figcaption></figcaption>`; t.children[1].textContent = x.n; t.children[2].textContent = x.t; for (const k of x.decos || []) { const c = mk(9, 10); drawDeco(c.getContext('2d'), null, k, 0, 0); t.firstChild.append(c); } L.append(t); });
    this.last = performance.now(); if (o.kind === 'capsule') Snd.tone(110, 2, .06, 'triangle', 620); else Snd.birth(); requestAnimationFrame(t => this.frame(t));
  },
  // Cube de verre : boîte 3D projetée, faces translucides, arêtes brillantes et lueur prisonnière. u va de 0 à 1.
  cube(c, dot, lit, cx, cy, T, u, col) {
    const shake = u > .5 ? (u - .5) * 7 : 0, X0 = cx + Math.sin(T * 61) * shake, Y0 = cy - 20 + Math.sin(T * 2.6) * 2 * (1 - u) + Math.cos(T * 53) * shake * .5, ay = .5 + u * u * 5.2, ax = .46 + Math.sin(T * 1.3) * .07, size = 17 * Math.min(1, u * 5) * (1 + .06 * Math.sin(u * 40) * Math.max(0, u - .6));
    const pt = ([x, y, z]) => { const a = x * Math.cos(ay) + z * Math.sin(ay), b = z * Math.cos(ay) - x * Math.sin(ay), e = y * Math.cos(ax) - b * Math.sin(ax), f = y * Math.sin(ax) + b * Math.cos(ax), k = 5.2 / (5.2 + f); return [X0 + a * size * k, Y0 + e * size * k, f]; };
    const V = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map(pt);
    const F = [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [4, 5, 1, 0], [3, 2, 6, 7]].map(q => { const [a, b, d, e] = q.map(n => V[n]); return { q: [a, b, d, e], front: (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0 }; });
    const line = (a, b, k, al, w = 1) => { const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))) || 1; c.globalAlpha = al; for (let i = 0; i <= n; i++) dot(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, k, w, w); c.globalAlpha = 1; };
    const on = (q, s, t) => { const [a, b, d, e] = q; return [0, 1].map(i => (a[i] * (1 - s) + b[i] * s) * (1 - t) + (e[i] * (1 - s) + d[i] * s) * t); }; // point (s, t) d'une face
    const fill = (q, k, al) => { c.globalAlpha = al; const ys = q.map(p => p[1]); for (let y = Math.ceil(Math.min(...ys)); y <= Math.max(...ys); y++) { const xs = []; q.forEach((p, i) => { const o = q[(i + 1) % 4]; if ((p[1] <= y) !== (o[1] <= y)) xs.push(p[0] + (y - p[1]) / (o[1] - p[1]) * (o[0] - p[0])); }); if (xs.length > 1) { const l = Math.min(...xs), h = Math.max(...xs); dot(l, y, k, Math.max(1, Math.round(h - l)), 1); } } c.globalAlpha = 1; };
    // reflet et ombre colorée au sol
    for (let i = -20; i <= 20; i++) { const h = 4 * Math.sqrt(1 - (i / 21) ** 2); c.globalAlpha = .12 + .3 * u; dot(cx + i, cy + 6 - h / 2, col, 1, Math.max(1, Math.round(h))); } c.globalAlpha = 1;
    lit(X0, Y0, 34 + 44 * u, col, .25 + .55 * u);
    for (const f of F) if (!f.front) { fill(f.q, '#9fdcf0', .1); f.q.forEach((p, i) => line(p, f.q[(i + 1) % 4], '#8fc4d8', .45)); }
    // la lueur enfermée et ses poussières
    const g = 3 + 3.5 * u + Math.sin(T * 9) * .8; lit(X0, Y0, 13 + 16 * u, '#ffffff', .75); for (let y = -g; y <= g; y++) for (let x = -g; x <= g; x++) if (Math.abs(x) + Math.abs(y) <= g) dot(X0 + x, Y0 + y, Math.abs(x) + Math.abs(y) < g * .55 ? '#ffffff' : col);
    for (let i = 0; i < 12; i++) { const p = pt([Math.sin(T * 2.2 + i * 2.1) * .72, Math.sin(T * 1.7 + i * 1.3) * .72, Math.cos(T * 2 + i * 2.6) * .72]); dot(p[0], p[1], i % 3 ? col : '#ffffff'); }
    for (const f of F) if (f.front) {
      fill(f.q, '#c4f0ff', .13); // éclats de lumière en biais, comme sur une vitre
      for (const [s0, w] of [[.18, .16], [.44, .06]]) fill([on(f.q, s0, .06), on(f.q, s0 + w, .06), on(f.q, Math.max(.04, s0 + w - .34), .94), on(f.q, Math.max(.04, s0 - .34), .94)], '#ffffff', .2);
      f.q.forEach((p, i) => line(p, f.q[(i + 1) % 4], '#eafaff', .95)); dot(f.q[0][0] - 1, f.q[0][1], '#ffffff', 3, 1); dot(f.q[0][0], f.q[0][1] - 1, '#ffffff', 1, 3);
      if (u > .52) { const w = Math.min(1, (u - .52) / .4), K = [[[.5, .5], [.32, .34], [.36, .16], [.14, .03]], [[.5, .5], [.7, .42], [.78, .2], [.97, .12]], [[.5, .5], [.44, .7], [.6, .84], [.52, .98]], [[.5, .5], [.26, .58], [.03, .74]], [[.7, .42], [.86, .6], [.98, .82]]]; // fissures
        for (const k of K) for (let i = 1; i < k.length; i++) { const q = Math.min(1, Math.max(0, w * (k.length - 1) - i + 1)); if (q > 0) { const a = k[i - 1], b = k[i]; line(on(f.q, ...a), on(f.q, a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q), '#ffffff', .95); } } }
    }
    for (const n of [.55, .72, .88]) if (u > n && this.crack < n) { this.crack = n; Snd.tick(); }
  },
  shards(x, y, col) { this.glass = Array.from({ length: 46 }, (_, i) => { const a = i * 2.4 + Math.random(), v = 35 + Math.random() * 95; return { x: x + Math.cos(a) * 9, y: y + Math.sin(a) * 9, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 28, r: Math.random() * 6.28, w: (Math.random() - .5) * 11, s: 2.5 + Math.random() * 5.5, l: 1.3 + Math.random() * 1.1, c: i % 4 ? '#c4f0ff' : col }; }); },
  drawShards(c, dt) { // triangles de verre qui tournoient, avec une arête qui accroche la lumière
    this.glass = (this.glass || []).filter(g => (g.l -= dt) > 0); for (const g of this.glass) { g.vx *= 1 - dt * .9; g.vy = g.vy * (1 - dt * .9) + 85 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.r += g.w * dt; const p = [0, 2.3, 4.1].map((a, i) => [g.x + Math.cos(g.r + a) * g.s * (i ? .7 : 1), g.y + Math.sin(g.r + a) * g.s * (i ? .7 : 1) * (.45 + .55 * Math.abs(Math.cos(g.r * .8)))]), al = Math.min(1, g.l * 1.6);
      c.beginPath(); p.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.closePath(); c.globalAlpha = al * .4; c.fillStyle = g.c; c.fill(); c.globalAlpha = al; c.strokeStyle = Math.cos(g.r * 2) > .3 ? '#ffffff' : '#9fdcf0'; c.lineWidth = .7; c.stroke(); } c.globalAlpha = 1; },
  tap() { if (this.t < 1.1) this.t = 1.1; else if (this.t > 1.9) { Hap.stop(); this.next(); } },
  frame(now) {
    if (!this.on) return; requestAnimationFrame(t => this.frame(t)); const dt = Math.min(.05, (now - this.last) / 1000); if (dt < .025) return; this.last = now; this.t += dt;
    const cv = $('bCv'), b = cv.getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1), sc = Math.max(1, Math.round(Math.min(b.width / 150, b.height / 120) * dpr)), W = Math.ceil(b.width * dpr / sc), H = Math.ceil(b.height * dpr / sc);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const c = cv.getContext('2d'), T = this.t, O = this.o, P = { col: this.col }, [pa, pb] = O.kind ? [0, 0] : PLANTS[this.k].from, side = O.kind ? [this.col, '#ffffff'] : [PLANTS[pa].col, PLANTS[pb].col], wide = W > H * 1.3, cx = Math.round(W * (wide ? .32 : .5)), cy = Math.round(H * (wide ? .72 : .56)), dot = (x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
    c.clearRect(0, 0, W, H); c.imageSmoothingEnabled = false; const lit = (x, y, rad, col, a) => { c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, a); c.imageSmoothingEnabled = true; c.drawImage(lightSpr(col), x - rad, y - rad, rad * 2, rad * 2); c.imageSmoothingEnabled = false; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; };
    if (T < 1.15 && (!O.kind || O.kind === 'capsule')) Hap.monte(O.kind ? (T + .9) / 2.05 : T / 1.15, now); // la main sent monter l'énergie
    if (T < 1.15 && O.kind) { if (O.kind === 'capsule') this.cube(c, dot, lit, cx, cy, T, (T + .9) / 2.05, P.col); return; }
    if (T < 1.15) { // rapprochement
      const u = T / 1.15, e = u * u, gap = (1 - e) * Math.min(W * .32, 52), tw = Math.sin(T * 14) > 0 ? 3 : 1;
      lit(cx, cy - 14, 20 + 60 * e, '#ffffff', .2 + .7 * e);
      for (const [p, s] of [[pa, -1], [pb, 1]]) { lit(cx + s * gap, cy - 12, 34, PLANTS[p].col, .6); c.globalAlpha = 1 - e * .7; c.drawImage(this.sprite(p, STAGES - 1, tw).A, Math.round(cx + s * gap) - OX, cy - OY); c.globalAlpha = 1; }
      for (let i = -34; i <= 34; i++) { const a = i * .24 + T * 9, r = 9 * (1 - e * .4), y = cy - 14 + i * (1 + .3 * u); if (Math.abs(i) > 34 * Math.min(1, u * 2)) continue; dot(cx + Math.sin(a) * r, y, PLANTS[pa].col, 2, 1); dot(cx - Math.sin(a) * r, y, PLANTS[pb].col, 2, 1); if (i % 4 === 0) for (let j = -r; j < r; j += 2) dot(cx + Math.sin(a) * j, y, '#ffffff'); }
      for (let i = 0; i < 40; i++) { const a = i * 2.4 + T * 3, d = ((i * 17 % 60) + 70 * (1 - (u + i / 40) % 1)); dot(cx + Math.cos(a) * d, cy - 14 + Math.sin(a) * d * .8, i % 2 ? PLANTS[pa].col : PLANTS[pb].col); }
      return;
    }
    const v = T - 1.15, el = $('born'); if (!el.classList.contains('open')) { el.classList.add('open'); Hap.boum(); if (O.kind === 'capsule' && !calm) { Snd.glass(); Snd.gold(); this.shards(cx, cy - 20, P.col); } for (let i = 0; i < 130; i++) { const a = Math.random() * 6.28, q = 20 + Math.random() * 95; this.parts.push({ x: cx, y: cy - 16, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 22, l: .9 + Math.random() * 1.6, c: [P.col, side[0], side[1], '#ffffff'][i % 4] }); } }
    // rayons, halo et onde de choc
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7 + T * .22, w = .1 + .05 * Math.sin(T * 1.4 + i), g = c.createRadialGradient(cx, cy - 16, 6, cx, cy - 16, W * .7), q = rgb(i % 2 ? P.col : '#ffffff').join(); g.addColorStop(0, `rgba(${q},${.3 * Math.min(1, v * 2)})`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.beginPath(); c.moveTo(cx, cy - 16); c.arc(cx, cy - 16, W * .8, a - w, a + w); c.fill(); } c.globalCompositeOperation = 'source-over';
    lit(cx, cy - 18, 62 + 5 * Math.sin(T * 2), P.col, .85);
    for (const o of [0, .22]) { const q = (v - o) * 95; if (q > 0 && q < W) { c.globalAlpha = Math.max(0, 1 - (v - o) * 1.3); for (let a = 0; a < 6.28; a += .8 / Math.max(6, q) * 2) dot(cx + Math.cos(a) * q, cy - 14 + Math.sin(a) * q * .55, o ? '#ffffff' : P.col, 2, 2); c.globalAlpha = 1; } }
    // socle d'eau et plante qui pousse d'un coup, en double taille
    for (let i = -24; i <= 24 && !O.loot; i++) { const h = Math.round(5 * Math.sqrt(1 - (i / 25) ** 2)); dot(cx + i, cy - h + 3, '#0d3a4a', 1, h * 2); if ((i + 40) % 7 < 3) dot(cx + i, cy + 3, P.col); }
    if (O.loot) { /* le butin est affiché en tuiles sous le cube */ }
    else if (O.kind === 'capsule') { const z = Math.max(1, Math.round(5 * Math.min(1, v / .3))); if (O.deco !== undefined) drawDeco(c, null, O.deco, Math.round(cx - 4.5 * z), cy - 10 * z + 2, z); else { const h = ICONS[O.icon]; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (parseInt(h.substr(y * 2, 2), 16) >> (7 - x) & 1) { dot(cx - 4 * z + x * z, cy - 8 * z - 2 + y * z, x + y < 5 ? '#ffffff' : P.col, z, z); } } }
    else { const g = Math.min(1, v / .55), st = Math.min(STAGES - 1, Math.floor(g * STAGES)), z = 2 * (1 + .22 * Math.sin(Math.min(1, Math.max(0, v - .45) / .4) * Math.PI)), sv = calm ? 2 : Math.round(2 + 1.7 * Math.sin(T * 1.6)), sp = O.q ? varSpr(this.k, st, sv, O.q, 0) : this.sprite(this.k, st, sv), w = PW * z, h = PH * z;
    c.globalAlpha = .28; c.save(); c.translate(0, cy * 2 + 4); c.scale(1, -1); c.drawImage(sp.A, Math.round(cx - OX * z), Math.round(cy - OY * z), w, h * .999); c.restore(); c.globalAlpha = 1;
    c.drawImage(sp.A, Math.round(cx - OX * z), Math.round(cy - OY * z), Math.round(w), Math.round(h)); }
    this.drawShards(c, dt);
    this.parts = this.parts.filter(p => (p.l -= dt) > 0); for (const p of this.parts) { p.vx *= 1 - dt * 1.3; p.vy = p.vy * (1 - dt * 1.3) + 22 * dt; p.x += p.vx * dt; p.y += p.vy * dt; c.globalAlpha = Math.min(1, p.l * 1.5); dot(p.x, p.y, p.c, p.l > 1.4 ? 2 : 1, p.l > 1.4 ? 2 : 1); } c.globalAlpha = 1;
    for (let i = 0; i < 16; i++) { const a = i * 2.39 + T * .3, d = 26 + (i * 13 % 34), q = Math.sin(T * 3 + i * 1.7); if (q > .2) { const x = cx + Math.cos(a) * d, y = cy - 24 + Math.sin(a) * d * .8; dot(x, y, '#ffffff'); if (q > .7) { dot(x - 1, y, P.col, 3, 1); dot(x, y - 1, P.col, 1, 3); dot(x, y, '#ffffff'); } } }
    if (v < .35) { c.globalAlpha = 1 - v / .35; dot(0, 0, '#ffffff', W, H); c.globalAlpha = 1; }
  },
};
