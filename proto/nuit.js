// La nuit à survivre : 8 heures de nuit. Chaque heure, on pose 2 graines choisies parmi 3, puis on trace un circuit.
const QUOTA = [20, 55, 110, 200, 330, 500, 750, 1100];
const SEEDS = {
  0: ['10, +8 par Lumiherbe voisine', (b, i) => 10 + 8 * near(b, i, 0)],
  1: ['5, +7 par voisine d’une autre espèce', (b, i) => 5 + 7 * ortho(i).filter(j => b[j] != null && b[j] !== b[i]).length],
  2: ['6, +5 par plante sur sa ligne', (b, i) => 6 + 5 * b.filter((k, j) => j !== i && k != null && xy(j)[1] === xy(i)[1]).length],
  3: ['35 si aucune voisine, sinon 8', (b, i) => ortho(i).some(j => b[j] != null) ? 8 : 35],
  4: ['5, et le circuit est multiplié par 1,5', () => 5],
  5: ['12, +12 dans un coin ou au bord', (b, i) => { const [c, r] = xy(i); return 12 + 12 * ((c === 0 || c === G.cols - 1) + (r === 0 || r === G.rows - 1)); }],
  6: ['répète la plante d’avant dans le circuit', () => 6],
  7: ['8, +0,3 au multiplicateur par espèce différente', () => 8],
};
const near = (b, i, k) => ortho(i).filter(j => b[j] === k).length;
const BONUS = [
  ['Engrais', 'Chaque plante vaut 4 de plus', s => s.bonus += 4],
  ['Long câble', 'Le circuit accepte 2 plantes de plus', s => s.len += 2],
  ['Serre généreuse', 'Tu poses 3 graines par heure au lieu de 2', s => s.per++],
  ['Accumulateur', 'Multiplicateur +0,5', s => s.mult += .5],
  ['Gants', 'Deux arrachages par heure', s => s.pull++],
];
let S, chain = [], drag = false, sel = null;
const say = t => $('msg').innerHTML = t;

function start() { S = { b: Array(25).fill(null), hour: 0, len: 5, per: 2, bonus: 0, mult: 1, pull: 1, total: 0, perks: [] }; newHour(); }
function newHour() { S.left = S.per + (S.hour ? 0 : 1); S.pulls = S.pull; S.phase = 'plant'; chain = []; deal(); draw_(); }
function deal() { const all = Object.keys(SEEDS).map(Number); S.hand = []; while (S.hand.length < 3) { const k = all[Math.random() * all.length | 0]; if (!S.hand.includes(k)) S.hand.push(k); } sel = S.hand[0]; }
// Score d'un circuit : somme des plantes, puis multiplicateur.
function score(b, path) {
  let sum = 0, mult = S.mult + Math.max(0, path.length - 2) * .25, prev = 0; const vals = [], kinds = new Set(path.map(i => b[i]));
  for (const i of path) { const k = b[i]; let v = k === 6 && prev ? prev : SEEDS[k][1](b, i) + S.bonus; vals.push(v); sum += v; prev = v; }
  for (const i of path) { if (b[i] === 4) mult *= 1.5; if (b[i] === 7) mult += .3 * kinds.size; }
  return { vals, sum, mult: Math.round(mult * 100) / 100, total: Math.round(sum * mult) };
}
function draw_() {
  const full = S.b.every(k => k != null);
  if (S.phase === 'plant' && (S.left <= 0 || full)) S.phase = 'trace';
  $('hud').innerHTML = `<span>Heure <b>${S.hour + 1}</b>/8</span><span>Quota <b>${QUOTA[S.hour]}</b></span><span>Lumière <b>${S.total}</b></span><div id="bar"><i style="width:${S.hour / 8 * 100}%"></i></div>`;
  const t = $('tray'); t.innerHTML = '';
  if (S.phase === 'plant') {
    say(`Choisis une graine et pose-la (encore <b>${S.left}</b>). Toucher une plante l’arrache (${S.pulls}).`);
    for (const k of S.hand) { const b = document.createElement('button'); b.className = 'card' + (k === sel ? ' on' : ''); b.appendChild(seedIcon(k)); b.insertAdjacentHTML('beforeend', `<strong>${NAME(k)}</strong><span>${SEEDS[k][0]}</span>`); b.onclick = () => { sel = k; draw_(); }; t.appendChild(b); }
    const s = document.createElement('button'); s.textContent = 'Tracer'; s.disabled = S.b.every(k => k == null); s.onclick = () => { S.phase = 'trace'; draw_(); }; t.appendChild(s);
  } else if (S.phase === 'trace') {
    if (chain.length) { const r = score(S.b, chain); say(`${r.sum} × ${r.mult} = <b style="color:#ffd23f">${r.total}</b> ${r.total >= QUOTA[S.hour] ? '— quota atteint' : '— il manque ' + (QUOTA[S.hour] - r.total)}`); }
    else say(`Glisse le doigt sur des plantes voisines pour tracer ton circuit (${S.len} au maximum).`);
    const go = document.createElement('button'); go.className = 'go'; go.textContent = 'Allumer'; go.disabled = !chain.length; go.onclick = light; t.appendChild(go);
    const c = document.createElement('button'); c.textContent = 'Effacer'; c.disabled = !chain.length; c.onclick = () => { chain = []; draw_(); }; t.appendChild(c);
    if (S.left > 0 && !full) { const b = document.createElement('button'); b.textContent = 'Reposer'; b.onclick = () => { S.phase = 'plant'; chain = []; draw_(); }; t.appendChild(b); }
  }
}
function light() {
  const r = score(S.b, chain); S.phase = 'show';
  chain.forEach((i, n) => setTimeout(() => { float(i, '+' + r.vals[n]); burst(...foot(i), COL(S.b[i])); Snd.link(n); }, n * 180));
  setTimeout(() => {
    const q = QUOTA[S.hour]; if (r.total < q) { Snd.tone(220, 1.2, .1, 'sawtooth', 40); city(0); return panel('Black-out', `<p>Il fallait <b>${q}</b>, ton circuit a donné <b>${r.total}</b>. Tu as tenu ${S.hour} heure${S.hour > 1 ? 's' : ''} sur 8.</p>`, [['Recommencer', () => { city(.1); start(); }]]); }
    S.total += r.total; S.hour++; Snd.gold(); city(.1 + .85 * S.hour / 8);
    if (S.hour >= 8) return panel('Le jour se lève', `<p>Tu as tenu toute la nuit avec <b>${S.total}</b> de lumière.</p>`, [['Nouvelle nuit', () => { city(.1); start(); }]]);
    if (S.hour % 2 === 0) { const pool = [...BONUS].sort(() => Math.random() - .5).slice(0, 3); $('tray').innerHTML = ''; return panel(`${r.total} de lumière`, '<p>Choisis un bonus pour le reste de la nuit :</p>' + pool.map(p => `<p><b>${p[0]}</b> : ${p[1]}</p>`).join(''), pool.map(p => [p[0], () => { p[2](S); newHour(); }])); }
    panel(`${r.total} de lumière`, `<p>Quota atteint. L’heure suivante demande <b>${QUOTA[S.hour]}</b>.</p>`, [['Continuer', newHour]]);
  }, chain.length * 180 + 700);
}
function tap(i) {
  if (i < 0 || !$('panel').hidden) return;
  if (S.phase === 'plant') {
    if (S.b[i] == null) { S.b[i] = sel; S.left--; burst(...foot(i), COL(sel)); Snd.plant(); if (S.left > 0) deal(); }
    else if (S.pulls > 0) { burst(...foot(i), '#ff7a9a'); S.b[i] = null; S.pulls--; Snd.tick(); } else return Snd.no();
    draw_();
  } else if (S.phase === 'trace' && S.b[i] != null) { chain = [i]; drag = true; Snd.link(0); draw_(); }
}
function extend(i) {
  if (!drag || i < 0 || i === chain[chain.length - 1]) return;
  if (i === chain[chain.length - 2]) chain.pop();
  else if (!chain.includes(i) && S.b[i] != null && chain.length < S.len && ortho(chain[chain.length - 1]).includes(i)) chain.push(i); else return;
  Snd.link(chain.length - 1); draw_();
}
setup(5, 5);
G.cv.addEventListener('pointerdown', e => { G.cv.setPointerCapture(e.pointerId); tap(cellOf(e)); });
G.cv.addEventListener('pointermove', e => { const i = cellOf(e); if (i >= 0 && drag) { const b = G.cv.getBoundingClientRect(), [x, y] = foot(i); if (Math.hypot((e.clientX - b.left) / b.width * G.cv.width - x, (e.clientY - b.top) / b.height * G.cv.height - (y - 10)) < 15) extend(i); } });
addEventListener('pointerup', () => drag = false);
const rules = () => panel('La nuit à survivre', '<p>La nuit dure <b>8 heures</b>. À chaque heure, pose <b>2 graines</b> (3 la première), puis trace un circuit sur des plantes voisines.</p><p>La somme des plantes est <b>multipliée</b> : plus le circuit est long, plus c’est fort. Si tu n’atteins pas le <b>quota</b>, c’est le black-out.</p><p>Les plantes restent d’une heure à l’autre : prépare ta serre.</p>', [['Jouer']]);
$('bHelp').onclick = rules; city(.1); start(); rules();
loop(dt => { clear(); for (let i = 0; i < 25; i++) { tub(i); if (S.b[i] != null) plant(i, S.b[i]); }
  if (chain.length) { for (let n = 1; n < chain.length; n++) { const [x, y] = foot(chain[n - 1]), [X, Y] = foot(chain[n]); for (let j = 0; j <= 20; j++) { const w = Math.sin(j / 20 * 9 + G.t * 18) * 1.5 * Math.sin(j / 20 * 3.14); G.k.fillStyle = '#fff4b8'; G.k.fillRect(x + (X - x) * j / 20 + w | 0, y - 10 + (Y - y) * j / 20 + w | 0, 2, 2); } } chain.forEach((i, n) => { frameBox(i, '#ffd23f'); const [x, y] = foot(i); label(String(n + 1), x - 15, y - CH + 10, '#ffd23f'); }); }
  effects(dt); });
