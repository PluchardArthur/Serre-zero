// Essai de vue de dessus (branche « vue-dessus »). Reprend les points d'accroche de l'essai isométrique :
// isoP devient une projection à la verticale, les losanges deviennent des carrés.
const TOP = true, CS = 30; // une case : un carré de 30
isoP = (u, v, z = 0) => [R.ix + u * CS, R.iy + v * CS - z];

/* ---------- Les plantes vues d'en haut ---------- */
// On fait tourner la silhouette autour de sa tige : à la distance r du centre, on voit le pixel le plus haut de la colonne r.
const topCache = new WeakMap();
function topSpr(sp, k) {
  let t = topCache.get(sp); if (t) return t;
  const w = sp.A.width, h = sp.A.height, src = c => c.getContext('2d').getImageData(0, 0, w, h).data, A = src(sp.A), E = src(sp.E), H2 = h + 18, out = { A: mk(w, H2), E: mk(w, H2) };
  const heads = []; let far = 0; // heads[côté][r] : index du pixel visible
  for (const s of [-1, 1]) { const col = []; for (let r = 0; r <= 16; r++) { const x = OX + s * r; let found = -1; if (x >= 0 && x < w) for (let y = 0; y < h; y++) if (A[(y * w + x) * 4 + 3] > 120 || E[(y * w + x) * 4 + 3] > 120) { found = (y + (r % 3 === 1 && y + 2 < h ? 2 : 0)) * w + x; break; } col.push(found); if (found >= 0) far = Math.max(far, r); } heads.push(col); }
  const da = new ImageData(w, H2), de = new ImageData(w, H2), petals = 5 + k % 4, turn = k * 1.7, grow = far < 8 ? far / 8 + .35 : 1, R2 = Math.min(13, Math.max(3, far * (far < 8 ? 1.5 : 1)));
  for (let y = OY - 14; y <= OY + 14; y++) for (let x = OX - 14; x <= OX + 14; x++) {
    if (x < 0 || y < 0 || x >= w || y >= H2) continue; const dx = x - OX, dy = y - OY, a = Math.atan2(dy, dx), wave = Math.cos(petals * a + turn), d = Math.hypot(dx, dy) * (1 + .2 * (1 - wave) - .12); if (d > R2 + .3 || !far) continue;
    const r = Math.min(16, Math.round(d / R2 * far)), side = wave > .2 ? 0 : 1; let p = heads[side][r]; if (p < 0) p = heads[1 - side][r]; if (p < 0) continue;
    const light = (1 - .18 * Math.sin(a + .8) * (d / R2) - (wave < -.5 ? .25 : 0)) * (d > R2 - 1.1 ? .6 : 1), i = (y * w + x) * 4, j = p * 4;
    for (let c = 0; c < 3; c++) { da.data[i + c] = A[j + c] * light; de.data[i + c] = E[j + c]; } da.data[i + 3] = A[j + 3]; de.data[i + 3] = E[j + 3] * .85;
  }
  out.A.getContext('2d').putImageData(da, 0, 0); out.E.getContext('2d').putImageData(de, 0, 0); topCache.set(sp, out); return out;
}
let TDRONES = null;
function topDrone(f) {
  if (!TDRONES) TDRONES = [0, 1, 2].map(n => {
    const A = mk(23, 23), E = mk(23, 23), a = A.getContext('2d'), e = E.getContext('2d'), b = (x, y, w, h, c, k = a) => { k.fillStyle = c; k.fillRect(x, y, w, h); };
    for (let i = -6; i <= 6; i++) { b(11 + i, 11 + i, 2, 2, '#5a7386'); b(11 + i, 11 - i, 2, 2, '#5a7386'); }
    for (const [x, y] of [[5, 5], [17, 5], [5, 17], [17, 17]]) { b(x - 1, y - 1, 3, 3, '#33475a'); if (n < 2) { if (n) { b(x - 4, y, 9, 1, '#c4d8e2'); } else b(x, y - 4, 1, 9, '#c4d8e2'); } else b(x - 3, y - 3, 7, 1, '#8fa6b8'); }
    b(8, 8, 7, 7, '#b7cad6'); b(9, 9, 5, 5, '#e0eef4'); b(10, 10, 3, 3, '#123c4e'); b(11, 11, 1, 1, '#7ff6ff', e); b(5, 5, 1, 1, '#ff5a7a', e); b(17, 5, 1, 1, '#ff5a7a', e);
    return { A, E };
  });
  return TDRONES[f];
}

/* ---------- La ville vue d'en haut, puis notre toit ---------- */
function topDrawRoof(s) {
  const k = buf.st, e = buf.stE, { W, H, n, bx, by } = R, D = DISTRICTS[s.district % DISTRICTS.length], L = lit(s), fl = s.fl, S2 = ISO_SKIN[fl], r = rng(11 + s.district);
  k.clearRect(0, 0, W, H); e.clearRect(0, 0, W, H);
  const b = (x, y, w, h, c) => { k.fillStyle = c; k.fillRect(x | 0, y | 0, w, h); e.clearRect(x | 0, y | 0, w, h); }, l = (x, y, w, h, c, a = 1) => { e.globalAlpha = a; e.fillStyle = c; e.fillRect(x | 0, y | 0, w, h); e.globalAlpha = 1; };
  const G = n * CS, x0 = bx - 14, y0 = by - 14, SZ = G + 28;
  R.room = { a0: x0, a1: x0 + SZ, top: y0, hz: by, end: y0 + SZ };

  // les rues, puis les toits des voisins
  b(0, 0, W, H, '#151e2b');
  const BW = 46, BH = 40, ST = 13, ox = ((bx - 60) % (BW + ST)) - (BW + ST), oy = ((by - 60) % (BH + ST)) - (BH + ST);
  for (let X = ox; X < W; X += BW + ST) for (let i = 6; i < H; i += 12) { b(X + BW + 6, i, 1, 5, '#5a6a7c'); }
  for (let Y = oy; Y < H; Y += BH + ST) for (let i = 4; i < W; i += 12) { b(i, Y + BH + 6, 5, 1, '#5a6a7c'); }
  for (let Y = oy; Y < H; Y += BH + ST) for (let X = ox; X < W; X += BW + ST) {
    const c = ['#334456', '#3d4a60', '#2c3b4c', '#46425a', '#2f4a4e'][r() * 5 | 0];
    b(X + 3, Y + 3, BW, BH, '#0a1018'); b(X, Y, BW, BH, c); b(X, Y, BW, 1, '#8fa6b8'); b(X, Y, 1, BH, '#6d8496'); b(X, Y + BH - 4, BW, 4, '#1b2936');
    for (let x = X + 3; x < X + BW - 4; x += 6) { b(x, Y + BH - 3, 3, 2, '#0e1822'); if (r() < .04 + .6 * L) l(x, Y + BH - 3, 3, 2, D.win[r() * 3 | 0], .8); }
    for (let i = 0; i < 3; i++) { const x = X + 4 + r() * (BW - 18), y = Y + 4 + r() * (BH - 20), t = r() * 4 | 0;
      if (t === 0) { b(x, y, 9, 9, '#7f96a6'); b(x + 2, y + 2, 5, 5, '#26384a'); b(x + 4, y + 2, 1, 5, '#8fa6b8'); } // climatiseur
      else if (t === 1) { b(x + 2, y, 6, 10, '#6a7c8c'); b(x, y + 2, 10, 6, '#6a7c8c'); b(x + 3, y + 3, 4, 4, '#93a8b8'); } // citerne
      else if (t === 2) { b(x, y, 12, 8, '#123444'); l(x + 1, y + 1, 10, 6, D.neon[r() * D.neon.length | 0], .08 + .35 * L); } // verrière allumée
      else { b(x, y, 10, 10, '#1f5a36'); b(x + 2, y + 2, 4, 4, '#3f8a4a'); b(x + 6, y + 5, 3, 3, '#6fb062'); } }
    if (r() < .45) { const col = D.neon[r() * D.neon.length | 0], v = r() < .5; l(v ? X + BW - 2 : X + 6, v ? Y + 6 : Y - 1, v ? 2 : 22, v ? 22 : 2, col, .25 + .7 * L); }
  }
  // lampadaires et reflets dans les rues
  for (let Y = oy; Y < H; Y += BH + ST) for (let X = ox; X < W; X += BW + ST) { l(X + BW + 5, Y + BH + 5, 3, 3, '#ffdf9e', .35 + .6 * L); l(X + BW + 2, Y + BH + 8, 9, 1, '#ffdf9e', .15); }

  // notre toit : l'ombre portée, la façade côté sud, la dalle et le parapet
  k.fillStyle = 'rgba(0,4,12,.55)'; k.fillRect(x0 + 10, y0 + 12, SZ + 6, SZ + 12);
  b(x0, y0 + SZ, SZ, 20, S2.l); for (let x = x0 + 4; x < x0 + SZ - 6; x += 9) for (const y of [y0 + SZ + 3, y0 + SZ + 11]) { b(x, y, 6, 5, '#1b2936'); if (r() < .05 + .65 * L) l(x, y, 6, 5, D.win[r() * 3 | 0], .75); }
  b(x0, y0, SZ, SZ, S2.top);
  for (let i = 0; i <= SZ; i += 15) { b(x0 + i, y0, 1, SZ, S2.joint); b(x0, y0 + i, SZ, 1, S2.joint); }
  for (let i = 0; i < SZ * SZ / 60; i++) { k.fillStyle = r() > .5 ? '#ffffff22' : '#00000033'; k.fillRect(x0 + r() * SZ | 0, y0 + r() * SZ | 0, 1, 1); }
  for (const [x, y, w, h] of [[x0, y0, SZ, 4], [x0, y0 + SZ - 4, SZ, 4], [x0, y0, 4, SZ], [x0 + SZ - 4, y0, 4, SZ]]) b(x, y, w, h, S2.edge);
  b(x0, y0 + SZ - 1, SZ, 1, '#22303c'); l(x0 + 2, y0 + SZ + 18, SZ - 4, 1, D.neon[0], .3 + .6 * L);
  // poteaux de la verrière aux quatre coins, guirlande de veilleuses sur le parapet
  for (const [x, y] of [[x0, y0], [x0 + SZ - 6, y0], [x0, y0 + SZ - 6], [x0 + SZ - 6, y0 + SZ - 6]]) { b(x, y, 6, 6, '#22303c'); b(x + 1, y + 1, 4, 4, '#c4d8e2'); }
  if (!fl) for (let i = 10; i < SZ - 8; i += 12) for (const [x, y] of [[x0 + i, y0 + 1], [x0 + i, y0 + SZ - 3], [x0 + 1, y0 + i], [x0 + SZ - 3, y0 + i]]) l(x, y, 2, 2, '#ffdf9e');

  // cuves
  const [rim, dk, md, water, glint] = S2.tub;
  for (let i = 0; i < N * N; i++) {
    if (!isOpen(s, i)) continue; const x = R.gx + (i % N) * CS + 1, y = R.gy + ((i / N) | 0) * CS + 1, w = CS - 2;
    k.fillStyle = 'rgba(0,6,14,.4)'; k.fillRect(x + 2, y + 2, w, w); b(x, y, w, w, rim); b(x, y + w - 2, w, 2, dk); b(x + w - 2, y, 2, w, md);
    b(x + 3, y + 3, w - 6, w - 6, water); b(x + 3, y + 3, w - 6, 2, '#00000066'); b(x + 3, y + 3, 2, w - 6, '#00000066'); b(x + 7, y + 9, 6, 1, glint); b(x + 15, y + 18, 7, 1, glint);
    l(x + w - 5, y + w - 2, 3, 1, fl === 2 ? '#5a3a20' : '#1b6f86');
  }
  // décorations sur les rebords gauche et droit
  if (!fl) s.deco.forEach((d, i) => { const j = i >> 1, y = y0 + 12 + j * Math.min(22, (SZ - 26) / 8); drawDeco(k, e, d, Math.round(i % 2 ? x0 + SZ - 7 : x0 - 2), Math.round(y)); });
}
