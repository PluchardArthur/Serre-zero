// Le jardinier survivant : on se déplace au pouce, les plantes semées derrière soi tirent toutes seules.
const END_T = 300, BOSS_T = 240, BEST = 'sz-jardinier';
const cv = $('view'), k = cv.getContext('2d'); G.k = k; let VW = 180, VH = 300;
let S, stick = null, keys = {}, paused = false;
const PL = { // les plantes-armes
  3: { n: 'Cactus Tesla', t: 'Tire des éclairs sur la nuée la plus proche', every: l => .75 * .87 ** (l - 1), dmg: l => 11 + 4 * l },
  1: { n: 'Champi-néon', t: 'Nuage de spores : blesse et ralentit autour', r: l => 24 + 4 * l, dmg: l => 7 + 5 * l },
  2: { n: 'Fougère fibre', t: 'Fouet circulaire qui repousse', every: () => 1.8, r: l => 28 + 4 * l, dmg: l => 12 + 7 * l },
  4: { n: 'Lotus plasma', t: 'Foudre qui saute d’ennemi en ennemi', every: l => 2.2 * .9 ** (l - 1), dmg: l => 22 + 8 * l },
  5: { n: 'Arbre-étoile', t: 'Fait tomber des étoiles qui explosent', every: l => 3 * .88 ** (l - 1), dmg: l => 35 + 14 * l },
};
const GIFT = {
  sow: ['Semeur pressé', 'Tu sèmes plus souvent', () => S.sowEvery *= .82, 4],
  life: ['Racines profondes', 'Tes plantes vivent plus longtemps', () => S.life += 2.5, 4],
  speed: ['Bottes à ressort', 'Tu cours plus vite', () => S.speed *= 1.12, 3],
  magnet: ['Aimant à lumière', 'La lumière vient à toi de plus loin', () => S.magnet += 14, 3],
  heart: ['Sève', '+1 cœur et soin complet', () => { S.max++; S.hp = S.max; }, 4],
};
const fmt = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`;
const near = (x, y, max = 1e9, not) => { let b = null, d = max; for (const e of S.foes) { if (e.hp <= 0 || (not && not.has(e))) continue; const q = Math.hypot(e.x - x, e.y - y) - e.r; if (q < d) { d = q; b = e; } } return b; };
function start() {
  S = { x: 0, y: 0, face: 1, walk: 0, hp: 5, max: 5, inv: 0, t: 0, lvl: 1, xp: 0, need: 5, kills: 0, speed: 46, sowEvery: 2.1, sow: .4, life: 9, magnet: 34, plants: [], foes: [], motes: [], shots: [], fx: [], own: { 3: 1 }, taken: {}, spawn: 1, boss: null, over: false };
  G.parts = []; G.floats = []; stick = null; paused = false; city(.25); $('msg').innerHTML = 'Glisse ton pouce pour courir. Tu sèmes tout seul.'; hud(); tray();
}
function hud() {
  $('hud').innerHTML = `<span>Temps <b>${fmt(S.t)}</b></span><span>Niveau <b>${S.lvl}</b></span><span>Chassés <b>${S.kills}</b></span><span style="color:#ff7a9a">${'♥'.repeat(Math.max(0, S.hp))}<span style="opacity:.25">${'♥'.repeat(S.max - Math.max(0, S.hp))}</span></span><div id="bar"><i style="width:${S.xp / S.need * 100}%"></i></div>`;
}
function tray() {
  const t = $('tray'); t.innerHTML = '';
  for (const id in S.own) { const d = document.createElement('div'); d.className = 'slot'; d.appendChild(seedIcon(+id)); d.insertAdjacentHTML('beforeend', `<span>niv. ${S.own[id]}</span>`); t.appendChild(d); }
}
function levelUp() {
  const pool = [];
  for (const id in PL) { const l = S.own[id] || 0; if (l < 5) pool.push({ icon: +id, name: PL[id].n, tag: l ? `niveau ${l + 1}` : 'nouvelle', text: PL[id].t, w: l ? 2 : 2.4, go: () => S.own[id] = l + 1 }); }
  for (const id in GIFT) { const [n, txt, fn, cap] = GIFT[id]; if ((S.taken[id] || 0) < cap) pool.push({ name: n, tag: '', text: txt, w: 1, go: () => { S.taken[id] = (S.taken[id] || 0) + 1; fn(); } }); }
  const pick = []; while (pick.length < 3 && pool.length) { let r = Math.random() * pool.reduce((a, p) => a + p.w, 0), i = 0; while ((r -= pool[i].w) > 0) i++; pick.push(pool.splice(i, 1)[0]); }
  if (!pick.length) { S.hp = S.max; return; }
  stick = null; keys = {}; Snd.gold(); panel(`Niveau ${S.lvl}`, '', []); const body = $('panel').querySelector('.body'), shown = performance.now();
  for (const p of pick) {
    const b = document.createElement('button'); b.className = 'pick'; if (p.icon != null) b.appendChild(seedIcon(p.icon)); else b.insertAdjacentHTML('beforeend', '<i>✦</i>');
    b.insertAdjacentHTML('beforeend', `<span><strong>${p.name}</strong> <em>${p.tag}</em><br>${p.text}</span>`);
    b.onclick = () => { if (performance.now() - shown < 350) return; p.go(); $('panel').hidden = true; S.inv = Math.max(S.inv, .8); hud(); tray(); }; body.appendChild(b);
  }
}
function hurt(e, dmg, push = 0, fx = S.x, fy = S.y) {
  if (e.hp <= 0) return; e.hp -= dmg; e.flash = .08;
  if (push && !e.boss) { const d = Math.hypot(e.x - fx, e.y - fy) || 1; e.x += (e.x - fx) / d * push; e.y += (e.y - fy) / d * push; }
  if (e.hp <= 0) { S.kills++; burst(e.x, e.y, e.col, e.boss ? 120 : 8); if (e.boss) return win(); const v = e.elite ? 6 : 1; S.motes.push({ x: e.x, y: e.y, v }); if (e.elite && Math.random() < .5) S.motes.push({ x: e.x + 6, y: e.y, v: 0, heal: true }); }
}
function spawn(kind) {
  const a = Math.random() * 6.28, d = Math.hypot(VW, VH) / 2 + 12, x = S.x + Math.cos(a) * d, y = S.y + Math.sin(a) * d, m = 1 + S.t / 75;
  const T = { fly: { r: 4, hp: 16 * m, v: 19, col: '#b47cff' }, fast: { r: 3, hp: 10 * m, v: 34, col: '#ffd23f' }, big: { r: 7, hp: 70 * m, v: 13, col: '#ff5a78' }, elite: { r: 10, hp: 340 * m, v: 16, col: '#3df5ff', elite: true }, boss: { r: 20, hp: 3600, v: 17, col: '#ff3fa4', boss: true } }[kind];
  const e = { ...T, kind, x, y, max: T.hp, flash: 0, ph: Math.random() * 6 }; S.foes.push(e); return e;
}
function sow() {
  const pool = []; for (const id in S.own) for (let i = 0; i < S.own[id] + 1; i++) pool.push(+id);
  const id = pool[Math.random() * pool.length | 0]; S.plants.push({ k: id, l: S.own[id], x: S.x, y: S.y + 5, age: 0, cd: .25 }); burst(S.x, S.y + 5, COL(id), 6);
}
function step(dt) {
  S.t += dt; S.inv -= dt;
  let mx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), my = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
  if (stick) { mx = (stick.cx - stick.x) / 22; my = (stick.cy - stick.y) / 22; }
  const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
  S.x += mx * S.speed * dt; S.y += my * S.speed * dt; S.walk = m > .1 ? S.walk + dt * 10 : 0; if (Math.abs(mx) > .15) S.face = Math.sign(mx);
  if ((S.sow -= dt) <= 0) { S.sow = S.sowEvery; sow(); }
  if ((S.spawn -= dt) <= 0 && S.foes.length < 140) {
    S.spawn = Math.max(.22, 1.15 - S.t / 260) * (S.boss ? 1.8 : 1); const n = 1 + (S.t / 70 | 0);
    for (let i = 0; i < n; i++) spawn(S.t > 100 && Math.random() < .12 ? 'big' : S.t > 45 && Math.random() < .2 ? 'fast' : 'fly');
    const wave = S.t / 60 | 0; if (wave > (S.wave || 0) && wave < 4) { S.wave = wave; spawn('elite'); Snd.tone(160, .6, .08, 'sawtooth', 80); $('msg').innerHTML = 'Une grosse créature approche…'; if (wave === 2) for (let i = 0; i < 24; i++) spawn('fly'); }
  }
  if (!S.boss && S.t >= BOSS_T) { S.boss = spawn('boss'); Snd.thunder(); $('msg').innerHTML = '<b style="color:#ff7ac0">La Reine des ombres arrive.</b> Abats-la avant 5:00.'; }
  for (const p of S.plants) {
    p.age += dt; p.cd -= dt; const P = PL[p.k]; if (p.age < .5) continue;
    if (p.k === 1) { const r = P.r(p.l); for (const e of S.foes) if (Math.hypot(e.x - p.x, e.y - p.y) < r + e.r) { e.slow = .15; hurt(e, P.dmg(p.l) * dt); e.flash = 0; } continue; }
    if (p.cd > 0) continue;
    if (p.k === 3) { const e = near(p.x, p.y, 80); if (!e) continue; const d = Math.hypot(e.x - p.x, e.y - p.y + 8) || 1; S.shots.push({ x: p.x, y: p.y - 8, vx: (e.x - p.x) / d * 150, vy: (e.y - p.y + 8) / d * 150, l: .7, dmg: P.dmg(p.l) }); Snd.tone(900, .04, .012, 'square', 300); }
    if (p.k === 2) { const r = P.r(p.l); if (!near(p.x, p.y, r)) continue; for (const e of S.foes) if (Math.hypot(e.x - p.x, e.y - p.y) < r + e.r) hurt(e, P.dmg(p.l), 9, p.x, p.y); S.fx.push({ ring: r, x: p.x, y: p.y, l: .25, col: COL(2) }); }
    if (p.k === 4) { let e = near(p.x, p.y, 70); if (!e) continue; const seen = new Set(), pts = [[p.x, p.y - 10]]; for (let i = 0; e && i < 2 + p.l; i++) { seen.add(e); pts.push([e.x, e.y]); hurt(e, P.dmg(p.l)); e = near(e.x, e.y, 38, seen); } S.fx.push({ pts, l: .18, col: '#ffb0ff' }); Snd.tone(500, .09, .02, 'sawtooth', 1400); }
    if (p.k === 5) { const a = S.foes.filter(e => Math.abs(e.x - p.x) < 80 && Math.abs(e.y - p.y) < 100); if (!a.length) continue; const e = a[Math.random() * a.length | 0]; S.fx.push({ star: true, x: e.x, y: e.y, l: .45, dmg: P.dmg(p.l), col: '#fff2a0' }); }
    p.cd = P.every(p.l);
  }
  S.plants = S.plants.filter(p => p.age < S.life);
  for (const s of S.shots) { s.x += s.vx * dt; s.y += s.vy * dt; s.l -= dt; const e = S.foes.find(e => e.hp > 0 && Math.hypot(e.x - s.x, e.y - s.y) < e.r + 3); if (e) { hurt(e, s.dmg, 2, s.x - s.vx, s.y - s.vy); s.l = 0; } } S.shots = S.shots.filter(s => s.l > 0);
  for (const f of S.fx) { f.l -= dt; if (f.star && f.l <= 0) { for (const e of S.foes) if (Math.hypot(e.x - f.x, e.y - f.y) < 18 + e.r) hurt(e, f.dmg, 6, f.x, f.y); burst(f.x, f.y, f.col, 16); S.fx.push({ ring: 18, x: f.x, y: f.y, l: .2, col: f.col }); f.star = false; Snd.tone(220, .1, .025, 'triangle', 60); } } S.fx = S.fx.filter(f => f.l > 0);
  for (const e of S.foes) {
    e.flash -= dt; e.slow -= dt; const dx = S.x - e.x, dy = S.y - e.y, d = Math.hypot(dx, dy) || 1, v = e.v * (e.slow > 0 ? .5 : 1);
    e.x += dx / d * v * dt + Math.sin(S.t * 5 + e.ph) * 5 * dt; e.y += dy / d * v * dt + Math.cos(S.t * 4 + e.ph) * 5 * dt;
    if (d > 320 && !e.boss) { e.x = S.x + dx * .7; e.y = S.y + dy * .7; }
    if (e.hp > 0 && d < e.r + 4 && S.inv <= 0) { S.hp--; S.inv = 1.2; Snd.glass(); burst(S.x, S.y, '#ff5a78', 20); for (const o of S.foes) if (Math.hypot(o.x - S.x, o.y - S.y) < 34) hurt(o, 4, 18); hud(); if (S.hp <= 0) return lose('Les ombres t’ont rattrapé.'); }
  }
  S.foes = S.foes.filter(e => e.hp > 0);
  for (const o of S.motes) { const dx = S.x - o.x, dy = S.y - o.y, d = Math.hypot(dx, dy) || 1; if (o.on || d < S.magnet) { o.on = true; o.x += dx / d * 130 * dt; o.y += dy / d * 130 * dt; } if (d < 6) { o.got = true; if (o.heal) { S.hp = Math.min(S.max, S.hp + 1); Snd.plant(); } else { S.xp += o.v; Snd.tick(); } } }
  S.motes = S.motes.filter(o => !o.got); if (S.motes.length > 260) S.motes.splice(0, 40);
  if (S.over) return;
  if (S.t >= END_T) return lose('L’aube n’est pas venue : la Reine des ombres a gardé le quartier.');
  if (S.xp >= S.need) { S.xp -= S.need; S.lvl++; S.need = Math.round(4 + S.lvl * 2); levelUp(); }
}
const record = () => { let best = 0; try { best = +localStorage.getItem(BEST) || 0; localStorage.setItem(BEST, Math.max(best, Math.floor(S.t))); } catch (e) { } return best; };
function lose(why) { S.over = true; Snd.tone(220, 1.2, .1, 'sawtooth', 40); const b = record(); panel('Fini', `<p>${why}</p><p>Tu as tenu <b>${fmt(S.t)}</b> · niveau <b>${S.lvl}</b> · <b>${S.kills}</b> créatures chassées.</p>${b ? `<p>Record précédent : ${fmt(b)}.</p>` : ''}`, [['Rejouer', start]]); }
function win() { S.over = true; Snd.garland(); city(1); record(); panel('Le quartier se rallume', `<p>La Reine des ombres est tombée à <b>${fmt(S.t)}</b>.</p><p>Niveau <b>${S.lvl}</b> · <b>${S.kills}</b> créatures chassées.</p>`, [['Rejouer', start]]); }

/* ---------- Dessin ---------- */
const R = (x, y, w, h, c) => { k.fillStyle = c; k.fillRect(Math.round(x), Math.round(y), w, h); };
function ground(cx, cy) {
  R(cx, cy, VW + 2, VH + 2, '#0b1322');
  const T = 32; for (let gy = Math.floor(cy / T); gy * T < cy + VH; gy++) for (let gx = Math.floor(cx / T); gx * T < cx + VW; gx++) {
    const h = Math.abs((gx * 73856093) ^ (gy * 19349663)) % 997, x = gx * T, y = gy * T; R(x + 1, y + 1, T - 2, T - 2, ['#101a2e', '#121d32', '#0e182b'][h % 3]);
    if (h % 7 === 0) { R(x + 8, y + 10, 12, 9, '#1b2a42'); for (let i = 0; i < 3; i++) R(x + 10, y + 12 + i * 2, 8, 1, '#0a1220'); }
    if (h % 11 === 0) R(x + 4, y + 22, 2, 2, ['#ff3fa4', '#3df5ff', '#ffd23f'][h % 3]);
    if (h % 13 === 0) { k.globalAlpha = .18; R(x + 6, y + 6, 20, 14, '#3df5ff'); k.globalAlpha = 1; }
  }
}
function hero() {
  const x = Math.round(S.x), y = Math.round(S.y), step = Math.round(Math.sin(S.walk)), f = S.face;
  if (S.inv > 0 && (S.inv * 12 | 0) % 2) return;
  glow(x, y - 4, '#bfefff', 22, .35); k.fillStyle = '#00000077'; k.fillRect(x - 5, y + 5, 10, 2);
  R(x - 3, y + 2 + Math.max(0, step), 2, 4 - Math.max(0, step), '#28344a'); R(x + 1, y + 2 + Math.max(0, -step), 2, 4 - Math.max(0, -step), '#28344a');
  R(x - 4, y - 4, 8, 7, '#e8b030'); R(x - 2, y - 4, 4, 7, '#ffd23f'); R(x - 3 - (f > 0 ? 3 : -6), y - 3, 3, 5, '#3a8a62');
  R(x - 3, y - 9, 6, 5, '#f0c8a8'); R(x - 5, y - 10, 10, 2, '#3a8a62'); R(x - 3, y - 12, 6, 2, '#3a8a62'); R(x + (f > 0 ? 0 : -2), y - 7, 1, 2, '#2a1a20'); R(x + (f > 0 ? 2 : -0), y - 7, 1, 2, '#2a1a20');
}
function foe(e) {
  const x = Math.round(e.x), y = Math.round(e.y), r = e.r, body = e.flash > 0 ? '#ffffff' : '#170c26', w = Math.sin(S.t * 22 + e.ph) > 0;
  if (e.boss || e.elite) glow(x, y, e.col, r * 2.6, .5);
  const wy = y - (w ? r * .8 : r * .2); R(x - r * 1.9, wy, Math.round(r), Math.max(1, r / 3 | 0), '#c9b8f0'); R(x + r * .9, wy, Math.round(r), Math.max(1, r / 3 | 0), '#c9b8f0');
  k.fillStyle = e.col; k.beginPath(); k.arc(x, y, r + 1, 0, 7); k.fill(); k.fillStyle = body; k.beginPath(); k.arc(x, y, r, 0, 7); k.fill();
  const s = Math.max(1, r / 4 | 0); R(x - r / 2, y - 1, s, s, e.col); R(x + r / 2 - s, y - 1, s, s, e.col);
  if (e.boss) { for (let i = -2; i <= 2; i++) R(x + i * 6 - 1, y - r - 6 - (i % 2 ? 0 : 4), 3, 8, '#ffd23f'); }
  if ((e.elite || e.boss) && e.hp < e.max) { R(x - r, y + r + 3, r * 2, 3, '#000000'); R(x - r, y + r + 3, Math.max(0, r * 2 * e.hp / e.max), 3, '#ff5a78'); }
}
function drawPlant(p) {
  const left = S.life - p.age, st = Math.min(STAGES - 1, p.age / .5 * (STAGES - 1) | 0), sp = SPR[p.k][st][Math.round(2 + 1.6 * Math.sin(G.t * 2 + p.x))];
  k.globalAlpha = left < 1.5 ? Math.max(.15, left / 1.5) : 1; k.drawImage(sp.A, Math.round(p.x - OX), Math.round(p.y - OY)); k.drawImage(sp.E, Math.round(p.x - OX), Math.round(p.y - OY)); k.globalAlpha = 1;
  glow(p.x, p.y - 8, COL(p.k), 16, .3 * Math.min(1, left));
}
function draw(dt) {
  const cx = Math.round(S.x - VW / 2), cy = Math.round(S.y - VH / 2);
  k.setTransform(1, 0, 0, 1, -cx, -cy); ground(cx, cy);
  for (const p of S.plants) if (p.k === 1 && p.age > .5) { const r = PL[1].r(p.l); k.globalAlpha = .13 + .05 * Math.sin(G.t * 4 + p.x); k.fillStyle = COL(1); k.beginPath(); k.arc(p.x, p.y, r, 0, 7); k.fill(); k.globalAlpha = 1; }
  for (const o of S.motes) { const c = o.heal ? '#ff6a90' : o.v > 1 ? '#3df5ff' : '#ffe9a0'; glow(o.x, o.y, c, o.heal ? 9 : 5, .6); R(o.x - 1, o.y - 1, o.heal ? 4 : 2, o.heal ? 4 : 2, c); }
  const list = [...S.plants.map(p => [p.y, () => drawPlant(p)]), ...S.foes.map(e => [e.y, () => foe(e)]), [S.y + 5, hero]].sort((a, b) => a[0] - b[0]); for (const [, f] of list) f();
  for (const s of S.shots) { glow(s.x, s.y, '#fff27a', 7, .8); R(s.x - 1, s.y - 1, 3, 3, '#fffbe0'); }
  for (const f of S.fx) {
    if (f.ring) { k.strokeStyle = f.col; k.globalAlpha = f.l * 4; k.lineWidth = 2; k.beginPath(); k.arc(f.x, f.y, f.ring * (1.1 - f.l * 1.6), 0, 7); k.stroke(); k.globalAlpha = 1; }
    else if (f.pts) { k.strokeStyle = f.col; k.lineWidth = 1; k.beginPath(); f.pts.forEach(([x, y], i) => { if (!i) return k.moveTo(x, y); const [px, py] = f.pts[i - 1]; k.lineTo((x + px) / 2 + Math.random() * 8 - 4, (y + py) / 2 + Math.random() * 8 - 4); k.lineTo(x, y); }); k.stroke(); }
    else if (f.star) { const u = f.l / .45; glow(f.x + u * 30, f.y - u * 70, f.col, 10, .9); R(f.x + u * 30 - 1, f.y - u * 70 - 1, 3, 3, f.col); }
  }
  effects(dt);
  k.setTransform(1, 0, 0, 1, 0, 0);
  if (S.boss && S.boss.hp > 0) { R(8, 6, VW - 16, 4, '#000000cc'); R(8, 6, (VW - 16) * S.boss.hp / S.boss.max, 4, '#ff3fa4'); const dx = S.boss.x - S.x, dy = S.boss.y - S.y; if (Math.abs(dx) > VW / 2 || Math.abs(dy) > VH / 2) { const s = Math.min((VW / 2 - 8) / Math.abs(dx || 1), (VH / 2 - 8) / Math.abs(dy || 1)); R(VW / 2 + dx * s - 2, VH / 2 + dy * s - 2, 5, 5, '#ff3fa4'); } }
  if (stick) { const q = (x, y, r, c) => { k.strokeStyle = c; k.lineWidth = 1; k.beginPath(); k.arc(x, y, r, 0, 7); k.stroke(); }; q(stick.x, stick.y, 20, '#ffffff55'); const dx = stick.cx - stick.x, dy = stick.cy - stick.y, d = Math.max(1, Math.hypot(dx, dy) / 20); q(stick.x + dx / d, stick.y + dy / d, 7, '#ffffffcc'); }
}
function size() { const b = $('stage').getBoundingClientRect(); if (!b.width || !b.height) return; const s = Math.max(1.6, b.width / (b.width > b.height ? 320 : 190)); VW = Math.round((b.width - 4) / s); VH = Math.round((b.height - 4) / s); cv.width = VW; cv.height = VH; k.imageSmoothingEnabled = false; cv.style.width = VW * s + 'px'; cv.style.height = VH * s + 'px'; }
new ResizeObserver(size).observe($('stage'));
const pos = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * VW, (e.clientY - b.top) / b.height * VH]; };
const zone = $('stage');
zone.addEventListener('pointerdown', e => { if (!$('panel').hidden) return; const [x, y] = pos(e); zone.setPointerCapture(e.pointerId); stick = { id: e.pointerId, x, y, cx: x, cy: y }; });
zone.addEventListener('pointermove', e => { if (!stick || e.pointerId !== stick.id) return; [stick.cx, stick.cy] = pos(e); const dx = stick.cx - stick.x, dy = stick.cy - stick.y, d = Math.hypot(dx, dy); if (d > 26) { stick.x += dx * (1 - 26 / d); stick.y += dy * (1 - 26 / d); } });
for (const ev of ['pointerup', 'pointercancel']) zone.addEventListener(ev, e => { if (stick && e.pointerId === stick.id) stick = null; });
const KEY = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' };
addEventListener('keydown', e => { if (KEY[e.code]) { keys[KEY[e.code]] = true; e.preventDefault(); } }); addEventListener('keyup', e => { if (KEY[e.code]) keys[KEY[e.code]] = false; });
addEventListener('blur', () => { keys = {}; stick = null; });
addEventListener('pointerdown', () => Snd.wake());
const rules = () => panel('Le jardinier survivant', '<p>Glisse ton pouce pour courir (ou les flèches sur PC). Tu <b>sèmes tout seul</b> derrière toi, et tes plantes attaquent les ombres.</p><p>Ramasse la <b>lumière</b> qu’elles lâchent pour monter de niveau et choisir un pouvoir.</p><p>Tes plantes fanent vite : l’astuce est de tourner et d’attirer la nuée à travers ton jardin. À 4:00 arrive la <b>Reine des ombres</b>.</p>', [['Jouer']]);
$('bHelp').onclick = rules; size(); start(); rules();
let acc = 0;
loop(dt => { if (!S.over && $('panel').hidden) { step(dt); if ((acc += dt) > .2) { acc = 0; hud(); } draw(dt); } else draw(0); });
