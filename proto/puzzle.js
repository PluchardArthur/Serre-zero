// Le puzzle de quartier : poser toutes les plantes pour que chaque fenêtre reçoive exactement sa lumière.
const SHAPE = { // cases éclairées par chaque espèce, en (colonne, ligne) autour d'elle
  0: ['en croix, une case', [[1, 0], [-1, 0], [0, 1], [0, -1]]],
  1: ['en diagonale', [[1, 1], [-1, 1], [1, -1], [-1, -1]]],
  2: ['sa ligne, deux cases', [[1, 0], [-1, 0], [2, 0], [-2, 0]]],
  3: ['sa colonne, deux cases', [[0, 1], [0, -1], [0, 2], [0, -2]]],
  4: ['les huit cases autour', [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]],
};
// niveau : largeur, plantes à poser, nombre de fenêtres
const LV = [[4, [0], 3], [4, [0, 0], 4], [4, [0, 1], 4], [4, [1, 2], 5], [4, [0, 2, 3], 5], [5, [0, 1, 2], 6], [5, [2, 3, 0], 6], [5, [4, 0, 1], 7], [5, [0, 0, 1, 3], 7], [5, [4, 2, 3, 1], 8], [5, [0, 1, 2, 3, 0], 8], [6, [4, 0, 2, 3], 9], [6, [4, 1, 1, 2, 3], 10], [6, [4, 4, 0, 2, 3], 11], [6, [4, 0, 0, 1, 2, 3], 12]];
const lightAt = (n, placed) => { const v = Array(n * n).fill(0); for (const [i, k] of placed) for (const [dx, dy] of SHAPE[k][1]) { const x = i % n + dx, y = (i / n | 0) + dy; if (x >= 0 && y >= 0 && x < n && y < n) v[y * n + x]++; } return v; };
// Le niveau est tiré d'une solution cachée : il est donc toujours faisable. Même graine, même niveau.
function make(l) {
  const [n, kinds, nw] = LV[l];
  for (let tryn = 0; ; tryn++) {
    const r = rng(1000 + l * 97 + tryn), cells = [...Array(n * n).keys()].sort(() => r() - .5);
    const sol = kinds.map((k, j) => [cells[j], k]), v = lightAt(n, sol), free = cells.slice(kinds.length), lit = free.filter(i => v[i] > 0), dark = free.filter(i => !v[i]);
    const nd = Math.min(dark.length, Math.floor(nw / 4)); if (lit.length < nw - nd) continue;
    const win = {}; lit.slice(0, nw - nd).forEach(i => win[i] = v[i]); dark.slice(0, nd).forEach(i => win[i] = 0);
    // chaque plante doit compter : sans elle, au moins une fenêtre change
    if (sol.some((_, j) => { const u = lightAt(n, sol.filter((__, q) => q !== j)); return Object.keys(win).every(i => u[i] === win[i]); })) continue;
    return { n, kinds, win, sol };
  }
}
let L = +(localStorage.getItem('sz-puzzle') || 0) % LV.length, P, placed, sel, done, hints;
const say = t => $('msg').innerHTML = t;
function load(l) { L = l; localStorage.setItem('sz-puzzle', l); P = make(l); placed = new Map(); done = false; hints = 0; sel = 0; setup_(); draw_(); }
function setup_() { G.cols = G.rows = P.n; G.cv.width = P.n * CS + 16; G.cv.height = P.n * CH + G.top + 10; fit(); }
const used = () => { const u = P.kinds.map(() => false); for (const k of placed.values()) { const j = P.kinds.findIndex((q, x) => q === k && !u[x]); u[j] = true; } return u; };
function draw_() {
  const u = used(); if (sel == null || u[sel]) sel = u.indexOf(false);
  const v = lightAt(P.n, [...placed]), ok = Object.keys(P.win).filter(i => v[i] === P.win[i]).length, tot = Object.keys(P.win).length;
  $('hud').innerHTML = `<span>Immeuble <b>${L + 1}</b>/${LV.length}</span><span>Fenêtres <b>${ok}</b>/${tot}</span><div id="bar"><i style="width:${L / LV.length * 100}%"></i></div>`;
  say(sel >= 0 ? `<b>${NAME(P.kinds[sel])}</b> éclaire ${SHAPE[P.kinds[sel]][0]}.` : ok === tot ? '' : 'Toutes les plantes sont posées : touche-en une pour la déplacer.');
  const t = $('tray'); t.innerHTML = '';
  P.kinds.forEach((k, j) => { const b = document.createElement('button'); b.className = 'card' + (j === sel ? ' on' : ''); b.style.maxWidth = '92px'; b.style.minWidth = '62px'; b.disabled = u[j]; b.appendChild(seedIcon(k)); b.appendChild(shapeIcon(k)); b.onclick = () => { sel = j; draw_(); }; t.appendChild(b); });
  const h = document.createElement('button'); h.textContent = 'Indice'; h.onclick = hint; t.appendChild(h);
  const c = document.createElement('button'); c.textContent = 'Vider'; c.onclick = () => { placed.clear(); sel = 0; draw_(); }; t.appendChild(c);
  if (ok === tot && placed.size === P.kinds.length && !done) { done = true; Snd.garland(); for (const i in P.win) burst(...foot(+i), '#ffd890', 18); city(.2 + .75 * (L + 1) / LV.length);
    setTimeout(() => panel('Immeuble rallumé', `<p>${L + 1 < LV.length ? 'Le suivant est plus exigeant.' : 'Tout le quartier est rallumé.'}</p>`, [[L + 1 < LV.length ? 'Immeuble suivant' : 'Recommencer', () => load((L + 1) % LV.length)]]), 900); }
}
function shapeIcon(k) { const c = mk(25, 25), x = c.getContext('2d'); c.style.cssText = 'width:38px;height:38px'; for (let r = 0; r < 5; r++) for (let q = 0; q < 5; q++) { x.fillStyle = q === 2 && r === 2 ? COL(k) : SHAPE[k][1].some(([a, b]) => a === q - 2 && b === r - 2) ? '#ffd890' : '#223447'; x.fillRect(q * 5, r * 5, 4, 4); } return c; }
function hint() { // pose une plante à sa place dans la solution
  const good = [...placed].filter(([i, k]) => P.sol.some(([j, q]) => i === j && k === q)); if (good.length === P.sol.length) return;
  placed = new Map(good); const s = P.sol.find(([i, k]) => placed.get(i) !== k); placed.set(s[0], s[1]); hints++; burst(...foot(s[0]), '#ffffff', 20); Snd.birth(); sel = null; draw_();
}
setup(4, 4);
G.cv.addEventListener('pointerdown', e => {
  const i = cellOf(e); if (i < 0 || done || !$('panel').hidden) return;
  if (placed.has(i)) { const k = placed.get(i); placed.delete(i); sel = P.kinds.findIndex((q, j) => q === k && !used()[j]); Snd.tick(); }
  else if (i in P.win || sel < 0) return Snd.no();
  else { placed.set(i, P.kinds[sel]); burst(...foot(i), COL(P.kinds[sel])); Snd.plant(); sel = null; }
  draw_();
});
const rules = () => panel('Le puzzle de quartier', '<p>Pose <b>toutes les plantes</b> sur la grille. Chacune éclaire des cases selon son dessin.</p><p>Chaque <b>fenêtre</b> demande un nombre précis de lumières. Une fenêtre marquée <b>0</b> doit rester éteinte.</p><p>Touche une plante posée pour la reprendre.</p>', [['Jouer']]);
$('bHelp').onclick = rules; city(.15); load(L); rules();
loop(dt => {
  clear(); const v = lightAt(P.n, [...placed]), k = G.k;
  for (let i = 0; i < P.n * P.n; i++) {
    const w = i in P.win; if (!w) { tub(i); if (v[i]) { const [c, r] = xy(i); k.fillStyle = `rgba(255,216,144,${Math.min(.4, .16 * v[i])})`; k.fillRect(10 + c * CS, G.top + r * CH + 2, CS - 4, CH - 4); } continue; }
    const need = P.win[i], good = v[i] === need, over = v[i] > need, [c, r] = xy(i), x = 8 + c * CS + 2, y = G.top + r * CH + 2;
    k.fillStyle = '#4c3028'; k.fillRect(x, y, CS - 4, CH - 4); k.fillStyle = good && need ? '#ffd890' : over ? '#7a1c34' : need && v[i] ? '#6a5438' : '#121c2c'; k.fillRect(x + 4, y + 4, CS - 12, CH - 12);
    k.fillStyle = '#4c3028'; k.fillRect(x + CS / 2 - 3, y + 4, 2, CH - 12);
    frameBox(i, good ? '#7dff8a' : over ? '#ff5a78' : '#8a6a58');
    const s = v[i] + '/' + need; label(s, x + (CS - 4 - wide(s)) / 2 | 0, y + CH - 12, good ? '#7dff8a' : over ? '#ff8aa0' : '#ffffff');
    if (good && need) glow(x + CS / 2, y + CH / 2, '#ffd890', 24, .35);
  }
  for (const [i, q] of placed) plant(i, q);
  effects(dt);
});
