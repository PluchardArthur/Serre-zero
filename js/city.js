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
const City = { mx: 0, my: 0, cx: 0, cy: 0, tilt: null, mouse: null, g0: null, far: [], mid: [], near: [], screens: [], shaky: [], glows: [], last: '', d: 0 };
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
  const style = r(), wc = pick(D.win), sy = [3, 4, 5][z], sx = [2, 3, 4][z], ww = z === 2 ? 2 : 1, den = (.012 + .52 * L) * (o.side ? .8 : 1) * (z ? 1 : .55);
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
    if (z === 2 && !o.side) y += (6 + r() * 34) * (D.signs || 1);
    if (z === 1 || o.side) y += (8 + r() * 26) * (D.signs || 1.7);
  }
  return out;
}

// Descente : d vaut 0 sur le toit, 2 dans la rue. Un étage fait un écran de haut ; plus un plan est loin, moins il bouge.
const DROP = { sky: .03, far0: .07, far1: .15, mid: .34, rail: .42, near: .62, cab: .95 };
const dropY = k => City.d * R.H * DROP[k];
const streetY = () => R.H * (.84 + DROP.near * 2) - dropY('near'); // pied des tours proches ; visible seulement en bas
// Décors naturels : le sol vu d'en haut, de l'horizon jusqu'au pied de l'immeuble. Il s'écrase vers l'horizon quand on descend.
function groundScene(D, L, r, W, h, mx) {
  const s = new Spr(W, h, true), b = (x, y, w, q, c) => s.p(x, y, c, w, q), g = (x, y, c, a = 1) => { s.e.globalAlpha = a; s.g(x, y, c); s.e.globalAlpha = 1; }, on = () => r() < .1 + .9 * L, hot = City.hot;
  const puff = (x, y, R0, cs) => { for (let q = -R0; q <= R0; q++) { const w = Math.round(R0 * 1.25 * Math.sqrt(1 - (q / (R0 + .4)) ** 2)); for (let a = -w; a <= w; a++) { const v = -q / R0 * .8 - a / (w + 1) * .3 + (r() - .5) * .8; b(x + a, y + q, 1, 1, v > .5 ? cs[2] : v > -.3 ? cs[1] : cs[0]); } } };
  const lamp = (x, y) => { b(x, y - 5, 1, 6, '#1a1c28'); if (on()) { g(x - 1, y - 7, '#ffe0a0'); s.g(x - 1, y - 7, '#ffe0a0', 3, 2); } else b(x - 1, y - 7, 3, 2, '#4a4450'); };
  if (D.kind === 'plage') {
    // une crique en croissant : la ville tient les deux rives et la plage fait le tour
    const V = City.V, shore = City.shore, c0 = D.neon;
    for (let y = 0; y < h; y++) { const t = Math.min(1, y / (V * .5)); b(0, y, W, 1, mix(mix(hot, D.sky[1], .62), '#0b3a66', Math.min(1, t * 1.7))); }
    for (let i = 0; i < W * 1.1; i++) { const y = Math.pow(r(), 1.5) * V * .56, w = 2 + y * .1 + r() * 6 | 0; b(r() * W, y, w, 1, mix('#3a94c4', hot, r() * .5)); }
    for (let y = 1; y < V * .5; y += 2) { const w = 5 + y * .34 + r() * 7; for (let i = 0; i < 3; i++) { s.e.globalAlpha = .16 + .3 * L; s.g(mx - w / 2 + (r() - .5) * w, y, mix('#ffe6c4', D.sky[2], .3), 2 + r() * w * .5 | 0, 1); } } s.e.globalAlpha = 1;
    for (let i = 0; i < W * .5; i++) { const x = r() * W, y = shore(x) - 3 - r() * V * .1; if (y > 2 && on()) { s.e.globalAlpha = .3; s.g(x, y, c0[i % 5], 2 + r() * 4 | 0, 1); s.e.globalAlpha = 1; } } // la ville se reflète près du bord
    for (let x = 0; x < W; x++) { const y = Math.round(shore(x)), n = Math.round(5 + y * .16); b(x, y - 2, 1, 2, '#dff4ff'); if (x % 7 < 4) b(x, y - 4 - (x % 3), 1, 1, '#a8dcf0');
b(x, y, 1, n, '#cba678'); b(x, y + n, 1, 3, '#e4d4bc'); b(x, y + n + 3, 1, h, '#33473f'); for (let q = 0; q < n / 5; q++) b(x, y + r() * n, 1, 1, '#b08a60'); for (let q = y + n + 4; q < h; q += 5 + r() * 9) b(x, q, 1, 1, '#3f5a4c');
      if (x % 9 === 0 && on()) { g(x, y + n + 1, '#ffe0a0'); s.e.globalAlpha = .35; s.g(x - 1, y + n, '#ffd08a', 3, 3); s.e.globalAlpha = 1; }
      if (x % 13 === 5) { const c = c0[x % 5]; b(x - 2, y + n * .45, 5, 1, c); b(x - 1, y + n * .45 - 1, 3, 1, mix(c, '#ffffff', .5)); } }
    for (let q = 0; q < 5; q++) for (let x = 0; x < W; x++) { const y = shore(x) + 14 + Math.pow(q + 1, 1.7) * V * .06; if (y >= h) continue; b(x, y, 1, 2 + (q > 1), '#565a68'); if ((x + q * 5) % 6 < 2 && on()) { s.e.globalAlpha = .55; s.g(x, y, (x + q) % 4 ? '#ffd9a0' : '#ff5a5a'); s.e.globalAlpha = 1; } } // rues, phares et feux
    // jetée : la grande roue au bout, et le phare sur la digue d'en face
    const P = City.pier; for (let x = P.x - 20; x < P.x + 60 && x < W; x++) { if (shore(x) < P.y) break; b(x, P.y, 1, 2, '#8a6a50'); b(x, P.y, 1, 1, '#c8a078'); if (x % 4 === 0) b(x, P.y + 2, 1, 4, '#4a382c'); if (x % 5 === 0 && on()) s.g(x, P.y - 1, c0[x % 5]); }
    for (const [x, c] of [[-16, '#c83a5a'], [-8, '#3a8ab0'], [16, '#d0a030']]) { b(P.x + x, P.y - 5, 7, 5, '#e8dcd0'); for (let q = 0; q < 4; q++) b(P.x + x - 1 + q, P.y - 6 - q, 9 - q * 2, 1, c); if (on()) s.g(P.x + x + 2, P.y - 3, '#ffd08a', 3, 2); }
    const F = City.light; for (let x = 0; x < F.x + 5; x++) if (shore(x) > F.y + 1) { b(x, F.y + 1, 1, 2, '#6a7080'); if (x % 3) b(x, F.y, 1, 1, '#9aa0b0'); } for (let y = 0; y < 15; y++) b(F.x - 2 + (y > 9), F.y - y, y > 9 ? 3 : 5, 1, (y / 4 | 0) % 2 ? '#d84a4a' : '#f4ece4'); b(F.x - 2, F.y - 16, 5, 1, '#3a4050'); s.g(F.x - 1, F.y - 18, '#fff4c0', 3, 2); b(F.x - 1, F.y - 19, 3, 1, '#3a4050');
  } else if (D.kind === 'parc') {
    const G = ['#123a2a', '#1f5a38', '#3a8a4e'], G2 = ['#1a4030', '#2a6a3c', '#58a85a'], P2 = ['#7a2c54', '#c85a8c', '#ffa8cc'];
    for (let y = 0; y < h; y++) for (let x = 0; x < W; x += 3) b(x, y, 3, 1, (x * 3 + y * 7) % 13 < 3 ? '#1c4e34' : '#17422e');
    for (let i = 0; i < W / 6; i++) puff(r() * W, 2 + r() * h * .07, 3 + r() * 4 | 0, r() < .5 ? G : G2);
    const lx = W * .5, ly = h * .24, lw = W * .42, lh = h * .1; for (let y = -lh; y < lh; y++) { const w = lw * Math.sqrt(1 - (y / lh) ** 2); b(lx - w - 2, ly + y, w * 2 + 4, 1, '#5a7a52'); b(lx - w, ly + y, w * 2, 1, mix('#1c5a78', hot, .25 * (1 - (y + lh) / lh / 2))); } for (let i = 0; i < W / 3; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * .92; b(lx + Math.cos(a) * q * lw, ly + Math.sin(a) * q * lh, 4 + r() * 7 | 0, 1, '#4a9ab0'); }
    for (let i = 0; i < 9; i++) { const a = i * .7, x = lx + Math.cos(a) * lw * .75, y = ly + Math.sin(a) * lh * .7; if (on()) { g(x, y, '#ffb04a'); s.g(x, y, '#ffb04a', 3, 2); s.e.globalAlpha = .4; s.g(x, y + 3, '#ffb04a', 3, 1); s.e.globalAlpha = 1; } }
    for (let x = 0; x < W; x++) { const y = h * .42 + Math.sin(x * .025) * 12; b(x, y, 1, 7, '#8a7a5a'); b(x, y, 1, 1, '#b8a47a'); }
    for (let x = 6; x < W; x += 30) lamp(x, h * .42 + Math.sin(x * .025) * 12 - 1);
    const T = Array.from({ length: Math.round(W / 5) }, () => [r() * W, h * (.1 + r() * .55), r()]).sort((a, c) => a[1] - c[1]); for (const [x, y, v] of T) { if (((x - lx) / lw) ** 2 + ((y - ly) / lh) ** 2 < 1.3 || Math.abs(y - h * .43 - Math.sin(x * .025) * 12) < 12) continue; puff(x, y, 5 + y / h * 13 + v * 4 | 0, v < .2 ? P2 : v < .6 ? G : G2); }
  } else { // neige : pentes blanches, toits, vapeur des sources
    for (let y = 0; y < h; y++) b(0, y, W, 1, mix('#8fa8cc', '#d8e6f6', Math.min(1, y / (h * .4)))); for (let i = 0; i < W * 1.2; i++) b(r() * W, r() * h, 3 + r() * 8 | 0, 1, r() < .5 ? '#ffffff' : '#a8bede');
    for (let i = 0; i < W / 9; i++) { const x = r() * W, y = r() * h * .5, q = 4 + y * .07 | 0; for (let a = 0; a < q * 2; a++) b(x - a * .4, y - q * 2 + a, a * .8 + 1, 1, a % 4 === 0 ? '#f4faff' : '#28505a'); }
    for (let x = 0; x < W; x++) { const y = h * .3 + Math.sin(x * .03) * 8; b(x, y, 1, 6, '#2c6a88'); b(x, y, 1, 1, '#7fc4dc'); }
    for (let i = 0; i < W / 17; i++) { const x = i * 17 + r() * 8, y = h * (.12 + r() * .42), w = 12 + y * .05 | 0; b(x, y, w, 7, '#5a4038'); for (let q = 2; q < w - 3; q += 4) on() ? s.g(x + q, y + 2, '#ffc46a', 2, 3) : b(x + q, y + 2, 2, 3, '#2a2028'); for (let q = 0; q < 5; q++) b(x - 2 + q, y - q, w + 4 - q * 2, 1, q ? '#ffffff' : '#c4d6ec'); }
  }
  for (const c of ['A', 'E']) s[c] = Spr.bake(s[c]); return s;
}
function bayTown(D, L, r, W, x0, x1) {
  const V = City.V, out = [], c0 = D.neon, wall = ['#e0cdbb', '#b9c8d4', '#dcb49c', '#a9b9b4', '#cfc0d8'], on = () => r() < .06 + .94 * L, rows = 9, deep = City.gh > V * 1.3 ? 6 : 0; // plus bas que le toit, d'autres rues
  for (let j = 0; j < rows + deep; j++) { const t = Math.min(1, j / (rows - 1)), low = Math.max(0, j - rows + 1), z = .42 + t * .95 + low * .06; for (let x = -6 + r() * 14; x < W + 6;) {
    const y = City.shore(Math.max(0, Math.min(W, x))) + 15 + z * 5 + Math.pow(t, 1.35) * V * .8 + low * (City.gh * .92 - V * 1.1) / 6, v = r(); if ((x > x0 - 4 && x < x1 - 10) || y > (low ? City.gh : V * 1.1)) { x += 12; continue; }
    if (v < .24) { // palmier de rue
      const h = Math.round((13 + r() * 8) * z), R0 = Math.round(8 * z) + 2, s = new Spr(R0 * 2 + 6, h + R0 + 4), X = R0 + 3, B = h + R0 + 3; for (let q = 0; q < h; q++) s.p(X + Math.sin(q / h * 1.4) * 2 * z, B - q, q % 4 ? '#6a4a34' : '#94704e', z > .9 ? 2 : 1); const X1 = X + 2 * z; for (let a = 0; a < 8; a++) { const A = -3.4 + a * .52; for (let q = 0; q < R0; q++) { const px = X1 + Math.cos(A) * q, py = B - h + Math.sin(A) * q * .6 + q * q * .055 / z; s.p(px, py, q % 3 ? '#1f6e4a' : '#58b872', 2, z > .9 ? 2 : 1); } } if (L > .1) for (let q = 2; q < h - 2; q += 3) s.g(X + Math.sin(q / h * 1.4) * 2 * z, B - q, '#ffe08a'); out.push({ s, x: x - X, y, w: R0 * 2 }); x += (8 + r() * 8) * z; continue; }
    const hotel = v > .56 && j > 0, w = Math.round((hotel ? 11 + r() * 9 : 9 + r() * 6) * z), h = Math.round((hotel ? 15 + r() * 21 : 6 + r() * 3) * z), up = hotel ? 9 : Math.round(5 * z) + 1, s = new Spr(w + 6, h + up + 2), c = mix(wall[r() * 5 | 0], D.bld[1], .34), X = 3, T = up;
    s.p(X, T, c, w, h + 2); s.p(X + w - Math.ceil(w * .22), T, mix(c, '#101828', .38), Math.ceil(w * .22), h + 2); s.p(X, T, mix(c, '#ffffff', .4), 1, h);
    if (hotel) { const top = Math.round(3 * z) + 1; for (let q = 0; q < top; q++) s.p(X + (top - q) * .5, T - 1 - q, q === top - 1 ? mix(c, '#ffffff', .35) : mix(c, '#2a3a44', .3), w - (top - q), 1); if (r() < .5) { s.p(X + 2, T - top - 2, '#6a7480', 4, 3); } else s.p(X + w * .6, T - top - 3, '#8a94a4', 1, 4);
      const wc = D.win[r() * 3 | 0], sy = z > .8 ? 4 : 3; for (let a = T + 2; a < T + h - 2; a += sy) { for (let q = X + 2; q < X + w - 2; q += 3) on() && r() < .62 ? (s.e.globalAlpha = .85, s.g(q, a, wc, z > .7 ? 2 : 1, z > .8 ? 2 : 1), s.e.globalAlpha = 1) : s.p(q, a, '#2a3444', z > .7 ? 2 : 1, z > .8 ? 2 : 1); if (z > .8 && r() < .5) s.p(X, a + 2, mix(c, '#ffffff', .25), w, 1); }
      const n = c0[r() * 5 | 0]; if (on()) { s.g(X, T, n, w, 1); if (z > .75 && r() < .62) { const W2 = ['ホテル', 'サケ', 'ネオン', 'ハナ'][r() * 4 | 0], q = X + w - 5, H2 = [...W2].length * 6 + 2; if (H2 < h - 3) { s.p(q - 1, T + 2, '#0c0a16', 8, H2); s.e.globalAlpha = 1; for (const [a, b2, e2, f2] of [[-1, 0, 8, 1], [-1, H2 - 1, 8, 1], [-1, 0, 1, H2], [6, 0, 1, H2]]) s.g(q + a, T + 2 + b2, n, e2, f2); s.a.fillStyle = s.e.fillStyle = '#ffffff'; [...W2].forEach((ch, i) => { kana(s.a, ch, q, T + 4 + i * 6, 1); kana(s.e, ch, q, T + 4 + i * 6, 1); }); } } } }
    else { const C = ['#3a5a74', '#8a4438', '#46606a', '#6a4a5c'][r() * 4 | 0]; for (let q = 0; q < up - 1; q++) s.p(X - 1 + q * 1.1, T - q, q === up - 2 ? mix(C, '#ffffff', .4) : q % 2 ? C : mix(C, '#000010', .25), Math.max(2, w + 2 - q * 2.2), 1); for (let q = X + 1; q < X + w - 2; q += 4) on() ? s.g(q, T + 2, '#ffcf8a', 2, Math.max(1, Math.round(2.4 * z))) : s.p(q, T + 2, '#2a2c38', 2, 2); }
    out.push({ s, x: x - X, y, w }); x += w + (r() < .3 ? 7 : 2) * z; } }
  for (const o of out) { const e = mk(o.s.w, o.s.h), k = e.getContext('2d'); k.drawImage(o.s.A, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#000'; k.fillRect(0, 0, e.width, e.height); k.globalCompositeOperation = 'source-over'; k.drawImage(o.s.E, 0, 0); o.A = o.s.A; o.E = e; o.h = o.s.h; o.p = .7 - .3 * Math.min(1, o.y / V); delete o.s; }
  return out.sort((a, b) => a.y - b.y);
}
// Grands arbres du premier plan, à la place d'une partie des tours. base : pied, top : cime.
function bigTree(s, kind, x, top, base, r, L) {
  const b = (X, y, w, h, c) => s.p(X, y, c, w, h), H = base - top; if (kind === 'plage') { // palmier
    const lean = (r() - .5) * 26; for (let i = 0; i < H; i++) { const t = i / H, X = x + lean * t * t; b(X, base - i, 3, 1, i % 5 ? '#6a4a34' : '#8a6448'); b(X, base - i, 1, 1, '#a07a58'); }
    const X = x + lean + 1; for (let q = 0; q < 9; q++) { const a = -3.55 + q * .49, l = 17 + r() * 8; for (let i = 0; i < l; i++) { const px = X + Math.cos(a) * i, py = top + Math.sin(a) * i * .75 + i * i * .034; b(px, py, 2, i % 2 ? 2 : 2 + (1 - Math.abs(i / l - .4)) * 4, i % 4 === 0 ? '#6fd084' : q % 2 ? '#1f6a48' : '#2f8a58'); } } for (const q of [-3, 1, 4]) b(X + q, top + 3, 3, 3, '#5a3a24'); if (L > .15) for (let i = 0; i < H * .5; i += 6) s.g(x + lean * ((H - i) / H) ** 2 + (i / 6 % 2 ? -1 : 4), top + 8 + i, ['#ffe08a', '#ff9a6a', '#7dffd0'][i / 6 % 3 | 0]); return;
  }
  if (kind === 'neige') { b(x - 2, base - H * .2, 5, H * .2, '#4a3428'); for (let y = 0; y < H * .86; y++) { const w = 2 + (y / H) * 30 * (.55 + .45 * ((y % 22) / 22)); b(x - w, top + y, w * 2, 1, (y % 3) ? '#1f4650' : '#2c5c62'); if (y % 22 < 5) for (let a = -w; a < w; a++) if (r() < .85 - y % 22 * .15) b(x + a, top + y, 1, 1, '#eef6ff'); if (r() < .5) b(x - w + r() * w, top + y, 2, 1, '#cfe0f2'); } return; }
  const pink = r() < .3, C = pink ? ['#8a3462', '#d06a9c', '#ffb4d4'] : r() < .5 ? ['#143e2a', '#23683c', '#56a85a'] : ['#1a4a34', '#2f7a48', '#86c86a']; for (let y = top + 10; y < base; y++) { b(x - 3, y, 6, 1, '#4a3428'); b(x - 3, y, 1, 1, '#7a5a44'); }
  for (const [ox, oy, q] of [[-15, 14, 13], [14, 12, 14], [-8, 30, 12], [11, 32, 12], [0, 0, 17], [-2, 17, 16]]) for (let y = -q; y <= q; y++) { const w = Math.round(q * 1.15 * Math.sqrt(1 - (y / (q + .4)) ** 2)); const j = Math.round((r() - .5) * 4); for (let a = -w - j; a <= w + j; a++) { const v = -y / q * .75 - a / (w + 1) * .35 + (r() - .5) * .9; if (Math.abs(a) > w - 2 && r() < .4) continue; b(x + ox + a, top + 14 + oy + y, 1, 1, v > .5 ? C[2] : v > -.35 ? C[1] : C[0]); } } if (L > .15) for (let i = 0; i < 12; i++) s.g(x + (r() - .5) * 46, top + 6 + r() * 42, pink ? '#ffe4f0' : '#ffe08a');
}
function buildCity(s, L) {
  const deep = floorCount(s) - 1, more = k => Math.ceil(deep * R.H * DROP[k]);
  const D = DISTRICTS[s.district % DISTRICTS.length], { W, H, hz } = R, r = rng(23 + s.district * 97), M = AMPX + 3;
  const kind = ['plage', 'parc', 'neige'].includes(D.kind) ? D.kind : '', dens = D.dens || .7; City.kind = D.kind; City.D = D; City.hot = mix(D.sky[1], D.sky[2], .4 + .5 * L); City.vx = W / 2; City.vy = Math.round(hz * .66); City.last = ''; City.M = M;
  const { vx, vy, hot } = City;
  // ciel et lune : une seule toile, un peu plus grande que l'écran
  const sky = City.sky = mk(W + M * 2, H + M + more('sky')), k = sky.getContext('2d');
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], bands = 16;
  const cols = Array.from({ length: bands + 2 }, (_, i) => { const t = Math.min(1, i / bands); return t < .5 ? mix(D.sky[0], D.sky[1], t / .5) : mix(D.sky[1], hot, (t - .5) / .5); });
  for (let y = 0; y < sky.height; y++) { const v = Math.min(1, Math.pow(y / (hz * 1.05), 1.15)) * bands, f = v | 0; k.fillStyle = cols[f]; k.fillRect(0, y, sky.width, 1); k.fillStyle = cols[f + 1]; for (let x = 0; x < sky.width; x++) if ((v - f) * 16 > B4[(y % 4) * 4 + x % 4]) k.fillRect(x, y, 1, 1); }
  for (let i = 0; i < W / 4; i++) { k.globalAlpha = .2 + r() * .5; k.fillStyle = '#fff'; k.fillRect(r() * sky.width | 0, r() * hz * .4 | 0, 1, 1); } k.globalAlpha = 1;
  const mr = Math.round(Math.min(44, hz * .36)), mx = Math.round(vx + M + W * .05), my = Math.round(hz * .44);
  for (let y = -mr; y <= mr; y++) for (let x = -mr; x <= mr; x++) if (x * x + y * y <= mr * mr) { const t = (y + mr) / (2 * mr); if (t > .55 && (y + 99) % 5 === 0) continue; k.fillStyle = mix(mix('#ffffff', D.sky[2], .25), D.sky[2], Math.round(t * 6) / 6); k.fillRect(mx + x, my + y, 1, 1); }
  // brume par plan : plus c'est loin, plus la tour prend la couleur de l'air
  const fogOn = (c, a, b) => { const x = c.getContext('2d'), q = rgb(hot).join(), dk = rgb(mix(D.bld[1], hot, .16)).join(), g = x.createLinearGradient(0, 0, 0, Math.max(H, c.height * .6)), z = Math.min(.5, hz * 1.1 / Math.max(H, c.height * .6)); g.addColorStop(0, `rgba(${q},${a * .3})`); g.addColorStop(z, `rgba(${q},${b * .85})`); g.addColorStop(Math.min(1, z + .4), `rgba(${dk},${Math.min(.8, b)})`); g.addColorStop(1, `rgba(${dk},${Math.min(.85, b + .1)})`); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over'; };
  const edge = x => Math.min(1, Math.abs(x - vx) / (W / 2)); // 0 au centre, 1 au bord : les tours forment un canyon
  // deux plans lointains, à plat
  City.far = [[.92, .72, 7, 7, .25], [.8, .52, 10, 9, .08]].slice(0, kind ? 1 : 2).map(([p, air, w0, w1, tint], n) => {
    const hh = H + M + more('far' + n), A = mk(W + M * 2, hh), E = mk(W + M * 2, hh), a = A.getContext('2d'), e = E.getContext('2d');
    for (let x = -4; x < A.width;) { const w = w0 + r() * w1 | 0, q = edge(x + w / 2 - M), top = Math.round(vy - hz * ((n ? .16 : .1) + q * (n ? .4 : .28) + r() * .3) * (kind ? kind === 'plage' ? .6 : .42 : 1)); const f = paintFace(r() * 1e9 | 0, D, L, 0, w, hh - top, { base: mix(D.bld[0], D.sky[1], tint + r() * .15) }); a.drawImage(f.A, x - PAD, top - UP); e.globalAlpha = n ? .7 : .35; e.drawImage(f.E, x - PAD, top - UP); e.globalAlpha = 1; x += w + (kind === 'plage' ? 1 + r() * 9 : kind ? 6 + r() * 34 : n ? 3 + r() * 16 : r() * 6) | 0; }
    fogOn(A, air * .6, air + .15); return { p, A, E };
  });
  // montagnes, puis le sol naturel
  City.ground = null; City.town = null; City.V = H - vy; if (kind === 'plage') { const V = City.V, WW = W + M * 2; City.shore = x => { const u = (x - WW * .52) / (WW * .5); return V * (.5 - (u < 0 ? .4 : .27) * Math.pow(Math.abs(u), 1.5)) + Math.sin(x * .07) * 1.5; }; City.pier = { x: Math.round(WW * .82), y: Math.round(V * .17), r: Math.round(Math.max(13, Math.min(V * .15, 24))) }; City.light = { x: Math.round(WW * .3), y: Math.round(Math.max(20, V * .15)) }; }
  if (kind) { const h = Math.ceil((H - vy) / (deep > 1 ? .38 : deep ? .68 : 1)) + 12; City.ground = groundScene(D, L, r, W + M * 2, h, mx); City.gh = h;
    if (kind === 'plage') { const [a0, a1] = roofX(); City.gh = h; City.town = bayTown(D, L, rng(311), W + M * 2, a0 + M, a1 + M);
      for (const f of City.far) { const a = f.A.getContext('2d'), e = f.E.getContext('2d'), Y = Math.round(vy + M / 2), WW = f.A.width, px = (x, y, w, h, c) => { a.fillStyle = c; a.fillRect(Math.round(x), Math.round(y), w, h); e.clearRect(Math.round(x), Math.round(y), w, h); }, em = (x, y, c, q = 1, w = 1) => { e.globalAlpha = q; e.fillStyle = c; e.fillRect(Math.round(x), Math.round(y), w, 1); e.globalAlpha = 1; }, lit1 = () => r() < .08 + .92 * L;
        for (let x = 0; x < WW * .34; x++) { const u = x / (WW * .34), y = hz * .34 * Math.pow(1 - u, .8) * (1 + .12 * Math.sin(x * .13)) + 2; px(x, Y - y, 1, y + 8, mix('#1c3a48', D.sky[1], .3)); px(x, Y - y, 1, 1, mix('#3a7a6a', D.sky[1], .3)); for (let q = 2; q < y; q += 3) if (r() < .2 && lit1()) em(x, Y - y + q, D.win[x % 3], .8); } // colline habitée
        const x0 = WW * .2, x1 = WW * 1.02, T = [WW * .36, WW * .74], deck = Y - 7, top = Math.round(Math.min(hz * .5, 26)); // pont suspendu
        for (let x = x0; x < x1; x++) { px(x, deck, 1, 2, '#8a94a8'); if (x % 3 < 1 && lit1()) em(x, deck, '#fff0c8', .9); if ((x | 0) % 8 === 0) em(x, deck + 1, D.neon[0], .5 * L); const L0 = T[1] - T[0], m = (x - T[0]) / L0, y = m >= 0 && m <= 1 ? top * (1 - 4 * m * (1 - m) * .84) : top * Math.max(0, 1 - Math.abs(m < 0 ? m : m - 1) * L0 / (WW * .17)); if (y > 0) { px(x, deck - y, 1, 1, '#a8b0c4'); if ((x | 0) % 5 === 0) { for (let q = 2; q < y; q += 2) px(x, deck - y + q, 1, 1, '#6a7490'); if (lit1()) em(x, deck - y, D.neon[(x / 5 | 0) % 5]); } } }
        for (const x of T) { px(x - 2, deck - top - 1, 2, top + 9, '#d0d6e4'); px(x + 2, deck - top - 1, 2, top + 9, '#9aa2b8'); for (const q of [.2, .55]) px(x - 2, deck - top * (1 - q), 6, 2, '#b8c0d0'); if (L > .06) for (let q = 0; q < top; q += 2) em(x - 1, deck - q, mix('#ffffff', D.neon[1], .4), .7); em(x, deck - top - 2, '#ff4a4a', 1, 2); } } }
    if (kind === 'neige') for (const f of City.far) { const a = f.A.getContext('2d'), e = f.E.getContext('2d'); for (const [px, ph, pw] of [[.14, .95, .3], [.5, .6, .26], [.82, 1.15, .34]]) { const X0 = f.A.width * px, hh = hz * ph; for (let y = 0; y < hh; y++) { const w = pw * f.A.width * .5 * (y / hh) * (1 + .06 * Math.sin(y * .9)); a.fillStyle = y < hh * .4 + 4 * Math.sin(y) ? mix('#f4faff', D.sky[1], .25) : mix(D.bld[0], D.sky[1], .35); a.fillRect(Math.round(X0 - w), Math.round(vy + M / 2 - hh + y), Math.round(w * 1.05), 1); a.fillStyle = y < hh * .34 ? mix('#c4d8f4', D.sky[1], .35) : mix(D.bld[1], D.sky[1], .3); a.fillRect(Math.round(X0), Math.round(vy + M / 2 - hh + y), Math.round(w), 1); e.clearRect(Math.round(X0 - w), Math.round(vy + M / 2 - hh + y), Math.round(w * 2), 1); } } } }
  // boîtes en 3D
  const box = (z, x, w, top, o) => {
    const ext = more(z === 2 ? 'near' : 'mid'), base = kind === 'plage' ? mix('#8a7c88', D.bld[1], .45 + r() * .2) : mix(D.bld[z], '#000000', r() * .18), F = paintFace(r() * 1e9 | 0, D, L, z, w, H + AMPY + 2 - top + ext, { base, free: z === 2, first: Math.max(6, 8 - top) });
    const right = x + w / 2 < vx, SH = Math.ceil((H + AMPY - vy) / o.s + vy - top) + 6 + ext, S = paintFace(r() * 1e9 | 0, D, L, z, o.dep, SH, { base: mix(base, '#000000', .3), side: true, first: Math.max(6, 8 - top) });
    if (o.air) { fogOn(F.A, o.air * .5, o.air); fogOn(S.A, o.air * .7, o.air * 1.3); }
    for (const q of [F, S]) { q.A = Spr.bake(q.A); q.E = Spr.bake(q.E); }
    return { x, w, top, F, S, SH, right, ...o, cap: mix(base, D.sky[2], .26) };
  };
  City.mid = [];
  for (let x = -M; x < W + M;) { const w = 14 + r() * 12 | 0, q = edge(x + w / 2); if (kind) break; if (r() < .7 * Math.min(1.2, dens) + .1) City.mid.push(box(1, x, w, Math.round(vy - hz * (-.12 + q * .62 + r() * .3)), { p: .52, pb: .7, s: .74, dep: 20, air: .24 })); x += w + (14 + r() * 26) / dens | 0; }
  City.near = []; const [x0, x1] = roofX();
  const wood = kind ? new Spr(W + M * 2, H + M + more('near'), true) : null, foot = R.H * (.84 + DROP.near * 2); City.wood = null;
  const grow = x => bigTree(wood, kind, x + M, Math.round(foot - H * (kind === 'neige' ? 1.25 + r() * .7 : 1.3 + r() * .75)), Math.round(foot), r, L);
  const side = (a, b) => { const room = b - a; if (room < 9) return; if (kind === 'plage') { const left = b < vx, rim = left ? a : b, dir = left ? 1 : -1, put = (o, w, top) => { const x = rim + dir * o - (left ? 0 : w); City.near.push(box(2, Math.round(x), w, Math.round(top), { p: .2, pb: .46, s: .6, dep: 30 })); }; const Q = H - hz;
      if (room > 40) { put(0, Math.min(30, room * .28) | 0, hz + Q * (left ? .42 : .56)); for (const [o, t] of room > 76 ? [[.44, .2], [.9, .46]] : [[.8, .3]]) bigTree(wood, kind, Math.round(rim + dir * room * o) + M, Math.round(hz + Q * t), Math.round(foot), r, L); } else grow((a + b) / 2); return; }
    if (kind) { for (let x = a + 8 + r() * 10; x < b; x += 30 + r() * 34) grow(x); if (room > 60 && deep) { const w = 26 + r() * 12 | 0; City.near.push(box(2, Math.round(a + r() * (room - w)), w, Math.round(foot - H * .3), { p: .2, pb: .46, s: .6, dep: 30 })); } return; } if (room < 48) { City.near.push(box(2, a, room, Math.round(hz * (-.12 + r() * .3)), { p: .2, pb: .46, s: .6, dep: 34 })); return; }
    for (let x = a; x < b;) { const w = Math.min(b - x, 24 + (r() * 16 | 0)); if (w < 10) break; if (room > 90 && r() > .5 + .35 * dens) { x += 30 + r() * 24; continue; } const low = room > 90 && r() < .78 - .3 * dens; /* la plupart sont basses : on voit le ciel et le lointain */ City.near.push(box(2, x, w, Math.round(low ? hz + (H - hz) * (.22 + r() * .55) : hz * (-.15 + r() * .5)), { p: .2, pb: .46, s: .6, dep: 34 })); x += w + (12 + r() * 30) / dens | 0; } };
  const nx = Math.max(x0 - 7, Math.round(W * .15)); // écran étroit : elles passent derrière le toit et la verrière
  side(nx < 56 ? -4 : -14, nx); side(W - nx, nx < 56 ? W + 4 : W + 14);
  if (wood) { for (const c of ['A', 'E']) wood[c] = Spr.bake(wood[c]); City.wood = wood; }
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
  City.glows = []; for (const b of City.near) for (const g of b.F.signs) { const q = { x: b.x + g.x - PAD, y: b.top + g.y - UP, w: g.w, h: g.h, col: g.col }; if (q.y + q.h > hz * .5 && q.x + q.w > x0 - 45 && q.x < x1 + 45) City.glows.push(q); }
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

function drawBoxes(k, e, list, up) {
  const { vx, vy, cx, cy } = City;
  for (const b of list) { const top = b.top - up; // côtés d'abord : ils sont derrière toutes les façades du même plan
    const X = b.right ? b.x + b.w : b.x, xf = Math.round(X + cx * b.p), xb = Math.round(vx + (X - vx) * b.s + cx * b.pb), n = b.right ? xb - xf : xf - xb, K = 1 / b.s - 1;
    const at = t => { const q = 1 - t * (1 - b.s), u = (1 / q - 1) / K; return [q, u, cy * (b.p + (b.pb - b.p) * t)]; };
    if (n > 0) for (let i = 0; i < n; i++) {
      const [q, u, oy] = at((i + .5) / n), x = b.right ? xf + i : xf - 1 - i, sx = PAD + Math.min(b.dep - 1, u * b.dep | 0), y = vy + (top - vy) * q + oy, h = b.SH * q;
      k.drawImage(b.S.A, sx, UP, 1, b.SH, x, Math.round(y), 1, Math.ceil(h)); e.drawImage(b.S.E, sx, UP, 1, b.SH, x, Math.round(y), 1, Math.ceil(h));
    }
    // dessus du toit, vu d'en haut
    const yf = top + cy * b.p, [q, , oy] = at(1), yb = vy + (top - vy) * q + oy;
    if (yb < yf - 1) for (let y = Math.round(yb); y < yf; y++) { const t = (yf - y) / (yf - yb), l = b.x + cx * b.p, L = vx + (b.x - vx) * b.s + cx * b.pb, g = b.x + b.w + cx * b.p, G = vx + (b.x + b.w - vx) * b.s + cx * b.pb, a = Math.round(l + (L - l) * t), z = Math.round(g + (G - g) * t); k.fillStyle = y - Math.round(yb) < 1 || (y - Math.round(yb)) % 6 === 5 ? mix(b.cap, '#000000', .25) : b.cap; k.fillRect(a, y, z - a, 1); e.fillStyle = '#000'; e.fillRect(a, y, z - a, 1); }
  }
  for (const b of list) { const x = Math.round(b.x + cx * b.p) - PAD, y = Math.round(b.top - up + cy * b.p) - UP; b.sx = x; b.sy = y; k.drawImage(b.F.A, x, y); e.drawImage(b.F.E, x, y); }
}
function composeCity() {
  const { cx, cy, M, D, hot } = City, id = [cx * 3 | 0, cy * 3 | 0, City.d * 400 | 0].join(); if (id === City.last) return; City.last = id;
  const k = buf.bg, e = buf.bgE, { W, H, hz } = R, at = (p, z) => [Math.round(cx * p) - M, Math.round(cy * p - dropY(z)) - (M >> 1)];
  k.globalAlpha = e.globalAlpha = 1; k.imageSmoothingEnabled = e.imageSmoothingEnabled = false; e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  k.drawImage(City.sky, ...at(1, 'sky')); City.far.forEach((f, n) => { k.drawImage(f.A, ...at(f.p, 'far' + n)); e.drawImage(f.E, ...at(f.p, 'far' + n)); });
  const veil = a => { const q = rgb(hot).join(), g = k.createLinearGradient(0, City.vy - hz * .5, 0, H); g.addColorStop(0, `rgba(${q},0)`); g.addColorStop(.3, `rgba(${q},${a})`); g.addColorStop(1, `rgba(${rgb(D.bld[2]).join()},${a * 2})`); k.fillStyle = g; k.fillRect(0, 0, W, H); };
  if (City.ground) { const vy = City.vy, f = (streetY() - vy) / (R.H * (.84 + DROP.near * 2) - vy), x = Math.round(cx * .7) - M, y = Math.round(vy + cy * .7 - 1), h = Math.ceil(City.gh * f); e.clearRect(0, y, W, H); e.fillStyle = '#000'; e.fillRect(0, y, W, H); k.drawImage(City.ground.A, x, y, W + M * 2, h); e.drawImage(City.ground.E, x, y, W + M * 2, h); if (City.town) for (const o of City.town) { const X = Math.round(o.x + cx * o.p) - M, Yt = Math.round(vy + cy * o.p + o.y * f - o.h); if (Yt < H && X < W && X + o.w > -8) { k.drawImage(o.A, X, Yt); e.drawImage(o.E, X, Yt); } } }
  veil(City.ground ? .05 : .2); drawBoxes(k, e, City.mid, dropY('mid')); if (City.d > .9 && !City.ground) street(k, e);
  if (!City.ground) { const ry = Math.round(City.rail + cy * .4 - dropY('rail')), rx = Math.round(cx * .4); k.fillStyle = mix(D.bld[2], '#8fa6b8', .35); k.fillRect(0, ry, W, 1); k.fillStyle = D.bld[2]; k.fillRect(0, ry + 1, W, 2); e.fillStyle = '#000'; e.fillRect(0, ry, W, 3);
  for (let x = -28 + rx; x < W; x += 37) { k.fillRect(x, ry, 3, H - ry); e.fillRect(x, ry, 3, H - ry); }
  if (R.H * DROP.rail && City.d > .02) { // voie express, un étage sous le métro aérien : on la découvre en descendant
    const y = Math.round(City.rail + R.H * .52 + cy * .4 - dropY('rail')); if (y < H && y > -14) { k.fillStyle = mix(D.bld[2], '#a8b4c8', .4); k.fillRect(0, y, W, 2); k.fillStyle = mix(D.bld[2], '#6a7488', .3); k.fillRect(0, y + 2, W, 5); e.fillStyle = '#000'; e.fillRect(0, y - 3, W, 10); for (let x = -10 + rx; x < W; x += 52) { k.fillRect(x, y + 7, 7, H); e.fillRect(x, y + 7, 7, H); e.fillStyle = '#ffd49a'; e.fillRect(x + 26, y - 6, 3, 1); k.fillRect(x + 27, y - 6, 1, 6); e.fillStyle = '#000'; } } } }
  veil(.1); const k2 = buf.nr, e2 = buf.nrE; for (const q of [k2, e2]) { q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; q.imageSmoothingEnabled = false; q.clearRect(0, 0, W, H); }
  drawBoxes(k2, e2, City.near, dropY('near')); if (City.wood) { const q = [Math.round(cx * .2) - M, Math.round(cy * .2 - dropY('near'))]; e2.globalCompositeOperation = 'destination-out'; e2.drawImage(City.wood.A, ...q); e2.globalCompositeOperation = 'source-over'; k2.drawImage(City.wood.A, ...q); e2.drawImage(City.wood.E, ...q); } if (City.d > .9) pavement(k2, e2);
  const c = [Math.round(cx * .13) - M, Math.round(cy * .13 - dropY('cab'))]; k2.drawImage(City.cab.A, ...c); e2.drawImage(City.cab.E, ...c);
}

/* ---------- La rue, au pied de l'immeuble ---------- */
function street(k, e) { // chaussée en perspective, vitrines au pied des tours du second plan
  const { vx, vy, cx, D } = City, { W, H } = R, Y = streetY(), Ym = Math.round(vy + (Y - vy) * DROP.mid / DROP.near); if (Ym >= H) return; const L = lit(S), r = rng(91);
  for (let y = Ym; y < H; y++) { k.fillStyle = mix(...(D.road || ['#20222f', '#3a3c4e']), (y - Ym) / (H - Ym)); k.fillRect(0, y, W, 1); } e.fillStyle = '#000'; e.fillRect(0, Ym, W, H - Ym);
  for (let x = -20; x < W + 20; ) { const w = 13 + r() * 10 | 0, X = Math.round(x + cx * .52), c = D.neon[r() * 5 | 0], on = r() < .15 + .85 * L; k.fillStyle = mix(D.bld[1], '#000000', .3); k.fillRect(X, Ym - 9, w, 9); k.fillStyle = mix(c, D.bld[1], .4); k.fillRect(X, Ym - 10, w, 2); e.fillStyle = '#000'; e.fillRect(X, Ym - 10, w, 10); if (on) { e.fillStyle = c; e.fillRect(X, Ym - 10, w, 1); e.globalAlpha = .75; e.fillStyle = D.win[r() * 3 | 0]; e.fillRect(X + 2, Ym - 7, w - 5, 5); e.globalAlpha = 1; } x += w + 1; }
  for (let y = Ym + 1; y < H; y++) { const q = (y - vy) / (Y - vy); if (D.road) continue; for (const a of [-1.15, -.62, .62, 1.15]) { if (Math.abs(a) < 1 && (1 / q * 14 | 0) % 2) continue; k.fillStyle = '#8f93a8'; k.fillRect(Math.round(vx + a * W * .42 * q + cx * (1 - q * .8)), y, Math.max(1, Math.round(q * 2)), 1); } if (q > .7 && q < .82) for (let j = -9; j < 10; j++) { k.fillStyle = '#b4b8c8'; k.fillRect(Math.round(vx + (j - .3) * W * .05 * q * 1.4 + cx * (1 - q * .8)), y, Math.round(W * .03 * q), 1); } }
}
function pavement(k, e) { // trottoir et boutiques des tours proches
  const { cx, D } = City, { W, H } = R, Y = Math.round(streetY() + City.cy * .2); if (Y - 22 >= H) return; const L = lit(S), r = rng(47), AW = ['#c83a4a', '#2f8a6a', '#3a62b0', '#d0902a', '#8a4ab0'];
  for (const b of City.near) { const X = b.sx + PAD; for (let x = 0; x < b.w - 6;) { const w = Math.min(b.w - x, 16 + r() * 12 | 0), on = r() < .2 + .8 * L, c = AW[r() * 5 | 0], x1 = X + x; k.fillStyle = mix(D.bld[2], '#3a2c34', .5); k.fillRect(x1, Y - 20, w, 20); e.fillStyle = '#000'; e.fillRect(x1, Y - 20, w, 20); if (on) { e.globalAlpha = .8; e.fillStyle = ['#ffca7a', '#ffe9b8', '#9fe8ff'][r() * 3 | 0]; e.fillRect(x1 + 2, Y - 13, w - 8, 10); e.globalAlpha = 1; k.fillStyle = '#2a2028'; for (let q = 4; q < w - 8; q += 4) k.fillRect(x1 + q, Y - 6, 2, 3); } k.fillStyle = '#1a1620'; k.fillRect(x1 + w - 5, Y - 12, 4, 12); e.fillStyle = '#000'; for (let q = 0; q < w; q += 3) { k.fillStyle = (q / 3 | 0) % 2 ? '#ece4dc' : c; k.fillRect(x1 + q, Y - 18, Math.min(3, w - q), 4); e.fillRect(x1 + q, Y - 18, 3, 4); } if (r() < .5) { e.fillStyle = on ? '#ff5a3a' : '#3a1410'; e.fillRect(x1 + 1, Y - 13, 3, 4); } x += w + 1; } }
  for (let y = Y; y < H; y++) { k.fillStyle = mix(...(D.pave || ['#5a5c70', '#7a7c92']), (y - Y) / Math.max(1, H - Y)); k.fillRect(0, y, W, 1); } e.clearRect(0, Y, W, H - Y); k.fillStyle = '#a8acc0'; k.fillRect(0, Y, W, 1);
  for (let y = Y + 5, g = 5; y < H; y += g, g += 2) { k.fillStyle = mix((D.pave || ['#5a5c70'])[0], '#000000', .22); k.fillRect(0, y, W, 1); } for (let x = -20; x < W; x += 13) { k.fillStyle = '#4a4c60'; k.fillRect(Math.round(x + cx * .2), Y + 1, 1, H - Y); }
  for (let i = 0; i < W / 9; i++) { e.globalAlpha = .12 + .4 * L; e.fillStyle = D.neon[r() * 5 | 0]; const x = r() * W | 0, y = Y + 2 + r() * (H - Y) | 0; for (let j = 0; j < 4; j++) e.fillRect(x + (r() * 2 | 0), y + j * 2, 1 + r() * 4 | 0, 1); } e.globalAlpha = 1; // néons dans les flaques
}
function liveStreet(o, T) { // passants, vélos, voitures
  const { D, cx } = City, { W, H } = R, Y = Math.round(streetY() + City.cy * .2); if (City.d < 1 || Y >= H + 12) return; const t = calm ? 4 : T, b = (x, y, w, h, c) => { o.fillStyle = c; o.fillRect(Math.round(x), Math.round(y), w, h); }, wrap = (v, m) => ((v % m) + m) % m;
  if (!City.ground) for (let i = 0; i < 4; i++) { const d = i % 2 ? 1 : -1, q = .62 + i * .06, y = City.vy + (Y - City.vy) * q, x = wrap(d * t * (34 + i * 9) + i * 190, W + 160) - 80, c = ['#c83a4a', '#e8e4ec', '#3a62b0', '#e0b030'][i]; b(x, y - 7, 24, 5, c); b(x + 5, y - 11, 13, 4, '#1c2030'); b(x + 6, y - 10, 5, 3, '#7fa8c8'); b(x + 12, y - 10, 5, 3, '#7fa8c8'); b(x + 3, y - 3, 4, 3, '#0c0c14'); b(x + 17, y - 3, 4, 3, '#0c0c14'); b(d > 0 ? x + 23 : x, y - 6, 2, 2, '#fff8d8'); b(d > 0 ? x : x + 23, y - 6, 1, 2, '#ff3b4e'); o.globalAlpha = .22; for (let g = 1; g < 22; g++) b(d > 0 ? x + 24 + g : x - g, y - 6 + g * .08, 1, 2 + g * .12, '#fff4c8'); o.globalAlpha = 1; }
  for (let i = 0; i < 12; i++) { const d = i % 2 ? 1 : -1, x = wrap(d * t * (7 + i % 4 * 3) + i * 61, W + 40) - 20 + cx * .2, y = Y + 9 + (i * 5) % Math.max(4, H - Y - 4), c = ['#3a4a6a', '#6a3a4a', '#4a4458', '#2f5a50'][i % 4], w = Math.sin(t * 7 + i) > 0; b(x, y - 9, 4, 6, c); b(x, y - 13, 4, 4, '#d8b09a'); b(x, y - 14, 4, 2, i % 3 ? '#1c1620' : '#8a5a34'); b(x + (w ? 0 : 1), y - 3, 1, 3, '#14121c'); b(x + (w ? 3 : 2), y - 3, 1, 3, '#14121c'); if (i % 3 === 0) { const u = D.neon[i % 5]; b(x - 3, y - 17, 10, 1, u); b(x - 2, y - 18, 8, 1, mix(u, '#ffffff', .35)); b(x + 4, y - 16, 1, 8, '#a8a8b8'); } }
}

/* ---------- Parties animées, dessinées dans le calque lumineux ---------- */
function liveCity(em, s, T, L) {
  const { W, H, hz } = R, { D, cx, cy, vx, vy } = City, t = calm ? 3 : T;
  // carpe holographique
  if (L > .12 && City.d < 1) {
    const span = W + 120, dir = Math.floor(T * 7 / span) % 2 ? -1 : 1, px = (T * 7 + span * .45) % span - 60, X = (dir > 0 ? px : W - px) + cx * .6, Y = hz * .34 + cy * .6 + Math.sin(T * .35) * 6 - City.d * H * .4, z = Math.max(1, Math.min(1.9, hz / 62));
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
  if (!calm && !City.ground) lanes.forEach(([ax, ay, dir], j) => { if (City.d > 1.2 && ay > -.3) return; for (let i = 0; i < n; i++) {
    let u = (T * (.055 + j * .006) + i / n + j * .17) % 1; if (dir < 0) u = 1 - u;
    const q = 1 / (1 + (1 - u) * 11), x = vx + ax * W * q * 1.15 + cx * (1 - q * .8), y = vy + ay * hz * q * 1.3 + cy * (1 - q * .8), z = q > .6 ? 3 : q > .28 ? 2 : 1;
    em.globalAlpha = Math.min(1, .35 + q * 1.4); em.fillStyle = dir > 0 ? '#fff0d0' : '#ff4560'; em.fillRect(Math.round(x), Math.round(y), z, z > 2 ? 2 : 1);
    if (z > 1) { em.globalAlpha *= .35; for (let g = 1; g < z * 3; g++) { const w = q * (1 - g * .035 * dir); em.fillRect(Math.round(vx + ax * W * w * 1.15 + cx * (1 - w * .8)), Math.round(vy + ay * hz * w * 1.3 + cy * (1 - w * .8)), 1, 1); } }
  } }); em.globalAlpha = 1;
  // train : il passe, puis la voie reste vide un moment
  if (City.ground && !calm) { // reflets qui bougent, barque, lucioles
    const f = (streetY() - vy) / (H * (.84 + DROP.near * 2) - vy); if (City.kind === 'plage') { for (let i = 0; i < 46; i++) { const y = vy + Math.pow((i * 37 % 46) / 46, 1.5) * City.V * .45 * f, x = (i * 83.3 + Math.sin(T * .6 + i) * 5) % W; em.globalAlpha = (.12 + .4 * L) * Math.max(0, Math.sin(T * 1.6 + i * 2.1)); em.fillStyle = i % 4 ? '#ffe6c8' : D.neon[i % 5]; em.fillRect(x | 0, y | 0, 2 + i % 4, 1); } em.globalAlpha = 1; const gx = x => x - City.M + cx * .7, gy = y => vy + cy * .7 - 1 + y * f; for (const [o, sp, q] of [[40, 3, .06], [260, -2.2, .13], [150, 1.6, .22]]) { const x = ((o + T * sp) % (W * .8) + W * .8) % (W * .8) + W * .1, y = Math.round(gy(City.V * q)); if (City.shore(x + City.M) < City.V * q + 4) continue; em.fillStyle = '#16222e'; em.fillRect(x | 0, y - 2, 15, 3); em.fillStyle = '#ffd49a'; em.fillRect((x | 0) + 3, y - 4, 2, 1); em.fillRect((x | 0) + 8, y - 4, 2, 1); em.fillStyle = '#ff5a5a'; em.fillRect((x | 0) + 13, y - 5, 1, 1); }
      const P = City.pier, X = gx(P.x + 5), Y = gy(P.y) - P.r - 3, R0 = P.r, dot = (x, y, c, w = 1, a = 1) => { em.globalAlpha = a; em.fillStyle = c; em.fillRect(Math.round(x), Math.round(y), w, w); }; for (let i = 0; i < R0 + 3; i++) { dot(X - i * .5, Y + i, '#6a7088'); dot(X + i * .5, Y + i, '#565c74'); } // grande roue
      const hub = .15 + .85 * L; for (let a = 0; a < 6.283; a += .06) dot(X + Math.cos(a) * R0, Y + Math.sin(a) * R0, D.neon[Math.floor(a * 1.6 + T * .8) % 5], 1, hub); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + T * .12, ca = Math.cos(a), sa = Math.sin(a); for (let q = 3; q < R0; q += 2) dot(X + ca * q, Y + sa * q, D.neon[i % 5], 1, .6 * hub * ((q + (T * 9 | 0)) % 6 < 4 ? 1 : .3)); dot(X + ca * R0 - 1, Y + sa * R0, i % 2 ? '#fff0c8' : D.neon[i % 5], 3, hub); } dot(X - 1, Y - 1, '#ffffff', 3, hub);
      const F = City.light, fx = gx(F.x), fy = gy(F.y) - 17, A = T * .7; for (const d of [0, Math.PI]) { const w = Math.cos(A + d), n = 16 + 60 * Math.abs(w); for (let q = 3; q < n; q++) { em.globalAlpha = .3 * (1 - q / n); em.fillStyle = '#fff4c8'; em.fillRect(Math.round(fx + Math.sign(w) * q), Math.round(fy - q * .06), 1, 2 + (q * .07 | 0)); } } em.globalAlpha = 1; }
    if (City.kind === 'parc') for (let i = 0; i < 40; i++) { em.globalAlpha = Math.max(0, Math.sin(T * 1.7 + i * 1.3)) * (.3 + .6 * L); em.fillStyle = '#e8ff8a'; em.fillRect((i * 71.7 + Math.sin(T * .5 + i) * 12) % W | 0, vy + 8 + (i * 53.1 + Math.cos(T * .4 + i) * 8) % (H - vy) | 0, 1, 1); } em.globalAlpha = 1; }
  if (!City.ground && !calm && L > .2) { const p = (T * 62) % (W * 3.4 + 260) - 130, y = Math.round(City.rail + cy * .4 - dropY('rail')) - 6; for (let c = 0; c < 5; c++) { const X = Math.round(p - c * 25 + cx * .4); if (X > W || X < -24) continue; em.fillStyle = '#24354a'; em.fillRect(X, y, 24, 6); em.fillStyle = '#ffe2a8'; for (let i = 0; i < 5; i++) em.fillRect(X + 2 + i * 4, y + 1, 3, 2); em.fillStyle = D.neon[0]; em.fillRect(X, y + 4, 24, 1); } }
  if (!City.ground && !calm && City.d > .02) { const y = Math.round(City.rail + H * .52 + cy * .4 - dropY('rail')); if (y > -10 && y < H) for (let i = 0; i < 4 + L * 12; i++) { const d = i % 2 ? 1 : -1, x = ((d * T * (38 + i % 5 * 7) + i * 67) % (W + 40) + W + 40) % (W + 40) - 20; em.fillStyle = '#1c2230'; em.fillRect(Math.round(x), y - 3, 9, 3); em.fillStyle = d > 0 ? '#fff4d0' : '#ff4560'; em.fillRect(Math.round(x + (d > 0 ? 8 : 0)), y - 2, 2, 1); em.globalAlpha = .4; em.fillRect(Math.round(x + (d > 0 ? 10 : -7)), y - 2, 7, 1); em.globalAlpha = 1; } } // voie express
}
// Enseignes capricieuses et écrans des tours proches
function liveNear(em, T) {
  const t = calm ? 3 : T; liveStreet(em, T);
  const low = City.d > .9 ? streetY() - 21 : 1e9; // rien ne s'allume devant les boutiques ni le trottoir
  for (const b of City.near) {
    for (const q0 of b.F.shaky) { const q = { ...q0, x: q0.x + b.sx, y: q0.y + b.sy }; if (q.y + q.h > low) continue; const v = (t + q.ph) % 9; if (calm || v > .9 || (v > .25 && v < .5)) paintSign(em, q); else { em.globalAlpha = .18; paintSign(em, q); em.globalAlpha = 1; } }
    for (const q0 of b.F.screens) { const q = { ...q0, x: q0.x + b.sx, y: q0.y + b.sy }; if (q.y + q.h > low) continue;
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
function foreground(o) { const f = City.front; o.imageSmoothingEnabled = true; o.drawImage(f, -City.cx * .8 - City.M * 2, -City.cy * .8 - 4 - City.d * R.H * .1, f.width * 2, f.height * 2); o.imageSmoothingEnabled = false; }
