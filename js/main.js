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
// Sauvegarde par code. Sur le site : code court, gardé par le serveur. Ailleurs : code long qui contient toute la partie.
const CODE = KEY + '-code', SITE = 'serre-zero.pages.dev', online = location.hostname === SITE || location.hostname.endsWith('.' + SITE);
const mem = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } return null; };
const pretty = c => c.slice(0, 4) + '-' + c.slice(4), longCode = () => btoa(JSON.stringify(S));
async function api(opt, qs = '') { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); try { const r = await fetch('/api/save' + qs, { ...opt, signal: c.signal }); return { ok: r.ok, status: r.status, ...await r.json() }; } finally { clearTimeout(t); } }
function savePanel() {
  const d = dialog('Sauvegarde', `<p>Ta partie s’enregistre toute seule sur cet appareil. ${online ? 'Crée un code pour la mettre à l’abri et la reprendre ailleurs.' : `Ce code contient toute ta partie. Colle-le ici ou sur ${SITE} pour la reprendre.`}</p>
    ${online ? '<output id="cBig"></output><div class="row"><button class="go" id="cSave"></button><button id="cCopy">Copier le code</button></div>' : '<textarea id="cLong" readonly aria-label="Ton code de sauvegarde"></textarea><div class="row"><button class="go" id="cCopy">Copier le code</button></div>'}
    <p id="cMsg" role="status"></p>
    <label for="cIn">Reprendre une partie avec un code</label><div class="row in"><input id="cIn" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${online ? 'K7PM-3XQD' : 'Colle ton code'}"><button id="cLoad">Reprendre</button></div>
    <div class="row end"><button data-close>Fermer</button><button class="bad" id="cReset">Tout effacer</button></div>`);
  const $$ = q => d.querySelector(q), say = (t, bad) => { $$('#cMsg').textContent = t; $$('#cMsg').className = bad ? 'bad' : ''; };
  const show = () => { if (!online) { $$('#cLong').value = longCode(); return; } const c = mem(CODE); $$('#cBig').textContent = c ? pretty(c) : ''; $$('#cBig').hidden = $$('#cCopy').hidden = !c; $$('#cSave').textContent = c ? 'Enregistrer maintenant' : 'Créer mon code'; };
  show();
  if (online) {
    if (mem(CODE + '-t')) say('Dernier enregistrement : ' + new Date(+mem(CODE + '-t')).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }));
    $$('#cSave').onclick = async e => {
      const b = e.target; b.disabled = true; say('Enregistrement…'); save();
      try {
        const old = mem(CODE), r = await api({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: old, data: JSON.stringify(S) }) });
        if (!r.ok) throw r; mem(CODE, r.code); mem(CODE + '-t', String(r.t)); show(); Snd.buy();
        say(old === r.code ? 'Partie enregistrée. Ton code reste le même.' : 'Partie enregistrée. Note bien ce code : c’est la seule clé de ta partie.');
      } catch (x) { say('L’enregistrement a échoué. Vérifie ta connexion et réessaie.', true); }
      b.disabled = false;
    };
  }
  $$('#cCopy').onclick = () => { const c = online ? pretty(mem(CODE)) : longCode(); if (!online) $$('#cLong').value = c; navigator.clipboard.writeText(c).then(() => say('Code copié.'), () => { if (!online) $$('#cLong').select(); say('Copie refusée par le navigateur : sélectionne le code et copie-le à la main.', true); }); };
  let ready = null; const load = $$('#cLoad'), inp = $$('#cIn');
  inp.oninput = () => { ready = null; load.textContent = 'Reprendre'; };
  inp.onkeydown = e => { if (e.key === 'Enter') load.click(); };
  load.onclick = async () => {
    if (ready) { S = ready.s; S.t = Date.now(); drones = []; hist = []; tool = 0; stepLit = -1; Snd.on = S.snd; if (ready.code) { mem(CODE, ready.code); mem(CODE + '-t', String(ready.t)); } save(true); refresh(); d.close(); tell('Partie reprise', 'goal'); if (ready.away) back(ready.away); return; }
    const raw = inp.value.trim(), short = raw.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!raw) return inp.focus();
    let s = null, code = null, t = 0;
    if (short.length === 8 && raw.length < 14) {
      if (!online) return say(`Les codes courts marchent sur ${SITE}.`, true);
      load.disabled = true; say('Recherche…');
      try { const r = await api({}, '?code=' + short); if (r.ok) { s = cleanState(JSON.parse(r.data)); code = r.code; t = r.t; } else if (r.status !== 404 && r.status !== 400) throw r; } catch (x) { load.disabled = false; return say('Impossible de joindre le serveur. Réessaie dans un instant.', true); }
      load.disabled = false;
      if (!s) return say('Aucune partie avec ce code. Vérifie les lettres.', true);
    } else { try { s = cleanState(JSON.parse(atob(raw.replace(/\s/g, '')))); } catch (e) { } if (!s) return say('Ce code n’est pas lisible.', true); }
    ready = { s, code, t, away: (Date.now() - s.t) / 1000 }; load.textContent = 'Oui, remplacer';
    say(`Partie trouvée : ${DISTRICTS[s.district % DISTRICTS.length].name}, ${fmt(s.lm)} lumens. Elle remplacera celle en cours.`);
  };
  let sure = false; $$('#cReset').onclick = e => { if (!sure) { sure = true; e.target.textContent = 'Oui, effacer ma partie'; return; } wiped = true; S = newState(); drones = []; hist = []; tool = 0; mem(CODE, null); mem(CODE + '-t', null); save(true); refresh(); d.close(); };
}

/* ---------- Dock ---------- */
const TOOLS = { lampe: ['Lampe', '#fff4c9', 'Les drones la laissent mûre'], arrache: ['Arracher', '#ff7a9a', 'Rend la moitié du prix'] };
const ui = { seeds: [], ups: {}, labs: {} };
function build() {
  const G = $('strip');
  PLANTS.forEach((P, k) => {
    const b = document.createElement('button'); b.className = 'seed'; b.style.setProperty('--c', P.col); b.innerHTML = '<canvas width="30" height="33"></canvas><span></span><small></small>';
    const c = b.firstChild.getContext('2d'), s = SPR[k][STAGES - 1][2]; c.drawImage(s.A, 0, -7);
    b.onclick = () => { if (S.seen <= k) { tell(`Se débloque à ${fmt(P.cost * .35)} lumens produits dans ce quartier`); return; } pick(k); tell(`${P.name} : ${P.info.toLowerCase()} · ${fmt(P.val)} lm toutes les ${P.time} s`); };
    G.append(b); ui.seeds.push(b);
  });
  for (const t in TOOLS) { const b = document.createElement('button'); b.className = 'tool'; b.dataset.tool = t; b.style.setProperty('--c', TOOLS[t][1]); b.innerHTML = `${icon(t)}<span>${TOOLS[t][0]}</span>`; b.onclick = () => { pick(t); tell(t === 'lampe' ? 'Touche une plante : elle restera mûre et éclairera à fond' : 'Touche une plante pour la retirer. Tu récupères la moitié de son prix'); }; $('tools').append(b); }
  const row = (box, k, o, fn) => { const b = document.createElement('button'); b.className = 'up'; b.innerHTML = `${icon(k)}<strong>${o.name}<i></i></strong><small>${o.info}</small><em></em>`; b.onclick = fn; box.append(b); return b; };
  for (const k in UPGRADES) ui.ups[k] = row($('atelier'), k, UPGRADES[k], () => { if (buyUp(S, k)) { Snd.buy(); refresh(true); save(); } else Snd.no(); });
  const L = $('labo'); L.innerHTML = '<div class="surge"><p id="sTxt"></p><button class="big" id="sGo"></button></div><p class="mut" id="mTxt"></p>';
  $('sGo').onclick = askSurge;
  for (const k in LAB) ui.labs[k] = row(L, k, LAB[k], () => { if (buyLab(S, k)) { Snd.buy(); refresh(true); save(true); } else Snd.no(); });
  document.querySelectorAll('.menu').forEach(b => b.onclick = () => openPanel(panel === b.dataset.tab ? null : b.dataset.tab));
  document.querySelectorAll('nav [data-tab]').forEach(b => b.onclick = () => openPanel(b.dataset.tab));
  $('bClose').innerHTML = icon('arrache'); $('bClose').onclick = () => openPanel(null);
  if (document.fullscreenEnabled) { const f = $('bFull'); f.hidden = false; f.innerHTML = icon('plein'); f.onclick = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (matchMedia('(pointer:coarse)').matches && screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } } catch (e) { } }; }
  $('bSnd').onclick = () => { S.snd = Snd.on = !Snd.on; Snd.wake(); Snd.tick(); refresh(true); }; $('bSet').onclick = savePanel; $('bSet').innerHTML = icon('disque');
}
let panel = null;
function openPanel(k) {
  panel = k; $('panel').hidden = !k; Snd.tick();
  document.querySelectorAll('.menu').forEach(b => b.setAttribute('aria-expanded', b.dataset.tab === k));
  if (k) document.querySelectorAll('nav [data-tab]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.tab === k); $(b.dataset.tab).hidden = b.dataset.tab !== k; });
  refresh();
}
function pick(t) { tool = t; Snd.tick(); refresh(true); }
const set = (el, t) => { if (el.textContent !== t) el.textContent = t; };
function refresh() {
  set($('lm'), fmt(S.lm));
  const r = hist.length > 1 ? (S.all - hist[0][1]) / Math.max(1, (performance.now() - hist[0][0]) / 1000) : 0;
  set($('rate'), r > .05 ? '+' + fmt(r) + '/s' : '');
  const L = lit(S); set($('dist'), DISTRICTS[S.district % DISTRICTS.length].name + (S.district >= DISTRICTS.length ? ' ' + (1 + S.district / DISTRICTS.length | 0) : '')); set($('pct'), Math.floor(L * 100) + ' %'); $('bar').style.width = L * 100 + '%';
  ui.seeds.forEach((b, k) => {
    const lock = S.seen <= k, c = seedCost(S, k); b.classList.toggle('lock', lock); b.classList.toggle('poor', c > S.lm); b.setAttribute('aria-pressed', tool === k);
    set(b.children[1], lock ? 'Inconnue' : PLANTS[k].name); set(b.children[2], fmt(lock ? PLANTS[k].cost * .35 : c));
  });
  document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', tool === b.dataset.tool));
  if (ui.seen !== undefined && S.seen > ui.seen) { const b = ui.seeds[S.seen - 1]; $('strip').scrollTo({ left: b.offsetLeft - $('strip').clientWidth + b.offsetWidth + 8, behavior: calm ? 'auto' : 'smooth' }); } ui.seen = S.seen;
  let any = false, anyL = false;
  for (const k in ui.ups) { const b = ui.ups[k], c = upCost(S, k), n = lvl(S, k); b.disabled = c > S.lm; any = any || c <= S.lm; set(b.querySelector('i'), n ? 'niv. ' + n : ''); set(b.querySelector('em'), c === Infinity ? 'Max' : fmt(c)); }
  for (const k in ui.labs) { const b = ui.labs[k], c = labCost(S, k), n = lab(S, k); b.disabled = c > S.mut; anyL = anyL || c <= S.mut; set(b.querySelector('i'), n ? 'niv. ' + n : ''); set(b.querySelector('em'), c === Infinity ? 'Max' : c + (c > 1 ? ' graines' : ' graine')); }
  const g = mutGain(S), dots = (k, on) => document.querySelectorAll(`[data-tab=${k}] .dot`).forEach(d => { d.hidden = !on; }); dots('atelier', any); dots('labo', g || anyL);
  $('sGo').disabled = !g; set($('sGo'), g ? `Surcharge : +${g} graines` : 'Surcharge verrouillée');
  set($('sTxt'), g ? 'Le quartier est rallumé. Fais tout disjoncter et recommence plus loin, plus fort.' : `Produis ${fmt(goalOf(S))} lumens dans ce quartier pour tout faire disjoncter et gagner des graines mutantes. Tu en es à ${fmt(S.run)}.`);
  set($('mTxt'), `Graines mutantes : ${S.mut}. Leurs bonus restent pour toujours.`);
  const sk = Snd.on ? 'son' : 'muet'; if ($('bSnd').dataset.k !== sk) { $('bSnd').dataset.k = sk; $('bSnd').innerHTML = icon(sk); }
  const m = $('msg'); if (warn && performance.now() < warn.t) { set(m, warn.s); m.className = warn.c; } else { set(m, S.obj < GOALS.length ? GOALS[S.obj].t : ''); m.className = 'goal'; }
}
function tell(s, c = '', ms = 3200) { warn = { s, c, t: performance.now() + ms }; refresh(); }
// Tous les 10 %, le quartier reprend du courant d'un coup.
let stepLit = -1;
function district() {
  const n = Math.floor(lit(S) * 10 + 1e-9); if (stepLit < 0 || n < stepLit) stepLit = n;
  if (n > stepLit) { stepLit = n; R.pulse = 1; Snd.gold(); if (!warn || performance.now() > warn.t) tell(n === 10 ? 'Tout le quartier est rallumé' : `Le courant revient : ${n * 10} % du quartier éclairé`, 'goal', 2600); }
}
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
  else if (a < 2.4) { R.flash = 0; R.dark = 1; surge(S); drones = []; tool = 0; hist = []; surging = false; save(true); surging = true; openPanel('labo'); stepLit = 0; }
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
  if (!isOpen(S, i)) return;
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
  addEventListener('keydown', e => { if ($('dlg').open || e.ctrlKey || e.metaKey) return; const n = +e.key; if (n >= 1 && n <= 6 && S.seen >= n) pick(n - 1); else if (e.key === 'l') pick('lampe'); else if (e.key === 'x') pick('arrache'); else if (e.key === 'Escape') openPanel(null); });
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
  else if (S.harv > 15 && (flyIn -= dt) < 0) { flyIn = (60 + Math.random() * 60) / (1 + .3 * lvl(S, 'luciole')); const l = Math.random() < .5; R.fly = { x: l ? -10 : R.W + 10, y: 0, y0: R.by + 6 + Math.random() * 45, v: (l ? 1 : -1) * (R.W / 11), t: 0 }; }
  draw(S, drones, dt);
  if ((uiT += gap) > .2) { uiT = 0; goals(); district(); hist.push([now, S.all]); while (hist.length > 60) hist.shift(); refresh(); }
  if ((saveT += gap) > 10) { saveT = 0; save(); } if ((farT += gap) > 60) { farT = 0; save(true); }
}
S = load(); Snd.on = S.snd; build(); bind(); initView($('view')); refresh();
if (loadedAt) back((Date.now() - loadedAt) / 1000);
if (matchMedia('(orientation:portrait) and (pointer:coarse)').matches) tell('Tourne ton téléphone : le jeu est pensé pour le paysage', 'goal', 4500);
last = performance.now(); requestAnimationFrame(frame); linkCloud();
