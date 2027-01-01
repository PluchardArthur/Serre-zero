// Règles du jeu, sans aucun affichage.
// floors : une grille par étage, le toit d'abord. fl : l'étage affiché. s.grid désigne toujours la grille de l'étage fl,
// si bien que toutes les règles d'une serre s'appliquent étage par étage.
const emptyGrid = () => Array(N * N).fill(null), FLOORS = 3;
const newState = () => Object.defineProperty(blank(), 'grid', { get() { return this.floors[this.fl]; }, set(g) { this.floors[this.fl] = g; } });
const floorCount = s => 1 + lvl(s, 'etage');
function onFloor(s, f, fn) { const was = s.fl; s.fl = f; try { return fn(); } finally { s.fl = was; } }
const perFloor = (s, fn) => Array.from({ length: floorCount(s) }, (_, f) => onFloor(s, f, () => fn(f)));
// Atouts : au 1er étage (fl 1) tout pousse 15 % plus vite, au rez-de-chaussée (fl 2) tout vaut 20 % de plus.
// Change d'étage. Les glitchs n'apparaissent que sous les yeux du joueur : ils disparaissent quand il s'en va.
function goFloor(s, f) { if (f === s.fl || f < 0 || f >= floorCount(s)) return false; for (const p of s.grid) if (p) p.v = 0; s.fl = f; return true; }
const blank = () => ({ aimAt: null, crew: null, v: 6, lm: 12, run: 0, all: 0, district: 0, mut: 0, up: {}, lab: {}, floors: Array.from({ length: FLOORS }, emptyGrid), fl: 0, plan: Array.from({ length: FLOORS }, () => Array(N * N).fill(-1)), pal: 0, fev: 0, fevN: 0, vib: true, harv: 0, obj: 0, seen: 1, frenzy: 0, el: Array(12).fill(0), elS: 0, elf: 0, rec: [], near: {}, pot: [0, 0, 0, 0], found: [], best: 1, ord: null, ordIn: 20, ordN: 0, vir: 50, aim: -1, film: -1, pats: [], tal: -1, talP: [], sea: { i: 0, t: SEASON_T }, tut: [], tutOff: false, son: 2, cli: null, cliIn: 45, served: 0, xp: {}, vars: {}, caps: 0, lucky: 0, deco: [], day: null, streak: 0, wx: null, wxIn: 150, snd: true, mus: true, pause: false, t: Date.now() });
// Une mécanique est-elle déjà arrivée ?
const has = (s, k) => !BAL.gates || s.district >= GATE[k];
// Niveau d'une amélioration, y compris celles qui sont comprises dans une autre.
const lvl = (s, k) => { const n = s.up[k] || 0, q = MERGED[k]; return q ? Math.max(n, Math.min(UPGRADES[k].max || 999, Math.floor((s.up[q[0]] || 0) * q[1] + 1e-9))) : n; };
const lab = (s, k) => s.lab[k] || 0;
const tech = (s, k) => lvl(s, k) >= TECH[k][0], wxIs = (s, k) => !!s.wx && s.wx.k === k;
const mastery = (s, k) => { const n = s.xp[k] || 0; let l = 0; while (l < 3 && n >= mastNeed(k, l)) l++; return l; };
const varCount = s => Object.values(s.vars).reduce((n, v) => n + v.filter(Boolean).length, 0);
// Bonus permanent : par espèce créée, par palier (MILES) et par variante trouvée.
const GAIN_DECO = .02; // chaque décoration gagnée : +2 % sur les récoltes
function collBonus(s) { let m = (1 + GAIN_DECO * s.deco.length) * (1 + BAL.coll * s.found.length) * (1 + BAL.vari * varCount(s)), p = 1; for (const [n, x] of MILES) if (s.found.length >= n) p = x; return m * p; }
const unlocked = (s, k) => PLANTS[k].lab ? s.rec.includes(PLANTS[k].lab) : isBase(k) ? BASE.indexOf(k) < s.seen : s.found.includes(k);
const goalOf = s => s.district < BAL.goals.length ? BAL.goals[s.district] : BAL.goals[BAL.goals.length - 1] * Math.pow(BAL.goalMul, s.district - BAL.goals.length + 1);
const tal = (s, n) => s.tal === n;
const priceK = s => Math.pow(BAL.price, s.district); // chaque ville est plus chère à équiper que la précédente
const lit = s => Math.min(1, Math.pow(s.run / goalOf(s), .3));
const droneCount = s => Math.min(UPGRADES.drone.max, lvl(s, 'drone') + lab(s, 'memoire'));
// Les drones forment une seule flotte, répartie entre les étages. s.crew : le choix du joueur, sinon un partage égal.
function crewOf(s, f) {
  const n = droneCount(s), fc = floorCount(s); if (f >= fc) return 0;
  if (!s.crew) return Math.floor((n + fc - 1 - f) / fc);
  let left = n; for (let g = 0; g < f; g++) left -= Math.min(left, s.crew[g] || 0);
  return Math.min(left, s.crew[f] || 0);
}
const idleDrones = s => droneCount(s) - Array.from({ length: floorCount(s) }, (_, f) => crewOf(s, f)).reduce((a, b) => a + b, 0);
// Un drone de plus ou de moins à l'étage f (d : 1 ou -1).
function assignDrone(s, f, d) {
  const c = Array.from({ length: FLOORS }, (_, g) => crewOf(s, g));
  if (f < 0 || f >= floorCount(s) || (d > 0 && !idleDrones(s)) || (d < 0 && !c[f])) return false;
  c[f] += d; s.crew = c; return true;
}
const species = s => new Set(s.grid.filter(Boolean).map(p => p.k)).size;

const AREA = [[1, 3], [1, 4], [0, 4], [0, 5]];
function isOpen(s, i) {
  const [a, b] = AREA[lvl(s, 'terrasse')], x = i % N, y = (i / N) | 0;
  return x >= a && x <= b && y >= a && y <= b;
}
// NEAR[i] = [[case voisine, distance], ...] jusqu'à deux cases
const NEAR = Array.from({ length: N * N }, (_, i) => {
  const r = [], x = i % N, y = (i / N) | 0;
  for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) {
    const X = x + a, Y = y + b;
    if ((a || b) && X >= 0 && Y >= 0 && X < N && Y < N) r.push([Y * N + X, Math.max(Math.abs(a), Math.abs(b))]);
  }
  return r;
});

// Une jeune pousse éclaire déjà, une plante mûre éclaire à fond.
const glowOf = p => p.v ? .06 : p.k === 8 || fxOf(p.k).full || p.g >= 1 ? 1 : .4 + .5 * p.g;
function lightAt(s, i, bare) {
  let l = 0; const far = !bare && tech(s, 'reflet') ? 1 : 0;
  for (const [j, d] of NEAR[i]) {
    const p = s.grid[j];
    if (p && PLANTS[p.k].reach + far >= d) l += PLANTS[p.k].light * glowOf(p) / d;
  }
  return wxIs(s, 'brume') ? l / 2 : l;
}
const lightK = s => (tal(s, 0) ? 1.3 : 1) * (perk(s, 'canal') ? 1.3 : 1) * (made(s, 'fontaine') ? 1.15 : 1) * (1 + BAL.reflet * lvl(s, 'reflet')) * (1 + BAL.halo * lab(s, 'halo'));
const soften = x => x <= BAL.soft ? x : BAL.soft + (x - BAL.soft) * BAL.softK; // au-delà d'un seuil, la lumière accélère de moins en moins
const lightX = (s, i) => 1 + lightAt(s, i) * lightK(s); // la « lumière x1,6 » montrée au joueur
const shadeX = (s, i) => 1 + lightAt(s, i, true); // pour l'ombre, seules comptent les plantes autour : les améliorations n'y changent rien
const around = (s, i, f) => NEAR[i].reduce((n, [j, d]) => n + (d === 1 && isOpen(s, j) && f(s.grid[j]) ? 1 : 0), 0);
// Une plante exigeante trouve-t-elle ce qu'il lui faut dans la case i ? k permet d'essayer une espèce sur une cuve vide.
function growOk(s, i, k = s.grid[i] ? s.grid[i].k : -1) {
  const q = BAL.needs && has(s, 'besoin') && NEEDS[k]; if (!q) return true; const [c, a] = q, nb = f => around(s, i, f);
  if (c === 'light') return lightX(s, i) >= a - 1e-9;
  if (c === 'dark') return shadeX(s, i) <= a + 1e-9;
  if (c === 'kin') return nb(o => o && o.k === k) > 0;
  if (c === 'alone') return nb(o => o && o.k === k) === 0;
  if (c === 'void') return nb(o => !o) >= a;
  if (c === 'crowd') return nb(o => !!o) >= a;
  if (c === 'hyb') return nb(o => o && !isBase(o.k)) >= a;
  if (c === 'wx') return !!s.wx || !has(s, 'meteo');
  if (c === 'edge') { const [m, n] = AREA[lvl(s, 'terrasse')], x = i % N, y = (i / N) | 0; return x === m || x === n || y === m || y === n; }
  const set = new Set(); for (const [j, d] of NEAR[i]) if (d === 1 && s.grid[j] && s.grid[j].k !== k) set.add(s.grid[j].k); return set.size >= a; // mix
}
function needText(k) {
  const q = NEEDS[k]; if (!q) return ''; const [c, a] = q, x = String(a).replace('.', ',');
  return { light: `avec une lumière d’au moins x${x}`, dark: `dans l’ombre : lumière de x${x} au plus, sans compter tes améliorations`, kin: 'à côté d’une plante de la même espèce', alone: 'loin des plantes de la même espèce', void: `avec ${a > 1 ? a + ' cuves vides' : 'une cuve vide'} à côté`, crowd: `avec au moins ${a} plantes autour`, mix: `avec au moins ${a} espèces différentes autour`, hyb: `à côté d’au moins ${a} espèces créées`, edge: 'au bord de la serre', wx: 'pendant une météo, quelle qu’elle soit' }[c];
}
const inner = (s, i) => { const [o, z] = AREA[lvl(s, 'terrasse')], x = i % N, y = i / N | 0; return x > o && x < z && y > o && y < z; }; // loin des bords
function speedAt(s, i) {
  const p = s.grid[i]; if (p && !growOk(s, i)) return 0;
  const lone = p && p.k === 7 && !NEAR[i].some(([j, d]) => d === 1 && s.grid[j] && s.grid[j].k === 7) ? 3 : 1; // fil d'aurore isolé
  let near = 0, all = 0; for (const [j, d] of NEAR[i]) if (d === 1 && s.grid[j] && !s.grid[j].v) near += s.grid[j].k === 15 ? .15 : fxOf(s.grid[j].k).haste || 0;
  for (const q of s.grid) if (q && fxOf(q.k).hasteAll) all = Math.max(all, fxOf(q.k).hasteAll); // plusieurs ne s'ajoutent pas
  const wxS = p && s.wx && fxOf(p.k).swift || 1;
  const md = p ? mood(s, p.k) : 0;
  return motifs(s).s[i] * (md > 0 ? BAL.inS : md < 0 ? BAL.offS : 1) * (s.fl === 1 ? 1.15 : 1) * (perk(s, 'yuki') && inner(s, i) ? 1.5 : 1) * lone * wxS * (1 + near) * (1 + all) * (wxIs(s, 'petales') ? 1.5 : 1) * (1 + BAL.nutri * lvl(s, 'nutri')) * (1 + .1 * lvl(s, 'brume')) * (1 + BAL.racine * lab(s, 'racine')) * soften(1 + lightAt(s, i) * lightK(s) * (p && p.k === 5 ? 2 : 1));
}
/* ---------- Combinaisons ---------- */
// Lues d'après les espèces en place : { list: [{ id, cells }], v, s : gains par case }.
const MOTIFS = new WeakMap(), NOMOTIF = { K: [], list: [], v: Array(N * N).fill(1), s: Array(N * N).fill(1) };
function motifs(s) {
  if (!has(s, 'motif')) return NOMOTIF;
  const G = s.grid, lv = lvl(s, 'terrasse'), old = MOTIFS.get(G); // rien n'a bougé : on rend la lecture précédente
  if (old && old.lv === lv) { let i = 0; while (i < N * N && old.K[i] === (G[i] ? G[i].k : -1)) i++; if (i === N * N) return old; }
  const K = G.map(p => p ? p.k : -1), at = (x, y) => x < 0 || y < 0 || x >= N || y >= N ? -1 : K[y * N + x], list = [], v = Array(N * N).fill(1), sp = Array(N * N).fill(1);
  const add = (id, cells, gain = cells) => { const P = PATTERNS[id], seen = list.filter(m => m.id === id).flatMap(m => m.gain); list.push({ id, cells, gain }); for (const c of gain) if (!seen.includes(c)) { v[c] *= P.v || 1; sp[c] *= P.s || 1; } };
  for (const [id, dx, dy] of [[0, 1, 0], [1, 0, 1], [2, 1, 1], [2, -1, 1]]) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = at(x, y); if (k < 0 || at(x - dx, y - dy) === k) continue; const run = []; for (let a = x, b = y; at(a, b) === k; a += dx, b += dy) run.push(b * N + a); if (run.length >= 4) add(id, run);
  }
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
    const c = at(x, y), e = at(x, y - 1), i = y * N + x; if (c < 0) continue;
    if (e >= 0 && e !== c && at(x, y + 1) === e && at(x - 1, y) === e && at(x + 1, y) === e) {
      const cr = [at(x - 1, y - 1), at(x + 1, y - 1), at(x - 1, y + 1), at(x + 1, y + 1)], all = [-N - 1, -N, -N + 1, -1, 0, 1, N - 1, N, N + 1].map(o => i + o);
      if (cr.every(q => q === e)) add(5, all, [i]); else { add(3, [i - N, i - 1, i, i + 1, i + N], [i]); if (cr.every(q => q === c)) add(4, all); }
    }
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = at(x, y); if (k < 0 || !PLANTS[k].from) continue; const [a, b] = PLANTS[k].from; for (const [dx, dy] of [[1, 0], [0, 1]]) { const p = at(x - dx, y - dy), q = at(x + dx, y + dy); if ((p === a && q === b) || (p === b && q === a)) { const i = y * N + x, o = dy * N + dx; add(7, [i - o, i, i + o], [i]); break; } } }
  { const [a, b] = AREA[lv], k = at(a, a), q = [[a, a], [b, a], [a, b], [b, b]]; if (k >= 0 && q.every(([x, y]) => at(x, y) === k)) add(6, q.map(([x, y]) => y * N + x), K.map((_, i) => i).filter(i => K[i] >= 0)); }
  const r = { K, lv, list, v, s: sp }; MOTIFS.set(G, r); return r;
}
// Rend les combinaisons formées pour la première fois, tous étages confondus.
function newPatterns(s) { const out = []; perFloor(s, f => { for (const m of motifs(s).list) if (!s.pats.includes(m.id)) { s.pats.push(m.id); s.caps++; addPollen(s, 10); out.push({ ...m, f }); } }); return out; }

/* ---------- Saisons ---------- */
const mood = (s, k) => { if (!has(s, 'saison')) return 0; const q = seasonOf(k); return tal(s, 9) || q === s.sea.i ? 1 : q >= 0 && (q + 2) % 4 === s.sea.i ? -1 : 0; }; // 1 de saison, -1 à contre-saison
function stepSeason(s, dt) { if (!has(s, 'saison') || (s.sea.t -= dt) > 0) return false; s.sea = { i: (s.sea.i + 1) % 4, t: SEASON_T }; return true; }

/* ---------- Clients de la boutique : une guirlande à réunir en un seul circuit, au rez-de-chaussée ---------- */
function stepClient(s, dt, rnd = Math.random) {
  if (floorCount(s) < 3 || !has(s, 'client')) return null;
  if (s.cli) { if ((s.cli.t -= dt) > 0) return null; s.cli = null; s.cliIn = 30 + rnd() * 30; return 'parti'; }
  if ((s.cliIn -= dt) > 0) return null;
  const path = clientPath(s, s.floors[2], rnd); if (!path) { s.cliIn = 10; return null; }
  const k = path.map(i => s.floors[2][i].k), slow = Math.max(...k.map(q => PLANTS[q].time)); s.cli = { k, c: path, t: 150 + slow, max: 150 + slow, who: rnd() * 5 | 0 }; return 'arrive';
}
// Le client ne demande que ce qui peut être relié : un chemin de plantes voisines, tenu à l'écart des drones.
// Les espèces différentes sont préférées.
function clientPath(s, g, rnd) {
  const cells = g.map((p, i) => p ? i : -1).filter(i => i >= 0), n = BAL.cliLen;
  for (let t = 0; t < 200 && cells.length >= n; t++) {
    const path = [cells[rnd() * cells.length | 0]], kinds = new Set([g[path[0]].k]);
    while (path.length < n) { const at = path[path.length - 1], next = cells.filter(j => !path.includes(j) && linkable(s, at, j)); if (!next.length) break; const fresh = next.filter(j => !kinds.has(g[j].k)), l = fresh.length && rnd() < .8 ? fresh : next, j = l[rnd() * l.length | 0]; path.push(j); kinds.add(g[j].k); }
    if (path.length === n) return path;
  }
  return null;
}
// Ce qu'il manque au circuit (liste d'espèces) pour faire la guirlande demandée : chaque plante compte une fois.
function cliMiss(s, kinds) { const have = [...kinds]; return s.cli.k.filter(k => { const n = have.indexOf(k); if (n < 0) return true; have.splice(n, 1); return false; }); }
function serve(s, kinds, total) { // total : ce que le circuit vient de rapporter
  if (s.fl !== 2 || !s.cli || cliMiss(s, kinds).length) return null;
  const lm = total * (BAL.client - 1) * (tal(s, 2) ? 2 : 1); earn(s, lm); const pol = giveEl(s, 2); s.served++; const caps = s.served % 5 === 0 ? 1 : 0; s.caps += caps; s.cli = null; s.cliIn = 40 + Math.random() * 45; return { lm, pol, caps };
}

/* ---------- Talents ---------- */
function rollTalents(s, rnd = Math.random) { const l = TALENTS.map((_, i) => i), rare = RARE + (rnd() * (TALENTS.length - RARE) | 0); l.splice(rare, 1); s.tal = -1; s.talP = [0, 1].map(() => l.splice(rnd() * l.length | 0, 1)[0]); s.talP.push(rare); } // toujours une carte rare
function pickTalent(s, n) { if (!s.talP.includes(n)) return false; s.tal = n; s.talP = []; return true; }

function mixAt(s, i) {
  if (tal(s, 11)) return 0;
  const k = s.grid[i].k, set = new Set();
  for (const [j, d] of NEAR[i]) if (d === 1 && s.grid[j] && s.grid[j].k !== k) set.add(s.grid[j].k);
  return set.size * (BAL.mix + BAL.mixUp * lvl(s, 'prisme') + .03 * lvl(s, 'brume'));
}
// Effets propres aux espèces de la deuxième vague, décrits par fx dans data.js.
const goldCount = s => PLANTS.reduce((n, _, k) => n + (mastery(s, k) === 3 ? 1 : 0), 0);
function fxValue(s, i, p) {
  const f = fxOf(p.k), x = i % N, y = (i / N) | 0; let m = 1;
  if (p.v) return 1;
  if (f !== NOFX) {
    const nb = NEAR[i].filter(([j, d]) => d === 1 && s.grid[j]).map(([j]) => s.grid[j]), n = t => nb.filter(t).length;
    if (f.kin) m += f.kin * (s.grid.filter(q => q && q.k === p.k).length - 1);
    if (f.ripe) m += f.ripe * n(q => q.g >= 1 && !q.v);
    if (f.young) m += f.young * n(q => q.g < 1);
    if (f.hyb) m += f.hyb * n(q => !isBase(q.k));
    if (f.base) m += f.base * n(q => isBase(q.k));
    if (f.col) m += f.col * s.grid.filter((q, j) => q && j !== i && j % N === x).length;
    if (f.quest) m += Math.min(1, f.quest * s.ordN);
    if (f.best) m += f.best * s.best;
    if (f.drone) m += f.drone * droneCount(s);
    if (f.gold) m += f.gold * goldCount(s);
    if (f.vars) m += Math.min(2, f.vars * varCount(s));
    if (f.deco) m += f.deco * s.deco.length;
    if (f.trip) m += f.trip * s.district;
    if (f.found) m += f.found * s.found.length;
    if (f.kinds) m += f.kinds * species(s);
    if (f.empty) m += f.empty * around(s, i, q => !q);
    if (f.gens) m += f.gens * new Set(s.grid.filter(Boolean).map(q => genOf(q.k))).size;
    if (f.twin && nb.some(q => q.k === p.k)) m *= f.twin;
    if (f.aged) m *= 1 + (f.aged[0] - 1) * Math.min(1, (p.r || 0) / f.aged[1]);
    if (f.anyWx && s.wx) m *= f.anyWx;
    if (f.moon && wxIs(s, 'lune')) m *= f.moon;
    if (f.sun) m *= Math.min(f.sun, lightX(s, i));
    if (f.edge || f.core) { const [a, b] = AREA[lvl(s, 'terrasse')]; m *= (x === a || x === b || y === a || y === b ? f.edge : f.core) || 1; }
    if (f.only && s.grid.filter(q => q && q.k === p.k).length === 1) m *= f.only;
    if (f.diverse && nb.length >= 4 && new Set(nb.map(q => q.k)).size === nb.length) m *= f.diverse;
    if (f.drain) m += nb.reduce((a, q) => a + valOf(s, q.k), 0) * f.drain / valOf(s, p.k);
  }
  let line = 1, all = 0; // plantes qui enrichissent leurs voisines, leur ligne, leur colonne ou toute la serre (là, seule la meilleure compte)
  for (let j = 0; j < N * N; j++) { const q = s.grid[j]; if (!q || q.v) continue; const e = fxOf(q.k); if (e === NOFX) continue; if (e.auraAll || e.auraFound) all = Math.max(all, e.auraAll || e.auraFound * s.found.length); if (j === i) continue; if (e.aura && touching(i, j)) line += e.aura; if (e.row && ((j / N) | 0) === y) line += e.row; if (e.cross && (((j / N) | 0) === y || j % N === x)) line += e.cross; }
  return m * line * (1 + all);
}
function valueAt(s, i, log) {
  const p = s.grid[i];
  let fib = 0;
  for (const [j, d] of NEAR[i]) if (d === 1 && s.grid[j] && s.grid[j].k === 2) fib++;
  let base = valOf(s, p.k);
  const by = (name, x) => { base *= x; if (log && Math.abs(x - 1) > .001) log.push([name, x]); };
  if (p.k === 10) for (const [j, d] of NEAR[i]) if (d === 1 && s.grid[j] && s.grid[j].k !== 10) base = Math.max(base, valOf(s, s.grid[j].k));
  if (fxOf(p.k).mime) for (const [j, d] of NEAR[i]) if (d === 1 && s.grid[j] && !fxOf(s.grid[j].k).mime) base = Math.max(base, valOf(s, s.grid[j].k) * fxOf(p.k).mime);
  if (log) log.base = base;
  let own = 1;
  if (p.k === 9) own *= 1 + .2 * (s.grid.filter(q => q && q.k === 9).length - 1);
  if (p.k === 13) own *= 1 + .25 * species(s);
  if (p.k === 14) own *= 1 + .1 * (p.s || 0);
  if (p.k === 16) own *= 1 + Math.min(1, (p.r || 0) / 25);
  if (p.k === 17) own *= 1 + .3 * around(s, i, q => !q);
  if (p.k === 19 && lightX(s, i) <= 1.5) own *= 2;
  by('Don de l’espèce et voisines', own * fxValue(s, i, p));
  if (s.grid.some(q => q && q.k === 23)) by('Plante rare dans la serre', 1 + .02 * s.found.length);
  const ml = mastery(s, p.k); if (ml) by(`Maîtrise ${MASTERY[ml - 1][0].toLowerCase()}`, MASTERY[ml - 1][2]);
  if (p.q) by(`Variante ${VARIANTS[p.q - 1][0]}`, VARIANTS[p.q - 1][2]);
  if (s.fl === 2) by('Boutique du rez-de-chaussée', 1.2);
  by('Combinaison', motifs(s).v[i]);
  if (mood(s, p.k) > 0) by('De saison', BAL.inV);
  if (tal(s, 11)) by('Ta carte', 1 + .2 * around(s, i, q => q && q.k === p.k));
  if (tal(s, 12)) by('Ta carte', 1 + .25 * around(s, i, q => !q));
  if (mod(s, 'tropiques')) by('Cœur tropical', 1.25);
  if (perk(s, 'zero')) by('Avantage de la ville', 1 + .04 * species(s));
  by('Collection et décorations', collBonus(s));
  by('Engrais quantique', Math.pow(1 + BAL.engrais, lvl(s, 'engrais')));
  by('Sève ancestrale', Math.pow(BAL.seve, lab(s, 'seve')));
  by('Mélange des espèces', 1 + mixAt(s, i));
  by('Fougères voisines', 1 + BAL.fern * fib);
  return base;
}

const droneV = s => BAL.droneSpeed * (1 + BAL.rotor * lvl(s, 'rotor')) * (perk(s, 'akiba') ? 2 : 1);
// Plantes de labo : leur prix et leur valeur suivent la meilleure graine du moment, elles restent utiles à toute époque.
const LABV = { orage: .5, miroir: .5, horloge: .4, soleil: .7, aimant: .9, alambic: .45, braisier: .5, gel: .7 };
const refOf = s => PLANTS[BASE[Math.max(0, s.seen - 2)]], costOf = (s, k) => PLANTS[k].lab ? round2(Math.max(10, refOf(s).cost * .8)) : PLANTS[k].cost, valOf = (s, k) => PLANTS[k].lab ? round2(refOf(s).val / refOf(s).time * PLANTS[k].time * LABV[PLANTS[k].lab]) : PLANTS[k].val;
const plantK = s => Math.pow(BAL.plantPrice, s.district); // et à planter
const seedCost = (s, k) => Math.ceil(costOf(s, k) * (tal(s, 15) ? .5 : 1) * (perk(s, 'halles') ? .7 : 1) * plantK(s) * Math.pow(tal(s, 6) ? 1.1 : BAL.seed, s.grid.filter(p => p && p.k === k).length));
const rawUp = (u, n) => u.costs ? ladderAt(u.costs[n]) : priceAt(u.r + (u.after ? u.d * Math.min(n, u.after) + u.d2 * Math.max(0, n - u.after) : u.d * n));
function upCost(s, k) {
  const u = UPGRADES[k], n = lvl(s, k);
  if (u.max && n >= u.max || k === 'drone' && droneCount(s) >= u.max || u.req && !lvl(s, u.req)) return Infinity; // req : il faut d'abord cet appareil
  return Math.ceil(rawUp(u, n) * priceK(s) * (tal(s, 7) && u.costs ? .25 : 1) * (tal(s, 15) ? 1.5 : 1));
}
const labCost = (s, k) => LAB[k].max && lab(s, k) >= LAB[k].max ? Infinity : (LAB[k].from || 1) * (1 + lab(s, k) * (lab(s, k) + 1) / 2);

function earn(s, n) { s.lm += n; s.run += n; s.all += n; orderHit(s, 'gain', () => true, n); }
const sprout = k => ({ k, g: 0, r: 0, v: 0, s: 0, q: 0 });
// Éléments. giveEl : n éléments au hasard parmi ceux des plantes de la serre. addPollen : petites sources, quatre points font un élément.
function gainEl(s, e, n = 1) { if (wxIs(s, 'lune')) n *= 2; s.el[e] += n; s.elS |= 1 << e; dayHit(s, 'pollen', n); return n; }
function giveEl(s, n, rnd = Math.random) { const l = s.floors.flatMap(g => g.filter(Boolean).map(p => elemOf(p.k))); let t = 0; for (let i = 0; i < n; i++) t += gainEl(s, l.length ? l[rnd() * l.length | 0] : rnd() * 3 | 0); return t; }
const elPts = n => Math.max(1, Math.round(n / 4));
function addPollen(s, n) { s.elf = (s.elf || 0) + n / 4; const t = Math.floor(s.elf + 1e-9); s.elf -= t; return t ? giveEl(s, t) : 0; }
// Ce que lâche un circuit : une chance par plante, meilleure s'il est long et si la plante est lente. À cinq plantes, au moins un élément.
function dropChain(s, plants, rnd = Math.random) {
  const n = plants.length, out = []; if (n < 3) return out;
  for (const { i, k } of plants) { const q = Math.min(.85, (.07 + .02 * n) * (1 + PLANTS[k].time / 90) * (made(s, 'autel') ? 1.3 : 1)); if (rnd() < q) out.push({ i, e: elemOf(k) }); const g = rareOf(k); if (g > 7 && rnd() < q * [.3, .22, .16, .12][g - 8]) out.push({ i, e: g }); }
  if (n > 4 && !out.length) out.push({ i: plants[n - 1].i, e: elemOf(plants[n - 1].k) }); for (const d of out) gainEl(s, d.e); return out;
}
const mod = (s, id) => made(s, id) && lvl(s, RECIPES.find(q => q.id === id).m) > 0;
/* ---------- Labo : trois emplacements, l'ordre ne compte pas ---------- */
const sameEl = (a, b) => { const l = b.slice(); let n = 0; for (const e of a) { const i = l.indexOf(e); if (i >= 0) { l.splice(i, 1); n++; } } return n; };
const needEl = c => { const n = {}; for (const e of c) n[e] = (n[e] || 0) + doseOf(e); return n; }, payEl = (s, c) => Object.entries(needEl(c)).every(([e, n]) => s.el[e] >= n);
// Recettes que le joueur peut déjà deviner : il a rencontré leurs trois éléments.
const visRec = s => RECIPES.filter(q => made(s, q.id) || q.e.every(e => s.elS & 1 << e));
function assemble(s, c) {
  if (c.length !== 3 || !payEl(s, c)) return { why: 'Il manque des éléments' };
  const q = RECIPES.find(q => sameEl(q.e, c) === 3); if (q && q.type !== 'potion' && made(s, q.id)) return { why: `Tu as déjà ${q.name}` };
  if (q) { for (const [e, n] of Object.entries(needEl(c))) s.el[e] -= n; const first = !made(s, q.id); if (first) s.rec.push(q.id); if (q.type === 'potion') s.pot[POTS.indexOf(q)]++; return { q, first }; }
  for (const e of c) s.el[e]--; const best = visRec(s).filter(q => !made(s, q.id)).map(q => ({ q, n: sameEl(q.e, c) })).sort((a, b) => b.n - a.n)[0] || null; // un essai raté coûte une unité par emplacement
  for (const q of visRec(s)) { const n = made(s, q.id) ? 0 : sameEl(q.e, c); if (n === 2 || n && best && q === best.q) if (!((s.near[q.id] || {}).n > n)) s.near[q.id] = { n, c: c.slice() }; } return { fail: true, best };
}
function usePotion(s, n, i, br = {}) {
  const q = POTS[n], p = s.grid[i]; if (!s.pot[n] || !p) return null; const row = [...Array(N).keys()].map(x => (i / N | 0) * N + x);
  if (q.id === 'pousse') { const l = row.filter(j => s.grid[j] && s.grid[j].g < 1 && !s.grid[j].v); if (!l.length) return { why: 'Cette rangée est déjà mûre' }; l.forEach(j => { s.grid[j].g = 1; }); s.pot[n]--; return { cells: l }; }
  if (q.id === 'or') { if (p.m) return { why: 'Cette plante est déjà choyée' }; p.m = 10; s.pot[n]--; return { cells: [i] }; }
  if (q.id === 'arc') { if (p.q > 1) return { why: 'Cette plante est déjà rare' }; p.q = 2; s.pot[n]--; return { cells: [i] }; }
  const l = PAIRS.filter(q => q.includes(i)).map(q => q[0] === i ? q[1] : q[0]).filter(j => s.grid[j]).map(j => ({ j, k: pairKind(s, i, j) })).filter(q => q.k >= 0 && freeSpot(s, i, q.j) >= 0 && PLANTS[q.k].need.every(c => c[0] !== 'city' || townOf(c[1]) <= s.district)).sort((a, b) => s.found.includes(a.k) - s.found.includes(b.k));
  if (!l.length) return { why: 'Il lui faut une voisine compatible et une cuve vide à côté' }; for (const e in br) delete br[e]; s.pot[n]--; return { born: birth(s, l[0].k, i, l[0].j) };
}
/* L'espèce suivie se fait sur un seul étage. s.aimAt = [espèce, étage] : là où le joueur l'a commencée, en faisant une
   première étape du guide (s.lead : le guide qu'il a sous les yeux). Rien de commencé : on conseille l'étage le plus propice. */
function lead(s, i, k) { // k : plante posée, ou -1 pour une cuve vidée
  const l = s.lead; if (!l || l.f !== s.fl || l.k !== s.aim) return;
  if (k < 0 ? l.g.clears.includes(i) : l.g.set.some(q => q[0] === i && q[1] === k && l.k !== k)) s.aimAt = [l.k, s.fl];
}
const startedAt = (s, k) => { const a = s.aimAt; return a && a[0] === k && a[1] < floorCount(s) && s.floors[a[1]].some(p => p && PLANTS[k].from.includes(p.k)) ? a[1] : -1; };
// Ce qu'il reste à faire pour l'espèce k à l'étage affiché : plus c'est bas, mieux c'est.
function floorScore(s, k) {
  const g = guide(s, k); if (!g) return null;
  const pull = g.clears.length + g.cells.filter(q => s.grid[q.i]).length, put = g.cells.length, miss = g.miss.filter(c => FIXED.includes(c[0])).length, bots = !s.pause && crewOf(s, s.fl) > 0;
  return { put, pull, miss, bots, n: put * 2 + pull * 2 + miss * 6 + (bots ? 5 : 0) - (s.fl === 1 ? .5 : 0) };
}
// { f : étage où la faire, started : déjà commencée, why : pourquoi celui-là }
function aimFloor(s, k) {
  const was = startedAt(s, k); if (was >= 0) return { f: was, started: true, why: '' };
  const only = recipe(k).find(c => c[0] === 'floor'); if (only || floorCount(s) < 2) return { f: s.fl, started: false, why: '' };
  const all = Array.from({ length: floorCount(s) }, (_, f) => ({ f, q: onFloor(s, f, () => floorScore(s, k)) })).filter(a => a.q);
  if (!all.length) return { f: s.fl, started: false, why: '' };
  all.sort((a, b) => a.q.n - b.q.n || (b.f === s.fl) - (a.f === s.fl));
  const { f, q } = all[0], others = all.slice(1).map(a => a.q), why = [];
  if (!q.bots && others.some(o => o.bots)) why.push('aucun drone n’y récoltera tes parents');
  if (others.some(o => o.put > q.put)) why.push(q.put ? `moins à planter (${q.put})` : 'tout y est déjà planté');
  if (others.some(o => o.pull > q.pull)) why.push(q.pull ? 'moins à arracher' : 'rien à arracher');
  if (others.some(o => o.miss > q.miss)) why.push('les conditions y sont plus faciles');
  if (f === 1 && why.length < 2) why.push('tout y pousse plus vite');
  return { f, started: false, why: why.slice(0, 2).join(', ') };
}
function plant(s, i, k) {
  const c = seedCost(s, k);
  if (s.grid[i] || !isOpen(s, i) || s.lm < c) return false;
  s.lm -= c; s.grid[i] = sprout(k); s.grid[i].c = c; s.plan[s.fl][i] = k; lead(s, i, k); orderHit(s, 'pose', q => q.k === k);
  return true;
}
function pull(s, i) {
  const p = s.grid[i]; if (!p) return 0;
  s.grid[i] = null; lead(s, i, -1);
  const back = Math.floor((p.c || 0) / 2); // moitié du prix payé ; une plante née d'un croisement n'a rien coûté
  s.lm += back;
  return back;
}
// hand : 0 pour un drone, sinon la longueur du circuit. Les longs circuits attirent les variantes.
function rollVariant(s, hand, rnd, luck = 1) {
  if (s.lucky > 0) { s.lucky--; return rnd() < .75 ? 1 : 2; }
  const b = luck * (tal(s, 8) ? 2.5 : 1) * (perk(s, 'colline') ? 2 : 1) * (hand ? 1 + .08 * Math.min(12, hand - 1) : .5); let x = rnd();
  for (let q = 3; q > 0; q--) { x -= b / VARIANTS[q - 1][3]; if (x < 0) return q; }
  return 0;
}
function harvest(s, i, rnd = Math.random, mult = 1, hand = 0) {
  const p = s.grid[i];
  if (!p || p.g < 1 || p.v) return null;
  const f = fxOf(p.k), nth = (s.xp[p.k] || 0) + 1, mut = rnd() < .01 * lab(s, 'mutation'), v = valueAt(s, i) * (mut ? 8 : 1) * (tal(s, 13) ? rnd() < .04 ? 15 : .8 : 1) * mult * (p.m || 1) * (f.auto && !hand ? f.auto : 1) * (f.tenth && nth % 10 === 0 ? f.tenth : 1) * (f.every && nth % f.every[0] === 0 ? f.every[1] : 1);
  earn(s, v); s.harv++; p.r = 0; p.m = 0; p.s = hand ? Math.min(10, (p.s || 0) + 1) : 0;
  const was = mastery(s, p.k), q = p.q || 0; let first = false; s.xp[p.k] = (s.xp[p.k] || 0) + 1; const up = mastery(s, p.k) > was ? was + 1 : 0;
  if (q) { const c = s.vars[p.k] = s.vars[p.k] || [0, 0, 0]; first = !c[q - 1]; c[q - 1]++; if (q === 2) giveEl(s, 1); if (q === 3) s.caps++; dayHit(s, 'variante', 1); }
  if (up === 3) s.caps++;
  dayHit(s, 'recolte', 1); dayHit(s, 'plante', 1, p.k); p.q = rollVariant(s, hand, rnd, (f.luck || 1) * NEAR[i].reduce((a, [j, d]) => d === 1 && s.grid[j] ? Math.max(a, fxOf(s.grid[j].k).luckAura || 1) : a, 1));
  p.g = rnd() < (p.k === 22 ? .25 : f.rebirth || 0) ? 1 : Math.max(f.again || 0, tech(s, 'nutri') ? .12 : 0);
  if (f.pol && nth % f.pol === 0) gainEl(s, elemOf(p.k)); if (f.elem && hand) giveEl(s, 1); 
  if (f.caps && nth % f.caps === 0) s.caps++;
  if (f.mut && nth % f.mut === 0) s.mut++;
  if (f.frenzy && nth % f.frenzy[0] === 0) s.frenzy = Math.max(s.frenzy, f.frenzy[1]);
  if (f.call && nth % f.call === 0 && !s.wx) s.wxIn = 0;
  if (f.wxMore && hand && s.wx) s.wx.t = Math.min(WEATHER[s.wx.k].time, s.wx.t + f.wxMore);
  if (f.growCol || f.growRow || f.growAll) for (let j = 0; j < N * N; j++) { const q = s.grid[j]; if (!q || q === p || q.g >= 1 || q.v) continue; q.g = Math.min(1, q.g + (f.growAll || 0) + (j % N === i % N ? f.growCol || 0 : 0) + (((j / N) | 0) === ((i / N) | 0) ? f.growRow || 0 : 0)); }
  if (tech(s, 'engrais') && s.harv % 12 === 0) addPollen(s, 1);
  if (p.k === 21) for (let x = 0; x < N; x++) { const q = s.grid[((i / N) | 0) * N + x]; if (q && q !== p && q.g < 1) q.g = Math.min(1, q.g + .12); }
  if (s.ord && s.ord.type === 'recolte') for (const q of s.ord.need) if (q.k === p.k && q.d < q.n) q.d++;
  const arcs = [];
  const jolt = p.k === 3 ? .15 : f.jolt; if (jolt) for (const [j, d] of NEAR[i]) {
    const q = s.grid[j];
    if (d === 1 && q && q.g < 1 && q.k !== p.k) { q.g = Math.min(1, q.g + jolt); arcs.push(j); }
  }
  return { v, mut, arcs, up, q, first };
}
function boost(s, i) {
  const p = s.grid[i];
  if (!p || p.g >= 1 || p.v || !growOk(s, i)) return false;
  p.g = Math.min(1, p.g + (tal(s, 1) ? 1 : .5) * (1 + lvl(s, 'main')) / PLANTS[p.k].time);
  if (tech(s, 'main')) for (const [j, d] of NEAR[i]) { const q = s.grid[j]; if (d === 1 && q && q.g < 1 && !q.v) q.g = Math.min(1, q.g + .25 * (1 + lvl(s, 'main')) / PLANTS[q.k].time); }
  return true;
}

/* ---------- Floraison : les circuits remplissent une jauge ; pleine, tout pousse trois fois plus vite ---------- */
function heat(s, x) { if (s.frenzy > 0) return false; s.fev = Math.min(1, s.fev + x * (perk(s, 'kabuki') ? 2 : 1)); if (s.fev < 1 - 1e-9) return false; return fever(s); }
function fever(s) { s.fev = 0; s.fevN++; s.frenzy = Math.max(s.frenzy, tal(s, 10) ? 25 : BAL.feverT); return true; }

/* ---------- Paliers : un cadeau tous les 5 % de lumière ---------- */
const STEPS = 20, GIFTS = ['pollen', 'capsule', 'fievre', 'graine'], giftAt = n => n % 10 === 0 ? 'grand' : GIFTS[(n - 1) % 4];
function stepGift(s) {
  if (s.pal >= Math.min(STEPS, Math.floor(lit(s) * STEPS + 1e-9))) return null;
  const n = ++s.pal, type = giftAt(n); if (type === 'pollen') giveEl(s, 2 + s.district); if (type === 'capsule') s.caps++; if (type === 'grand') { s.caps += 2; giveEl(s, 3); } if (type === 'fievre') fever(s); if (type === 'graine') s.lucky++;
  return { n, type };
}

/* ---------- Replanter : chaque cuve se souvient de sa dernière plante ---------- */
const planOf = (s, i, tool) => { const k = s.plan[s.fl][i]; return k >= 0 && PLANTS[k] && unlocked(s, k) ? k : typeof tool === 'number' && unlocked(s, tool) ? tool : -1; };
const holes = (s, tool, skip = -1) => s.grid.map((p, i) => !p && i !== skip && isOpen(s, i) ? { i, k: planOf(s, i, tool) } : null).filter(q => q && q.k >= 0);
function replant(s, tool, skip) {
  let n = 0, left = 0, need = 0; const at = [];
  for (const { i, k } of holes(s, tool, skip).sort((a, b) => PLANTS[a.k].cost - PLANTS[b.k].cost)) if (plant(s, i, k)) { n++; at.push(i); } else { left++; need = need || seedCost(s, k); }
  return { n, left, need, at };
}

/* ---------- Circuits : récolter d'un geste une chaîne de plantes mûres voisines ---------- */
// Tant qu'un client attend au rez-de-chaussée, le circuit peut toujours être assez long pour sa guirlande.
const chainMax = s => Math.max(s.fl === 2 && s.cli ? s.cli.k.length : 0, 4 + lvl(s, 'bobine') + (tal(s, 1) ? 2 : 0));
const pickable = (s, i) => { const p = s.grid[i]; return !!p && p.g >= 1 && !p.v; };
const touching = (i, j, far = 1) => NEAR[i].some(([a, d]) => a === j && d <= far);
const linkable = (s, i, j) => touching(i, j, tech(s, 'bobine') ? 2 : 1);
const linkOf = k => k === 6 ? 2 : fxOf(k).link || 1, endsOf = (a, b) => (a === 6 ? .2 : fxOf(a).first || 0) + (fxOf(b).last || 0); // maillon plus fort, bonus de début et de fin
function chainMult(s, c) {
  let m = 1;
  for (let i = 1; i < c.length; i++) { const a = s.grid[c[i - 1]].k, b = s.grid[c[i]].k; m += (a === b ? BAL.same : BAL.diff) * linkOf(b); }
  if (tech(s, 'prisme') && new Set(c.map(i => s.grid[i].k)).size >= 4) m += BAL.prisme;
  if (tal(s, 14) && c.length >= 7) m *= 1.5; if (perk(s, 'neo') && c.length >= 5) m *= 1.25;
  return m + (c.length > 1 ? endsOf(s.grid[c[0]].k, s.grid[c[c.length - 1]].k) : 0);
}
// Plantes réellement récoltées : la chaîne, plus les voisines mûres des orchidées-orage.
const reaps = k => k === 11 || !!fxOf(k).reap;
function chainList(s, chain) {
  const list = [...chain];
  for (const i of chain) if (reaps(s.grid[i].k)) for (const [j, d] of NEAR[i]) if (d === 1 && pickable(s, j) && !list.includes(j)) list.push(j);
  return list;
}
const chainValue = (s, chain) => chainList(s, chain).reduce((a, i) => a + valueAt(s, i), 0) * chainMult(s, chain); // gain annoncé, hors mutations
function harvestChain(s, chain, rnd = Math.random) {
  const m = chainMult(s, chain), sp = chain.map(i => s.grid[i].k), kinds = new Set(sp), list = chainList(s, chain);
  let pol = 0; const got = list.map(i => ({ i, k: s.grid[i].k }));
  const res = list.map(i => { const k = s.grid[i].k; if (k === 12 || (k === 18 && list.length > 1)) pol++; const r = harvest(s, i, rnd, m, chain.length); return r && { i, r }; }).filter(Boolean);
  if (pol) giveEl(s, pol); const drops = dropChain(s, got, rnd); pol += drops.length; if (s.day && chain.length >= s.day.len) dayHit(s, 'circuit', 1); s.best = Math.max(s.best, chain.length);
  if (s.ord && s.ord.type === 'circuit') { const q = s.ord.need[0]; if (chain.length >= q.len && kinds.size >= q.kinds && q.d < q.n) q.d++; }
  charge(s, chain.length); const total = res.reduce((a, q) => a + q.r.v, 0), fever = chain.length > 2 && heat(s, (chain.length - 2) * BAL.fever * (tal(s, 10) ? 2 : 1)); return { m, pol, drops, res, total, fever, client: chain.length > 1 ? serve(s, sp, total) : null };
}

/* ---------- Naissances : deux espèces voisines dont les conditions sont réunies ---------- */
const BREED = 25; // secondes de croisement
const hybridOf = (a, b) => PLANTS.findIndex(P => P.from && a !== b && P.from.includes(a) && P.from.includes(b));
const xs = n => 'x' + String(n).replace('.', ',');
const xy = i => [i % N, (i / N) | 0];
// Couples possibles : cases qui se touchent, et cases séparées par une cuve sur une même ligne ou colonne (espèces « gap »).
const midOf = (i, j) => { const [x, y] = xy(i), [X, Y] = xy(j); return (y === Y && Math.abs(x - X) === 2) || (x === X && Math.abs(y - Y) === 2) ? (i + j) / 2 : -1; };
const PAIRS = []; for (let i = 0; i < N * N; i++) for (const [j, d] of NEAR[i]) if (j > i && (d === 1 || midOf(i, j) >= 0)) PAIRS.push([i, j]);
const pairKind = (s, i, j) => { const k = hybridOf(s.grid[i].k, s.grid[j].k); return k >= 0 && !!PLANTS[k].gap === midOf(i, j) >= 0 ? k : -1; };
// Un glitch arrête une naissance, sauf chez l'espèce qui en a besoin.
const healthy = (s, k, i, j) => PLANTS[k].need.some(c => c[0] === 'bug') || !s.grid[i].v && !s.grid[j].v;
const townOf = id => DISTRICTS.findIndex(d => d.id === id), inTown = (s, id) => s.district % DISTRICTS.length === townOf(id), leftTown = (s, id) => s.district > townOf(id);
const ortho = i => { const [x, y] = xy(i); return x < 1 || y < 1 || x > N - 2 || y > N - 2 ? null : [i - N, i - 1, i + 1, i + N]; };
function atPlace(s, i, a) { const [o, z] = AREA[lvl(s, 'terrasse')], [x, y] = xy(i), m = (o + z) / 2, mid = v => Math.abs(v - m) < 1, end = v => v === o || v === z; return a === 'coin' ? end(x) && end(y) : mid(x) && mid(y); }
function mirrored(s, n) { const [o, z] = AREA[lvl(s, 'terrasse')], at = (x, y) => { const p = s.grid[y * N + x]; return p ? p.k : -1; }; let c = 0; for (let y = o; y <= z; y++) for (let x = o; x <= z; x++) { if (at(x, y) !== at(o + z - x, y)) return false; if (at(x, y) >= 0) c++; } return c >= n; }
const EXTRA = { // conditions de la troisième vague : [phrase, étape courte, test]
  city: { t: a => `dans la ville : ${DISTRICTS[townOf(a)].name}`, s: (s, a, b) => leftTown(s, a) && !inTown(s, a) ? `Souvenir de ${DISTRICTS[townOf(a)].name.replace(/ .*/, '')} : ${SEASONS[b][0].toLowerCase()}` : `Ville : ${DISTRICTS[townOf(a)].name}`, ok: (s, a, b) => inTown(s, a) || leftTown(s, a) && s.sea.i === b, free: 1 },
  ring: { t: (a, b) => `${PLANTS[a].name} entouré de quatre ${PLANTS[b].name} (haut, bas, gauche, droite)`, s: (s, a, b) => `4 ${PLANTS[b].name} autour`, ok: (s, a, b, i, j) => { const c = s.grid[i].k === a ? i : j, o = ortho(c); return !!o && o.every(q => s.grid[q] && s.grid[q].k === b); } },
  place: { t: a => a === 'coin' ? 'un des deux dans un coin de la serre' : 'un des deux au centre de la serre', s: (s, a) => a === 'coin' ? 'Un dans un coin' : 'Un au centre', ok: (s, a, b, i, j) => atPlace(s, i, a) || atPlace(s, j, a) },
  floor: { t: a => a === 1 ? 'au 1er étage' : 'au rez-de-chaussée', s: (s, a) => a === 1 ? 'Au 1er étage' : 'Au rez-de-chaussée', ok: (s, a) => s.fl === a, free: 1 },
  mirror: { t: a => `la moitié gauche de la serre reflète la droite, avec au moins ${a} plantes`, s: (s, a) => `Serre en miroir, ${a} plantes`, ok: (s, a) => mirrored(s, a), free: 1 },
  trio: { t: a => `${PLANTS[a].name} qui touche les deux`, s: (s, a) => `${PLANTS[a].name} contre les deux`, ok: (s, a, b, i, j) => NEAR[i].some(([q, d]) => d === 1 && s.grid[q] && s.grid[q].k === a && touching(q, j)) },
  season: { t: a => `en ${SEASONS[a][0].toLowerCase()}`, s: (s, a) => `Saison : ${SEASONS[a][0].toLowerCase()}`, ok: (s, a) => s.sea.i === a, free: 1 },
  sync: { t: a => `les deux plantes mûries à moins de ${a} s d’écart`, s: (s, a) => `Mûries à ${a} s d’écart au plus`, ok: (s, a, b, i, j) => s.grid[i].g >= 1 && s.grid[j].g >= 1 && Math.abs((s.grid[i].r || 0) - (s.grid[j].r || 0)) <= a },
  aged: { t: a => `les deux laissées mûres pendant ${a} s`, s: (s, a, b, q) => `Mûres depuis ${a} s${q ? ` (${Math.floor(Math.min(s.grid[q.i].r || 0, s.grid[q.j].r || 0))})` : ''}`, ok: (s, a, b, i, j) => Math.min(s.grid[i].r || 0, s.grid[j].r || 0) >= a },
  rare: { t: () => 'un des deux en variante rare', s: () => 'Un parent en variante rare', ok: (s, a, b, i, j) => !!(s.grid[i].q || s.grid[j].q) },
  bug: { t: () => 'un des deux glitché, sans le soigner', s: () => 'Un parent glitché', ok: (s, a, b, i, j) => !!(s.grid[i].v || s.grid[j].v) },
  riddle: { t: a => `énigme « ${RIDDLES[a][0]} »`, s: (s, a) => `« ${RIDDLES[a][0]} »`, ok: (s, a) => !!RIDDLES[a][1](s), free: 1 },
};
function condText([c, a, b]) {
  if (EXTRA[c]) return EXTRA[c].t(a, b); if (c === 'mid') return 'une cuve vide entre les deux';
  return c === 'light' ? `lumière d’au moins ${xs(a)} sur les deux` : c === 'ripe' ? 'les deux plantes mûres'
    : c === 'gear' ? `${UPGRADES[needLvl(a, b)[0]].name} niveau ${needLvl(a, b)[1]}` : c === 'near' ? `${PLANTS[a].name} à côté` : c === 'dark' ? `lumière de ${xs(a)} au plus sur les deux` : c === 'mast' ? `les deux en maîtrise ${MASTERY[a - 1][0].toLowerCase()}` : c === 'wx' ? `pendant : ${WEATHER[a].name.toLowerCase()}`
    : c === 'free' ? `${a} cuves vides autour du ${PLANTS[b || 17].name}` : c === 'kinds' ? `${a} espèces différentes dans la serre` : 'une cuve vide à côté';
}
function condOk(s, [c, a, b], i, j) {
  if (EXTRA[c]) return EXTRA[c].ok(s, a, b, i, j);
  const p = s.grid[i], q = s.grid[j];
  return c === 'light' ? Math.min(lightX(s, i), lightX(s, j)) >= a - 1e-9 : c === 'dark' ? Math.max(shadeX(s, i), shadeX(s, j)) <= a + 1e-9 : c === 'mast' ? Math.min(mastery(s, p.k), mastery(s, q.k)) >= a : c === 'ripe' ? p.g >= 1 && q.g >= 1
    : c === 'gear' ? lvl(s, a) >= b : c === 'near' ? around(s, i, o => o && o.k === a) + around(s, j, o => o && o.k === a) > 0 : c === 'wx' ? wxIs(s, a)
    : c === 'free' ? around(s, p.k === (b || 17) ? i : j, o => !o) >= a : c === 'kinds' ? species(s) >= a : freeSpot(s, i, j) >= 0;
}
function freeSpot(s, i, j) { const m = midOf(i, j); if (m >= 0) return isOpen(s, m) && !s.grid[m] ? m : -1; for (const c of [i, j]) for (const [a, d] of NEAR[c]) if (d === 1 && isOpen(s, a) && !s.grid[a]) return a; return -1; }
const recipe = k => [...PLANTS[k].need, [PLANTS[k].gap ? 'mid' : 'spot']];
const missing = (s, k, i, j) => recipe(k).filter(c => !condOk(s, c, i, j));
function birth(s, k, i, j) {
  const at = freeSpot(s, i, j); if (at < 0) return null;
  const fresh = !s.found.includes(k); if (fresh) s.found.push(k);
  s.grid[at] = sprout(k); s.plan[s.fl][at] = k;
  if (s.ord && s.ord.type === 'espece' && s.ord.need[0].k === k) s.ord.need[0].d = 1;
  return { k, at, i, j, fresh };
}
// br : progression des couples en cours, { 'i-j': secondes }. Seules les espèces encore inconnues (ou demandées) naissent seules.
function stepBreed(s, br, dt) {
  const live = {};
  for (const [i, j] of PAIRS) {
    if (!s.grid[i] || !s.grid[j]) continue;
    const k = pairKind(s, i, j), want = s.ord && s.ord.type === 'espece' && s.ord.need[0].k === k && !s.ord.need[0].d;
    if (k < 0 || (s.found.includes(k) && !want) || !healthy(s, k, i, j) || missing(s, k, i, j).length) continue;
    const key = i + '-' + j; live[key] = (br[key] || 0) + dt * (wxIs(s, 'brume') ? 2 : 1) * (tal(s, 3) ? 2 : 1) * (perk(s, 'parc') ? 2 : 1) * (1 + .2 * lvl(s, 'ruche'));
    if (live[key] >= BREED) { for (const q in br) delete br[q]; return birth(s, k, i, j); }
  }
  for (const q in br) if (!(q in live)) { br[q] -= dt * 2; if (br[q] <= 0) delete br[q]; }
  Object.assign(br, live);
  return null;
}
// Cases que les drones doivent laisser : les parents d'une naissance en cours ou qui n'attend plus que leur maturité,
// et, si la recette demande de la lumière, les plantes qui les éclairent (récoltées, elles baisseraient).
function breedLock(s, br) {
  const lock = new Set();
  const wait = (i, j) => c => c[0] === 'ripe' || c[0] === 'aged' || c[0] === 'sync' && !(s.grid[i].g >= 1 && s.grid[j].g >= 1);
  for (const [i, j] of PAIRS) {
    if (!s.grid[i] || !s.grid[j]) continue;
    const k = pairKind(s, i, j), want = s.ord && s.ord.type === 'espece' && s.ord.need[0].k === k && !s.ord.need[0].d;
    if (k < 0 || (s.found.includes(k) && !want)) continue;
    if (!((i + '-' + j) in br) && !missing(s, k, i, j).every(wait(i, j))) continue;
    lock.add(i); lock.add(j);
    if (PLANTS[k].need.some(c => c[0] === 'light')) for (const c of [i, j]) for (const [a, e] of NEAR[c]) { const p = s.grid[a]; if (p && PLANTS[p.k].reach + (tech(s, 'reflet') ? 1 : 0) >= e) lock.add(a); }
  }
  return lock;
}
// Outil Croiser : force un croisement avec des éléments, ou dit ce qui manque.
// Forcer une naissance se paie avec les éléments des deux parents.
const forceCost = k => { const n = Math.max(2, Math.min(12, Math.round(PLANTS[k].pol / 12))), c = {}; for (const p of PLANTS[k].from) { const e = elemOf(p); c[e] = (c[e] || 0) + n; } return c; }, costText = c => Object.entries(c).map(([e, n]) => `${n} ${ELEMS[e][0]}`).join(' et ');
function pollinate(s, br, i) {
  const a = s.grid[i]; if (!a) return { why: 'Touche une plante' };
  const c = PAIRS.filter(q => q.includes(i)).map(q => q[0] === i ? q[1] : q[0]).filter(j => s.grid[j]).map(j => ({ j, k: pairKind(s, i, j) })).filter(q => q.k >= 0).map(q => ({ ...q, miss: missing(s, q.k, i, q.j) })).sort((x, y) => x.miss.length - y.miss.length || s.found.includes(x.k) - s.found.includes(y.k));
  if (!c.length) return { why: `${PLANTS[a.k].name} n’a aucune voisine avec qui se croiser` };
  const { j, k, miss } = c[0], who = s.found.includes(k) ? PLANTS[k].name : `${PLANTS[a.k].name} + ${PLANTS[s.grid[j].k].name}`;
  if (miss.length) return { why: `${who}, il manque : ${miss.map(condText).join(', ')}`, j };
  const c0 = forceCost(k), txt = costText(c0); if (!Object.entries(c0).every(([e, n]) => s.el[e] >= n)) return { why: s.found.includes(k) ? `${who} : il faut ${txt}` : `${who} : croisement en cours. Ou ${txt} pour une naissance immédiate`, j };
  for (const e in c0) s.el[e] -= c0[e]; for (const q in br) delete br[q];
  return birth(s, k, i, j);
}

// Peut-elle naître dans les minutes qui viennent, sans attendre un hasard ou une autre ville ?
const soon = (s, k) => PLANTS[k].need.every(c => c[0] === 'city' || c[0] === 'season' ? (c[0] === 'city' && inTown(s, c[1]) || has(s, 'saison')) && EXTRA[c[0]].ok(s, c[1], c[2]) : c[0] === 'wx' ? has(s, 'meteo') : c[0] === 'floor' ? floorCount(s) > c[1] : !['rare', 'bug', 'riddle'].includes(c[0]));
// Croisements déjà posés à l'étage affiché. Comme pour le guide, les plantes sont jugées mûres : seuls comptent le placement et l'étage.
function setHere(s) {
  const out = new Set(), G0 = s.grid; s.grid = G0.map(p => p && { ...p, g: 1, v: 0 });
  try { for (const [x, y] of PAIRS) { if (!s.grid[x] || !s.grid[y]) continue; const k = pairKind(s, x, y); if (k < 0 || out.has(k)) continue; const c = recipe(k).filter(q => FIXED.includes(q[0]) || q[0] === 'floor'); if ([[x, y], [y, x]].some(([i, j]) => c.every(q => condOk(s, q, i, j)))) out.add(k); } }
  finally { s.grid = G0; }
  return out;
}
// Ceux qui ne sont posés qu'ailleurs (espèce -> étage) : on ne les repropose pas ici. S'il est aussi posé ici, on reste :
// sinon deux étages prêts se renverraient la balle sans fin.
function setElsewhere(s) {
  const here = setHere(s), out = new Map();
  for (let f = 0; f < floorCount(s); f++) if (f !== s.fl) for (const k of onFloor(s, f, () => setHere(s))) if (!here.has(k) && !out.has(k)) out.set(k, f);
  return out;
}
// Espèce visée : celle que le joueur suit passe toujours devant, puis celle de la quête, puis la plus accessible.
function aimOf(s, away) { // away : croisements posés ailleurs, à sauter
  if (s.aim >= 0 && !s.found.includes(s.aim)) return s.aim;
  if (s.ord && s.ord.type === 'espece' && !s.ord.need[0].d) return s.ord.need[0].k;
  const all = HYB.filter(k => !s.found.includes(k) && !(away && away.has(k))), left = all.length > 1 ? all.filter(k => k !== s.lache) : all; if (!left.length) return -1; // lache : l'espèce que le joueur vient d'abandonner, on ne la repropose pas
  const can = left.filter(k => PLANTS[k].from.every(p => unlocked(s, p)));
  const pay = k => PLANTS[k].from.every(p => s.grid.some(q => q && q.k === p) || seedCost(s, p) <= s.lm * 6 + 50), town = k => PLANTS[k].need.some(c => c[0] === 'city' && inTown(s, c[1])); // à portée de bourse avant tout
  return can.find(k => town(k) && pay(k)) ?? can.find(k => soon(s, k) && pay(k)) ?? can.find(town) ?? can.find(k => soon(s, k)) ?? can[0] ?? left[0]; // la plante de la ville d'abord : on n'y reviendra pas de sitôt
}
function bestPair(s, k) {
  let best = null;
  for (const [i, j] of PAIRS) if (s.grid[i] && s.grid[j] && pairKind(s, i, j) === k) { const n = missing(s, k, i, j).length; if (!best || n < best.n) best = { i, j, n }; }
  return best;
}
/* ---------- Guide : où poser quoi pour faire naître l'espèce k ---------- */
// Rend { cells: [{ i, k }], spot, clear } : plantes à poser (cases encore fausses), cuve de la naissance, plante à retirer. null si hors de portée.
const GUIDE = []; // dernier plan calculé, par étage
const FIXED = ['light', 'dark', 'near', 'ring', 'place', 'trio', 'free', 'spot', 'mid', 'mirror', 'kinds']; // conditions qui dépendent du placement
function guide(s, k) {
  const P = PLANTS[k]; if (!P || !P.from || !P.from.every(p => unlocked(s, p))) return null;
  const key = [k, s.fl, lvl(s, 'terrasse'), lvl(s, 'nutri'), s.seen, s.tal, s.wx && s.wx.k, s.district, Math.floor(Math.log2(1 + s.lm)), s.grid.map(p => p ? p.k : '').join()].join('|'); const C = GUIDE[s.fl] || (GUIDE[s.fl] = { key: '', v: null }); if (C.key === key) return C.v;
  const G0 = s.grid, need = recipe(k).filter(c => FIXED.includes(c[0])), kOf = i => G0[i] ? G0[i].k : -1; let best = [];
  // essai : la serre telle qu'elle serait, toutes plantes mûres
  const test = (set, i, j, want) => {
    const g = G0.map(p => p && { ...p, g: 1, v: 0 }); let c = 0; for (const [q, w] of set) { if (!isOpen(s, q)) return null; if (kOf(q) === w) continue; if (w < 0) { c += 2; g[q] = null; continue; } c += G0[q] ? 3 : 1; g[q] = { ...sprout(w), g: 1 }; }
    s.floors[s.fl] = g; let r; try { const miss = need.filter(q => !condOk(s, q, i, j)); r = { set, i, j, c, miss, z: c + 5 * miss.length + (growOk(s, i) ? 0 : 2) + (growOk(s, j) ? 0 : 2), lum: Math.min(lightX(s, i), lightX(s, j)) }; if (want) r.free = freeSpot(s, i, j); } finally { s.floors[s.fl] = G0; } return r;
  };
  const near = need.find(c => c[0] === 'near'), trio = need.find(c => c[0] === 'trio'), ring = need.find(c => c[0] === 'ring');
  for (const [x, y] of PAIRS) { if (!isOpen(s, x) || !isOpen(s, y) || !!P.gap !== midOf(x, y) >= 0) continue; for (const [i, j] of [[x, y], [y, x]]) {
    const base = [[i, P.from[0]], [j, P.from[1]]]; let more = [[]];
    if (ring) { const m = ring[1] === P.from[0] ? i : j, o = ortho(m); if (!o) continue; more = [o.filter(q => q !== i && q !== j).map(q => [q, ring[2]])]; }
    else if (near || trio) { const w = (near || trio)[1], l = NEAR[i].concat(near ? NEAR[j] : []).filter(([q, d]) => d === 1 && q !== i && q !== j && isOpen(s, q) && (!trio || touching(q, j))).map(q => q[0]).sort((a, b) => (kOf(b) === w) - (kOf(a) === w) || !!G0[a] - !!G0[b]); more = l.slice(0, 2).map(q => [[q, w]]); }
    for (const e of more) { const r = test([...base, ...e], i, j); if (r) best.push(r); }
  } }
  best.sort((a, b) => a.z - b.z); best = best.slice(0, 10);
  // chaque passe complète les meilleurs plans pour une condition de plus ; -1 : cuve à vider
  const fix = (c, fn) => { const q = need.find(x => x[0] === c); if (q) best = best.map(r => r.miss.some(x => x[0] === c) ? fn(r, q) || r : r).sort((a, b) => a.z - b.z); }, by = q => PLANTS[kOf(q)].cost, all = G0.map((_, q) => q).filter(q => isOpen(s, q));
  const mi = need.find(c => c[0] === 'mirror'); if (mi) { const l = mirrorPlans(s, P.from, mi[1], kOf, all, test); if (l.length) best = l; }
  fix('free', (r, c) => { const m = P.from[0] === (c[2] || 17) ? r.i : r.j, own = new Set(r.set.map(q => q[0])); for (const q of NEAR[m].filter(([q, d]) => d === 1 && G0[q] && !own.has(q)).map(q => q[0]).sort((a, b) => by(a) - by(b))) { r = test([...r.set, [q, -1]], r.i, r.j); if (!r.miss.some(x => x[0] === 'free')) break; } return r; });
  fix('dark', r => { for (let n = 0; n < 8 && r.miss.some(x => x[0] === 'dark'); n++) { const own = new Set(r.set.map(q => q[0])); let top = null, tv = 0; for (const [q, d] of [...NEAR[r.i], ...NEAR[r.j]]) if (G0[q] && !own.has(q)) { const v = PLANTS[kOf(q)].light / d; if (v > tv) { tv = v; top = q; } } if (top === null) break; r = test([...r.set, [top, -1]], r.i, r.j); } return r; });
  fix('kinds', (r, c) => { // espèces manquantes : dans les cuves vides d'abord, puis à la place des doublons
    const own = new Set(r.set.map(q => q[0])), f = test(r.set, r.i, r.j, true).free, now = new Set(all.filter(q => !own.has(q) && G0[q]).map(kOf)); r.set.forEach(q => q[1] >= 0 && now.add(q[1])); const nb = {}; all.forEach(q => { if (G0[q]) nb[kOf(q)] = (nb[kOf(q)] || 0) + 1; });
    const cells = [...all.filter(q => !own.has(q) && !G0[q] && q !== f), ...all.filter(q => !own.has(q) && G0[q] && nb[kOf(q)]-- > 1)], ks = [...BASE.slice(0, s.seen), ...s.found].filter(q => !now.has(q)).sort((a, b) => seedCost(s, a) - seedCost(s, b)), add = []; for (let n = now.size; n < c[1] && cells.length && ks.length; n++) add.push([cells.shift(), ks.shift(), 1]); return test([...r.set, ...add], r.i, r.j); });
  if (need.some(c => c[0] === 'light')) { // trop sombre : on ajoute des plantes lumineuses autour, à portée de bourse
    const max = Math.max(s.lm, ...P.from.map(p => seedCost(s, p))), pay = [...BASE.slice(0, s.seen), ...s.found].filter(q => seedCost(s, q) <= max), lamps = [...new Set([...pay.filter(q => PLANTS[q].light >= .3).sort((a, b) => seedCost(s, a) - seedCost(s, b)).slice(0, 2), ...pay.sort((a, b) => PLANTS[b].light - PLANTS[a].light).slice(0, 2)])], bon = r => !r.miss.some(c => c[0] === 'light'), prix = r => r.set.reduce((n, q) => n + (q[1] >= 0 && kOf(q[0]) !== q[1] ? seedCost(s, q[1]) : 0), 0); // la moins chère qui suffit, sinon la plus lumineuse
    best = best.map(r => { for (let n = 0; n < 5 && r.miss.some(c => c[0] === 'light'); n++) { let top = null; const used = new Set(r.set.map(q => q[0])); for (const [q, d] of [...NEAR[r.i], ...NEAR[r.j]]) if (d === 1 && !used.has(q) && isOpen(s, q) && !G0[q]) { used.add(q); for (const w of lamps) { const t = test([...r.set, [q, w]], r.i, r.j, true); if (t && t.free >= 0 && (!top || bon(t) > bon(top) || bon(t) === bon(top) && (bon(t) ? prix(t) < prix(top) : t.z < top.z - 1e-9 || t.miss.length === top.miss.length && t.lum > top.lum + 1e-9))) top = t; } } if (!top || top.lum <= r.lum + 1e-9) break; r = top; } return r; }).sort((a, b) => a.z - b.z);
  }
  const b = best[0]; let v = null; if (b) {
    const cells = b.set.filter(([q, w]) => w >= 0 && kOf(q) !== w).map(([i, k]) => ({ i, k })), clears = b.set.filter(([q, w]) => w < 0 && G0[q]).map(q => q[0]), t = test(b.set, b.i, b.j, true); v = { k, i: b.i, j: b.j, cells, clears, set: b.set.filter(q => q[1] >= 0), spot: t.free, clear: -1, ok: !t.miss.length, miss: t.miss };
    if (t.free < 0) { const own = new Set(b.set.map(q => q[0])), m = midOf(b.i, b.j), l = (m >= 0 ? [m] : [...NEAR[b.i], ...NEAR[b.j]].filter(([q, d]) => d === 1 && isOpen(s, q)).map(q => q[0])).filter(q => !own.has(q) && G0[q]).sort((x, y) => PLANTS[kOf(x)].cost - PLANTS[kOf(y)].cost); if (l.length) { v.spot = l[0]; clears.push(l[0]); } } if (clears.length) v.clear = clears[0];
  }
  C.key = key; C.v = v; return v;
}
const guideCost = (s, g) => { let c = 0; const n = {}; for (const q of g.cells) { n[q.k] = (n[q.k] || 0) + 1; c += Math.ceil(seedCost(s, q.k) * Math.pow(tal(s, 6) ? 1.1 : BAL.seed, n[q.k] - 1)); } return c; };
// Suit le guide : retire ce qui gêne, puis plante ce qui est payable. Rend le nombre de plantes posées.
function followGuide(s, g) { let n = 0; for (const q of g.clears) if (s.grid[q]) pull(s, q); for (const { i, k } of g.cells) { if (s.lm < seedCost(s, k)) continue; if (s.grid[i]) pull(s, i); if (plant(s, i, k)) n++; } return n; }
// Plans pour une serre en miroir : on pose les parents et leur reflet, puis on rend le reste symétrique.
function mirrorPlans(s, [a, b], min, kOf, all, test) {
  const [o, z] = AREA[lvl(s, 'terrasse')], m = q => q - q % N + o + z - q % N, out = [], cheap = k => seedCost(s, k) <= s.lm * .05;
  for (const [x, y] of PAIRS) { if (!isOpen(s, x) || !isOpen(s, y) || NEAR[x].some(([q, d]) => q === y && d > 1) || m(x) === y) continue; for (const [i, j] of [[x, y], [y, x]]) {
    const T = new Map([[i, a], [m(i), a], [j, b], [m(j), b]]); if (T.get(i) !== a || T.get(j) !== b) continue;
    for (const p of all) { const q = m(p); if (p >= q || T.has(p) || T.has(q)) continue; const A = kOf(p), B = kOf(q); if (A === B) continue; if (A >= 0 && cheap(A)) T.set(q, A); else if (B >= 0 && cheap(B)) T.set(p, B); else { T.set(p, -1); T.set(q, -1); } }
    const at = q => T.has(q) ? T.get(q) : kOf(q), touch = q => NEAR[i].concat(NEAR[j]).some(([e, d]) => d === 1 && e === q), own = new Set([i, j, m(i), m(j)]);
    let hole = all.find(q => at(q) < 0 && touch(q)); if (hole === undefined) { hole = all.find(q => !own.has(q) && touch(q)); if (hole === undefined) continue; T.set(hole, -1); T.set(m(hole), -1); }
    let n = all.filter(q => at(q) >= 0).length; for (const q of all) { if (n >= min) break; if (at(q) >= 0 || q === hole || q === m(hole) || q > m(q)) continue; const w = seedCost(s, a) <= seedCost(s, b) ? a : b; T.set(q, w); T.set(m(q), w); n += q === m(q) ? 1 : 2; }
    const r = test([...T], i, j); if (r && !r.miss.length) out.push(r);
  } }
  return out.sort((p, q) => p.z - q.z).slice(0, 3);
}
/* Marche à suivre complète vers une espèce : quoi faire, dans quel ordre, et où.
   Chaque étape : t (consigne), d (précision), ok, act (ce que fait un appui), cells (cuves concernées). */
function plan(s, k, br = {}) {
  const P = PLANTS[k], out = [], add = (t, ok, d = '', act = null, cells = []) => out.push({ t, ok, d, act, cells }), nm = q => PLANTS[q].name, need = P.need, of = c => need.find(x => x[0] === c), dur = t => t < 60 ? `${Math.ceil(t)} s` : `${Math.floor(t / 60)} min${Math.ceil(t % 60) ? ' ' + Math.ceil(t % 60) + ' s' : ''}`;
  for (const p of P.from) if (!unlocked(s, p)) { if (!isBase(p)) add(`Crée d’abord ${nm(p)}`, false, 'C’est un de ses parents. Touche ici pour la suivre', { aim: p }); else { const n = BASE.indexOf(p) - s.seen; add(`Débloque la graine ${nm(p)}`, false, n ? `Encore ${n} graine${n > 1 ? 's' : ''} à trouver avant elle` : `Produis encore ${fmt(Math.max(1, PLANTS[p].cost * BAL.unlock - s.run))} lumens`); } }
  if (out.length) return { steps: out, g: null };
  const fl = of('floor'), ct = of('city');
  if (ct && !inTown(s, ct[1])) { if (!leftTown(s, ct[1])) { add(`Voyage jusqu’à ${DISTRICTS[townOf(ct[1])].name}`, false, 'Elle ne naît que dans cette ville'); return { steps: out, g: null }; } }
  if (fl && s.fl !== fl[1]) { if (floorCount(s) <= fl[1]) add(`Achète l’étage ${fl[1] === 1 ? 'du 1er' : 'du rez-de-chaussée'}`, false, 'Dans l’Atelier. Elle ne naît que là', { shop: 1 }); else add(fl[1] === 1 ? 'Va au 1er étage' : 'Va au rez-de-chaussée', false, 'Elle ne naît que là. Touche ici pour y aller', { floor: fl[1] }); return { steps: out, g: null }; }
  for (const c of need) if (c[0] === 'gear') { const [u, n] = needLvl(c[1], c[2]), now = lvl(s, u); add(`Monte ${UPGRADES[u].name} au niveau ${n}`, condOk(s, c, 0, 0), `Tu es au niveau ${now}. Touche ici pour ouvrir l’Atelier`, { shop: 1 }); }
  { const c = of('mast'); if (c) for (const p of P.from) { const n = mastNeed(p, c[1] - 1); add(`Récolte ${n} ${nm(p)}`, mastery(s, p) >= c[1], `${Math.min(n, s.xp[p] || 0)} sur ${n}, pour sa maîtrise ${MASTERY[c[1] - 1][0].toLowerCase()}`, { tool: p }); } }
  const g = guide(s, k), at = i => { const [o] = AREA[lvl(s, 'terrasse')]; return `rangée ${(i / N | 0) - o + 1}, cuve ${i % N - o + 1}`; };
  if (!g) { add('Agrandis la serre', false, 'Il n’y a pas la place pour ce croisement', { shop: 1 }); return { steps: out, g }; }
  const red = [...new Set([...g.clears, ...g.cells.filter(q => s.grid[q.i]).map(q => q.i)])]; if (red.length) add(`Arrache ${red.length > 1 ? `ces ${red.length} plantes` : nm(s.grid[red[0]].k)}`, false, red.length > 1 ? 'Celles marquées d’une croix rouge' : `Croix rouge : ${at(red[0])}`, { tool: 'arrache' }, red);
  for (const w of [...new Set([...P.from, ...g.set.filter(q => !q[2]).map(q => q[1])])]) { const l = g.set.filter(q => q[1] === w && !q[2]).map(q => q[0]), left = l.filter(i => !s.grid[i] || s.grid[i].k !== w); if (!l.length) continue; const miss = seedCost(s, w) - s.lm; add(`Plante ${l.length > 1 ? l.length + ' ' : ''}${nm(w)}`, !left.length, left.length ? `${l.length > 1 && left.length < l.length ? `${l.length - left.length} sur ${l.length}. ` : ''}${left.length > 1 ? 'Cuves vertes avec ce numéro' : `Cuve verte : ${at(left[0])}`}${miss > 0 ? `. Il manque ${fmt(Math.ceil(miss))} lumens` : ''}` : '', { tool: w }, left); }
  { const l = g.set.filter(q => q[2]), left = l.filter(q => !s.grid[q[0]] || s.grid[q[0]].k !== q[1]); if (left.length) add(left.length > 1 ? `Ajoute ${left.length} espèces différentes` : `Ajoute ${nm(left[0][1])}`, false, left.length > 1 ? 'Celles dessinées en transparence. Touche une cuve pour planter la bonne' : `Cuve verte : ${at(left[0][0])}`, { tool: null }, left.map(q => q[0])); }
  const placed = !g.cells.length && !g.clears.length, q = placed ? { i: g.i, j: g.j } : null, a = q && s.grid[q.i], b = q && s.grid[q.j], grown = placed && g.set.every(([i]) => s.grid[i] && s.grid[i].g >= 1), ok = c => !!(EXTRA[c[0]] && EXTRA[c[0]].free ? EXTRA[c[0]].ok(s, c[1], c[2]) : c[0] === 'wx' ? wxIs(s, c[1]) : q && condOk(s, c, q.i, q.j));
  for (const c of g.miss) if (c[0] === 'free' || c[0] === 'kinds') add(c[0] === 'free' ? `Garde ${c[1]} cuves vides autour de ${nm(c[2] || 17)}` : `Réunis ${c[1]} espèces dans la serre`, false, 'Il te faut une serre plus grande', { shop: 1 });
  for (const c of need) { const [n, x, y] = c;
    if (n === 'light') { const v = q ? Math.min(lightX(s, q.i), lightX(s, q.j)) : 0; add(`Atteins la lumière ${xs(x)}`, ok(c), !q ? 'Elle monte quand les plantes grandissent' : `Ici ${xs((Math.floor(v * 10) / 10).toFixed(1))}. ${grown ? 'Entoure-les de plantes qui éclairent fort, ou monte Nutriments' : 'Elle monte quand les plantes grandissent'}`); }
    if (n === 'dark') add(`Garde-les dans l’ombre : ${xs(x)} au plus`, ok(c), q ? `Ici ${xs((Math.ceil(Math.max(shadeX(s, q.i), shadeX(s, q.j)) * 10) / 10).toFixed(1))}. Éloigne les plantes lumineuses` : 'Pas de plantes lumineuses autour');
    if (n === 'ripe') add('Laisse mûrir les deux parents', ok(c), a && b ? `${Math.floor(Math.min(a.g, b.g) * 100)} %. Ne les récolte pas` : 'Ne les récolte pas');
    if (n === 'aged') add(`Laisse-les mûrs pendant ${x} s`, ok(c), a && b && a.g >= 1 && b.g >= 1 ? `${Math.floor(Math.min(a.r || 0, b.r || 0))} s sur ${x}. Ne les récolte pas` : 'Ne les récolte pas');
    if (n === 'sync') { let d = 'Ils doivent finir de pousser en même temps'; if (a && b) { const t = [q.i, q.j].map(i => (1 - s.grid[i].g) * PLANTS[s.grid[i].k].time / Math.max(.01, speedAt(s, i))), sl = t[0] > t[1] ? 0 : 1; d = a.g >= 1 && b.g >= 1 ? 'Trop d’écart : récolte les deux, puis recommence' : Math.abs(t[0] - t[1]) <= x ? 'Bon rythme, continue' : `Touche ${nm(P.from[sl])} pour l’accélérer : ${sl === 0 ? 'il lui' : 'il lui'} reste ${dur(t[sl])}, contre ${dur(t[1 - sl])}`; } add(`Fais mûrir les deux à moins de ${x} s d’écart`, ok(c), d); }
    if (n === 'rare') add('Obtiens un parent en variante rare', ok(c), 'Récolte-les en longs circuits : l’un finira par repousser doré, holographique ou noir');
    if (n === 'bug') add('Attends qu’un des parents grésille', ok(c), 'C’est un glitch. Surtout, ne le soigne pas');
    if (n === 'wx') add(`Attends la météo : ${WEATHER[x].name.toLowerCase()}`, ok(c), s.wx ? `En ce moment : ${WEATHER[s.wx.k].name.toLowerCase()}, encore ${dur(s.wx.t)}` : `Prochain changement dans ${dur(Math.max(1, s.wxIn))}, au hasard. Ou fais-la venir avec l’icône de saison en haut`);
    if (n === 'season' || (n === 'city' && !inTown(s, x))) { const e = n === 'season' ? x : y, w = ((e - s.sea.i + 4) % 4); add(`Attends la saison : ${SEASONS[e][0].toLowerCase()}`, ok(c), w ? `Dans ${dur(s.sea.t + (w - 1) * SEASON_T)}, ou tout de suite avec l’icône de saison en haut` : `Encore ${dur(s.sea.t)}`); }
    if (n === 'riddle') add(`Résous l’énigme : « ${RIDDLES[x][0]} »`, ok(c), RIDDLES[x][2], { riddle: x });
  }
  const gr = track(s, k, br).grow; add(gr > 0 ? 'Naissance en cours' : 'Attends la naissance', false, gr > 0 ? `${Math.ceil(BREED * (1 - gr))} s. Ne touche plus aux parents` : `${BREED} s. Laisse la cuve «\u00a0?\u00a0» vide`, null, []); out[out.length - 1].p = gr;
  return { steps: out, g, red };
}
// Liste des étapes vers une espèce, avec l'état en direct.
function track(s, k, br = {}) {
  const P = PLANTS[k], q = bestPair(s, k), out = P.from.map(p => ({ t: unlocked(s, p) ? PLANTS[p].name : `Débloquer ${PLANTS[p].name}`, ok: s.grid.some(o => o && o.k === p), k: p }));
  out.push({ t: P.gap ? 'Séparées par une cuve' : 'Côte à côte', ok: !!q });
  for (const c of recipe(k)) {
    const [n, a, b] = c, X = EXTRA[n]; if (X) { out.push({ ok: q ? !!X.ok(s, a, b, q.i, q.j) : !!X.free && !!X.ok(s, a, b), t: X.s(s, a, b, q) }); continue; }
    const free = n === 'gear' || n === 'wx' || n === 'kinds', ok = n === 'mast' ? P.from.every(p => mastery(s, p) >= a) : q ? condOk(s, c, q.i, q.j) : free && condOk(s, c, 0, 0);
    out.push({ ok, t: n === 'light' ? `Lumière ${xs(a)}${q && !ok ? ` (ici ${xs((Math.floor(Math.min(lightX(s, q.i), lightX(s, q.j)) * 10) / 10).toFixed(1))})` : ''}` : n === 'dark' ? `Lumière ${xs(a)} au plus${q && !ok ? ` (ici ${xs((Math.ceil(Math.max(shadeX(s, q.i), shadeX(s, q.j)) * 10) / 10).toFixed(1))})` : ''}` : n === 'mast' ? `Maîtrise ${MASTERY[a - 1][0].toLowerCase()} : ${P.from.filter(p => mastery(s, p) >= a).length}/2` : n === 'ripe' ? 'Toutes deux mûres' : n === 'gear' ? `${UPGRADES[needLvl(a, b)[0]].name} niv. ${needLvl(a, b)[1]}` : n === 'near' ? `${PLANTS[a].name} à côté` : n === 'wx' ? `Attendre : ${WEATHER[a].name.toLowerCase()}` : n === 'free' ? `${a} cuves vides autour` : n === 'kinds' ? `${a} espèces en serre (${species(s)})` : n === 'mid' ? 'Cuve du milieu vide' : 'Une cuve vide à côté' });
  }
  return { steps: out, done: out.filter(o => o.ok).length, grow: q ? Math.min(1, (br[Math.min(q.i, q.j) + '-' + Math.max(q.i, q.j)] || 0) / BREED) : 0 };
}

/* ---------- Défi du jour : le même toute la journée. Rater un jour ne retire rien. ---------- */
const DAY = {
  recolte: d => `Récolte ${d.n} plantes`, plante: d => `Récolte ${d.n} ${PLANTS[d.k].name}`, circuit: d => `Fais ${d.n} circuits d’au moins ${d.len} plantes`,
  pollen: d => `Gagne ${d.n} éléments`, variante: d => `Récolte ${d.n} variante${d.n > 1 ? 's' : ''} rare${d.n > 1 ? 's' : ''}`, glitch: d => `Soigne ${d.n} glitchs`,
};
function dayHit(s, type, n, k) { const d = s.day; if (d && !d.done && d.type === type && (k === undefined || d.k === k)) d.p = Math.min(d.n, d.p + n); }
function ensureDay(s, key) {
  if (s.day && s.day.d === key) return false;
  let h = 7; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; const f = (n, q) => (h >>> q) % n;
  const types = s.harv < 60 ? ['recolte'] : s.harv < 200 ? ['recolte', 'plante', 'circuit', 'pollen'] : Object.keys(DAY).filter(t => t !== 'glitch' || has(s, 'glitch')), type = types[f(types.length, 3)], can = BASE.slice(0, s.seen).filter(k => seedCost(s, k) <= Math.max(100, s.lm)), pool = can.length ? can : [BASE[0]], k = pool[Math.max(0, pool.length - 1 - f(3, 9))];
  s.day = { d: key, type, k, len: Math.max(3, chainMax(s) - 1), p: 0, done: false, n: { recolte: 150 + f(4, 12) * 50, plante: Math.max(6, Math.round(500 / PLANTS[k].time)), circuit: 8 + f(3, 12) * 2, pollen: 8 + f(3, 12) * 4, variante: 2, glitch: 8 }[type] };
  return true;
}
const dayPrize = s => ({ caps: 1 + Math.min(2, Math.floor(s.streak / 3)), pol: 3 + Math.min(5, s.streak) });
function claimDay(s) { const d = s.day; if (!d || d.done || d.p < d.n) return null; const g = dayPrize(s); d.done = true; s.streak++; s.caps += g.caps; giveEl(s, g.pol); return g; }

/* ---------- Capsules : gagnées en jouant, jamais achetées ---------- */
function openCapsule(s, rnd = Math.random) {
  if (s.caps < 1) return null; s.caps--;
  const left = DECOS.map((_, i) => i).filter(i => !s.deco.includes(i)), odds = [['deco', left.length ? 28 : 0], ['pollen', 26], ['lumens', 22], ['graine', 14], ['frenesie', 6], ['mutante', 4]];
  let x = rnd() * odds.reduce((a, o) => a + o[1], 0), type = 'pollen'; for (const [t, w] of odds) { x -= w; if (x < 0) { type = t; break; } }
  if (type === 'deco') { const k = left[rnd() * left.length | 0]; s.deco.push(k); return { type, k }; }
  if (type === 'pollen') { const n = giveEl(s, 3 + (rnd() * 4 | 0), rnd); return { type, n }; }
  if (type === 'lumens') { const n = Math.ceil(Math.max(100, ratePerSec(s) * BAL.caps, s.lm * BAL.capsLm)); earn(s, n); return { type, n }; }
  if (type === 'graine') { s.lucky += 3; return { type, n: 3 }; }
  if (type === 'frenesie') { s.frenzy = Math.max(s.frenzy, 40); return { type, n: 40 }; }
  s.mut++; return { type, n: 1 };
}
// Toutes les capsules d'un coup. Les floraisons s'ajoutent, pour ne pas en perdre.
function openAll(s, rnd = Math.random) {
  const out = [], fz = s.frenzy; let p; while ((p = openCapsule(s, rnd))) out.push(p);
  const n = out.reduce((a, p) => a + (p.type === 'frenesie' ? p.n : 0), 0); if (n) s.frenzy = fz + n;
  return out;
}

/* ---------- Météo ---------- */
function stepWeather(s, dt, rnd = Math.random) {
  if (s.wx) { s.wx.t -= dt; if (s.wx.t <= 0) { s.wx = null; s.wxIn = 110 + rnd() * 90; return { end: true }; }
    if (s.wx.k === 'orage' && (s.wx.b = (s.wx.b || 0) + dt) > 5) { s.wx.b = 0; const c = s.grid.map((p, i) => p && p.g < 1 && !p.v ? i : -1).filter(i => i >= 0); if (c.length) { const i = c[rnd() * c.length | 0]; s.grid[i].g = 1; return { bolt: i }; } }
    return null; }
  if (s.harv < 80 || !has(s, 'meteo') || (s.wxIn -= dt * (tal(s, 5) ? 2 : 1)) > 0) return null;
  // une quête d'espèce qui dépend de la météo finit toujours par recevoir la bonne
  const w = s.ord && s.ord.type === 'espece' && PLANTS[s.ord.need[0].k].need.find(c => c[0] === 'wx'), all = Object.keys(WEATHER);
  const k = w ? w[1] : all[rnd() * all.length | 0]; s.wx = { k, t: WEATHER[k].time, b: 0 };
  return { start: k };
}

// Le ciel à la demande : on paie avec les éléments courants (les rares sont gardés).
const SKY = { season: 20, wx: 30 };
const skySum = s => s.el.slice(0, 8).reduce((a, n) => a + n, 0);
function skyPay(s, n) { if (skySum(s) < n) return false; while (n-- > 0) { let e = 0; for (let i = 1; i < 8; i++) if (s.el[i] > s.el[e]) e = i; s.el[e]--; } return true; }
function setSeason(s, i) { if (!has(s, 'saison') || i === s.sea.i || !SEASONS[i] || !skyPay(s, SKY.season)) return false; s.sea = { i, t: SEASON_T }; return true; }
function callWx(s, k) { if (!has(s, 'meteo') || s.wx || !WEATHER[k] || !skyPay(s, SKY.wx)) return false; s.wx = { k, t: WEATHER[k].time, b: 0 }; return true; }

/* ---------- Glitchs : bloquent une plante et sautent sur ses voisines de même espèce ---------- */
function stepGlitch(s, dt, rnd = Math.random) {
  let sick = 0;
  const heal = tech(s, 'rotor') && crewOf(s, s.fl) && !s.pause ? 8 : 45, all = s.grid.some(q => q && fxOf(q.k).guardAll), grd = q => q && (q.k === 20 || fxOf(q.k).guard), safe = i => all || around(s, i, grd) > 0 || grd(s.grid[i]);
  for (const p of s.grid) if (p && p.v) { p.v += dt; if (p.v > heal) p.v = 0; else sick++; }
  if (s.harv < 60 || !has(s, 'glitch') || (s.vir -= dt) > 0) return;
  if (!sick) { const c = s.grid.map((p, i) => p && !safe(i) ? i : -1).filter(i => i >= 0); if (c.length > 3) s.grid[c[rnd() * c.length | 0]].v = .1; s.vir = 6; return; }
  s.vir = 5;
  if (sick < 6) for (let i = 0; i < N * N; i++) { const p = s.grid[i]; if (!p || !p.v || p.v < 4) continue; const c = NEAR[i].filter(([j, d]) => d === 1 && s.grid[j] && !s.grid[j].v && s.grid[j].k === p.k && !safe(j)); if (c.length) { s.grid[c[rnd() * c.length | 0][0]].v = .1; return; } }
}
function cure(s, i) {
  const p = s.grid[i]; if (!p || !p.v) return false;
  p.v = 0; p.g = Math.min(1, p.g + .3); addPollen(s, 1); dayHit(s, 'glitch', 1); if (s.ord && s.ord.type === 'glitch' && s.ord.need[0].d < s.ord.need[0].n) s.ord.need[0].d++;
  if (!s.grid.some(q => q && q.v)) s.vir = 50 + Math.random() * 40;
  return true;
}

/* ---------- Commandes ---------- */
const boostK = s => Math.pow(1 + BAL.engrais, lvl(s, 'engrais')) * Math.pow(BAL.seve, lab(s, 'seve'));
const upBase = ([, k0, n0], s) => { const [k, n] = needLvl(k0, n0); return rawUp(UPGRADES[k], n - 1) * priceK(s); };
// Revenu réel par seconde, lissé sur 45 s : c'est lui qui règle les quêtes. Il n'est pas enregistré, et repart de l'estimation.
const INC = new WeakMap();
function trackIncome(s, dt) { const o = INC.get(s); if (!o) return INC.set(s, { v: ratePerSec(s), all: s.all }); o.v += ((s.all - o.all) / dt - o.v) * Math.min(1, dt / 45); o.all = s.all; }
const income = s => Math.max((INC.get(s) || { v: 0 }).v, ratePerSec(s) * .5, .5);
const deuxChiffres = n => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 1)); return Math.max(1, Math.round(n / p) * p); }; // deux chiffres : 47 k plutôt que 46 812
// Une quête se règle toujours sur la partie du moment : ce qu'on gagne (income), ce qu'on peut payer (purse), ce qui pousse déjà.
function newOrder(s, rnd = Math.random) {
  const inc = income(s), purse = Math.max(s.lm, inc * 60), rich = Math.max(inc * 90, s.lm * .02, 40), known = [...BASE.slice(0, s.seen), ...s.found], count = {}, l = []; perFloor(s, () => s.grid.forEach((p, i) => { if (p && growOk(s, i)) { const c = count[p.k] = count[p.k] || { n: 0, t: 0 }; c.n++; c.t += PLANTS[p.k].time / speedAt(s, i); } }));
  const pay = m => Math.ceil(Math.max(20, deuxChiffres(rich * m))), top = Math.max(0, ...Object.keys(count).map(k => PLANTS[k].cost)), quest = (type, need, end, m, pol, more = {}) => l.push([more.w || 1, () => ({ type, need, end, max: end, lm: Math.max(more.min || 0, pay(m)), pol, ...(more.mut ? { mut: more.mut } : {}) })]);
  // récolter ce qui pousse déjà : de quoi tenir une à deux minutes au rythme de la serre
  const grown = Object.keys(count).map(Number).sort((a, b) => PLANTS[b].cost - PLANTS[a].cost).slice(0, 4); if (grown.length) { const ks = grown.sort(() => rnd() - .5).slice(0, 1 + (rnd() * Math.min(2, grown.length) | 0)); quest('recolte', ks.map(k => ({ k, n: Math.max(2, Math.min(16, Math.round(55 * count[k].n / (count[k].t / count[k].n + 5)))), d: 0 })), 210, 1, 3 + ks.length * 2, { w: 1.2 }); }
  quest('gain', [{ n: deuxChiffres(Math.max(30, inc * 110)), d: 0 }], 200, .8, 5);
  // planter la meilleure graine qu'on peut vraiment s'offrir
  { const k = known.filter(k => seedCost(s, k) * 2.3 <= purse && PLANTS[k].cost >= top * .02).sort((a, b) => PLANTS[b].cost - PLANTS[a].cost)[0]; if (k !== undefined && s.grid.some((p, i) => !p && isOpen(s, i))) quest('pose', [{ k, n: 2, d: 0 }], 240, 1, 5, { min: Math.ceil(seedCost(s, k) * 2.5) }); }
  // acheter l'amélioration abordable la plus chère
  { const k = SHOP.filter(k => upCost(s, k) <= purse * 1.2 && upCost(s, k) >= purse * .02).sort((a, b) => upCost(s, b) - upCost(s, a))[0]; if (k) quest('amelio', [{ u: k, n: 1, d: 0 }], 240, 1, 5, { min: Math.ceil(upCost(s, k) * .5), w: .8 }); }
  { const n = s.grid.filter(Boolean).length, len = Math.min(10, Math.max(3, Math.round(Math.min(chainMax(s), n) * .6))); if (n >= len + 1) quest('circuit', [{ len, kinds: Math.min(3, species(s), len - 1), n: 3, d: 0 }], 200, 1.4, 8); }
  if (s.harv > 120 && has(s, 'glitch')) quest('glitch', [{ n: 4, d: 0 }], 240, 1.2, 6, { w: .6 });
  // créer une espèce : seulement si l'on peut payer ses parents et ses équipements maintenant
  const born = HYB.filter(k => !s.found.includes(k) && PLANTS[k].from.every(p => unlocked(s, p) && (count[p] || seedCost(s, p) * 1.3 <= purse)) && soon(s, k) && PLANTS[k].need.every(c => c[0] !== 'mast' && (c[0] !== 'gear' || lvl(s, c[1]) >= c[2] || upBase(c, s) < purse))).slice(0, 3);
  if (born.length) { const k = born[rnd() * born.length | 0]; quest('espece', [{ k, n: 1, d: 0 }], 600, 2.5, 6 + Math.round(PLANTS[k].pol / 4), { w: 1.6, mut: 1 }); }
  const all = l.filter(q => q[1]().type !== s.lastOrd), pool = all.length ? all : l; let x = rnd() * pool.reduce((a, q) => a + q[0], 0); const o = (pool.find(q => (x -= q[0]) < 0) || pool[0])[1](); // jamais deux fois de suite la même sorte
  s.lastOrd = o.type; if (o.type === 'glitch' && !s.grid.some(p => p && p.v)) s.vir = Math.min(s.vir, 8); return o;
}
const orderHit = (s, type, f, n = 1) => { const o = s.ord; if (o && o.type === type) for (const q of o.need) if (f(q)) q.d = Math.min(q.n, q.d + n); };
// Rend 'new', 'done' ou 'late' quand quelque chose change.
// Plus rien ne pousse et pas de quoi planter : on offre la première graine.
function rescue(s) { const c = seedCost(s, 0); if (s.lm >= c || s.floors.some(g => g.some(Boolean))) return false; s.lm = c; return true; }
function stepOrder(s, dt) {
  trackIncome(s, dt);
  if (!s.ord) { if (s.harv < 40 || (s.ordIn -= dt) > 0) return null; s.ord = newOrder(s); return s.ord ? 'new' : null; }
  if (s.ord.need.every(q => q.d >= q.n)) { earn(s, s.ord.lm * (tal(s, 2) ? 2 : 1)); giveEl(s, elPts(s.ord.pol)); s.mut += s.ord.mut || 0; s.caps++; s.ordN++; if (INC.has(s)) INC.get(s).all = s.all; return 'done'; }
  s.ord.end -= dt; return s.ord.end <= 0 ? 'late' : null;
}
function endOrder(s, wait) { s.ord = null; s.ordIn = wait; }

function buyUp(s, k) { const c = upCost(s, k); if (c === Infinity || s.lm < c) return false; s.lm -= c; s.up[k] = lvl(s, k) + 1; orderHit(s, 'amelio', q => q.u === k); return true; }
function buyLab(s, k) { const c = labCost(s, k); if (s.mut < c) return false; s.mut -= c; s.lab[k] = lab(s, k) + 1; return true; }

const mutGain = s => s.run < goalOf(s) ? 0 : 5 + 3 * s.district; // gain fixe : rester après 100 % n'en donne pas plus
const startLm = s => 12 * plantK(s) * Math.pow(BAL.eclair, lab(s, 'eclair'));
function surge(s) {
  const g = mutGain(s); if (!g) return 0;
  s.mut += g; s.district++; s.run = 0; s.up = {}; s.crew = null; s.aimAt = null; s.lead = null; s.floors = Array.from({ length: FLOORS }, emptyGrid); s.fl = 0; s.cli = null; s.cliIn = 45; rollTalents(s); s.frenzy = 0; s.fev = 0; s.pal = 0; s.ch = 0; s.pk = 0; s.wx = null; s.wxIn = 120; s.ord = null; s.ordIn = 60; s.vir = 60; s.lm = startLm(s);
  INC.delete(s); // le revenu de l'ancienne ville ne compte plus
  return g;
}

/* ---------- Combos de drones ---------- */
const cutOf = s => tal(s, 4) ? .75 : BAL.droneCut; // part de la valeur que gardent les drones
const droneLen = s => lvl(s, 'combo') ? Math.min(chainMax(s), 2 + lvl(s, 'combo')) : 0; // jamais plus long que ce que permet la Bobine
// Cherche le circuit qui rapporte le plus parmi les cases ok. Recherche en faisceau : on prolonge en parallèle les
// meilleures chaînes, par les deux bouts, car tout essayer serait bien trop long au-delà de quelques plantes.
// Générateur : une longueur par étape, pour étaler le calcul en jeu.
function* chainSearch(s, ok, max, width = 220) {
  const cells = []; for (let i = 0; i < N * N; i++) if (ok(i)) cells.push(i); if (!cells.length) return null;
  const val = {}, near = {}, kind = i => s.grid[i].k, far = tech(s, 'bobine') ? 2 : 1, full = tech(s, 'prisme'), storm = cells.some(i => reaps(kind(i))), clash = (c, j) => c.includes(j);
  for (let i = 0; i < N * N; i++) if (pickable(s, i)) val[i] = valueAt(s, i);
  for (const i of cells) near[i] = NEAR[i].filter(([j, d]) => d <= far && cells.includes(j)).map(q => q[0]);
  const sum = c => (storm ? chainList(s, c) : c).reduce((a, i) => a + (val[i] || 0), 0), link = (a, b) => (kind(a) === kind(b) ? BAL.same : BAL.diff) * linkOf(kind(b));
  // m : liens seuls ; r : gain total de la chaîne telle quelle
  // v : somme des valeurs, k : cases occupées codées en binaire (36 bits, exact dans un nombre)
  const node = (c, m, v, k) => ({ c, m, v, k, r: (storm ? sum(c) : v) * (1 + m + (c.length > 1 ? endsOf(kind(c[0]), kind(c[c.length - 1])) : 0) + (full && c.length > 3 && new Set(c.map(kind)).size >= 4 ? BAL.prisme : 0)) });
  let front = cells.map(i => node([i], 0, val[i], 2 ** i)), best = null;
  for (let n = 1; ; n++) {
    for (const f of front) if (!best || f.r > best.r) best = f;
    if (n >= max) return best.c;
    const next = new Map(), put = f => { const id = f.k * 1296 + f.c[0] * 36 + f.c[n], o = next.get(id); if (!o || f.r > o.r) next.set(id, f); };
    for (const f of front) { const a = f.c[0], b = f.c[n - 1]; for (const j of near[b]) if (!clash(f.c, j)) put(node([...f.c, j], f.m + link(b, j), f.v + val[j], f.k + 2 ** j)); if (n > 1) for (const j of near[a]) if (!clash(f.c, j)) put(node([j, ...f.c], f.m + link(j, a), f.v + val[j], f.k + 2 ** j)); }
    if (!next.size) return best.c;
    yield; if (!cells.every(i => pickable(s, i))) return null; // la serre a changé entre-temps
    // on garde les meilleures, plus quelques-unes par case d'arrivée pour ne pas toutes finir au même endroit
    const all = [...next.values()].sort((x, y) => y.r - x.r), per = {}; front = [];
    for (const f of all) { const e = f.c[n]; per[e] = (per[e] || 0) + 1; if (front.length < width || per[e] <= 4) front.push(f); }
  }
}
function bestChain(s, ok, max, width) { const g = chainSearch(s, ok, max, width); let r = g.next(); while (!r.done) r = g.next(); return r.value; }
// Temps pendant lequel les drones laissent une plante mûre : davantage pour celles qui prennent de la valeur en attendant.
const restOf = p => fxOf(p.k).aged ? fxOf(p.k).aged[1] : p.k === 16 || p.q ? 25 : PATIENCE;
const droneReady = (s, drones, i) => pickable(s, i) && !(s.fl === 2 && s.cli && s.cli.c.includes(i)) && !s.grid[i].m && s.grid[i].r >= restOf(s.grid[i]) && !(drones.hold && drones.hold.includes(i)) && !(drones.lock && drones.lock.has(i));
function stepSquad(s, drones, dt, onHarvest, onCombo) {
  const sp = droneV(s), max = droneLen(s), taken = new Set(drones.flatMap(d => d.path || []));
  drones.plan = (drones.plan || 0) - dt;
  for (const d of drones) {
    if (d.wait > 0) { d.wait -= dt; continue; }
    if (!d.path) {
      if (drones.job && drones.job.d !== d && drones.includes(drones.job.d)) continue; // un seul calcul à la fois
      if (!drones.job || drones.job.d !== d) { if (drones.plan > 0) continue; drones.plan = .4; }
      const free = i => droneReady(s, drones, i) && !taken.has(i), late = s.grid.some((p, i) => p && free(i) && p.r >= restOf(p) + 8);
      if (!drones.job || drones.job.d !== d) { if (!late && s.grid.filter((p, i) => p && free(i)).length < max) continue; drones.job = { d, g: chainSearch(s, free, max) }; } // de quoi faire un circuit plein, ou une plante qui attend
      const step = drones.job.g.next(); if (!step.done) continue; drones.job = null; drones.plan = .4;
      const c = step.value; if (!c || !c.every(free) || (c.length < max && !late)) continue;
      d.path = c; d.at = 0; c.forEach(i => taken.add(i));
    }
    let left = sp * dt;
    while (left > 0 && d.at < d.path.length) { const i = d.path[d.at], dx = i % N - d.x, dy = ((i / N) | 0) - d.y, L = Math.hypot(dx, dy); if (L <= left) { d.x += dx; d.y += dy; left -= L; d.at++; } else { d.x += dx / L * left; d.y += dy / L * left; left = 0; } }
    if (d.at < d.path.length) continue;
    // le joueur a pu cueillir au milieu : on garde le plus rentable des morceaux encore reliés
    const parts = [[]]; for (const i of d.path) { const p = parts[parts.length - 1]; if (!droneReady(s, drones, i)) { if (p.length) parts.push([]); } else if (p.length && !linkable(s, p[p.length - 1], i)) parts.push([i]); else p.push(i); }
    const c = parts.filter(p => p.length).sort((a, b) => chainValue(s, b) - chainValue(s, a))[0]; d.path = null; d.wait = BAL.droneWait * 1.5; if (!c) continue;
    const m = chainMult(s, c), list = chainList(s, c).filter(i => c.includes(i) || (droneReady(s, drones, i) && !taken.has(i))); let total = 0;
    for (const i of list) { const k = s.grid[i].k, r = harvest(s, i, Math.random, m * cutOf(s) * (tech(s, 'drone') ? 1 + .05 * drones.length : 1)); if (r) { total += r.v; onHarvest(i, r, true, k); } }
    const pol = tech(s, 'combo') && c.length >= 4 ? addPollen(s, Math.floor(c.length / 4)) : 0; if (c.length > 1 && onCombo) onCombo(c, m, total, pol);
  }
}
const PATIENCE = 6; // secondes pendant lesquelles les drones laissent une plante mûre au joueur
// Drones : positions en cases, recréés à chaque chargement.
function stepDrones(s, drones, dt, onHarvest, onCombo) {
  const n = crewOf(s, s.fl);
  if (drones.length > n) drones.job = null;
  while (drones.length < n) drones.push({ x: -.6, y: drones.length * .55, to: -1, wait: 0 });
  drones.length = n;
  if (!n) return;
  if (s.pause) { // en pause : chacun abandonne sa tâche et rentre se poser
    drones.job = null; drones.forEach((d, i) => { d.path = null; d.to = -1; d.wait = 0; const dx = -.6 - d.x, dy = i * .55 - d.y, L = Math.hypot(dx, dy), q = Math.min(1, 2.4 * dt / (L || 1)); d.x += dx * q; d.y += dy * q; });
    return;
  }
  if (droneLen(s)) return stepSquad(s, drones, dt, onHarvest, onCombo);
  const sp = droneV(s);
  for (const d of drones) {
    let left = dt; d.path = null;
    if (d.wait > 0) { d.wait -= left; continue; }
    const ok = i => droneReady(s, drones, i);
    if (d.to < 0 || !ok(d.to)) {
      let best = -1, bv = -1;
      for (let i = 0; i < N * N; i++) if (ok(i) && !drones.some(o => o !== d && o.to === i)) {
        const v = valOf(s, s.grid[i].k) / (.4 + Math.hypot(i % N - d.x, ((i / N) | 0) - d.y) / sp);
        if (v > bv) { bv = v; best = i; }
      }
      d.to = best;
    }
    if (d.to < 0) continue;
    const dx = d.to % N - d.x, dy = ((d.to / N) | 0) - d.y, L = Math.hypot(dx, dy);
    if (L <= sp * left) {
      d.x += dx; d.y += dy;
      const r = harvest(s, d.to, Math.random, cutOf(s) * (tech(s, 'drone') ? 1 + .05 * droneCount(s) : 1)); if (r) onHarvest(d.to, r, true);
      d.to = -1; d.wait = BAL.droneWait;
    } else { d.x += dx / L * sp * left; d.y += dy / L * sp * left; }
  }
}
// Un pas pour tous les étages. squads : une équipe de drones par étage. onFar : récolte sur un étage qu'on ne regarde pas.
function stepAll(s, squads, dt, onHarvest, onCombo, onFar) {
  const here = s.fl;
  perFloor(s, f => { if (f !== here) tend(s, squads[f], dt, (i, r, auto, k) => onFar && onFar(f, k === undefined ? s.grid[i].k : k, r)); });
  step(s, squads[s.fl], dt, onHarvest, onCombo);
}
function step(s, drones, dt, onHarvest, onCombo) {
  tend(s, drones, dt, onHarvest, onCombo);
  stepPerk(s, dt); s.frenzy = Math.max(0, s.frenzy - dt); s.fev = Math.max(0, s.fev - dt * .003);
  while (s.seen < BASE.length && s.run >= PLANTS[BASE[s.seen]].cost * BAL.unlock) s.seen++;
}
// Avantages de ville qui reviennent à intervalle régulier. s.pkEv : ce que l'écran doit montrer.
function stepPerk(s, dt) {
  const t = perk(s, 'umi') ? 45 : perk(s, 'port') ? 150 : 0; if (!t || !s.floors.some(g => g.some(Boolean)) || (s.pk = (s.pk || 0) + dt) < t) return; s.pk = 0;
  if (t === 45) { const z = AREA[lvl(s, 'terrasse')][1]; for (const g of s.floors) g.forEach((p, i) => { if (p && p.g < 1 && (i / N | 0) >= z - 1) p.g = Math.min(1, p.g + .5); }); s.pkEv = { type: 'vague' }; }
  else { const n = Math.ceil(Math.max(20, income(s) * 45)); earn(s, n); s.pkEv = { type: 'cargo', n }; }
}
function tend(s, drones, dt, onHarvest, onCombo) {
  const f = s.frenzy > 0 ? 3 : 1;
  for (let i = 0; i < N * N; i++) { const p = s.grid[i]; if (!p || p.v) continue; if (p.g < 1) p.g = Math.min(1, p.g + dt * f * speedAt(s, i) / PLANTS[p.k].time); else p.r = (p.r || 0) + dt; }
  stepDrones(s, drones, dt, onHarvest, onCombo); machines(s, drones, dt, onHarvest, Math.random, onCombo);
}
/* ---------- Machines ---------- Leur état vit avec l'équipe de l'étage (st), il n'est pas enregistré. */
function chainFrom(s, i, ok, max) {
  const far = tech(s, 'bobine') ? 2 : 1, val = {}, v = j => val[j] ?? (val[j] = valueAt(s, j)); let front = [{ c: [i], v: v(i) }], best = front[0], top = v(i);
  for (let n = 1; n < max; n++) {
    const next = []; for (const f of front) for (const [j, d] of NEAR[f.c[n - 1]]) if (d <= far && !f.c.includes(j) && ok(j)) { const c = [...f.c, j], w = f.v + v(j); next.push({ c, v: w, r: w * chainMult(s, c) }); }
    if (!next.length) break; front = next.sort((a, b) => b.r - a.r).slice(0, 24); if (front[0].r > top) { top = front[0].r; best = front[0]; }
  }
  return best.c;
}
function machines(s, st, dt, onHarvest, rnd = Math.random, onCombo) {
  const [o, z] = AREA[lvl(s, 'terrasse')], here = [...Array(z - o + 1)].map((_, i) => o + i), cells = q => here.map(x => q * N + x); let L;
  if (L = lvl(s, 'arros')) { const j = st.jet = st.jet || { t: 6, q: -1, on: 0 }; j.on = Math.max(0, j.on - dt); if ((j.t -= dt) <= 0) { j.t = 12; const need = q => cells(q).reduce((n, i) => n + (s.grid[i] && s.grid[i].g < 1 ? 1 - s.grid[i].g : 0), 0), q = here.slice().sort((a, b) => need(b) - need(a))[0]; if (need(q) > 0) { const qs = mod(s, 'averse') ? here.slice().sort((a, b) => need(b) - need(a)).slice(0, 2) : [q]; j.q = q; j.qs = qs; j.on = 1.6; for (const i of qs.flatMap(cells)) { const p = s.grid[i]; if (p && p.g < 1 && !p.v && growOk(s, i)) p.g = Math.min(1, p.g + .12 * L); } } } } else st.jet = null;
  if (L = lvl(s, 'ruche')) { st.bee = (st.bee || 0) + dt; if (st.bee > 50 - 10 * L && s.grid.some(Boolean)) { st.bee = 0; giveEl(s, mod(s, 'miel') ? 2 : 1); if (mod(s, 'miel') && rnd() < .16) { const l = s.grid.filter(p => p && rareOf(p.k) > 7); if (l.length) gainEl(s, rareOf(l[rnd() * l.length | 0].k)); } } }
}
// Condensateur : les circuits le chargent, la décharge fait tout mûrir à l'étage affiché.
const charge = (s, n) => { const L = lvl(s, 'foudre'); if (L) s.ch = Math.min(1, (s.ch || 0) + n * (.008 + .004 * L)); };
function discharge(s) { if (!lvl(s, 'foudre') || (s.ch || 0) < 1) return null; s.ch = 0; if (mod(s, 'surcharge')) fever(s); return s.grid.map((p, i) => { if (!p || p.g >= 1 || p.v || !growOk(s, i)) return -1; p.g = 1; return i; }).filter(i => i >= 0); }

// Production théorique par seconde, avec la capacité des drones comme plafond, additionnée sur tous les étages.
const ratePerSec = s => perFloor(s, () => floorRate(s)).reduce((a, b) => a + b, 0);
function floorRate(s) {
  const list = [];
  for (let i = 0; i < N * N; i++) { const p = s.grid[i]; if (p) list.push([valueAt(s, i), 1 / (PLANTS[p.k].time / speedAt(s, i) + PATIENCE)]); }
  list.sort((a, b) => b[0] - a[0]);
  let cap = crewOf(s, s.fl) / (BAL.droneWait + 1.6 / (droneV(s))), r = 0;
  for (const [v, f] of list) { const n = Math.min(cap, f); r += v * n; cap -= n; }
  r *= cutOf(s); const c = droneLen(s); return c > 1 ? r * (1 + .1 * (c - 1)) : r; // combos : estimation prudente
}
function flyPrize(s) { const g = Math.max(25, s.lm * BAL.flyLm, ratePerSec(s) * BAL.fly); earn(s, g); return g; } // luciole dorée
const offlineHours = s => 2 + 2 * lvl(s, 'batterie');
function offline(s, sec) {
  if (sec < 60 || !droneCount(s) || s.pause) return 0;
  const g = ratePerSec(s) * Math.min(sec, offlineHours(s) * 3600) * (tech(s, 'batterie') ? BAL.offTech : BAL.off);
  earn(s, g);
  return g;
}

// De retour après une absence : une plante a muté et attend, mûre.
function surprise(s, rnd = Math.random) {
  const l = []; s.floors.slice(0, floorCount(s)).forEach((g, f) => g.forEach(p => { if (p && !p.q) l.push([p, f]); })); if (!l.length) { s.caps++; return { type: 'capsule' }; }
  const [p, f] = l[rnd() * l.length | 0], x = rnd(); p.q = x < .06 ? 3 : x < .3 ? 2 : 1; p.g = 1; p.r = 0; p.v = 0; return { k: p.k, q: p.q, f };
}

const GOALS5 = [2.5e8, 1.1e10, 1.7e11, 4.3e11, 5.2e11, 2.0e12, 1.8e12, 2.8e12, 1.9e12, 1.5e12, 2.9e12];
// Une sauvegarde lue ailleurs (code collé, autre appareil) est toujours nettoyée.
function cleanState(o) {
  if (!o || typeof o !== 'object' || !Array.isArray(o.floors) && !Array.isArray(o.grid)) return null;
  const s = newState(), num = (x, d) => typeof x === 'number' && isFinite(x) && x >= 0 ? x : d;
  for (const k of ['lm', 'run', 'all', 'mut', 'harv', 'frenzy', 't']) s[k] = num(o[k], s[k]);
  s.t = Math.min(s.t, Date.now());
  s.district = Math.floor(num(o.district, 0)); s.obj = Math.floor(num(o.obj, 0));
  s.seen = Math.max(1, Math.min(BASE.length, Math.floor(num(o.seen, 1)))); s.snd = o.snd !== false; s.mus = o.mus !== false && (o.son === 2 || o.snd !== false); // avant, couper les sons coupait aussi la musique
  s.pause = o.pause === true;
  s.act = num(o.act, 0); // dernier geste du joueur : départage deux appareils
  s.aimAt = Array.isArray(o.aimAt) ? [o.aimAt[0] | 0, Math.max(0, Math.min(FLOORS - 1, o.aimAt[1] | 0))] : null;
  s.crew = Array.isArray(o.crew) ? Array.from({ length: FLOORS }, (_, f) => Math.max(0, Math.min(99, o.crew[f] | 0))) : null;
  if (!(o.v >= 3)) { // des graines se sont intercalées depuis : on retrouve la plus chère déjà débloquée
    const was = BASE.filter(k => k < (o.v === 2 ? 24 : 6)), c = PLANTS[was[Math.min(was.length, s.seen) - 1]].cost; s.seen = BASE.filter(k => PLANTS[k].cost <= c).length; }
  for (const k in PLANTS) { const n = Math.floor(num(o.xp && o.xp[k], 0)), v = o.vars && o.vars[k]; if (n) s.xp[k] = n; if (Array.isArray(v) && v.some(Boolean)) s.vars[k] = [0, 1, 2].map(i => Math.floor(num(v[i], 0))); }
  for (const k of ['caps', 'lucky', 'streak']) s[k] = Math.floor(num(o[k], 0)); if (Array.isArray(o.deco)) s.deco = [...new Set(o.deco)].filter(k => Number.isInteger(k) && !!DECOS[k]);
  const d = o.day; if (d && typeof d.d === 'string' && d.d.length < 12 && Object.hasOwn(DAY, d.type) && PLANTS[d.k]) s.day = { d: d.d, type: d.type, k: d.k, len: num(d.len, 3), n: Math.max(1, num(d.n, 1)), p: num(d.p, 0), done: !!d.done };
  s.film = Number.isInteger(o.film) ? o.film : -1; s.served = Math.floor(num(o.served, 0));
  if (Array.isArray(o.tut)) s.tut = TUTO.map(e => e.id).filter(i => o.tut.includes(i)); s.tutOff = o.tutOff === true;
  if (Array.isArray(o.pats)) s.pats = [...new Set(o.pats)].filter(i => Number.isInteger(i) && !!PATTERNS[i]);
  if (Number.isInteger(o.tal) && TALENTS[o.tal]) s.tal = o.tal; else if (Array.isArray(o.talP) && o.talP.length === 3 && o.talP.every(i => Number.isInteger(i) && TALENTS[i])) s.talP = o.talP.slice(); else if (s.district > 0) rollTalents(s); // partie d'avant les talents
  if (o.sea && [0, 1, 2, 3].includes(o.sea.i)) s.sea = { i: o.sea.i, t: Math.min(SEASON_T, num(o.sea.t, SEASON_T)) }; s.aim = HYB.includes(o.aim) ? o.aim : -1; s.el = s.el.map((_, i) => Math.floor(num(o.el && o.el[i], 0))); s.elS = Math.floor(num(o.elS, 0)) & 4095; if (Array.isArray(o.rec)) s.rec = [...new Set(o.rec)].filter(id => RECIPES.some(q => q.id === id)); s.pot = s.pot.map((_, i) => Math.floor(num(o.pot && o.pot[i], 0)));
  if (o.near && typeof o.near === 'object') for (const q of RECIPES) { const n = o.near[q.id]; if (n && Array.isArray(n.c) && n.c.length === 3 && n.c.every(e => ELEMS[e])) s.near[q.id] = { n: sameEl(q.e, n.c), c: n.c.slice() }; }
  if (o.pol > 0) { const n = Math.min(96, Math.ceil(num(o.pol, 0) / 4)); for (let i = 0; i < n; i++) s.el[i % 8]++; s.elS |= 255; } // l'ancien pollen devient des éléments
   s.best = Math.max(1, Math.floor(num(o.best, 1))); s.ordN = Math.floor(num(o.ordN, 0));
  if (Array.isArray(o.found)) s.found = [...new Set(o.found)].filter(k => Number.isInteger(k) && !!PLANTS[k] && !isBase(k));
  for (const k in UPGRADES) s.up[k] = Math.min(UPGRADES[k].max || 999, Math.floor(num(o.up && o.up[k], 0)));
  for (const k in LAB) s.lab[k] = Math.min(LAB[k].max || 999, Math.floor(num(o.lab && o.lab[k], 0)));
  const src = Array.isArray(o.floors) ? o.floors : [o.grid]; s.floors = s.floors.map((g, f) => g.map((_, i) => { const p = Array.isArray(src[f]) && src[f][i]; return p && PLANTS[p.k] ? { k: p.k, g: Math.min(1, num(p.g, 0)), r: 0, v: 0, s: Math.min(10, num(p.s, 0)), q: [1, 2, 3].includes(p.q) ? p.q : 0, c: num(p.c, 0) } : null; }));
  if (Array.isArray(o.plan)) s.plan = s.plan.map((g, f) => g.map((_, i) => { const k = Array.isArray(o.plan[f]) ? o.plan[f][i] : -1; return Number.isInteger(k) && PLANTS[k] ? k : -1; })); else s.floors.forEach((g, f) => g.forEach((p, i) => { if (p) s.plan[f][i] = p.k; }));
  if (!(o.v >= 4)) { s.neuf = o.harv > 0; // ancienne échelle de prix (x10 d'une graine à l'autre) : l'argent garde son rang, la ville garde sa lumière
    const was = [Math.log(10)]; for (let n = 1; n < 30; n++) was.push(was[n - 1] + Math.log(10 + .1 * (n - 1)));
    const conv = x => { if (x <= 60) return x; const v = Math.log(x); let n = 0; while (n < 28 && v > was[n + 1]) n++; return priceAt(n + (v - was[n]) / (was[n + 1] - was[n])); }, i = [9, 12, 14, 16, 18, 20, 22, 24, 26, 28][Math.min(9, s.district)], goal = Math.exp(was[i]) * Math.pow(30, Math.max(0, s.district - 9));
    s.run = goalOf(s) * Math.min(1, s.run / goal); s.lm = conv(s.lm); s.all = Math.max(s.run, conv(s.all)); for (const g of s.floors) for (const p of g) if (p) p.c = Math.min(PLANTS[p.k].cost, conv(p.c || 0));
  }
  if (o.v === 5) { // les objectifs de la version aux longues pousses sont annulés
    const d = s.district, old = d < GOALS5.length ? GOALS5[d] : GOALS5[GOALS5.length - 1] * Math.pow(2, d - GOALS5.length + 1); s.run = goalOf(s) * Math.min(.999, s.run / old);
  }
  s.pal = Math.min(STEPS, Math.floor(num(o.pal, lit(s) * STEPS + 1e-9))); s.fev = Math.min(1, num(o.fev, 0)); s.fevN = Math.floor(num(o.fevN, 0)); s.vib = o.vib !== false;
  s.fl = Math.min(floorCount(s) - 1, Math.floor(num(o.fl, 0)));
  // machines retirées (chat, robot et ses accessoires) : ce qu'elles ont coûté dans cette ville est rendu
  for (const [k, c] of [['chat', [900, 8e3, 6e4]], ['bras', [4e3, 2e4, 1e5, 5e5, 2.5e6]], ['robot', [2e3, 1.5e4, 1e5]]]) for (let n = 0; n < Math.min(c.length, num(o.up && o.up[k], 0)); n++) s.lm += Math.ceil(ladderAt(c[n]) * priceK(s));
  for (const [id, e] of [['semoir', [3, 1, 6]], ['grelot', [7, 0, 2]]]) if (Array.isArray(o.rec) && o.rec.includes(id)) { for (const [k, n] of Object.entries(needEl(e))) s.el[k] += n; s.elS |= e.reduce((m, k) => m | 1 << k, 0); }
  return s;
}

// Texte de sauvegarde : trois décimales suffisent, et le code reste court.
const packState = s => JSON.stringify(s, (_, v) => typeof v === 'number' && Math.abs(v) < 1e3 && !Number.isInteger(v) ? Math.round(v * 1e3) / 1e3 : v);

const SUF = ['', ' k', ' M', ' Md', ' Bn', ' Bd', ' Tn', ' Td', ' Qa', ' Qd', ' Qi', ' Qn', ' Sx', ' Sd'];
function fmt(n) {
  if (!isFinite(n)) return '–';
  if (n < 1000) return n < 10 && n % 1 > .05 ? n.toFixed(1).replace('.', ',') : String(Math.floor(n));
  let e = Math.min(SUF.length - 1, Math.floor(Math.log10(n) / 3 + 1e-9)); const v = n / Math.pow(1000, e);
  return (v >= 1e4 ? v.toExponential(1) : v >= 100 ? String(Math.floor(v)) : v >= 10 ? (Math.floor(v * 10) / 10).toFixed(1) : (Math.floor(v * 100) / 100).toFixed(2)).replace('.', ',') + SUF[e];
}
