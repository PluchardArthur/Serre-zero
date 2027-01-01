// Outils communs aux trois prototypes : grille en pixels, plantes du jeu, ville néon, sons.
const Mus = { on: false };
const $ = id => document.getElementById(id);
const CS = 34, CH = 36; // une case
const G = { cv: null, k: null, cols: 5, rows: 5, sc: 3, t: 0, parts: [], floats: [], top: 12 };
const NAME = k => PLANTS[k].name, COL = k => PLANTS[k].col;

function setup(cols, rows) {
  G.cols = cols; G.rows = rows; G.cv = $('view'); G.k = G.cv.getContext('2d');
  G.cv.width = cols * CS + 16; G.cv.height = rows * CH + G.top + 10; fit(); new ResizeObserver(fit).observe($('stage'));
  addEventListener('pointerdown', () => Snd.wake());
}
function fit() { const b = $('stage').getBoundingClientRect(); const s = Math.max(1, Math.min(b.width / G.cv.width, b.height / G.cv.height)); G.cv.style.width = G.cv.width * s + 'px'; G.cv.style.height = G.cv.height * s + 'px'; }
const foot = i => [8 + (i % G.cols) * CS + CS / 2, G.top + (i / G.cols | 0) * CH + CH - 7];
function cellOf(e) { const b = G.cv.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * G.cv.width - 8, y = (e.clientY - b.top) / b.height * G.cv.height - G.top, c = Math.floor(x / CS), r = Math.floor(y / CH); return c >= 0 && r >= 0 && c < G.cols && r < G.rows ? r * G.cols + c : -1; }
const xy = i => [i % G.cols, i / G.cols | 0], at = (c, r) => c >= 0 && r >= 0 && c < G.cols && r < G.rows ? r * G.cols + c : -1;
const ortho = i => { const [c, r] = xy(i); return [at(c - 1, r), at(c + 1, r), at(c, r - 1), at(c, r + 1)].filter(j => j >= 0); };
const around = i => { const [c, r] = xy(i), o = []; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if ((x || y) && at(c + x, r + y) >= 0) o.push(at(c + x, r + y)); return o; };

function tub(i, rim = '#7e95a5', water = '#10303f') {
  const k = G.k, [c, r] = xy(i), x = 8 + c * CS + 1, y = G.top + r * CH + 1, w = CS - 2, h = CH - 2;
  k.fillStyle = rim; k.fillRect(x, y, w, h); k.fillStyle = '#00000055'; k.fillRect(x, y + h - 4, w, 4); k.fillStyle = water; k.fillRect(x + 2, y + 2, w - 4, h - 8);
  k.fillStyle = '#00000055'; k.fillRect(x + 2, y + 2, w - 4, 2); k.fillStyle = '#ffffff18'; k.fillRect(x + 6, y + 8, 7, 1); k.fillRect(x + 17, y + 18, 8, 1);
}
function glow(x, y, col, r, a) { const k = G.k; k.globalCompositeOperation = 'lighter'; k.globalAlpha = a; k.drawImage(lightSpr(col), x - r, y - r, r * 2, r * 2); k.globalAlpha = 1; k.globalCompositeOperation = 'source-over'; }
function plant(i, k, alpha = 1, dy = 0) {
  const [x, y] = foot(i), sp = SPR[k][STAGES - 1][Math.round(2 + 1.6 * Math.sin(G.t * 1.2 + i))];
  G.k.globalAlpha = alpha; G.k.drawImage(sp.A, x - OX, y - OY + dy); G.k.drawImage(sp.E, x - OX, y - OY + dy); G.k.globalAlpha = 1; glow(x, y - 12 + dy, COL(k), 22, .35 * alpha);
}
function frameBox(i, col, m = 1) { const [c, r] = xy(i), k = G.k, x = 8 + c * CS + m, y = G.top + r * CH + m, w = CS - 2 * m, h = CH - 2 * m; k.fillStyle = col; k.fillRect(x, y, w, 1); k.fillRect(x, y + h - 1, w, 1); k.fillRect(x, y, 1, h); k.fillRect(x + w - 1, y, 1, h); }
function text(str, x, y, col) { for (const c of str) { if (c === '/') { G.k.fillStyle = col; for (let j = 0; j < 5; j++) G.k.fillRect(x + 2 - (j >> 1), y + j, 1, 1); } else pixText(G.k, c, x, y, col); x += c === ' ' ? 2 : 4; } }
function label(str, x, y, col) { text(str, x + 1, y + 1, '#04101c'); text(str, x, y, col); }
const wide = s => [...s].reduce((a, c) => a + (c === ' ' ? 2 : 4), -1);
function float(i, str, col = '#ffe9a0') { const [x, y] = foot(i); G.floats.push({ x: x - wide(str) / 2, y: y - 24, str, col, l: 1.1 }); }
function burst(x, y, col, n = 12) { for (let j = 0; j < n; j++) { const a = Math.random() * 6.28, v = 10 + Math.random() * 40; G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 15, l: .4 + Math.random() * .5, col }); } }
function effects(dt) {
  const k = G.k; G.parts = G.parts.filter(p => (p.l -= dt) > 0); for (const p of G.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 50 * dt; k.globalAlpha = Math.min(1, p.l * 2); k.fillStyle = p.col; k.fillRect(p.x | 0, p.y | 0, 1, 1); }
  G.floats = G.floats.filter(f => (f.l -= dt) > 0); for (const f of G.floats) { f.y -= dt * 14; k.globalAlpha = Math.min(1, f.l * 2.5); label(f.str, f.x | 0, f.y | 0, f.col); } k.globalAlpha = 1;
}
function clear() { const k = G.k; k.clearRect(0, 0, G.cv.width, G.cv.height); k.fillStyle = '#0b1626e6'; k.fillRect(0, 0, G.cv.width, G.cv.height); }
function loop(step) { let last = performance.now(); const f = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; G.t += dt; step(dt); requestAnimationFrame(f); }; requestAnimationFrame(f); }

// La ville derrière : des tours et leurs fenêtres, plus ou moins allumées.
function city(lit) {
  const c = $('city'), w = c.width = Math.ceil(innerWidth / 4), h = c.height = Math.ceil(innerHeight / 4), k = c.getContext('2d'), r = rng(7);
  const g = k.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a0d22'); g.addColorStop(1, mix('#1a1030', '#4a1c48', lit)); k.fillStyle = g; k.fillRect(0, 0, w, h);
  for (const [base, col, d] of [[.55, '#121a30', .6], [.75, '#0c1222', 1]]) for (let x = -5; x < w;) { const bw = 14 + r() * 22 | 0, y = h * (base - .3 * r()) | 0; k.fillStyle = col; k.fillRect(x, y, bw, h - y);
    for (let yy = y + 3; yy < h; yy += 5) for (let xx = x + 2; xx < x + bw - 2; xx += 4) { const v = r(), q = r(); if (v < .03 + .45 * lit * d) { k.globalAlpha = .35 + .4 * d; k.fillStyle = ['#ffd890', '#8fe8ff', '#ff9ad0'][q * 3 | 0]; k.fillRect(xx, yy, 2, 2); k.globalAlpha = 1; } }
    if (r() < .35) { k.fillStyle = ['#ff3fa4', '#3df5ff', '#ffd23f'][r() * 3 | 0]; k.globalAlpha = .3 + .6 * lit; k.fillRect(x + bw - 3, y + 4, 2, 14); k.globalAlpha = 1; }
    x += bw + 1; }
}
function panel(title, html, buttons) {
  const d = $('panel'); d.querySelector('h2').textContent = title; d.querySelector('.body').innerHTML = html; const row = d.querySelector('.row'); row.innerHTML = '';
  for (const [t, fn] of buttons) { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { d.hidden = true; fn && fn(); }; row.appendChild(b); }
  d.hidden = false;
}
function seedIcon(k) { const c = mk(PW, PH), x = c.getContext('2d'), sp = SPR[k][STAGES - 1][2]; x.drawImage(sp.A, 0, 0); x.drawImage(sp.E, 0, 0); return c; }
