const $ = id => document.getElementById(id), KEY = 'serre-zero';
let S, drones = [], tool = 0, goalT = 0, warn = null, hist = [], flyIn = 45, surging = false, cloud = null, loadedAt = 0, wiped = false;

/* ---------- Sauvegarde ---------- */
function load() { try { const o = cleanState(JSON.parse(localStorage.getItem(KEY))); if (o) { loadedAt = o.t; return o; } } catch (e) { } return newState(); }
function save(far) {
  if (!S || surging) return;
  S.t = Date.now(); const j = JSON.stringify(S);
  try { localStorage.setItem(KEY, j); } catch (e) { }
  if (far && cloud && !cloud.busy) { cloud.busy = true; cloud.ref.set({ j, t: S.t }).catch(() => { }).finally(() => { cloud.busy = false; }); }
}
// Copie privée liée au compte, pour retrouver sa serre sur un autre appareil. Absente hors de claude.ai.
async function linkCloud() {
  try {
    if (!window.claude || !claude.use) return;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const ref = db.doc(`data/users/${id}/save`), snap = await ref.get();
    if (snap.metadata && snap.metadata.fromCache) return;
    if (snap.exists && !wiped) { const d = snap.data(), o = cleanState(JSON.parse(d.j)); if (o && o.t > loadedAt + 2000) { S = o; drones = []; Snd.on = S.snd; back((Date.now() - o.t) / 1000); refresh(true); } }
    cloud = { ref, busy: false }; save(true);
  } catch (e) { }
}
function back(sec) {
  const g = offline(S, sec); if (g < 1) return;
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60);
  dialog('Bon retour', `<p>En ${h ? h + ' h ' : ''}${m} min, tes drones ont récolté <strong>${fmt(g)} lumens</strong>.</p><p>Hors ligne, ils tournent à mi-régime pendant ${offlineHours(S)} h au plus.</p><div class="row"><button class="go" data-close>Reprendre</button></div>`);
}

/* ---------- Boîtes de dialogue ---------- */
function dialog(title, html) { const d = $('dlg'); d.innerHTML = `<h2>${title}</h2>${html}`; d.querySelectorAll('[data-close]').forEach(b => b.onclick = () => d.close()); if (!d.open) d.showModal(); return d; }
function settings() {
  const d = dialog('Réglages', `<p>La partie s’enregistre toute seule. Copie ce code pour la garder ailleurs, ou colles-en un pour la reprendre.</p>
    <textarea id="code" aria-label="Code de sauvegarde" spellcheck="false"></textarea>
    <div class="row"><button id="cCopy">Copier</button><button id="cLoad">Charger ce code</button></div><p id="cMsg" role="status" style="min-height:1.4em;margin-top:8px"></p>
    <div class="row"><button class="go" data-close>Fermer</button><button class="bad" id="cReset">Tout effacer</button></div>`);
  const say = t => { d.querySelector('#cMsg').textContent = t; }, code = d.querySelector('#code'); code.value = btoa(JSON.stringify(S));
  d.querySelector('#cCopy').onclick = () => { navigator.clipboard.writeText(code.value).then(() => say('Code copié.'), () => { code.select(); say('Copie refusée : sélectionne le code et copie-le à la main.'); }); };
  d.querySelector('#cLoad').onclick = () => { let o = null; try { o = cleanState(JSON.parse(atob(code.value.trim()))); } catch (e) { } if (!o) return say('Ce code n’est pas lisible.'); o.t = Date.now(); S = o; drones = []; save(true); refresh(true); d.close(); };
  let sure = false; d.querySelector('#cReset').onclick = e => { if (!sure) { sure = true; e.target.textContent = 'Oui, effacer ma partie'; return; } wiped = true; S = newState(); drones = []; tool = 0; save(true); refresh(true); d.close(); };
}

/* ---------- Dock ---------- */
const TOOLS = { lampe: ['Lampe', '#fff4c9', 'Les drones la laissent mûre'], arrache: ['Arracher', '#ff7a9a', 'Rend la moitié du prix'] };
const ui = { seeds: [], ups: {}, labs: {} };
function build() {
  const G = $('graines');
  PLANTS.forEach((P, k) => {
    const b = document.createElement('button'); b.className = 'seed'; b.style.setProperty('--c', P.col); b.innerHTML = '<canvas width="30" height="33"></canvas><span></span><small></small>';
    const c = b.firstChild.getContext('2d'), s = SPR[k][STAGES - 1][2]; c.drawImage(s.A, 0, -7);
    b.onclick = () => { if (S.seen <= k) { tell(`Se débloque à ${fmt(P.cost * .35)} lumens produits dans ce quartier`); return; } pick(k); tell(`${P.name} : ${P.info.toLowerCase()} · ${fmt(P.val)} lm toutes les ${P.time} s`); };
    G.append(b); ui.seeds.push(b);
  });
  for (const t in TOOLS) { const b = document.createElement('button'); b.className = 'seed'; b.dataset.tool = t; b.style.setProperty('--c', TOOLS[t][1]); b.innerHTML = `${icon(t)}<span>${TOOLS[t][0]}</span><small>outil</small>`; b.onclick = () => { pick(t); tell(t === 'lampe' ? 'Touche une plante : elle restera mûre et éclairera à fond' : 'Touche une plante pour la retirer. Tu récupères la moitié de son prix'); }; G.append(b); }
  const row = (box, k, o, fn) => { const b = document.createElement('button'); b.className = 'up'; b.innerHTML = `${icon(k)}<strong>${o.name}<i></i></strong><small>${o.info}</small><em></em>`; b.onclick = fn; box.append(b); return b; };
  for (const k in UPGRADES) ui.ups[k] = row($('atelier'), k, UPGRADES[k], () => { if (buyUp(S, k)) { Snd.buy(); refresh(true); save(); } else Snd.no(); });
  const L = $('labo'); L.innerHTML = '<div class="surge"><p id="sTxt"></p><button class="big" id="sGo"></button></div><p class="mut" id="mTxt"></p>';
  $('sGo').onclick = askSurge;
  for (const k in LAB) ui.labs[k] = row(L, k, LAB[k], () => { if (buyLab(S, k)) { Snd.buy(); refresh(true); save(true); } else Snd.no(); });
  document.querySelectorAll('nav button').forEach(b => b.onclick = () => { document.querySelectorAll('nav button').forEach(o => { o.setAttribute('aria-pressed', o === b); $(o.dataset.tab).hidden = o !== b; }); refresh(true); });
  $('bSnd').onclick = () => { S.snd = Snd.on = !Snd.on; Snd.wake(); Snd.tick(); refresh(true); }; $('bSet').onclick = settings; $('bSet').innerHTML = icon('reglage');
}
function pick(t) { tool = t; Snd.tick(); refresh(true); }
const set = (el, t) => { if (el.textContent !== t) el.textContent = t; };
function refresh() {
  set($('lm'), fmt(S.lm));
  const r = hist.length > 1 ? (S.all - hist[0][1]) / Math.max(1, (performance.now() - hist[0][0]) / 1000) : 0;
  set($('rate'), r > .05 ? '+' + fmt(r) + '/s' : '');
  const L = lit(S); set($('dist'), DISTRICTS[S.district % DISTRICTS.length].name + (S.district >= DISTRICTS.length ? ' ' + (1 + S.district / DISTRICTS.length | 0) : '')); set($('pct'), Math.floor(L * 100) + ' % éclairé'); $('bar').style.width = L * 100 + '%';
  ui.seeds.forEach((b, k) => {
    const lock = S.seen <= k, c = seedCost(S, k); b.classList.toggle('lock', lock); b.classList.toggle('poor', c > S.lm); b.setAttribute('aria-pressed', tool === k);
    set(b.children[1], lock ? 'Inconnue' : PLANTS[k].name); set(b.children[2], lock ? 'dès ' + fmt(PLANTS[k].cost * .35) : fmt(c));
  });
  document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', tool === b.dataset.tool));
  let any = false, anyL = false;
  for (const k in ui.ups) { const b = ui.ups[k], c = upCost(S, k), n = lvl(S, k); b.disabled = c > S.lm; any = any || c <= S.lm; set(b.querySelector('i'), n ? 'niv. ' + n : ''); set(b.querySelector('em'), c === Infinity ? 'Max' : fmt(c)); }
  for (const k in ui.labs) { const b = ui.labs[k], c = labCost(S, k), n = lab(S, k); b.disabled = c > S.mut; anyL = anyL || c <= S.mut; set(b.querySelector('i'), n ? 'niv. ' + n : ''); set(b.querySelector('em'), c === Infinity ? 'Max' : c + (c > 1 ? ' graines' : ' graine')); }
  const g = mutGain(S), D = document.querySelectorAll('nav .dot'); D[0].hidden = !any; D[1].hidden = !(g || anyL);
  $('sGo').disabled = !g; set($('sGo'), g ? `Surcharge : +${g} graines` : 'Surcharge verrouillée');
  set($('sTxt'), g ? 'Le quartier est rallumé. Fais tout disjoncter et recommence plus loin, plus fort.' : `Produis ${fmt(goalOf(S))} lumens dans ce quartier pour tout faire disjoncter et gagner des graines mutantes. Tu en es à ${fmt(S.run)}.`);
  set($('mTxt'), `Graines mutantes : ${S.mut}. Leurs bonus restent pour toujours.`);
  const sk = Snd.on ? 'son' : 'muet'; if ($('bSnd').dataset.k !== sk) { $('bSnd').dataset.k = sk; $('bSnd').innerHTML = icon(sk); }
  const m = $('msg'); if (warn && performance.now() < warn.t) { set(m, warn.s); m.className = warn.c; } else { set(m, S.obj < GOALS.length ? GOALS[S.obj].t : ''); m.className = 'goal'; }
}
function tell(s, c = '', ms = 3200) { warn = { s, c, t: performance.now() + ms }; refresh(); }
function goals() {
  if (S.obj >= GOALS.length || !GOALS[S.obj].ok(S)) return;
  const g = GOALS[S.obj++]; if (g.r) { S.lm += g.r; tell(`Objectif atteint : +${fmt(g.r)} lumens`, 'goal', 2200); Snd.gold(); }
}

/* ---------- Surcharge ---------- */
function askSurge() {
  const n = mutGain(S); if (!n) return;
  const d = dialog('Surcharge', `<p>Tu gagnes <strong>${n} graines mutantes</strong> et tu pars pour « ${DISTRICTS[(S.district + 1) % DISTRICTS.length].name} ».</p><p>Lumens, plantes et améliorations de l’Atelier repartent de zéro. Le Labo reste.</p><div class="row"><button class="go" id="yes">Tout faire disjoncter</button><button data-close>Pas encore</button></div>`);
  d.querySelector('#yes').onclick = () => { d.close(); surging = true; surgeT = 0; Snd.surge(); };
}
let surgeT = 0;
function playSurge(dt) { // montée douce, noir, puis le nouveau quartier apparaît
  const a = surgeT; surgeT += dt;
  if (surgeT < 2.4) R.flash = Math.pow(surgeT / 2.4, 3);
  else if (a < 2.4) { R.flash = 0; R.dark = 1; surge(S); drones = []; tool = 0; hist = []; surging = false; save(true); surging = true; document.querySelector('[data-tab=labo]').click(); }
  else { R.dark = Math.max(0, 1 - (surgeT - 3) / 1.8); if (surgeT > 4.8) { surging = false; R.dark = 0; tell(`Nouveau quartier : ${DISTRICTS[S.district % DISTRICTS.length].name}. Dépense tes graines mutantes au Labo`, 'goal', 6000); } }
}

/* ---------- Gestes sur la serre ---------- */
function onHarvest(i, r, auto) {
  const k = S.grid[i].k, col = r.mut ? '#ffffff' : PLANTS[k].col;
  floatText(i, '+' + fmt(r.v).replace(' ', '') + (r.mut ? ' x8' : ''), col); burst(i, col, r.mut ? 26 : auto ? 6 : 12); wave(i, col); r.arcs.forEach(j => arc(i, j)); Snd.pluck(k, auto);
}
let drag = -1;
function touch(i, first) {
  if (i < 0 || surging) return;
  if (!isOpen(S, i)) { if (first) tell('Case fermée : agrandis la terrasse dans l’Atelier'); return; }
  const p = S.grid[i];
  if (tool === 'arrache') { if (p) { const b = pull(S, i); floatText(i, '+' + fmt(b).replace(' ', ''), '#ff9fce'); burst(i, '#ff7a9a', 8); Snd.tone(300, .15, .06, 'triangle', 120); } return; }
  if (tool === 'lampe') { if (p) { p.lamp = !p.lamp; Snd.tone(p.lamp ? 700 : 400, .15, .05, 'sine'); if (first) info(i); } else if (first) tell('Touche une plante pour en faire une lampe'); return; }
  if (!p) {
    if (plant(S, i, tool)) { Snd.plant(); wave(i, PLANTS[tool].col); burst(i, PLANTS[tool].col, 5); }
    else if (first) { tell(`Il manque ${fmt(Math.ceil(seedCost(S, tool) - S.lm))} lumens pour ${PLANTS[tool].name}`, 'warn', 1800); Snd.no(); }
  } else if (p.g >= 1) { if (p.lamp) { if (first) info(i); return; } onHarvest(i, harvest(S, i), false); }
  else if (first) { boost(S, i); burst(i, PLANTS[p.k].col, 3); Snd.tick(); info(i); }
  goals();
}
function info(i) {
  const p = S.grid[i], P = PLANTS[p.k], m = mixAt(S, i); R.info = i; R.infoT = 2.5;
  tell(`${P.name}${p.lamp ? ' (lampe)' : ''} : ${fmt(valueAt(S, i))} lm toutes les ${(P.time / speedAt(S, i)).toFixed(1).replace('.', ',')} s · lumière x${(speedAt(S, i) / (1 + .12 * lvl(S, 'nutri')) / (1 + .25 * lab(S, 'racine'))).toFixed(1).replace('.', ',')}${m ? ` · mélange +${Math.round(m * 100)} %` : ''}`, '', 3000);
}
function catchFly() {
  R.fly = null; Snd.gold();
  if (Math.random() < .5) { S.frenzy = 15; tell('Frénésie : tout pousse trois fois plus vite pendant 15 s', 'goal'); }
  else { const g = Math.max(25, S.lm * .1, ratePerSec(S) * 60); earn(S, g); tell(`Luciole dorée : +${fmt(g)} lumens`, 'goal'); }
}
function bind() {
  const v = $('view'), pos = e => { const b = v.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, low = p => p.map(a => a * R.dpr / R.sc);
  v.addEventListener('pointerdown', e => { Snd.wake(); const p = pos(e), q = low(p); R.ptr = q; try { v.setPointerCapture(e.pointerId); } catch (x) { } if (R.fly && Math.hypot(q[0] - R.fly.x, q[1] - R.fly.y) < 14) return catchFly(); drag = cellAt(...p); touch(drag, true); refresh(); });
  v.addEventListener('pointermove', e => { const p = pos(e); R.ptr = low(p); if (!e.buttons) return; const i = cellAt(...p); if (i !== drag) { drag = i; touch(i, false); } });
  const end = e => { if (e.type !== 'pointerup' || e.pointerType !== 'mouse') R.ptr = null; drag = -1; };
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) v.addEventListener(t, end);
  addEventListener('keydown', e => { if ($('dlg').open || e.ctrlKey || e.metaKey) return; const n = +e.key; if (n >= 1 && n <= 6 && S.seen >= n) pick(n - 1); else if (e.key === 'l') pick('lampe'); else if (e.key === 'x') pick('arrache'); });
  addEventListener('visibilitychange', () => { if (document.hidden) save(true); }); addEventListener('pagehide', () => save(true));
}

/* ---------- Boucle ---------- */
let last = 0, acc = 0, uiT = 0, saveT = 0, farT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const gap = (now - last) / 1000; if (gap < .03) return; last = now;
  if (gap > 60) back(gap);
  acc += Math.min(gap, 60);
  while (acc >= .1) { acc -= .1; if (!surging) step(S, drones, .1, onHarvest); }
  const dt = Math.min(gap, .1);
  if (surging) playSurge(dt);
  if (R.fly) { R.fly.t += dt; R.fly.x += dt * R.fly.v; R.fly.y = R.fly.y0 + Math.sin(R.fly.t * 1.6) * 14; if (R.fly.x < -20 || R.fly.x > R.W + 20) R.fly = null; }
  else if (S.harv > 15 && (flyIn -= dt) < 0) { flyIn = (60 + Math.random() * 60) / (1 + .3 * lvl(S, 'luciole')); const l = Math.random() < .5; R.fly = { x: l ? -10 : R.W + 10, y: 0, y0: R.gy + 10 + Math.random() * 60, v: (l ? 1 : -1) * (R.W / 11), t: 0 }; }
  draw(S, drones, dt);
  if ((uiT += gap) > .2) { uiT = 0; goals(); hist.push([now, S.all]); while (hist.length > 60) hist.shift(); refresh(); }
  if ((saveT += gap) > 10) { saveT = 0; save(); } if ((farT += gap) > 60) { farT = 0; save(true); }
}
S = load(); Snd.on = S.snd; build(); bind(); initView($('view')); refresh();
if (loadedAt) back((Date.now() - loadedAt) / 1000);
last = performance.now(); requestAnimationFrame(frame); linkCloud();
