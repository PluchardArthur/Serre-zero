// La ville en fausse 3D. Chaque plan a une profondeur p : 0 = le toit (immobile), 1 = le ciel (suit la caméra).
// Les tours moyennes et proches sont des boîtes : une façade avant, une façade latérale projetée colonne par colonne
// vers le point de fuite, et un toit visible quand on les regarde d'en haut.
// buildCity peint les textures ; composeCity les assemble quand la caméra bouge ; liveCity anime le reste.
const KANA = { // 5x5, une ligne par groupe de 5
  'ラ': '0111000000111110000100110', 'ー': '0010000100001000010000100', 'メ': '0000101010001000101010000', 'ン': '1000101001000010001011100',
  'ゼ': '0101111110010100100000111', 'ロ': '1111110001100011000111111', 'ホ': '0010011111001001010110101', 'テ': '0111000000111110010001000', 'ル': '0101001010010100101110010',
  'ヒ': '1000010011111001000001111', 'カ': '0010011111010010100110011', 'リ': '1001010010100100001000100', 'ハ': '0000001010010101000110001', 'ナ': '0010011111001000010001000',
  'ネ': '0010011111000100111010101', 'オ': '0001011111001100101010010', 'サ': '0101011111010100001000100', 'ケ': '0100001111100100001000100', 'デ': '0110100000111110010001000', 'キ': '0010011111001001111100100',
  'ミ': '1111000000011100000011111', 'イ': '0001000100011001010000100', 'ト': '0100001000011100100001000', 'ョ': '0000001110000100111001110',
};
const WORDS = ['ラーメン', 'ゼロ', 'ホテル', 'ヒカリ', 'ハナ', 'ネオン', 'サケ', 'デンキ', 'ミライ', 'トーキョー'];
const City = { mx: 0, my: 0, cx: 0, cy: 0, tilt: null, mouse: null, g0: null, far: [], mid: [], near: [], screens: [], shaky: [], glows: [], last: '' };
const PAD = 7, UP = 26; // marge des textures pour les enseignes qui dépassent et les antennes
const AMPX = 12, AMPY = 6;

function kana(k, ch, x, y, z) { const g = KANA[ch]; for (let i = 0; i < 25; i++) if (g[i] === '1') k.fillRect(x + (i % 5) * z, y + (i / 5 | 0) * z, z, z); }
function paintSign(k, s) { // tubes et lettres, sans le panneau
  k.fillStyle = s.col;
  if (s.frame) { k.fillRect(s.x, s.y, s.w, 1); k.fillRect(s.x, s.y + s.h - 1, s.w, 1); k.fillRect(s.x, s.y, 1, s.h); k.fillRect(s.x + s.w - 1, s.y, 1, s.h); }
  k.fillStyle = s.ink;
  [...s.word].forEach((c, i) => s.hor ? kana(k, c, s.x + 2 + i * 6 * s.z, s.y + 2, s.z) : kana(k, c, s.x + 2, s.y + 2 + i * 6 * s.z, s.z));
}


// Peint une façade. dark assombrit les côtés ; free autorise les écrans géants. Renvoie { A, E, screens, shaky, signs }.
function paintFace(seed, D, L, z, w, h, o) {
  // trois tirages indépendants de L : quand le courant monte, les mêmes tours s'allument, rien ne bouge
  let r = rng(seed); const rw = rng(seed + 1), rs = rng(seed + 2);
  const s = new Spr(w + PAD * 2, h + UP, true), k = s.a, e = s.e, pick = a => a[r() * a.length | 0], on = .015 + .985 * L, NEON = D.neon;
  const X = PAD, T = UP, B = UP + h, c = o.base, out = { ...s, A: s.A, E: s.E, screens: [], shaky: [], signs: [] };
  const hot = mix(D.sky[1], D.sky[2], .4 + .5 * L), hi = mix(c, D.sky[2], .2 + .14 * L), lo = mix(c, '#000000', .32);
  const solid = (x, y, a, b, col) => { k.fillStyle = col; k.fillRect(x, y, a, b); e.fillStyle = '#000'; e.fillRect(x, y, a, b); };
  solid(X, T, w, h, c);
  // la lueur de la rue remonte sur le bas des tours, le haut se perd dans la nuit
  const g = k.createLinearGradient(0, T, 0, B), q = rgb(hot).join(); g.addColorStop(0, `rgba(${q},0)`); g.addColorStop(1, `rgba(${q},${[.4, .34, .26][z]})`); k.fillStyle = g; k.fillRect(X, T, w, h);
  if (!o.side) { k.fillStyle = lo; k.fillRect(X + w - Math.ceil(w * .14), T, Math.ceil(w * .14), h); k.fillStyle = hi; k.fillRect(X, T, 1, h); k.fillRect(X, T, w, 1); }
  if (!o.side) { // sommet
    const t = r(), a = X + (w >> 1);
    if (t < .4) { const n = 7 + (r() * 14 | 0); solid(a, T - n, 1, n, c); solid(a - 2, T - (n >> 1), 5, 1, c); solid(a - 1, T - 3, 3, 3, lo); if (L > .1) { e.fillStyle = '#ff3b4e'; e.fillRect(a, T - n - 1, 1, 1); } }
    else if (t < .65) for (let i = 1; i < 4; i++) { const m = i * Math.max(2, w >> 3); if (w - 2 * m > 2) { solid(X + m, T - i * 5, w - 2 * m, 5, c); k.fillStyle = hi; k.fillRect(X + m, T - i * 5, w - 2 * m, 1); } }
    else if (w > 10) { solid(X + 3, T - 5, 7, 5, lo); k.fillStyle = hi; k.fillRect(X + 3, T - 5, 7, 1); solid(X + w - 6, T - 3, 4, 3, lo); }
    if (z && r() < .5) { e.fillStyle = pick(NEON); e.globalAlpha = r() < on ? .9 : .12; e.fillRect(X, T, w, 1); if (r() < .5) e.fillRect(X + w - 1, T, 1, Math.min(h, 20 + r() * 60 | 0)); e.globalAlpha = 1; }
  }
  // fenêtres : points, bandes ou balcons
  const style = r(), wc = pick(D.win), sy = [3, 4, 5][z], sx = [2, 3, 4][z], ww = z === 2 ? 2 : 1, den = (.012 + .73 * L) * (o.side ? .8 : 1) * (z ? 1 : .55);
  for (let y = T + 3, f = 0; y < B; y += sy, f++) {
    if (z && style > .72) { k.fillStyle = f % 2 ? lo : hi; k.fillRect(X + 1, y + sy - 1, w - 2, 1); }
    const band = style < .25 && rw() < .4;
    for (let x = X + 2; x < X + w - 2; x += band ? 1 : sx) {
      const v = rw(), n = rw(), at = a => a[n * 9973 % a.length | 0], wh = z ? 2 : 1, wd = band ? 1 : ww;
      if (v < den * (band ? 1.4 : 1)) { const col = n > .88 ? at(NEON) : n > .8 ? at(D.win) : wc; k.fillStyle = mix(c, col, [.3, .45, .5][z]); k.fillRect(x, y, wd, wh); if (n > .6) { e.globalAlpha = [.2, .38, .55][z]; e.fillStyle = col; e.fillRect(x, y, wd, wh); e.globalAlpha = 1; } }
      else { k.fillStyle = lo; k.fillRect(x, y, wd, wh); }
    }
    if (z === 2 && rw() < .16) { const x = X + 2 + rw() * Math.max(1, w - 8) | 0; k.fillStyle = hi; k.fillRect(x, y + 3, 4, 1); k.fillStyle = lo; k.fillRect(x, y + 4, 4, 2); }
  }
  // végétation : jardins de toit, arbres, lierre et lianes. Elle gagne du terrain quand le quartier se rallume.
  const rv = rng(seed + 3), lush = .45 + .55 * L, GR = ['#1d6b3c', '#2f9a4e', '#7ed36a'].map(q => mix(mix(c, q, [.45, .62, .78][z]), hot, [.3, .14, .04][z])), leaf = (x, y, n = 1, m = 1, q = 1) => { if (y < B) solid(Math.round(x), Math.round(y), n, m, GR[q]); };
  const bloom = (x, y, v) => { if (z && v < .5 * L + .05) { e.globalAlpha = z === 2 ? .9 : .5; e.fillStyle = NEON[v * 97 % NEON.length | 0]; e.fillRect(Math.round(x), Math.round(y), 1, 1); e.globalAlpha = 1; } };
  if (!o.side) {
    const dense = rv(), ph = rv() * 9; for (let x = 0; x < w; x++) { const v = rv(), n = Math.round((1 + Math.sin(x * .8 + ph) * 1.3 + v * 2) * (z ? 1 : .6)); if (dense < .8 && n > 0) { leaf(X + x, T - n, 1, n + 1, v > .6 ? 2 : 1); leaf(X + x, T + 1, 1, 1 + (v * 3 | 0), 0); } }
    for (let i = 0, n = z ? 1 + (rv() * 2 | 0) : 0; i < n; i++) { const x = X + 3 + rv() * Math.max(1, w - 6), h = (z === 2 ? 5 : 3) + rv() * 4 | 0, q = z === 2 ? 4 : 2, yes = rv() < .3 + .7 * L; if (yes) { solid(Math.round(x), T - h, 1, h, mix(c, '#7a5038', .5)); for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++) if (a * a + b * b * 1.6 <= q * q + 1) leaf(x + a, T - h - q + 1 + b, 1, 1, a + b < -1 ? 2 : a + b > 2 ? 0 : 1); } }
  }
  if (z) {
    for (let i = 0, n = Math.round(w * h / (z === 2 ? 420 : 520)) + 2; i < n; i++) { // lianes qui pendent des corniches
      const x0 = X + rv() * w, y0 = i < 3 && !o.side ? T : T + rv() * h * .9, len = (6 + rv() * (z === 2 ? 44 : 24)) * lush, sw = rv() * 9, on2 = rv() < lush; if (on2) leaf(x0 - 2, y0, 5, 2, 1);
      for (let y = 0; y < len; y++) { const v = rv(); if (!on2) continue; const x = x0 + Math.sin(y * .16 + sw) * 1.6; leaf(x, y0 + y, 1, 1, v > .5 ? 1 : 0); if (v > .55) leaf(x + (v > .78 ? 1 : -1), y0 + y, 1, 1, v > .9 ? 2 : 1); if (v < .05) bloom(x, y0 + y, v * 20); }
    }
    for (const sd of [0, 1]) { const n = rv() * h * .7, from = rv() * h, wd = (z === 2 ? 5 : 3) * lush; for (let y = 0; y < n; y++) { const v = rv(), q = Math.round((wd * Math.sin(Math.PI * y / n) + v * 2) * (.6 + .4 * Math.sin(y * .3))); for (let j = 0; j < q; j++) leaf(sd ? X + w - 1 - j : X + j, T + from + y, 1, 1, (j * 3 + y * 5) % 7 < 2 ? 2 : (j + y) % 3 ? 1 : 0); if (v < .04) bloom(sd ? X + w - 2 : X + 1, T + from + y, v * 25); } } // lierre d'angle
    for (let i = 0; i < h / 26; i++) { const x = X + 1 + rv() * Math.max(1, w - 9), y0 = T + 10 + rv() * h, yes = rv() < lush; for (let j = 0; j < 7; j++) { const v = rv(); if (yes) { leaf(x + j, y0 - (v * 3 | 0), 1, 3, v > .6 ? 2 : 1); if (v > .5) leaf(x + j, y0 + 2, 1, v * 6 | 0, 0); } } } // jardinières
  }
  const halo = (x, y, rad, col, a) => { k.save(); k.beginPath(); k.rect(X, T, w, h); k.clip(); k.globalCompositeOperation = 'lighter'; k.globalAlpha = a; k.drawImage(lightSpr(col), x - rad, y - rad, rad * 2, rad * 2); k.restore(); };
  const sign = (x, y, word, hor, big) => {
    const m = big ? 2 : 1, n = [...word].length, sw = hor ? n * 6 * m + 3 : 5 * m + 4, sh = hor ? 5 * m + 4 : n * 6 * m + 3, col = pick(NEON), lit = r() < on, full = r() < .3, frame = r() < .6, shy = r() < .16, ph = r() * 40;
    if (o.side) x = Math.max(X, Math.min(X + w - sw, x));
    k.fillStyle = 'rgba(0,0,8,.4)'; k.fillRect(Math.max(X, x + 2), y + 2, Math.min(sw, X + w - x - 2), sh); // ombre portée : l'enseigne est en avant du mur
    solid(x, y, sw, sh, mix(c, '#000000', .55));
    const v = { x, y, w: sw, h: sh, z: m, word, hor, frame, col, ink: mix(col, '#ffffff', .45) };
    if (!lit) { const d = mix(c, col, .22); paintSign(k, { ...v, col: d, ink: d }); return; }
    if (full) { e.fillStyle = mix(col, '#000000', z === 2 ? .12 : .3); e.fillRect(x, y, sw, sh); v.ink = mix(c, '#000000', .5); v.frame = false; }
    if (z < 2) e.globalAlpha = z ? .8 : .45;
    if (o.free && !full && shy) out.shaky.push({ ...v, ph }); else paintSign(e, v);
    e.globalAlpha = 1; halo(x + sw / 2, y + sh / 2, Math.max(sw, sh) * (z === 2 ? 1.25 : .9), col, z === 2 ? .3 : .18);
    k.fillStyle = mix(c, '#000000', .6); k.fillRect(x, y, sw, sh); // le panneau reste sombre sous les lettres
    out.signs.push({ x, y, w: sw, h: sh, col });
  };
  r = rs;
  let y = T + (o.first || 6) + r() * 8;
  if (!z) { if (r() < .3 && w > 9) sign(X + 2, y | 0, pick(WORDS.filter(v => v.length < 4)), false, false); return out; }
  while (y < B - 8) {
    const v = r(), word = pick(WORDS), n = [...word].length, left = r() < .5;
    if (o.free && v < .22 && w > 20) { // écran géant, avec son cadre
      const sw = Math.min(w - 4, 34), sh = 20 + (r() * 10 | 0), x = X + 2 + (r() * (w - 3 - sw) | 0); solid(x - 1, (y | 0) - 1, sw + 2, sh + 2, '#05070d');
      const go = r() < on * 1.1, col = pick(NEON), col2 = pick(NEON), kind = r() * 4 | 0, ph = r() * 9;
      if (go) { const v = { x, y: y | 0, w: sw, h: sh, col, col2, kind, ph }; out.screens.push(v); out.signs.push(v); halo(x + sw / 2, y + sh / 2, 34, col, .3); }
      else { k.fillStyle = mix(c, '#05070d', .45); k.fillRect(x, y | 0, sw, sh); k.fillStyle = hi; k.fillRect(x - 1, (y | 0) - 1, sw + 2, 1); k.fillStyle = lo; for (let j = 2; j < sh; j += 3) k.fillRect(x, (y | 0) + j, sw, 1); k.fillStyle = mix(c, wc, .22); kana(k, 'ゼ', x + (sw >> 1) - 5, (y | 0) + (sh >> 1) - 5, 2); e.fillStyle = '#ff3b4e'; e.fillRect(x + sw - 3, (y | 0) + sh - 3, 1, 1); } // en veille
      y += sh + 6;
    } else if (v < .34 && n * 6 + 5 < w) { sign(X + (w - n * 6 - 3 >> 1), y | 0, word, true, false); y += 13; }
    else if (z === 2 && v < .6 && w > 20) { sign(left ? X + 2 : X + w - 15, y | 0, word, false, true); y += n * 12 + 7; }
    else if (v < .9) { const p = z === 2 ? 4 : 2; sign(left ? X - p : X + w - 9 + p, y | 0, word, false, false); y += n * 6 + 6; }
    else y += 12;
    if (z === 1 || o.side) y += 8 + r() * 26;
  }
  return out;
}

function buildCity(s, L) {
  const D = DISTRICTS[s.district % DISTRICTS.length], { W, H, hz } = R, r = rng(23 + s.district * 97), M = AMPX + 3;
  City.D = D; City.hot = mix(D.sky[1], D.sky[2], .4 + .5 * L); City.vx = W / 2; City.vy = Math.round(hz * .66); City.last = ''; City.M = M;
  const { vx, vy, hot } = City;
  // ciel et lune : une seule toile, un peu plus grande que l'écran
  const sky = City.sky = mk(W + M * 2, H + M), k = sky.getContext('2d');
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], bands = 16;
  const cols = Array.from({ length: bands + 2 }, (_, i) => { const t = Math.min(1, i / bands); return t < .5 ? mix(D.sky[0], D.sky[1], t / .5) : mix(D.sky[1], hot, (t - .5) / .5); });
  for (let y = 0; y < sky.height; y++) { const v = Math.min(1, Math.pow(y / (hz * 1.05), 1.15)) * bands, f = v | 0; k.fillStyle = cols[f]; k.fillRect(0, y, sky.width, 1); k.fillStyle = cols[f + 1]; for (let x = 0; x < sky.width; x++) if ((v - f) * 16 > B4[(y % 4) * 4 + x % 4]) k.fillRect(x, y, 1, 1); }
  for (let i = 0; i < W / 4; i++) { k.globalAlpha = .2 + r() * .5; k.fillStyle = '#fff'; k.fillRect(r() * sky.width | 0, r() * hz * .4 | 0, 1, 1); } k.globalAlpha = 1;
  const mr = Math.round(Math.min(44, hz * .36)), mx = Math.round(vx + M + W * .05), my = Math.round(hz * .44);
  for (let y = -mr; y <= mr; y++) for (let x = -mr; x <= mr; x++) if (x * x + y * y <= mr * mr) { const t = (y + mr) / (2 * mr); if (t > .55 && (y + 99) % 5 === 0) continue; k.fillStyle = mix(mix('#ffffff', D.sky[2], .25), D.sky[2], Math.round(t * 6) / 6); k.fillRect(mx + x, my + y, 1, 1); }
  // brume par plan : plus c'est loin, plus la tour prend la couleur de l'air
  const fogOn = (c, a, b) => { const x = c.getContext('2d'), q = rgb(hot).join(), g = x.createLinearGradient(0, 0, 0, hz * 1.15); g.addColorStop(0, `rgba(${q},${a * .3})`); g.addColorStop(1, `rgba(${q},${b})`); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over'; };
  const edge = x => Math.min(1, Math.abs(x - vx) / (W / 2)); // 0 au centre, 1 au bord : les tours forment un canyon
  // deux plans lointains, à plat
  City.far = [[.92, .72, 7, 7, .25], [.8, .52, 10, 9, .08]].map(([p, air, w0, w1, tint], n) => {
    const A = mk(W + M * 2, H + M), E = mk(W + M * 2, H + M), a = A.getContext('2d'), e = E.getContext('2d');
    for (let x = -4; x < A.width;) { const w = w0 + r() * w1 | 0, q = edge(x + w / 2 - M), top = Math.round(vy - hz * ((n ? .16 : .1) + q * (n ? .4 : .28) + r() * .3)); const f = paintFace(r() * 1e9 | 0, D, L, 0, w, H + M - top, { base: mix(D.bld[0], D.sky[1], tint + r() * .15) }); a.drawImage(f.A, x - PAD, top - UP); e.globalAlpha = n ? .7 : .35; e.drawImage(f.E, x - PAD, top - UP); e.globalAlpha = 1; x += w + (r() * 4 | 0); }
    fogOn(A, air * .6, air + .15); return { p, A, E };
  });
  // boîtes en 3D
  const box = (z, x, w, top, o) => {
    const base = mix(D.bld[z], '#000000', r() * .18), F = paintFace(r() * 1e9 | 0, D, L, z, w, H + AMPY + 2 - top, { base, free: z === 2, first: Math.max(6, 8 - top) });
    const right = x + w / 2 < vx, SH = Math.ceil((H + AMPY - vy) / o.s + vy - top) + 6, S = paintFace(r() * 1e9 | 0, D, L, z, o.dep, SH, { base: mix(base, '#000000', .3), side: true, first: Math.max(6, 8 - top) });
    if (o.air) { fogOn(F.A, o.air * .5, o.air); fogOn(S.A, o.air * .7, o.air * 1.3); }
    for (const q of [F, S]) { q.A = Spr.bake(q.A); q.E = Spr.bake(q.E); }
    return { x, w, top, F, S, SH, right, ...o, cap: mix(base, D.sky[2], .26) };
  };
  City.mid = [];
  for (let x = -M; x < W + M;) { const w = 14 + r() * 12 | 0, q = edge(x + w / 2); City.mid.push(box(1, x, w, Math.round(vy - hz * (-.12 + q * .62 + r() * .3)), { p: .52, pb: .7, s: .74, dep: 20, air: .24 })); x += w + 4 + (r() * 10 | 0); }
  City.near = []; const [x0, x1] = roofX();
  const side = (a, b) => { const room = b - a; if (room < 9) return; if (room < 48) { City.near.push(box(2, a, room, Math.round(hz * (-.12 + r() * .3)), { p: .2, pb: .46, s: .6, dep: 34 })); return; }
    for (let x = a; x < b;) { const w = Math.min(b - x, 24 + (r() * 16 | 0)); if (w < 10) break; const low = room > 90 && r() < .34; City.near.push(box(2, x, w, Math.round(low ? hz + 4 + r() * (H - hz) * .4 : hz * (-.15 + r() * .5)), { p: .2, pb: .46, s: .6, dep: 34 })); x += w + 7 + (r() * 12 | 0); } };
  const nx = Math.max(x0 - 7, Math.round(W * .15)); // écran étroit : elles passent derrière le toit et la verrière
  side(nx < 56 ? -4 : -14, nx); side(W - nx, nx < 56 ? W + 4 : W + 14);
  // voie du train
  City.rail = Math.round(hz - 17);
  // câbles et lanternes, juste derrière la serre
  const cab = City.cab = new Spr(W + M * 2, hz + 10);
  for (const [ay, by, sag, li] of [[.34, .22, 12, 1], [.12, .3, 9, 0]]) for (let x = 0; x < cab.w; x++) {
    const t = (x - x0 + 9 - M) / (x1 - x0 + 17), y = Math.round(hz * (ay + (by - ay) * t) + sag * 4 * t * (1 - t)); if (t < -.02 || t > 1.02) continue; cab.a.fillStyle = '#05070d'; cab.a.fillRect(x, y, 1, 1);
    { const v = (x * 37 % 23) / 23, n = v > .45 ? Math.round((v - .4) * (li ? 12 : 18)) : 0; for (let j = 1; j <= n; j++) { cab.a.fillStyle = mix(D.bld[2], j % 3 ? '#2f8a48' : '#66c05a', .35 + .35 * L); cab.a.fillRect(x + (j % 4 === 3 ? 1 : 0), y + j, 1, 1); } }
    if (li && x % 13 === 0) { if ((x * 7 % 11) / 11 < L * 3) { cab.g(x - 1, y + 2, '#ff4a3d', 3, 3); cab.g(x, y + 3, '#ffd08a'); } else cab.p(x - 1, y + 2, '#5a1f22', 3, 3); cab.a.fillStyle = '#05070d'; cab.a.fillRect(x - 1, y + 1, 3, 1); cab.a.fillRect(x - 1, y + 5, 3, 1); }
  }
  // tout premier plan, flou et presque noir : gros câbles et tuyaux au bord de l'écran
  const f0 = mk(W + M * 4, H + M), f = f0.getContext('2d'); f.fillStyle = mix(D.bld[2], '#000000', .55);
  for (const [a, b, sag, th] of [[-4, 16, 9, 3], [9, -8, 14, 2]]) for (let x = 0; x < f0.width; x++) { const t = x / f0.width; f.fillRect(x, Math.round(a + (b - a) * t + sag * 4 * t * (1 - t)) - 3, 1, th); }
  for (const x of [M * 2 - 5, W + M * 2 + 1]) { f.fillRect(x, 0, 4, f0.height); for (let y = 20 + r() * 30; y < f0.height; y += 46) f.fillRect(x - 1, y | 0, 6, 3); }
  const hf = mk(f0.width >> 1, f0.height >> 1), h2 = hf.getContext('2d'); h2.imageSmoothingEnabled = true; h2.drawImage(f0, 0, 0, hf.width, hf.height); City.front = hf;
  // lueurs des enseignes proches sur le toit
  City.glows = []; for (const b of City.near) for (const g of b.F.signs) { const q = { x: b.x + g.x - PAD, y: b.top + g.y - UP, w: g.w, h: g.h, col: g.col }; if (q.y + q.h > hz * .5 && q.x + q.w > x0 - 45 && q.x < x1 + 45 && City.glows.length < 12) City.glows.push(q); }
}

/* ---------- Caméra : inclinaison du téléphone, souris, sinon lente dérive ---------- */
function moveCam(T, dt) {
  if (calm) return;
  const c = v => Math.max(-1, Math.min(1, v)), a = City.tilt || City.mouse;
  const tx = c(Math.sin(T * .21) * (a ? .25 : .8) + (a ? a[0] : 0)), ty = c(Math.sin(T * .13 + 1) * (a ? .2 : .6) + (a ? a[1] : 0)), q = 1 - Math.exp(-dt * 3.2);
  City.mx += (tx - City.mx) * q; City.my += (ty - City.my) * q;
  City.cx = City.mx * AMPX; City.cy = City.my * AMPY;
}
addEventListener('deviceorientation', e => {
  if (e.gamma == null || e.beta == null) return; const [g, b] = innerWidth > innerHeight ? [e.beta, -e.gamma] : [e.gamma, e.beta];
  if (!City.g0) City.g0 = [g, b]; if (Math.abs(g - City.g0[0]) > 60) City.g0 = [g, b];
  City.g0[0] += (g - City.g0[0]) * .004; City.g0[1] += (b - City.g0[1]) * .004; // la position de repos s'adapte à la main
  City.tilt = [-(g - City.g0[0]) / 16, -(b - City.g0[1]) / 18];
});
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') City.mouse = [-(e.clientX / innerWidth * 2 - 1) * .9, -(e.clientY / innerHeight * 2 - 1) * .8]; });

function drawBoxes(k, e, list) {
  const { vx, vy, cx, cy } = City;
  for (const b of list) { // côtés d'abord : ils sont derrière toutes les façades du même plan
    const X = b.right ? b.x + b.w : b.x, xf = Math.round(X + cx * b.p), xb = Math.round(vx + (X - vx) * b.s + cx * b.pb), n = b.right ? xb - xf : xf - xb, K = 1 / b.s - 1;
    const at = t => { const q = 1 - t * (1 - b.s), u = (1 / q - 1) / K; return [q, u, cy * (b.p + (b.pb - b.p) * t)]; };
    if (n > 0) for (let i = 0; i < n; i++) {
      const [q, u, oy] = at((i + .5) / n), x = b.right ? xf + i : xf - 1 - i, sx = PAD + Math.min(b.dep - 1, u * b.dep | 0), y = vy + (b.top - vy) * q + oy, h = b.SH * q;
      k.drawImage(b.S.A, sx, UP, 1, b.SH, x, Math.round(y), 1, Math.ceil(h)); e.drawImage(b.S.E, sx, UP, 1, b.SH, x, Math.round(y), 1, Math.ceil(h));
    }
    // dessus du toit, vu d'en haut
    const yf = b.top + cy * b.p, [q, , oy] = at(1), yb = vy + (b.top - vy) * q + oy;
    if (yb < yf - 1) for (let y = Math.round(yb); y < yf; y++) { const t = (yf - y) / (yf - yb), l = b.x + cx * b.p, L = vx + (b.x - vx) * b.s + cx * b.pb, g = b.x + b.w + cx * b.p, G = vx + (b.x + b.w - vx) * b.s + cx * b.pb, a = Math.round(l + (L - l) * t), z = Math.round(g + (G - g) * t); k.fillStyle = y - Math.round(yb) < 1 || (y - Math.round(yb)) % 6 === 5 ? mix(b.cap, '#000000', .25) : b.cap; k.fillRect(a, y, z - a, 1); e.fillStyle = '#000'; e.fillRect(a, y, z - a, 1); }
  }
  for (const b of list) { const x = Math.round(b.x + cx * b.p) - PAD, y = Math.round(b.top + cy * b.p) - UP; b.sx = x; b.sy = y; k.drawImage(b.F.A, x, y); e.drawImage(b.F.E, x, y); }
}
function composeCity() {
  const { cx, cy, M, D, hot } = City, id = [cx * 3 | 0, cy * 3 | 0].join(); if (id === City.last) return; City.last = id;
  const k = buf.bg, e = buf.bgE, { W, H, hz } = R, at = p => [Math.round(cx * p) - M, Math.round(cy * p) - (M >> 1)];
  k.globalAlpha = e.globalAlpha = 1; k.imageSmoothingEnabled = e.imageSmoothingEnabled = false; e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  k.drawImage(City.sky, ...at(1)); for (const f of City.far) { k.drawImage(f.A, ...at(f.p)); e.drawImage(f.E, ...at(f.p)); }
  const veil = a => { const q = rgb(hot).join(), g = k.createLinearGradient(0, City.vy - hz * .5, 0, H); g.addColorStop(0, `rgba(${q},0)`); g.addColorStop(.35, `rgba(${q},${a})`); g.addColorStop(1, `rgba(${q},${a * 1.4})`); k.fillStyle = g; k.fillRect(0, 0, W, H); };
  veil(.2); drawBoxes(k, e, City.mid);
  const ry = Math.round(City.rail + cy * .4), rx = Math.round(cx * .4); k.fillStyle = mix(D.bld[2], '#8fa6b8', .35); k.fillRect(0, ry, W, 1); k.fillStyle = D.bld[2]; k.fillRect(0, ry + 1, W, 2); e.fillStyle = '#000'; e.fillRect(0, ry, W, 3);
  for (let x = -28 + rx; x < W; x += 37) { k.fillRect(x, ry, 3, H - ry); e.fillRect(x, ry, 3, H - ry); }
  veil(.1); const k2 = buf.nr, e2 = buf.nrE; for (const q of [k2, e2]) { q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; q.imageSmoothingEnabled = false; q.clearRect(0, 0, W, H); }
  drawBoxes(k2, e2, City.near);
  const c = [Math.round(cx * .13) - M, Math.round(cy * .13)]; k2.drawImage(City.cab.A, ...c); e2.drawImage(City.cab.E, ...c);
}

/* ---------- Parties animées, dessinées dans le calque lumineux ---------- */
function liveCity(em, s, T, L) {
  const { W, H, hz } = R, { D, cx, cy, vx, vy } = City, t = calm ? 3 : T;
  // carpe holographique
  if (L > .12) {
    const span = W + 120, dir = Math.floor(T * 7 / span) % 2 ? -1 : 1, px = (T * 7 + span * .45) % span - 60, X = (dir > 0 ? px : W - px) + cx * .6, Y = hz * .34 + cy * .6 + Math.sin(T * .35) * 6, z = Math.max(1, Math.min(1.9, hz / 62));
    for (let i = 0; i < 46 * z; i++) {
      const q = i / (46 * z), body = q < .72 ? Math.sin(Math.PI * Math.pow(q / .72, .6)) * 7 * z + .5 : (q - .72) * 20 * z, off = Math.sin(q * 5 - T * 2.4) * (1 + q * 5) * z, x = Math.round(X - dir * i);
      for (let y = -Math.round(body); y <= body; y++) { const Yy = Math.round(Y + off + y); if (Yy % 3 === 0) continue; const patch = Math.sin(q * 19) + Math.cos(y * .7 + q * 9) > .35; em.globalAlpha = Math.min(.5, .28 + L * .3); em.fillStyle = q > .72 ? '#e8604f' : patch ? '#ff2a2a' : '#d9a79c'; em.fillRect(x, Yy, 1, 1); }
      if (i === Math.round(5 * z)) { em.globalAlpha = 1; em.fillStyle = '#ffffff'; em.fillRect(x, Math.round(Y + off - 2 * z), 2, 1); }
      if (q > .24 && q < .36) { em.fillStyle = '#ff9a8a'; em.fillRect(x, Math.round(Y + off + body + (q - .24) * 40 * z), 1, 2); em.fillRect(x, Math.round(Y + off - body - (q - .24) * 26 * z), 1, 2); }
    }
    em.globalAlpha = 1;
  }
  // circulation en perspective : les files sortent du point de fuite et grossissent en approchant
  const lanes = [[-.62, -.5, 1], [-.5, -.12, -1], [.56, -.36, 1], [.7, -.02, -1], [-.3, -.85, -1], [.34, -.72, 1]], n = Math.round(L * 10);
  if (!calm) lanes.forEach(([ax, ay, dir], j) => { for (let i = 0; i < n; i++) {
    let u = (T * (.055 + j * .006) + i / n + j * .17) % 1; if (dir < 0) u = 1 - u;
    const q = 1 / (1 + (1 - u) * 11), x = vx + ax * W * q * 1.15 + cx * (1 - q * .8), y = vy + ay * hz * q * 1.3 + cy * (1 - q * .8), z = q > .6 ? 3 : q > .28 ? 2 : 1;
    em.globalAlpha = Math.min(1, .35 + q * 1.4); em.fillStyle = dir > 0 ? '#fff0d0' : '#ff4560'; em.fillRect(Math.round(x), Math.round(y), z, z > 2 ? 2 : 1);
    if (z > 1) { em.globalAlpha *= .35; for (let g = 1; g < z * 3; g++) { const w = q * (1 - g * .035 * dir); em.fillRect(Math.round(vx + ax * W * w * 1.15 + cx * (1 - w * .8)), Math.round(vy + ay * hz * w * 1.3 + cy * (1 - w * .8)), 1, 1); } }
  } }); em.globalAlpha = 1;
  // train : il passe, puis la voie reste vide un moment
  if (!calm && L > .2) { const p = (T * 62) % (W * 3.4 + 260) - 130, y = Math.round(City.rail + cy * .4) - 6; for (let c = 0; c < 5; c++) { const X = Math.round(p - c * 25 + cx * .4); if (X > W || X < -24) continue; em.fillStyle = '#24354a'; em.fillRect(X, y, 24, 6); em.fillStyle = '#ffe2a8'; for (let i = 0; i < 5; i++) em.fillRect(X + 2 + i * 4, y + 1, 3, 2); em.fillStyle = D.neon[0]; em.fillRect(X, y + 4, 24, 1); } }
}
// Enseignes capricieuses et écrans des tours proches
function liveNear(em, T) {
  const t = calm ? 3 : T;
  for (const b of City.near) {
    for (const q0 of b.F.shaky) { const q = { ...q0, x: q0.x + b.sx, y: q0.y + b.sy }; const v = (t + q.ph) % 9; if (calm || v > .9 || (v > .25 && v < .5)) paintSign(em, q); else { em.globalAlpha = .18; paintSign(em, q); em.globalAlpha = 1; } }
    for (const q0 of b.F.screens) { const q = { ...q0, x: q0.x + b.sx, y: q0.y + b.sy };
      em.save(); em.beginPath(); em.rect(q.x, q.y, q.w, q.h); em.clip(); em.globalAlpha = .8;
      em.fillStyle = mix(q.col, '#0a0618', .72); em.fillRect(q.x, q.y, q.w, q.h);
      const cx = q.x + (q.w >> 1), cy = q.y + (q.h >> 1), u = t * .8 + q.ph; em.fillStyle = q.col;
      if (q.kind === 0) for (let a = 0; a < 6; a++) { const g = a * 1.047 + u * .5; for (let d = 2; d < q.h * .42; d++) em.fillRect(Math.round(cx + Math.cos(g) * d), Math.round(cy + Math.sin(g) * d), 2, 2); } // fleur
      else if (q.kind === 1) for (let x = 0; x < q.w; x++) { const y = Math.sin(x * .35 + u * 3) * q.h * .2; em.fillRect(q.x + x, Math.round(cy + y), 1, 3); em.fillStyle = q.col2; em.fillRect(q.x + x, Math.round(cy + 5 - y), 1, 1); em.fillStyle = q.col; } // onde
      else if (q.kind === 2) { em.fillRect(cx - 8, cy, 17, 2); for (let y = 0; y < 6; y++) em.fillRect(cx - 7 + y, cy + 2 + y, 15 - 2 * y, 1); em.fillStyle = q.col2; for (let i = -1; i < 2; i++) for (let y = 1; y < 7; y++) em.fillRect(Math.round(cx + i * 5 + Math.sin(y * .9 + u * 3 + i)), cy - 1 - y, 1, 1); } // bol fumant
      else { const w = WORDS[(u / 6 | 0) % WORDS.length], o = Math.round((u * 9) % (q.w + w.length * 12)); [...w].forEach((c, i) => kana(em, c, q.x + q.w - o + i * 12, cy - 5, 2)); } // texte défilant
      em.fillStyle = q.col2; em.fillRect(q.x, q.y + q.h - 2, Math.round(q.w * ((u * .2) % 1)), 1);
      em.globalAlpha = .35; em.fillStyle = '#000'; for (let y = q.y + 1; y < q.y + q.h; y += 2) em.fillRect(q.x, y, q.w, 1);
      em.restore();
    }
  }
}

/* ---------- Faisceaux et premier plan ---------- */
function beams(o, T, L) {
  const { vx, vy, cx, cy, D } = City, { W, hz } = R; o.globalCompositeOperation = 'lighter';
  [[-.3, .21, 0], [.36, -.17, 2]].forEach(([ax, sp, c]) => { const x = vx + ax * W + cx * .8, y = vy + cy * .8, a = -1.57 + Math.sin((calm ? 1 : T) * sp + ax * 9) * .55; const g = o.createLinearGradient(x, y, x + Math.cos(a) * hz, y + Math.sin(a) * hz), q = rgb(D.neon[c]).join(); g.addColorStop(0, `rgba(${q},${.26 * L})`); g.addColorStop(1, `rgba(${q},0)`); o.fillStyle = g; o.beginPath(); o.moveTo(x, y); o.lineTo(x + Math.cos(a - .07) * hz * 1.3, y + Math.sin(a - .07) * hz * 1.3); o.lineTo(x + Math.cos(a + .07) * hz * 1.3, y + Math.sin(a + .07) * hz * 1.3); o.fill(); });
  o.globalCompositeOperation = 'source-over';
}
function steam(o, T) { // vapeur des bouches d'aération, de part et d'autre de la serre
  if (calm) return; const [x0, x1] = roofX(), l = lightSpr(mix(City.hot, '#ffffff', .5)); o.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 14; i++) { const u = (T * .11 + i / 14) % 1, x = (i % 2 ? x0 + 4 : x1 - 4) + Math.sin(u * 5 + i) * 5 * u, y = R.hz + 16 - u * R.hz * .75, q = 5 + u * 20; o.globalAlpha = (.05 + .13 * lit(S)) * Math.sin(u * 3.14); o.drawImage(l, x - q, y - q, q * 2, q * 2); }
  o.globalAlpha = 1; o.globalCompositeOperation = 'source-over';
}
function foreground(o) { const f = City.front; o.imageSmoothingEnabled = true; o.drawImage(f, -City.cx * .8 - City.M * 2, -City.cy * .8 - 4, f.width * 2, f.height * 2); o.imageSmoothingEnabled = false; }
