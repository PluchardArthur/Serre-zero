// Machines de la serre : arroseurs, ruche, jungle, condensateur. Leurs règles sont dans core.js (machines).
// Trois niveaux chacune : la couleur et la taille changent.
const MCOL = ['', '#3df5ff', '#ffd23f', '#ff8fd0'];
// Parties fixes, dessinées avec la serre
function machBack(k, e, s, { x0, x1, top, foot, gx, gy, n }) {
  const b = (x, y, w, h, c) => { k.fillStyle = c; k.fillRect(x, y, w, h); e.clearRect(x, y, w, h); }, l = (x, y, w, h, c, a = 1) => { e.globalAlpha = a; e.fillStyle = c; e.fillRect(x, y, w, h); e.globalAlpha = 1; }, at = GEAR.at, W = CW * n; let L;
  if (L = lvl(s, 'arros')) { // rampe et buses au-dessus de chaque rangée
    at.arros = [gx + W / 2, gy, '#5fd0ff']; for (let r = 0; r < n; r++) { const y = gy + r * CH; b(gx - 4, y, W + 7, 1, '#8fb4c8'); b(gx - 4, y + 1, W + 7, 1, '#3a5a70'); b(gx - 6, y - 1, 3, 5, '#5a7a90'); l(gx - 5, y, 1, 1, MCOL[L]); for (let c = 0; c < n; c++) for (let q = 0; q < L; q++) { const x = gx + c * CW + Math.round(CW * (q + 1) / (L + 1)) - 1; b(x, y + 1, 3, 2, '#c4d8e2'); l(x + 1, y + 3, 1, 1, '#5fd0ff', .8); } }
  }
  if (L = lvl(s, 'ruche')) { const x = Math.min(R.W - 11, x1 + 2), y = Math.min(top + 40, gy - 8); at.ruche = [x + 5, y + 6, '#ffc23a']; b(x + 4, y - 4, 2, 4, '#6a4a2a'); [[2, 6], [1, 8], [0, 10], [0, 10], [1, 8], [2, 6]].slice(0, 4 + (L > 1) + (L > 2)).forEach(([o, w], i) => { b(x + o, y + i * 3, w, 3, i % 2 ? '#e0962a' : '#f6bc4a'); b(x + o, y + i * 3 + 2, w, 1, '#a8641a'); }); b(x + 4, y + 7, 2, 3, '#3a2010'); l(x + 4, y + 8, 2, 1, '#ffe08a', .8); if (mod(s, 'miel')) for (let i = 0; i < 4; i++) l(x + 1 + i * 3, y + 11 + (i * 5) % 4, 1, 3 + i % 2, '#ffd23f', .95); }
  if (L = lvl(s, 'brume')) { // fougères entre les cuves, lianes sous la verrière
    at.brume = [gx + W / 2, gy + CH * n / 2, '#7dffb0']; const r = rng(91), G = ['#1f6a3c', '#38a055', '#8fe07a'], leaf = (x, y, c) => b(Math.round(x), Math.round(y), 1, 1, G[c]);
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { if (r() > .35 + .2 * L) continue; const X = gx + i * CW, Y = gy + j * CH - 1, q = 2 + L; for (let f = 0; f < 5; f++) { const a = -2.8 + f * .62; for (let d = 0; d < q; d++) leaf(X + Math.cos(a) * d, Y + Math.sin(a) * d + d * d * .06, d > q - 2 ? 2 : f % 2); } if (r() < .2 * L) l(X, Y - q, 1, 1, ['#ff8fd0', '#ffe08a', '#7ff0ff'][r() * 3 | 0]); }
    for (let x = x0 + 4; x < x1 - 3; x += 7 - L) { const h = 3 + r() * (4 + 4 * L); for (let y = 0; y < h; y++) { leaf(x + Math.sin(y * .7 + x) * 1.2, top + 39 + y, y % 3 ? 0 : 1); if (y % 3 === 1) leaf(x + 1 + Math.sin(y * .7 + x) * 1.2, top + 39 + y, 2); } }
    for (const X of [x0 - 1, x1]) { const Y = gy + 6; for (let r2 = 0; r2 < n; r2++) { b(X, Y + r2 * CH, 2, 3, '#8fb4a8'); l(X, Y + r2 * CH + 1, 1, 1, '#aaffd8', .7); } }
  }
  if (L = lvl(s, 'foudre')) { const h = 16 + L * 3, x = Math.max(1, x0 - 11), y = gy + CH * n - 2; at.foudre = [x + 4, y - h, '#bfe9ff']; b(x, y - 4, 9, 4, '#3a4c5e'); b(x, y - 4, 9, 1, '#8fa6b8'); for (let i = 0; i < h - 6; i += 3) { b(x + 2, y - 7 - i, 5, 2, '#c8743a'); b(x + 3, y - 5 - i, 3, 1, '#7a4424'); } b(x + 1, y - h - 1, 7, 5, '#b7cad6'); b(x + 2, y - h - 2, 5, 7, '#dfeaf2'); b(x + 3, y - h, 2, 2, '#ffffff'); }
}
// Décors du Labo, posés devant la serre
function labBack(k, e, s, { x1, gx, gy, n }) {
  const b = (x, y, w, h, c) => { k.fillStyle = c; k.fillRect(x, y, w, h); e.clearRect(x, y, w, h); }, l = (x, y, w, h, c, a = 1) => { e.globalAlpha = a; e.fillStyle = c; e.fillRect(x, y, w, h); e.globalAlpha = 1; }, at = GEAR.at; let y = gy + CH * n + 9;
  if (made(s, 'fontaine')) { const x = gx + (CW * n >> 1) - 12; at.fontaine = [x + 11, y - 9, '#7ff0ff']; b(x, y - 5, 23, 5, '#4a6a7c'); b(x, y - 5, 23, 1, '#b8d4e0'); l(x + 2, y - 6, 19, 2, '#3fb8e0', .8); b(x + 10, y - 12, 3, 8, '#8fb4c8'); b(x + 7, y - 13, 9, 2, '#b8d4e0'); }
  if (made(s, 'autel')) { const x = Math.min(R.W - 21, x1 + 1); y -= 10; at.autel = [x + 9, y - 10, '#c08aff']; b(x, y - 3, 20, 3, '#5a4a7a'); b(x, y - 3, 20, 1, '#b8a4e0'); for (let q = -6; q <= 6; q++) { const r = Math.round(Math.sqrt(42 - q * q)); b(x + 9 - r, y - 9 + q, r * 2 + 1, 1, '#2a2048'); b(x + 9 - r, y - 9 + q, 1, 1, '#d8c8ff'); if (q > -1) l(x + 10 - r, y - 9 + q, r * 2 - 1, 1, q % 2 ? '#a860ff' : '#c88aff', .9); } b(x + 7, y - 20, 5, 6, '#b8a4e0'); b(x + 12, y - 19, 7, 2, '#b8a4e0'); b(x + 18, y - 19, 2, 9, '#b8a4e0'); }
}
function labLive(em, s, T) {
  const t = calm ? 1 : T, a = GEAR.at.fontaine, o = GEAR.at.autel;
  if (a) for (let i = 0; i < 16; i++) { const u = (t * .9 + i / 16) % 1, d = i % 2 ? 1 : -1; em.globalAlpha = 1 - u * .5; em.fillStyle = i % 3 ? '#7ff0ff' : '#ffffff'; em.fillRect(Math.round(a[0] + d * u * (5 + i % 4)), Math.round(a[1] - 4 - 26 * u * (1 - u) + u * 7), 1, 2); }
  if (o) for (let i = 0; i < 6; i++) { const u = (t * .5 + i * .19) % 1; em.globalAlpha = 1 - u; em.fillStyle = i % 2 ? '#e4c8ff' : '#ff8fd8'; em.fillRect(Math.round(o[0] - 4 + (i * 5) % 9), Math.round(o[1] + 4 - u * 12), 1, 1); } em.globalAlpha = 1;
}
// Parties qui bougent. st : l'équipe de l'étage affiché, qui porte l'état des machines.
function machLive(fg, em, s, T, st) {
  const { gx, gy, n } = R, t = calm ? 1 : T, W = CW * n; let L;
  const Q = (x, y, w, h, c) => { x = Math.round(x); y = Math.round(y); fg.fillStyle = c; fg.fillRect(x, y, w, h); em.clearRect(x, y, w, h); }, E = (x, y, w, h, c, a = 1) => { em.globalAlpha = a; em.fillStyle = c; em.fillRect(Math.round(x), Math.round(y), w, h); em.globalAlpha = 1; };
  if (st.jet && st.jet.on > 0) for (const q of st.jet.qs || [st.jet.q]) { const y = gy + q * CH + 3; for (let i = 0; i < n * 13; i++) { const u = (t * 2.2 + i * .37) % 1, x = R.bx + (i * 17.3) % W; E(x + Math.sin(i) * u * 3, y + u * 17, 1, 2, i % 3 ? '#6fd6ff' : '#e0f8ff', .9 * (1 - u * .6) * Math.min(1, st.jet.on)); } }
  if (L = lvl(s, 'ruche')) { const h = GEAR.at.ruche, l = s.grid.map((p, i) => p ? i : -1).filter(i => i >= 0); for (let i = 0; i < L * 2; i++) { const P = 7 + i, c = Math.floor(t / P + i * .37), u = (t / P + i * .37) % 1, k = l.length ? l[(c * 7 + i * 5) % l.length] : -1; if (!h) break; const [X, Y] = k >= 0 ? cellXY(k) : [h[0] - 14, h[1] + 10], v = u < .3 ? u / .3 : u < .7 ? 1 : (1 - u) / .3, x = h[0] + (X - h[0]) * v + Math.sin(t * 5 + i * 2) * 3, y = h[1] + (Y - 12 - h[1]) * v + Math.cos(t * 6.3 + i) * 2.5; E(x, y, 2, 1, '#ffd23f'); Q(x + 1, y, 1, 1, '#2a1a08'); E(x + (Math.sin(t * 40 + i) > 0 ? 0 : 1), y - 1, 1, 1, '#ffffff', .8); if (v === 1 && Math.random() < .08) R.parts.push({ x, y: y + 1, vx: (Math.random() - .5) * 6, vy: 4, l: .7, col: '#ffe08a', g: 12 }); } }
  if (L = lvl(s, 'brume')) for (let i = 0; i < 4 + L * 2; i++) { const sp = lightSpr('#8fe8c8'), q = 13 + (i * 7) % 10, x = R.bx - 10 + ((i * 47 + t * (3 + i % 3)) % (W + 20)), y = R.by + (i * 31) % (CH * n) + Math.sin(t * .5 + i) * 4; em.globalAlpha = .035 + .015 * L; em.drawImage(sp, x - q, y - q * .5, q * 2, q); em.globalAlpha = 1; }
  if ((L = lvl(s, 'foudre')) && GEAR.at.foudre) { const [x, y] = GEAR.at.foudre, c = s.ch || 0, full = c >= 1; for (let i = 0; i < 5; i++) E(x - 4 + i * 2, y + 17 + L * 3 - 2, 1, 1, i / 5 < c ? '#7ff0ff' : '#1b3b4b'); E(x - 2, y - 1, 4, 4, mod(s, 'surcharge') ? '#ff9a4a' : full ? '#ffffff' : '#7fd8ff', .25 + .75 * c * (full ? .7 + .3 * Math.sin(t * 12) : 1));
    if (full && !calm) for (let b = 0; b < 2; b++) { let X = x, Y = y; const a = T * 3 + b * 3.1 + Math.sin(T * 7 + b); for (let j = 0; j < 9; j++) { X += Math.cos(a) * 1.4 + (Math.random() - .5) * 2.4; Y += Math.sin(a) * 1.4 + (Math.random() - .5) * 2.4; E(X, Y, 1, 1, j % 2 ? '#bfe9ff' : '#ffffff'); } } }
  if (R.tide > 0) { const u = 1 - R.tide / 1.8, h = CH * 2 * Math.sin(Math.min(1, u * 1.15) * 3.14), y0 = R.by + CH * n; for (let x = 0; x < W; x++) { const y = Math.round(y0 - h + Math.sin(x * .2 + T * 6) * 2); em.globalAlpha = .3; em.fillStyle = '#2fb4e0'; em.fillRect(R.bx + x, y, 1, Math.max(0, y0 - y)); em.globalAlpha = .95; em.fillStyle = x % 5 ? '#d8f8ff' : '#7fe8ff'; em.fillRect(R.bx + x, y, 1, 1); } em.globalAlpha = 1; } // marée d'Umi
}
function machLights(lamp, s, st) {
  const { gx, gy } = R; if (lvl(s, 'foudre') && GEAR.at.foudre) lamp(GEAR.at.foudre[0], GEAR.at.foudre[1], 26 + 20 * (s.ch || 0), .2 + .7 * (s.ch || 0), '#8fdcff'); for (const q of ['fontaine', 'autel']) if (GEAR.at[q]) lamp(GEAR.at[q][0], GEAR.at[q][1], 34, .7, GEAR.at[q][2]);
}
