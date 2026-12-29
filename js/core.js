// Règles du jeu, sans aucun affichage.
const newState = () => ({ v: 1, lm: 12, run: 0, all: 0, district: 0, mut: 0, up: {}, lab: {}, grid: Array(N * N).fill(null), harv: 0, obj: 0, seen: 1, frenzy: 0, snd: true, t: Date.now() });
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
const glowOf = p => p.g >= 1 ? 1 : .15 + .45 * p.g;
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
  return (1 + .12 * lvl(s, 'nutri')) * (1 + .25 * lab(s, 'racine')) * (1 + lightAt(s, i) * lightK(s) * (p && p.k === 5 ? 2 : 1));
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
  return PLANTS[p.k].val * Math.pow(1.25, lvl(s, 'engrais')) * Math.pow(1.5, lab(s, 'seve')) * (1 + mixAt(s, i)) * (1 + .25 * fib);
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
  s.lm -= c; s.grid[i] = { k, g: 0, lamp: false };
  return true;
}
function pull(s, i) {
  const p = s.grid[i]; if (!p) return 0;
  s.grid[i] = null;
  const back = Math.floor(seedCost(s, p.k) / 2);
  s.lm += back;
  return back;
}
function harvest(s, i, rnd = Math.random) {
  const p = s.grid[i];
  if (!p || p.g < 1) return null;
  const mut = rnd() < .03 * lab(s, 'mutation'), v = valueAt(s, i) * (mut ? 8 : 1);
  earn(s, v); s.harv++; p.g = 0;
  const arcs = [];
  if (p.k === 3) for (const [j, d] of NEAR[i]) {
    const q = s.grid[j];
    if (d === 1 && q && q.g < 1 && q.k !== 3) { q.g = Math.min(1, q.g + .15); arcs.push(j); }
  }
  return { v, mut, arcs };
}
function boost(s, i) {
  const p = s.grid[i];
  if (!p || p.g >= 1) return false;
  p.g = Math.min(1, p.g + .5 * (1 + lvl(s, 'main')) / PLANTS[p.k].time);
  return true;
}
function buyUp(s, k) { const c = upCost(s, k); if (s.lm < c) return false; s.lm -= c; s.up[k] = lvl(s, k) + 1; return true; }
function buyLab(s, k) { const c = labCost(s, k); if (s.mut < c) return false; s.mut -= c; s.lab[k] = lab(s, k) + 1; return true; }

const mutGain = s => s.run < goalOf(s) ? 0 : Math.floor(3 * Math.pow(s.run / goalOf(s), .4)) + s.district;
const startLm = s => 12 * Math.pow(12, lab(s, 'eclair'));
function surge(s) {
  const g = mutGain(s); if (!g) return 0;
  s.mut += g; s.district++; s.run = 0; s.up = {}; s.grid = Array(N * N).fill(null); s.frenzy = 0; s.lm = startLm(s);
  return g;
}

// Drones : positions en cases, recréés à chaque chargement.
function stepDrones(s, drones, dt, onHarvest) {
  const n = droneCount(s);
  while (drones.length < n) drones.push({ x: -.6, y: drones.length * .9, to: -1, wait: 0 });
  drones.length = n;
  const sp = 2.4 * (1 + .25 * lvl(s, 'rotor'));
  for (const d of drones) {
    let left = dt;
    if (d.wait > 0) { d.wait -= left; continue; }
    const ok = i => { const p = s.grid[i]; return p && p.g >= 1 && !p.lamp; };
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
  for (let i = 0; i < N * N; i++) { const p = s.grid[i]; if (p && p.g < 1) p.g = Math.min(1, p.g + dt * f * speedAt(s, i) / PLANTS[p.k].time); }
  stepDrones(s, drones, dt, onHarvest);
  while (s.seen < PLANTS.length && s.run >= PLANTS[s.seen].cost * .35) s.seen++;
}

// Production théorique par seconde, avec la capacité des drones comme plafond.
function ratePerSec(s) {
  const list = [];
  for (let i = 0; i < N * N; i++) { const p = s.grid[i]; if (p && !p.lamp) list.push([valueAt(s, i), speedAt(s, i) / PLANTS[p.k].time]); }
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
  s.seen = Math.max(1, Math.min(PLANTS.length, Math.floor(num(o.seen, 1)))); s.snd = o.snd !== false;
  for (const k in UPGRADES) s.up[k] = Math.min(UPGRADES[k].max || 999, Math.floor(num(o.up && o.up[k], 0)));
  for (const k in LAB) s.lab[k] = Math.min(LAB[k].max || 999, Math.floor(num(o.lab && o.lab[k], 0)));
  s.grid = s.grid.map((_, i) => { const p = o.grid[i]; return p && PLANTS[p.k] ? { k: p.k, g: Math.min(1, num(p.g, 0)), lamp: !!p.lamp } : null; });
  return s;
}

const SUF = ['', ' k', ' M', ' Md', ' Bn', ' Bd', ' Tn', ' Td', ' Qa', ' Qd', ' Qi'];
function fmt(n) {
  if (!isFinite(n)) return '–';
  if (n < 1000) return n < 10 && n % 1 > .05 ? n.toFixed(1).replace('.', ',') : String(Math.floor(n));
  let e = Math.min(SUF.length - 1, Math.floor(Math.log10(n) / 3 + 1e-9)); const v = n / Math.pow(1000, e);
  return (v >= 1e4 ? v.toExponential(1) : v >= 100 ? String(Math.floor(v)) : v >= 10 ? (Math.floor(v * 10) / 10).toFixed(1) : (Math.floor(v * 100) / 100).toFixed(2)).replace('.', ',') + SUF[e];
}
