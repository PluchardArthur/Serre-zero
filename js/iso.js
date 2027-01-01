// Essai de direction artistique en vue isométrique (branche « isometrie »). ?iso=0 rend la vue d'avant.
const ISO = !/[?&]iso=0/.test(location.search), TW = 36, TH = 18; // une case : un losange de 36 sur 18
// Point de la grille (u : colonne, v : ligne, en cases) vers l'écran, z pixels au-dessus du sol.
const isoP = (u, v, z = 0) => [R.ix + (u - v) * TW / 2, R.iy + (u + v) * TH / 2 - z];
const cellUV = i => [i % N, (i / N) | 0];

// Polygone plein en pixels nets (sans lissage), ligne par ligne.
function poly(k, pts, col) {
  k.fillStyle = col; const ys = pts.map(p => p[1]), y0 = Math.round(Math.min(...ys)), y1 = Math.round(Math.max(...ys));
  for (let y = y0; y < y1; y++) {
    const m = y + .5, xs = [];
    for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) { const [x, Y] = pts[a], [X, Z] = pts[b]; if ((Y > m) !== (Z > m)) xs.push(x + (m - Y) / (Z - Y) * (X - x)); }
    xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) { const a = Math.round(xs[i]), b = Math.round(xs[i + 1]); if (b > a) k.fillRect(a, y, b - a, 1); }
  }
}
function line(k, [x, y], [X, Y], col, w = 1) { k.fillStyle = col; const n = Math.max(1, Math.ceil(Math.max(Math.abs(X - x), Math.abs(Y - y)))); for (let j = 0; j <= n; j++) k.fillRect(Math.round(x + (X - x) * j / n), Math.round(y + (Y - y) * j / n), w, w); }
// Les quatre coins d'une case (haut, droite, bas, gauche), rentrés de m case.
const dia = (c, r, m = 0, z = 0) => [isoP(c + m, r + m, z), isoP(c + 1 - m, r + m, z), isoP(c + 1 - m, r + 1 - m, z), isoP(c + m, r + 1 - m, z)];
function isoOutline(k, i, col, m = .04) { const [c, r] = cellUV(i), q = dia(c, r, m); q.forEach((p, j) => line(k, p, q[(j + 1) % 4], col)); }
function isoCorners(k, i, col, m = .04, t = 1) { const [c, r] = cellUV(i), q = dia(c, r, m); k.fillStyle = col; q.forEach((p, j) => { for (const o of [q[(j + 1) % 4], q[(j + 3) % 4]]) line(k, p, [p[0] + (o[0] - p[0]) * .25, p[1] + (o[1] - p[1]) * .25], col, t); }); }

/* ---------- Décor : la tour, le toit, la serre et ses cuves ---------- */
const ISO_SKIN = [ // par étage : dalle, joints, face gauche, face droite, liseré
  { top: '#7189a0', joint: '#5a7288', l: '#33475a', r: '#475e73', edge: '#b7ccd8', tub: ['#c3d6e0', '#6d8598', '#8fa7b8', '#123c4e', '#2a7488'] },
  { top: '#6aa0a4', joint: '#4f8488', l: '#2f5a62', r: '#44747c', edge: '#c4e4e8', tub: ['#e09a58', '#7a4222', '#b0683a', '#125468', '#6fd8e8'] },
  { top: '#9a6e46', joint: '#7a5232', l: '#4c3028', r: '#6e483a', edge: '#e0b894', tub: ['#c89a64', '#5a3a20', '#8a6038', '#33221a', '#6a4a30'] },
];
function isoDrawRoof(s) {
  const k = buf.st, e = buf.stE, { W, H, n, bx } = R, D = DISTRICTS[s.district % DISTRICTS.length], L = lit(s), fl = s.fl, S2 = ISO_SKIN[fl], r = rng(5);
  k.clearRect(0, 0, W, H); e.clearRect(0, 0, W, H);
  const o = AREA[R.lv][0], z = o + n, m = .55; // dalle : la partie ouverte et une marge autour
  const a = o - m, b = z + m, T = isoP(a, a), Rt = isoP(b, a), B = isoP(b, b), Lf = isoP(a, b), down = ([x, y], d) => [x, y + d];
  const mat = (pts, col) => { poly(k, pts, col); poly(e, pts, '#000'); e.globalCompositeOperation = 'destination-out'; poly(e, pts, '#000'); e.globalCompositeOperation = 'source-over'; };
  R.room = { a0: bx - R.edge, a1: bx + TW * n + R.edge, top: T[1] - 60, hz: T[1], end: B[1] };

  // parois du fond : verrière sur le toit, murs dans les étages
  const HW = fl ? 62 : 52;
  const wallFace = (P0, P1, dark) => {
    const q = [down(P0, -HW), down(P1, -HW), P1, P0];
    if (!fl) { k.fillStyle = 'rgba(150,215,235,.10)'; poly(k, q, dark ? 'rgba(120,190,220,.13)' : 'rgba(160,225,245,.09)'); }
    else if (fl === 1) { mat(q, dark ? '#3a7074' : '#4a888a'); for (let h = 8; h < HW; h += 8) line(k, down(P0, -h), down(P1, -h), '#5f9f9e'); }
    else { mat(q, dark ? '#703c32' : '#8a4a3c'); for (let h = 6; h < HW; h += 6) line(k, down(P0, -h), down(P1, -h), '#4a2a26'); }
    const len = Math.max(2, Math.round((b - a) / 1.5));
    for (let i = 0; i <= len; i++) {
      const t = i / len, x = P0[0] + (P1[0] - P0[0]) * t, y = P0[1] + (P1[1] - P0[1]) * t;
      if (!fl) { line(k, [x, y], [x, y - HW], '#c4d8e2'); line(k, [x + 1, y], [x + 1, y - HW], '#6d8496'); }
      else if (i < len) { // hublots ou fenêtres, penchés comme le mur
        const at = (u, h) => [P0[0] + (P1[0] - P0[0]) * (i + u) / len, P0[1] + (P1[1] - P0[1]) * (i + u) / len - h];
        poly(k, [at(.2, 46), at(.8, 46), at(.8, 18), at(.2, 18)], fl === 1 ? '#d08a4a' : '#3a2620');
        const g = [at(.28, 42), at(.72, 42), at(.72, 22), at(.28, 22)]; poly(k, g, '#14384a'); e.globalAlpha = .25 + .55 * L; poly(e, g, fl === 1 ? '#3fd0e8' : D.win[i % 3]); e.globalAlpha = 1;
      }
    }
    for (const h of fl ? [HW, 2] : [HW, HW >> 1, 2]) { line(k, down(P0, -h), down(P1, -h), '#c4d8e2'); line(k, down(P0, -h + 1), down(P1, -h + 1), '#6d8496'); }
    if (!fl) for (let i = 1; i < len * 3; i++) { const t = i / (len * 3), x = Math.round(P0[0] + (P1[0] - P0[0]) * t), y = Math.round(P0[1] + (P1[1] - P0[1]) * t - HW + 3 + Math.sin(t * len * Math.PI * 2) ** 2 * 2); k.fillStyle = '#6d8496'; k.fillRect(x, y - 1, 1, 1); e.fillStyle = '#ffdf9e'; e.fillRect(x, y, 1, 2); }
  };
  wallFace(Lf, T, true); wallFace(T, Rt, false);

  // les deux faces de l'immeuble, jusqu'au bas de l'écran
  const DEEP = H - T[1];
  const facade = (P0, P1, col, side) => {
    mat([P0, P1, down(P1, DEEP), down(P0, DEEP)], col);
    const len = Math.round((b - a) * 2.2);
    for (let f = 12; f < DEEP; f += 13) for (let i = 0; i < len; i++) {
      const at = (u, h) => [P0[0] + (P1[0] - P0[0]) * (i + u) / len, P0[1] + (P1[1] - P0[1]) * (i + u) / len + h];
      if (at(.5, f)[1] > H + 10) continue;
      const g = [at(.2, f), at(.8, f), at(.8, f + 7), at(.2, f + 7)]; poly(k, g, '#1b2936'); const v = r(), w = r();
      if (v < .03 + .6 * L) { e.globalAlpha = side ? .75 : .5; poly(e, g, D.win[w * 3 | 0]); e.globalAlpha = 1; }
    }
    line(k, down(P0, 4), down(P1, 4), '#22303c', 2); e.globalAlpha = .25 + .6 * L; line(e, down(P0, 7), down(P1, 7), D.neon[side]); e.globalAlpha = 1;
  };
  facade(Lf, B, S2.l, 0); facade(B, Rt, S2.r, 1); line(k, B, down(B, DEEP), S2.edge);
  // néon de l'enseigne sur l'arête avant
  e.globalAlpha = .35 + .65 * L; e.fillStyle = D.neon[2 % D.neon.length]; for (let y = B[1] + 10; y < Math.min(H, B[1] + 60); y += 2) e.fillRect(Math.round(B[0]) - 1, Math.round(y), 3, 1); e.globalAlpha = 1;

  // dalle et ses joints
  mat([T, Rt, B, Lf], S2.top);
  for (let u = Math.ceil(a); u < b; u++) { line(k, isoP(u, a), isoP(u, b), S2.joint); line(k, isoP(a, u), isoP(b, u), S2.joint); }
  for (let i = 0; i < (b - a) * (b - a) * 5; i++) { const [x, y] = isoP(a + r() * (b - a), a + r() * (b - a)); k.fillStyle = r() > .5 ? '#ffffff22' : '#00000033'; k.fillRect(x | 0, y | 0, 1, 1); }
  for (const [p, q] of [[T, Rt], [T, Lf]]) line(k, p, q, S2.edge);
  for (const [p, q] of [[Lf, B], [B, Rt]]) { line(k, p, q, S2.edge); line(k, down(p, 1), down(q, 1), S2.edge); line(k, down(p, 2), down(q, 2), '#22303c'); }

  // reflets d'enseignes sur le sol mouillé
  if (!fl) for (let i = 0; i < 5 * n; i++) { const [x, y] = isoP(a + r() * (b - a), a + r() * (b - a)); e.globalAlpha = .03 + .3 * L; e.fillStyle = D.neon[r() * D.neon.length | 0]; e.fillRect(x | 0, y | 0, 2 + r() * 4 | 0, 1); } e.globalAlpha = 1;

  // cuves, de l'arrière vers l'avant
  const [rim, dk, md, water, glint] = S2.tub;
  for (let i = 0; i < N * N; i++) {
    if (!isOpen(s, i)) continue; const [c, ro] = cellUV(i), h = 5, t = dia(c, ro, .07, h), g = dia(c, ro, .07);
    mat([t[3], t[2], g[2], g[3]], dk); mat([t[2], t[1], g[1], g[2]], md); mat(t, rim);
    const w = dia(c, ro, .19, h); mat(w, water); line(k, w[3], w[0], '#00000066'); line(k, w[0], w[1], '#00000066');
    const [x, y] = isoP(c + .5, ro + .5, h); k.fillStyle = glint; k.fillRect(Math.round(x - 7), Math.round(y - 1), 5, 1); k.fillRect(Math.round(x + 2), Math.round(y + 2), 6, 1);
    e.fillStyle = fl === 2 ? '#5a3a20' : '#1b6f86'; e.fillRect(Math.round(t[2][0]) - 1, Math.round(t[2][1]) + 2, 2, 1);
  }
  // décorations posées sur les deux rebords avant
  if (!fl) s.deco.forEach((d, i) => { const j = i >> 1, t = (j + .5) / 8, [x, y] = i % 2 ? [B[0] + (Rt[0] - B[0]) * t, B[1] + (Rt[1] - B[1]) * t] : [B[0] + (Lf[0] - B[0]) * t, B[1] + (Lf[1] - B[1]) * t]; drawDeco(k, e, d, Math.round(x - 4), Math.round(y - 11)); });
}
