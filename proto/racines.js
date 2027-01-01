// Le réseau de racines : tirer des racines entre les serres et les immeubles qui réclament de la lumière.
const W = 190, H = 260, COLS = ['#3df5ff', '#ff3fa4', '#ffd23f'], KIND = [0, 1, 3], NIGHT = 30, DARK = 30, BEST = 'sz-racines';
const cv = $('view'), k = cv.getContext('2d'); cv.width = W; cv.height = H;
G.k = k; let S, drag = null, t = 0, paused = false;
const say = s => $('msg').innerHTML = s;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function spot(min) { for (let n = 0; n < 400; n++) { const p = { x: 16 + Math.random() * (W - 32), y: 20 + Math.random() * (H - 36) }; const m = n < 250 ? min : min * .6; if (S.nodes.every(q => dist(p, q) > m) && S.edges.every(e => segDist(p, S.nodes[e.a], S.nodes[e.b]) > 9)) return p; } return null; }
function segDist(p, a, b) { const dx = b.x - a.x, dy = b.y - a.y, u = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p.x - a.x - u * dx, p.y - a.y - u * dy); }
function addSerre(c, near) { const p = near ? { x: near[0], y: near[1] } : spot(40); if (!p) return; S.nodes.push({ ...p, serre: true, c, cap: 5 }); S.colors = Math.max(S.colors, c + 1); }
function addHouse(c) {
  const src = S.nodes.filter(n => n.serre && n.c === c), s = src[Math.random() * src.length | 0];
  let p; for (let n = 0; n < 20; n++) { p = spot(27); if (!p || S.night > 2 || dist(p, s) < 85) break; } // les premières nuits, près de leur serre
  if (p) S.nodes.push({ ...p, c, need: 1, dark: 0, on: false });
}
function start() {
  S = { nodes: [], edges: [], root: 420, bridges: 1, night: 1, clock: 0, next: 5, colors: 0, lit: 0, over: false }; paused = false;
  addSerre(0, [55, 150]); addSerre(1, [140, 95]); addHouse(0); addHouse(1); flow(); hud(); tray();
  say('Glisse d’une <b>serre</b> vers un immeuble de la même couleur pour tirer une racine.');
}
const used = () => S.edges.reduce((a, e) => a + e.len, 0);
const crosses = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
const bridgesUsed = () => S.edges.filter(e => e.bridge).length;
// Le courant : dans chaque réseau relié, les serres d'une couleur alimentent les immeubles de cette couleur, les plus proches d'abord.
function flow() {
  const adj = S.nodes.map(() => []); for (const e of S.edges) { adj[e.a].push(e.b); adj[e.b].push(e.a); }
  S.nodes.forEach(n => { if (!n.serre) n.on = false; else n.load = 0; });
  for (let c = 0; c < 3; c++) {
    const srcs = S.nodes.map((n, i) => n.serre && n.c === c ? i : -1).filter(i => i >= 0), seen = new Set(srcs), q = srcs.map(i => [i, i]);
    const left = S.nodes.map(n => n.serre && n.c === c ? n.cap : 0), comp = new Map(); // capacité restante par réseau
    const root = S.nodes.map((_, i) => i), find = i => root[i] === i ? i : root[i] = find(root[i]); for (const e of S.edges) root[find(e.a)] = find(e.b);
    for (const i of srcs) comp.set(find(i), (comp.get(find(i)) || 0) + left[i]);
    for (let h = 0; h < q.length; h++) { const [i] = q[h]; for (const j of adj[i]) if (!seen.has(j)) { seen.add(j); q.push([j]); const n = S.nodes[j]; if (!n.serre && n.c === c) { const r = find(j), av = comp.get(r) || 0; if (av >= n.need) { n.on = true; comp.set(r, av - n.need); } } } }
    for (const i of srcs) { const r = find(i), total = srcs.filter(j => find(j) === r).reduce((a, j) => a + S.nodes[j].cap, 0); S.nodes[i].free = Math.round((comp.get(r) || 0) * S.nodes[i].cap / (total || 1)); }
  }
}
function link(a, b) {
  const A = S.nodes[a], B = S.nodes[b], len = Math.round(dist(A, B));
  if (S.edges.some(e => (e.a === a && e.b === b) || (e.a === b && e.b === a))) return;
  if (len > S.root - used()) { Snd.no(); return say(`Pas assez de racine : il en faut <b>${len}</b>. Coupe une racine en la touchant.`); }
  const x = S.edges.some(e => e.a !== a && e.b !== a && e.a !== b && e.b !== b && crosses(A, B, S.nodes[e.a], S.nodes[e.b]));
  if (x && bridgesUsed() >= S.bridges) { Snd.no(); return say('Deux racines ne peuvent pas se croiser sans <b>pont</b>.'); }
  S.edges.push({ a, b, len, bridge: x }); flow(); Snd.plant(); say(x ? 'Pont utilisé.' : ''); hud();
}
function hud() {
  const houses = S.nodes.filter(n => !n.serre), on = houses.filter(n => n.on).length;
  $('hud').innerHTML = `<span>Nuit <b>${S.night}</b></span><span>Allumés <b>${on}</b>/${houses.length}</span><span>Racine <b>${S.root - used()}</b></span><span>Ponts <b>${S.bridges - bridgesUsed()}</b></span><div id="bar"><i style="width:${S.clock / NIGHT * 100}%"></i></div>`;
}
function tray() {
  const el = $('tray'); el.innerHTML = '';
  const b = document.createElement('button'); b.textContent = paused ? '▶ Reprendre' : '❚❚ Pause'; b.className = paused ? 'go' : ''; b.onclick = () => { paused = !paused; tray(); }; el.appendChild(b);
  const r = document.createElement('button'); r.textContent = 'Recommencer'; r.onclick = () => { start(); }; el.appendChild(r);
}
const BONUS = [
  ['Longue racine', '+150 de racine', () => S.root += 150],
  ['Nouvelle serre', 'Une serre de plus, de la couleur la plus demandée', () => { const d = [0, 1, 2].map(c => c < S.colors ? S.nodes.filter(n => n.c === c).reduce((a, n) => a + (n.serre ? -n.cap : n.need), 0) : -1e9); addSerre(d.indexOf(Math.max(...d))); S.root += 30; }],
  ['Engrais', 'Chaque serre alimente 2 immeubles de plus', () => S.nodes.forEach(n => n.serre && (n.cap += 2))],
  ['Deux ponts', 'Tes racines peuvent se croiser deux fois de plus', () => { S.bridges += 2; S.root += 30; }],
];
function endNight() {
  S.night++; S.clock = 0; S.root += 90;
  if (S.night === 4) addSerre(2);
  const pool = [...BONUS].sort(() => Math.random() - .5).slice(0, 2); if (S.night % 2 === 0 && !pool.includes(BONUS[1])) pool[0] = BONUS[1];
  Snd.gold();
  panel(`Nuit ${S.night - 1} passée`, `<p>La ville s’étend : +90 de racine.${S.night === 4 ? ' Une serre <b style="color:#ffd23f">jaune</b> pousse.' : ''}</p><p>Choisis un renfort :</p>` + pool.map(p => `<p><b>${p[0]}</b> : ${p[1]}</p>`).join(''), pool.map(p => [p[0], () => { p[2](); flow(); hud(); }]));
}
function step(dt) {
  S.clock += dt; S.next -= dt;
  if (S.next <= 0) {
    S.next = Math.max(4, 11 - S.night * .9);
    const up = S.night >= 3 && Math.random() < Math.min(.3, .06 * S.night), h = S.nodes.filter(n => !n.serre && n.need === 1);
    if (up && h.length) { const n = h[Math.random() * h.length | 0]; n.need = 2; Snd.tone(300, .3, .05, 'square', 500); } else addHouse(Math.random() * S.colors | 0);
    flow();
  }
  for (const n of S.nodes) if (!n.serre) { n.dark = Math.max(0, n.dark + (n.on ? -dt * 3 : dt)); if (n.dark > DARK) return lose(n); }
  if (S.clock >= NIGHT) endNight();
}
function lose(n) {
  S.over = true; n.dark = DARK; Snd.tone(220, 1.4, .1, 'sawtooth', 40); let best = 0; try { best = +localStorage.getItem(BEST) || 0; localStorage.setItem(BEST, Math.max(best, S.night - 1)); } catch (e) { }
  panel('Black-out', `<p>Un immeuble est resté trop longtemps dans le noir. Tu as tenu <b>${S.night - 1}</b> nuit${S.night > 2 ? 's' : ''}.</p><p>Record précédent : ${best}.</p>`, [['Recommencer', start]]);
}
function draw() {
  k.fillStyle = '#0a1120'; k.fillRect(0, 0, W, H); const r = rng(3);
  for (let y = 0; y < H; y += 22) for (let x = 0; x < W; x += 24) { k.fillStyle = ['#111c30', '#131f36', '#0f1a2c'][r() * 3 | 0]; k.fillRect(x + 2, y + 2, 20, 18); if (r() < .3) { k.fillStyle = '#2a3c58'; k.fillRect(x + 5 + r() * 10 | 0, y + 5 + r() * 8 | 0, 2, 2); } }
  for (let y = 0; y < H; y += 22) for (let x = 4; x < W; x += 12) { k.fillStyle = '#1c2a42'; k.fillRect(x, y, 4, 1); }
  // racines
  for (const e of S.edges) {
    const a = S.nodes[e.a], b = S.nodes[e.b], n = Math.ceil(dist(a, b)), ph = e.a * 7 + e.b, live = (a.on || a.serre) && (b.on || b.serre);
    for (let i = 0; i <= n; i++) { const u = i / n, w = Math.sin(u * n / 7 + ph) * 1.4 * Math.sin(u * 3.14), x = a.x + (b.x - a.x) * u - (b.y - a.y) / (n || 1) * w, y = a.y + (b.y - a.y) * u + (b.x - a.x) / (n || 1) * w; k.fillStyle = live ? '#2f8a62' : '#3a4a50'; k.fillRect(x - 1 | 0, y - 1 | 0, 3, 3); if (live && ((i - t * 26 + ph * 5) % 18 + 18) % 18 < 3) { k.fillStyle = '#c8ffe0'; k.fillRect(x | 0, y | 0, 1, 1); } }
    if (e.bridge) { k.fillStyle = '#c4d8e2'; k.fillRect((a.x + b.x) / 2 - 3 | 0, (a.y + b.y) / 2 - 3 | 0, 7, 2); k.fillRect((a.x + b.x) / 2 - 3 | 0, (a.y + b.y) / 2 + 2 | 0, 7, 2); }
  }
  if (drag) { const a = S.nodes[drag.a], len = Math.round(Math.hypot(drag.x - a.x, drag.y - a.y)), ok = len <= S.root - used(), n = Math.max(1, len); k.fillStyle = ok ? '#c8ffe0' : '#ff5a78'; for (let i = 0; i <= n; i += 3) k.fillRect(a.x + (drag.x - a.x) * i / n | 0, a.y + (drag.y - a.y) * i / n | 0, 2, 2); pixText(k, String(len), Math.min(W - 16, drag.x + 6), Math.max(2, drag.y - 12), ok ? '#c8ffe0' : '#ff8aa0'); }
  for (const n of S.nodes) {
    const x = n.x | 0, y = n.y | 0, col = COLS[n.c];
    if (n.serre) {
      glow(x, y, col, 26, .5); k.fillStyle = col; k.fillRect(x - 11, y - 11, 22, 22); k.fillStyle = '#0c1c2c'; k.fillRect(x - 9, y - 9, 18, 18);
      const sp = SPR[KIND[n.c]][STAGES - 1][2]; k.drawImage(sp.A, x - 9, y - 16, 18, 24); k.drawImage(sp.E, x - 9, y - 16, 18, 24);
      for (let i = 0; i < n.cap; i++) { k.fillStyle = i < n.free ? col : '#33475a'; k.fillRect(x - n.cap * 2 + i * 4, y + 13, 3, 3); }
    } else {
      const big = n.need > 1, w = big ? 13 : 9, h = big ? 15 : 11;
      if (n.on) glow(x, y, col, big ? 22 : 16, .7);
      k.fillStyle = col; k.fillRect(x - (w >> 1) - 1, y - (h >> 1) - 1, w + 2, h + 2); k.fillStyle = n.on ? mix(col, '#ffffff', .45) : '#0a121e'; k.fillRect(x - (w >> 1), y - (h >> 1), w, h);
      k.fillStyle = n.on ? '#0a121e' : col; for (let j = 0; j < (big ? 2 : 1); j++) { k.fillRect(x - 2, y - 3 + j * 6 - (big ? 1 : 0), 2, 2); k.fillRect(x + 1, y - 3 + j * 6 - (big ? 1 : 0), 2, 2); }
      if (!n.on && n.dark > 0) { const u = n.dark / DARK, R = (big ? 12 : 10); k.fillStyle = u > .65 && Math.sin(t * 10) > 0 ? '#ffffff' : '#ff5a78'; for (let a = 0; a < u * 6.28; a += .12) k.fillRect(x + Math.sin(a) * R | 0, y - Math.cos(a) * R | 0, 2, 2); }
    }
  }
}
function pos(e) { const b = cv.getBoundingClientRect(); return { x: (e.clientX - b.left) / b.width * W, y: (e.clientY - b.top) / b.height * H }; }
const hit = p => { let best = -1, d = 15; S.nodes.forEach((n, i) => { const q = dist(p, n); if (q < d) { d = q; best = i; } }); return best; };
cv.addEventListener('pointerdown', e => {
  if (S.over || !$('panel').hidden) return; const p = pos(e), i = hit(p);
  if (i >= 0) { cv.setPointerCapture(e.pointerId); drag = { a: i, ...p }; return; }
  let best = -1, d = 7; S.edges.forEach((g, j) => { const q = segDist(p, S.nodes[g.a], S.nodes[g.b]); if (q < d) { d = q; best = j; } });
  if (best >= 0) { S.edges.splice(best, 1); flow(); hud(); Snd.tick(); say('Racine coupée.'); }
});
cv.addEventListener('pointermove', e => { if (drag) Object.assign(drag, pos(e)); });
cv.addEventListener('pointerup', e => { if (!drag) return; const j = hit(pos(e)); if (j >= 0 && j !== drag.a) link(drag.a, j); drag = null; });
cv.addEventListener('pointercancel', () => drag = null);
const fitR = () => { const b = $('stage').getBoundingClientRect(), s = Math.min(b.width / W, b.height / H); cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px'; };
new ResizeObserver(fitR).observe($('stage'));
addEventListener('pointerdown', () => Snd.wake());
const rules = () => panel('Le réseau de racines', '<p>Des <b>immeubles</b> s’allument un peu partout et réclament la lumière de leur couleur. Glisse d’une <b>serre</b> vers eux pour tirer des racines. Le courant passe d’immeuble en immeuble.</p><p>Chaque serre n’en alimente que quelques-uns (les petits carrés). Un immeuble à <b>deux fenêtres</b> compte double.</p><p>Le cercle rouge qui se remplit annonce le black-out. Touche une racine pour la couper. La pause permet de réfléchir.</p>', [['Jouer']]);
$('bHelp').onclick = rules; city(.35); start(); rules();
let acc = 0;
loop(dt => { t += dt; if (!S.over && !paused && $('panel').hidden) { step(dt); if ((acc += dt) > .2) { acc = 0; hud(); } } draw(); });
