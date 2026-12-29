// La ville : trois rangs de tours, du plus lointain au plus proche, couvertes d'enseignes.
// Le décor fixe est peint une fois (bg = façades, bgE = néons) ; écrans, enseignes capricieuses, train et carpe sont animés.
const KANA = { // 5x5, une ligne par groupe de 5
  'ラ': '0111000000111110000100110', 'ー': '0010000100001000010000100', 'メ': '0000101010001000101010000', 'ン': '1000101001000010001011100',
  'ゼ': '0101111110010100100000111', 'ロ': '1111110001100011000111111', 'ホ': '0010011111001001010110101', 'テ': '0111000000111110010001000', 'ル': '0101001010010100101110010',
  'ヒ': '1000010011111001000001111', 'カ': '0010011111010010100110011', 'リ': '1001010010100100001000100', 'ハ': '0000001010010101000110001', 'ナ': '0010011111001000010001000',
  'ネ': '0010011111000100111010101', 'オ': '0001011111001100101010010', 'サ': '0101011111010100001000100', 'ケ': '0100001111100100001000100', 'デ': '0110100000111110010001000', 'キ': '0010011111001001111100100',
  'ミ': '1111000000011100000011111', 'イ': '0001000100011001010000100', 'ト': '0100001000011100100001000', 'ョ': '0000001110000100111001110',
};
const WORDS = ['ラーメン', 'ゼロ', 'ホテル', 'ヒカリ', 'ハナ', 'ネオン', 'サケ', 'デンキ', 'ミライ', 'トーキョー'];
const City = { screens: [], shaky: [], glows: [] };

function kana(k, ch, x, y, z) { const g = KANA[ch]; for (let i = 0; i < 25; i++) if (g[i] === '1') k.fillRect(x + (i % 5) * z, y + (i / 5 | 0) * z, z, z); }
function paintSign(k, s) { // tubes et lettres, sans le panneau
  k.fillStyle = s.col;
  if (s.frame) { k.fillRect(s.x, s.y, s.w, 1); k.fillRect(s.x, s.y + s.h - 1, s.w, 1); k.fillRect(s.x, s.y, 1, s.h); k.fillRect(s.x + s.w - 1, s.y, 1, s.h); }
  k.fillStyle = s.ink;
  [...s.word].forEach((c, i) => s.hor ? kana(k, c, s.x + 2 + i * 6 * s.z, s.y + 2, s.z) : kana(k, c, s.x + 2, s.y + 2 + i * 6 * s.z, s.z));
}

function drawCity(s, L) {
  const D = DISTRICTS[s.district % DISTRICTS.length], { W, H, hz } = R, k = buf.bg, e = buf.bgE, r = rng(23 + s.district * 97);
  const pick = a => a[r() * a.length | 0], NEON = D.neon, on = .34 + .66 * L; // une partie des enseignes marche toujours
  City.screens = []; City.shaky = []; City.glows = [];
  k.globalAlpha = 1; k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, W, H); e.clearRect(0, 0, W, H);

  // ciel tramé, puis lueur de la rue tout en bas
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], bands = 14, hot = mix(D.sky[1], D.sky[2], .4 + .5 * L);
  const cols = Array.from({ length: bands + 2 }, (_, i) => { const t = Math.min(1, i / bands); return t < .55 ? mix(D.sky[0], D.sky[1], t / .55) : mix(D.sky[1], hot, (t - .55) / .45); });
  for (let y = 0; y < H; y++) { const v = Math.min(1, Math.pow(y / (H * .9), .8)) * bands, f = v | 0; k.fillStyle = cols[f]; k.fillRect(0, y, W, 1); k.fillStyle = cols[f + 1]; for (let x = 0; x < W; x++) if ((v - f) * 16 > B4[(y % 4) * 4 + x % 4]) k.fillRect(x, y, 1, 1); }
  // lune énorme derrière les tours
  const mr = Math.round(Math.min(40, hz * .34)), mx = Math.round(W * .56), my = Math.round(hz * .42);
  for (let y = -mr; y <= mr; y++) for (let x = -mr; x <= mr; x++) if (x * x + y * y <= mr * mr) { const t = (y + mr) / (2 * mr); if (t > .55 && (y + 99) % 5 === 0) continue; k.fillStyle = mix(mix('#ffffff', D.sky[2], .25), D.sky[2], Math.round(t * 5) / 5); k.fillRect(mx + x, my + y, 1, 1); }

  const hide = (x, y, w, h) => { const f = q => q.x + q.w <= x || q.x >= x + w || q.y + q.h <= y; e.clearRect(x, y, w, h); for (const n of ['screens', 'shaky', 'glows']) City[n] = City[n].filter(f); };
  const halo = (x, y, rad, col, a) => { k.globalCompositeOperation = 'lighter'; k.globalAlpha = a; k.drawImage(lightSpr(col), x - rad, y - rad, rad * 2, rad * 2); k.globalAlpha = 1; k.globalCompositeOperation = 'source-over'; };
  const sign = (z, x, y, word, hor, big, base) => {
    const m = big ? 2 : 1, n = [...word].length, w = hor ? n * 6 * m + 3 : 5 * m + 4, h = hor ? 5 * m + 4 : n * 6 * m + 3, col = pick(NEON), lit = r() < on, solid = r() < .3;
    if (x > -w && x < W) x = Math.max(1, Math.min(W - w - 1, x)); // jamais coupée par le bord de l'écran
    k.fillStyle = mix(base, '#000000', .55); k.fillRect(x, y, w, h);
    k.fillStyle = mix(base, '#000000', .2); for (let a = y + 3; a < y + h; a += 9) if (!hor) k.fillRect(x - 1, a, 1, 1);
    const q = { x, y, w, h, z: m, word, hor, frame: r() < .6, col, ink: mix(col, '#ffffff', .45) };
    if (!lit) { const d = mix(base, col, .22); paintSign(k, { ...q, col: d, ink: d }); return; }
    if (solid) { e.fillStyle = col; e.fillRect(x, y, w, h); q.ink = mix(base, '#000000', .5); q.frame = false; }
    if (z < 2) e.globalAlpha = z ? .85 : .5;
    if (z === 2 && !solid && r() < .16) City.shaky.push({ ...q, ph: r() * 40 }); else paintSign(e, q);
    e.globalAlpha = 1;
    halo(x + w / 2, y + h / 2, Math.max(w, h) * (z === 2 ? 1.25 : .9), col, z === 2 ? .3 : .18);
    if (z === 2) City.glows.push({ x, y, w, h, col });
  };

  const tower = (z, X, w, top) => {
    const c = mix(D.bld[z], '#000000', r() * .18), hi = mix(c, D.sky[2], .2 + .14 * L), lo = mix(c, '#000000', .3);
    hide(X, top, w, H - top);
    k.fillStyle = c; k.fillRect(X, top, w, H - top);
    k.fillStyle = lo; k.fillRect(X + w - Math.ceil(w * .22), top, Math.ceil(w * .22), H - top); k.fillStyle = hi; k.fillRect(X, top, 1, H - top); k.fillRect(X, top, w, 1);
    // sommet
    const t = r(), a = X + (w >> 1);
    if (t < .35) { const n = 6 + (r() * 12 | 0); k.fillStyle = c; k.fillRect(a, top - n, 1, n); k.fillRect(a - 2, top - (n >> 1), 5, 1); e.fillStyle = '#ff3b4e'; e.fillRect(a, top - n - 1, 1, 1); }
    else if (t < .6) { for (let i = 1; i < 4; i++) { const q = i * Math.max(2, w >> 3); if (w - 2 * q > 2) { hide(X + q, top - i * 5, w - 2 * q, 5); k.fillStyle = c; k.fillRect(X + q, top - i * 5, w - 2 * q, 5); k.fillStyle = hi; k.fillRect(X + q, top - i * 5, w - 2 * q, 1); } } }
    else if (t < .8 && w > 10) { k.fillStyle = lo; k.fillRect(X + 3, top - 5, 7, 5); k.fillStyle = hi; k.fillRect(X + 3, top - 5, 7, 1); }
    if (z && r() < .55) { e.fillStyle = pick(NEON); e.globalAlpha = r() < on ? .9 : .12; e.fillRect(X, top, w, 1); if (r() < .5) e.fillRect(X + w - 1, top, 1, Math.min(H, 20 + r() * 60 | 0)); e.globalAlpha = 1; }
    // fenêtres : points, bandes ou balcons
    const style = r(), wc = pick(D.win), sy = [3, 4, 5][z], sx = [2, 3, 4][z], ww = z === 2 ? 2 : 1, den = .14 + .6 * L;
    for (let y = top + 3, f = 0; y < H; y += sy, f++) {
      if (z && style > .72) { k.fillStyle = f % 2 ? lo : hi; k.fillRect(X + 1, y + sy - 1, w - 2, 1); }
      const band = style < .25 && r() < .4;
      for (let x = X + 2; x < X + w - 2; x += band ? 1 : sx) {
        const v = r(), o = r(), wh = z ? 2 : 1, wd = band ? 1 : ww;
        if (v < den * (band ? 1.4 : 1)) { const q = o > .88 ? pick(NEON) : o > .8 ? pick(D.win) : wc; k.fillStyle = mix(c, q, [.35, .5, .6][z]); k.fillRect(x, y, wd, wh); if (o > .6) { e.globalAlpha = [.25, .45, .7][z]; e.fillStyle = q; e.fillRect(x, y, wd, wh); e.globalAlpha = 1; } }
        else { k.fillStyle = lo; k.fillRect(x, y, wd, wh); }
      }
      if (z === 2 && r() < .12) { k.fillStyle = hi; k.fillRect(X + 2 + r() * Math.max(1, w - 8) | 0, y + 3, 4, 2); }
    }
    if (!z) { if (r() < .3 && w > 9) sign(0, X + 2, Math.max(2, top + 6), pick(WORDS.filter(q => q.length < 4)), false, false, c); return; }
    // enseignes, étage par étage jusqu'en bas
    let y = Math.max(z === 2 ? 26 : 14, top + 5 + r() * 8);
    while (y < H - 8) {
      const v = r(), word = pick(WORDS), n = [...word].length, left = r() < .5;
      if (z === 2 && v < .2 && w > 20) { // écran géant
        const sw = Math.min(w - 4, 34), sh = 20 + (r() * 10 | 0), x = X + 2 + (r() * (w - 3 - sw) | 0); k.fillStyle = '#05070d'; k.fillRect(x - 1, y - 1 | 0, sw + 2, sh + 2);
        if (r() < on + .15) { const col = pick(NEON); City.screens.push({ x, y: y | 0, w: sw, h: sh, col, col2: pick(NEON), kind: r() * 4 | 0, ph: r() * 9 }); City.glows.push({ x, y: y | 0, w: sw, h: sh, col }); halo(x + sw / 2, y + sh / 2, 34, col, .3); } y += sh + 6;
      } else if (v < .34 && n * 6 + 5 < w) { sign(z, X + (w - n * 6 - 3 >> 1), y | 0, word, true, false, c); y += 13; }
      else if (z === 2 && v < .6 && w > 22) { sign(z, left ? X + 2 : X + w - 15, y | 0, word, false, true, c); y += n * 12 + 7; }
      else if (v < .9) { sign(z, left ? X - (z === 2 ? 4 : 1) : X + w - (z === 2 ? 5 : 8), y | 0, word, false, false, c); y += n * 6 + 6; }
      else y += 12;
      if (z === 1) y += 8 + r() * 26;
    }
  };
  const fog = (a, b) => { const [q, v, u] = rgb(hot); const g = k.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgba(${q},${v},${u},${a * .25})`); g.addColorStop(.45, `rgba(${q},${v},${u},${a})`); g.addColorStop(1, `rgba(${q},${v},${u},${b})`); k.fillStyle = g; k.fillRect(0, 0, W, H); };

  for (let x = -5; x < W;) { const w = 9 + r() * 9 | 0; tower(0, x, w, Math.round(hz * (-.02 + r() * .62))); x += w + (r() * 5 | 0); }
  fog(.2, .5);
  for (let x = -8; x < W;) { const w = 15 + r() * 13 | 0; tower(1, x, w, Math.round(hz * (.04 + r() * .66))); x += w + (r() * 9 | 0); }
  // voie du train aérien
  const ty = City.rail = Math.round(hz - 17); hide(0, ty, W, 2); k.fillStyle = mix(D.bld[2], '#8fa6b8', .3); k.fillRect(0, ty, W, 1); k.fillStyle = D.bld[2]; k.fillRect(0, ty + 1, W, 2); for (let x = 9; x < W; x += 37) { k.fillRect(x, ty, 3, H - ty); }
  fog(.1, .45);
  // tours proches, de part et d'autre du toit
  const side = (a, b) => { let x = a; if (b - a < 48) return tower(2, a, b - a, Math.round(hz * (-.1 + r() * .35))); while (x < b) { const room = b - x, w = Math.min(room, 24 + (r() * 16 | 0)); if (w < 9) break; const low = b - a > 90 && r() < .3; tower(2, x, w, Math.round(low ? hz + 10 + r() * (H - hz) * .45 : hz * (-.15 + r() * .6))); x += w + 3 + (r() * 9 | 0); } };
  const [x0, x1] = roofX(); side(x0 < 53 ? 0 : -9, x0 - 5); side(x1 + 5, W - x1 < 53 ? W : W + 9);
  // câbles et lanternes tendus au-dessus de la serre
  for (const [ay, by, sag, li] of [[.34, .22, 12, 1], [.12, .3, 9, 0]]) for (let x = x0 - 9; x <= x1 + 8; x++) {
    const t = (x - x0 + 9) / (x1 - x0 + 17), y = Math.round(hz * (ay + (by - ay) * t) + sag * 4 * t * (1 - t)); k.fillStyle = '#05070d'; k.fillRect(x, y, 1, 1);
    if (li && (x - x0 + 90) % 13 === 0) { e.fillStyle = '#ff4a3d'; e.fillRect(x - 1, y + 2, 3, 3); e.fillStyle = '#ffd08a'; e.fillRect(x, y + 3, 1, 1); k.fillRect(x - 1, y + 1, 3, 1); k.fillRect(x - 1, y + 5, 3, 1); }
  }
  City.glows = City.glows.filter(g => g.y + g.h > hz * .5 && g.x + g.w > x0 - 45 && g.x < x1 + 45).slice(0, 12);
}

/* ---------- Parties animées, dessinées dans le calque lumineux ---------- */
function liveCity(em, s, T, L) {
  const { W, H, hz } = R, D = DISTRICTS[s.district % DISTRICTS.length], t = calm ? 3 : T;
  for (const q of City.shaky) { const v = (t + q.ph) % 9; if (calm || v > .9 || (v > .25 && v < .5)) paintSign(em, q); else { em.globalAlpha = .18; paintSign(em, q); em.globalAlpha = 1; } }
  for (const q of City.screens) {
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
  // voitures volantes sur plusieurs niveaux
  const n = calm ? 0 : 7 + Math.round(L * 9);
  for (let i = 0; i < n; i++) { const sp = 8 + (i * 7) % 23, x = (T * sp + i * 71) % (W + 40) - 20, back = i % 2, X = Math.round(back ? W - x : x), Y = Math.round(H * (.09 + ((i * .137) % .8)) + Math.sin(T * .4 + i) * 2); em.fillStyle = '#fff0d0'; em.fillRect(X, Y, 2, 1); em.fillStyle = back ? '#ff4560' : '#7fe9ff'; em.fillRect(X + (back ? 2 : -2), Y, 2, 1); }
  // train : il passe, puis la voie reste vide un moment
  if (!calm) { const p = (T * 62) % (W * 3.4 + 260) - 130, y = City.rail - 6; for (let c = 0; c < 5; c++) { const X = Math.round(p - c * 25); if (X > W || X < -24) continue; em.fillStyle = '#24354a'; em.fillRect(X, y, 24, 6); em.fillStyle = '#ffe2a8'; for (let i = 0; i < 5; i++) em.fillRect(X + 2 + i * 4, y + 1, 3, 2); em.fillStyle = D.neon[0]; em.fillRect(X, y + 4, 24, 1); } }
  // carpe holographique
  if (L > .12) {
    const span = W + 120, dir = Math.floor(T * 7 / span) % 2 ? -1 : 1, px = (T * 7 + span * .45) % span - 60, X = dir > 0 ? px : W - px, Y = hz * .34 + Math.sin(T * .35) * 6, z = Math.max(1, Math.min(1.9, hz / 62));
    for (let i = 0; i < 46 * z; i++) {
      const q = i / (46 * z), body = q < .72 ? Math.sin(Math.PI * Math.pow(q / .72, .6)) * 7 * z + .5 : (q - .72) * 20 * z, off = Math.sin(q * 5 - T * 2.4) * (1 + q * 5) * z, x = Math.round(X - dir * i);
      for (let y = -Math.round(body); y <= body; y++) { const Yy = Math.round(Y + off + y); if (Yy % 3 === 0) continue; const patch = Math.sin(q * 19) + Math.cos(y * .7 + q * 9) > .35; em.globalAlpha = Math.min(.62, .3 + L * .4); em.fillStyle = q > .72 ? '#e8604f' : patch ? '#ff2a2a' : '#d9a79c'; em.fillRect(x, Yy, 1, 1); }
      if (i === Math.round(5 * z)) { em.globalAlpha = 1; em.fillStyle = '#ffffff'; em.fillRect(x, Math.round(Y + off - 2 * z), 2, 1); }
      if (q > .24 && q < .36) { em.fillStyle = '#ff9a8a'; em.fillRect(x, Math.round(Y + off + body + (q - .24) * 40 * z), 1, 2); em.fillRect(x, Math.round(Y + off - body - (q - .24) * 26 * z), 1, 2); }
    }
    em.globalAlpha = 1;
  }
}
