// Affichage : tout est dessiné en basse résolution, puis agrandi.
// Lumière = nuit + halos colorés, multipliée sur la matière ; le bloom est ajouté à la fin en pleine résolution.
const CW = 30, CH = 27; // une case, vue de face et d'en haut
// Minuteur sous une plante qui pousse, en chiffres de 3 x 5 pixels : « 8s », « 4:05 », « 1h45 ».
const TINY = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111', s: '000111110011111', h: '100100111101101', ':': '01010' };
function countdown(fg, em, x, y, sec, col) {
  const pad = n => String(n).padStart(2, '0'), t = Math.ceil(sec), m = Math.ceil(sec / 60), txt = t < 60 ? t + 's' : t < 3600 ? Math.floor(t / 60) + ':' + pad(t % 60) : Math.floor(m / 60) + 'h' + pad(m % 60);
  const w = [...txt].reduce((a, c) => a + TINY[c].length / 5 + 1, -1); let X = x - (w >> 1);
  fg.fillStyle = 'rgba(6,18,28,.85)'; fg.fillRect(X - 1, y - 1, w + 2, 7); em.clearRect(X - 1, y - 1, w + 2, 7); em.globalAlpha = 1; em.fillStyle = col;
  for (const c of txt) { const G = TINY[c], n = G.length / 5; for (let i = 0; i < G.length; i++) if (G[i] === '1') em.fillRect(X + i % n, y + (i / n | 0), 1, 1); X += n + 1; }
}
let BR = {}; // croisements en cours à l'étage affiché
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const R = { lv: 0, n: 3, W: 0, H: 0, sc: 1, gx: 0, gy: 0, hz: 0, key: '', time: 0, parts: [], floats: [], arcs: [], waves: [], zaps: [], guide: null, ptr: null, info: -1, infoT: 0, fly: null, flash: 0, dark: 0, pulse: 0 };
let view, vk;
const DESK = matchMedia('(orientation:landscape) and (min-height:600px)'); // ordinateur ou tablette couchée
const PC = matchMedia('(orientation:landscape) and (min-height:600px) and (pointer:fine)'); // à la souris : boutons et barre 50 % plus grands
const buf = {}; // calques basse résolution
const LAYERS = ['bg', 'bgE', 'st', 'stE', 'fg', 'msk', 'pl', 'lit', 'em', 'far', 'sp', 'city', 'nr', 'nrE', 'cn', 'lb', 'ln', 'bd', 'out', 'b1', 'b2', 'b3', 'mvO', 'mvE'];
// Qualité. out : pixels de sortie par pixel du jeu (le navigateur agrandit le reste), every : la ville est recomposée une image sur tant.
const QUALITY = [{ out: 1, every: 3 }, { out: 1, every: 2 }, { out: 2, every: 1 }];
R.ql = 1; R.tick = 0;
function setQuality(n) { if (R.ql === n) return; R.ql = n; if (view) resize(); }

const ZOOM = 1.2; // taille de la serre à l'écran
function initView(c) { view = c; vk = c.getContext('2d', { alpha: false }); new ResizeObserver(resize).observe(c.parentElement); resize(); }
// La serre grandit avec la terrasse (3 à 6 cases) et la caméra recule d'autant.
// bx, by : coin de la partie ouverte ; gx, gy : coin de la case 0, qui peut être hors de la serre.
function resize() {
  const b = view.parentElement.getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1);
  const w = Math.max(1, Math.round(b.width * dpr)), h = Math.max(1, Math.round(b.height * dpr)), key = [w, h, dpr, R.lv, R.ql, R.card, R.top].join(); // dpr : au zoom du navigateur, w et h (en vrais pixels) ne changent pas
  if (key === R.size) return;
  const low = DESK.matches ? (PC.matches ? 150 : 100) * dpr : 0; // sur grand écran, la barre de graines occupe le bas
  if (ISO) return topSize(b, w, h, dpr, low, key);
  R.size = key; const [o, z] = AREA[R.lv], n = R.n = z - o + 1;
  // La serre reste au milieu de l'écran. side : place prise par le panneau le plus large, à gauche.
  const wide = w > h, side = DESK.matches ? 322 : wide ? 246 : 0, free = Math.max(1, b.width - side * 2), st = dpr < 1.5 || R.card ? 2 : 1; // pas de zoom plus fins quand la place manque
  // base : la taille d'origine. On vise ZOOM fois plus grand, sans jamais dépasser la place libre (max).
  const base = Math.floor(Math.min(w / (CW * n + 26), (h - low) / (CH * n + (low ? 48 : wide ? 70 : 66)), (dpr < 1.5 ? 96 : wide ? 66 : 72) * dpr / CW)), max = Math.min(free * dpr / (CW * n + (wide ? 0 : 24)), (h - low) / (CH * n + (low ? 38 : wide ? 34 : 66)));
  R.sc = Math.max(1, Math.min(Math.round(base * ZOOM * st), Math.max(base * st, Math.floor(max * st))) / st);
  // téléphone debout : la serre tient entre les boutons du haut et la carte d'objectif, étapes et bouton compris
  const t0 = (118 + (R.top || 0)) * dpr, room = h - t0 - Math.max(128, R.card || 0) * dpr; if (!wide) R.sc = Math.max(1, Math.min(R.sc, Math.floor(room * st / (CH * n)) / st));
  R.dpr = dpr; R.W = Math.ceil(w / R.sc); R.H = Math.ceil(h / R.sc); R.q = Math.min(R.sc, QUALITY[R.ql].out);
  { const a = R.W * R.q, c = R.H * R.q; if (view.width !== a || view.height !== c) { view.width = a; view.height = c; } view.style.width = R.W * R.sc / dpr + 'px'; view.style.height = R.H * R.sc / dpr + 'px'; }
  for (const k of LAYERS) { const d = k === 'b1' ? 2 : k === 'b2' ? 4 : k === 'b3' ? 8 : k === 'bd' ? 1.2 : k === 'pl' ? 2 : 1; /* bd : léger flou du lointain, les tours proches restent nettes */ const c = mk(Math.ceil(R.W / d), Math.ceil(R.H / d)); buf[k] = c.getContext('2d'); }
  R.cx = Math.round(w / 2 / R.sc); R.bx = Math.round(R.cx - CW * n / 2);
  R.by = wide ? Math.round((R.H - low / R.sc - CH * n) / 2 + 8) : Math.round(t0 / R.sc + Math.max(0, room / R.sc - CH * n) * .35); // au milieu de l'écran, la verrière comptant un peu
  R.gx = R.bx - o * CW; R.gy = R.by - o * CH;
  R.edge = free * dpr / R.sc - CW * n < 44 ? 12 : 19;
  R.hz = R.by - 14; R.key = ''; R.parts = []; R.floats = []; R.arcs = []; R.waves = []; R.ptr = null; R.move = null; R.garl = null;
}
function topSize(b, w, h, dpr, low, key) {
  R.size = key; const [o, z] = AREA[R.lv], n = R.n = z - o + 1, wide = w > h, side = DESK.matches ? 322 : wide ? 210 : 0, free = Math.max(1, b.width - side * 2) * dpr, st = 2;
  const t0 = (118 + (R.top || 0)) * dpr, bot = wide ? low : Math.max(128, R.card || 0) * dpr, room = h - (wide ? 0 : t0) - bot;
  const fit = Math.min(free / (CS * n + 34), room / (CS * n + (wide ? 54 : 50)), (dpr < 1.5 ? 96 : 80) * dpr / CS);
  R.sc = Math.max(1, Math.floor(fit * st) / st); R.dpr = dpr; R.W = Math.ceil(w / R.sc); R.H = Math.ceil(h / R.sc); R.q = Math.min(R.sc, QUALITY[R.ql].out);
  { const a = R.W * R.q, c = R.H * R.q; if (view.width !== a || view.height !== c) { view.width = a; view.height = c; } view.style.width = R.W * R.sc / dpr + 'px'; view.style.height = R.H * R.sc / dpr + 'px'; }
  for (const k of LAYERS) { const d = k === 'b1' ? 2 : k === 'b2' ? 4 : k === 'b3' ? 8 : k === 'bd' ? 1.2 : k === 'pl' ? 2 : 1; const c = mk(Math.ceil(R.W / d), Math.ceil(R.H / d)); buf[k] = c.getContext('2d'); }
  R.cx = Math.round(w / 2 / R.sc); R.bx = Math.round(R.cx - CS * n / 2);
  R.by = Math.round(wide ? (R.H - low / R.sc - CS * n) / 2 + 2 : t0 / R.sc + Math.max(0, room / R.sc - CS * n) * .45);
  R.ix = R.bx - o * CS; R.iy = R.by - o * CS; R.gx = R.ix; R.gy = R.iy;
  R.edge = 14; R.hz = R.by - 14; R.key = ''; R.parts = []; R.floats = []; R.arcs = []; R.waves = []; R.ptr = null; R.move = null; R.garl = null;
}
// Même chose en isométrie : le losange de la serre, ses parois au-dessus, l'immeuble en dessous.
function isoSize(b, w, h, dpr, low, key) {
  R.size = key; const [o, z] = AREA[R.lv], n = R.n = z - o + 1, wide = w > h, side = DESK.matches ? 322 : wide ? 210 : 0, free = Math.max(1, b.width - side * 2) * dpr, st = 2;
  const t0 = (118 + (R.top || 0)) * dpr, bot = wide ? low : Math.max(128, R.card || 0) * dpr, room = h - (wide ? 0 : t0) - bot;
  const fit = Math.min(free / (TW * (n + .9)), room / (TH * n + (wide ? 92 : 70)), (dpr < 1.5 ? 96 : 84) * dpr / TW);
  R.sc = Math.max(1, Math.floor(fit * st) / st); R.dpr = dpr; R.W = Math.ceil(w / R.sc); R.H = Math.ceil(h / R.sc); R.q = Math.min(R.sc, QUALITY[R.ql].out);
  { const a = R.W * R.q, c = R.H * R.q; if (view.width !== a || view.height !== c) { view.width = a; view.height = c; } view.style.width = R.W * R.sc / dpr + 'px'; view.style.height = R.H * R.sc / dpr + 'px'; }
  for (const k of LAYERS) { const d = k === 'b1' ? 2 : k === 'b2' ? 4 : k === 'b3' ? 8 : k === 'bd' ? 1.2 : k === 'pl' ? 2 : 1; const c = mk(Math.ceil(R.W / d), Math.ceil(R.H / d)); buf[k] = c.getContext('2d'); }
  R.cx = Math.round(w / 2 / R.sc); R.bx = Math.round(R.cx - TW * n / 2);
  R.by = Math.round(wide ? (R.H - low / R.sc - TH * n) / 2 + 20 : t0 / R.sc + Math.max(0, room / R.sc - TH * n - 40) * .45 + 40);
  R.ix = R.cx; R.iy = R.by - o * TH; R.gx = R.bx - o * CW; R.gy = R.by - o * CH;
  R.edge = 14; R.hz = R.by - 14; R.key = ''; R.parts = []; R.floats = []; R.arcs = []; R.waves = []; R.ptr = null; R.move = null; R.garl = null;
}
const roofX = () => [R.bx - R.edge, R.bx + CW * R.n + R.edge - 1]; // bords du toit
const cellXY = i => { if (!ISO) return [R.gx + (i % N) * CW + 15, R.gy + ((i / N) | 0) * CH + 20]; const [x, y] = isoP(i % N + .5, ((i / N) | 0) + .5); return [Math.round(x), Math.round(y)]; }; // centre de la case
const droneXY = d => ISO ? isoP(d.x + .5, d.y + .5) : [R.gx + d.x * CW + 15, R.gy + d.y * CH + 8];
function cellAt(px, py) {
  if (ISO) { // un toucher un peu au-dessus de la case (sur la plante) compte pour elle
    const x = Math.floor((px * R.dpr / R.sc - R.ix) / CS), y = Math.floor((py * R.dpr / R.sc - R.iy) / CS);
    return x >= 0 && y >= 0 && x < N && y < N ? y * N + x : -1;
  }
  const x = Math.floor((px * R.dpr / R.sc - R.gx) / CW), y = Math.floor((py * R.dpr / R.sc - R.gy) / CH);
  return x >= 0 && y >= 0 && x < N && y < N ? y * N + x : -1;
}

/* ---------- Décor : le toit et la serre ---------- */
function drawRoof(s) {
  if (ISO) return topDrawRoof(s);
  const k = buf.st, e = buf.stE, { W, H, bx: gx, by: gy, hz, n } = R, r = rng(5), D = DISTRICTS[s.district % DISTRICTS.length], L = lit(s), GW = CW * n, x0 = gx - 7, x1 = gx + GW + 6;
  k.clearRect(0, 0, W, H); e.clearRect(0, 0, W, H);
  const [a0, a1] = roofX(), end = gy + CH * n + 9, RW = a1 - a0;
  const fl = s.fl, F = FLOOR[fl]; if (fl) { drawRoom(k, e, s, { a0, a1, top: Math.max(14, gy - 62), D, L, end }); drawGround(k, e, s, a0, a1, end); }
  else { // le toit
  // dalles mouillées
  for (let y = hz; y < end; y++) { k.fillStyle = mix('#5b7488', '#7d95a6', (y - hz) / (end - hz)); k.fillRect(a0, y, RW, 1); }
  for (let y = hz + 6, g = 9; y < end; y += g, g += 2) { k.fillStyle = '#4a6072'; k.fillRect(a0, y, RW, 1); k.fillStyle = '#8ba3b3'; k.fillRect(a0, y + 1, RW, 1); }
  for (let i = 0; i < RW * (end - hz) / 45; i++) { k.fillStyle = r() > .5 ? '#8fa8b8' : '#4a6072'; k.fillRect(a0 + r() * RW | 0, hz + r() * (end - hz) | 0, 1, 1); } }
  // reflets d'enseignes sur le sol mouillé
  if (!fl) for (let i = 0; i < 3 * n; i++) { const lf = i % 2, X = (lf ? a0 + 2 : x1 + 5) + r() * (R.edge - 11) | 0, Y = hz + 8 + r() * (end - hz - 16) | 0; e.globalAlpha = .02 + .42 * L; e.fillStyle = D.neon[r() * D.neon.length | 0]; for (let j = 0; j < 4 + r() * 5; j++) e.fillRect(X + (r() * 2 | 0), Y + j * 2, 1 + r() * 3 | 0, 1); } e.globalAlpha = 1;
  // parapet sur les quatre côtés
  const wall = (x, y, w, h) => { k.fillStyle = '#54697b'; k.fillRect(x, y, w, h); k.fillStyle = '#a3b8c5'; k.fillRect(x, y, w, w > h ? 2 : h); if (h > w) { k.fillStyle = '#6d8496'; k.fillRect(x + 1, y, w - 1, h); } };
  if (!fl) { wall(a0, hz - 3, RW, 6); wall(a0 - 2, hz - 3, 3, end - hz + 6); wall(a1 - 1, hz - 3, 3, end - hz + 6); }
  // notre immeuble : façade avant, qui plonge vers la rue
  k.fillStyle = '#3a4c5e'; k.fillRect(a0 - 2, end, RW + 4, H - end); wall(a0 - (fl ? 9 : 2), end - 2, RW + (fl ? 18 : 4), 5);
  if (fl === 2) { // seuil de la boutique et trottoir
    k.fillStyle = '#6a4632'; k.fillRect(a0 - 9, end + 3, RW + 18, 5); k.fillStyle = '#c89468'; k.fillRect(a0 - 9, end + 3, RW + 18, 1); for (let y = end + 8; y < H; y++) { k.fillStyle = mix('#6c6e84', '#7e8098', (y - end) / (H - end)); k.fillRect(a0 - 9, y, RW + 18, 1); } for (let y = end + 13, g = 6; y < H; y += g, g += 2) { k.fillStyle = '#4e5066'; k.fillRect(a0 - 9, y, RW + 18, 1); } for (let x = a0 - 5; x < a1 + 9; x += 13) { k.fillStyle = '#4e5066'; k.fillRect(x, end + 9, 1, H - end); }
    for (let x = a0 - 4, i = 0; x < a1; x += 12, i++) if (x < R.cx - 24 || x > R.cx + 16) { k.fillStyle = ['#b8583a', '#d8d0c4', '#5a8aa8'][i % 3]; k.fillRect(x, end + 3, 7, 6); k.fillStyle = '#3f8a4a'; k.fillRect(x, end, 7, 3); e.clearRect(x, end, 7, 9); e.fillStyle = ['#ff7aa8', '#ffd84a', '#b48cff', '#ff8a5a', '#8dffb0'][i * 3 % 5]; for (const [u, v] of [[0, -2], [3, -3], [5, -1], [2, 0]]) e.fillRect(x + u, end + v, 2, 2); }
  } else for (let y = end + 6; y < H; y += 7) for (let x = a0 + 4; x < a1 - 6; x += 9) { k.fillStyle = '#1b2936'; k.fillRect(x, y, 6, 4); const v = r(), wq = r(); if (v < .02 + .72 * L) { e.globalAlpha = .75; e.fillStyle = D.win[wq * 3 | 0]; e.fillRect(x, y, 6, 4); e.globalAlpha = 1; k.fillStyle = '#3a4c5e'; } }
  if (H - end > 13) { const w = 27, X = Math.round(R.cx - w / 2), Y = end + 3; e.clearRect(X - 2, Y - 1, w + 4, 16); k.fillStyle = '#0a1018'; k.fillRect(X - 2, Y - 1, w + 4, 16); const q = L > .03; e.fillStyle = q ? '#ff3fa4' : '#3a1230'; for (const y of [Y - 1, Y + 14]) e.fillRect(X - 2, y, w + 4, 1); e.fillStyle = q ? '#e8ffff' : '#20384a'; if (fl) pixBig(e, fl === 1 ? '1F' : 'RC', X + 6, Y + 2); else { kana(e, 'ゼ', X + 2, Y + 2, 2); kana(e, 'ロ', X + 15, Y + 2, 2); } }
  // antenne et climatiseurs sur les bords
  if (R.edge > 12 && !fl) for (const [X, Y] of [[a0 + 2, hz + 9], [x1 + 4, hz + 34], ...(n > 4 ? [[a0 + 2, hz + 88]] : [])]) { k.fillStyle = 'rgba(0,8,16,.45)'; k.fillRect(X, Y + 9, 11, 2); k.fillStyle = '#7f96a6'; k.fillRect(X, Y, 9, 9); k.fillStyle = '#b7cad6'; k.fillRect(X, Y, 9, 1); k.fillStyle = '#35495a'; for (let j = 3; j < 8; j += 2) k.fillRect(X + 1, Y + j, 7, 1); e.fillStyle = '#ffb45e'; e.fillRect(X + 7, Y + 1, 1, 1); }
  // estrade
  k.fillStyle = 'rgba(0,6,14,.5)'; k.fillRect(x0 - 2, gy + 6, x1 - x0 + 7, CH * n);
  k.fillStyle = ['#5a7386', '#3f7880', '#6e4a30'][fl]; k.fillRect(x0, gy - 4, x1 - x0, CH * n + 7);
  k.fillStyle = '#6d8496'; k.fillRect(x0, gy + CH * n + 1, x1 - x0, 1); k.fillStyle = '#26384a'; k.fillRect(x0, gy + CH * n + 2, x1 - x0, 3);
  for (let i = 0; i < N * N; i++) {
    if (!isOpen(s, i)) continue; const x = R.gx + (i % N) * CW + 1, y = R.gy + ((i / N) | 0) * CH + 1, w = CW - 2, h = CH - 3;
    if (F) { // bassins de cuivre ou bacs en bois
      k.fillStyle = F[0]; k.fillRect(x, y, w, h); k.fillStyle = F[1]; k.fillRect(x, y + h - 3, w, 3); k.fillStyle = F[2]; k.fillRect(x, y + h - 1, w, 1); k.fillStyle = F[3]; k.fillRect(x + 2, y + 2, w - 4, h - 6); k.fillStyle = F[4]; k.fillRect(x + 2, y + 2, w - 4, 2); k.fillStyle = F[5]; if (fl === 1) { for (const [a, c] of [[0, 0], [w - 2, 0], [0, h - 3], [w - 2, h - 3]]) k.fillRect(x + a, y + c, 2, 1); k.fillStyle = '#2f8aa0'; k.fillRect(x + 5, y + 7, 6, 1); k.fillRect(x + 13, y + 10, 8, 1); k.fillRect(x + 7, y + 13, 5, 1); } else { for (const [a, c] of [[5, 7], [12, 9], [19, 6], [8, 13], [21, 12], [15, 14]]) k.fillRect(x + a, y + c, 2, 1); k.fillStyle = '#dcb080'; k.fillRect(x, y, w, 1); k.fillStyle = '#5a3a20'; for (const a of [1, w - 2]) k.fillRect(x + a, y + h - 3, 1, 2); }
      continue;
    }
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
  if (!fl) for (let i = 0; i <= 6; i++) { const x = Math.round(x0 + (x1 - x0 - 2) * i / 6), y = arch(x + 1); bar(x, y, 1, foot - y); k.fillStyle = '#6d8496'; k.fillRect(x + 1, y, 1, foot - y); }
  if (!fl) for (let x = x0; x < x1; x++) { const y = arch(x); bar(x, y, 1, 1); k.fillStyle = '#6d8496'; k.fillRect(x, y + 1, 1, 1); }
  bar(x0, top + 38, x1 - x0, 1); bar(x0, foot, x1 - x0, 1); k.fillStyle = '#54697b'; k.fillRect(x0, foot + 1, x1 - x0, 1);
  // montants latéraux
  if (!fl) for (const x of [x0 - 2, x1]) { bar(x, top + 24, 1, gy + CH * n + 3 - top - 24); k.fillStyle = '#6d8496'; k.fillRect(x + 1, top + 24, 1, gy + CH * n + 3 - top - 24); }
  const rv = rng(77), LV = ['#2c7a45', '#4fb062', '#a5e07c'], leaf = (x, y, w, h, q) => { k.fillStyle = LV[q]; k.fillRect(Math.round(x), Math.round(y), w, h); e.clearRect(Math.round(x), Math.round(y), w, h); };
  if (fl < 2) for (let x = a0 - 2; x < a1 + 2; x++) { const v = rv(), m = Math.sin(x * .21) + Math.sin(x * .083 + 2); if (m > -.2 && (x < R.cx - 17 || x > R.cx + 17)) { leaf(x, end - 3 - v * 2, 1, 3, v > .7 ? 2 : 1); const n = (m + .4) * (3 + v * 11) * (.6 + .4 * L); for (let j = 0; j < n; j++) leaf(x + (j % 5 === 4 ? 1 : 0), end + j, 1, 1, (j + x) % 4 ? 0 : 1); if (v < .05) { e.fillStyle = D.neon[x % D.neon.length]; e.fillRect(x, end + 2, 1, 1); } } if (m > .5 && !fl) leaf(x, hz - 4 - v * 3, 1, 3 + v * 3, v > .6 ? 2 : 1); }
  if (!fl) for (const [X, d] of [[x0 - 2, -1], [x1, 1]]) for (let y = top + 30, i = 0; y < end - 4; y++, i++) { const v = rv(); if (Math.sin(i * .11 + X) > -.35) { leaf(X + (i % 6 < 3 ? 0 : d), y, 1, 1, 1); if (v > .6) leaf(X + d * (1 + (v > .85 ? 1 : 0)), y, 1, 1, v > .9 ? 2 : 0); } }
  if (!fl) s.deco.forEach((d, i) => { const n = i >> 1, X = i % 2 ? R.cx + 18 + n * 9 : R.cx - 27 - n * 9; /* huit de chaque côté */ drawDeco(k, e, d, Math.round(X), end - 11); }); // décorations sur le rebord
  drawGear(k, e, s, { x0, x1, top, foot, gx, gy, n });
  if (!fl && s.sea.i === 3) { const rn = rng(31); k.fillStyle = '#eef6ff'; for (let x = x0; x < x1; x++) { const v = rn(); k.fillRect(x, arch(x) - 1 - (v > .5 ? 1 : 0), 1, 2); } for (let x = a0 - 2; x < a1 + 2; x++) { const v = rn(), h = 1 + (v > .4 ? 1 : 0) + (v > .8 ? 1 : 0); k.fillRect(x, end - 2 - h, 1, h + 1); e.clearRect(x, end - 2 - h, 1, h + 1); k.fillRect(x, hz - 4 - h, 1, h); } } // neige sur le toit
  // guirlande de veilleuses
  if (!fl) for (let x = x0 + 6; x < x1 - 3; x += 12) { e.fillStyle = '#ffdf9e'; e.fillRect(x, arch(x) + 3, 1, 1); k.fillStyle = '#6d8496'; k.fillRect(x, arch(x) + 2, 1, 1); }
}

const pixBig = (k, str, x, y) => { for (const ch of str) { const g = GLYPH[ch]; for (let i = 0; i < 15; i++) if (g[i] === '1') k.fillRect(x + i % 3 * 2, y + (i / 3 | 0) * 2, 2, 2); x += 8; } };
// Étages inférieurs : chacun est une salle de l'immeuble, coupée en façade, sous la dalle de l'étage du dessus.
// fl 1, la salle des eaux : carrelage, bassins de cuivre, hublots, cascades. fl 2, la boutique de fleurs : bois, briques, devanture sur la rue.
function drawRoom(k, e, s, { a0, a1, top, D, L, end }) {
  const { hz, H } = R, RW = a1 - a0, c = top - 3, b = (x, y, w, h, q) => { k.fillStyle = q; k.fillRect(Math.round(x), Math.round(y), w, h); e.clearRect(Math.round(x), Math.round(y), w, h); }, l = (x, y, w, h, q, a = 1) => { e.globalAlpha = a; e.fillStyle = q; e.fillRect(Math.round(x), Math.round(y), w, h); e.globalAlpha = 1; }, one = s.fl === 1; R.room = { a0, a1, top, hz, end };
  // façade de l'étage du dessus, puis la dalle
  b(a0 - 2, 0, RW + 4, c, '#3a4c5e'); for (let y = c - 9; y > -5; y -= 7) for (let x = a0 + 4; x < a1 - 6; x += 9) { b(x, y, 6, 4, '#1b2936'); if ((x * 7 + y * 13) % 10 < 1 + 7 * L) l(x, y, 6, 4, D.win[(x + y & 3) % 3], .7); }
  b(a0 - 9, c - 3, RW + 18, 6, one ? '#6f8f98' : '#8a6a58'); b(a0 - 9, c - 3, RW + 18, 1, one ? '#c4e4e8' : '#e0b894'); b(a0 - 9, c + 2, RW + 18, 1, '#22303c');
  if (one) {
    for (let y = c + 3, i = 0; y < hz; y += 5, i++) for (let x = a0, j = 0; x < a1; x += 5, j++) b(x, y, 5, 5, (i + j) % 7 === 0 ? '#6fb0ac' : (i + j) % 2 ? '#3f7a7c' : '#4a8a8a'), b(x, y, 5, 1, '#5f9f9e');
    for (let x = a0 + 18; x < a1 - 14; x += 38) { const y = c + 20; for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) { const d = Math.hypot(i, j); if (d < 9.4) b(x + i, y + j, 1, 1, d > 7.4 ? '#d08a4a' : d > 6.6 ? '#7a4424' : j > -2 ? '#0f5a74' : '#0a3448'); } l(x - 5, y - 2, 11, 1, '#7fe8f0', .7); b(x + 2, y + 3, 3, 1, '#ff9a5a'); b(x - 4, y + 5, 2, 1, '#ffe08a'); } // hublots, avec des poissons
    b(a0, hz - 9, RW, 4, '#c8743a'); b(a0, hz - 9, RW, 1, '#f6bc88'); b(a0, hz - 4, RW, 2, '#4f9fb8'); for (let x = a0 + 36; x < a1; x += 38) { b(x, hz - 11, 5, 8, '#8a4a24'); b(x + 1, hz - 15, 3, 4, '#d8d0c8'); l(x + 2, hz - 14, 1, 1, '#ff5a4a'); }
  } else {
    for (let y = c + 3, i = 0; y < hz; y += 4, i++) for (let x = a0 - (i % 2) * 5; x < a1; x += 10) { const X = Math.max(a0, x), w = Math.min(a1, x + 9) - X; if (w > 0) { b(X, y, w + 1, 4, '#4a2a26'); b(X, y, w, 3, (x * 3 + i * 7) % 5 ? '#8a4a3c' : '#a05c48'); } }
    const g0 = a0 + Math.round(RW * .3), gw = Math.round(RW * .4); b(g0 - 3, c + 10, gw + 6, hz - c - 10, '#3a2620'); b(g0, c + 13, gw, hz - c - 13, '#1a1420'); for (let y = c + 13; y < c + 24; y += 3) { b(g0, y, gw, 2, '#8a94a4'); b(g0, y, gw, 1, '#c4ccd8'); } // rideau de fer à demi levé sur l'arrière-boutique
    for (let i = 0; i < gw / 9; i++) { const x = g0 + 4 + i * 9, q = ['#ff7aa8', '#ffd84a', '#7fe8a0', '#b48cff', '#ff8a5a'][i % 5]; b(x, hz - 9, 6, 6, '#6a4a34'); for (const [u, v] of [[0, -3], [3, -4], [5, -2], [2, -1]]) { b(x + u, hz - 9 + v, 2, 3, '#3f8a4a'); l(x + u, hz - 10 + v, 2, 2, q, .9); } }
    for (const [x0, w] of [[a0 + 8, RW * .22 | 0], [a1 - 8 - (RW * .22 | 0), RW * .22 | 0]]) for (const y of [c + 20, c + 34]) { if (y > hz - 6) continue; b(x0, y, w, 2, '#c89a60'); b(x0, y + 2, w, 1, '#5a3c24'); for (let x = 2, i = 0; x < w - 5; x += 7, i++) { b(x0 + x, y - 5, 5, 5, ['#d8d0c4', '#5a8aa8', '#c8743a'][(i + y) % 3]); b(x0 + x + 1, y - 9, 1, 4, '#3f8a4a'); b(x0 + x + 3, y - 8, 1, 3, '#3f8a4a'); l(x0 + x, y - 10, 2, 2, ['#ff7aa8', '#ffe08a', '#c4a4ff', '#ff9a5a'][(i * 3 + y) % 4], .9); } }
  }
  // murs latéraux épais, percés de fenêtres
  const [w0, w1, w2] = one ? ['#5a7f86', '#8fb8bc', '#38565e'] : ['#7a5444', '#b88a6c', '#4c3028']; for (const [x, d] of [[a0 - 9, 1], [a1 - 1, -1]]) { b(x, c + 3, 10, end - c, w0); b(x, c + 3, 1, end - c, w1); b(x + 9, c + 3, 1, end - c, w2); for (let y = c + 10; y < end - 16; y += 27) { b(x + 2, y, 6, 14, '#14202c'); l(x + 3, y + 1, 4, 12, one ? '#5fd0e0' : '#ffc070', .3 + .2 * L); b(x + 2, y + 6, 6, 1, w1); } }
}
const FLOOR = [ // couleurs : bord, ombre, fond, creux et reflet des cuves
  null, ['#d08a4a', '#8a4a24', '#5a2c14', '#125468', '#0a3444', '#6fd8e8'], ['#b88450', '#7a4f28', '#4a2e18', '#3f281a', '#281810', '#7a5638'],
];
function drawGround(k, e, s, a0, a1, end) { // sol de la salle
  const { hz } = R, RW = a1 - a0, b = (x, y, w, h, q) => { k.fillStyle = q; k.fillRect(Math.round(x), Math.round(y), w, h); };
  if (s.fl === 1) { for (let y = hz, i = 0; y < end; y += 6, i++) for (let x = a0, j = 0; x < a1; x += 8, j++) { b(x, y, 8, Math.min(6, end - y), (i + j) % 2 ? '#6aa0a4' : '#86bcbc'); b(x, y, 8, 1, '#a4d4d2'); } for (const x of [R.bx - 14, R.bx + CW * R.n + 9]) { b(x - 1, hz + 6, 7, end - hz - 12, '#c8743a'); b(x, hz + 7, 5, end - hz - 14, '#0f5a74'); } }
  else for (let x = a0, i = 0; x < a1; x += 9, i++) { b(x, hz, 9, end - hz, i % 3 === 1 ? '#8f6440' : i % 3 ? '#a0744c' : '#7f5838'); b(x, hz, 1, end - hz, '#5a3c26'); for (let y = hz + (i * 17) % 31; y < end; y += 31) b(x, y, 9, 1, '#5a3c26'); }
}
function roomLive(em, s, T) {
  const { a0, a1, top, hz, end } = R.room, c = top - 3, t = calm ? 2 : T, p = (x, y, w, h, q, a = 1) => { em.globalAlpha = a; em.fillStyle = q; em.fillRect(Math.round(x), Math.round(y), w, h); };
  if (s.fl === 1) {
    for (let x = a0 + 18, i = 0; x < a1 - 14; x += 38, i++) { for (let j = 0; j < 3; j++) { const u = (t * .35 + i * .3 + j * .37) % 1; p(x - 4 + j * 4 + Math.sin(t * 2 + j), c + 26 - u * 12, 1, 1, '#c4f4ff', .8 * (1 - u)); } const f = Math.sin(t * .6 + i * 2) * 5; p(x + f, c + 21 + (i % 2) * 3, 3, 1, i % 2 ? '#ff9a5a' : '#ffe08a'); }
    for (const x of [R.bx - 14, R.bx + CW * R.n + 9]) { for (let y = hz + 8; y < end - 8; y++) if ((y - (t * 26 | 0)) % 9 > -4 && ((y - (t * 26 | 0)) % 9 + 9) % 9 < 3) p(x + 1 + (y * 7) % 3, y, 2, 1, '#8ff0ff', .7); for (let y = c + 34; y < hz + 7; y++) p(x + 1 + ((y + (t * 30 | 0)) % 3), y, 2, 1, y % 2 ? '#c4f8ff' : '#5fd0e8', .55); } // rigoles et cascades
  } else {
    for (let i = 0; i < 6; i++) { const x = a0 + 14 + (a1 - a0 - 28) * i / 5, o = Math.sin(t * .9 + i) * 1.2; for (let y = c + 3; y < c + 11; y++) p(x + o * (y - c) / 11, y, 1, 1, '#2a1c18'); p(x + o - 1, c + 11, 3, 3, '#ffe0a0'); p(x + o, c + 12, 1, 1, '#ffffff'); }
    const m = Math.round((a0 + a1) / 2) - 14, on = calm || Math.sin(t * 13) + Math.sin(t * 2.1) > -1.6; p(m - 3, c + 6, 34, 14, '#140a14', .9); em.globalAlpha = on ? 1 : .35; em.fillStyle = '#ff5a9a'; for (const y of [c + 6, c + 19]) em.fillRect(m - 3, y, 34, 1); for (const x of [m - 3, m + 30]) em.fillRect(x, c + 6, 1, 14); em.fillStyle = '#ffe4f0'; kana(em, 'ハ', m + 2, c + 8, 2); kana(em, 'ナ', m + 16, c + 8, 2); // « fleur »
  } em.globalAlpha = 1;
}
function roomLights(lamp, s) { const { a0, a1, top, hz } = R.room; if (s.fl === 1) { for (let x = a0 + 18; x < a1 - 14; x += 38) lamp(x, top + 17, 34, .5, '#5fe0f0'); for (const x of [R.bx - 12, R.bx + CW * R.n + 11]) for (let y = hz + 20; y < R.H; y += 45) lamp(x, y, 34, .3, '#4fd0e8'); } else { for (let i = 0; i < 6; i++) lamp(a0 + 14 + (a1 - a0 - 28) * i / 5, top + 12, 48, .5, '#ffb860'); lamp((a0 + a1) / 2, top + 10, 60, .35, '#ff5a9a'); for (const x of [a0, a1]) lamp(x, R.H * .6, 70, .28, '#ffa050'); } }

/* ---------- Particules ---------- */
function burst(i, col, n) { const [x, y] = cellXY(i); for (let a = 0; a < n; a++) R.parts.push({ x: x + Math.random() * 14 - 7, y: y - 4 - Math.random() * 14, vx: (Math.random() - .5) * 34, vy: -14 - Math.random() * 30, l: .5 + Math.random() * .6, col, g: 40 }); }
function floatText(i, str, col) { const [x, y] = cellXY(i); if (R.floats.length > 24) R.floats.shift(); R.floats.push({ x: x - str.length * 2, y: y - 28, str, col, l: 1.1 }); }
function arc(i, j) { R.arcs.push({ i, j, l: .3 }); }
function wave(i, col) { const [x, y] = cellXY(i); R.waves.push({ x, y: y - 4, col, l: .5 }); }

/* Guirlande livrée : les ampoules s'allument le long du circuit, la guirlande s'envole vers le client, puis la fête. */
const GARL = ['#ffd23f', '#ff4fa8', '#3df5ff', '#7dff8a', '#b78bff'], clientAt = () => [Math.min(R.bx + CW * R.n + 7, R.W - 14), R.by + CH * R.n + 2]; // jamais coupé au bord d’un téléphone
function garland(path, who) {
  const pts = [], c = path.map(i => { const [x, y] = cellXY(i); return [x, y - 15]; });
  for (let k = 1; k < c.length; k++) { const [x, y] = c[k - 1], [X, Y] = c[k], n = Math.ceil(Math.hypot(X - x, Y - y)); for (let j = k > 1 ? 1 : 0; j <= n; j++) { const t = j / n; pts.push([x + (X - x) * t, y + (Y - y) * t + Math.sin(t * Math.PI) * 9]); } }
  if (pts.length) { R.garl = { pts, who, t: 0, done: false }; path.forEach(i => { wave(i, '#ffd23f'); burst(i, '#fff0a0', 14); }); }
}
function garlandStep(dt) { // renvoie les points visibles à cette image
  const g = R.garl; if (!g) return []; g.t += dt; if (g.t > (calm ? 1.8 : 3.4)) { R.garl = null; return []; }
  const n = g.pts.length, [cx, cy] = clientAt(), out = [];
  if (!calm && !g.done && g.t > 2.15) { g.done = true; for (let a = 0; a < 70; a++) { const d = Math.random() * 6.28, v = 20 + Math.random() * 45; R.parts.push({ x: cx + 3, y: cy - 14, vx: Math.cos(d) * v, vy: Math.sin(d) * v - 30, l: .5 + Math.random() * .8, col: GARL[a % 5], g: 55 }); } R.waves.push({ x: cx + 3, y: cy - 10, col: '#ff8fd0', l: .5 }); }
  g.pts.forEach(([x, y], j) => {
    if (!calm && j > g.t / .7 * n) return;
    const u = calm ? 0 : Math.max(0, Math.min(1, (g.t - 1.1 - (1 - j / n) * .35) / .7)), e = u * u * (3 - 2 * u); if (u >= 1) return;
    out.push({ x: x + (cx + 3 - x) * e, y: y + (cy - 12 - y) * e - Math.sin(e * Math.PI) * 28, j });
  });
  return out;
}
function garlandDraw(em, pts, T) {
  em.fillStyle = '#8a7aa8'; for (const p of pts) em.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
  for (const p of pts) if (p.j % 8 === 0) { const x = Math.round(p.x), y = Math.round(p.y); em.fillStyle = GARL[(p.j / 8) % 5]; em.globalAlpha = calm || Math.sin(T * 12 + p.j) > -.5 ? 1 : .55; em.fillRect(x - 1, y + 1, 3, 6); em.fillRect(x - 2, y + 2, 5, 4); em.fillStyle = '#ffffff'; em.fillRect(x - 1, y + 3, 2, 2); em.globalAlpha = 1; }
  const g = R.garl; if (!g || calm || g.t < 2.15) return; const [cx, cy] = clientAt(), a = g.t - 2.15; // des cœurs montent du client
  em.fillStyle = '#ff8fd0'; for (let k = 0; k < 5; k++) { const t = a - k * .14; if (t < 0 || t > .8) continue; const x = Math.round(cx + (k % 2 ? -1 : 1) * (2 + k * 2) + Math.sin(t * 8 + k) * 2), y = Math.round(cy - 24 - t * 28); em.globalAlpha = 1 - t / .8; for (const [q, w, l] of [[0, 0, 2], [3, 0, 2], [0, 1, 5], [1, 2, 3], [2, 3, 1]]) em.fillRect(x + q * 2 - 5, y + w * 2, l * 2, 2); } em.globalAlpha = 1;
}

// À appeler juste avant de changer d'étage : garde l'image de celui qu'on quitte.
// MOVE_T : durée d'un étage. Départ et arrivée en douceur (ease in / ease out) ; sur deux étages d'affilée,
// seuls le tout début et la toute fin ralentissent, pour ne pas marquer d'arrêt au milieu.
const MOVE_T = .575;
const moveEase = (t, i, o) => i && o ? (t < .5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2) : i ? t * t * t : o ? 1 - Math.pow(1 - t, 3) : t;
function startMove(from, easeIn = true, easeOut = true) { if (calm || !buf.out) return; const c = k => { const q = mk(R.W, R.H); q.getContext('2d').drawImage(k.canvas, 0, 0); return q; }; R.move = { from, t: 0, easeIn, easeOut, o: c(buf.out), e: c(buf.em) }; }

/* ---------- Une image ---------- */
function draw(s, drones, dt) {
  if (R.lv !== lvl(s, 'terrasse')) { R.lv = lvl(s, 'terrasse'); resize(); }
  const { W, H, gx, gy, hz } = R; R.time += dt; const T = R.time, L = Math.pow(lit(s), 1.3), // la ville se rallume d'abord timidement
    b = buf;
  const cityKey = [W, H, s.district, Math.round(L * 18), R.lv, floorCount(s)].join(), key = [cityKey, ...Object.keys(UPGRADES).map(k => Math.min(20, lvl(s, k))), droneCount(s), s.deco.length, s.rec.length, s.fl, s.sea.i].join();
  if (cityKey !== R.cityKey || !R.key) { buildCity(s, L); R.cityKey = cityKey; }
  if (key !== R.key) { drawRoof(s); R.key = key; }
  const mv = R.move; if (mv && (mv.t += dt / MOVE_T) >= 1) R.move = null; const ease = R.move ? moveEase(mv.t, mv.easeIn, mv.easeOut) : 1; City.d = R.move ? mv.from + (s.fl - mv.from) * ease : s.fl;
  wxTick(s, dt); const city = R.move || R.cityDone !== R.key + R.size || ++R.tick % QUALITY[R.ql].every === 0; R.cityDone = R.key + R.size; if (city) composeCity();
  const D = DISTRICTS[s.district % DISTRICTS.length], sum = s.grid.reduce((a, p) => a + (p ? glowOf(p) * (.5 + PLANTS[p.k].light) : 0), 0), expo = Math.min(1, Math.sqrt(4.5 / (sum + .01))), // exposition : une serre pleine n'éblouit pas
    glow = (1 + (s.frenzy > 0 ? .3 : 0)) * expo + R.flash * 2.5;

  // 1. lumières ponctuelles
  const pl = b.pl; pl.setTransform(.5, 0, 0, .5, 0, 0); /* les halos sont doux : la moitié de la résolution suffit */ pl.globalCompositeOperation = 'source-over'; pl.globalAlpha = 1; pl.fillStyle = '#000'; pl.fillRect(0, 0, W, H); pl.globalCompositeOperation = 'lighter';
  const lamp = (x, y, r, a, col) => { pl.globalAlpha = Math.max(0, Math.min(1, a)); pl.drawImage(lightSpr(col), x - r, y - r * .8, r * 2, r * 1.6); };
  for (let i = 0; i < N * N; i++) {
    const p = s.grid[i]; if (!p) continue; const P = PLANTS[p.k], [x, y] = cellXY(i), q = glowOf(p);
    lamp(x, y - 6 - 8 * p.g, (36 + P.light * 88) * (P.reach > 1 ? 1.35 : 1) * (.55 + .45 * q), q * (.42 + P.light * .75) * glow * (1 + .07 * Math.sin(T * 1.7 + i * 1.9)) + (p.q ? .18 : 0), p.q === 2 ? ['#ff8fd0', '#7ff0ff', '#a8ff9a', '#ffe07a'][(T * .8 + i) % 4 | 0] : p.q ? VARIANTS[p.q - 1][1] : P.col);
  }
  for (const d of drones) lamp(...droneXY(d), 34, .75, '#c8f6ff');
  if (s.fl && !ISO) roomLights(lamp, s); if (!ISO) { gearLights(lamp, s); machLights(lamp, s, drones); } if (WX.bolt) lamp(WX.bolt.p[0][0], WX.bolt.p[0][1], 90, WX.bolt.l * 2, '#dfe8ff');
  for (const q in BR) { const [i, j] = q.split('-'), [x, y] = cellXY(+i), [X, Y] = cellXY(+j); lamp((x + X) / 2, (y + Y) / 2 - 6, 30, .25 + .5 * BR[q] / BREED, '#ffffff'); }
  if (R.ptr) lamp(R.ptr[0], R.ptr[1], 34 + 3 * Math.min(10, lvl(s, 'main')), .4 + (lvl(s, 'main') ? .15 : 0), lvl(s, 'main') ? '#ffcf9a' : '#cfeaff');
  if (R.fly) lamp(R.fly.x, R.fly.y, 46, .8, '#ffd23f');
  const gl = garlandStep(dt), glOn = s.fl === 2 ? gl : []; for (const p of glOn) if (p.j % 16 === 0) lamp(p.x, p.y + 4, 30, .6, GARL[(p.j / 8) % 5]);
  for (const w of R.waves) lamp(w.x, w.y, 40, w.l * 1.6, w.col);
  { let n = 0; for (const g of City.glows) { const y = g.y - dropY('near'); if (y + g.h < hz * .5 || y > H || n++ > 11) continue; lamp(g.x + g.w / 2, y + g.h / 2, 42 + g.h * .5, .34 + .2 * L, g.col); } } // les enseignes teintent le toit
  if (!s.fl) for (let x = R.bx; x <= R.bx + CW * R.n; x += 25) lamp(x, ISO ? R.by - 14 : R.by - 36, 34, .1 + .08 * L, '#ffdf9e');

  // 2. nuit + lumières
  const li = b.lit, night = mix('#182a3e', mix('#486482', D.sky[2], .2), Math.min(1, L * 1.15)); li.globalCompositeOperation = 'source-over'; li.fillStyle = night; li.fillRect(0, 0, W, H);
  const hg = li.createLinearGradient(0, hz - 4, 0, hz + 55), [hr, hv, hb] = rgb(D.sky[2]); hg.addColorStop(0, `rgba(${hr},${hv},${hb},${.03 + .55 * L})`); hg.addColorStop(1, `rgba(${hr},${hv},${hb},0)`);
  li.fillStyle = hg; li.fillRect(0, hz - 4, W, 60); li.globalCompositeOperation = 'lighter'; li.imageSmoothingEnabled = true; li.drawImage(pl.canvas, 0, 0, pl.canvas.width * 2, pl.canvas.height * 2);

  // 3. matière, et pixels lumineux avec les bonnes superpositions
  const fg = b.fg, em = b.em; fg.globalCompositeOperation = 'source-over'; fg.clearRect(0, 0, W, H); fg.drawImage(b.st.canvas, 0, 0);
  em.globalCompositeOperation = 'source-over'; em.globalAlpha = 1; em.clearRect(0, 0, W, H);
  if (city) { for (const q of [b.lb, b.ln]) { q.globalAlpha = 1; q.clearRect(0, 0, W, H); } liveCity(b.lb, s, T, L); liveNear(b.ln, T); }
  em.globalCompositeOperation = 'destination-out'; em.drawImage(b.st.canvas, 0, 0); em.globalCompositeOperation = 'source-over'; em.drawImage(b.stE.canvas, 0, 0); if (!ISO) { if (s.fl) roomLive(em, s, T); gearLive(em, s, T); }
  const M = motifs(s);
  if (s.fl === 2 && (s.cli || R.garl)) { // le client patiente dans l'allée
    const [X, Y] = clientAt(), w = [['#3a4a7a', '#5a3a24'], ['#8a3a5a', '#1c1620'], ['#3f6a4a', '#c89a4a'], ['#5a4a7a', '#8a3a24'], ['#c8b090', '#2a2430']][s.cli ? s.cli.who : R.garl.who], q = (x, y, a, b2, c) => { fg.fillStyle = c; fg.fillRect(X + x, Y + y, a, b2); em.clearRect(X + x, Y + y, a, b2); }, o = calm ? 0 : Math.round(Math.sin(T * 2.2) * .6);
    q(1, -4, 2, 4, '#1c1824'); q(4, -4, 2, 4, '#1c1824'); q(0, -12 + o, 7, 9, w[0]); q(1, -18 + o, 5, 6, '#e8bfa4'); q(1, -19 + o, 5, 3, w[1]); q(2, -15 + o, 1, 1, '#1c1824'); q(4, -15 + o, 1, 1, '#1c1824'); em.fillStyle = '#ff8fd0'; for (const [x, y, a] of [[1, -26, 2], [4, -26, 2], [0, -25, 7], [1, -24, 5], [2, -23, 3], [3, -22, 1]]) em.fillRect(X + x, Y + y - Math.round(Math.abs(Math.sin(T * 2)) * 2), a, 1);
  }
  for (const { id, cells } of M.list) { if (id === 6) continue; // contour discret des combinaisons actives
    const on = s.pats.includes(id); if (!on) continue; em.fillStyle = PATTERNS[id].col; em.globalAlpha = calm ? .5 : .38 + .22 * Math.sin(T * 1.8 + id);
    if (ISO) { for (const c of cells) isoOutline(em, c, PATTERNS[id].col); continue; }
    for (const c of cells) { const x = gx + (c % N) * CW, y = gy + ((c / N) | 0) * CH, cx = c % N, has = (dx, dy) => { const a = cx + dx, e = ((c / N) | 0) + dy; return a >= 0 && a < N && cells.includes(e * N + a); }; if (!has(0, -1)) em.fillRect(x, y, CW, 1); if (!has(0, 1)) em.fillRect(x, y + CH - 1, CW, 1); if (!has(-1, 0)) em.fillRect(x, y, 1, CH); if (!has(1, 0)) em.fillRect(x + CW - 1, y, 1, CH); } } em.globalAlpha = 1;
  if (R.seed >= 0 && has(s, 'besoin') && NEEDS[R.seed] && !R.chain) { // graine exigeante choisie : les cuves vides où elle pousserait
    for (let i = 0; i < N * N; i++) { if (!isOpen(s, i) || s.grid[i]) continue; const ok = growOk(s, i, R.seed), x = gx + (i % N) * CW, y = gy + ((i / N) | 0) * CH; em.fillStyle = ok ? '#7dff8a' : '#ff5a78'; em.globalAlpha = ok ? (calm ? .8 : .55 + .35 * Math.sin(T * 4)) : .3; if (ISO) { if (ok) isoCorners(em, i, '#7dff8a', .1, 2); else isoOutline(em, i, '#ff5a78', .18); continue; } if (ok) { for (const [a, c, w, h] of [[2, 2, 7, 1], [2, 2, 1, 7], [CW - 9, 2, 7, 1], [CW - 3, 2, 1, 7], [2, CH - 4, 7, 1], [2, CH - 10, 1, 7], [CW - 9, CH - 4, 7, 1], [CW - 3, CH - 10, 1, 7]]) em.fillRect(x + a, y + c, w, h); em.fillRect(x + 14, y + 9, 2, 6); em.fillRect(x + 12, y + 11, 6, 2); } else em.fillRect(x + 12, y + 12, 6, 1); } em.globalAlpha = 1;
  }
  const stuck = (i, x, y) => { // plante qui attend sa condition : un point d'exclamation
    const o = calm ? 0 : Math.round(Math.sin(T * 3 + i) * 1), X = Math.round(x), Y = Math.round(y - 23 + o); fg.fillStyle = '#1a1016'; fg.fillRect(X - 4, Y - 2, 9, 12); em.clearRect(X - 4, Y - 2, 9, 12); em.fillStyle = '#ffb340'; em.fillRect(X - 4, Y - 2, 9, 1); em.fillRect(X - 4, Y + 9, 9, 1); em.fillRect(X - 4, Y - 2, 1, 12); em.fillRect(X + 4, Y - 2, 1, 12); em.fillStyle = '#ffe0a0'; em.fillRect(X, Y, 1, 5); em.fillRect(X, Y + 6, 1, 2); };
  const put = (sp, x, y) => { x = Math.round(x); y = Math.round(y); fg.drawImage(sp.A, x, y); em.globalCompositeOperation = 'destination-out'; em.drawImage(sp.A, x, y); em.globalCompositeOperation = 'source-over'; em.drawImage(sp.E, x, y); };

  if (R.info >= 0 && R.infoT > 0 && s.grid[R.info]) { // cases touchées par la lumière de la plante choisie
    em.fillStyle = PLANTS[s.grid[R.info].k].col; em.globalAlpha = Math.min(.8, R.infoT);
    const re = PLANTS[s.grid[R.info].k].reach;
    for (const [j, d] of NEAR[R.info]) if (d <= re && isOpen(s, j)) { if (ISO) { isoCorners(em, j, em.fillStyle); continue; } const x = gx + (j % N) * CW + 1, y = gy + ((j / N) | 0) * CH + 1; for (const [a, c] of [[0, 0], [CW - 5, 0], [0, CH - 4], [CW - 5, CH - 4]]) { em.fillRect(x + a, y + c, 3, 1); em.fillRect(x + (a ? a + 2 : 0), y + (c ? c - 2 : 0), 1, 3); } }
    em.globalAlpha = 1;
  }
  for (let i = 0; i < N * N; i++) {
    const p = s.grid[i]; if (!p) continue; const [x, y] = cellXY(i), P = PLANTS[p.k], st = stageOf(p.g), si = calm ? 2 : Math.round(2 + 1.7 * Math.sin(T * 1.1 + (i % N) * .7 + i * .13)), sw0 = p.q ? varSpr(p.k, st, si, p.q) : SPR[p.k][st][si], sw = ISO ? topSpr(p.q ? sw0 : SPR[p.k][st][2], p.k) : sw0;
    // reflet dans l'eau
    if (!ISO) { em.save(); em.beginPath(); em.rect(x - 9, y - 1, 19, 6); em.clip(); em.globalAlpha = .5 * glowOf(p); em.translate(Math.round(Math.sin(T * 2 + i)), 2 * y + 1); em.scale(1, -1); em.drawImage(sw.E, x - OX, y - OY + 14); em.restore(); em.globalAlpha = 1;
    fg.fillStyle = 'rgba(0,10,20,.5)'; fg.fillRect(x - 5, y, 11, 1); fg.fillRect(x - 3, y + 1, 7, 1); }
    if (p.v) { // glitch : l'image se déchire et vire au rose et vert
      const X = x - OX, Y = y - OY; for (let h = 0; h < PH; h += 4) { const o = calm ? (h % 8 ? 1 : -1) : Math.round(Math.sin(T * 23 + h * 5 + i) * 2.4); fg.drawImage(sw.A, 0, h, PW, 4, X + o, Y + h, PW, 4); em.globalAlpha = .35; em.drawImage(sw.E, 0, h, PW, 4, X - o, Y + h, PW, 4); em.globalAlpha = 1; }
      for (let j = 0; j < 9; j++) { const a = calm ? j : (T * 9 | 0) + j; em.fillStyle = a % 2 ? '#ff2e7e' : '#5dff8f'; em.fillRect(X + 4 + (a * 37 + i * 11) % 20, Y + 14 + (a * 53 + i * 7) % 24, 2 + a % 4, 1); }
      continue;
    }
    put(sw, x - OX, y - OY);
    if (p.q) for (let j = 0; j < 4; j++) { const u = (T * .7 + j * .25 + i * .3) % 1, a = j * 1.7 + i + Math.floor(T * .7 + j * .25 + i * .3); em.globalAlpha = Math.sin(u * 3.14); em.fillStyle = '#ffffff'; const X = Math.round(x + Math.cos(a) * 11), Y = Math.round(y - 9 + Math.sin(a) * 9); em.fillRect(X, Y, 1, 1); if (u > .3 && u < .7) { em.fillStyle = VARIANTS[p.q - 1][1]; em.fillRect(X - 1, Y, 1, 1); em.fillRect(X + 1, Y, 1, 1); em.fillRect(X, Y - 1, 1, 1); em.fillRect(X, Y + 1, 1, 1); } em.globalAlpha = 1; }
    if (p.g < 1) { const v = speedAt(s, i) * (s.frenzy > 0 ? 3 : 1); if (v > 0) countdown(fg, em, x, y + (ISO ? 8 : 3), (1 - p.g) * PLANTS[p.k].time / v, P.col); else stuck(i, x, y); }
    if (p.g >= 1 && Math.random() < dt * 1.1 && R.parts.length < 260) R.parts.push({ x: x + Math.random() * 16 - 8, y: y - 8 - Math.random() * 12, vx: (Math.random() - .5) * 4, vy: -5 - Math.random() * 6, l: 1.2 + Math.random(), col: P.col, g: 0 });
  }
  if (R.guide && !R.chain) { // guide : silhouettes des plantes à poser, cuve de la naissance, plante à retirer
    const u = calm ? .7 : .5 + .3 * Math.sin(T * 4), cor = (i, col, a) => { if (ISO) { em.globalAlpha = a; isoCorners(em, i, col, .02, 2); return; } const x = gx + (i % N) * CW, y = gy + ((i / N) | 0) * CH; em.fillStyle = col; em.globalAlpha = a; for (const [q, w, e, h] of [[1, 1, 9, 2], [1, 1, 2, 9], [CW - 11, 1, 9, 2], [CW - 4, 1, 2, 9], [1, CH - 5, 9, 2], [1, CH - 12, 2, 9], [CW - 11, CH - 5, 9, 2], [CW - 4, CH - 12, 2, 9]]) em.fillRect(x + q, y + w, e, h); };
    const M2 = R.guide.marks, num = (i, col) => { if (!M2 || !M2.has(i)) return; const t = String(M2.get(i)), c0 = cellXY(i), x = ISO ? c0[0] - 14 : gx + (i % N) * CW + 1, y = ISO ? c0[1] - 20 : gy + ((i / N) | 0) * CH, w = t.length * 8 + 2; fg.fillStyle = '#06121c'; fg.fillRect(x, y, w, 13); em.clearRect(x, y, w, 13); em.globalAlpha = 1; em.fillStyle = col; pixBig(em, t, x + 2, y + 2); }, red = R.guide.red || [], done = new Set(red); // numéros : ceux des étapes de la carte
    for (const i of red) { const [x, y] = cellXY(i); cor(i, '#ff5a78', u); em.globalAlpha = u + .2; for (let q = -4; q <= 4; q++) { em.fillRect(x + q, y - 8 + q, 2, 2); em.fillRect(x - q, y - 8 + q, 2, 2); } num(i, '#ff8aa0'); }
    for (const { i, k } of R.guide.cells) { if (done.has(i)) continue; const [x, y] = cellXY(i), sp = ISO ? topSpr(SPR[k][STAGES - 1][2], k) : SPR[k][STAGES - 1][2]; fg.globalAlpha = s.grid[i] ? .35 : .75; fg.drawImage(sp.A, x - OX, y - OY); fg.globalAlpha = 1; em.globalAlpha = u; em.drawImage(sp.A, x - OX, y - OY); cor(i, '#7dff8a', .5 + u * .6); num(i, '#b8ffc0'); }
    if ((M2 || R.guide.cells.length + (R.guide.clear >= 0)) && R.guide.spot >= 0 && !done.has(R.guide.spot)) { const i = R.guide.spot, [x, y] = cellXY(i), bad = !!s.grid[i]; cor(i, bad ? '#ff5a78' : '#ffd23f', u); em.globalAlpha = u + .2; if (bad) for (let q = -4; q <= 4; q++) { em.fillRect(x + q, y - 8 + q, 2, 2); em.fillRect(x - q, y - 8 + q, 2, 2); } else for (const [q, w, e, h] of [[-3, -14, 6, 2], [2, -12, 2, 4], [-1, -8, 3, 2], [-1, -6, 2, 2], [-1, -2, 2, 2]]) em.fillRect(x + q, y + w, e, h); }
    em.globalAlpha = 1;
  }
  if (!ISO) { machLive(fg, em, s, T, drones); labLive(em, s, T); } R.tide = Math.max(0, (R.tide || 0) - dt);
  for (const d of drones) { const q0 = droneXY(d), x = q0[0] - 11, y = q0[1] - (ISO ? 11 : 25) + Math.sin(T * 3 + d.x) * 1.5; fg.fillStyle = 'rgba(0,8,16,.4)'; if (ISO) fg.fillRect(Math.round(x + 13), Math.round(y + 16), 9, 9); else { fg.fillRect(Math.round(x + 4), Math.round(y + 36), 15, 1); fg.fillRect(Math.round(x + 7), Math.round(y + 37), 9, 1); } put((ISO ? topDrone : f => DRONE[f])(s.pause ? 2 : (T * 20 | 0) % 2), x, y); if (lvl(s, 'rotor')) { em.fillStyle = tech(s, 'rotor') ? '#7dff8a' : '#3df5ff'; for (let q = 0; q < Math.min(4, 1 + lvl(s, 'rotor')); q++) { em.globalAlpha = .9 - q * .2; for (const c of [5, 17]) em.fillRect(Math.round(x + c), Math.round(y + 9 + q), 1, 1); } em.globalAlpha = 1; } }

  // naissance en cours : une double hélice relie les parents, la jauge se remplit
  for (const q in BR) {
    const [i, j] = q.split('-').map(Number); if (!s.grid[i] || !s.grid[j]) continue; const [x, y] = cellXY(i), [X, Y] = cellXY(j), u = BR[q] / BREED, n = 22, a = PLANTS[s.grid[i].k].col, c = PLANTS[s.grid[j].k].col, dx = X - x, dy = Y - y, l = Math.hypot(dx, dy);
    for (let m = 0; m <= n; m++) { const f = m / n, o = Math.sin(f * 9 + T * 3) * 4, bx = x + dx * f, by = y - 12 + dy * f, nx = -dy / l * o, ny = dx / l * o, onn = f <= u; em.globalAlpha = onn ? 1 : .3; em.fillStyle = a; em.fillRect(Math.round(bx + nx), Math.round(by + ny), 1, 1); em.fillStyle = c; em.fillRect(Math.round(bx - nx), Math.round(by - ny), 1, 1); if (m % 4 === 2 && onn) { em.fillStyle = '#ffffff'; em.fillRect(Math.round(bx), Math.round(by), 1, 1); } }
    em.globalAlpha = 1; const at = freeSpot(s, i, j); if (at >= 0) { const [px, py] = cellXY(at), z = 1 + Math.round(u * 3); em.globalAlpha = .4 + .5 * Math.abs(Math.sin(T * 3)); em.fillStyle = '#ffffff'; em.fillRect(px - z, py - 4 - z, z * 2 + 1, 1); em.fillRect(px - z, py - 4 + z, z * 2 + 1, 1); em.fillRect(px - z, py - 4 - z, 1, z * 2 + 1); em.fillRect(px + z, py - 4 - z, 1, z * 2 + 1); em.globalAlpha = 1; }
  }
  if (s.fl === 2 && s.cli) for (const i of s.cli.c) { const p = s.grid[i]; if (!p || !s.cli.k.includes(p.k)) continue; const c1 = cellXY(i), x = ISO ? c1[0] + 7 : gx + (i % N) * CW + CW - 8, y = (ISO ? c1[1] - 22 : gy + ((i / N) | 0) * CH + 4) + (calm ? 0 : Math.round(Math.sin(T * 4 + i))); em.fillStyle = '#ff8fd0'; em.fillRect(x, y + 1, 5, 3); em.fillRect(x + 1, y, 3, 5); em.fillStyle = '#ffffff'; em.fillRect(x + 1, y + 1, 1, 1); } // plantes demandées par le client
  if (R.mark >= 0 && s.grid[R.mark]) { // croisement : la plante choisie et ses partenaires possibles
    const box = (j, col) => { if (ISO) { isoOutline(em, j, col); isoOutline(em, j, col, .09); return; } const x = gx + (j % N) * CW, y = gy + ((j / N) | 0) * CH; em.fillStyle = col; em.fillRect(x, y, CW, 1); em.fillRect(x, y + CH - 2, CW, 1); em.fillRect(x, y, 1, CH - 1); em.fillRect(x + CW - 1, y, 1, CH - 1); };
    for (const [j, d] of NEAR[R.mark]) if (d === 1 && s.grid[j] && hybridOf(s.grid[R.mark].k, s.grid[j].k) >= 0) box(j, '#ffd23f'); box(R.mark, '#ffffff');
  }
  for (const d of drones) if (d.path && d.at > 0) { // circuit tracé par un drone, plus fin que celui du joueur
    const pts = d.path.slice(0, d.at).map(cellXY).map(([x, y]) => [x, y - 8]); const q1 = droneXY(d); pts.push([q1[0], q1[1] + 4]); em.fillStyle = '#7fe9ff';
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
  R.zaps = R.zaps.filter(z => (z.l -= dt) > 0); for (const z of R.zaps) { // gros circuit : l'éclair file rallumer un immeuble
    const a = 2 - z.l; if (a < z.d) continue; const t = a - z.d; em.fillStyle = z.col; if (t < .3) { em.globalAlpha = 1 - t * 2.6; let [x, y] = [z.x0, z.y0]; const n = Math.ceil(Math.hypot(z.x - x, z.y - y)); for (let q = 0; q <= n; q++) { const w = q / n, o = Math.sin(q * .9 + z.x) * 3 * Math.sin(w * 3.14) + (Math.random() - .5) * 3; em.fillRect(Math.round(x + (z.x - x) * w + o), Math.round(y + (z.y - y) * w + o), 2, 2); } }
    em.globalAlpha = Math.min(1, z.l * .9); for (let q = 0; q < 5; q++) for (let c = 0; c < 4; c++) if (t > (q + c) * .035) { em.fillStyle = t < .3 ? '#ffffff' : (q * 3 + c * 5 + z.x | 0) % 3 ? '#ffe9b0' : z.col; em.fillRect(z.x - 6 + c * 4, z.y - 8 + q * 4, 2, 2); } } em.globalAlpha = 1;
  lootDraw(em, dt);
  if (s.fl === 2) garlandDraw(em, glOn, T);
  if (R.fly) { const f = R.fly, X = Math.round(f.x), Y = Math.round(f.y), o = Math.sin(T * 30) > 0; em.fillStyle = '#ffd23f'; em.fillRect(X - 1, Y - 1, 3, 3); em.fillStyle = '#fff'; em.fillRect(X, Y, 1, 1); em.fillStyle = '#fff4b8'; if (o) { em.fillRect(X - 4, Y - 2, 3, 1); em.fillRect(X + 2, Y - 2, 3, 1); } else { em.fillRect(X - 3, Y - 3, 2, 1); em.fillRect(X + 2, Y - 3, 2, 1); } if (Math.random() < .5) R.parts.push({ x: X, y: Y + 1, vx: 0, vy: 5, l: .8, col: '#ffd23f', g: 0 }); }

  wxGlow(em, T);

  // 6. assemblage basse résolution
  const o = b.out; o.globalCompositeOperation = 'source-over'; o.globalAlpha = 1; o.imageSmoothingEnabled = false; // ville = façades x (courant du quartier + lumière des plantes qui déborde sur les tours)
  R.pulse = Math.max(0, R.pulse - dt * .7); const pw = Math.min(1, Math.pow(L, .9) + R.pulse * .22), sp = b.sp, ci = b.city, dim = mix(mix('#1f2c49', '#8fa6d8', WX.v.lune * .45), '#ffffff', pw), cxp = R.bx + CW * R.n / 2, cyp = R.by + CH * R.n / 2;
  const cn = b.cn; if (city) {
  sp.globalCompositeOperation = 'source-over'; sp.globalAlpha = 1; sp.fillStyle = dim; sp.fillRect(0, 0, W, H); sp.globalCompositeOperation = 'lighter'; sp.imageSmoothingEnabled = true;
  for (const [z, a] of [[1.7, .75], [3, .6]]) { sp.globalAlpha = a; sp.drawImage(pl.canvas, cxp - cxp * z, cyp - cyp * z * 1.15, W * z, H * z * 1.15); }
  ci.globalCompositeOperation = 'copy'; ci.drawImage(b.bg.canvas, 0, 0); ci.globalCompositeOperation = 'multiply'; ci.drawImage(sp.canvas, 0, 0); ci.globalCompositeOperation = 'lighter'; ci.drawImage(b.bgE.canvas, 0, 0); beams(ci, T, L); ci.globalCompositeOperation = 'source-over'; ci.drawImage(b.lb.canvas, 0, 0);
  cn.globalCompositeOperation = 'copy'; cn.drawImage(b.nr.canvas, 0, 0); cn.globalCompositeOperation = 'multiply'; cn.drawImage(sp.canvas, 0, 0); cn.globalCompositeOperation = 'destination-in'; cn.drawImage(b.nr.canvas, 0, 0); cn.globalCompositeOperation = 'lighter'; cn.drawImage(b.nrE.canvas, 0, 0); cn.globalCompositeOperation = 'source-over'; cn.drawImage(b.ln.canvas, 0, 0);
  }
  o.clearRect(0, 0, W, H); o.drawImage(fg.canvas, 0, 0); steam(o, T); o.drawImage(em.canvas, 0, 0);
  if (!calm) { o.fillStyle = '#a9dcf0'; for (let i = 0; i < W * H / 1000; i++) { const z = i % 7 === 0 ? 4 : i % 3, v = 110 + z * 60, x = (i * 73.7 + T * -14 * (z + 1) + City.cx * (.7 - z * .5)) % W, y = (i * 41.3 + T * v) % H; if (s.fl && (x + W) % W > R.room.a0 - 9 && (x + W) % W < R.room.a1 + 9 && y < H * .92) continue; o.globalAlpha = z === 4 ? .13 : .07 + z * .05; o.fillRect(Math.round((x + W) % W), Math.round(y), 1, 3 + z * 3); } o.globalAlpha = 1; }
  wxFront(o, T); seasonFront(o, s, T); foreground(o);
  R.floats = R.floats.filter(f => (f.l -= dt) > 0); for (const f of R.floats) { f.y -= dt * 11; o.globalAlpha = Math.min(1, f.l * 2.5); const x = Math.round(Math.max(1, Math.min(W - f.str.length * 4, f.x))), y = Math.round(f.y); pixText(o, f.str, x, y + 1, '#04101c'); pixText(o, f.str, x + 1, y, '#04101c'); pixText(o, f.str, x, y, f.col); } o.globalAlpha = 1;

  // Ascenseur : l'ancien étage et le nouveau défilent ensemble, un écran plus loin, pendant que la ville glisse derrière.
  let oc = o.canvas, ec = em.canvas; if (R.move) { const dir = Math.sign(s.fl - mv.from), up = Math.round(H * ease); for (const [k2, a, z] of [[b.mvO, mv.o, oc], [b.mvE, mv.e, ec]]) { k2.globalCompositeOperation = 'source-over'; k2.clearRect(0, 0, W, H); k2.drawImage(a, 0, -dir * up); k2.drawImage(z, 0, dir * (H - up)); } oc = b.mvO.canvas; ec = b.mvE.canvas; }

  // 7. agrandissement net, puis halos doux par-dessus
  const w = W * R.q, h = H * R.q; vk.globalCompositeOperation = 'source-over'; vk.globalAlpha = 1; // profondeur de champ : lointain flou, tours proches légèrement adoucies, serre parfaitement nette
  const bd = b.bd; if (city) bd.globalCompositeOperation = 'copy'; bd.imageSmoothingEnabled = true; bd.imageSmoothingQuality = 'medium'; if (city) bd.drawImage(b.city.canvas, 0, 0, bd.canvas.width, bd.canvas.height);
  vk.imageSmoothingEnabled = true; vk.imageSmoothingQuality = 'low';   vk.drawImage(bd.canvas, 0, 0, w, h); vk.imageSmoothingEnabled = false; vk.drawImage(b.cn.canvas, 0, 0, w, h);
  vk.fillStyle = 'rgba(0,0,0,.45)'; vk.fillRect(0, 0, w, h); // voile sombre sur la ville seule : la serre, dessinée ensuite, s'en détache
  vk.imageSmoothingEnabled = false; vk.drawImage(oc, 0, 0, w, h);
  const fa = b.far; if (city) { fa.globalCompositeOperation = 'copy'; fa.drawImage(b.bgE.canvas, 0, 0); fa.globalCompositeOperation = 'source-over'; for (const q of [b.lb, b.nrE, b.ln]) fa.drawImage(q.canvas, 0, 0); fa.globalCompositeOperation = 'destination-out'; fa.drawImage(R.move ? oc : b.st.canvas, 0, 0); } // la ville cachée par le toit ne brille pas
  let src = ec; for (const n of ['b1', 'b2', 'b3']) { const c = b[n]; c.globalCompositeOperation = 'copy'; c.imageSmoothingEnabled = true; c.drawImage(src, 0, 0, c.canvas.width, c.canvas.height); if (n === 'b1') { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .6; c.drawImage(fa.canvas, 0, 0, c.canvas.width, c.canvas.height); c.globalAlpha = 1; } src = c.canvas; }
  vk.imageSmoothingEnabled = true; vk.imageSmoothingQuality = 'low'; vk.globalCompositeOperation = 'lighter';
  for (const [n, a, d] of [['b1', .22, 2], ['b2', .42, 4], ['b3', .8, 8]]) { vk.globalAlpha = Math.min(1, a * glow); const c = b[n].canvas; vk.drawImage(c, 0, 0, c.width * d * R.q, c.height * d * R.q); }
  vk.globalAlpha = .2 * glow * ease; vk.drawImage(pl.canvas, 0, 0, pl.canvas.width * 2 * R.q, pl.canvas.height * 2 * R.q);
  vk.globalAlpha = 1; vk.globalCompositeOperation = 'source-over';
  if (R.flash > 0) { vk.fillStyle = `rgba(235,255,250,${Math.min(1, R.flash)})`; vk.fillRect(0, 0, view.width, view.height); }
  if (R.dark > 0) { vk.fillStyle = `rgba(2,8,14,${Math.min(1, R.dark)})`; vk.fillRect(0, 0, view.width, view.height); }
  R.infoT = Math.max(0, R.infoT - dt);
  R.flash = Math.max(0, R.flash - dt * .45); // l'éclair s'éteint en moins d'une seconde
}
