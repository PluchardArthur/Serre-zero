// Équipement de la serre : chaque amélioration ajoute ou agrandit un appareil, et change d'allure quand elle mute.
const GEAR = { at: {} }; // position de chaque appareil, pour les étincelles à l'achat
function drawGear(k, e, s, g) { // g : x0, x1, top, foot (verrière), gx, gy, n
  const { x0, x1, top, foot, gx, gy, n } = g, shelf = top + 38, W = x1 - x0, at = GEAR.at = {};
  const b = (x, y, w, h, c) => { k.fillStyle = c; k.fillRect(x, y, w, h); e.clearRect(x, y, w, h); }, l = (x, y, w, h, c, a = 1) => { e.globalAlpha = a; e.fillStyle = c; e.fillRect(x, y, w, h); e.globalAlpha = 1; };
  const X = f => Math.round(x0 + W * f), T = q => tech(s, q);
  let L = lvl(s, 'engrais'); if (L) { // cuves d'engrais
    const c = T('engrais') ? '#ff5fd0' : '#7dff6a', m = Math.min(n > 4 ? 4 : 2, Math.ceil(L / 2)), h = Math.min(15, 8 + L); at.engrais = [X(.06) + m * 4, shelf - 8, c];
    for (let i = 0; i < m; i++) { const x = X(.05) + i * 9, y = shelf - h; b(x, y, 8, h, '#6f8796'); b(x + 1, y - 1, 6, 1, '#c4d8e2'); b(x + 1, y + 2, 6, h - 4, '#0c2430'); const f = Math.round((h - 5) * (.55 + .4 * ((i * 7 + L) % 5) / 5)); l(x + 1, y + h - 2 - f, 6, f, c, .8); l(x + 2, y + h - 2 - f, 1, f, '#ffffff', .5); if (T('engrais')) { b(x + 3, y - 4, 2, 3, '#c4d8e2'); l(x + 2, y - 5, 4, 1, c); } }
  }
  if (L = lvl(s, 'batterie')) { const x = X(n > 4 ? .3 : .28), c = T('batterie') ? '#7fe9ff' : '#ffd23f'; at.batterie = [x + 6, shelf - 5, c]; b(x, shelf - 10, 13, 10, '#54697b'); b(x, shelf - 10, 13, 1, '#a3b8c5'); for (let i = 0; i < 5; i++) { b(x + 1 + i * 2 + (i > 2 ? 1 : 0), shelf - 8, 2, 6, '#14222e'); if (i < L) l(x + 1 + i * 2 + (i > 2 ? 1 : 0), shelf - 7, 1, 4, c); } if (T('batterie')) { b(x + 4, shelf - 14, 5, 4, '#a3b8c5'); l(x + 5, shelf - 13, 3, 2, '#ffffff'); } }
  if (L = lvl(s, 'luciole')) { const x = X(.63); at.luciole = [x + 4, shelf - 6, '#ffd23f']; b(x + 1, shelf - 11, 7, 1, '#c49a5a'); b(x, shelf - 10, 9, 10, 'rgba(160,220,240,.28)'); b(x, shelf - 1, 9, 1, '#a3b8c5'); }
  if (L = droneCount(s)) { const x = X(.77), c = T('drone') ? '#ff8fd0' : '#3df5ff'; at.drone = [x + 8, shelf - 5, c]; b(x, shelf - 3, 17, 3, '#54697b'); b(x, shelf - 3, 17, 1, '#c4d8e2'); for (let i = 0; i < Math.min(10, L); i++) l(x + 1 + i % 8 * 2, shelf - 1 - (i < 8 ? 0 : 2), 1, 1, c); if (T('drone')) { for (let i = 0; i < 3; i++) { b(x + 1 + i * 5, shelf - 9, 5, 6, '#7d95a6'); b(x + 2 + i * 5, shelf - 8, 3, 4, '#14222e'); l(x + 3 + i * 5, shelf - 6, 1, 1, c); } } }
  const mid = Math.round((x0 + x1) / 2);
  if (L = lvl(s, 'bobine')) { const h = Math.min(18, 9 + L), y = shelf - h; at.bobine = [mid, y, '#bfe9ff']; b(mid - 4, shelf - 2, 9, 2, '#54697b'); for (let i = 2; i < h - 2; i += 2) { b(mid - 2, shelf - i - 2, 5, 1, '#c8743a'); b(mid - 2, shelf - i - 1, 5, 1, '#7a3f24'); } b(mid - 4, y, 9, 3, '#c4d8e2'); b(mid - 3, y - 1, 7, 1, '#ffffff'); if (T('bobine')) { b(mid - 6, y + 4, 13, 1, '#c4d8e2'); l(mid - 6, y + 5, 13, 1, '#7fe9ff'); } }
  if (L = lvl(s, 'prisme')) { const x = mid + Math.round(W * .13), y = top + 5, q = Math.min(4, 2 + (L >> 1)); at.prisme = [x, y + 8, '#ffffff']; b(x, top + 1, 1, 6, '#c4d8e2'); for (let i = 0; i <= q; i++) { l(x - i, y + 2 + i, i * 2 + 1, 1, i % 2 ? '#dff8ff' : '#9fdcff', .9); l(x - q + i, y + 3 + q + i, (q - i) * 2 + 1, 1, i % 2 ? '#ffd0f0' : '#bfe0ff', .9); } }
  if (L = lvl(s, 'combo')) { const x = mid - Math.round(W * .2), y = Math.round(top + 24 * ((x - mid) / (mid - x0)) ** 2), c = T('combo') ? '#ff8fd0' : '#7fe9ff'; at.combo = [x, y - 6, c]; b(x, y - 6, 1, 6, '#c4d8e2'); b(x - 4, y - 9, 9, 1, '#c4d8e2'); b(x - 3, y - 8, 7, 1, '#9fb6c4'); b(x - 2, y - 7, 5, 1, '#6d8496'); l(x, y - 11, 1, 2, c); for (let i = 0; i < Math.min(4, 1 + (L >> 1)); i++) l(x - 3 + i * 2, y - 9, 1, 1, c); if (T('combo')) { b(x + 7, y - 5, 1, 7, '#c4d8e2'); l(x + 6, y - 7, 3, 2, c); } } // parabole du pilote
  if (L = lvl(s, 'reflet')) { const c = T('reflet') ? '#ffffff' : '#cfeaf4', m = Math.min(n, L + 1); at.reflet = [x0 - 2, gy + 20, c]; for (let i = 0; i < m; i++) for (const [x, d] of [[x0 - 3, 1], [x1 - 1, -1]]) { const y = gy + 5 + i * CH; b(x, y, 4, 12, '#7d95a6'); b(x + (d > 0 ? 1 : 0), y + 1, 3, 10, c); b(x + (d > 0 ? 2 : 1), y + 2, 1, 5, '#ffffff'); if (T('reflet')) l(x + (d > 0 ? 3 : 0), y + 1, 1, 10, '#ffe9a8', .8); } }
  if (L = lvl(s, 'nutri')) { const c = T('nutri') ? '#c98cff' : '#4dffb0'; at.nutri = [gx + 4, gy + 18, c]; for (let i = 0; i < n; i++) { const y = gy + i * CH - 1; b(gx - 3, y, CW * n + 5, 1, '#9fb6c4'); if (T('nutri')) l(gx - 3, y, CW * n + 5, 1, c, .35); } b(gx - 4, gy - 1, 1, CH * (n - 1) + 1, '#9fb6c4'); }
  if (L = lvl(s, 'main')) { const c = T('main') ? '#ffe04d' : '#ff9b5e', m = Math.min(4, 1 + (L >> 1)); at.main = [X(.2), foot - 8, c]; for (let i = 0; i < m; i++) { const x = Math.round(gx + CW * n * (i + .5) / m) - 5; b(x + 5, shelf + 1, 1, 4, '#9fb6c4'); b(x, shelf + 5, 11, 2, '#54697b'); l(x + 1, shelf + 7, 9, 1, c); } }
  machBack(k, e, s, g); labBack(k, e, s, g);
  GEAR.k = { shelf, mid, x0, x1, top, X };
}
// Parties mobiles
function gearLive(em, s, T) {
  const at = GEAR.at, t = calm ? 1 : T, dot = (x, y, c, w = 1, h = 1) => { em.fillStyle = c; em.fillRect(Math.round(x), Math.round(y), w, h); };
  if (at.engrais) for (let i = 0; i < 4; i++) { const u = (t * .5 + i * .27) % 1; em.globalAlpha = 1 - u; dot(at.engrais[0] - 5 + (i * 5) % 11, at.engrais[1] + 5 - u * 12, '#ffffff'); em.globalAlpha = 1; }
  if (at.luciole) for (let i = 0; i < 2 + lvl(s, 'luciole'); i++) dot(at.luciole[0] + Math.sin(t * (1 + i * .3) + i * 2) * 3, at.luciole[1] + 1 + Math.cos(t * (1.3 + i * .2) + i) * 3, i % 2 ? '#fff4b8' : '#ffd23f');
  if (at.nutri) for (let i = 0; i < R.n; i++) { const u = (t * .22 + i * .37) % 1; for (let j = 0; j < 5; j++) { em.globalAlpha = 1 - j * .18; dot(R.bx - 3 + ((u * (CW * R.n + 5) - j + 400) % (CW * R.n + 5)), R.by + i * CH - 1, at.nutri[2]); } em.globalAlpha = 1; }
  if (at.bobine && ((t * .7) % 1 < .3 || (R.chain && R.chain.length > 1))) for (const d of [-1, 1]) { let x = at.bobine[0] + d * 4, y = at.bobine[1]; const len = tech(s, 'bobine') ? 14 : 8; for (let i = 0; i < len; i++) { dot(x, y, i % 3 ? '#bfe9ff' : '#ffffff'); x += d; y += Math.round((Math.random() - .5) * 3); } }
  if (at.prisme) { const [x, y] = at.prisme, c = ['#ff5a78', '#ffb340', '#fff07a', '#7dff8a', '#4db8ff', '#c98cff'], len = tech(s, 'prisme') ? 34 : 20; for (let j = 0; j < 6; j++) for (let i = 4; i < len; i++) { em.globalAlpha = (.5 + .15 * Math.sin(t * 2 + j)) * (1 - i / len); dot(x + i * (.35 + j * .16) + Math.sin(t * .5) * 2, y + i * .8, c[j]); } em.globalAlpha = 1; }
  if (at.combo) for (let i = 0; i < 2; i++) { const u = (t * .6 + i * .5) % 1, q = 2 + u * 7; em.globalAlpha = (1 - u) * .8; for (let a = -2.5; a < -.6; a += .22) dot(at.combo[0] + Math.cos(a) * q, at.combo[1] - 5 + Math.sin(a) * q, at.combo[2]); em.globalAlpha = 1; }
  if (at.drone && tech(s, 'drone')) dot(at.drone[0], at.drone[1] - 9, (t * 2 | 0) % 2 ? '#ff8fd0' : '#4a2a44');
}
function gearLights(lamp, s) {
  const c = { engrais: .32, bobine: .3, batterie: .18, luciole: .42, prisme: .36, nutri: .12, main: .26, combo: .2, drone: .16 };
  for (const k in GEAR.at) if (c[k]) lamp(GEAR.at[k][0], GEAR.at[k][1], 24 + 3 * Math.min(8, lvl(s, k)), c[k], GEAR.at[k][2]);
}
function gearPop(k, big) { // gerbe d'étincelles à l'endroit de l'appareil
  const a = GEAR.at[k] || [R.bx + CW * R.n / 2, R.by, '#ffffff'];
  for (let i = 0; i < (big ? 90 : 28); i++) { const q = Math.random() * 6.28, v = 10 + Math.random() * (big ? 70 : 34); R.parts.push({ x: a[0], y: a[1], vx: Math.cos(q) * v, vy: Math.sin(q) * v - 10, l: .5 + Math.random() * (big ? 1 : .5), col: i % 3 ? a[2] : '#ffffff', g: 45 }); }
  R.waves.push({ x: a[0], y: a[1], col: a[2], l: big ? 1 : .6 });
}

/* ---------- Météo ---------- */
const WX = { v: { petales: 0, orage: 0, brume: 0, lune: 0, essaim: 0 }, bolt: null };
function wxTick(s, dt) { for (const k in WX.v) WX.v[k] += ((wxIs(s, k) ? 1 : 0) - WX.v[k]) * Math.min(1, dt * 1.2); if (WX.bolt && (WX.bolt.l -= dt) <= 0) WX.bolt = null; }
function strike(i) { const [x, y] = cellXY(i), p = [[x, y - 12]]; let X = x, Y = y - 12; while (Y > -4) { X += (Math.random() - .5) * 12; Y -= 5 + Math.random() * 7; p.push([X, Y]); } WX.bolt = { p, l: .45 }; wave(i, '#fff4b8'); burst(i, '#ffe04d', 24); }
function wxGlow(em, T) { // calque lumineux
  const b = WX.bolt; if (b) { em.globalAlpha = Math.min(1, b.l * 4); for (let i = 1; i < b.p.length; i++) { const [a, c] = b.p[i - 1], [d, f] = b.p[i], n = Math.ceil(Math.hypot(d - a, f - c)); for (let j = 0; j <= n; j++) { em.fillStyle = '#ffffff'; em.fillRect(Math.round(a + (d - a) * j / n), Math.round(c + (f - c) * j / n), 2, 2); } } em.globalAlpha = 1; }
  const m = WX.v.lune; if (m > .02) for (let i = 0; i < 26; i++) { const x = (i * 61.7 + Math.sin(T * .2 + i) * 8) % R.W, y = (i * 37.3 + R.H - (T * (2 + i % 3)) % R.H) % R.H; em.globalAlpha = m * (.3 + .3 * Math.sin(T + i)); em.fillStyle = '#e8f0ff'; em.fillRect(x | 0, y | 0, 1, 1); }
  em.globalAlpha = 1;
}
function seasonFront(o, s, T) { // quelques pétales, lucioles, feuilles ou flocons selon la saison ; en bas, seulement dehors
  if (calm) return; const { W, H } = R, cold = City.kind === 'neige', i0 = cold ? 3 : s.sea.i, a = cold ? 1 : Math.min(1, (SEASON_T - s.sea.t) / 3, s.sea.t / 3), room = s.fl ? R.room : null; if (a <= 0) return;
  const n = W * H / [2600, 3600, 2400, 900][i0]; for (let i = 0; i < n; i++) { const z = 1 + i % 3, v = [7, -3, 9, 10][i0] * z, x = ((i * 67.3 + T * [8, 2, 11, 4][i0] * z + Math.sin(T * 1.1 + i) * [8, 5, 12, 5][i0]) % (W + 10) + W + 10) % (W + 10) - 5, y = ((i * 41.9 + T * v) % (H + 8) + H + 8) % (H + 8) - 4; if (room && x > room.a0 - 9 && x < room.a1 + 9) continue;
    if (i0 === 1) { o.globalAlpha = a * (.3 + .6 * Math.abs(Math.sin(T * 2 + i))); o.fillStyle = '#ffe27a'; o.fillRect(x | 0, y | 0, 1, 1); continue; }
    const f = Math.sin(T * 3 + i) > 0; o.globalAlpha = a * (.35 + .17 * z); o.fillStyle = i0 === 0 ? '#ffb8dc' : i0 === 2 ? ['#ff8a3a', '#d9502a', '#f0b040'][i % 3] : '#f0f8ff'; o.fillRect(x | 0, y | 0, i0 === 3 ? (z > 2 ? 2 : 1) : f ? 2 : 1, i0 === 3 ? (z > 2 ? 2 : 1) : f ? 1 : 2); } o.globalAlpha = 1;
}
function wxFront(o, T) { // par-dessus la scène
  const { W, H } = R, v = WX.v, t = calm ? 5 : T;
  if (v.petales > .02) for (let i = 0; i < W * H / 260; i++) { const z = 1 + i % 3, x = (i * 53.1 + t * 7 * z + Math.sin(t * 1.3 + i) * 9 + City.cx * z * .4) % (W + 12), y = (i * 29.7 + t * 11 * z) % (H + 6); o.globalAlpha = v.petales * (.45 + .18 * z); o.fillStyle = i % 4 ? '#ffb0dc' : '#ffe3f2'; const f = Math.sin(t * 3 + i) > 0; o.fillRect(x | 0, y | 0, f ? z > 2 ? 3 : 2 : 1, f ? 1 : 2); }
  if (v.brume > .02) for (let i = 0; i < 9; i++) { const l = lightSpr('#8fa9b8'), q = 46 + i * 7, x = (i * 71 + t * (3 + i % 3 * 2)) % (W + q * 2) - q, y = H * (.2 + .1 * i % .8); o.globalAlpha = v.brume * .3; o.drawImage(l, x - q, y - q * .4, q * 2, q * .8); }
  if (v.orage > .02) { o.globalAlpha = v.orage * .28; o.fillStyle = '#060a1c'; o.fillRect(0, 0, W, H); }
  if (WX.bolt && !calm) { o.globalAlpha = Math.min(.22, WX.bolt.l * .5); o.fillStyle = '#dfe8ff'; o.fillRect(0, 0, W, H); }
  o.globalAlpha = 1;
}
