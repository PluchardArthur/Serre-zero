// Règles du jeu, sans aucun affichage.
const newState = () => ({ v: 1, lm: 12, run: 0, all: 0, district: 0, mut: 0, up: {}, lab: {}, grid: Array(N * N).fill(null), harv: 0, obj: 0, seen: 1, frenzy: 0, pol: 0, found: [], tried: [], best: 1, ord: null, ordIn: 20, ordN: 0, vir: 50, snd: true, t: Date.now() });
const lvl = (s, k) => s.up[k] || 0, lab = (s, k) => s.lab[k] || 0;
const goalOf = s => 8e6 * Math.pow(60, s.district);
const lit = s => Math.min(1, Math.pow(s.run / goalOf(s), .3));
const droneCount = s => lvl(s, 'drone') + lab(s, 'memoire');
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

// Une jeune pousse éclaire peu, une plante mûre éclaire à fond.
const glowOf = p => p.v ? .06 : p.k === 8 || p.g >= 1 ? 1 : .15 + .45 * p.g;
function lightAt(s, i) {
  let l = 0;
  for (const [j, d] of NEAR[i]) {
    const p = s.grid[j];
    if (p && PLANTS[p.k].reach >= d) l += PLANTS[p.k].light * glowOf(p) / d;
  }
  return l;
}
const lightK = s => (1 + .2 * lvl(s, 'reflet')) * (1 + .25 * lab(s, 'halo'));
function speedAt(s, i) {
  const p = s.grid[i];
  const lone = p && p.k === 7 && !NEAR[i].some(([j, d]) => d === 1 && s.grid[j] && s.grid[j].k === 7) ? 3 : 1; // fil d'aurore isolé
  return lone * (1 + .12 * lvl(s, 'nutri')) * (1 + .25 * lab(s, 'racine')) * (1 + lightAt(s, i) * lightK(s) * (p && p.k === 5 ? 2 : 1));
}
function mixAt(s, i) {
  const k = s.grid[i].k, set = new Set();
  for (const [j, d] of NEAR[i]) if (d === 1 && s.grid[j] && s.grid[j].k !== k) set.add(s.grid[j].k);
  return set.size * (.15 + .05 * lvl(s, 'prisme'));
}
function valueAt(s, i) {
  const p = s.grid[i];
  let fib = 0;
  for (const [j, d] of NEAR[i]) if (d === 1 && s.grid[j] && s.grid[j].k === 2) fib++;
  let base = PLANTS[p.k].val;
  if (p.k === 9) base *= 1 + .2 * (s.grid.filter(q => q && q.k === 9).length - 1);
  if (p.k === 10) for (const [j, d] of NEAR[i]) if (d === 1 && s.grid[j] && s.grid[j].k !== 10) base = Math.max(base, PLANTS[s.grid[j].k].val);
  if (p.k === 13) base *= 1 + .25 * species(s);
  return base * Math.pow(1.25, lvl(s, 'engrais')) * Math.pow(1.5, lab(s, 'seve')) * (1 + mixAt(s, i)) * (1 + .25 * fib);
}

const seedCost = (s, k) => Math.ceil(PLANTS[k].cost * Math.pow(1.13, s.grid.filter(p => p && p.k === k).length));
function upCost(s, k) {
  const u = UPGRADES[k], n = lvl(s, k);
  if (u.max && n >= u.max) return Infinity;
  return u.costs ? u.costs[n] : Math.ceil(u.base * Math.pow(u.mul, n));
}
const labCost = (s, k) => LAB[k].max && lab(s, k) >= LAB[k].max ? Infinity : 1 + lab(s, k);

function earn(s, n) { s.lm += n; s.run += n; s.all += n; }
function plant(s, i, k) {
  const c = seedCost(s, k);
  if (s.grid[i] || !isOpen(s, i) || s.lm < c) return false;
  s.lm -= c; s.grid[i] = { k, g: 0, lamp: false, r: 0, v: 0 };
  return true;
}
function pull(s, i) {
  const p = s.grid[i]; if (!p) return 0;
  s.grid[i] = null;
  const back = Math.floor(seedCost(s, p.k) / 2);
  s.lm += back;
  return back;
}
function harvest(s, i, rnd = Math.random, mult = 1) {
  const p = s.grid[i];
  if (!p || p.g < 1 || p.v) return null;
  const mut = rnd() < .03 * lab(s, 'mutation'), v = valueAt(s, i) * (mut ? 8 : 1) * mult;
  earn(s, v); s.harv++; p.g = 0; p.r = 0; if (s.ord) for (const q of s.ord.need) if (q.k === p.k && q.d < q.n) q.d++;
  const arcs = [];
  if (p.k === 3) for (const [j, d] of NEAR[i]) {
    const q = s.grid[j];
    if (d === 1 && q && q.g < 1 && q.k !== 3) { q.g = Math.min(1, q.g + .15); arcs.push(j); }
  }
  return { v, mut, arcs };
}
function boost(s, i) {
  const p = s.grid[i];
  if (!p || p.g >= 1 || p.v) return false;
  p.g = Math.min(1, p.g + .5 * (1 + lvl(s, 'main')) / PLANTS[p.k].time);
  return true;
}

/* ---------- Circuits : récolter d'un geste une chaîne de plantes mûres voisines ---------- */
const chainMax = s => 4 + lvl(s, 'bobine');
const pickable = (s, i) => { const p = s.grid[i]; return !!p && p.g >= 1 && !p.lamp && !p.v; };
const touching = (i, j) => NEAR[i].some(([a, d]) => a === j && d === 1);
function chainMult(s, c) {
  let m = 1;
  for (let i = 1; i < c.length; i++) { const a = s.grid[c[i - 1]].k, b = s.grid[c[i]].k; m += (a === b ? .05 : .2) * (b === 6 ? 2 : 1); }
  return m + (c.length > 1 && s.grid[c[0]].k === 6 ? .2 : 0);
}
function harvestChain(s, chain, rnd = Math.random) {
  const m = chainMult(s, chain), kinds = new Set(chain.map(i => s.grid[i].k)), list = [...chain];
  for (const i of chain) if (s.grid[i].k === 11) for (const [j, d] of NEAR[i]) if (d === 1 && pickable(s, j) && !list.includes(j)) list.push(j);
  let pol = chain.length < 3 ? 0 : Math.max(1, Math.floor(chain.length / 4)) + (kinds.size >= 4 ? 1 : 0);
  const res = list.map(i => { if (s.grid[i].k === 12) pol++; const r = harvest(s, i, rnd, m); return r && { i, r }; }).filter(Boolean);
  s.pol += pol; s.best = Math.max(s.best, chain.length);
  return { m, pol, res, total: res.reduce((a, q) => a + q.r.v, 0) };
}

/* ---------- Croisements ---------- */
const hybridOf = (a, b) => PLANTS.findIndex(P => P.from && P.from.includes(a) && P.from.includes(b));
function cross(s, i, j) {
  const a = s.grid[i], b = s.grid[j];
  if (!a || !b || !touching(i, j)) return { why: 'Choisis deux plantes côte à côte' };
  if (a.v || b.v || a.g < 1 || b.g < 1) return { why: 'Les deux plantes doivent être mûres' };
  if (a.k >= NB || b.k >= NB) return { why: 'Un hybride ne se croise plus' };
  if (a.k === b.k) return { why: 'Il faut deux espèces différentes' };
  const k = hybridOf(a.k, b.k), key = Math.min(a.k, b.k) + '-' + Math.max(a.k, b.k);
  if (k < 0) { if (!s.tried.includes(key)) s.tried.push(key); return { why: `${PLANTS[a.k].name} et ${PLANTS[b.k].name} ne se croisent pas` }; }
  if (s.pol < PLANTS[k].pol) return { why: `Ces deux-là peuvent se croiser ! Il faut ${PLANTS[k].pol} pollens` };
  s.pol -= PLANTS[k].pol; const fresh = !s.found.includes(k); if (fresh) s.found.push(k);
  a.g = 0; a.r = 0; s.grid[j] = { k, g: 0, lamp: false, r: 0, v: 0 };
  return { k, fresh };
}

/* ---------- Glitchs : bloquent une plante et sautent sur ses voisines de même espèce ---------- */
function stepGlitch(s, dt, rnd = Math.random) {
  let sick = 0;
  for (const p of s.grid) if (p && p.v) { p.v += dt; if (p.v > 45) p.v = 0; else sick++; }
  if (s.harv < 60 || (s.vir -= dt) > 0) return;
  if (!sick) { const c = s.grid.map((p, i) => p ? i : -1).filter(i => i >= 0); if (c.length > 3) s.grid[c[rnd() * c.length | 0]].v = .1; s.vir = 6; return; }
  s.vir = 5;
  if (sick < 6) for (let i = 0; i < N * N; i++) { const p = s.grid[i]; if (!p || !p.v || p.v < 4) continue; const c = NEAR[i].filter(([j, d]) => d === 1 && s.grid[j] && !s.grid[j].v && s.grid[j].k === p.k); if (c.length) { s.grid[c[rnd() * c.length | 0][0]].v = .1; return; } }
}
function cure(s, i) {
  const p = s.grid[i]; if (!p || !p.v) return false;
  p.v = 0; p.g = Math.min(1, p.g + .3); s.pol++;
  if (!s.grid.some(q => q && q.v)) s.vir = 50 + Math.random() * 40;
  return true;
}

/* ---------- Commandes ---------- */
const boostK = s => Math.pow(1.25, lvl(s, 'engrais')) * Math.pow(1.5, lab(s, 'seve'));
function newOrder(s, rnd = Math.random) {
  const pool = [...Array(s.seen).keys(), ...s.found].filter(k => seedCost(s, k) < s.lm * 4 + 200 || s.grid.some(p => p && p.k === k));
  if (!pool.length) return null;
  const need = [], c = [...pool].sort((a, b) => PLANTS[b].cost - PLANTS[a].cost).slice(0, 5); let T = 0, val = 0;
  for (let n = Math.min(c.length, rnd() < .55 ? 2 : rnd() < .5 ? 1 : 3); n > 0; n--) { const k = c.splice(rnd() * c.length | 0, 1)[0], q = Math.max(2, Math.min(14, Math.round(240 / PLANTS[k].time * (.7 + rnd() * .6)))); need.push({ k, n: q, d: 0 }); T = Math.max(T, PLANTS[k].time); val += PLANTS[k].val * q; }
  const end = Math.round(160 + T * 1.8);
  return { need, end, max: end, lm: Math.ceil(val * 3 * boostK(s)), pol: 3 + need.length * 2 };
}
// Rend 'new', 'done' ou 'late' quand quelque chose change.
function stepOrder(s, dt) {
  if (!s.ord) { if (s.harv < 40 || (s.ordIn -= dt) > 0) return null; s.ord = newOrder(s); return s.ord ? 'new' : null; }
  if (s.ord.need.every(q => q.d >= q.n)) { earn(s, s.ord.lm); s.pol += s.ord.pol; s.ordN++; return 'done'; }
  s.ord.end -= dt; return s.ord.end <= 0 ? 'late' : null;
}
function endOrder(s, wait) { s.ord = null; s.ordIn = wait; }

function buyUp(s, k) { const c = upCost(s, k); if (s.lm < c) return false; s.lm -= c; s.up[k] = lvl(s, k) + 1; return true; }
function buyLab(s, k) { const c = labCost(s, k); if (s.mut < c) return false; s.mut -= c; s.lab[k] = lab(s, k) + 1; return true; }

const mutGain = s => s.run < goalOf(s) ? 0 : Math.floor(3 * Math.pow(s.run / goalOf(s), .4)) + s.district;
const startLm = s => 12 * Math.pow(12, lab(s, 'eclair'));
function surge(s) {
  const g = mutGain(s); if (!g) return 0;
  s.mut += g; s.district++; s.run = 0; s.up = {}; s.grid = Array(N * N).fill(null); s.frenzy = 0; s.ord = null; s.ordIn = 60; s.vir = 60; s.lm = startLm(s);
  return g;
}

const PATIENCE = 6; // secondes pendant lesquelles les drones laissent une plante mûre au joueur
// Drones : positions en cases, recréés à chaque chargement.
function stepDrones(s, drones, dt, onHarvest) {
  const n = droneCount(s);
  while (drones.length < n) drones.push({ x: -.6, y: drones.length * .9, to: -1, wait: 0 });
  drones.length = n;
  const sp = 2.4 * (1 + .25 * lvl(s, 'rotor'));
  for (const d of drones) {
    let left = dt;
    if (d.wait > 0) { d.wait -= left; continue; }
    const ok = i => { return pickable(s, i) && s.grid[i].r >= PATIENCE && !(drones.hold && drones.hold.includes(i)); };
    if (d.to < 0 || !ok(d.to)) {
      let best = -1, bv = -1;
      for (let i = 0; i < N * N; i++) if (ok(i) && !drones.some(o => o !== d && o.to === i)) {
        const v = PLANTS[s.grid[i].k].val / (.4 + Math.hypot(i % N - d.x, ((i / N) | 0) - d.y) / sp);
        if (v > bv) { bv = v; best = i; }
      }
      d.to = best;
    }
    if (d.to < 0) continue;
    const dx = d.to % N - d.x, dy = ((d.to / N) | 0) - d.y, L = Math.hypot(dx, dy);
    if (L <= sp * left) {
      d.x += dx; d.y += dy;
      const r = harvest(s, d.to); if (r) onHarvest(d.to, r, true);
      d.to = -1; d.wait = .35;
    } else { d.x += dx / L * sp * left; d.y += dy / L * sp * left; }
  }
}
function step(s, drones, dt, onHarvest) {
  const f = s.frenzy > 0 ? 3 : 1;
  s.frenzy = Math.max(0, s.frenzy - dt);
  for (let i = 0; i < N * N; i++) { const p = s.grid[i]; if (!p || p.v) continue; if (p.g < 1) p.g = Math.min(1, p.g + dt * f * speedAt(s, i) / PLANTS[p.k].time); else p.r = (p.r || 0) + dt; }
  stepDrones(s, drones, dt, onHarvest);
  while (s.seen < NB && s.run >= PLANTS[s.seen].cost * .35) s.seen++;
}

// Production théorique par seconde, avec la capacité des drones comme plafond.
function ratePerSec(s) {
  const list = [];
  for (let i = 0; i < N * N; i++) { const p = s.grid[i]; if (p && !p.lamp) list.push([valueAt(s, i), 1 / (PLANTS[p.k].time / speedAt(s, i) + PATIENCE)]); }
  list.sort((a, b) => b[0] - a[0]);
  let cap = droneCount(s) / (.35 + 1.6 / (2.4 * (1 + .25 * lvl(s, 'rotor')))), r = 0;
  for (const [v, f] of list) { const n = Math.min(cap, f); r += v * n; cap -= n; }
  return r;
}
const offlineHours = s => 2 + 2 * lvl(s, 'batterie');
function offline(s, sec) {
  if (sec < 60 || !droneCount(s)) return 0;
  const g = ratePerSec(s) * Math.min(sec, offlineHours(s) * 3600) * .5;
  earn(s, g);
  return g;
}

// Une sauvegarde lue ailleurs (code collé, autre appareil) est toujours nettoyée.
function cleanState(o) {
  if (!o || typeof o !== 'object' || !Array.isArray(o.grid)) return null;
  const s = newState(), num = (x, d) => typeof x === 'number' && isFinite(x) && x >= 0 ? x : d;
  for (const k of ['lm', 'run', 'all', 'mut', 'harv', 'frenzy', 't']) s[k] = num(o[k], s[k]);
  s.t = Math.min(s.t, Date.now());
  s.district = Math.floor(num(o.district, 0)); s.obj = Math.floor(num(o.obj, 0));
  s.seen = Math.max(1, Math.min(NB, Math.floor(num(o.seen, 1)))); s.snd = o.snd !== false;
  s.pol = Math.floor(num(o.pol, 0)); s.best = Math.max(1, Math.floor(num(o.best, 1))); s.ordN = Math.floor(num(o.ordN, 0));
  if (Array.isArray(o.found)) s.found = [...new Set(o.found)].filter(k => Number.isInteger(k) && k >= NB && k < PLANTS.length);
  if (Array.isArray(o.tried)) s.tried = o.tried.filter(q => /^[0-5]-[0-5]$/.test(q)).slice(0, 15);
  for (const k in UPGRADES) s.up[k] = Math.min(UPGRADES[k].max || 999, Math.floor(num(o.up && o.up[k], 0)));
  for (const k in LAB) s.lab[k] = Math.min(LAB[k].max || 999, Math.floor(num(o.lab && o.lab[k], 0)));
  s.grid = s.grid.map((_, i) => { const p = o.grid[i]; return p && PLANTS[p.k] ? { k: p.k, g: Math.min(1, num(p.g, 0)), lamp: !!p.lamp, r: 0, v: 0 } : null; });
  return s;
}

const SUF = ['', ' k', ' M', ' Md', ' Bn', ' Bd', ' Tn', ' Td', ' Qa', ' Qd', ' Qi'];
function fmt(n) {
  if (!isFinite(n)) return '–';
  if (n < 1000) return n < 10 && n % 1 > .05 ? n.toFixed(1).replace('.', ',') : String(Math.floor(n));
  let e = Math.min(SUF.length - 1, Math.floor(Math.log10(n) / 3 + 1e-9)); const v = n / Math.pow(1000, e);
  return (v >= 1e4 ? v.toExponential(1) : v >= 100 ? String(Math.floor(v)) : v >= 10 ? (Math.floor(v * 10) / 10).toFixed(1) : (Math.floor(v * 100) / 100).toFixed(2)).replace('.', ',') + SUF[e];
}
