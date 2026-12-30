const $ = id => document.getElementById(id), KEY = 'serre-zero';
let S, squads = [[], [], []], births = [{}, {}, {}], drones = squads[0], tool = 0, goalT = 0, warn = null, hist = [], flyIn = 45, cloud = null, loadedAt = 0, wiped = false;

/* ---------- Étages : une équipe de drones et des croisements par étage ---------- */
const FNAME = ['Toit', '1er', 'RdC'], FTEXT = ['Le toit', '1er étage, la salle des eaux : tout pousse 15 % plus vite', 'Rez-de-chaussée, la boutique de fleurs : les récoltes valent 20 % de plus'];
function crews(fresh) { if (fresh) { ui.seen = undefined; squads = [[], [], []]; births = [{}, {}, {}]; } drones = squads[S.fl]; BR = births[S.fl]; }
function lift(f) { // l'ascenseur : l'ancienne vue s'en va pendant que la nouvelle arrive
  if (f >= floorCount(S)) { if (f > floorCount(S)) return tell(`Achète d’abord le 1er étage`, '', 2500); openPanel('atelier'); const b = ui.ups.etage; b.scrollIntoView({ block: 'center' }); b.classList.add('neuf'); setTimeout(() => b.classList.remove('neuf'), 3000); return; }
  if (R.move || f === S.fl) return; const dir = Math.sign(f - S.fl), next = S.fl + dir; startMove(S.fl); goFloor(S, next); tuto('ascenseur'); // un étage à la fois
  chain = null; full = false; drones.hold = null; hideCombo(); mark = -1; drag = -1; R.info = -1; R.parts = []; R.floats = []; R.arcs = []; R.waves = []; WX.bolt = null; crews(); drones.lock = breedLock(S, BR);
  Snd.tone(dir > 0 ? 420 : 210, .4, .05, 'triangle', dir > 0 ? 210 : 420); draw(S, drones, 0); refresh(); save(); tell(FTEXT[next], 'goal', 2600);
  if (next !== f) { const go = () => R.move ? requestAnimationFrame(go) : lift(f); go(); }
}
function drawFloors() {
  const box = $('floors'), n = floorCount(S), on = n > 1 || S.run > rawUp(UPGRADES.etage, 0) * .1 * priceK(S) || S.district > 0; box.hidden = !on; if (!on) return;
  if (!box.children.length) FNAME.forEach((t, f) => { const b = document.createElement('button'); b.innerHTML = `<span>${t}</span><small></small><i hidden></i>`; b.onclick = () => lift(f); box.append(b); });
  [...box.children].forEach((b, f) => { const own = f < n; b.hidden = f > n; b.classList.toggle('lock', !own); b.setAttribute('aria-pressed', f === S.fl); b.setAttribute('aria-label', FTEXT[f] + (own ? '' : ', à acheter')); set(b.children[1], own ? '' : fmt(rawUp(UPGRADES.etage, f - 1) * priceK(S))); b.classList.toggle('can', !own && upCost(S, 'etage') <= S.lm);
    const cl = f === 2 && !!S.cli && S.fl !== 2; b.classList.toggle('client', cl); b.children[2].hidden = !cl && (!own || f === S.fl || !S.floors[f].some(p => p && p.g >= 1 && p.r > PATIENCE + 6)); }); // pastille : des plantes mûres attendent là-bas
}

/* ---------- Sauvegarde ---------- */
function load() { try { const o = cleanState(JSON.parse(localStorage.getItem(KEY))); if (o) { loadedAt = o.t; return o; } } catch (e) { } return newState(); }
function save(far) {
  if (!S) return;
  S.t = Date.now(); const j = packState(S);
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
    if (snap.exists && !wiped) { const d = snap.data(), o = cleanState(JSON.parse(d.j)); if (o && o.t > loadedAt + 2000) { S = o; crews(true); sound(); back((Date.now() - o.t) / 1000); refresh(true); } }
    cloud = { ref, busy: false }; save(true);
  } catch (e) { }
}
function back(sec) {
  const g = offline(S, sec); if (g < 1) return;
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60);
  dialog('Bon retour', `<p>En ${h ? h + ' h ' : ''}${m} min, tes drones ont récolté <strong>${fmt(g)} lumens</strong>.</p><p>Hors ligne, ils tournent au ralenti pendant ${offlineHours(S)} h au plus.</p><div class="row"><button class="go" data-close>Reprendre</button></div>`);
}

const sound = () => { Snd.on = S.snd; Mus.set(S.mus); if (S.mus) { Snd.wake(); if (Snd.c) Mus.start(Snd.c); } };

/* ---------- Boîtes de dialogue ---------- */
function dialog(title, html) { const d = $('dlg'); d.innerHTML = `<h2>${title}</h2>${html}`; d.querySelectorAll('[data-close]').forEach(b => b.onclick = () => d.close()); if (!d.open) d.showModal(); return d; }
// Sauvegarde par code. Sur le site : code court, gardé par le serveur. Ailleurs : code long qui contient toute la partie.
const CODE = KEY + '-code', SITE = 'serre-zero.pages.dev', online = location.hostname === SITE || location.hostname.endsWith('.' + SITE);
const mem = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } return null; };
const pretty = c => c.slice(0, 4) + '-' + c.slice(4), longCode = () => btoa(packState(S));
async function api(opt, qs = '') { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); try { const r = await fetch('/api/save' + qs, { ...opt, signal: c.signal }); return { ok: r.ok, status: r.status, ...await r.json() }; } finally { clearTimeout(t); } }
function savePanel() {
  tuto('code');
  const sw = [['mus', 'Musique', 'note'], ['snd', 'Effets sonores', 'son'], ['tut', 'Tutoriel', 'livre']], isOn = k => k === 'tut' ? !S.tutOff : S[k];
  const d = dialog('Paramètres', `<div class="sw">${sw.map(([k, n, ic]) => `<button role="switch" data-sw="${k}" aria-checked="${isOn(k)}">${icon(ic)}<span>${n}</span><i></i></button>`).join('')}</div><h3>Sauvegarde</h3><p>Ta partie s’enregistre toute seule sur cet appareil. ${online ? 'Crée un code pour la mettre à l’abri et la reprendre ailleurs.' : `Ce code contient toute ta partie. Colle-le ici ou sur ${SITE} pour la reprendre.`}</p>
    ${online ? '<output id="cBig"></output><div class="row"><button class="go" id="cSave"></button><button id="cCopy">Copier le code</button></div>' : '<textarea id="cLong" readonly aria-label="Ton code de sauvegarde"></textarea><div class="row"><button class="go" id="cCopy">Copier le code</button></div>'}
    <p id="cMsg" role="status"></p>
    <label for="cIn">Reprendre une partie avec un code</label><div class="row in"><input id="cIn" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${online ? 'K7PM-3XQD' : 'Colle ton code'}"><button id="cLoad">Reprendre</button></div>
    <div class="row end"><button data-close>Fermer</button><button class="bad" id="cReset">Tout effacer</button></div>`);
  d.querySelectorAll('[data-sw]').forEach(b => b.onclick = () => { const k = b.dataset.sw; if (k === 'tut') { S.tutOff = !S.tutOff; tutKey = ''; } else { S[k] = !S[k]; sound(); } b.setAttribute('aria-checked', isOn(k)); Snd.tick(); save(); });
  const $$ = q => d.querySelector(q), say = (t, bad) => { $$('#cMsg').textContent = t; $$('#cMsg').className = bad ? 'bad' : ''; };
  const show = () => { if (!online) { $$('#cLong').value = longCode(); return; } const c = mem(CODE); $$('#cBig').textContent = c ? pretty(c) : ''; $$('#cBig').hidden = $$('#cCopy').hidden = !c; $$('#cSave').textContent = c ? 'Enregistrer maintenant' : 'Créer mon code'; };
  show();
  if (online) {
    if (mem(CODE + '-t')) say('Dernier enregistrement : ' + new Date(+mem(CODE + '-t')).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }));
    $$('#cSave').onclick = async e => {
      const b = e.target; b.disabled = true; say('Enregistrement…'); save();
      try {
        const old = mem(CODE), r = await api({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: old, data: packState(S) }) });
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
    if (ready) { S = ready.s; S.t = Date.now(); crews(true); hist = []; tool = 0; stepLit = -1; sound(); if (ready.code) { mem(CODE, ready.code); mem(CODE + '-t', String(ready.t)); } save(true); refresh(); d.close(); tell('Partie reprise', 'goal'); if (ready.away) back(ready.away); return; }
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
  let sure = false; $$('#cReset').onclick = e => { if (!sure) { sure = true; e.target.textContent = 'Oui, effacer ma partie'; return; } wiped = true; S = newState(); crews(true); hist = []; tool = 0; mem(CODE, null); mem(CODE + '-t', null); save(true); refresh(); d.close(); };
}

/* ---------- Dock ---------- */
const TOOLS = { arrache: ['Arracher', '#ff7a9a', 'Rend la moitié du prix'], croix: ['Croiser', '#ffd23f', ''] };
const TIP = { arrache: 'Touche une plante pour la retirer. Tu récupères la moitié de son prix', croix: 'Touche une plante : tu sauras ce qui manque pour un croisement, ou tu le forceras avec du pollen' };
const ui = { pats: [], shelves: [], seeds: [], ups: {}, labs: {}, herb: {}, coll: {}, heads: [] };
let seedTab = 0; // 0 : graines de base, 1 : espèces créées
let card = -1, aimKey = '', cardKey = '';
function build() {
  const G = $('strip'), sw = document.createElement('button'); sw.id = 'swap'; sw.onclick = () => { seedTab ^= 1; Snd.tick(); refresh(); toSeed(); }; G.append(sw);
  [...BASE, ...HYB].forEach(k => {
    const P = PLANTS[k], b = document.createElement('button'); b.className = 'seed'; b.style.setProperty('--c', P.col); b.innerHTML = '<canvas width="30" height="33"></canvas><span></span><small></small>';
    const c = b.firstChild.getContext('2d'), s = SPR[k][STAGES - 1][2]; c.drawImage(s.A, 0, -7);
    b.onclick = () => { if (!unlocked(S, k)) { tell(`Prochaine graine à ${fmt(P.cost * BAL.unlock)} lumens produits dans ce quartier. Tu en es à ${fmt(S.run)}`); return; } tell(pick(k) ? `${P.name} : ${P.info[0].toLowerCase() + P.info.slice(1)} · ${fmt(P.val)} lm toutes les ${clock(P.time)}${NEEDS[k] ? `, et ${onlyIf(k)}` : ''}` : `${P.name} désélectionné${FEM(k) ? 'e' : ''} : tu récoltes sans planter`, '', 2600); };
    G.append(b); ui.seeds[k] = b;
  });
  for (const t in TOOLS) { const b = document.createElement('button'); b.className = 'tool'; b.dataset.tool = t; b.style.setProperty('--c', TOOLS[t][1]); b.innerHTML = `${icon(t)}<span>${TOOLS[t][0]}</span>`; b.onclick = () => { if (pick(t)) tell(TIP[t] + `. Retouche ${TOOLS[t][0]} pour le désélectionner`, '', 5000); else tell(`${TOOLS[t][0]} désélectionné : tu peux récolter`, '', 2200); }; $('tools').insertBefore(b, $('bPause')); }
  $('bPause').onclick = () => { tuto('pause'); S.pause = !S.pause; Snd.tone(S.pause ? 500 : 330, .2, .06, 'triangle', S.pause ? 250 : 660); tell(S.pause ? 'Drones en pause : ils ne récoltent plus, même hors ligne' : 'Les drones reprennent le travail', '', 2800); save(); };
  // herbier : une fiche par hybride, avec un seul parent dévoilé tant qu'il n'est pas trouvé
  const icn = (k, w, h) => { const c = mk(w, h); c.getContext('2d').drawImage(SPR[k][STAGES - 1][2].A, (w - PW) / 2, h - OY - 2); return c; };
  const gens = ['Première', 'Deuxième', 'Troisième', 'Quatrième'].map((n, i) => [n + ' génération', HYB.filter(k => genOf(k) === i + 1 && k < 90)]).concat([['Plantes des villes', HYB.filter(k => PLANTS[k].need.some(c => c[0] === 'city'))], ['Naissances secrètes', HYB.filter(k => k >= 90 && !PLANTS[k].need.some(c => c[0] === 'city'))], ['Graines', BASE]]), head = Object.fromEntries(gens.map(g => [g[1][0], g]));
  gens.flatMap(g => g[1]).forEach(k => {
    if (head[k]) { const h = document.createElement('h4'); h.innerHTML = `${head[k][0]} <b></b>`; $('hGrid').append(h); ui.heads.push([h.lastChild, head[k][1]]); }
    const d = document.createElement('button'); d.className = 'hs'; d.style.setProperty('--c', PLANTS[k].col); d.append(icn(k, 30, 30)); d.setAttribute('aria-label', 'Fiche espèce'); d.onclick = () => { card = card === k ? -2 : k; Snd.tick(); refresh(); if (card === k) $('hCard').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); }; $('hGrid').append(d); ui.herb[k] = d; if (isBase(k)) return;
    const s = icn(k, 26, 26); s.style.setProperty('--c', PLANTS[k].col); $('coll').append(s); ui.coll[k] = s;
  });
  $('aim').onclick = () => { card = aimOf(S); openPanel(panel === 'herbier' ? null : 'herbier'); if (panel) $('hCard').scrollIntoView({ block: 'nearest' }); }; $('born').onclick = () => Reveal.tap();
  $('ordX').innerHTML = icon('arrache'); let skip = 0;
  $('ordX').onclick = () => { if (performance.now() - skip < 3000) { endOrder(S, 25); tell('Quête passée, une autre arrive bientôt'); } else { skip = performance.now(); tell('Touche encore la croix pour passer cette quête'); } };
  $('ordN').onclick = () => { if (S.ord) tell(`${HOW[S.ord.type](S.ord)}. Récompense : ${prize(S.ord)}`, 'goal', 8000); };
  const row = (box, k, o, fn) => { const b = document.createElement('button'); b.className = 'up'; b.innerHTML = `<span class="ic2">${icon(k)}</span><strong>${o.name}</strong><small>${o.info}</small><span class="pips"></span><em></em><i></i>`; b.onclick = fn; box.append(b); return b; };
  // Un seul menu : le billet de train quand la ville est prête, les rayons payés en lumens, puis ceux payés en graines mutantes.
  const A = $('atelier'), nav = document.createElement('div'); nav.id = 'rayons'; A.append(nav);
  A.insertAdjacentHTML('beforeend', '<button id="ticket" hidden></button>');
  const shelf = (title, ic, note) => { const h = document.createElement('h4'); h.innerHTML = `<span>${title}</span><small>${note}</small>`; A.append(h); const b = document.createElement('button'); b.innerHTML = `${icon(ic)}<span>${title === 'Pour toujours' ? 'À vie' : title}</span><b class="dot" hidden></b>`; b.setAttribute('aria-label', title); b.setAttribute('aria-current', !ui.shelves.length); b.onclick = () => { Snd.tick(); A.scrollTo({ top: h.offsetTop - nav.offsetHeight - 4, behavior: calm ? 'auto' : 'smooth' }); }; nav.append(b); ui.shelves.push({ h, b }); return b; };
  A.addEventListener('scroll', () => { let on = 0; ui.shelves.forEach((q, i) => { if (q.h.offsetTop - nav.offsetHeight - 30 <= A.scrollTop) on = i; }); if (A.scrollTop + A.clientHeight >= A.scrollHeight - 4) on = ui.shelves.length - 1; ui.shelves.forEach((q, i) => q.b.setAttribute('aria-current', i === on)); }, { passive: true });
  for (const [title, list, ic] of SHELVES) { shelf(title, ic, 'pour cette ville'); for (const k of list) ui.ups[k] = row(A, k, UPGRADES[k], () => { if (!buyUp(S, k)) return Snd.no(); bought(ui.ups[k], k); const big = TECH[k] && lvl(S, k) === TECH[k][0]; refresh(); save(); if (k === 'etage') { openPanel(null); lift(floorCount(S) - 1); Snd.gold(); return; } setTimeout(() => gearPop(k, big), 90); if (big) { Snd.gold(); R.pulse = .8; tell(`Mutation technologique : ${TECH[k][1]}. ${TECH[k][2][0].toUpperCase() + TECH[k][2].slice(1)}`, 'goal', 6000); } else Snd.buy(); }); }
  shelf('Pour toujours', 'seve', 'payé en graines mutantes'); const L = document.createElement('div'); L.id = 'labo'; A.append(L); L.innerHTML = '<div class="surge"><p id="sTxt"></p><button class="big" id="sGo"></button><button id="sFilm" hidden>Revoir la ville illuminée</button></div><p class="mut" id="mTxt"></p>';
  $('sGo').onclick = $('ticket').onclick = askSurge; $('sFilm').onclick = () => cityFilm();
  $('fSkip').onclick = e => { e.stopPropagation(); Film.skip(); }; $('fGo').onclick = () => { Film.stop(); depart(); }; $('fStay').onclick = () => { Film.stop(); tell('Tu restes ici. Le billet de train t’attend en haut de l’Atelier', 'goal', 5000); };
  $('film').onclick = e => { if (e.target.id === 'fCv' && Film.i < Film.list.length - 1) Film.cut(); };
  for (const k in LAB) ui.labs[k] = row(L, k, LAB[k], () => { if (buyLab(S, k)) { bought(ui.labs[k], k); Snd.buy(); refresh(true); save(true); } else Snd.no(); });
  document.querySelectorAll('.menu').forEach(b => b.insertAdjacentHTML('afterbegin', icon(b.dataset.tab === 'atelier' ? 'main' : 'livre'))); $('lIc').innerHTML = icon('ampoule');
  $('lum').onclick = () => { const L = lit(S), to = Film.where(S.district + 1); tell(L < 1 ? `Ville rallumée à ${Math.floor(L * 100)} %. Chaque récolte rallume des immeubles. À 100 %, le train part pour ${to}` : `La ville brille à 100 % : prends le train pour ${to} dans l’Atelier`, 'goal', 6000); };
  document.querySelectorAll('.menu').forEach(b => b.onclick = () => openPanel(panel === b.dataset.tab ? null : b.dataset.tab));
  document.querySelectorAll('nav [data-tab]').forEach(b => b.onclick = () => openPanel(panel === b.dataset.tab ? null : b.dataset.tab));
  // toucher à côté du panneau le referme ; sur la serre, ce premier appui ne fait que ça
  document.addEventListener('pointerdown', e => { if (!panel || e.target.closest('#panel, .menu, #lum, #aim, #floors, #tuto, dialog, #born, #film')) return; if (e.target.id === 'view') { e.stopPropagation(); e.preventDefault(); } openPanel(null); }, true);
  $('sea').onclick = () => { const q = SEASONS[S.sea.i]; tell(`${q[0]}, encore ${Math.ceil(S.sea.t)} s. Les plantes de saison poussent plus vite et valent plus`, 'goal', 4000); };
  $('client').onclick = () => S.cli && tell(`Bouquet demandé : ${bouquet(S.cli)}, dans un même circuit`, 'goal', 5000);
  $('tOk').onclick = () => { const { now } = tutoStep(S); if (now) tuto(now.id); goals(); }; $('tX').onclick = () => { S.tutOff = !S.tutOff; tutKey = ''; Snd.tick(); goals(); save(); };
  $('bClose').innerHTML = icon('arrache'); $('bClose').onclick = () => openPanel(null);
  if (document.fullscreenEnabled) { const f = $('bFull'); f.hidden = false; f.innerHTML = icon('plein'); f.onclick = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (matchMedia('(pointer:coarse)').matches && screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } } catch (e) { } }; }
  addEventListener('pointerdown', () => { Snd.wake(); if (S.mus && Snd.c) Mus.start(Snd.c); }, true);
  document.addEventListener('visibilitychange', () => { if (Snd.c) document.hidden ? Snd.c.suspend() : Snd.c.resume(); });
  $('bSet').onclick = savePanel; $('bSet').innerHTML = icon('reglage'); $('bGift').innerHTML = icon('cadeau') + '<b hidden></b>'; $('bGift').onclick = gifts;
}
// Achat : la ligne s'illumine, l'icône saute, le nouveau niveau claque et des étincelles partent vers le prix.
const GAIN = { engrais: '+12 % récoltes', nutri: '+7 % pousse', reflet: '+10 % lumière', prisme: '+2 pts mélange', main: '+0,5 s', bobine: '+1 plante', luciole: 'plus de lucioles', rotor: '+15 % vitesse', combo: '+1 plante', batterie: '+2 h', drone: '+1 drone', terrasse: 'serre agrandie', etage: 'nouvel étage', seve: '+25 % récoltes', racine: '+12 % pousse', halo: '+12 % lumière', mutation: '+1 % chance', memoire: '+1 drone', eclair: 'départ x5' };
function bought(b, k) {
  const n = lvl(S, k) || lab(S, k), t = TECH[k], big = !!t && lvl(S, k) === t[0]; b.classList.remove('achat', 'mute'); void b.offsetWidth; b.classList.add('achat'); if (big) b.classList.add('mute');
  const f = document.createElement('span'); f.className = 'plus'; f.textContent = big ? t[1] : GAIN[k] || `niveau ${n}`; b.append(f); setTimeout(() => f.remove(), 1100);
  const w = $('lm'); w.classList.remove('paye'); void w.offsetWidth; w.classList.add('paye'); if (calm) return;
  for (let i = 0; i < (big ? 26 : 12); i++) { const p = document.createElement('u'), a = Math.random() * 6.28, d = 18 + Math.random() * (big ? 70 : 38); p.style.background = i % 3 ? 'var(--ye)' : '#ffffff'; b.append(p); p.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d * .7 + 14}px)`, opacity: 0 }], { duration: 420 + Math.random() * 380, easing: 'steps(9)' }).onfinish = () => p.remove(); }
}
let panel = null;
function openPanel(k) {
  if (k === 'carnet') tuto('carnet');
  panel = k; $('panel').hidden = !k; Snd.tick();
  document.querySelectorAll('.menu').forEach(b => b.setAttribute('aria-expanded', b.dataset.tab === k));
  if (k) document.querySelectorAll('nav [data-tab]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.tab === k); $(b.dataset.tab).hidden = b.dataset.tab !== k; });
  refresh();
}
// Un appui sélectionne, un second désélectionne. Rien de sélectionné (null) : on récolte et on accélère, sans planter.
// Rend vrai si l'élément vient d'être sélectionné.
function pick(t) { tool = tool === t ? null : t; mark = -1; Snd.tick(); refresh(true); return tool !== null; }
// Petits crans sous le nom : jusqu'à la mutation, puis jusqu'au maximum.
function pips(b, n, k) { const t = TECH[k], max = (UPGRADES[k] || LAB[k]).max, to = t && n < t[0] ? t[0] : max || 0, el = b.querySelector('.pips'), key = n + '/' + to; if (el.dataset.k === key) return; el.dataset.k = key; el.innerHTML = to && to <= 15 ? Array.from({ length: to }, (_, i) => `<b class="${i < n ? 'on' : ''}${t && i === t[0] - 1 ? ' star' : ''}"></b>`).join('') : ''; }
const set = (el, t) => { if (el.textContent !== t) el.textContent = t; };
// Amène à l'écran la graine choisie, ou la plus chère que l'on peut s'offrir : la liste devient longue.
function toSeed() {
  const box = $('strip'), l = (seedTab ? HYB : BASE).filter(k => unlocked(S, k)), k = l.includes(tool) ? tool : l.filter(q => seedCost(S, q) <= S.lm).pop() ?? l[0]; if (k === undefined) return;
  const b = ui.seeds[k]; box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, top: b.offsetTop - (box.clientHeight - b.offsetHeight) / 2 });
}
// Une graine découverte est un événement : grand écran, et les croisements qu'elle ouvre.
function seedFound(k, Q) {
  const ways = HYB.filter(h => PLANTS[h].from.includes(k) && !S.found.includes(h)).map(h => PLANTS[h].from.find(p => p !== k)).filter(p => unlocked(S, p)).map(p => PLANTS[p].name);
  Reveal.show(k, { kind: 'graine', top: `Nouvelle graine, ${S.seen} sur ${BASE.length}`, name: Q.name, info: Q.info + `. Pousse en ${clock(Q.time)}${NEEDS[k] ? ' et ' + onlyIf(k) : ''}`, count: ways.length ? `À essayer à côté : ${ways.join(', ')}` : `${fmt(Q.cost)} lumens pour en planter une` });
}
function refresh() {
  set($('lm'), fmt(S.lm));
  const r = hist.length > 1 ? (S.all - hist[0][1]) / Math.max(1, (performance.now() - hist[0][0]) / 1000) : 0;
  set($('rate'), r > .05 ? '+' + fmt(r) + '/s' : '');
  const L = lit(S); set($('dist'), DISTRICTS[S.district % DISTRICTS.length].name + (S.district >= DISTRICTS.length ? ' ' + (1 + S.district / DISTRICTS.length | 0) : '')); set($('pct'), Math.floor(L * 100) + ' %'); $('bar').style.width = L * 100 + '%';
  { const nx = DISTRICTS[(S.district + 1) % DISTRICTS.length].name, B = $('lum'), z = Math.floor(L * 10 + 1e-6); if ($('next').dataset.k !== nx) { $('next').dataset.k = nx; $('next').innerHTML = icon('train') + `<span>${nx}</span>`; } B.classList.toggle('plein', L >= 1);
    // chaque dizaine rallumée se fête
    if (ui.dz && ui.dz[0] === S.district && z > ui.dz[1]) { B.classList.remove('cran'); void B.offsetWidth; B.classList.add('cran'); R.pulse = Math.max(R.pulse, .7); if (z < 10 && !(warn && warn.t > performance.now())) tell(`${DISTRICTS[S.district % DISTRICTS.length].name} : ${z * 10} % de la ville rallumée`, 'goal', 2600); } ui.dz = [S.district, z]; }
  ui.seeds.forEach((b, k) => {
    const lock = !unlocked(S, k), c = seedCost(S, k); b.classList.toggle('lock', lock); b.classList.toggle('poor', c > S.lm); b.setAttribute('aria-pressed', tool === k); b.classList.toggle('sais', !lock && mood(S, k) > 0 && seasonOf(k) >= 0); b.style.setProperty('--s', SEASONS[S.sea.i][1]);
    const nx = BASE.indexOf(k) - S.seen; b.hidden = (lock && nx !== 0) || isBase(k) !== !seedTab; if (nx === 0 && isBase(k)) b.style.setProperty('--p', Math.min(100, S.run / PLANTS[k].cost / BAL.unlock * 100) + '%');
    const mv = mastery(S, k); b.style.setProperty('--w', lock ? '0%' : (mv < 3 ? (S.xp[k] || 0) / mastNeed(k, mv) * 100 : 100) + '%'); b.style.setProperty('--m', MASTERY[Math.min(2, mv)][1]);
    set(b.children[1], lock ? 'Bientôt' : PLANTS[k].name); set(b.children[2], lock ? Math.floor(S.run / PLANTS[k].cost / BAL.unlock * 100) + ' %' : fmt(c));
  });
  if (!S.found.length) seedTab = 0; $('swap').hidden = !S.found.length; const sk0 = seedTab + '|' + S.found.length; if ($('swap').dataset.k !== sk0) { $('swap').dataset.k = sk0; $('swap').innerHTML = `<b class="${seedTab ? '' : 'on'}">Graines</b><b class="${seedTab ? 'on' : ''}">Créées</b>`; $('swap').setAttribute('aria-label', seedTab ? 'Montrer les graines' : 'Montrer les espèces créées'); }
  document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', tool === b.dataset.tool));
  if (ui.seen !== undefined && S.seen > ui.seen) { seedTab = 0; const b = ui.seeds[BASE[S.seen - 1]]; b.hidden = false; $('strip').scrollTo({ left: b.offsetLeft - $('strip').clientWidth + b.offsetWidth + 8, top: b.offsetTop - $('strip').clientHeight + b.offsetHeight + 8, behavior: calm ? 'auto' : 'smooth' }); b.classList.add('neuf'); setTimeout(() => b.classList.remove('neuf'), 4000); const Q = PLANTS[BASE[S.seen - 1]]; seedFound(BASE[S.seen - 1], Q); } ui.seen = S.seen;
  let any = false, anyL = false;
  for (const k in ui.ups) { const b = ui.ups[k], c = upCost(S, k), n = lvl(S, k); b.disabled = c > S.lm; any = any || c <= S.lm; set(b.querySelector('i'), 'niv. ' + n); set(b.querySelector('em'), c === Infinity ? 'Max' : fmt(c)); pips(b, n, k); const t = TECH[k]; if (t) { set(b.querySelector('small'), UPGRADES[k].info + (n >= t[0] ? ` · ${t[1]} : ${t[2]}` : ` · mutation au niv. ${t[0]}`)); b.classList.toggle('tech', n >= t[0]); } }
  for (const k in ui.labs) { const b = ui.labs[k], c = labCost(S, k), n = lab(S, k); b.disabled = c > S.mut; anyL = anyL || c <= S.mut; set(b.querySelector('i'), 'niv. ' + n); set(b.querySelector('em'), c === Infinity ? 'Max' : c + (c > 1 ? ' graines' : ' graine')); pips(b, n, k); }
  { const can = l => l.some(b => !b.disabled); SHELVES.forEach(([, l], i) => { ui.shelves[i].b.querySelector('.dot').hidden = !can(l.map(k => ui.ups[k])); }); ui.shelves[4].b.querySelector('.dot').hidden = !(anyL || mutGain(S)); }
  const g = mutGain(S), dots = (k, on) => document.querySelectorAll(`[data-tab=${k}] .dot`).forEach(d => { d.hidden = !on; }); dots('atelier', any || anyL || g); $('ticket').hidden = !g; set($('ticket'), g ? `Ville rallumée : prendre le train, +${g} graine${g > 1 ? 's' : ''} mutante${g > 1 ? 's' : ''}` : '');
  $('sFilm').hidden = lit(S) < 1; $('sGo').disabled = !g; set($('sGo'), g ? `Prendre le train : +${g} graine${g > 1 ? 's' : ''}` : `Ville rallumée à ${Math.floor(L * 100)} %`);
  set($('sTxt'), g ? 'Le quartier est rallumé. Prends le train de nuit et recommence plus loin, plus fort.' : `Produis ${fmt(goalOf(S))} lumens dans ce quartier pour rejoindre la ville suivante et gagner des graines mutantes. Tu en es à ${fmt(S.run)}.`);
  set($('mTxt'), `Tu as ${S.mut} graine${S.mut > 1 ? 's' : ''} mutante${S.mut > 1 ? 's' : ''}. Ces bonus te suivent de ville en ville.`);
  $('pol').hidden = !S.pol && !S.found.length; if ($('pol').dataset.n !== String(S.pol)) { $('pol').dataset.n = S.pol; $('pol').innerHTML = icon('pollen') + fmt(S.pol); }
  drawFloors(); drawClient(); drawAim(); if (panel === 'carnet') drawCarnet();
  { const q = SEASONS[S.sea.i]; if ($('sea').dataset.k !== q[2]) { $('sea').dataset.k = q[2]; $('sea').innerHTML = icon(q[2]); $('sea').style.color = q[1]; $('sea').setAttribute('aria-label', 'Saison : ' + q[0]); } }
  { const b = $('bPause'), k = droneCount(S) ? S.pause ? 'pause' : 'drone' : ''; if (b.dataset.k !== k) { b.dataset.k = k; b.hidden = !k; if (k) { b.innerHTML = icon(k) + `<span>${S.pause ? 'En pause' : 'Drones'}</span>`; b.setAttribute('aria-pressed', S.pause); } } }
  drawOrder();
  $('wx').hidden = !S.wx; if (S.wx) { set($('wx'), `${WEATHER[S.wx.k].name} ${Math.ceil(S.wx.t)} s`); $('wx').style.color = WEATHER[S.wx.k].col; }
  Mus.lit = Math.pow(L, 1.1); Mus.key = [0, -3, 2, -5, 4, -1][S.district % 6];
  const m = $('msg'); if (warn && performance.now() < warn.t) { set(m, warn.s); m.className = warn.c; } else { set(m, ''); }
}
// Objectif permanent : l'espèce visée en ombre chinoise, ses étapes cochées en direct, et toute la collection.
const stepsHtml = t => t.steps.map(o => `<span class="${o.ok ? 'ok' : ''}">${o.t}</span>`).join('');
function drawAim() {
  const k = aimOf(S), n = S.found.length, t = k >= 0 ? track(S, k, BR) : null, live = t && t.grow > 0, key = k + '|' + S.aim + '|' + !!S.ord + '|' + n + '|' + (t ? stepsHtml(t) : '') + live;
  $('aBar').style.width = (t ? live ? t.grow * 100 : t.done / t.steps.length * 100 : 100) + '%'; $('aim').classList.toggle('live', !!live);
  if (key !== aimKey) {
    aimKey = key; const c = $('aCv').getContext('2d'); c.clearRect(0, 0, 30, 28); if (k >= 0) c.drawImage(SPR[k][STAGES - 1][2].A, 0, 28 - OY - 1);
    $('aim').style.setProperty('--c', k >= 0 ? PLANTS[k].col : '#ffd23f'); $('aim').classList.toggle('pin', k >= 0 && k === S.aim); set($('aLab'), k >= 0 && k === S.aim ? 'Espèce suivie' : S.ord && S.ord.type === 'espece' && !S.ord.need[0].d ? 'Espèce demandée' : 'Prochaine espèce'); set($('aName'), k < 0 ? 'Collection complète' : live ? 'Naissance en cours' : t.done === t.steps.length ? 'Tout est réuni' : PLANTS[k].from.map(p => unlocked(S, p) ? PLANTS[p].name.split(/[- ]/)[0] : '?').join(' + '));
    set($('aN'), `${n}/${HYB.length}`); $('aSteps').innerHTML = t ? stepsHtml({ steps: [...t.steps].sort((a, b) => a.ok - b.ok) }) : '';
    { const at = Math.max(0, Math.min(HYB.length - 12, (k < 0 ? HYB.length : HYB.indexOf(k)) - 6)); HYB.forEach((q, i) => { ui.coll[q].hidden = i < at || i >= at + 12; }); } // douze silhouettes autour de l'espèce visée
    for (const q of HYB) ui.coll[q].className = S.found.includes(q) ? 'got' : q === k ? 'now' : '';
  }
  if (panel !== 'herbier') return;
  if (card === -1) card = k >= 0 ? k : HYB[0];
  const none = card < 0; if (none) { for (const q of [...HYB, ...BASE]) ui.herb[q].setAttribute('aria-pressed', false); if (cardKey !== 'rien') { cardKey = 'rien'; $('hGrid').prepend($('hCard')); $('hCard').innerHTML = `<p class="co">Bonus de collection\u00a0: <b>+${Math.round((collBonus(S) - 1) * 100)} %</b></p><p>Touche une plante pour voir sa fiche.</p>`; } return; }
  { const l = ui.heads.find(h => h[1].includes(card))[1], n = l.indexOf(card), e = ui.herb[l[Math.min(l.length - 1, n - n % 8 + 7)]]; if (e.nextSibling !== $('hCard')) e.after($('hCard')); } // la fiche s'ouvre sous la ligne touchée
  const ok = unlocked(S, card), base = isBase(card), P = PLANTS[card], ct = base ? null : track(S, card, BR), ck = [card, ok, k, S.aim, ct && stepsHtml(ct), S.xp[card], S.vars[card], collBonus(S)].join();
  for (const q of [...HYB, ...BASE]) { const e = ui.herb[q], l = mastery(S, q); e.classList.toggle('got', unlocked(S, q)); e.style.setProperty('--m', l ? MASTERY[l - 1][1] : 'transparent'); e.setAttribute('aria-pressed', q === card); e.classList.toggle('now', q === k); }
  for (const [h, l] of ui.heads) set(h, `${l.filter(q => unlocked(S, q)).length}/${l.length}`);
  if (ck === cardKey) return; cardKey = ck;
  $('hCard').style.setProperty('--c', P.col); const ml = mastery(S, card), xp = S.xp[card] || 0, nx = ml < 3 ? mastNeed(card, ml) : 0, vr = S.vars[card] || [0, 0, 0], step = MILES.find(([n]) => S.found.length < n);
  $('hCard').innerHTML = `<p class="co">Bonus de collection\u00a0: <b>+${Math.round((collBonus(S) - 1) * 100)} %</b>${step ? `, grand palier à ${step[0]} espèces` : ''}</p><h3>${ok ? P.name : base ? 'Graine à débloquer' : 'Espèce à créer'}</h3><p class="pw">${P.info}</p>`
    + (seasonOf(card) >= 0 ? `<p>Saison : <span style="color:${SEASONS[seasonOf(card)][1]}">${SEASONS[seasonOf(card)][0].toLowerCase()}</span></p>` : '<p>Pousse toute l’année</p>')
    + (ok || base ? `<p>Temps de pousse\u00a0: <b>${clock(P.time)}</b></p>` : '') + (NEEDS[card] ? `<p class="nd">${FEM(card) ? 'Elle' : 'Il'} ${onlyIf(card)}</p>` : '')
    + (ok ? `<p>${ml ? `Maîtrise ${MASTERY[ml - 1][0].toLowerCase()}\u00a0: gains x${String(MASTERY[ml - 1][2]).replace('.', ',')}. ` : ''}${ml < 3 ? `${MASTERY[ml][0]} à ${nx} récoltes (${xp})` : `${xp} récoltes`}</p><i class="mb"><b style="width:${ml < 3 ? xp / nx * 100 : 100}%;background:${MASTERY[Math.min(2, ml)][1]}"></b></i><div class="va">${VARIANTS.map((v, i) => `<span class="${vr[i] ? 'ok' : ''}" style="--v:${v[1]}">${v[0][0].toUpperCase() + v[0].slice(1)}${vr[i] ? ' ' + vr[i] : ''}</span>`).join('')}</div>` : '')
    + (base ? '' : `<div class="st">${stepsHtml(ct)}</div><p class="ti">${ok ? `Pour en refaire naître une\u00a0: ${P.pol} pollens avec Croiser.` : `Naît en ${BREED} s quand tout est coché, ou tout de suite contre ${P.pol} pollens avec Croiser.`}</p>`);
  if (!ok && !base) { const b = document.createElement('button'); b.className = 'fol'; const on = S.aim === card; b.textContent = on ? 'Ne plus suivre' : 'Suivre cette espèce'; b.setAttribute('aria-pressed', on); b.onclick = () => { S.aim = on ? -1 : card; tuto('herbier'); Snd.tick(); save(); tell(on ? 'Tu ne suis plus cette espèce' : `Espèce suivie : ${P.from.map(p => unlocked(S, p) ? PLANTS[p].name : '?').join(' + ')}`, 'goal', 2600); }; $('hCard').append(b); }
}
// Défi du jour, capsules et décorations
const clock = t => t < 60 ? `${t < 10 ? t.toFixed(1).replace('.', ',') : Math.round(t)} s` : `${Math.floor(t / 60)} min${Math.round(t % 60) ? ' ' + Math.round(t % 60) + ' s' : ''}`;
const onlyIf = k => { const t = needText(k); return `ne pousse ${/^[aàe]/.test(t) ? 'qu’' : 'que '}${t}`; };
const plur = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
const today = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
const PRIZE = {
  deco: p => ({ name: DECOS[p.k], info: 'Nouvelle décoration, posée sur le rebord de ta serre', deco: p.k, col: '#ff8fd0' }), pollen: p => ({ name: `${p.n} pollens`, info: 'De quoi forcer un croisement', icon: 'pollen', col: '#ffd23f' }),
  lumens: p => ({ name: `${fmt(p.n)} lumens`, info: 'Le courant repart', icon: 'eclair', col: '#3df5ff' }), graine: () => ({ name: 'Trois graines rares', info: 'Tes trois prochaines récoltes repousseront en variante', icon: 'mutation', col: '#ffd84a' }),
  frenesie: () => ({ name: 'Frénésie', info: 'Tout pousse trois fois plus vite pendant 40 s', icon: 'luciole', col: '#ffb340' }), mutante: () => ({ name: 'Graine mutante', info: 'À dépenser dans l’Atelier, rayon « Pour toujours »', icon: 'seve', col: '#ff4fa8' }),
};
function gifts() {
  const D = S.day, g = dayPrize(S);
  const d = dialog('Défi et capsules', `<div class="day"><strong>${DAY[D.type](D)}</strong><i class="mb"><b style="width:${D.p / D.n * 100}%"></b></i><p>${D.done ? 'Réussi ! Un nouveau défi arrive demain.' : `${fmt(D.p)} sur ${fmt(D.n)}. À gagner\u00a0: ${plur(g.caps, 'capsule')} et ${g.pol} pollens.`}</p><p class="ti">${S.streak ? `${S.streak > 1 ? S.streak + ' défis réussis' : 'Un défi réussi'}. ` : ''}La récompense grandit à chaque réussite, et rater un jour ne retire rien.</p></div>
    <button class="wide" id="oCap" ${S.caps ? '' : 'disabled'}>${S.caps ? `Ouvrir une capsule (${S.caps})` : 'Aucune capsule'}</button><p class="ti">Les capsules se gagnent avec les quêtes, le défi du jour, la maîtrise d’or et les variantes noires.</p>
    <p>Décorations\u00a0: ${S.deco.length} sur ${DECOS.length}</p><div class="dc"></div><div class="row"><button data-close>Fermer</button></div>`);
  DECOS.forEach((n, i) => { const c = mk(9, 10), got = S.deco.includes(i); drawDeco(c.getContext('2d'), null, i, 0, 0); c.className = got ? '' : 'non'; c.title = got ? n : 'À découvrir'; d.querySelector('.dc').append(c); });
  d.querySelector('#oCap').onclick = () => { const p = openCapsule(S); if (!p) return; tuto('capsule'); d.close(); save(); Reveal.show(undefined, { kind: 'capsule', top: 'Capsule', count: S.caps ? `Encore ${plur(S.caps, 'capsule')}` : 'C’était la dernière', ...PRIZE[p.type](p) }); };
}
function daily() {
  ensureDay(S, today()); const g = claimDay(S); if (g) { Snd.gold(); R.pulse = .5; save(); tell(`Défi du jour réussi\u00a0: ${plur(g.caps, 'capsule')} et ${g.pol} pollens`, 'goal', 5000); }
  const b = $('bGift').querySelector('b'); b.hidden = !S.caps; set(b, String(S.caps)); $('bGift').classList.toggle('has', S.caps > 0);
}
// Montée de maîtrise et variantes : un message, et le grand écran pour les moments rares
function milestones(i, k, r, auto, far) { // far : récolte sur un autre étage, rien à dessiner
  const burst = far ? () => { } : window.burst, wave = far ? () => { } : window.wave; if (far && !r.first && !r.up) return;
  const P = PLANTS[k];
  if (r.q) {
    const v = VARIANTS[r.q - 1], n = varCount(S); burst(i, v[1], 50); wave(i, v[1]); Snd.gold();
    if (r.first && r.q > 1 && !auto) Reveal.show(k, { kind: 'variante', q: r.q, col: v[1], top: `Première variante ${v[0]}`, name: P.name, info: `Elle valait ${v[2]} fois plus. +0,5 % sur tous tes gains, pour toujours`, count: `${plur(n, 'variante')} sur ${PLANTS.length * 3} au total` });
    else tell(`${P.name}, variante ${v[0]}\u00a0: gain x${v[2]}${r.first ? ', et +0,5 % pour toujours' : ''}`, 'goal', 3500);
  }
  if (r.up) {
    const M = MASTERY[r.up - 1]; burst(i, M[1], 36); Snd.gold();
    if (r.up === 3 && !auto) Reveal.show(k, { kind: 'or', q: 1, col: M[1], top: 'Maîtrise d’or', name: P.name, info: 'Ses récoltes valent maintenant moitié plus. Une capsule gagnée', count: `${plur(PLANTS.filter((_, j) => mastery(S, j) === 3).length, 'plante')} en or sur ${PLANTS.length}` });
    else tell(`${P.name}\u00a0: maîtrise ${M[0].toLowerCase()}, gains x${String(M[2]).replace('.', ',')}${r.up === 3 ? ' et une capsule' : ''}`, 'goal', 3500);
  }
}
let ordKey = '';
function drawOrder() {
  const o = S.ord, el = $('ord'); el.hidden = !o; if (!o) { ordKey = ''; return; }
  const key = JSON.stringify(o.need) + S.found.length; if (key !== ordKey) {
    ordKey = key; const box = $('ordN'); box.textContent = '';
    for (const n of o.need) {
      const s = document.createElement('span'), done = n.d >= n.n; s.className = done ? 'ok' : '';
      if (n.k !== undefined) { const c = mk(30, 33); c.getContext('2d').drawImage(SPR[n.k][STAGES - 1][2].A, 0, -7); if (o.type === 'espece' && !S.found.includes(n.k)) c.className = 'ombre'; s.append(c); s.title = PLANTS[n.k].name; } else s.innerHTML = icon(o.type === 'circuit' ? 'bobine' : 'mutation');
      s.append(done ? 'fait' : o.type === 'espece' ? 'à créer' : `${n.d}/${n.n}`); box.append(s);
    }
  }
  $('ordT').style.width = 100 * o.end / o.max + '%'; $('ordT').className = o.end < 30 ? 'hurry' : '';
}
function tell(s, c = '', ms = 3200) { warn = { s, c, t: performance.now() + ms }; refresh(); }
// Tous les 10 %, le quartier reprend du courant d'un coup.
let stepLit = -1;
function district() {
  if (lit(S) >= 1 && S.film !== S.district && !panel && !Reveal.on && !chain && !$('dlg').open && !document.hidden) { if (++filmWait > 7) { filmWait = 0; return cityFilm(); } } else filmWait = 0;
  const n = Math.floor(lit(S) * 10 + 1e-9); if (stepLit < 0 || n < stepLit) stepLit = n;
  if (n > stepLit) { stepLit = n; R.pulse = 1; Snd.gold(); if (!warn || performance.now() > warn.t) tell(n === 10 ? 'Tout le quartier est rallumé' : `Le courant revient : ${n * 10} % du quartier éclairé`, 'goal', 2600); }
}
// Tutoriel : une carte à la fois. tuto(id) valide une étape faite d'un geste.
let tutKey = '', tutQuiet = true;
function tuto(id) { if (S.tut.includes(id)) return; S.tut.push(id); const e = TUTO.find(q => q.id === id); if (!e.lu) tutoWin(e); tutKey = ''; save(); }
function tutoWin(e) { const r = e.r > 100 ? Math.round(ladderAt(e.r) * .3) : e.r || 0; S.lm += r; const n = S.tut.length; Snd.gold(); tell(`${e.t} : ${n === TUTO.length ? 'c’était la dernière étape, tu connais tout le jeu' : 'réussi'}${r ? `. +${fmt(r)} lumens` : ''}`, 'goal', 2200); }
function goals() {
  const { now, won } = tutoStep(S); if (won.length) { tutKey = ''; if (tutQuiet) save(); else won.forEach(tutoWin); } tutQuiet = false; // au chargement, ce qui est déjà acquis est coché en silence
  const el = $('tuto'), busy = warn && performance.now() < warn.t, show = !!now && !busy; el.hidden = !show; $('msg').hidden = !busy;
  const key = now ? now.id + S.tutOff + S.tut.length : ''; if (key !== tutKey) {
    tutKey = key; if (now) { $('tT').textContent = now.t; $('tN').textContent = `${S.tut.length + 1}/${TUTO.length}`; $('tD').textContent = now.d; $('tOk').hidden = !now.lu; el.classList.toggle('plie', S.tutOff); }
    if (now && !S.tutOff && !calm) { el.classList.remove('neuve'); void el.offsetWidth; el.classList.add('neuve'); }
  }
  const t = show && !S.tutOff && now.el ? document.querySelector(now.el) : null; for (const q of document.querySelectorAll('.look')) if (q !== t) q.classList.remove('look'); if (t) t.classList.add('look');
}

/* ---------- Surcharge ---------- */
function askSurge() {
  const n = mutGain(S); if (!n) return;
  const d = dialog('Le train de nuit', `<p>Tu gagnes <strong>${n} graines mutantes</strong> et tu pars pour « ${DISTRICTS[(S.district + 1) % DISTRICTS.length].name} ».</p><p>Lumens, plantes, étages et améliorations de l’Atelier repartent de zéro. Tes espèces et tes bonus « Pour toujours » restent. Là-bas, équiper la serre coûte ${BAL.price} fois plus cher.</p><div class="row"><button class="go" id="yes">Prendre le train</button><button data-close>Pas encore</button></div>`);
  d.querySelector('#yes').onclick = () => { d.close(); depart(); };
}
// Le voyage en train : la partie passe au quartier suivant pendant la traversée du tunnel.
function depart() {
  if (!mutGain(S)) return; openPanel(null);
  Film.travel({ district: S.district, plants: myPlants(), mid() { surge(S); crews(true); tool = 0; hist = []; stepLit = 0; save(true); }, done() { R.dark = 1; refresh(); openPanel('atelier'); ui.shelves[4].b.click(); tell(`Nouveau quartier : ${DISTRICTS[S.district % DISTRICTS.length].name}. Dépense tes graines mutantes au rayon « Pour toujours »`, 'goal', 6000); chooseTalent(); } });
}
const myPlants = () => { const n = {}; for (const g of S.floors) for (const p of g) if (p) n[p.k] = 1; return Object.keys(n).map(Number).sort((a, b) => PLANTS[b].cost - PLANTS[a].cost).slice(0, 11); };
// Quartier entièrement rallumé : le film se lance une fois, dès que le joueur a les mains libres.
let filmWait = 0;
function cityFilm(again) {
  const g = mutGain(S), nx = Film.where(S.district + 1); S.film = S.district; save(); openPanel(null); chain = null; drones.hold = null; hideCombo();
  $('fMsg').textContent = `Partir pour ${nx} te donne ${g} graine${g > 1 ? 's' : ''} mutante${g > 1 ? 's' : ''}. Lumens, plantes, étages et améliorations de l’Atelier repartent de zéro ; tes espèces et tes bonus « Pour toujours » restent. Là-bas, équiper la serre coûte ${BAL.price} fois plus cher.`;
  $('fGo').textContent = 'Prendre le train'; $('fTitle').textContent = `${DISTRICTS[S.district % DISTRICTS.length].name} brille à nouveau`;
  Film.city({ district: S.district, plants: myPlants() });
}

/* ---------- Gestes sur la serre ---------- */
const onFar = (f, k, r) => milestones(0, k, r, true, true);
function onHarvest(i, r, auto, k) { popHarvest(i, k === undefined ? S.grid[i].k : k, r, auto); }
function onCombo(c, m, total, pol) { // combo réussi par un drone : éclair le long du circuit et multiplicateur affiché
  for (let n = 1; n < c.length; n++) arc(c[n - 1], c[n]); const i = c[c.length - 1], [x, y] = cellXY(i), t = mulText(m) + (pol ? ' +' + pol : '');
  R.floats.push({ x: x - t.length * 2, y: y - 38, str: t, col: '#7fe9ff', l: 1.6 }); Snd.link(Math.min(8, c.length));
}
function popHarvest(i, k, r, auto) {
  const col = r.mut ? '#ffffff' : PLANTS[k].col;
  milestones(i, k, r, auto);
  floatText(i, '+' + fmt(r.v).replace(' ', '') + (r.mut ? ' x8' : ''), col); burst(i, col, r.mut ? 26 : auto ? 6 : 12); wave(i, col); r.arcs.forEach(j => arc(i, j)); Snd.pluck(k, auto);
}
let drag = -1;
function touch(i, first) {
  if (i < 0 || Film.on) return;
  if (!isOpen(S, i)) return;
  const p = S.grid[i];
  if (p && p.v) { cure(S, i); tuto('glitch'); burst(i, '#ffffff', 14); floatText(i, '+1', '#ffd23f'); Snd.zap(); if (!S.grid.some(o => o && o.v)) tell('Serre nettoyée. Chaque glitch soigné donne du pollen', 'goal', 2000); return; }
  if (tool === 'croix') { if (first) crossTap(i); return; }
  if (tool === 'arrache') { if (p) { const b = pull(S, i); tuto('arracher'); floatText(i, '+' + fmt(b).replace(' ', ''), '#ff9fce'); burst(i, '#ff7a9a', 8); Snd.tone(300, .15, .06, 'triangle', 120); } return; }
  if (!p) {
    if (typeof tool !== 'number') { if (first) tell('Choisis une graine pour planter ici', '', 1800); return; }
    if (plant(S, i, tool)) { Snd.plant(); wave(i, PLANTS[tool].col); burst(i, PLANTS[tool].col, 5); }
    else if (first) { tell(`Il manque ${fmt(Math.ceil(seedCost(S, tool) - S.lm))} lumens pour ${PLANTS[tool].name}`, 'warn', 1800); Snd.no(); }
  } else if (p.g >= 1) return;
  else if (first) { boost(S, i); tuto('pousse'); burst(i, PLANTS[p.k].col, 3); Snd.tick(); info(i); }
  goals();
}
function info(i) {
  const p = S.grid[i], P = PLANTS[p.k], m = mixAt(S, i); R.info = i; R.infoT = 2.5;
  if (!growOk(S, i)) return tell(`${P.name} est à l’arrêt : elle ${onlyIf(p.k)}`.replace(' elle ', FEM(p.k) ? ' elle ' : ' il '), 'warn', 5000);
  tell(`${P.name} : ${fmt(valueAt(S, i))} lm toutes les ${clock(P.time / speedAt(S, i))} · lumière x${(speedAt(S, i) / (1 + BAL.nutri * lvl(S, 'nutri')) / (1 + BAL.racine * lab(S, 'racine'))).toFixed(1).replace('.', ',')}${m ? ` · mélange +${Math.round(m * 100)} %` : ''}`, '', 3000);
}
// Circuit : la chaîne suit le doigt, tout est récolté quand on le lève.
let chain = null, mark = -1;
function linkChain(i) {
  const n = chain.length; if (i < 0 || i === chain[n - 1]) return;
  if (n > 1 && i === chain[n - 2]) { chain.pop(); full = false; Snd.link(chain.length - 1); return showChain(); }
  if (chain.includes(i) || !linkable(S, chain[n - 1], i) || !pickable(S, i)) return;
  if (n >= chainMax(S)) { if (!full) { full = true; Snd.no(); showChain(); } return; }
  chain.push(i); Snd.link(n); wave(i, PLANTS[S.grid[i].k].col); showChain(); floatText(i, mulText(chainMult(S, chain)), '#ffffff');
}
const mulText = m => 'x' + m.toFixed(2).replace(/0$/, '').replace('.', ',');
// Compteur de combo : multiplicateur, longueur et gain annoncé, mis à jour à chaque plante reliée.
let full = false, comboT = 0;
function combo(m, line, gain, end) {
  const el = $('combo'), [b, s, e] = el.children; clearTimeout(comboT);
  set(b, mulText(m)); set(s, line); set(e, gain); el.hidden = false; $('app').classList.add('combo');
  el.style.setProperty('--k', m >= 2.99 ? '#ffffff' : m >= 2.19 ? '#ff4fa8' : m >= 1.59 ? '#ffd23f' : '#3df5ff'); // plus ça monte, plus ça chauffe
  el.style.setProperty('--z', Math.min(1.35, .85 + m * .14)); el.className = ''; void el.offsetWidth; el.className = end ? 'end' : full ? 'full' : 'hit';
  if (end) comboT = setTimeout(hideCombo, 1500);
}
function hideCombo() { clearTimeout(comboT); $('combo').hidden = true; $('app').classList.remove('combo'); }
function showChain() { if (chain.length < 2) return hideCombo(); combo(chainMult(S, chain), full ? `${chain.length} plantes, maximum` : `${chain.length} plantes`, '+' + fmt(chainValue(S, chain))); }
function fireChain() {
  const c = chain.filter(i => pickable(S, i)); chain = null; full = false; drones.hold = null;
  if (!c.length) return hideCombo();
  const cut = c.findIndex((i, n) => n && !linkable(S, c[n - 1], i)), list = cut > 0 ? c.slice(0, cut) : c, q = harvestChain(S, list);
  q.res.forEach(({ i, r }, n) => { const p = S.grid[i], k = p.k; if (n >= list.length) arc(list[list.length - 1], i); setTimeout(() => { if (S.grid[i] === p) { popHarvest(i, k, r, false); Snd.link(n); } }, n * 55); });
  if (q.client) { Snd.gold(); burst(list[list.length - 1], '#ff8fd0', 40); setTimeout(() => tell(`Bouquet livré : +${fmt(q.client.lm)} lumens et ${q.client.pol} pollens${q.client.caps ? ', et une capsule du cinquième client' : ''}`, 'goal', 4500), 60); }
  if (list.length > 1) combo(q.m, q.pol ? `+${q.pol} pollen${q.pol > 1 ? 's' : ''}` : `${list.length} plantes`, '+' + fmt(q.total), true);
  else if (q.pol) tell(`+${q.pol} pollen`, 'goal', 1500);
  goals();
}
function crossTap(i) {
  if (!S.grid[i] || mark === i) { mark = -1; warn = null; return; } // retoucher la plante choisie l'abandonne
  tuto('pollen'); const r = pollinate(S, BR, i); mark = i; if (r.why) { Snd.tick(); return tell(r.why, '', 6000); } mark = -1; born(r);
}
const HOW = {
  recolte: o => 'Récolte ' + o.need.map(n => `${n.n} ${PLANTS[n.k].name}`).join(', '),
  espece: o => { const P = PLANTS[o.need[0].k]; return `Fais naître : ${PLANTS[P.from[0]].name} + ${PLANTS[P.from[1]].name}. Il faut\u00a0: ${recipe(o.need[0].k).map(condText).join(', ')}`; },
  circuit: o => `Réussis ${o.need[0].n} circuits d’au moins ${o.need[0].len} plantes${o.need[0].kinds > 1 ? ` et ${o.need[0].kinds} espèces` : ''}`,
  glitch: o => `Soigne ${o.need[0].n} glitchs`,
};
const prize = o => `${fmt(o.lm * (tal(S, 2) ? 2 : 1))} lumens, ${o.pol} pollens${o.mut ? ', 1 graine mutante' : ''} et 1 capsule`;
function born(r, far) {
  if (!r) return; const P = PLANTS[r.k]; if (far) { save(); if (r.fresh) Reveal.show(r.k); else tell(`${FEM(r.k) ? 'Une' : 'Un'} ${P.name} est né${FEM(r.k) ? 'e' : ''} ${['sur le toit', 'au 1er étage', 'au rez-de-chaussée'][far.f]}`, 'goal', 2500); return; }
  arc(r.i, r.at); arc(r.j, r.at); burst(r.at, P.col, 60); wave(r.at, P.col); wave(r.i, P.col); if (!r.fresh) Snd.gold(); R.pulse = r.fresh ? .7 : .25; save();
  if (r.fresh) { chain = null; drones.hold = null; hideCombo(); Reveal.show(r.k); } else tell(`${FEM(r.k) ? 'Une' : 'Un'} ${P.name} est né${FEM(r.k) ? 'e' : ''}`, 'goal', 2500);
}
function life(dt) { // saisons et clients
  if (stepSeason(S, dt)) { const [n, , ic] = SEASONS[S.sea.i]; R.key = ''; tell(`${n} : ${BASE.filter(k => unlocked(S, k) && seasonOf(k) === S.sea.i).map(k => PLANTS[k].name).slice(-4).join(', ') || 'aucune de tes graines n’est'}${BASE.some(k => unlocked(S, k) && seasonOf(k) === S.sea.i) ? ' : c’est leur saison' : ' de saison'}`, 'goal', 5000); Snd.link(2); }
  const c = stepClient(S, dt); if (c === 'arrive') { Snd.buy(); tell(`Un client attend à la boutique : ${bouquet(S.cli)}`, 'goal', 4500); } else if (c === 'parti' && S.fl === 2) tell('Le client est reparti sans son bouquet', 'warn', 2500);
}
const bouquet = c => c.k.map(k => PLANTS[k].name).join(' + ');
function forms() { // combinaisons formées pour la première fois
  const l = newPatterns(S); if (!l.length) return; save(); l.forEach((m, n) => { const P = PATTERNS[m.id], k = S.floors[m.f][m.gain[0]].k; if (m.f === S.fl) m.cells.forEach(i => { wave(i, P.col); burst(i, P.col, 10); });
  Reveal.show(k, { kind: 'motif', col: P.col, top: 'Combinaison découverte', name: P.name, info: P.info, count: `${S.pats.length - l.length + n + 1} sur ${PATTERNS.length} dans ton Carnet. +10 pollens et une capsule` }); });
}
function drawCarnet() {
  const box = $('carnet'), key = [S.pats.length, S.tal, S.talP.join(), S.sea.i, S.district, S.seen, perFloor(S, () => [...new Set(motifs(S).list.map(m => m.id))].join('.')).join('/')].join('|'); if (box.dataset.k === key) return; box.dataset.k = key;
  const on = {}; perFloor(S, f => motifs(S).list.forEach(m => { (on[m.id] = on[m.id] || new Set()).add(FNAME[f]); })), T = TALENTS[S.tal], Q = SEASONS[S.sea.i], kin = [...BASE, ...HYB].filter(k => unlocked(S, k) && seasonOf(k) === S.sea.i);
  box.innerHTML = `<h4>Saison : <span style="color:${Q[1]}">${Q[0].toLowerCase()}</span></h4><p>${kin.length ? `De saison : ${kin.map(k => PLANTS[k].name).join(', ')}.` : 'Aucune de tes espèces n’est de saison.'} Elles poussent 35 % plus vite et valent 15 % de plus.</p>
    <h4>Talent</h4>${T ? `<div class="tal">${icon(T[2])}<strong>${T[0]}</strong><small>${T[1]}</small></div>` : S.talP.length ? '<button class="wide" id="tPick">Choisir ton talent</button>' : '<p>Tu en choisiras un en arrivant dans la ville suivante.</p>'}
    <h4>Combinaisons <b>${S.pats.length}/${PATTERNS.length}</b></h4>` + PATTERNS.map((P, i) => { const got = S.pats.includes(i); return `<div class="pat${got ? ' got' : ''}" style="--c:${P.col}"><canvas width="25" height="25" data-p="${i}"></canvas><strong>${got ? P.name : '???'}</strong><small>${got ? P.info : `« ${P.hint} »`}</small>${on[i] && got ? `<em>Active : ${[...on[i]].join(', ')}</em>` : ''}</div>`; }).join('');
  box.querySelectorAll('canvas').forEach(c => { const i = +c.dataset.p, x = c.getContext('2d'), got = S.pats.includes(i); [...PATTERNS[i].shape].forEach((ch, n) => { x.fillStyle = !got ? '#24505f' : ch === '.' ? '#1b3b4b' : ch === 'A' ? PATTERNS[i].col : ch === 'B' ? '#e6f7f7' : '#7fa0a8'; x.fillRect(n % 5 * 5, (n / 5 | 0) * 5, 4, 4); }); });
  const b = $('tPick'); if (b) b.onclick = chooseTalent;
}
function chooseTalent() {
  if (!S.talP.length) return; const d = dialog('Ton talent pour cette ville', `<p>Il dure jusqu’à la prochaine ville. Choisis-en un.</p>${S.talP.map(n => `<button class="tal" data-n="${n}">${icon(TALENTS[n][2])}<strong>${TALENTS[n][0]}</strong><small>${TALENTS[n][1]}</small></button>`).join('')}`);
  d.querySelectorAll('.tal').forEach(b => b.onclick = () => { const n = +b.dataset.n; if (!pickTalent(S, n)) return; d.close(); Snd.gold(); save(); refresh(); tell(`Talent : ${TALENTS[n][0]}. ${TALENTS[n][1]}`, 'goal', 4500); });
}
let cliKey = '';
function drawClient() {
  const c = S.cli, el = $('client'), show = !!c && S.fl === 2; el.hidden = !show; if (!show) return; el.lastChild.firstChild.style.width = c.t / c.max * 100 + '%'; const key = c.k.join(); if (key === cliKey && el.children.length > 1) return; cliKey = key;
  el.querySelectorAll('canvas').forEach(q => q.remove()); c.k.forEach(k => { const q = mk(30, 33); q.getContext('2d').drawImage(SPR[k][STAGES - 1][2].A, 0, -7); el.insertBefore(q, el.lastChild); });
}
let wxFly = 0;
function weather(dt) {
  const e = stepWeather(S, dt); if (S.wx && S.wx.k === 'essaim' && !R.fly && (wxFly -= dt) < 0) { wxFly = 1.2; flyIn = 0; }
  if (!e) return; if (e.start) { const w = WEATHER[e.start]; Snd.link(3); tell(`${w.name} : ${w.info}`, 'goal', 5000); } if (e.bolt !== undefined) { strike(e.bolt); Snd.thunder(); }
}
function orders(dt) {
  const e = stepOrder(S, dt); if (!e) return;
  if (e === 'new') { Snd.buy(); tell(`${HOW[S.ord.type](S.ord)}. Récompense : ${prize(S.ord)}`, 'goal', S.ord.type === 'espece' ? 9000 : 6000); }
  else if (e === 'done') { tell(`Quête réussie : +${prize(S.ord)}`, 'goal', 4000); Snd.gold(); R.pulse = .6; endOrder(S, 30 + Math.random() * 30); }
  else { tell('Quête expirée. Une autre va arriver', 'warn', 2500); endOrder(S, 20); }
}
function catchFly() {
  tuto('luciole');
  R.fly = null; Snd.gold();
  if (Math.random() < .5) { S.frenzy = tech(S, 'luciole') ? 25 : 15; tell(`Frénésie : tout pousse trois fois plus vite pendant ${S.frenzy} s`, 'goal'); }
  else { const g = flyPrize(S); tell(`Luciole dorée : +${fmt(g)} lumens`, 'goal'); }
}
function bind() {
  const v = $('view'), pos = e => { const b = v.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, low = p => p.map(a => a * R.dpr / R.sc);
  v.addEventListener('pointerdown', e => { Snd.wake(); const p = pos(e), q = low(p); R.ptr = q; try { v.setPointerCapture(e.pointerId); } catch (x) { } if (R.fly && Math.hypot(q[0] - R.fly.x, q[1] - R.fly.y) < 14) return catchFly(); drag = cellAt(...p); if (!Film.on && drag >= 0 && (tool === null || typeof tool === 'number') && isOpen(S, drag) && pickable(S, drag)) { chain = [drag]; full = false; hideCombo(); drones.hold = chain; Snd.link(0); wave(drag, PLANTS[S.grid[drag].k].col); } else touch(drag, true); refresh(); });
  v.addEventListener('pointermove', e => { const p = pos(e); R.ptr = low(p); if (!e.buttons) return; const i = cellAt(...p); if (chain) { // seul le coeur de la case accroche, pour pouvoir passer en diagonale
    for (const ev of e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]) { const o = pos(ev), j = cellAt(...o); if (j < 0) continue; const [cx, cy] = cellXY(j), [lx, ly] = low(o); if (Math.abs(lx - cx) < 11 && Math.abs(ly - (cy - 7)) < 10) linkChain(j); } return; }
    if (i !== drag) { drag = i; touch(i, false); } });
  const end = e => { if (chain) { if (e.type === 'pointerup') fireChain(); else if (e.type === 'pointercancel') { chain = null; full = false; drones.hold = null; hideCombo(); } else return; } if (e.type !== 'pointerup' || e.pointerType !== 'mouse') R.ptr = null; drag = -1; };
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) v.addEventListener(t, end);
  addEventListener('keydown', e => { if ($('dlg').open || e.ctrlKey || e.metaKey) return; const n = +e.key; if (n >= 1 && n <= 9 && S.seen >= n) pick(BASE[n - 1]); else if (e.key === 'x') pick('arrache'); else if (e.key === 'c') pick('croix'); else if (e.key === 'p' && droneCount(S)) $('bPause').click(); else if (e.key === 'Escape') openPanel(null); });
  addEventListener('visibilitychange', () => { if (document.hidden) save(true); }); addEventListener('pagehide', () => save(true));
}

/* ---------- Boucle ---------- */
let skipDraw = 0, breedT = 0, last = 0, acc = 0, uiT = 0, saveT = 0, farT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const gap = (now - last) / 1000; if (gap < .03) return; last = now;
  if (gap > 60) back(gap);
  acc += Math.min(gap, 60);
  while (acc >= .1) { acc -= .1; if (!Film.on) { stepAll(S, squads, .1, onHarvest, onCombo, onFar); if (gap < 5) { stepGlitch(S, .1); orders(.1); weather(.1); life(.1); if ((breedT += .1) >= .5) { breedT = 0; forms(); const here = S.fl, got = perFloor(S, f => { const r = stepBreed(S, births[f], .5); squads[f].lock = breedLock(S, births[f]); return r; }); got.forEach((r, f) => born(r, f === here ? null : { f })); } } } }
  const dt = Math.min(gap, .1);
  R.chain = chain; R.mark = mark; R.seed = typeof tool === 'number' ? tool : -1; if (R.dark > 0 && !Film.on) R.dark = Math.max(0, R.dark - dt / 1.8);
  if (R.fly) { R.fly.t += dt; R.fly.x += dt * R.fly.v; R.fly.y = R.fly.y0 + Math.sin(R.fly.t * 1.6) * 14; if (R.fly.x < -20 || R.fly.x > R.W + 20) R.fly = null; }
  else if (S.harv > 15 && (flyIn -= dt) < 0) { flyIn = (60 + Math.random() * 60) / (1 + .3 * lvl(S, 'luciole')); const l = Math.random() < .5; R.fly = { x: l ? -10 : R.W + 10, y: 0, y0: R.by + 6 + Math.random() * 45, v: (l ? 1 : -1) * (R.W / 11), t: 0 }; }
  if (!(Reveal.on || Film.on) || ++skipDraw % 6 === 0) draw(S, drones, dt); // la révélation a priorité
  if ((uiT += gap) > .2) { uiT = 0; goals(); district(); daily(); hist.push([now, S.all]); while (hist.length > 60) hist.shift(); refresh(); }
  if ((saveT += gap) > 10) { saveT = 0; save(); } if ((farT += gap) > 60) { farT = 0; save(true); }
}
S = load(); crews(true); Snd.on = S.snd; Mus.on = S.mus; build(); bind(); initView($('view')); refresh();
ensureDay(S, today()); if (loadedAt) back((Date.now() - loadedAt) / 1000);
toSeed();
if (matchMedia('(orientation:portrait) and (pointer:coarse)').matches) tell('Tourne ton téléphone : le jeu est pensé pour le paysage', 'goal', 4500);
if (S.talP.length) setTimeout(() => { if (!Film.on && !$('dlg').open) chooseTalent(); }, 900);
last = performance.now(); requestAnimationFrame(frame); linkCloud();
