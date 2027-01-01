// La défense de la serre : des lucioles noires descendent voler la lumière.
const COLS = 5, ROWS = 7;
const DEF = { // coût, vie, rôle
  0: { c: 50, hp: 40, t: 'Produit de la lumière', every: 7 },
  3: { c: 100, hp: 60, t: 'Tire dans sa colonne', every: 1.3, dmg: 20, range: 7 },
  2: { c: 50, hp: 320, t: 'Bloque les lucioles' },
  1: { c: 125, hp: 60, t: 'Ralentit et blesse autour', every: 1, dmg: 8 },
  5: { c: 200, hp: 60, t: 'Gros tir sur 3 colonnes', every: 2.4, dmg: 40, range: 7 },
};
const WAVES = 8;
let S, sel = 0;
const say = t => $('msg').innerHTML = t;
function start() { S = { g: Array(COLS * ROWS).fill(null), bugs: [], shots: [], orbs: [], light: 200, lives: 5, wave: 0, queue: [], gap: 20, t: 0, over: false, rain: 5 }; hud(); tray(); }
function hud() { $('hud').innerHTML = `<span>Lumière <b>${S.light}</b></span><span>Vague <b>${S.wave}</b>/${WAVES}</span><span>Serre <b style="color:#ff7a9a">${'♥'.repeat(S.lives)}</b></span><div id="bar"><i style="width:${S.wave / WAVES * 100}%"></i></div>`; }
function tray() {
  const t = $('tray'); t.innerHTML = '';
  for (const k of [0, 3, 2, 1, 5]) { const b = document.createElement('button'); b.dataset.k = k; b.className = 'card' + (k === sel ? ' on' : ''); b.style.minWidth = '60px'; b.style.maxWidth = '100px'; b.appendChild(seedIcon(k)); b.insertAdjacentHTML('beforeend', `<strong>${DEF[k].c}</strong><span>${DEF[k].t}</span>`); b.onclick = () => { sel = k; tray(); }; t.appendChild(b); }
  prices();
}
const prices = () => { for (const b of $('tray').children) b.style.opacity = S.light >= DEF[b.dataset.k].c ? 1 : .45; };
function wave() { S.wave++; const n = 2 + Math.round(S.wave * 1.5) - 1; for (let i = 0; i < n; i++) S.queue.push({ big: S.wave >= 3 && i % 5 === 4, fast: S.wave >= 5 && i % 4 === 1, d: i * Math.max(1.2, 3.2 - S.wave * .25) }); S.t = 0; say(S.wave === WAVES ? 'Dernière vague !' : 'Vague ' + S.wave); Snd.tone(180, .5, .08, 'sawtooth', 90); hud(); }
const cellPos = (c, y) => [8 + c * CS + CS / 2, G.top + y * CH + CH / 2];
function step(dt) {
  S.gap -= dt; if (!S.queue.length && !S.bugs.length && S.wave >= WAVES) { S.over = true; Snd.garland(); city(1); return panel('La serre est sauvée', `<p>Les ${WAVES} vagues sont repoussées.</p>`, [['Rejouer', () => { city(.3); start(); }]]); }
  if (S.wave < WAVES && (S.gap <= 0 || (S.wave && !S.queue.length && !S.bugs.length && S.gap > 4))) { if (S.gap <= 0) { wave(); S.gap = 26; } else S.gap = 4; }
  S.t += dt; while (S.queue.length && S.queue[0].d <= S.t) { const q = S.queue.shift(), hp = (q.big ? 200 : q.fast ? 40 : 70) * (1 + S.wave * .09); S.bugs.push({ c: Math.random() * COLS | 0, y: -.6, hp, max: hp, v: q.fast ? .5 : q.big ? .2 : .3, big: q.big, fast: q.fast, slow: 0, bite: 0 }); }
  if ((S.rain -= dt) <= 0) { S.rain = 8; S.orbs.push({ c: Math.random() * COLS | 0, y: -.3, to: 1 + Math.random() * 5, v: 25, life: 12 }); }
  for (const o of S.orbs) { if (o.y < o.to) o.y += dt * .8; o.life -= dt; } S.orbs = S.orbs.filter(o => o.life > 0);
  S.g.forEach((p, i) => {
    if (!p) return; const D = DEF[p.k], [c, r] = xy(i); p.cd -= dt;
    if (p.k === 0 && p.cd <= 0) { p.cd = D.every; S.orbs.push({ c, y: r, to: r, v: 25, life: 10 }); }
    if (D.range && p.cd <= 0) { const cols = p.k === 5 ? [c - 1, c, c + 1] : [c], hit = cols.filter(q => S.bugs.some(b => b.c === q && b.y < r + .2)); if (hit.length) { p.cd = D.every; for (const q of hit) S.shots.push({ c: q, y: r - .3, dmg: D.dmg, col: COL(p.k) }); Snd.tone(p.k === 5 ? 300 : 700, .07, .025, 'square', 200); } }
    if (p.k === 1) { for (const b of S.bugs) if (Math.abs(b.c - c) <= 1 && Math.abs(b.y - r) <= 1.2) { b.slow = .3; b.hp -= D.dmg * dt; } }
  });
  for (const s of S.shots) { s.y -= dt * 7; const b = S.bugs.find(b => b.c === s.c && Math.abs(b.y - s.y) < .35 && b.hp > 0); if (b) { b.hp -= s.dmg; s.y = -9; burst(...cellPos(b.c, b.y), s.col, 5); } } S.shots = S.shots.filter(s => s.y > -1);
  for (const b of S.bugs) {
    b.slow -= dt; const r = Math.round(b.y + .3), i = at(b.c, r), p = i >= 0 ? S.g[i] : null;
    if (p && r - b.y < .6 && r - b.y > -.1) { p.hp -= (b.big ? 40 : 16) * dt; if ((b.bite -= dt) <= 0) { b.bite = .5; burst(...foot(i), '#ff5a78', 4); } if (p.hp <= 0) { S.g[i] = null; burst(...foot(i), COL(p.k), 20); Snd.glass(); } }
    else b.y += b.v * dt * (b.slow > 0 ? .45 : 1);
    if (b.y > ROWS - .3) { b.hp = 0; b.leak = true; S.lives--; Snd.thunder(); hud(); }
  }
  for (const b of S.bugs) if (b.hp <= 0 && !b.leak) burst(...cellPos(b.c, b.y), '#b47cff', 14);
  S.bugs = S.bugs.filter(b => b.hp > 0);
  if (S.lives <= 0) { S.over = true; city(0); panel('Black-out', `<p>Les lucioles noires ont pris la serre à la vague <b>${S.wave}</b>.</p>`, [['Rejouer', () => { city(.3); start(); }]]); }
}
function tap(x, y) {
  if (S.over || !$('panel').hidden) return;
  const o = S.orbs.find(o => { const [ox, oy] = cellPos(o.c, o.y); return Math.hypot(ox - x, oy - y) < 14; });
  if (o) { S.light += o.v; S.orbs.splice(S.orbs.indexOf(o), 1); burst(...cellPos(o.c, o.y), '#ffe9a0', 10); Snd.tone(1200, .1, .04, 'triangle', 1800); hud(); prices(); return; }
  const c = Math.floor((x - 8) / CS), r = Math.floor((y - G.top) / CH), i = at(c, r); if (i < 0) return;
  if (S.g[i] || S.light < DEF[sel].c) return Snd.no();
  S.light -= DEF[sel].c; S.g[i] = { k: sel, hp: DEF[sel].hp, cd: sel === 0 ? 4 : .5 }; burst(...foot(i), COL(sel)); Snd.plant(); hud(); prices();
}
function bug(b) {
  const [x, y] = cellPos(b.c, b.y), k = G.k, s = b.big ? 2 : 1, w = Math.sin(G.t * 30 + b.c * 3) > 0;
  glow(x, y, '#8a3cff', b.big ? 22 : 14, .5);
  k.fillStyle = '#d8c8ff'; if (w) { k.fillRect(x - 8 * s, y - 5 * s, 5 * s, 2 * s); k.fillRect(x + 3 * s, y - 5 * s, 5 * s, 2 * s); } else { k.fillRect(x - 7 * s, y - 2 * s, 4 * s, 2 * s); k.fillRect(x + 3 * s, y - 2 * s, 4 * s, 2 * s); }
  k.fillStyle = '#12081e'; k.fillRect(x - 3 * s, y - 4 * s, 6 * s, 8 * s); k.fillRect(x - 4 * s, y - 2 * s, 8 * s, 4 * s);
  k.fillStyle = b.fast ? '#ffd23f' : '#ff3f6a'; k.fillRect(x - 2 * s, y + s, s, s); k.fillRect(x + s, y + s, s, s);
  if (b.hp < b.max) { k.fillStyle = '#000000aa'; k.fillRect(x - 7, y - 6 * s - 3, 14, 2); k.fillStyle = '#ff5a78'; k.fillRect(x - 7, y - 6 * s - 3, Math.max(0, 14 * b.hp / b.max), 2); }
}
setup(COLS, ROWS);
G.cv.addEventListener('pointerdown', e => { const b = G.cv.getBoundingClientRect(); tap((e.clientX - b.left) / b.width * G.cv.width, (e.clientY - b.top) / b.height * G.cv.height); });
const rules = () => panel('La défense de la serre', '<p>Des <b>lucioles noires</b> descendent. Si 5 atteignent le bas, c’est perdu.</p><p>Touche les <b>boules de lumière</b> pour les ramasser, puis choisis une plante et pose-la.</p><p>La Lumiherbe produit la lumière, le cactus tire, la fougère bloque, le champignon ralentit, l’arbre-étoile frappe fort.</p>', [['Jouer']]);
$('bHelp').onclick = rules; city(.3); start(); say('La première vague arrive. Pose d’abord des Lumiherbes.'); rules();
loop(dt => {
  if (!S.over && $('panel').hidden) step(dt);
  clear(); S.g.forEach((p, i) => { tub(i); if (p) { plant(i, p.k); if (p.hp < DEF[p.k].hp) { const [x, y] = foot(i); G.k.fillStyle = '#000000aa'; G.k.fillRect(x - 10, y + 3, 20, 2); G.k.fillStyle = '#7dff8a'; G.k.fillRect(x - 10, y + 3, 20 * p.hp / DEF[p.k].hp | 0, 2); } } });
  G.k.fillStyle = '#ff5a7866'; G.k.fillRect(8, G.top + ROWS * CH + 3, COLS * CS, 2);
  for (const s of S.shots) { const [x, y] = cellPos(s.c, s.y); G.k.fillStyle = s.col; G.k.fillRect(x - 1, y - 3, 3, 6); G.k.fillStyle = '#fff'; G.k.fillRect(x, y - 2, 1, 3); glow(x, y, s.col, 8, .6); }
  for (const b of S.bugs) bug(b);
  for (const o of S.orbs) { const [x, y] = cellPos(o.c, o.y), q = 3 + Math.sin(G.t * 6 + o.c) * .8 | 0; if (o.life > 3 || Math.sin(G.t * 12) > 0) { glow(x, y, '#ffe07a', 16, .8); G.k.fillStyle = '#fff4c0'; G.k.fillRect(x - q, y - 1, q * 2 + 1, 3); G.k.fillRect(x - 1, y - q, 3, q * 2 + 1); } }
  effects(dt);
});
