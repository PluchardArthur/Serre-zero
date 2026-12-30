// Affichage : tout est dessiné en basse résolution, puis agrandi.
// Lumière = nuit + halos colorés, multipliée sur la matière ; le bloom est ajouté à la fin en pleine résolution.
const CW = 30, CH = 27; // une case, vue de face et d'en haut
let BR = {}; // croisements en cours à l'étage affiché
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const R = { lv: 0, n: 3, W: 0, H: 0, sc: 1, gx: 0, gy: 0, hz: 0, key: '', time: 0, parts: [], floats: [], arcs: [], waves: [], ptr: null, info: -1, infoT: 0, fly: null, flash: 0, dark: 0, pulse: 0 };
let view, vk;
const buf = {}; // calques basse résolution
const LAYERS = ['bg', 'bgE', 'st', 'stE', 'fg', 'msk', 'pl', 'lit', 'em', 'far', 'sp', 'city', 'nr', 'nrE', 'cn', 'lb', 'ln', 'bd', 'bn', 'out', 'b1', 'b2', 'b3'];

function initView(c) { view = c; vk = c.getContext('2d', { alpha: false }); new ResizeObserver(resize).observe(c.parentElement); resize(); }
// La serre grandit avec la terrasse (3 à 6 cases) et la caméra recule d'autant.
// bx, by : coin de la partie ouverte ; gx, gy : coin de la case 0, qui peut être hors de la serre.
function resize() {
  const b = view.parentElement.getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1);
  const w = Math.max(1, Math.round(b.width * dpr)), h = Math.max(1, Math.round(b.height * dpr)), key = [w, h, R.lv].join();
  if (key === R.size) return;
  R.size = key; const [o, z] = AREA[R.lv], n = R.n = z - o + 1;
  if (view.width !== w || view.height !== h) { view.width = w; view.height = h; }
  R.sc = Math.max(1, Math.floor(Math.min(w / (CW * n + 26), h / (CH * n + (w > h ? 70 : 66)), (dpr < 1.5 ? 96 : w > h ? 66 : 72) * dpr / CW)));
  R.dpr = dpr; R.W = Math.ceil(w / R.sc); R.H = Math.ceil(h / R.sc);
  for (const k of LAYERS) { const d = k === 'b1' ? 2 : k === 'b2' ? 4 : k === 'b3' ? 8 : k === 'bd' ? 2.6 : k === 'bn' ? 1.55 : 1; const c = mk(Math.ceil(R.W / d), Math.ceil(R.H / d)); buf[k] = c.getContext('2d'); }
  R.bx = Math.floor((R.W - CW * n) / 2);
  R.by = Math.round((R.H - CH * n) / 2 + (w > h ? 14 : 0)); // au milieu de l'écran, la verrière comptant un peu
  R.gx = R.bx - o * CW; R.gy = R.by - o * CH;
  R.edge = R.W - CW * n < 60 ? 12 : 19;
  R.hz = R.by - 14; R.key = ''; R.parts = []; R.floats = []; R.arcs = []; R.waves = []; R.ptr = null;
}
const roofX = () => [R.bx - R.edge, R.bx + CW * R.n + R.edge - 1]; // bords du toit
const cellXY = i => [R.gx + (i % N) * CW + 15, R.gy + ((i / N) | 0) * CH + 20]; // pied de la plante
function cellAt(px, py) {
  const x = Math.floor((px * R.dpr / R.sc - R.gx) / CW), y = Math.floor((py * R.dpr / R.sc - R.gy) / CH);
  return x >= 0 && y >= 0 && x < N && y < N ? y * N + x : -1;
}

/* ---------- Décor : le toit et la serre ---------- */
function drawRoof(s) {
  const k = buf.st, e = buf.stE, { W, H, bx: gx, by: gy, hz, n } = R, r = rng(5), D = DISTRICTS[s.district % DISTRICTS.length], L = lit(s), GW = CW * n, x0 = gx - 7, x1 = gx + GW + 6;
  k.clearRect(0, 0, W, H); e.clearRect(0, 0, W, H);
  const [a0, a1] = roofX(), end = gy + CH * n + 9, RW = a1 - a0;
  const fl = s.fl, [t0, t1] = [['#5b7488', '#7d95a6'], ['#4f7a78', '#6fa39a'], ['#6a5f7c', '#8d82a0']][fl]; if (fl) drawRoom(k, e, s, { a0, a1, top: Math.max(14, gy - 62), D, L });
  // dalles mouillées
  for (let y = hz; y < end; y++) { k.fillStyle = mix(t0, t1, (y - hz) / (end - hz)); k.fillRect(a0, y, RW, 1); }
  for (let y = hz + 6, g = 9; y < end; y += g, g += 2) { k.fillStyle = '#4a6072'; k.fillRect(a0, y, RW, 1); k.fillStyle = '#8ba3b3'; k.fillRect(a0, y + 1, RW, 1); }
  for (let i = 0; i < RW * (end - hz) / 45; i++) { k.fillStyle = r() > .5 ? '#8fa8b8' : '#4a6072'; k.fillRect(a0 + r() * RW | 0, hz + r() * (end - hz) | 0, 1, 1); }
  // reflets d'enseignes sur le sol mouillé
  for (let i = 0; i < 3 * n; i++) { const lf = i % 2, X = (lf ? a0 + 2 : x1 + 5) + r() * (R.edge - 11) | 0, Y = hz + 8 + r() * (end - hz - 16) | 0; e.globalAlpha = .02 + .42 * L; e.fillStyle = D.neon[r() * D.neon.length | 0]; for (let j = 0; j < 4 + r() * 5; j++) e.fillRect(X + (r() * 2 | 0), Y + j * 2, 1 + r() * 3 | 0, 1); } e.globalAlpha = 1;
  // parapet sur les quatre côtés
  const wall = (x, y, w, h) => { k.fillStyle = '#54697b'; k.fillRect(x, y, w, h); k.fillStyle = '#a3b8c5'; k.fillRect(x, y, w, w > h ? 2 : h); if (h > w) { k.fillStyle = '#6d8496'; k.fillRect(x + 1, y, w - 1, h); } };
  wall(a0, hz - 3, RW, 6); wall(a0 - 2, hz - 3, 3, end - hz + 6); wall(a1 - 1, hz - 3, 3, end - hz + 6);
  // notre immeuble : façade avant, qui plonge vers la rue
  k.fillStyle = '#3a4c5e'; k.fillRect(a0 - 2, end, RW + 4, H - end); wall(a0 - 2, end - 2, RW + 4, 5);
  for (let y = end + 6; y < H; y += 7) for (let x = a0 + 4; x < a1 - 6; x += 9) { k.fillStyle = '#1b2936'; k.fillRect(x, y, 6, 4); const v = r(), wq = r(); if (v < .02 + .72 * L) { e.globalAlpha = .75; e.fillStyle = D.win[wq * 3 | 0]; e.fillRect(x, y, 6, 4); e.globalAlpha = 1; k.fillStyle = '#3a4c5e'; } }
  if (H - end > 13) { const w = 27, X = (W - w) / 2 | 0, Y = end + 3; e.clearRect(X - 2, Y - 1, w + 4, 16); k.fillStyle = '#0a1018'; k.fillRect(X - 2, Y - 1, w + 4, 16); const q = L > .03; e.fillStyle = q ? '#ff3fa4' : '#3a1230'; for (const y of [Y - 1, Y + 14]) e.fillRect(X - 2, y, w + 4, 1); e.fillStyle = q ? '#e8ffff' : '#20384a'; if (fl) pixBig(e, 'B' + fl, X + 6, Y + 2); else { kana(e, 'ゼ', X + 2, Y + 2, 2); kana(e, 'ロ', X + 15, Y + 2, 2); } }
  // antenne et climatiseurs sur les bords
  if (R.edge > 12) for (const [X, Y] of [[a0 + 2, hz + 9], [x1 + 4, hz + 34], ...(n > 4 ? [[a0 + 2, hz + 88]] : [])]) { k.fillStyle = 'rgba(0,8,16,.45)'; k.fillRect(X, Y + 9, 11, 2); k.fillStyle = '#7f96a6'; k.fillRect(X, Y, 9, 9); k.fillStyle = '#b7cad6'; k.fillRect(X, Y, 9, 1); k.fillStyle = '#35495a'; for (let j = 3; j < 8; j += 2) k.fillRect(X + 1, Y + j, 7, 1); e.fillStyle = '#ffb45e'; e.fillRect(X + 7, Y + 1, 1, 1); }
  // estrade
  k.fillStyle = 'rgba(0,6,14,.5)'; k.fillRect(x0 - 2, gy + 6, x1 - x0 + 7, CH * n);
  k.fillStyle = '#5a7386'; k.fillRect(x0, gy - 4, x1 - x0, CH * n + 7);
  k.fillStyle = '#6d8496'; k.fillRect(x0, gy + CH * n + 1, x1 - x0, 1); k.fillStyle = '#26384a'; k.fillRect(x0, gy + CH * n + 2, x1 - x0, 3);
  for (let i = 0; i < N * N; i++) {
    if (!isOpen(s, i)) continue; const x = R.gx + (i % N) * CW + 1, y = R.gy + ((i / N) | 0) * CH + 1, w = CW - 2, h = CH - 3;
    // cuve d'eau
      k.fillStyle = '#b4c8d4'; k.fillRect(x, y, w, h); k.fillStyle = '#7e95a5'; k.fillRect(x, y + h - 3, w, 3); k.fillStyle = '#54697b'; k.fillRect(x, y + h - 1, w, 1);
      k.fillStyle = '#123444'; k.fillRect(x + 2, y + 2, w - 4, h - 6); k.fillStyle = '#0a2130'; k.fillRect(x + 2, y + 2, w - 4, 2);
      k.fillStyle = '#235a6b'; k.fillRect(x + 5, y + 7, 5, 1); k.fillRect(x + 13, y + 9, 6, 1);
      e.fillStyle = '#1b6f86'; e.fillRect(x + w - 4, y + h - 2, 2, 1);
  }
  // verrière du fond
  const top = Math.max(14, gy - 62), foot = gy - 5, mid = (x0 + x1) / 2, arch = x => fl ? top : Math.round(top + 24 * ((x - mid) / (mid - x0)) ** 2);
  if (!fl) for (let x = x0; x < x1; x++) { const y = arch(x); k.fillStyle = 'rgba(150,215,235,.09)'; k.fillRect(x, y, 1, foot - y); }
  for (let y = top + 6; y < foot; y++) for (const o of [26, 30, 96]) { const x = x0 + o + (foot - y >> 1); if (x < x1 && y > arch(x)) { k.fillStyle = 'rgba(210,245,255,.13)'; k.fillRect(x, y, o === 26 ? 3 : 1, 1); } }
  const bar = (x, y, w, h) => { k.fillStyle = '#c4d8e2'; k.fillRect(x, y, w, h); };
  for (let i = 0; i <= 6; i++) { const x = Math.round(x0 + (x1 - x0 - 2) * i / 6), y = arch(x + 1); bar(x, y, 1, foot - y); k.fillStyle = '#6d8496'; k.fillRect(x + 1, y, 1, foot - y); }
  for (let x = x0; x < x1; x++) { const y = arch(x); bar(x, y, 1, 1); k.fillStyle = '#6d8496'; k.fillRect(x, y + 1, 1, 1); }
  bar(x0, top + 38, x1 - x0, 1); bar(x0, foot, x1 - x0, 1); k.fillStyle = '#54697b'; k.fillRect(x0, foot + 1, x1 - x0, 1);
  // montants latéraux
  for (const x of [x0 - 2, x1]) { bar(x, top + 24, 1, gy + CH * n + 3 - top - 24); k.fillStyle = '#6d8496'; k.fillRect(x + 1, top + 24, 1, gy + CH * n + 3 - top - 24); }
  const rv = rng(77), LV = ['#2c7a45', '#4fb062', '#a5e07c'], leaf = (x, y, w, h, q) => { k.fillStyle = LV[q]; k.fillRect(Math.round(x), Math.round(y), w, h); e.clearRect(Math.round(x), Math.round(y), w, h); };
  for (let x = a0 - 2; x < a1 + 2; x++) { const v = rv(), m = Math.sin(x * .21) + Math.sin(x * .083 + 2); if (m > -.2 && (x < W / 2 - 17 || x > W / 2 + 17)) { leaf(x, end - 3 - v * 2, 1, 3, v > .7 ? 2 : 1); const n = (m + .4) * (3 + v * 11) * (.6 + .4 * L); for (let j = 0; j < n; j++) leaf(x + (j % 5 === 4 ? 1 : 0), end + j, 1, 1, (j + x) % 4 ? 0 : 1); if (v < .05) { e.fillStyle = D.neon[x % D.neon.length]; e.fillRect(x, end + 2, 1, 1); } } if (m > .5) leaf(x, hz - 4 - v * 3, 1, 3 + v * 3, v > .6 ? 2 : 1); }
  for (const [X, d] of [[x0 - 2, -1], [x1, 1]]) for (let y = top + 30, i = 0; y < end - 4; y++, i++) { const v = rv(); if (Math.sin(i * .11 + X) > -.35) { leaf(X + (i % 6 < 3 ? 0 : d), y, 1, 1, 1); if (v > .6) leaf(X + d * (1 + (v > .85 ? 1 : 0)), y, 1, 1, v > .9 ? 2 : 0); } }
  if (!fl) s.deco.forEach((d, i) => { const n = i >> 1, X = i % 2 ? W / 2 + 18 + n * 10 : W / 2 - 27 - n * 10; drawDeco(k, e, d, Math.round(X), end - 11); }); // décorations sur le rebord
  drawGear(k, e, s, { x0, x1, top, foot, gx, gy, n });
  // guirlande de veilleuses
  for (let x = x0 + 6; x < x1 - 3; x += 12) { e.fillStyle = '#ffdf9e'; e.fillRect(x, arch(x) + 3, 1, 1); k.fillStyle = '#6d8496'; k.fillRect(x, arch(x) + 2, 1, 1); }
}

// Étages inférieurs : une salle ouverte sur la rue, sous la dalle de l'étage du dessus.
// B1, salle des eaux : carrelage, hublots et tuyaux. B2, ancienne station de métro : un quai où passent encore des rames.
const pixBig = (k, str, x, y) => { for (const ch of str) { const g = GLYPH[ch]; for (let i = 0; i < 15; i++) if (g[i] === '1') k.fillRect(x + i % 3 * 2, y + (i / 3 | 0) * 2, 2, 2); x += 8; } };
function drawRoom(k, e, s, { a0, a1, top, D, L }) {
  const { hz } = R, RW = a1 - a0, c = top - 3, b = (x, y, w, h, q) => { k.fillStyle = q; k.fillRect(x, y, w, h); }, one = s.fl === 1; R.room = { a0, a1, top, hz };
  b(a0 - 2, 0, RW + 4, c, '#3a4c5e'); for (let y = c - 9; y > -5; y -= 7) for (let x = a0 + 4; x < a1 - 6; x += 9) { b(x, y, 6, 4, '#1b2936'); if ((x * 7 + y * 13) % 10 < 1 + 7 * L) { e.globalAlpha = .7; e.fillStyle = D.win[(x + y & 3) % 3]; e.fillRect(x, y, 6, 4); e.globalAlpha = 1; } }
  b(a0 - 4, c - 2, RW + 8, 5, '#7d95a6'); b(a0 - 4, c - 2, RW + 8, 1, '#c4d8e2'); b(a0 - 4, c + 2, RW + 8, 1, '#26384a');
  const [wa, wb, wl] = one ? ['#3f6a68', '#365c5c', '#5a8f88'] : ['#5a4f6c', '#4c425e', '#7d7092'];
  for (let y = c + 3, i = 0; y < hz; y += 4, i++) { b(a0, y, RW, 4, i % 2 ? wa : wb); b(a0, y, RW, 1, wl); for (let x = a0 + (i % 2) * 4; x < a1; x += 8) b(x, y, 1, 4, wb); }
  for (const x of [a0 - 2, a1 - 2]) { b(x, c + 3, 4, hz - c, '#6d8496'); b(x, c + 3, 1, hz - c, '#a3b8c5'); }
  if (one) { for (let x = a0 + 14; x < a1 - 10; x += 34) { const y = c + 19; for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { const d = Math.hypot(i, j); if (d < 7.4) b(x + i, y + j, 1, 1, d > 5.6 ? '#a3b8c5' : j > -1 ? '#0f5a74' : '#0a3a50'); } e.fillStyle = '#5fd8e8'; e.globalAlpha = .55; e.fillRect(x - 4, y - 1, 9, 1); e.globalAlpha = 1; } b(a0, c + 30, RW, 3, '#c8743a'); b(a0, c + 30, RW, 1, '#f0b07a'); b(a0, c + 35, RW, 2, '#4f8fa8'); for (let x = a0 + 30; x < a1; x += 34) b(x, c + 29, 3, 5, '#7a3f24'); }
  else { b(a0, c + 8, RW, 24, '#120e1c'); b(a0, c + 7, RW, 1, '#ffd23f'); b(a0, c + 32, RW, 2, '#ffd23f'); for (let x = a0 + 22; x < a1; x += 44) { b(x, c + 3, 5, hz - c, '#8d82a0'); b(x, c + 3, 1, hz - c, '#c4b8d8'); } }
}
function roomLive(em, s, T) { // hublots qui bullent, rames qui passent derrière les piliers
  const { a0, a1, top } = R.room, c = top - 3, t = calm ? 2 : T;
  if (s.fl === 1) { for (let x = a0 + 14, i = 0; x < a1 - 10; x += 34, i++) for (let j = 0; j < 3; j++) { const u = (t * .35 + i * .3 + j * .37) % 1; em.globalAlpha = .8 * (1 - u); em.fillStyle = '#c4f4ff'; em.fillRect(Math.round(x - 3 + j * 3 + Math.sin(t * 2 + j)), Math.round(c + 24 - u * 9), 1, 1); } em.globalAlpha = 1; return; }
  const L = 150, u = (t % 11) / 3.2; if (u > 1) return; const X = Math.round(a0 - L + (a1 - a0 + L) * u), pil = x => (x - a0 - 22) % 44 >= 0 && (x - a0 - 22) % 44 < 5 && x >= a0 + 22;
  for (let x = Math.max(a0, X); x < Math.min(a1, X + L); x++) { if (pil(x)) continue; const q = x - X, w = q % 14 > 2 && q % 14 < 12, door = q % 42 > 36; em.fillStyle = '#c4d0e0'; em.globalAlpha = .55; em.fillRect(x, c + 13, 1, 17); em.globalAlpha = 1; em.fillStyle = '#ff3f7f'; em.fillRect(x, c + 25, 1, 2); if (w && !door) { em.fillStyle = q % 14 > 5 && q % 14 < 9 && q % 28 < 14 ? '#7a5a3a' : '#fff0c4'; em.fillRect(x, c + 16, 1, 7); } if (q > L - 3) { em.fillStyle = '#ffffff'; em.fillRect(x, c + 24, 1, 3); } }
}

/* ---------- Particules ---------- */
function burst(i, col, n) { const [x, y] = cellXY(i); for (let a = 0; a < n; a++) R.parts.push({ x: x + Math.random() * 14 - 7, y: y - 4 - Math.random() * 14, vx: (Math.random() - .5) * 34, vy: -14 - Math.random() * 30, l: .5 + Math.random() * .6, col, g: 40 }); }
function floatText(i, str, col) { const [x, y] = cellXY(i); if (R.floats.length > 24) R.floats.shift(); R.floats.push({ x: x - str.length * 2, y: y - 28, str, col, l: 1.1 }); }
function arc(i, j) { R.arcs.push({ i, j, l: .3 }); }
function wave(i, col) { const [x, y] = cellXY(i); R.waves.push({ x, y: y - 4, col, l: .5 }); }

/* ---------- Une image ---------- */
function draw(s, drones, dt) {
  if (R.lv !== lvl(s, 'terrasse')) { R.lv = lvl(s, 'terrasse'); resize(); }
  const { W, H, gx, gy, hz } = R; R.time += dt; const T = R.time, L = Math.pow(lit(s), 1.3), // la ville se rallume d'abord timidement
    b = buf;
  const cityKey = [W, H, s.district, Math.round(L * 18), R.lv].join(), key = [cityKey, ...Object.keys(UPGRADES).map(k => Math.min(20, lvl(s, k))), droneCount(s), s.deco.length, s.fl].join();
  if (cityKey !== R.cityKey || !R.key) { buildCity(s, L); R.cityKey = cityKey; }
  if (key !== R.key) { drawRoof(s); R.key = key; }
  moveCam(T, dt); composeCity(); wxTick(s, dt);
  const D = DISTRICTS[s.district % DISTRICTS.length], sum = s.grid.reduce((a, p) => a + (p ? glowOf(p) * (.5 + PLANTS[p.k].light) : 0), 0), expo = Math.min(1, Math.sqrt(4.5 / (sum + .01))), // exposition : une serre pleine n'éblouit pas
    glow = (1 + (s.frenzy > 0 ? .3 : 0)) * expo + R.flash * 2.5;

  // 1. lumières ponctuelles
  const pl = b.pl; pl.globalCompositeOperation = 'source-over'; pl.globalAlpha = 1; pl.fillStyle = '#000'; pl.fillRect(0, 0, W, H); pl.globalCompositeOperation = 'lighter';
  const lamp = (x, y, r, a, col) => { pl.globalAlpha = Math.max(0, Math.min(1, a)); pl.drawImage(lightSpr(col), x - r, y - r * .8, r * 2, r * 1.6); };
  for (let i = 0; i < N * N; i++) {
    const p = s.grid[i]; if (!p) continue; const P = PLANTS[p.k], [x, y] = cellXY(i), q = glowOf(p);
    lamp(x, y - 6 - 8 * p.g, (36 + P.light * 88) * (P.reach > 1 ? 1.35 : 1) * (.55 + .45 * q), q * (.42 + P.light * .75) * glow * (1 + .07 * Math.sin(T * 1.7 + i * 1.9)) + (p.q ? .18 : 0), p.q === 2 ? ['#ff8fd0', '#7ff0ff', '#a8ff9a', '#ffe07a'][(T * .8 + i) % 4 | 0] : p.q ? VARIANTS[p.q - 1][1] : P.col);
  }
  for (const d of drones) lamp(gx + d.x * CW + 15, gy + d.y * CH + 8, 34, .75, '#c8f6ff');
  gearLights(lamp, s); if (WX.bolt) lamp(WX.bolt.p[0][0], WX.bolt.p[0][1], 90, WX.bolt.l * 2, '#dfe8ff');
  for (const q in BR) { const [i, j] = q.split('-'), [x, y] = cellXY(+i), [X, Y] = cellXY(+j); lamp((x + X) / 2, (y + Y) / 2 - 6, 30, .25 + .5 * BR[q] / BREED, '#ffffff'); }
  if (R.ptr) lamp(R.ptr[0], R.ptr[1], 34 + 3 * Math.min(10, lvl(s, 'main')), .4 + (lvl(s, 'main') ? .15 : 0), lvl(s, 'main') ? '#ffcf9a' : '#cfeaff');
  if (R.fly) lamp(R.fly.x, R.fly.y, 46, .8, '#ffd23f');
  for (const w of R.waves) lamp(w.x, w.y, 40, w.l * 1.6, w.col);
  for (const g of City.glows) lamp(g.x + g.w / 2, g.y + g.h / 2, 42 + g.h * .5, .34 + .2 * L, g.col); // les enseignes teintent le toit
  for (let x = R.bx; x <= R.bx + CW * R.n; x += 25) lamp(x, R.by - 36, 34, .1 + .08 * L, '#ffdf9e');

  // 2. nuit + lumières
  const li = b.lit, night = mix('#182a3e', mix('#486482', D.sky[2], .2), Math.min(1, L * 1.15)); li.globalCompositeOperation = 'source-over'; li.fillStyle = night; li.fillRect(0, 0, W, H);
  const hg = li.createLinearGradient(0, hz - 4, 0, hz + 55), [hr, hv, hb] = rgb(D.sky[2]); hg.addColorStop(0, `rgba(${hr},${hv},${hb},${.03 + .55 * L})`); hg.addColorStop(1, `rgba(${hr},${hv},${hb},0)`);
  li.fillStyle = hg; li.fillRect(0, hz - 4, W, 60); li.globalCompositeOperation = 'lighter'; li.drawImage(pl.canvas, 0, 0);

  // 3. matière, et pixels lumineux avec les bonnes superpositions
  const fg = b.fg, em = b.em; fg.globalCompositeOperation = 'source-over'; fg.clearRect(0, 0, W, H); fg.drawImage(b.st.canvas, 0, 0);
  em.globalCompositeOperation = 'source-over'; em.globalAlpha = 1; em.clearRect(0, 0, W, H);
  for (const q of [b.lb, b.ln]) { q.globalAlpha = 1; q.clearRect(0, 0, W, H); } liveCity(b.lb, s, T, L); liveNear(b.ln, T);
  em.globalCompositeOperation = 'destination-out'; em.drawImage(b.st.canvas, 0, 0); em.globalCompositeOperation = 'source-over'; em.drawImage(b.stE.canvas, 0, 0); if (s.fl) roomLive(em, s, T); gearLive(em, s, T);
  const put = (sp, x, y) => { x = Math.round(x); y = Math.round(y); fg.drawImage(sp.A, x, y); em.globalCompositeOperation = 'destination-out'; em.drawImage(sp.A, x, y); em.globalCompositeOperation = 'source-over'; em.drawImage(sp.E, x, y); };

  if (R.info >= 0 && R.infoT > 0 && s.grid[R.info]) { // cases touchées par la lumière de la plante choisie
    em.fillStyle = PLANTS[s.grid[R.info].k].col; em.globalAlpha = Math.min(.8, R.infoT);
    const re = PLANTS[s.grid[R.info].k].reach;
    for (const [j, d] of NEAR[R.info]) if (d <= re && isOpen(s, j)) { const x = gx + (j % N) * CW + 1, y = gy + ((j / N) | 0) * CH + 1; for (const [a, c] of [[0, 0], [CW - 5, 0], [0, CH - 4], [CW - 5, CH - 4]]) { em.fillRect(x + a, y + c, 3, 1); em.fillRect(x + (a ? a + 2 : 0), y + (c ? c - 2 : 0), 1, 3); } }
    em.globalAlpha = 1;
  }
  for (let i = 0; i < N * N; i++) {
    const p = s.grid[i]; if (!p) continue; const [x, y] = cellXY(i), P = PLANTS[p.k], st = stageOf(p.g), si = calm ? 2 : Math.round(2 + 1.7 * Math.sin(T * 1.1 + (i % N) * .7 + i * .13)), sw = p.q ? varSpr(p.k, st, si, p.q) : SPR[p.k][st][si];
    // reflet dans l'eau
    em.save(); em.beginPath(); em.rect(x - 9, y - 1, 19, 6); em.clip(); em.globalAlpha = .5 * glowOf(p); em.translate(Math.round(Math.sin(T * 2 + i)), 2 * y + 1); em.scale(1, -1); em.drawImage(sw.E, x - OX, y - OY + 14); em.restore(); em.globalAlpha = 1;
    fg.fillStyle = 'rgba(0,10,20,.5)'; fg.fillRect(x - 5, y, 11, 1); fg.fillRect(x - 3, y + 1, 7, 1);
    if (p.v) { // glitch : l'image se déchire et vire au rose et vert
      const X = x - OX, Y = y - OY; for (let h = 0; h < PH; h += 4) { const o = calm ? (h % 8 ? 1 : -1) : Math.round(Math.sin(T * 23 + h * 5 + i) * 2.4); fg.drawImage(sw.A, 0, h, PW, 4, X + o, Y + h, PW, 4); em.globalAlpha = .35; em.drawImage(sw.E, 0, h, PW, 4, X - o, Y + h, PW, 4); em.globalAlpha = 1; }
      for (let j = 0; j < 9; j++) { const a = calm ? j : (T * 9 | 0) + j; em.fillStyle = a % 2 ? '#ff2e7e' : '#5dff8f'; em.fillRect(X + 4 + (a * 37 + i * 11) % 20, Y + 14 + (a * 53 + i * 7) % 24, 2 + a % 4, 1); }
      continue;
    }
    const ml = mastery(s, p.k); if (ml) { // maîtrise : coins de cuve en métal, puis veilleuses, puis étincelles d'or
      const mc = MASTERY[ml - 1][1], tx = x - 14, ty = y - 19; em.fillStyle = mc; em.globalAlpha = .9; for (const [a, c, u, w] of [[0, 0, 1, 1], [27, 0, -1, 1], [0, 23, 1, -1], [27, 23, -1, -1]]) { em.fillRect(tx + a + (u < 0 ? -3 : 0), ty + c, 4, 1); em.fillRect(tx + a, ty + c + (w < 0 ? -3 : 0), 1, 4); }
      if (ml > 1) { em.fillRect(tx, ty + 11, 1, 2); em.fillRect(tx + 27, ty + 11, 1, 2); } if (ml > 2) { const u = T * .9 + i; em.fillStyle = '#fffbe0'; em.fillRect(Math.round(tx + 14 + Math.cos(u) * 13), Math.round(ty + 12 + Math.sin(u) * 11), 1, 1); em.fillRect(Math.round(tx + 14 - Math.cos(u) * 13), Math.round(ty + 12 - Math.sin(u) * 11), 1, 1); } em.globalAlpha = 1;
    }
    put(sw, x - OX, y - OY);
    if (p.q) for (let j = 0; j < 4; j++) { const u = (T * .7 + j * .25 + i * .3) % 1, a = j * 1.7 + i + Math.floor(T * .7 + j * .25 + i * .3); em.globalAlpha = Math.sin(u * 3.14); em.fillStyle = '#ffffff'; const X = Math.round(x + Math.cos(a) * 11), Y = Math.round(y - 9 + Math.sin(a) * 9); em.fillRect(X, Y, 1, 1); if (u > .3 && u < .7) { em.fillStyle = VARIANTS[p.q - 1][1]; em.fillRect(X - 1, Y, 1, 1); em.fillRect(X + 1, Y, 1, 1); em.fillRect(X, Y - 1, 1, 1); em.fillRect(X, Y + 1, 1, 1); } em.globalAlpha = 1; }
    if (p.g >= 1) { em.fillStyle = Math.sin(T * 4 + i) > 0 || calm ? '#ffffff' : P.col; em.fillRect(x - 3, y + 4, 7, 1); } // prête à récolter
    else if (p.g < 1) { fg.fillStyle = '#0a1a26'; fg.fillRect(x - 7, y + 4, 15, 1); em.fillStyle = P.col; em.globalAlpha = .75; em.fillRect(x - 7, y + 4, Math.round(15 * p.g), 1); em.globalAlpha = 1; }
    if (p.g >= 1 && Math.random() < dt * 1.1 && R.parts.length < 260) R.parts.push({ x: x + Math.random() * 16 - 8, y: y - 8 - Math.random() * 12, vx: (Math.random() - .5) * 4, vy: -5 - Math.random() * 6, l: 1.2 + Math.random(), col: P.col, g: 0 });
  }
  for (const d of drones) { const x = gx + d.x * CW + 8, y = gy + d.y * CH - 9 + Math.sin(T * 3 + d.x) * 1.5; fg.fillStyle = 'rgba(0,8,16,.4)'; fg.fillRect(Math.round(x + 3), Math.round(y + 28), 9, 1); put(DRONE[s.pause ? 0 : (T * 20 | 0) % 2], x, y); if (lvl(s, 'rotor')) { em.fillStyle = tech(s, 'rotor') ? '#7dff8a' : '#3df5ff'; for (let q = 0; q < Math.min(5, 1 + lvl(s, 'rotor')); q++) { em.globalAlpha = .7 - q * .13; em.fillRect(Math.round(x + 1 - q), Math.round(y + 1), 1, 1); em.fillRect(Math.round(x + 13 + q), Math.round(y + 1), 1, 1); } em.globalAlpha = 1; } if (tech(s, 'rotor')) { em.fillStyle = '#ffffff'; em.fillRect(Math.round(x + 6), Math.round(y + 4), 3, 1); em.fillRect(Math.round(x + 7), Math.round(y + 3), 1, 3); } }

  // naissance en cours : une double hélice relie les parents, la jauge se remplit
  for (const q in BR) {
    const [i, j] = q.split('-').map(Number); if (!s.grid[i] || !s.grid[j]) continue; const [x, y] = cellXY(i), [X, Y] = cellXY(j), u = BR[q] / BREED, n = 22, a = PLANTS[s.grid[i].k].col, c = PLANTS[s.grid[j].k].col, dx = X - x, dy = Y - y, l = Math.hypot(dx, dy);
    for (let m = 0; m <= n; m++) { const f = m / n, o = Math.sin(f * 9 + T * 3) * 4, bx = x + dx * f, by = y - 12 + dy * f, nx = -dy / l * o, ny = dx / l * o, onn = f <= u; em.globalAlpha = onn ? 1 : .3; em.fillStyle = a; em.fillRect(Math.round(bx + nx), Math.round(by + ny), 1, 1); em.fillStyle = c; em.fillRect(Math.round(bx - nx), Math.round(by - ny), 1, 1); if (m % 4 === 2 && onn) { em.fillStyle = '#ffffff'; em.fillRect(Math.round(bx), Math.round(by), 1, 1); } }
    em.globalAlpha = 1; const at = freeSpot(s, i, j); if (at >= 0) { const [px, py] = cellXY(at), z = 1 + Math.round(u * 3); em.globalAlpha = .4 + .5 * Math.abs(Math.sin(T * 3)); em.fillStyle = '#ffffff'; em.fillRect(px - z, py - 4 - z, z * 2 + 1, 1); em.fillRect(px - z, py - 4 + z, z * 2 + 1, 1); em.fillRect(px - z, py - 4 - z, 1, z * 2 + 1); em.fillRect(px + z, py - 4 - z, 1, z * 2 + 1); em.globalAlpha = 1; }
  }
  if (R.mark >= 0 && s.grid[R.mark]) { // croisement : la plante choisie et ses partenaires possibles
    const box = (j, col) => { const x = gx + (j % N) * CW, y = gy + ((j / N) | 0) * CH; em.fillStyle = col; em.fillRect(x, y, CW, 1); em.fillRect(x, y + CH - 2, CW, 1); em.fillRect(x, y, 1, CH - 1); em.fillRect(x + CW - 1, y, 1, CH - 1); };
    for (const [j, d] of NEAR[R.mark]) if (d === 1 && s.grid[j] && hybridOf(s.grid[R.mark].k, s.grid[j].k) >= 0) box(j, '#ffd23f'); box(R.mark, '#ffffff');
  }
  for (const d of drones) if (d.path && d.at > 0) { // circuit tracé par un drone, plus fin que celui du joueur
    const pts = d.path.slice(0, d.at).map(cellXY).map(([x, y]) => [x, y - 8]); pts.push([gx + d.x * CW + 15, gy + d.y * CH + 12]); em.fillStyle = '#7fe9ff';
    for (let n = 1; n < pts.length; n++) { const [a, c] = pts[n - 1], [e, f] = pts[n], q = Math.ceil(Math.hypot(e - a, f - c)); for (let j = 0; j <= q; j++) { em.globalAlpha = (j + Math.floor(T * 24)) % 5 ? .85 : .35; em.fillRect(Math.round(a + (e - a) * j / q), Math.round(c + (f - c) * j / q), 1, 1); } } em.globalAlpha = 1;
    for (const [x, y] of pts.slice(0, -1)) { em.fillRect(x - 1, y - 1, 3, 3); }
  }
  if (R.chain && R.chain.length) { // circuit en cours : un arc électrique relie les plantes
    const pt = i => { const [x, y] = cellXY(i); return [x, y - 8]; }, seg = (a, b2, z) => { const n = Math.ceil(Math.hypot(b2[0] - a[0], b2[1] - a[1])); for (let j = 0; j <= n; j++) { const t = j / n, w = calm ? 0 : Math.sin(t * 9 + T * 18) * 1.4 * Math.sin(t * 3.14); const X = Math.round(a[0] + (b2[0] - a[0]) * t + w), Y = Math.round(a[1] + (b2[1] - a[1]) * t + w); if (z) { em.fillStyle = z; em.fillRect(X, Y, 2, 2); } else { em.fillStyle = '#06121c'; em.fillRect(X - 1, Y - 1, 4, 4); } } };
    for (let n = 1; n < R.chain.length; n++) seg(pt(R.chain[n - 1]), pt(R.chain[n]));
    for (let n = 1; n < R.chain.length; n++) seg(pt(R.chain[n - 1]), pt(R.chain[n]), n % 2 ? '#ffffff' : '#fff4b8');
    if (R.ptr) { em.globalAlpha = .45; seg(pt(R.chain[R.chain.length - 1]), R.ptr, '#ffffff'); em.globalAlpha = 1; }
    for (const i of R.chain) { const [x, y] = pt(i); em.fillStyle = '#06121c'; em.fillRect(x - 4, y - 4, 9, 9); em.fillStyle = s.grid[i] ? PLANTS[s.grid[i].k].col : '#fff'; em.fillRect(x - 3, y - 3, 7, 7); em.fillStyle = '#ffffff'; em.fillRect(x - 1, y - 1, 3, 3); }
  }

  // 4. multiplication par la lumière, sans déborder de la matière
  const mk2 = b.msk; mk2.globalCompositeOperation = 'copy'; mk2.drawImage(fg.canvas, 0, 0);
  fg.globalCompositeOperation = 'multiply'; fg.drawImage(li.canvas, 0, 0); fg.globalCompositeOperation = 'destination-in'; fg.drawImage(mk2.canvas, 0, 0);

  // 5. effets lumineux
  R.parts = R.parts.filter(p => (p.l -= dt) > 0); for (const p of R.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; em.globalAlpha = Math.min(1, p.l * 1.6); em.fillStyle = p.col; em.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
  em.globalAlpha = 1;
  R.arcs = R.arcs.filter(a => (a.l -= dt) > 0); for (const a of R.arcs) { let [x, y] = cellXY(a.i), [X, Y] = cellXY(a.j); y -= 14; Y -= 8; em.fillStyle = '#fff0a0'; for (let t = 0; t <= 1; t += .04) em.fillRect(Math.round(x + (X - x) * t + (Math.random() - .5) * 5 * Math.sin(t * 3.14)), Math.round(y + (Y - y) * t + (Math.random() - .5) * 5), 1, 1); }
  R.waves = R.waves.filter(w => (w.l -= dt) > 0);
  if (R.fly) { const f = R.fly, X = Math.round(f.x), Y = Math.round(f.y), o = Math.sin(T * 30) > 0; em.fillStyle = '#ffd23f'; em.fillRect(X - 1, Y - 1, 3, 3); em.fillStyle = '#fff'; em.fillRect(X, Y, 1, 1); em.fillStyle = '#fff4b8'; if (o) { em.fillRect(X - 4, Y - 2, 3, 1); em.fillRect(X + 2, Y - 2, 3, 1); } else { em.fillRect(X - 3, Y - 3, 2, 1); em.fillRect(X + 2, Y - 3, 2, 1); } if (Math.random() < .5) R.parts.push({ x: X, y: Y + 1, vx: 0, vy: 5, l: .8, col: '#ffd23f', g: 0 }); }

  wxGlow(em, T);

  // 6. assemblage basse résolution
  const o = b.out; o.globalCompositeOperation = 'source-over'; o.globalAlpha = 1; o.imageSmoothingEnabled = false; // ville = façades x (courant du quartier + lumière des plantes qui déborde sur les tours)
  R.pulse = Math.max(0, R.pulse - dt * .7); const pw = Math.min(1, Math.pow(L, .9) + R.pulse * .22), sp = b.sp, ci = b.city, dim = mix(mix('#1f2c49', '#8fa6d8', WX.v.lune * .45), '#ffffff', pw), cxp = R.bx + CW * R.n / 2, cyp = R.by + CH * R.n / 2;
  sp.globalCompositeOperation = 'source-over'; sp.globalAlpha = 1; sp.fillStyle = dim; sp.fillRect(0, 0, W, H); sp.globalCompositeOperation = 'lighter'; sp.imageSmoothingEnabled = true;
  for (const [z, a] of [[1.7, .75], [3, .6]]) { sp.globalAlpha = a; sp.drawImage(pl.canvas, cxp - cxp * z, cyp - cyp * z * 1.15, W * z, H * z * 1.15); }
  ci.globalCompositeOperation = 'copy'; ci.drawImage(b.bg.canvas, 0, 0); ci.globalCompositeOperation = 'multiply'; ci.drawImage(sp.canvas, 0, 0); ci.globalCompositeOperation = 'lighter'; ci.drawImage(b.bgE.canvas, 0, 0); beams(ci, T, L); ci.globalCompositeOperation = 'source-over'; ci.drawImage(b.lb.canvas, 0, 0);
  const cn = b.cn; cn.globalCompositeOperation = 'copy'; cn.drawImage(b.nr.canvas, 0, 0); cn.globalCompositeOperation = 'multiply'; cn.drawImage(sp.canvas, 0, 0); cn.globalCompositeOperation = 'destination-in'; cn.drawImage(b.nr.canvas, 0, 0); cn.globalCompositeOperation = 'lighter'; cn.drawImage(b.nrE.canvas, 0, 0); cn.globalCompositeOperation = 'source-over'; cn.drawImage(b.ln.canvas, 0, 0);
  o.clearRect(0, 0, W, H); o.drawImage(fg.canvas, 0, 0); steam(o, T); o.drawImage(em.canvas, 0, 0);
  if (!calm) { o.fillStyle = '#a9dcf0'; for (let i = 0; i < W * H / 1000; i++) { const z = i % 7 === 0 ? 4 : i % 3, v = 110 + z * 60, x = (i * 73.7 + T * -14 * (z + 1) + City.cx * (.7 - z * .5)) % W, y = (i * 41.3 + T * v) % H; if (s.fl && (x + W) % W > R.room.a0 && (x + W) % W < R.room.a1 && y < H * .92) continue; o.globalAlpha = z === 4 ? .13 : .07 + z * .05; o.fillRect(Math.round((x + W) % W), Math.round(y), 1, 3 + z * 3); } o.globalAlpha = 1; }
  wxFront(o, T); foreground(o);
  R.floats = R.floats.filter(f => (f.l -= dt) > 0); for (const f of R.floats) { f.y -= dt * 11; o.globalAlpha = Math.min(1, f.l * 2.5); const x = Math.round(Math.max(1, Math.min(W - f.str.length * 4, f.x))), y = Math.round(f.y); pixText(o, f.str, x, y + 1, '#04101c'); pixText(o, f.str, x + 1, y, '#04101c'); pixText(o, f.str, x, y, f.col); } o.globalAlpha = 1;

  // 7. agrandissement net, puis halos doux par-dessus
  const w = W * R.sc, h = H * R.sc; vk.globalCompositeOperation = 'source-over'; vk.globalAlpha = 1; // profondeur de champ : lointain flou, tours proches légèrement adoucies, serre parfaitement nette
  const bd = b.bd; bd.globalCompositeOperation = 'copy'; bd.imageSmoothingEnabled = true; bd.imageSmoothingQuality = 'medium'; bd.drawImage(b.city.canvas, 0, 0, bd.canvas.width, bd.canvas.height);
  vk.imageSmoothingEnabled = true; vk.imageSmoothingQuality = 'low'; const bn = b.bn; bn.globalCompositeOperation = 'copy'; bn.imageSmoothingEnabled = true; bn.imageSmoothingQuality = 'medium'; bn.drawImage(b.cn.canvas, 0, 0, bn.canvas.width, bn.canvas.height);
  vk.drawImage(bd.canvas, 0, 0, w, h); vk.drawImage(bn.canvas, 0, 0, w, h);
  vk.imageSmoothingEnabled = false; vk.drawImage(o.canvas, 0, 0, w, h);
  const fa = b.far; fa.globalCompositeOperation = 'copy'; fa.drawImage(b.bgE.canvas, 0, 0); fa.globalCompositeOperation = 'source-over'; for (const q of [b.lb, b.nrE, b.ln]) fa.drawImage(q.canvas, 0, 0); fa.globalCompositeOperation = 'destination-out'; fa.drawImage(b.st.canvas, 0, 0); // la ville cachée par le toit ne brille pas
  let src = em.canvas; for (const n of ['b1', 'b2', 'b3']) { const c = b[n]; c.globalCompositeOperation = 'copy'; c.imageSmoothingEnabled = true; c.drawImage(src, 0, 0, c.canvas.width, c.canvas.height); if (n === 'b1') { c.globalCompositeOperation = 'lighter'; c.drawImage(fa.canvas, 0, 0, c.canvas.width, c.canvas.height); } src = c.canvas; }
  vk.imageSmoothingEnabled = true; vk.imageSmoothingQuality = 'low'; vk.globalCompositeOperation = 'lighter';
  for (const [n, a, d] of [['b1', .22, 2], ['b2', .42, 4], ['b3', .8, 8]]) { vk.globalAlpha = Math.min(1, a * glow); const c = b[n].canvas; vk.drawImage(c, 0, 0, c.width * d * R.sc, c.height * d * R.sc); }
  vk.globalAlpha = .2 * glow; vk.drawImage(pl.canvas, 0, 0, w, h);
  vk.globalAlpha = 1; vk.globalCompositeOperation = 'source-over';
  if (R.flash > 0) { vk.fillStyle = `rgba(235,255,250,${Math.min(1, R.flash)})`; vk.fillRect(0, 0, view.width, view.height); }
  if (R.dark > 0) { vk.fillStyle = `rgba(2,8,14,${Math.min(1, R.dark)})`; vk.fillRect(0, 0, view.width, view.height); }
  R.infoT = Math.max(0, R.infoT - dt);
}
