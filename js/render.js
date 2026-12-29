// Affichage : tout est dessiné en basse résolution, puis agrandi.
// Lumière = nuit + halos colorés, multipliée sur la matière ; le bloom est ajouté à la fin en pleine résolution.
const CW = 25, CH = 21;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const R = { W: 0, H: 0, sc: 1, gx: 0, gy: 0, hz: 0, key: '', time: 0, parts: [], floats: [], arcs: [], waves: [], ptr: null, info: -1, infoT: 0, fly: null, flash: 0, dark: 0 };
let view, vk;
const buf = {}; // calques basse résolution
const LAYERS = ['bg', 'bgE', 'st', 'stE', 'fg', 'msk', 'pl', 'lit', 'em', 'out', 'b1', 'b2', 'b3'];

function initView(c) { view = c; vk = c.getContext('2d', { alpha: false }); new ResizeObserver(resize).observe(c.parentElement); resize(); }
function resize() {
  const b = view.parentElement.getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1);
  const w = Math.max(1, Math.round(b.width * dpr)), h = Math.max(1, Math.round(b.height * dpr));
  if (w === view.width && h === view.height && R.W) return;
  view.width = w; view.height = h;
  R.sc = Math.max(1, Math.floor(Math.min(w / 172, h / 196)));
  R.dpr = dpr; R.W = Math.ceil(w / R.sc); R.H = Math.ceil(h / R.sc);
  for (const n of LAYERS) { const d = n === 'b1' ? 2 : n === 'b2' ? 4 : n === 'b3' ? 8 : 1; const c = mk(Math.ceil(R.W / d), Math.ceil(R.H / d)); buf[n] = c.getContext('2d'); }
  R.gx = Math.floor((R.W - CW * N) / 2);
  R.gy = R.H - CH * N - Math.max(7, Math.min(46, Math.floor((R.H - 196) * .35) + 7));
  R.hz = R.gy - 14; R.key = '';
}
const cellXY = i => [R.gx + (i % N) * CW + 12, R.gy + ((i / N) | 0) * CH + 14]; // pied de la plante
function cellAt(px, py) {
  const x = Math.floor((px * R.dpr / R.sc - R.gx) / CW), y = Math.floor((py * R.dpr / R.sc - R.gy) / CH);
  return x >= 0 && y >= 0 && x < N && y < N ? y * N + x : -1;
}

/* ---------- Décor : la ville ---------- */
function drawCity(s, L) {
  const D = DISTRICTS[s.district % DISTRICTS.length], { W, H, hz } = R, k = buf.bg, e = buf.bgE, r = rng(11 + s.district * 97);
  k.clearRect(0, 0, W, H); e.clearRect(0, 0, W, H);
  // ciel tramé
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], bands = 14;
  const cols = Array.from({ length: bands + 1 }, (_, i) => { const t = i / bands; return t < .6 ? mix(D.sky[0], D.sky[1], t / .6) : mix(D.sky[1], mix(D.sky[1], D.sky[2], .25 + .6 * L), (t - .6) / .4); });
  for (let y = 0; y < hz; y++) { const v = Math.pow(y / hz, 1.2) * bands, f = v | 0; k.fillStyle = cols[f]; k.fillRect(0, y, W, 1); k.fillStyle = cols[f + 1]; for (let x = 0; x < W; x++) if ((v - f) * 16 > B4[(y % 4) * 4 + x % 4]) k.fillRect(x, y, 1, 1); }
  for (let i = 0; i < W / 5; i++) { k.fillStyle = r() > .7 ? '#ffffff' : '#7fa0b8'; k.globalAlpha = .3 + r() * .5; k.fillRect(r() * W | 0, r() * hz * .5 | 0, 1, 1); }
  k.globalAlpha = 1;
  // lune annelée
  const mx = Math.round(W * .8), my = Math.round(hz * .36), mr = Math.round(Math.min(17, hz * .17));
  for (let y = -mr; y <= mr; y++) for (let x = -mr; x <= mr; x++) if (x * x + y * y <= mr * mr) {
    const l = (-x - y) / mr + ((x * 7 + y * 13) % 5 === 0 ? -.2 : 0);
    k.fillStyle = mix(D.sky[1], mix(D.sky[2], '#ffffff', .55), l > .5 ? 1 : l > -.1 ? .75 : l > -.7 ? .45 : .2); k.fillRect(mx + x, my + y, 1, 1);
  }
  for (let a = 0; a < 6.28; a += .015) { const x = Math.cos(a) * mr * 1.65, y = Math.sin(a) * mr * .4 - x * .12; if (Math.sin(a) > 0 || x * x + y * y > mr * mr) { k.fillStyle = mix(D.sky[2], '#ffffff', .4); k.fillRect(Math.round(mx + x), Math.round(my + y), 1, 1); } }
  // trois rangs d'immeubles
  for (let z = 0; z < 3; z++) {
    let x = -4 - r() * 8;
    while (x < W) {
      const w = Math.round([9, 13, 18][z] + r() * [8, 11, 14][z]), h = Math.round(hz * ([.5, .4, .2][z] + r() * [.3, .28, .22][z])), X = Math.round(x), y = hz - h, c = D.bld[z];
      k.fillStyle = c; k.fillRect(X, y, w, h);
      k.fillStyle = mix(c, D.sky[2], .16 + .16 * L); k.fillRect(X, y, w, 1); k.fillRect(X + w - 1, y, 1, h);
      const roof = r();
      if (roof > .6) { k.fillStyle = c; k.fillRect(X + (w >> 1), y - 7 - z, 1, 8 + z); if (L > .15) { e.fillStyle = '#ff3b4e'; e.fillRect(X + (w >> 1), y - 8 - z, 1, 1); } }
      else if (roof > .3) { k.fillStyle = c; k.fillRect(X + 3, y - 3, w - 7, 3); }
      else if (roof > .15) for (let i = 1; i < 6; i++) { k.fillStyle = c; k.fillRect(X + i, y - i, Math.max(1, w - 2 * i), 1); }
      const sx = [2, 3, 4][z], sy = [3, 4, 5][z], ww = [1, 1, 2][z], wc = D.win[r() * 3 | 0];
      for (let b = y + 3; b < hz - 1; b += sy) for (let a = X + 2; a < X + w - 2; a += sx) {
        const t = r(), o = r();
        if (t < L * .8) { const q = o > .85 ? D.win[o * 97 % 3 | 0] : wc; k.fillStyle = mix(c, q, [.5, .7, .85][z]); k.fillRect(a, b, ww, z ? 2 : 1); if (o > .55) { e.globalAlpha = [.35, .6, .8][z]; e.fillStyle = q; e.fillRect(a, b, ww, z ? 2 : 1); e.globalAlpha = 1; } }
        else { k.fillStyle = mix(c, '#000000', .22); k.fillRect(a, b, ww, z ? 2 : 1); }
      }
      // enseignes verticales, allumées quartier par quartier
      const n = r(), nc = D.win[r() * 3 | 0], nh = 12 + (r() * 14 | 0), sd = r() > .5;
      if (z && n < .5 && h > nh + 12) {
        const X2 = sd ? X + w - 1 : X - 4, y2 = y + 6; k.fillStyle = mix(c, '#000000', .4); k.fillRect(X2, y2, 5, nh);
        if (n < L * .55) { e.fillStyle = nc; e.fillRect(X2, y2, 5, 1); e.fillRect(X2, y2 + nh - 1, 5, 1); for (let b = y2 + 2; b < y2 + nh - 3; b += 4) { const g = r() * 8 | 0; e.fillRect(X2 + 1, b, 3, 1); if (g & 1) e.fillRect(X2 + 1, b + 2, 3, 1); if (g & 2) e.fillRect(X2 + 2, b, 1, 3); if (g & 4) e.fillRect(X2 + 1, b, 1, 2); } }
      }
      x += w + (z === 2 ? r() * 9 : r() * 4 - 2);
    }
    // brume entre les rangs
    if (z < 2) { const g = k.createLinearGradient(0, hz * .45, 0, hz); const [a, b, c] = rgb(D.sky[2]); g.addColorStop(0, `rgba(${a},${b},${c},0)`); g.addColorStop(1, `rgba(${a},${b},${c},${.14 + .2 * L})`); k.fillStyle = g; k.fillRect(0, 0, W, hz); }
  }
}

/* ---------- Décor : le toit et la serre ---------- */
function drawRoof(s) {
  const k = buf.st, e = buf.stE, { W, H, gx, gy, hz } = R, r = rng(5), D = DISTRICTS[s.district % DISTRICTS.length], L = lit(s), GW = CW * N, x0 = gx - 7, x1 = gx + GW + 6;
  k.clearRect(0, 0, W, H); e.clearRect(0, 0, W, H);
  // dalles mouillées
  for (let y = hz; y < H; y++) { k.fillStyle = mix('#5b7488', '#7d95a6', (y - hz) / (H - hz)); k.fillRect(0, y, W, 1); }
  for (let y = hz + 6, g = 9; y < H; y += g, g += 2) { k.fillStyle = '#4a6072'; k.fillRect(0, y, W, 1); k.fillStyle = '#8ba3b3'; k.fillRect(0, y + 1, W, 1); }
  for (let j = -14; j <= 14; j++) for (let y = hz + 6; y < H; y++) { k.fillStyle = '#4a6072'; k.fillRect(Math.round(W / 2 + j * (22 + (y - hz) * .1)), y, 1, 1); }
  // flaques qui reflètent les enseignes
  for (let i = 0; i < W / 14; i++) {
    const X = r() * W | 0, Y = hz + 12 + r() * (H - hz - 16) | 0, w = 6 + r() * 12 | 0, q = Math.max(2, w / 4 | 0), nc = D.win[r() * 3 | 0];
    for (let y = -q; y <= q; y++) { const h = Math.round(w * Math.sqrt(1 - (y / (q + .5)) ** 2)); k.fillStyle = y < 0 ? '#35506a' : '#28405a'; k.fillRect(X - h, Y + y, h * 2, 1); if (X + h < x0 - 2 || X - h > x1 + 4) { e.globalAlpha = .08 + .4 * L; e.fillStyle = nc; const t = 1 + r() * h * .7 | 0; e.fillRect(X - (t >> 1) + (r() * 4 | 0), Y + y, t, 1); e.globalAlpha = 1; } }
  }
  for (let i = 0; i < W * (H - hz) / 45; i++) { k.fillStyle = r() > .5 ? '#8fa8b8' : '#4a6072'; k.fillRect(r() * W | 0, hz + r() * (H - hz) | 0, 1 + r() * 2 | 0, 1); }
  // parapet
  k.fillStyle = '#93a9b8'; k.fillRect(0, hz - 3, W, 2); k.fillStyle = '#54697b'; k.fillRect(0, hz - 1, W, 4); k.fillStyle = '#33475a'; k.fillRect(0, hz + 3, W, 1);
  for (let x = 6; x < W; x += 16) { k.fillStyle = '#42566a'; k.fillRect(x, hz - 1, 1, 4); }
  // objets sur les côtés, seulement s'il y a la place
  const prop = (x, y, w, h, c, l, d) => { k.fillStyle = 'rgba(0,8,16,.45)'; k.fillRect(x - 1, y + h, w + 4, 2); k.fillStyle = c; k.fillRect(x, y, w, h); k.fillStyle = l; k.fillRect(x, y, w, 2); k.fillRect(x, y, 1, h); k.fillStyle = d; k.fillRect(x + w - 2, y + 2, 2, h - 2); };
  const fan = (x, y) => { prop(x, y, 20, 16, '#7f96a6', '#b7cad6', '#51687a'); for (let j = 0; j < 4; j++) { k.fillStyle = '#35495a'; k.fillRect(x + 3, y + 5 + j * 3, 13, 1); } e.fillStyle = '#ffb45e'; e.fillRect(x + 17, y + 3, 1, 1); };
  const tank = (x, y) => { prop(x, y, 16, 24, '#a0705a', '#dba27f', '#643f40'); k.fillStyle = '#4a2f34'; k.fillRect(x, y + 7, 16, 1); k.fillRect(x, y + 16, 16, 1); k.fillStyle = '#dba27f'; k.fillRect(x + 3, y - 3, 10, 3); };
  const crate = (x, y) => { prop(x, y, 13, 10, '#4f7f86', '#86bcc0', '#2f5560'); e.fillStyle = '#3df5ff'; e.fillRect(x + 4, y + 5, 5, 1); };
  if (gx > 48) { fan(gx - 36, gy + 2); crate(gx - 30, gy + 76); fan(x1 + 14, gy + 52); tank(x1 + 16, gy + 6); crate(x1 + 14, gy + 104); }
  if (gx > 105) { tank(gx - 74, gy + 22); crate(gx - 90, gy + 92); crate(gx - 72, gy + 97); fan(x1 + 56, gy + 82); tank(x1 + 62, gy + 18); fan(gx - 104, gy + 48); }
  if (gx > 190) for (let i = 0; i < 6; i++) { const X = i % 2 ? x1 + 100 + r() * (gx - 130) : r() * (gx - 130); (i % 3 ? crate : fan)(X | 0, gy + 5 + i * 20); }
  // câbles vers la ville
  for (const [a, b] of [[x0 - 3, -1], [x1 + 3, 1]]) for (let i = 0; i < 90; i++) { const X = Math.round(a + b * i * .55), Y = Math.round(gy + 128 + Math.sin(i / 6) * 2 - i * .12); if (Y < H) { k.fillStyle = '#2a3b4b'; k.fillRect(X, Y, 1, 2); } }
  // estrade
  k.fillStyle = 'rgba(0,6,14,.5)'; k.fillRect(x0 - 2, gy + 6, x1 - x0 + 7, CH * N);
  k.fillStyle = '#5a7386'; k.fillRect(x0, gy - 4, x1 - x0, CH * N + 7);
  k.fillStyle = '#6d8496'; k.fillRect(x0, gy + CH * N + 1, x1 - x0, 1); k.fillStyle = '#26384a'; k.fillRect(x0, gy + CH * N + 2, x1 - x0, 3);
  for (let i = 0; i < N * N; i++) {
    const x = gx + (i % N) * CW + 1, y = gy + ((i / N) | 0) * CH + 1, w = CW - 2, h = CH - 3;
    if (isOpen(s, i)) { // cuve d'eau
      k.fillStyle = '#b4c8d4'; k.fillRect(x, y, w, h); k.fillStyle = '#7e95a5'; k.fillRect(x, y + h - 3, w, 3); k.fillStyle = '#54697b'; k.fillRect(x, y + h - 1, w, 1);
      k.fillStyle = '#123444'; k.fillRect(x + 2, y + 2, w - 4, h - 6); k.fillStyle = '#0a2130'; k.fillRect(x + 2, y + 2, w - 4, 2);
      k.fillStyle = '#235a6b'; k.fillRect(x + 5, y + 7, 5, 1); k.fillRect(x + 13, y + 9, 6, 1);
      e.fillStyle = '#1b6f86'; e.fillRect(x + w - 4, y + h - 2, 2, 1);
    } else { // caillebotis fermé
      k.fillStyle = '#4f687b'; k.fillRect(x, y, w, h); k.fillStyle = '#34495c'; for (let a = 2; a < w; a += 4) k.fillRect(x + a, y + 1, 1, h - 2); k.fillStyle = '#7890a1'; k.fillRect(x, y, w, 1);
    }
  }
  // verrière du fond
  const top = Math.max(14, gy - 62), foot = gy - 5, mid = (x0 + x1) / 2, arch = x => Math.round(top + 24 * ((x - mid) / (mid - x0)) ** 2);
  for (let x = x0; x < x1; x++) { const y = arch(x); k.fillStyle = 'rgba(150,215,235,.09)'; k.fillRect(x, y, 1, foot - y); }
  for (let y = top + 6; y < foot; y++) for (const o of [26, 30, 96]) { const x = x0 + o + (foot - y >> 1); if (x < x1 && y > arch(x)) { k.fillStyle = 'rgba(210,245,255,.13)'; k.fillRect(x, y, o === 26 ? 3 : 1, 1); } }
  const bar = (x, y, w, h) => { k.fillStyle = '#c4d8e2'; k.fillRect(x, y, w, h); };
  for (let i = 0; i <= 6; i++) { const x = Math.round(x0 + (x1 - x0 - 2) * i / 6), y = arch(x + 1); bar(x, y, 1, foot - y); k.fillStyle = '#6d8496'; k.fillRect(x + 1, y, 1, foot - y); }
  for (let x = x0; x < x1; x++) { const y = arch(x); bar(x, y, 1, 1); k.fillStyle = '#6d8496'; k.fillRect(x, y + 1, 1, 1); }
  bar(x0, top + 38, x1 - x0, 1); bar(x0, foot, x1 - x0, 1); k.fillStyle = '#54697b'; k.fillRect(x0, foot + 1, x1 - x0, 1);
  // montants latéraux
  for (const x of [x0 - 2, x1]) { bar(x, top + 24, 1, gy + CH * N + 3 - top - 24); k.fillStyle = '#6d8496'; k.fillRect(x + 1, top + 24, 1, gy + CH * N + 3 - top - 24); }
  // guirlande de veilleuses
  for (let x = x0 + 6; x < x1 - 3; x += 12) { e.fillStyle = '#ffdf9e'; e.fillRect(x, arch(x) + 3, 1, 1); k.fillStyle = '#6d8496'; k.fillRect(x, arch(x) + 2, 1, 1); }
}

/* ---------- Particules ---------- */
function burst(i, col, n) { const [x, y] = cellXY(i); for (let a = 0; a < n; a++) R.parts.push({ x: x + Math.random() * 14 - 7, y: y - 4 - Math.random() * 14, vx: (Math.random() - .5) * 34, vy: -14 - Math.random() * 30, l: .5 + Math.random() * .6, col, g: 40 }); }
function floatText(i, str, col) { const [x, y] = cellXY(i); if (R.floats.length > 24) R.floats.shift(); R.floats.push({ x: x - str.length * 2, y: y - 34, str, col, l: 1.1 }); }
function arc(i, j) { R.arcs.push({ i, j, l: .3 }); }
function wave(i, col) { const [x, y] = cellXY(i); R.waves.push({ x, y: y - 4, col, l: .5 }); }

/* ---------- Une image ---------- */
function draw(s, drones, dt) {
  const { W, H, gx, gy, hz } = R; R.time += dt; const T = R.time, L = lit(s), b = buf;
  const key = [W, H, s.district, Math.round(L * 60), lvl(s, 'terrasse')].join();
  if (key !== R.key) { drawCity(s, L); drawRoof(s); R.key = key; }
  const D = DISTRICTS[s.district % DISTRICTS.length], glow = 1 + (s.frenzy > 0 ? .3 : 0) + R.flash * 2.5;

  // 1. lumières ponctuelles
  const pl = b.pl; pl.globalCompositeOperation = 'source-over'; pl.globalAlpha = 1; pl.fillStyle = '#000'; pl.fillRect(0, 0, W, H); pl.globalCompositeOperation = 'lighter';
  const lamp = (x, y, r, a, col) => { pl.globalAlpha = Math.max(0, Math.min(1, a)); pl.drawImage(lightSpr(col), x - r, y - r * .8, r * 2, r * 1.6); };
  for (let i = 0; i < N * N; i++) {
    const p = s.grid[i]; if (!p) continue; const P = PLANTS[p.k], [x, y] = cellXY(i), q = glowOf(p) * (p.lamp ? 1.15 : 1);
    lamp(x, y - 6 - 8 * p.g, (32 + P.light * 78) * (P.reach > 1 ? 1.35 : 1) * (.55 + .45 * q), q * (.42 + P.light * .75) * glow * (1 + .07 * Math.sin(T * 1.7 + i * 1.9)), P.col);
  }
  for (const d of drones) lamp(gx + d.x * CW + 12, gy + d.y * CH + 6, 34, .75, '#c8f6ff');
  if (R.ptr) lamp(R.ptr[0], R.ptr[1], 34, .4, '#cfeaff');
  if (R.fly) lamp(R.fly.x, R.fly.y, 46, .8, '#ffd23f');
  for (const w of R.waves) lamp(w.x, w.y, 40, w.l * 1.6, w.col);
  for (let x = gx; x <= gx + CW * N; x += 50) lamp(x, gy - 36, 34, .16, '#ffdf9e');

  // 2. nuit + lumières
  const li = b.lit, night = mix('#2b4660', mix('#486482', D.sky[2], .2), L); li.globalCompositeOperation = 'source-over'; li.fillStyle = night; li.fillRect(0, 0, W, H);
  const hg = li.createLinearGradient(0, hz - 4, 0, hz + 55), [hr, hv, hb] = rgb(D.sky[2]); hg.addColorStop(0, `rgba(${hr},${hv},${hb},${.18 + .4 * L})`); hg.addColorStop(1, `rgba(${hr},${hv},${hb},0)`);
  li.fillStyle = hg; li.fillRect(0, hz - 4, W, 60); li.globalCompositeOperation = 'lighter'; li.drawImage(pl.canvas, 0, 0);

  // 3. matière, et pixels lumineux avec les bonnes superpositions
  const fg = b.fg, em = b.em; fg.globalCompositeOperation = 'source-over'; fg.clearRect(0, 0, W, H); fg.drawImage(b.st.canvas, 0, 0);
  em.globalCompositeOperation = 'source-over'; em.globalAlpha = 1; em.clearRect(0, 0, W, H); em.drawImage(b.bgE.canvas, 0, 0);
  if (!calm) for (let i = 0; i < 5; i++) { const sp = 9 + i * 5, x = ((T * sp + i * 71) % (W + 40)) - 20, X = Math.round(i % 2 ? W - x : x), Y = Math.round(hz * (.28 + i * .11) + Math.sin(T * .4 + i) * 2); em.fillStyle = '#ffe9c4'; em.fillRect(X, Y, 2, 1); em.fillStyle = i % 2 ? '#ff5a78' : '#7fe9ff'; em.fillRect(X + (i % 2 ? 2 : -2), Y, 2, 1); }
  em.globalCompositeOperation = 'destination-out'; em.drawImage(b.st.canvas, 0, 0); em.globalCompositeOperation = 'source-over'; em.drawImage(b.stE.canvas, 0, 0);
  const put = (sp, x, y) => { x = Math.round(x); y = Math.round(y); fg.drawImage(sp.A, x, y); em.globalCompositeOperation = 'destination-out'; em.drawImage(sp.A, x, y); em.globalCompositeOperation = 'source-over'; em.drawImage(sp.E, x, y); };

  if (R.info >= 0 && R.infoT > 0 && s.grid[R.info]) { // cases touchées par la lumière de la plante choisie
    em.fillStyle = PLANTS[s.grid[R.info].k].col; em.globalAlpha = Math.min(.8, R.infoT);
    const re = PLANTS[s.grid[R.info].k].reach;
    for (const [j, d] of NEAR[R.info]) if (d <= re && isOpen(s, j)) { const x = gx + (j % N) * CW + 1, y = gy + ((j / N) | 0) * CH + 1; for (const [a, c] of [[0, 0], [CW - 5, 0], [0, CH - 4], [CW - 5, CH - 4]]) { em.fillRect(x + a, y + c, 3, 1); em.fillRect(x + (a ? a + 2 : 0), y + (c ? c - 2 : 0), 1, 3); } }
    em.globalAlpha = 1;
  }
  for (let i = 0; i < N * N; i++) {
    const p = s.grid[i]; if (!p) continue; const [x, y] = cellXY(i), P = PLANTS[p.k], st = stageOf(p.g), sw = SPR[p.k][st][calm ? 2 : Math.round(2 + 1.7 * Math.sin(T * 1.1 + (i % N) * .7 + i * .13))];
    // reflet dans l'eau
    em.save(); em.beginPath(); em.rect(x - 9, y - 1, 19, 6); em.clip(); em.globalAlpha = .5 * glowOf(p); em.translate(Math.round(Math.sin(T * 2 + i)), 2 * y + 1); em.scale(1, -1); em.drawImage(sw.E, x - OX, y - OY + 14); em.restore(); em.globalAlpha = 1;
    fg.fillStyle = 'rgba(0,10,20,.5)'; fg.fillRect(x - 5, y, 11, 1); fg.fillRect(x - 3, y + 1, 7, 1);
    put(sw, x - OX, y - OY);
    if (p.lamp) { em.fillStyle = '#fff4c9'; em.fillRect(x - 9, y + 4, 19, 1); em.fillRect(x - 9, y + 3, 1, 1); em.fillRect(x + 9, y + 3, 1, 1); }
    else if (p.g < 1) { fg.fillStyle = '#0a1a26'; fg.fillRect(x - 7, y + 4, 15, 1); em.fillStyle = P.col; em.globalAlpha = .75; em.fillRect(x - 7, y + 4, Math.round(15 * p.g), 1); em.globalAlpha = 1; }
    if (p.g >= 1 && Math.random() < dt * 1.1 && R.parts.length < 260) R.parts.push({ x: x + Math.random() * 16 - 8, y: y - 8 - Math.random() * 12, vx: (Math.random() - .5) * 4, vy: -5 - Math.random() * 6, l: 1.2 + Math.random(), col: P.col, g: 0 });
  }
  for (const d of drones) { const x = gx + d.x * CW + 5, y = gy + d.y * CH - 13 + Math.sin(T * 3 + d.x) * 1.5; fg.fillStyle = 'rgba(0,8,16,.4)'; fg.fillRect(Math.round(x + 3), Math.round(y + 28), 9, 1); put(DRONE[(T * 20 | 0) % 2], x, y); }

  // 4. multiplication par la lumière, sans déborder de la matière
  const mk2 = b.msk; mk2.globalCompositeOperation = 'copy'; mk2.drawImage(fg.canvas, 0, 0);
  fg.globalCompositeOperation = 'multiply'; fg.drawImage(li.canvas, 0, 0); fg.globalCompositeOperation = 'destination-in'; fg.drawImage(mk2.canvas, 0, 0);

  // 5. effets lumineux
  R.parts = R.parts.filter(p => (p.l -= dt) > 0); for (const p of R.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; em.globalAlpha = Math.min(1, p.l * 1.6); em.fillStyle = p.col; em.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
  em.globalAlpha = 1;
  R.arcs = R.arcs.filter(a => (a.l -= dt) > 0); for (const a of R.arcs) { let [x, y] = cellXY(a.i), [X, Y] = cellXY(a.j); y -= 14; Y -= 8; em.fillStyle = '#fff0a0'; for (let t = 0; t <= 1; t += .04) em.fillRect(Math.round(x + (X - x) * t + (Math.random() - .5) * 5 * Math.sin(t * 3.14)), Math.round(y + (Y - y) * t + (Math.random() - .5) * 5), 1, 1); }
  R.waves = R.waves.filter(w => (w.l -= dt) > 0);
  if (R.fly) { const f = R.fly, X = Math.round(f.x), Y = Math.round(f.y), o = Math.sin(T * 30) > 0; em.fillStyle = '#ffd23f'; em.fillRect(X - 1, Y - 1, 3, 3); em.fillStyle = '#fff'; em.fillRect(X, Y, 1, 1); em.fillStyle = '#fff4b8'; if (o) { em.fillRect(X - 4, Y - 2, 3, 1); em.fillRect(X + 2, Y - 2, 3, 1); } else { em.fillRect(X - 3, Y - 3, 2, 1); em.fillRect(X + 2, Y - 3, 2, 1); } if (Math.random() < .5) R.parts.push({ x: X, y: Y + 1, vx: 0, vy: 5, l: .8, col: '#ffd23f', g: 0 }); }

  // 6. assemblage basse résolution
  const o = b.out; o.globalCompositeOperation = 'source-over'; o.globalAlpha = 1; o.drawImage(b.bg.canvas, 0, 0); o.drawImage(fg.canvas, 0, 0); o.drawImage(em.canvas, 0, 0);
  if (!calm) { o.fillStyle = '#a9dcf0'; for (let i = 0; i < W * H / 1100; i++) { const z = i % 3, v = 120 + z * 55, x = (i * 73.7 + T * -14 * (z + 1)) % W, y = (i * 41.3 + T * v) % H; o.globalAlpha = .07 + z * .05; o.fillRect(Math.round((x + W) % W), Math.round(y), 1, 3 + z * 2); } o.globalAlpha = 1; }
  R.floats = R.floats.filter(f => (f.l -= dt) > 0); for (const f of R.floats) { f.y -= dt * 11; o.globalAlpha = Math.min(1, f.l * 2.5); const x = Math.round(Math.max(1, Math.min(W - f.str.length * 4, f.x))), y = Math.round(f.y); pixText(o, f.str, x, y + 1, '#04101c'); pixText(o, f.str, x + 1, y, '#04101c'); pixText(o, f.str, x, y, f.col); } o.globalAlpha = 1;

  // 7. agrandissement net, puis halos doux par-dessus
  const w = W * R.sc, h = H * R.sc; vk.globalCompositeOperation = 'source-over'; vk.globalAlpha = 1; vk.imageSmoothingEnabled = false; vk.drawImage(o.canvas, 0, 0, w, h);
  let src = em.canvas; for (const n of ['b1', 'b2', 'b3']) { const c = b[n]; c.globalCompositeOperation = 'copy'; c.imageSmoothingEnabled = true; c.drawImage(src, 0, 0, c.canvas.width, c.canvas.height); src = c.canvas; }
  vk.imageSmoothingEnabled = true; vk.imageSmoothingQuality = 'high'; vk.globalCompositeOperation = 'lighter';
  for (const [n, a, d] of [['b1', .22, 2], ['b2', .42, 4], ['b3', .8, 8]]) { vk.globalAlpha = Math.min(1, a * glow); const c = b[n].canvas; vk.drawImage(c, 0, 0, c.width * d * R.sc, c.height * d * R.sc); }
  vk.globalAlpha = .2 * glow; vk.drawImage(pl.canvas, 0, 0, w, h);
  vk.globalAlpha = 1; vk.globalCompositeOperation = 'source-over';
  if (R.flash > 0) { vk.fillStyle = `rgba(235,255,250,${Math.min(1, R.flash)})`; vk.fillRect(0, 0, view.width, view.height); }
  if (R.dark > 0) { vk.fillStyle = `rgba(2,8,14,${Math.min(1, R.dark)})`; vk.fillRect(0, 0, view.width, view.height); }
  R.infoT = Math.max(0, R.infoT - dt);
}
