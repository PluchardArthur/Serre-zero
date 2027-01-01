const $ = id => document.getElementById(id), KEY = 'serre-zero';
let S, squads = [[], [], []], births = [{}, {}, {}], drones = squads[0], tool = 0, goalT = 0, warn = null, hist = [], flyIn = 45, cloud = null, loadedAt = 0, wiped = false;

/* ---------- Étages : une équipe de drones et des croisements par étage ---------- */
const FNAME = ['Toit', '1er', 'RdC'], FTEXT = ['Le toit', '1er étage, la salle des eaux : tout pousse 15 % plus vite', 'Rez-de-chaussée, la boutique de lumière : les récoltes valent 20 % de plus'];
function crews(fresh) { if (fresh) { ui.seen = undefined; squads = [[], [], []]; births = [{}, {}, {}]; } drones = squads[S.fl]; BR = births[S.fl]; }
function lift(f, suite) { // l'ascenseur : l'ancienne vue s'en va pendant que la nouvelle arrive
  if (f >= floorCount(S)) { if (f > floorCount(S)) return tell(`Achète d’abord le 1er étage`, '', 2500); openPanel('atelier'); const b = ui.ups.etage; b.scrollIntoView({ block: 'center' }); b.classList.add('neuf'); setTimeout(() => b.classList.remove('neuf'), 3000); return; }
  if (R.move || f === S.fl) return; const dir = Math.sign(f - S.fl), next = S.fl + dir; startMove(S.fl, !suite, next === f); goFloor(S, next); tuto('ascenseur'); // un étage à la fois
  chain = null; full = false; drones.hold = null; hideCombo(); mark = -1; drag = -1; R.info = -1; R.parts = []; R.floats = []; R.arcs = []; R.waves = []; R.zaps = []; WX.bolt = null; crews(); drones.lock = breedLock(S, BR);
  Snd.tone(dir > 0 ? 420 : 210, .4, .05, 'triangle', dir > 0 ? 210 : 420); draw(S, drones, 0); refresh(); save(); tell(FTEXT[next], 'goal', 2600);
  if (next !== f) { const go = () => R.move ? requestAnimationFrame(go) : lift(f, true); go(); }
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
  const g = offline(S, sec), w = sec > 600 ? surprise(S) : null; if (g < 1 && !w) return;
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), v = w && w.q ? VARIANTS[w.q - 1] : null;
  const d = dialog('Bon retour', `${v ? `<div class="mue" style="--v:${v[1]}"><canvas width="30" height="40"></canvas><p><strong>${PLANTS[w.k].name}</strong>Pendant ton absence, elle a muté : variante <b>${v[0]}</b>. Récolte-la pour x${v[2]}${w.f ? `, ${FNAME[w.f] === 'RdC' ? 'au rez-de-chaussée' : 'au 1er étage'}` : ''}.</p></div>` : w ? '<p>Une capsule t’attendait devant la porte.</p>' : ''}${g >= 1 ? `<p>En ${h ? h + ' h ' : ''}${m} min, tes drones ont récolté <strong>${fmt(g)} lumens</strong>, au ralenti pendant ${offlineHours(S)} h au plus.</p>` : ''}<div class="row"><button class="go" data-close>Reprendre</button></div>`);
  if (v) d.querySelector('canvas').getContext('2d').drawImage(varSpr(w.k, STAGES - 1, 2, w.q).A, 0, 0);
}
// L'iPhone n'a pas d'API de vibration : on y bascule un interrupteur invisible, qui fait un petit « toc » de force fixe. Selon la version d'iOS, il peut rester muet.
const Hap = {
  ok: !!navigator.vibrate, ios: !navigator.vibrate && 'switch' in HTMLInputElement.prototype, el: null, next: 0,
  toc() { if (!this.el) { const l = this.el = document.createElement('label'), i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); l.style.display = 'none'; l.append(i); l.addEventListener('click', e => e.stopPropagation()); document.head.append(l); } this.el.click(); },
  play(p) { if (!S.vib) return; try { if (this.ok) navigator.vibrate(p); else if (this.ios) { let t = 0; [].concat(p).forEach((d, i) => { if (i % 2 === 0) for (let q = 0; q < Math.min(4, Math.ceil(d / 45)); q++) setTimeout(() => this.toc(), t + q * 45); t += d; }); } } catch (e) { } },
  // Montée : u va de 0 à 1. Les impulsions s'allongent et se resserrent ; sur iPhone, seul le rythme accélère.
  monte(u, now) { if (now < this.next) return; const f = Math.max(0, Math.min(1, u)), on = Math.round(8 + 72 * f * f), gap = this.ok ? 130 - 45 * f : 190 - 140 * f; this.next = now + gap; this.play(this.ok ? on : 1); },
  boum() { this.next = 0; this.play([140, 35, 70, 35, 35]); },
  stop() { this.next = 0; if (this.ok) try { navigator.vibrate(0); } catch (e) { } },
};
const buzz = p => Hap.play(p);
const needy = k => has(S, 'besoin') && NEEDS[k];

const sound = () => { Snd.on = S.snd; Mus.set(S.mus); if (S.mus) { Snd.wake(); if (Snd.c) Mus.start(Snd.c); } };

/* ---------- Boîtes de dialogue ---------- */
// Saison et météo : voir ce qui passe, et les changer contre des éléments.
function sky() {
  const q = SEASONS[S.sea.i], sum = skySum(S), wx = has(S, 'meteo');
  const b = (attr, v, name, col, off) => `<button class="wide" data-${attr}="${v}" style="color:${col}" ${off ? 'disabled' : ''}>${name}</button>`;
  const d = dialog('Saison et météo', `<p><b style="color:${q[1]}">${q[0]}</b>, encore ${Math.ceil(S.sea.t)} s. Les plantes de saison poussent plus vite et valent plus.</p>
    <p>Changer de saison : <b>${SKY.season} éléments</b> (tu en as ${fmt(sum)}, les rares sont gardés).</p><div class="ciel">${SEASONS.map((x, i) => i === S.sea.i ? '' : b('s', i, x[0], x[1], sum < SKY.season)).join('')}</div>
    ${wx ? `<p>${S.wx ? `En ce moment : ${WEATHER[S.wx.k].name.toLowerCase()}, encore ${Math.ceil(S.wx.t)} s.` : `Faire venir une météo : <b>${SKY.wx} éléments</b>.`}</p>${S.wx ? '' : `<div class="ciel">${Object.entries(WEATHER).map(([k, w]) => b('w', k, w.name, w.col, sum < SKY.wx)).join('')}</div>`}` : ''}<div class="row"><button data-close>Fermer</button></div>`);
  const done = (ok, msg) => { if (!ok) return; d.close(); Snd.gold(); save(); refresh(); tell(msg, 'goal', 4000); };
  d.querySelectorAll('[data-s]').forEach(e => e.onclick = () => done(setSeason(S, +e.dataset.s), `${SEASONS[+e.dataset.s][0]} : c’est parti`));
  d.querySelectorAll('[data-w]').forEach(e => e.onclick = () => done(callWx(S, e.dataset.w), `${WEATHER[e.dataset.w].name} : ${WEATHER[e.dataset.w].info}`));
}
// Appui long (ou clic droit) sur une plante : d'où vient sa valeur.
function detail(i) {
  const p = S.grid[i]; if (!p) return; const log = [], v = valueAt(S, i, log), P = PLANTS[p.k];
  if (p.m) log.push([p.m >= 10 ? 'Potion d’or' : 'Bonus en attente', p.m]);
  const x = n => '×' + (n >= 10 ? fmt(n) : String(Math.round(n * 100) / 100).replace('.', ','));
  tuto('detail');
  dialog(P.name, `<p class="val"><b>${fmt(v * (p.m || 1))}</b> lumens par récolte</p><ul class="parts"><li><span>Valeur de l’espèce</span><b>${fmt(log.base)}</b></li>${log.map(([n, f]) => `<li class="${f < 1 ? 'moins' : ''}"><span>${n}</span><b>${x(f)}</b></li>`).join('')}</ul><p class="ti">${p.g >= 1 ? 'Prête à récolter' : `Poussée à ${Math.floor(p.g * 100)} %`}. Les circuits ajoutent leur bonus par-dessus.</p><div class="row"><button data-close>Fermer</button></div>`);
}
// La boutique du rez-de-chaussée : présentée une fois, quand l'étage est ouvert.
function shop() {
  if (S.tut.includes('rdc') || floorCount(S) < 3 || Film.on || Reveal.on || panel || $('dlg').open) return;
  S.tut.push('rdc'); save();
  dialog('La boutique de lumière', `<p>Le rez-de-chaussée est ouvert sur la rue. Tes récoltes y valent <b>20 % de plus</b>.</p>
    <p>${has(S, 'client') ? 'Des habitants privés de courant' : 'À partir de la troisième ville, des habitants privés de courant'} viennent te demander une <b>guirlande</b> : ${BAL.cliLen} plantes précises.</p>
    <p>Relie-les d’un seul geste, dans l’ordre que tu veux. D’autres plantes peuvent être au milieu. Le circuit est alors payé <b>${BAL.client} fois</b> sa valeur, avec des éléments en plus.</p><div class="row"><button class="go" data-close>Compris</button></div>`);
}
// Tableau de la flotte : combien de drones à chaque étage.
function droneBoard() {
  tuto('pause'); Snd.tick(); $('tools').classList.remove('ouvert');
  const n = droneCount(S), idle = idleDrones(S), rows = FNAME.slice(0, floorCount(S)).map((t, f) => { const c = crewOf(S, f); return `<div class="crew"><span>${t}</span><button data-f="${f}" data-d="-1"${c ? '' : ' disabled'} aria-label="Un drone de moins, ${t}">−</button><b>${c}</b><button data-f="${f}" data-d="1"${idle ? '' : ' disabled'} aria-label="Un drone de plus, ${t}">+</button></div>`; }).join('');
  const d = dialog('Tes drones', `<p>${plur(n, 'drone')} à répartir. Un étage sans drone ne sera jamais récolté à ta place : idéal pour croiser.</p>${rows}<p>Au repos : ${idle}</p><div class="crewBtns"><button data-act="auto">Partager également</button><button data-act="pause">${S.pause ? 'Relancer les drones' : 'Tout mettre en pause'}</button><button data-close>Fermer</button></div>`);
  d.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { if (assignDrone(S, +b.dataset.f, +b.dataset.d)) { save(); refresh(); droneBoard(); } });
  d.querySelector('[data-act=auto]').onclick = () => { S.crew = null; save(); refresh(); droneBoard(); };
  d.querySelector('[data-act=pause]').onclick = () => { ui.togglePause(); refresh(); droneBoard(); };
}
function dialog(title, html) { const d = $('dlg'); d.className = ''; d.innerHTML = `<h2>${title}</h2>${html}`; d.querySelectorAll('[data-close]').forEach(b => b.onclick = () => d.close()); if (!d.open) d.showModal(); return d; }
// Sauvegarde par code. Sur le site : code court, gardé par le serveur. Ailleurs : code long qui contient toute la partie.
const CODE = KEY + '-code', SITE = 'serre-zero.pages.dev', online = location.hostname === SITE || location.hostname.endsWith('.' + SITE);
const mem = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } return null; };
const pretty = c => c.slice(0, 4) + '-' + c.slice(4), longCode = () => btoa(packState(S));
async function api(opt, qs = '') { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); try { const r = await fetch('/api/save' + qs, { ...opt, signal: c.signal }); return { ok: r.ok, status: r.status, ...await r.json() }; } finally { clearTimeout(t); } }
/* ---------- Enregistrement automatique en ligne, une fois un code créé ou repris ----------
   Toutes les 5 minutes et quand on quitte : l'appareil sur lequel on a joué envoie sa partie, les autres reprennent la plus
   récente (aussi à l'ouverture et au retour). Un appareil resté ouvert sans qu'on y touche n'écrase jamais rien.
   CODE-t : l'enregistrement du serveur que cet appareil connaît. CODE-d : on a joué depuis. */
const SYNC_MS = 5 * 60e3;
let syncing = false, checked = 0;
const dirty = v => v === undefined ? mem(CODE + '-d') === '1' : mem(CODE + '-d', v ? '1' : null);
const readSave = j => { try { return cleanState(JSON.parse(j)); } catch (e) { return null; } };
const synced = (code, t) => { mem(CODE, code); mem(CODE + '-t', String(t)); mem(CODE + '-auto', '1'); };
function adopt(o, code, t) {
  if ($('dlg').open || Film.on || Reveal.on) return; // on ne coupe pas un écran ouvert : au prochain passage
  synced(code, t); dirty(false); S = o; crews(true); hist = []; tool = 0; chain = null; hideCombo(); R.info = -1; mark = -1; sound(); back((Date.now() - o.t) / 1000); refresh(true); save(); tell('Partie mise à jour depuis ton autre appareil', 'goal', 3200);
}
async function push(leaving) {
  const was = dirty(), code = mem(CODE); save(); dirty(false);
  const opt = { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code, data: packState(S), base: +mem(CODE + '-t') || 0 }) };
  const r = await api(leaving ? { ...opt, keepalive: true } : opt).catch(() => null);
  if (r && r.ok) synced(r.code, r.t); else if (was) dirty(true); // refusé (un autre vient d'écrire) ou hors ligne : au prochain passage
}
// En quittant : on envoie ce qu'on vient de jouer. Sinon on regarde d'abord le serveur.
async function sync(leaving) {
  const code = mem(CODE);
  if (!online || syncing || wiped || !S || !code || (leaving && !dirty())) return;
  syncing = true; checked = Date.now();
  const played = dirty(), mine = { act: S.act || 0, district: S.district, all: S.all }; // avant le geste qui nous réveille
  try {
    if (leaving) return await push(true);
    const r = await api({}, '?code=' + code);
    if (!r.ok || mem(CODE) !== code) return;
    if (r.t > (+mem(CODE + '-t') || 0)) {
      const o = readSave(r.data); if (!o) return;
      // les deux ont joué : la partie jouée en dernier l'emporte ; au tout premier passage, la plus avancée
      const theirs = !mem(CODE + '-auto') ? o.district > mine.district || (o.district === mine.district && o.all > mine.all) : !played || (o.act || 0) > mine.act;
      if (theirs) return adopt(o, code, r.t);
      mem(CODE + '-t', String(r.t));
    }
    await push();
  } catch (e) { } finally { syncing = false; }
}
function autoSync() {
  if (!online) return;
  const touch = () => { if (!mem(CODE)) return; if (!dirty() && Date.now() - checked > 30e3) sync(); dirty(true); S.act = Date.now(); }; // avant de rejouer, on regarde s'il y a plus récent
  addEventListener('pointerdown', touch, true); addEventListener('keydown', touch, true);
  addEventListener('visibilitychange', () => sync(document.hidden)); addEventListener('pagehide', () => sync(true)); addEventListener('focus', () => sync()); addEventListener('online', () => sync());
  setInterval(() => { if (!document.hidden) sync(); }, SYNC_MS); sync();
}
function savePanel() {
  tuto('code');
  const sw = [['mus', 'Musique', 'note'], ['snd', 'Effets sonores', 'son'], ...(Hap.ok || Hap.ios ? [['vib', 'Vibrations', 'eclair']] : []), ['tut', 'Tutoriel', 'livre']], isOn = k => k === 'tut' ? !S.tutOff : S[k];
  const d = dialog('Paramètres', `<div class="sw">${sw.map(([k, n, ic]) => `<button role="switch" data-sw="${k}" aria-checked="${isOn(k)}">${icon(ic)}<span>${n}</span><i></i></button>`).join('')}</div><h3>Graphismes</h3><div class="gfx" role="group" aria-label="Graphismes">${[['auto', 'Auto'], ['fluide', 'Fluide'], ['beau', 'Très beau']].map(([k, n]) => `<button data-gfx="${k}" aria-pressed="${Gfx.mode === k}">${n}</button>`).join('')}</div><h3>Sauvegarde</h3><p>Ta partie s’enregistre toute seule sur cet appareil. ${online ? 'Avec un code, elle s’enregistre aussi en ligne toutes les 5 minutes et quand tu quittes : entre-le une fois sur tes autres appareils.' : `Ce code contient toute ta partie. Colle-le ici ou sur ${SITE} pour la reprendre.`}</p>
    ${online ? '<output id="cBig"></output><div class="row"><button class="go" id="cSave"></button><button id="cCopy">Copier le code</button></div>' : '<textarea id="cLong" readonly aria-label="Ton code de sauvegarde"></textarea><div class="row"><button class="go" id="cCopy">Copier le code</button></div>'}
    <p id="cMsg" role="status"></p>
    <label for="cIn">Reprendre une partie avec un code</label><div class="row in"><input id="cIn" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${online ? 'K7PM-3XQD' : 'Colle ton code'}"><button id="cLoad">Reprendre</button></div>
    <div class="row end"><button data-close>Fermer</button><button class="bad" id="cReset">Tout effacer</button></div>`);
  d.querySelectorAll('[data-sw]').forEach(b => b.onclick = () => { const k = b.dataset.sw; if (k === 'tut') { S.tutOff = !S.tutOff; tutKey = ''; } else { S[k] = !S[k]; sound(); } b.setAttribute('aria-checked', isOn(k)); Snd.tick(); save(); });
  d.querySelectorAll('[data-gfx]').forEach(b => b.onclick = () => { Gfx.set(b.dataset.gfx); Snd.tick(); d.querySelectorAll('[data-gfx]').forEach(q => q.setAttribute('aria-pressed', q === b)); });
  const $$ = q => d.querySelector(q), say = (t, bad) => { $$('#cMsg').textContent = t; $$('#cMsg').className = bad ? 'bad' : ''; };
  const show = () => { if (!online) { $$('#cLong').value = longCode(); return; } const c = mem(CODE); $$('#cBig').textContent = c ? pretty(c) : ''; $$('#cBig').hidden = $$('#cCopy').hidden = !c; $$('#cSave').textContent = c ? 'Enregistrer maintenant' : 'Créer mon code'; };
  show();
  if (online) {
    if (mem(CODE + '-t')) say('Dernier enregistrement : ' + new Date(+mem(CODE + '-t')).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }));
    $$('#cSave').onclick = async e => {
      const b = e.target; b.disabled = true; say('Enregistrement…'); save();
      try {
        const old = mem(CODE), r = await api({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: old, data: packState(S) }) });
        if (!r.ok) throw r; S.act = Date.now(); synced(r.code, r.t); dirty(false); show(); Snd.buy();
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
    if (ready) { S = ready.s; S.t = Date.now(); crews(true); hist = []; tool = 0; sound(); if (ready.code) { synced(ready.code, ready.t); dirty(false); } save(true); refresh(); d.close(); tell('Partie reprise', 'goal'); if (ready.away) back(ready.away); return; }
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
  let sure = false; $$('#cReset').onclick = e => { if (!sure) { sure = true; e.target.textContent = 'Oui, effacer ma partie'; return; } wiped = true; S = newState(); crews(true); hist = []; tool = 0; mem(CODE, null); mem(CODE + '-t', null); mem(CODE + '-auto', null); dirty(false); save(true); refresh(); d.close(); };
}

/* ---------- Dock ---------- */
const TOOLS = { arrache: ['Arracher', '#ff7a9a', 'Rend la moitié du prix'], croix: ['Croiser', '#ffd23f', ''] };
const TIP = { arrache: 'Touche une plante pour la retirer. Tu récupères la moitié de son prix', croix: 'Touche une plante : tu sauras ce qui manque pour un croisement, ou tu le forceras avec des éléments' };
const ui = { pots: [], pats: [], shelves: [], seeds: [], ups: {}, labs: {}, coll: {} };
let seedTab = 0; // 0 : graines de base, 1 : espèces créées
let aimKey = '';
function build() {
  const G = $('strip'), sw = document.createElement('button'); sw.id = 'swap'; sw.onclick = () => { seedTab ^= 1; Snd.tick(); refresh(); toSeed(); }; G.append(sw);
  G.addEventListener('wheel', e => { if (!DESK.matches || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; G.scrollLeft += e.deltaY; e.preventDefault(); }, { passive: false });
  [...BASE, ...LABP, ...HYB].forEach(k => {
    const P = PLANTS[k], b = document.createElement('button'); b.className = 'seed'; b.style.setProperty('--c', P.col); b.innerHTML = '<canvas width="30" height="33"></canvas><span></span><small></small><em></em>'; let hold = 0;
    const c = b.firstChild.getContext('2d'), s = SPR[k][STAGES - 1][2]; c.drawImage(s.A, 0, -7);
    // Appui long sur téléphone : la fiche. Sur grand écran, un simple clic suffit.
    b.onpointerdown = () => { b.long = 0; clearTimeout(hold); if (!DESK.matches && unlocked(S, k)) hold = setTimeout(() => { b.long = 1; tool = k; refresh(true); openFiche(k); }, 420); }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => clearTimeout(hold); b.oncontextmenu = e => e.preventDefault();
    b.onclick = () => { if (b.long) { b.long = 0; return; } if (DESK.matches && unlocked(S, k)) { openFiche(pick(k) ? k : -1); if (fiche < 0) tell(`${P.name} désélectionné${FEM(k) ? 'e' : ''} : tu récoltes sans planter`, '', 2600); return; } openFiche(-1); if (!unlocked(S, k)) { tell(`Prochaine graine à ${fmt(P.cost * BAL.unlock)} lumens produits dans ce quartier. Tu en es à ${fmt(S.run)}`); return; } tell(pick(k) ? `${P.name} : ${P.info[0].toLowerCase() + P.info.slice(1)} · ${fmt(valOf(S, k))} lm toutes les ${clock(P.time)}${needy(k) ? `, et ${onlyIf(k)}` : ''}. ${usesOf(k).length ? 'Appui long : ses croisements' : ''}` : `${P.name} désélectionné${FEM(k) ? 'e' : ''} : tu récoltes sans planter`, '', 2600); };
    G.append(b); ui.seeds[k] = b;
  });
  POTS.forEach((q, n) => { const b = document.createElement('button'); b.className = 'seed pot'; b.dataset.tool = 'pot' + n; b.hidden = true; b.style.setProperty('--c', q.col); b.innerHTML = `${icon('fiole')}<span>${q.name.split(/ d[e’]/)[0]}</span><small></small>`; b.onclick = () => { openFiche(-1); if (pick('pot' + n)) tell(`${q.name}. ${q.info}`, 'goal', 5000); }; G.append(b); ui.pots.push(b); });
  { const b = document.createElement('button'); b.id = 'allS'; b.className = 'seed'; b.hidden = true; b.innerHTML = '<strong></strong><small></small>'; b.onclick = () => { allSeeds = !allSeeds; Snd.tick(); refresh(); }; G.append(b); } ui.off = new Set(); ui.order = BASE;
  for (const t in TOOLS) { const b = document.createElement('button'); b.className = 'tool'; b.dataset.tool = t; b.style.setProperty('--c', TOOLS[t][1]); b.innerHTML = `${icon(t)}<span>${TOOLS[t][0]}</span>`; b.onclick = () => { $('tools').classList.remove('ouvert'); if (pick(t)) tell(TIP[t] + `. Retouche ${TOOLS[t][0]} pour le désélectionner`, '', 5000); else tell(`${TOOLS[t][0]} désélectionné : tu peux récolter`, '', 2200); }; $('tpop').insertBefore(b, $('bPause')); }
  $('bTools').onclick = () => { Snd.tick(); $('tools').classList.toggle('ouvert'); };
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#tools')) $('tools').classList.remove('ouvert'); });
  $('bPlan').innerHTML = `${icon('seve')}<span>Replanter</span>`; $('bPlan').onclick = () => { const q = replant(S, tool, R.guide ? R.guide.spot : -1); tuto('replanter'); q.at.forEach(i => { const c = PLANTS[S.grid[i].k].col; wave(i, c); burst(i, c, 6); }); q.n ? Snd.buy() : Snd.no(); tell(q.n ? `${plur(q.n, 'plante')} en place${q.left ? `. Il en reste ${q.left}, la prochaine coûte ${fmt(q.need)} lumens` : ''}` : `Il te faut ${fmt(q.need)} lumens pour la prochaine plante`, q.n ? 'goal' : 'warn', 3000); save(); };
  $('bPause').onclick = () => { if (floorCount(S) > 1) return droneBoard(); togglePause(); };
  const togglePause = () => { tuto('pause'); S.pause = !S.pause; Snd.tone(S.pause ? 500 : 330, .2, .06, 'triangle', S.pause ? 250 : 660); tell(S.pause ? 'Drones en pause : ils ne récoltent plus, même hors ligne' : 'Les drones reprennent le travail', '', 2800); save(); };
  ui.togglePause = togglePause;
  // herbier : une fiche par hybride, avec un seul parent dévoilé tant qu'il n'est pas trouvé
  const icn = (k, w, h) => { const c = mk(w, h); c.getContext('2d').drawImage(SPR[k][STAGES - 1][2].A, (w - PW) / 2, h - OY - 2); return c; };
  const gens = ['Première', 'Deuxième', 'Troisième', 'Quatrième'].map((n, i) => [n + ' génération', HYB.filter(k => genOf(k) === i + 1 && k < 90)]).concat([['Plantes des villes', HYB.filter(k => PLANTS[k].need.some(c => c[0] === 'city'))], ['Naissances secrètes', HYB.filter(k => k >= 90 && !PLANTS[k].need.some(c => c[0] === 'city'))], ['Plantes de labo', LABP], ['Graines', BASE]]);
  Herb.build(gens); HYB.forEach(k => { const s = icn(k, 26, 26); s.style.setProperty('--c', PLANTS[k].col); $('coll').append(s); ui.coll[k] = s; });
  $('aim').onclick = () => { const k = aimOf(S, setElsewhere(S)); openPanel(panel === 'herbier' ? null : 'herbier'); if (panel && k >= 0) Herb.open(k); }; $('born').onclick = () => Reveal.tap();
  $('ordX').innerHTML = icon('arrache'); let skip = 0;
  $('ordX').onclick = () => { if (performance.now() - skip < 3000) { endOrder(S, 25); tell('Quête passée, une autre arrive bientôt'); } else { skip = performance.now(); tell('Touche encore la croix pour passer cette quête'); } };
  $('ordN').onclick = () => { if (S.ord) tell(`${HOW[S.ord.type](S.ord)}. Récompense : ${prize(S.ord)}`, 'goal', 8000); };
  const row = (box, k, o, fn) => { const b = document.createElement('button'); b.className = 'up'; b.innerHTML = `<span class="ic2">${icon(k)}</span><strong>${o.name}</strong><small>${o.info}</small><span class="pips"></span><em></em><i></i>`; b.onclick = fn; box.append(b); return b; };
  // Un seul menu : le billet de train quand la ville est prête, les rayons payés en lumens, puis ceux payés en graines mutantes.
  const A = $('atelier'), nav = document.createElement('div'); nav.id = 'rayons'; A.append(nav);
  A.insertAdjacentHTML('beforeend', '<button id="ticket" hidden></button>');
  const shelf = (title, ic, note) => { const h = document.createElement('h4'); h.innerHTML = `<span>${title}</span><small>${note}</small>`; A.append(h); const b = document.createElement('button'); b.innerHTML = `${icon(ic)}<span>${title === 'Pour toujours' ? 'À vie' : title}</span><b class="dot" hidden></b>`; b.setAttribute('aria-label', title); b.setAttribute('aria-current', !ui.shelves.length); b.onclick = () => { Snd.tick(); A.scrollTo({ top: h.offsetTop - nav.offsetHeight - 4, behavior: calm ? 'auto' : 'smooth' }); }; nav.append(b); ui.shelves.push({ h, b }); return b; };
  A.addEventListener('scroll', () => { let on = 0; ui.shelves.forEach((q, i) => { if (q.h.offsetTop - nav.offsetHeight - 30 <= A.scrollTop) on = i; }); if (A.scrollTop + A.clientHeight >= A.scrollHeight - 4) on = ui.shelves.length - 1; ui.shelves.forEach((q, i) => q.b.setAttribute('aria-current', i === on)); }, { passive: true });
  for (const [title, list, ic] of SHELVES) { shelf(title, ic, 'pour cette ville'); for (const k of list) ui.ups[k] = row(A, k, UPGRADES[k], () => { if (!buyUp(S, k)) return Snd.no(); if (k === 'drone' && S.crew) tell('Nouveau drone au repos : place-le avec le bouton Drones', 'goal', 4000); const big = techsOf(k).filter(t => t.at === lvl(S, k))[0]; bought(ui.ups[k], k, big); refresh(); save(); if (k === 'etage') { openPanel(null); lift(floorCount(S) - 1); Snd.gold(); return; } setTimeout(() => gearPop(big ? big.k : k, !!big), 90); if (big) { Snd.gold(); R.pulse = .8; tell(`Mutation technologique : ${big.name}. ${big.info[0].toUpperCase() + big.info.slice(1)}`, 'goal', 6000); } else Snd.buy(); }); }
  shelf('Pour toujours', 'seve', 'payé en graines mutantes'); const L = document.createElement('div'); L.id = 'labo'; A.append(L); L.innerHTML = '<div class="surge"><p id="sTxt"></p><button class="big" id="sGo"></button><button id="sFilm" hidden>Revoir la ville illuminée</button></div><p class="mut" id="mTxt"></p>';
  $('sGo').onclick = $('ticket').onclick = askSurge; $('sFilm').onclick = () => cityFilm();
  $('fSkip').onclick = e => { e.stopPropagation(); Film.skip(); }; $('fOk').onclick = () => Film.stop();
  $('film').onclick = e => { if (e.target.id === 'fCv' && Film.i < Film.list.length - 1) Film.cut(); };
  for (const k in LAB) ui.labs[k] = row(L, k, LAB[k], () => { if (buyLab(S, k)) { bought(ui.labs[k], k); Snd.buy(); refresh(true); save(true); } else Snd.no(); });
  Labo.build(); $('pol').onclick = () => labOpen(S) ? openPanel(panel === 'chimie' ? null : 'chimie') : tell(`Tes éléments : ${ELEMS.map((e, i) => S.el[i] ? `${S.el[i]} ${e[0]}` : '').filter(Boolean).join(', ')}. Le Labo ouvre dans la deuxième ville`, 'goal', 6000);
  document.querySelectorAll('.menu').forEach(b => b.insertAdjacentHTML('afterbegin', icon({ atelier: 'main', herbier: 'livre', chimie: 'fiole' }[b.dataset.tab]))); $('lIc').innerHTML = icon('ampoule');
  $('lum').onclick = () => { const L = lit(S), to = Film.where(S.district + 1); tell(L < 1 ? `Ville rallumée à ${Math.floor(L * 100)} %. Chaque récolte rallume des immeubles. À 100 %, le train part pour ${to}` : `La ville brille à 100 % : prends le train pour ${to} dans l’Atelier`, 'goal', 6000); };
  document.querySelectorAll('.menu').forEach(b => b.onclick = () => openPanel(panel === b.dataset.tab ? null : b.dataset.tab));
  // Téléphone debout : un seul bouton. Il ouvre l'onglet qui a du nouveau, sinon le dernier vu.
  $('bMenu').insertAdjacentHTML('afterbegin', icon('livre'));
  $('bMenu').onclick = () => { const vu = k => { const b = document.querySelector(`nav [data-tab=${k}]`); return b && !b.hidden; }, neuf = [...document.querySelectorAll('.menu')].find(b => !b.hidden && !b.querySelector('.dot').hidden); openPanel(neuf ? neuf.dataset.tab : vu(dernier) ? dernier : 'atelier'); };
  document.querySelectorAll('nav [data-tab]').forEach(b => b.onclick = () => openPanel(panel === b.dataset.tab ? null : b.dataset.tab));
  // toucher à côté du panneau le referme ; sur la serre, ce premier appui ne fait que ça
  document.addEventListener('pointerdown', e => { if (!panel || e.target.closest('#panel, .menu, #bMenu, #pol, #lum, #now, #floors, dialog, #born, #film')) return; if (e.target.id === 'view') { e.stopPropagation(); e.preventDefault(); } openPanel(null); }, true);
  $('sea').onclick = () => sky();
  $('tK').onclick = () => S.cli && tell(`Guirlande demandée : ${bouquet(S.cli)}`, 'goal', 4000);
  $('tOk').onclick = () => { if (nowG && nowG.f) nowG.f(); goals(); }; $('tStop').onclick = unfollow; $('tX').onclick = () => { more = !more; Snd.tick(); goals(); fitCard(); };
  $('bClose').innerHTML = icon('arrache'); $('bClose').onclick = () => openPanel(null);
  if (document.fullscreenEnabled) { const f = $('bFull'); f.hidden = false; f.innerHTML = icon('plein'); f.onclick = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (matchMedia('(pointer:coarse)').matches && screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } } catch (e) { } }; }
  addEventListener('pointerdown', () => { Snd.wake(); if (S.mus && Snd.c) Mus.start(Snd.c); }, true);
  document.addEventListener('visibilitychange', () => { if (Snd.c) document.hidden ? Snd.c.suspend() : Snd.c.resume(); });
  $('bSet').onclick = savePanel; $('bSet').innerHTML = icon('reglage'); $('bGift').innerHTML = icon('cadeau') + '<b hidden></b>'; $('bGift').onclick = gifts; $('bZap').innerHTML = icon('eclair'); $('bZap').onclick = zapAll; $('perk').onclick = () => { const q = perkOf(S); tell(`${q[0]} : ${q[1][0].toLowerCase() + q[1].slice(1)}`, 'goal', 5000); };
}
// Achat : la ligne s'illumine, l'icône saute, le nouveau niveau claque et des étincelles partent vers le prix.
const GAIN = { engrais: '+12 % récoltes', nutri: '+7 % pousse', bobine: '+1 plante', rotor: '+15 % vitesse, +1 plante',  drone: '+1 drone', terrasse: 'serre agrandie', etage: 'nouvel étage', seve: '+25 % récoltes', racine: '+12 % pousse', halo: '+12 % lumière', mutation: '+1 % chance', memoire: '+1 drone', eclair: 'départ x5' };
function bought(b, k, big) {
  const n = lvl(S, k) || lab(S, k); b.classList.remove('achat', 'mute'); void b.offsetWidth; b.classList.add('achat'); if (big) b.classList.add('mute');
  const f = document.createElement('span'); f.className = 'plus'; f.textContent = big ? big.name : GAIN[k] || `niveau ${n}`; b.append(f); setTimeout(() => f.remove(), 1100);
  const w = $('lm'); w.classList.remove('paye'); void w.offsetWidth; w.classList.add('paye'); if (calm) return;
  for (let i = 0; i < (big ? 26 : 12); i++) { const p = document.createElement('u'), a = Math.random() * 6.28, d = 18 + Math.random() * (big ? 70 : 38); p.style.background = i % 3 ? 'var(--ye)' : '#ffffff'; b.append(p); p.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d * .7 + 14}px)`, opacity: 0 }], { duration: 420 + Math.random() * 380, easing: 'steps(9)' }).onfinish = () => p.remove(); }
}
let panel = null;
/* ---------- Fiche d'une plante : ce qu'elle permet de créer ---------- */
let fiche = -1, ficheKey = '';
const usesOf = k => HYB.filter(h => PLANTS[h].from.includes(k)), mateOf = (h, k) => { const [a, b] = PLANTS[h].from; return a === k ? b : a; };
function openFiche(k) { fiche = k; ficheKey = ''; $('fiche').hidden = k < 0; drawFiche(); if (k >= 0) $('fiche').scrollTop = 0; }
function drawFiche() {
  const k = fiche; if (k < 0) return; const P = PLANTS[k], got = h => S.found.includes(h), rank = h => got(h) ? 2 : unlocked(S, mateOf(h, k)) ? 0 : 1, l = usesOf(k).sort((a, b) => rank(a) - rank(b)), done = l.filter(got).length, key = [k, S.aim, S.district, fmt(seedCost(S, k)), l.map(rank).join('')].join('|');
  if (key === ficheKey) return; ficheKey = key; const el = $('fiche'), cv = (q, c = '') => `<canvas width="30" height="30" data-k="${q}" class="${c}"></canvas>`; el.style.setProperty('--c', P.col);
  el.innerHTML = `<div class="fh">${cv(k)}<div><h2>${P.name}</h2><p><b>${fmt(seedCost(S, k))}</b> lumens · pousse en ${clock(P.time)}</p></div><button id="fX" aria-label="Fermer la fiche">${icon('arrache')}</button></div><p>${P.info}${needy(k) ? `. ${FEM(k) ? 'Elle' : 'Il'} ${onlyIf(k)}` : ''}</p>${P.lab ? '<p class="ne">Assemblée au Labo</p>' : isBase(k) ? '' : `<p class="ne">Née de ${P.from.map(p => PLANTS[p].name).join(' + ')}</p>`}`
    + (l.length ? `<h3>Sert à créer <span>${done}/${l.length}</span></h3>${l.map(h => { const m = mateOf(h, k), r = rank(h), need = recipe(h).map(condText), n = need.length ? 'Il faut : ' + need.join(', ') : 'Côte à côte, sans autre condition'; return `<button class="use r${r}" data-h="${h}" ${r ? 'aria-disabled="true"' : `aria-pressed="${S.aim === h}"`}><span class="duo">${cv(m, r === 1 ? 'nuit' : '')}<i>${r === 2 ? '✓' : '→'}</i>${cv(h, r === 2 ? '' : 'nuit')}</span><span class="tx"><strong>${r === 2 ? PLANTS[h].name : r === 1 ? '+ plante à découvrir' : '+ ' + PLANTS[m].name}</strong><small>${r === 2 ? `Déjà créée avec ${PLANTS[m].name}` : r === 1 ? (isBase(m) ? 'Une graine que tu n’as pas encore' : 'Une espèce à créer d’abord') : n}</small>${r ? '' : `<em>${S.aim === h ? 'Suivie. Touche pour arrêter' : 'Me guider'}</em>`}</span></button>`; }).join('')}` : '<h3>Ne sert à aucun croisement</h3>');
  el.querySelectorAll('canvas').forEach(c => { const x = c.getContext('2d'); x.drawImage(SPR[c.dataset.k][STAGES - 1][2].A, 0, 30 - OY - 1); if (c.className) { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#3f7486'; x.fillRect(0, 0, 30, 30); } });
  $('fX').onclick = () => { openFiche(-1); Snd.tick(); };
  el.querySelectorAll('.use.r0').forEach(b => b.onclick = () => { const h = +b.dataset.h; if (S.aim === h) return unfollow(), openFiche(h); S.aim = h; Snd.tick(); save(); if (S.aim === h) openFiche(-1); goals(); refresh(true); });
}
let dernier = 'atelier';
// Un bouton rangé dans « Menu » est désigné par ce dernier.
const visible = q => { const e = document.querySelector(q); return e && e.matches('.menu') && !e.offsetParent ? $('bMenu') : e; };
function openPanel(k) {
  if (k === 'carnet') tuto('carnet');
  panel = k; if (k) dernier = k; $('panel').hidden = !k; Snd.tick();
  document.querySelectorAll('.menu').forEach(b => b.setAttribute('aria-expanded', b.dataset.tab === k));
  if (k) document.querySelectorAll('nav [data-tab]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.tab === k); $(b.dataset.tab).hidden = b.dataset.tab !== k; });
  refresh(); if (k === 'chimie') Labo.open(); if (k === 'herbier') Herb.enter();
}
// Un appui sélectionne, un second désélectionne. Rien de sélectionné (null) : on récolte et on accélère, sans planter.
// Rend vrai si l'élément vient d'être sélectionné.
function pick(t) { tool = tool === t ? null : t; mark = -1; Snd.tick(); refresh(true); return tool !== null; }
// Petits crans sous le nom : jusqu'à la mutation, puis jusqu'au maximum.
function pips(b, n, k) { const t = UPGRADES[k] && techsOf(k).find(q => q.at > n), max = (UPGRADES[k] || LAB[k]).max, to = t ? t.at : max || 0, el = b.querySelector('.pips'), key = n + '/' + to; if (el.dataset.k === key) return; el.dataset.k = key; el.innerHTML = to && to <= 15 ? Array.from({ length: to }, (_, i) => `<b class="${i < n ? 'on' : ''}${t && i === t.at - 1 ? ' star' : ''}"></b>`).join('') : ''; }
const set = (el, t) => { if (el.textContent !== t) el.textContent = t; };
// Amène à l'écran la graine choisie, ou la plus chère que l'on peut s'offrir : la liste devient longue.
function toSeed() {
  const box = $('strip'), l = (seedTab ? [...LABP, ...HYB] : BASE).filter(k => unlocked(S, k)), k = l.includes(tool) ? tool : l.filter(q => seedCost(S, q) <= S.lm).pop() ?? l[0]; if (k === undefined) return;
  const b = ui.seeds[k]; box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, top: b.offsetTop - (box.clientHeight - b.offsetHeight) / 2 });
}
// Une graine découverte est un événement : grand écran, et les croisements qu'elle ouvre.
function seedFound(k, Q) {
  const ways = HYB.filter(h => PLANTS[h].from.includes(k) && !S.found.includes(h)).map(h => PLANTS[h].from.find(p => p !== k)).filter(p => unlocked(S, p)).map(p => PLANTS[p].name);
  Reveal.show(k, { kind: 'graine', top: `Nouvelle graine, ${S.seen} sur ${BASE.length}`, name: Q.name, info: Q.info + `. Pousse en ${clock(Q.time)}${needy(k) ? ' et ' + onlyIf(k) : ''}`, count: ways.length ? `À essayer à côté : ${ways.join(', ')}` : `${fmt(Q.cost)} lumens pour en planter une` });
}
// Ordre de la barre de graines : celles qui servent maintenant, puis les meilleures qu'on peut payer, puis les prochaines.
// Les trop faibles et les trop chères sont rangées derrière le dernier bouton. L'ordre ne bouge pas sous le doigt : il est revu quand la partie change, sinon toutes les 15 s.
let allSeeds = false, seedKey = '', seedAt = 0;
function planSeeds() {
  const o = S.ord, key = [seedTab, S.seen, S.found.length, S.aim, S.district, allSeeds, o ? o.type + o.need.map(n => n.k) : '', S.lm < 100].join('|'), T = performance.now(); if (key === seedKey && (T < seedAt || $('strip').matches(':hover'))) return; const moved = key !== seedKey; seedKey = key; seedAt = T + 15e3;
  const l = (seedTab ? [...LABP, ...HYB] : BASE).filter(k => unlocked(S, k)), need = new Set(), cost = k => PLANTS[k].cost;
  if (S.aim >= 0 && !S.found.includes(S.aim)) { PLANTS[S.aim].from.forEach(k => need.add(k)); if (R.guide) R.guide.cells.forEach(q => need.add(q.k)); } if (o) for (const n of o.need) if (n.k !== undefined) (o.type === 'espece' ? PLANTS[n.k].from : [n.k]).forEach(k => need.add(k));
  const can = l.filter(k => !need.has(k) && seedCost(S, k) <= S.lm).sort((a, b) => cost(b) - cost(a)), next = l.filter(k => !need.has(k) && seedCost(S, k) > S.lm).sort((a, b) => cost(a) - cost(b)), best = can.length ? cost(can[0]) : 0, off = [...can.filter((k, i) => i > 3 && cost(k) < best / 60), ...next.slice(4)];
  ui.order = [...l.filter(k => need.has(k)), ...can, ...next]; ui.off = new Set(allSeeds || l.length < 7 ? [] : off); if (moved) $('strip').scrollTo({ left: 0, top: 0 }); ui.order.forEach((k, i) => { ui.seeds[k].style.order = i + 1; ui.seeds[k].classList.toggle('utile', need.has(k)); });
  const b = $('allS'); b.hidden = l.length < 7 || !allSeeds && !off.length; set(b.firstChild, allSeeds ? 'Moins' : `+${off.length}`); set(b.lastChild, allSeeds ? 'de graines' : 'autres');
}
function refresh() {
  set($('lm'), fmt(S.lm)); drawFiche();
  { const at = fiche >= 0 ? fiche : typeof tool === 'number' ? tool : -1, mates = new Set(at < 0 ? [] : usesOf(at).filter(h => !S.found.includes(h)).map(h => mateOf(h, at))); [...BASE, ...LABP, ...HYB].forEach(k => { const b = ui.seeds[k], n = unlocked(S, k) ? usesOf(k).filter(h => !S.found.includes(h)).length : 0; b.classList.toggle('pair', mates.has(k)); set(b.children[3], n ? String(n) : ''); }); }
  const r = hist.length > 1 ? (S.all - hist[0][1]) / Math.max(1, (performance.now() - hist[0][0]) / 1000) : 0;
  set($('rate'), r > .05 ? '+' + fmt(r) + '/s' : '');
  const L = lit(S); set($('dist'), DISTRICTS[S.district % DISTRICTS.length].name + (S.district >= DISTRICTS.length ? ' ' + (1 + S.district / DISTRICTS.length | 0) : '')); set($('pct'), Math.floor(L * 100) + ' %'); $('bar').style.width = L * 100 + '%';
  { const nx = DISTRICTS[(S.district + 1) % DISTRICTS.length].name, B = $('lum'); if ($('next').dataset.k !== nx) { $('next').dataset.k = nx; $('next').innerHTML = icon('train') + `<span>${nx}</span>`; } B.classList.toggle('plein', L >= 1); $('gift').hidden = S.pal >= STEPS; $('gift').style.left = Math.min(STEPS, S.pal + 1) / STEPS * 100 + '%'; }
  { const hot = S.frenzy > 0, F = $('fev'); $('app').classList.toggle('fievre', hot); const T = performance.now(); if (ui.fev !== undefined && S.fev > ui.fev + .001) ui.fevT = T + 4000; ui.fev = S.fev; F.hidden = !hot && !(T < ui.fevT); /* visible pendant la floraison, et un instant quand un circuit la remplit */ F.classList.toggle('on', hot); F.querySelector('b').style.width = (hot ? Math.min(1, S.frenzy / BAL.feverT) : S.fev) * 100 + '%'; set(F.firstChild, hot ? `Floraison x3 · ${Math.ceil(S.frenzy)} s` : 'Floraison'); }
  { // les boutons apparaissent quand ils servent
    const old = S.district > 0, h = holes(S, tool, R.guide ? R.guide.spot : -1).length; $('sea').hidden = !has(S, 'saison'); $('nCar').hidden = !old && !S.pats.length && S.tal < 0; document.querySelector('.menu[data-tab=herbier]').hidden = !old && S.seen < 3 && !S.found.length; document.querySelector('[data-tool=arrache]').hidden = !old && S.seen < 4; document.querySelector('[data-tool=croix]').hidden = !old && !S.found.length; $('bGift').hidden = !old && !S.caps && S.harv < 40; $('bPlan').hidden = !(S.harv > 10 && h > 1); }
  { const on = lvl(S, 'foudre') > 0, c = S.ch || 0, z = $('bZap'); z.hidden = !on; z.style.setProperty('--p', c * 100 + '%'); z.classList.toggle('pret', c >= 1); z.setAttribute('aria-label', `Condensateur, ${Math.floor(c * 100)} %`); const q = perkOf(S), B = $('perk'); if (B.dataset.k !== q[0]) { B.dataset.k = q[0]; B.innerHTML = icon(q[2]) + `<span>${q[0]}</span>`; B.setAttribute('aria-label', `Avantage de la ville : ${q[0]}`); } }
  planSeeds();
  ui.seeds.forEach((b, k) => {
    const lock = !unlocked(S, k), c = seedCost(S, k); b.classList.toggle('lock', lock); b.classList.toggle('poor', c > S.lm); b.setAttribute('aria-pressed', tool === k); b.classList.toggle('sais', !lock && mood(S, k) > 0 && seasonOf(k) >= 0); b.style.setProperty('--s', SEASONS[S.sea.i][1]);
    const nx = BASE.indexOf(k) - S.seen; b.hidden = (lock && nx !== 0) || isBase(k) !== !seedTab || !lock && ui.off.has(k) && tool !== k && !b.classList.contains('pair'); if (nx === 0 && isBase(k)) b.style.setProperty('--p', Math.min(100, S.run / PLANTS[k].cost / BAL.unlock * 100) + '%');
    const mv = mastery(S, k); b.style.setProperty('--w', lock ? '0%' : (mv < 3 ? (S.xp[k] || 0) / mastNeed(k, mv) * 100 : 100) + '%'); b.style.setProperty('--m', MASTERY[Math.min(2, mv)][1]);
    set(b.children[1], lock ? 'Bientôt' : PLANTS[k].name); set(b.children[2], lock ? Math.floor(S.run / PLANTS[k].cost / BAL.unlock * 100) + ' %' : fmt(c));
  });
  const crea = S.found.length + LABP.filter(k => unlocked(S, k)).length; if (!crea) seedTab = 0; $('swap').hidden = !crea; const sk0 = seedTab + '|' + crea; if ($('swap').dataset.k !== sk0) { $('swap').dataset.k = sk0; $('swap').innerHTML = `<b class="${seedTab ? '' : 'on'}">Graines</b><b class="${seedTab ? 'on' : ''}">Créées</b>`; $('swap').setAttribute('aria-label', seedTab ? 'Montrer les graines' : 'Montrer les espèces créées'); }
  document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', tool === b.dataset.tool));
  { const l = [...document.querySelectorAll('.menu')].filter(b => !b.hidden); $('menus').classList.toggle('groupe', l.length > 1); $('bMenu').querySelector('.dot').hidden = !l.some(b => !b.querySelector('.dot').hidden); }
  { const b = $('bTools'), t = TOOLS[tool] ? tool : droneCount(S) && S.pause ? 'pause' : '', any = [...$('tpop').children].some(e => !e.hidden); b.hidden = !any; if (b.dataset.k !== t) { b.dataset.k = t; b.innerHTML = icon(t || 'bobine') + `<span>${TOOLS[t] ? TOOLS[t][0] : t ? 'En pause' : 'Outils'}</span>`; } b.setAttribute('aria-pressed', !!t); }
  if (ui.seen !== undefined && S.seen > ui.seen) { seedTab = 0; const b = ui.seeds[BASE[S.seen - 1]]; b.hidden = false; $('strip').scrollTo({ left: b.offsetLeft - $('strip').clientWidth + b.offsetWidth + 8, top: b.offsetTop - $('strip').clientHeight + b.offsetHeight + 8, behavior: calm ? 'auto' : 'smooth' }); b.classList.add('neuf'); setTimeout(() => b.classList.remove('neuf'), 4000); const Q = PLANTS[BASE[S.seen - 1]]; seedFound(BASE[S.seen - 1], Q); } ui.seen = S.seen;
  let any = false, anyL = false;
  for (const k in ui.ups) { const b = ui.ups[k], c = upCost(S, k), n = lvl(S, k); b.hidden = !!UPGRADES[k].req && !lvl(S, UPGRADES[k].req); b.disabled = c > S.lm; any = any || c <= S.lm; set(b.querySelector('i'), 'niv. ' + n); set(b.querySelector('em'), c === Infinity ? 'Max' : fmt(c)); pips(b, n, k); const T = techsOf(k), t = T.find(q => q.at > n); if (T.length) { set(b.querySelector('small'), UPGRADES[k].info + (t ? ` · niv. ${t.at} : ${t.info}` : '')); b.classList.toggle('tech', T.some(q => q.at <= n)); } }
  for (const k in ui.labs) { const b = ui.labs[k], c = labCost(S, k), n = lab(S, k); b.disabled = c > S.mut; anyL = anyL || c <= S.mut; set(b.querySelector('i'), 'niv. ' + n); set(b.querySelector('em'), c === Infinity ? 'Max' : c + (c > 1 ? ' graines' : ' graine')); pips(b, n, k); }
  { const can = l => l.some(b => !b.disabled); SHELVES.forEach(([, l], i) => { ui.shelves[i].b.querySelector('.dot').hidden = !can(l.map(k => ui.ups[k])); }); ui.shelves[ui.shelves.length - 1].b.querySelector('.dot').hidden = !(anyL || mutGain(S)); }
  const g = mutGain(S), dots = (k, on) => document.querySelectorAll(`[data-tab=${k}] .dot`).forEach(d => { d.hidden = !on; }); dots('herbier', Herb.tick() && panel !== 'herbier'); dots('atelier', any || anyL || g); $('ticket').hidden = !g; set($('ticket'), g ? `Ville rallumée : prendre le train, +${g} graine${g > 1 ? 's' : ''} mutante${g > 1 ? 's' : ''}` : '');
  $('sFilm').hidden = lit(S) < 1; $('sGo').disabled = !g; set($('sGo'), g ? `Prendre le train : +${g} graine${g > 1 ? 's' : ''}` : `Ville rallumée à ${Math.floor(L * 100)} %`);
  set($('sTxt'), g ? 'Le quartier est rallumé. Prends le train de nuit et recommence plus loin, plus fort.' : `Produis ${fmt(goalOf(S))} lumens dans ce quartier pour rejoindre la ville suivante et gagner des graines mutantes. Tu en es à ${fmt(S.run)}.`);
  set($('mTxt'), `Tu as ${S.mut} graine${S.mut > 1 ? 's' : ''} mutante${S.mut > 1 ? 's' : ''}. Ces bonus te suivent de ville en ville.`);
  { const n = elSum(S), top = S.el.map((c, e) => [c, e]).filter(q => q[0]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(q => q[1]).sort((a, b) => a - b), key = n + '|' + top; $('pol').hidden = !S.elS; if ($('pol').dataset.n !== key) { $('pol').dataset.n = key; $('pol').innerHTML = (top.length ? top : [0]).map(e => elIcon(e)).join('') + `<b>${fmt(n)}</b>`; } }
  { const on = labOpen(S); document.querySelectorAll('[data-tab=chimie]').forEach(b => { b.hidden = !on; }); $('panel').classList.toggle('avecLabo', on); if (panel === 'chimie') Labo.draw(); dots('chimie', on && RECIPES.some(q => !made(S, q.id) && (S.near[q.id] || {}).n === 2) && panel !== 'chimie' && elSum(S) > 60); ui.pots.forEach((b, n) => { b.hidden = !S.pot[n]; set(b.lastChild, 'x' + S.pot[n]); }); if (typeof tool === 'string' && tool.startsWith('pot') && !S.pot[+tool[3]]) { tool = null; document.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', false)); } }
  drawFloors(); drawAim(); if (panel === 'carnet') drawCarnet();
  { const q = SEASONS[S.sea.i]; if ($('sea').dataset.k !== q[2]) { $('sea').dataset.k = q[2]; $('sea').innerHTML = icon(q[2]); $('sea').style.color = q[1]; $('sea').setAttribute('aria-label', 'Saison : ' + q[0]); } }
  { const b = $('bPause'), k = droneCount(S) ? S.pause ? 'pause' : 'drone' : ''; if (b.dataset.k !== k) { b.dataset.k = k; b.hidden = !k; if (k) { b.innerHTML = icon(k) + `<span>${S.pause ? 'En pause' : 'Drones'}</span>`; b.setAttribute('aria-pressed', S.pause); } } }
  drawOrder();
  $('wx').hidden = !S.wx; if (S.wx) { set($('wx'), `${WEATHER[S.wx.k].name} ${Math.ceil(S.wx.t)} s`); $('wx').style.color = WEATHER[S.wx.k].col; }
  Mus.lit = Math.pow(L, 1.1); Mus.go(S.district % SONGS.length);
  const m = $('msg'); if (warn && performance.now() < warn.t) { set(m, warn.s); m.className = warn.c; } else { set(m, ''); }
}
// Objectif permanent : l'espèce visée en ombre chinoise, ses étapes cochées en direct, et toute la collection.
const stepsHtml = t => t.steps.map(o => `<span class="${o.ok ? 'ok' : ''}">${o.t}</span>`).join('');
function drawAim() {
  const k = aimOf(S, setElsewhere(S)), n = S.found.length, t = k >= 0 ? track(S, k, BR) : null, live = t && t.grow > 0, key = k + '|' + S.aim + '|' + !!S.ord + '|' + n + '|' + (t ? stepsHtml(t) : '') + live;
  $('aBar').style.width = (t ? live ? t.grow * 100 : t.done / t.steps.length * 100 : 100) + '%'; $('aim').classList.toggle('live', !!live);
  if (key !== aimKey) {
    aimKey = key; const c = $('aCv').getContext('2d'); c.clearRect(0, 0, 30, 28); if (k >= 0) c.drawImage(SPR[k][STAGES - 1][2].A, 0, 28 - OY - 1);
    $('aim').style.setProperty('--c', k >= 0 ? PLANTS[k].col : '#ffd23f'); $('aim').classList.toggle('pin', k >= 0 && k === S.aim); set($('aLab'), k >= 0 && k === S.aim ? 'Espèce suivie' : S.ord && S.ord.type === 'espece' && !S.ord.need[0].d ? 'Espèce demandée' : 'Prochaine espèce'); set($('aName'), k < 0 ? 'Collection complète' : live ? 'Naissance en cours' : t.done === t.steps.length ? 'Tout est réuni' : PLANTS[k].from.map(p => unlocked(S, p) ? PLANTS[p].name.split(/[- ]/)[0] : '?').join(' + '));
    set($('aN'), `${n}/${HYB.length}`); $('aSteps').innerHTML = t ? stepsHtml({ steps: [...t.steps].sort((a, b) => a.ok - b.ok) }) : '';
    { const at = Math.max(0, Math.min(HYB.length - 12, (k < 0 ? HYB.length : HYB.indexOf(k)) - 6)); HYB.forEach((q, i) => { ui.coll[q].hidden = i < at || i >= at + 12; }); } // douze silhouettes autour de l'espèce visée
    for (const q of HYB) ui.coll[q].className = S.found.includes(q) ? 'got' : q === k ? 'now' : '';
  }
  if (panel === 'herbier') Herb.draw();
}
// Défi du jour, capsules et décorations
const clock = t => t < 60 ? `${t < 10 ? t.toFixed(1).replace('.', ',') : Math.round(t)} s` : `${Math.floor(t / 60)} min${Math.round(t % 60) ? ' ' + Math.round(t % 60) + ' s' : ''}`;
const onlyIf = k => { const t = needText(k); return `ne pousse ${/^[aàe]/.test(t) ? 'qu’' : 'que '}${t}`; };
const plur = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
const today = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
const PRIZE = {
  deco: p => ({ name: DECOS[p.k], info: 'Nouvelle décoration, posée sur le rebord de ta serre', deco: p.k, col: '#ff8fd0' }), pollen: p => ({ name: `${plur(p.n, 'élément')}`, info: 'À garder pour le Labo, ou pour forcer un croisement', icon: 'fiole', col: '#ffd23f' }),
  lumens: p => ({ name: `${fmt(p.n)} lumens`, info: 'Le courant repart', icon: 'eclair', col: '#3df5ff' }), graine: () => ({ name: 'Trois graines rares', info: 'Tes trois prochaines récoltes repousseront en variante', icon: 'mutation', col: '#ffd84a' }),
  frenesie: () => ({ name: 'Floraison', info: 'Tout pousse trois fois plus vite pendant 40 s', icon: 'luciole', col: '#ffb340' }), mutante: () => ({ name: 'Graine mutante', info: 'À dépenser dans l’Atelier, rayon « Pour toujours »', icon: 'seve', col: '#ff4fa8' }),
};
// Butin de plusieurs capsules : une tuile par sorte de gain (les quantités s'additionnent), une seule pour les décorations, afin que tout tienne à l'écran.
function loot(list) {
  const sum = {}; for (const p of list) if (p.type !== 'deco') sum[p.type] = (sum[p.type] || 0) + p.n;
  const T = { lumens: ['eclair', '#3df5ff', n => [fmt(n), 'lumens']], pollen: ['fiole', '#ffd23f', n => [n, n > 1 ? 'éléments' : 'élément']], graine: ['mutation', '#ffd84a', n => [n, 'graines rares']], mutante: ['seve', '#ff4fa8', n => [n, n > 1 ? 'graines mutantes' : 'graine mutante']], frenesie: ['luciole', '#ffb340', n => [`${n} s`, 'de floraison']] };
  const deco = list.filter(p => p.type === 'deco').map(p => p.k);
  return [...(deco.length ? [{ decos: deco, col: '#ff8fd0', n: deco.length, t: deco.length > 1 ? 'nouvelles décorations' : DECOS[deco[0]] }] : []), ...Object.keys(T).filter(k => sum[k]).map(k => { const [ic, col, f] = T[k], [n, t] = f(sum[k]); return { icon: ic, col, n, t }; })];
}
function openEvery() {
  const list = openAll(S); if (!list.length) return; tuto('capsule'); save();
  Reveal.show(undefined, { kind: 'capsule', top: 'Capsules', name: plur(list.length, 'capsule'), info: '', count: 'Touche pour continuer', col: '#ff8fd0', loot: loot(list) });
}
function gifts() {
  const D = S.day, g = dayPrize(S);
  const d = dialog('Défi et capsules', `<div class="day"><strong>${DAY[D.type](D)}</strong><i class="mb"><b style="width:${D.p / D.n * 100}%"></b></i><p>${D.done ? 'Réussi ! Un nouveau défi arrive demain.' : `${fmt(D.p)} sur ${fmt(D.n)}. À gagner\u00a0: ${plur(g.caps, 'capsule')} et ${g.pol} éléments.`}</p><p class="ti">${S.streak ? `${S.streak > 1 ? S.streak + ' défis réussis' : 'Un défi réussi'}. ` : ''}La récompense grandit à chaque réussite, et rater un jour ne retire rien.</p></div>
    <button class="wide" id="oCap" ${S.caps ? '' : 'disabled'}>${S.caps ? `Ouvrir une capsule (${S.caps})` : 'Aucune capsule'}</button>${S.caps > 1 ? `<button class="wide all" id="oAll">Tout ouvrir d’un coup (${S.caps})</button>` : ''}<p class="ti">Les capsules se gagnent avec les quêtes, le défi du jour, la maîtrise d’or et les variantes noires.</p>
    <p>Décorations\u00a0: ${S.deco.length} sur ${DECOS.length}. Chacune ajoute 2 % à tes récoltes${S.deco.length ? ` (+${2 * S.deco.length} %)` : ''}.</p><div class="dc"></div><div class="row"><button data-close>Fermer</button></div>`);
  DECOS.forEach((n, i) => { const c = mk(9, 10), got = S.deco.includes(i); drawDeco(c.getContext('2d'), null, i, 0, 0); c.className = got ? '' : 'non'; c.title = got ? n : 'À découvrir'; d.querySelector('.dc').append(c); });
  const all = d.querySelector('#oAll'); if (all) all.onclick = () => { d.close(); openEvery(); };
  d.querySelector('#oCap').onclick = () => { const p = openCapsule(S); if (!p) return; tuto('capsule'); d.close(); save(); Reveal.show(undefined, { kind: 'capsule', top: 'Capsule', count: S.caps ? `Encore ${plur(S.caps, 'capsule')}` : 'C’était la dernière', ...PRIZE[p.type](p) }); };
}
function daily() {
  ensureDay(S, today()); const g = claimDay(S); if (g) { Snd.gold(); R.pulse = .5; save(); tell(`Défi du jour réussi\u00a0: ${plur(g.caps, 'capsule')} et ${g.pol} éléments`, 'goal', 5000); }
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
  const key = JSON.stringify(o.need.map(n => [n.k, o.type === 'gain' ? fmt(n.d) : n.d])) + o.type + S.found.length; if (key !== ordKey) {
    ordKey = key; const box = $('ordN'); box.textContent = '';
    for (const n of o.need) {
      const s = document.createElement('span'), done = n.d >= n.n; s.className = done ? 'ok' : '';
      if (n.k !== undefined) { const c = mk(30, 33); c.getContext('2d').drawImage(SPR[n.k][STAGES - 1][2].A, 0, -7); if (o.type === 'espece' && !S.found.includes(n.k)) c.className = 'ombre'; s.append(c); s.title = PLANTS[n.k].name; } else s.innerHTML = icon(n.u || { circuit: 'bobine', gain: 'ampoule' }[o.type] || 'mutation');
      s.append(done ? 'fait' : o.type === 'espece' ? 'à créer' : o.type === 'amelio' ? 'à acheter' : o.type === 'gain' ? `${fmt(n.d)} / ${fmt(n.n)}` : `${n.d}/${n.n}`); box.append(s);
    }
  }
  $('ordT').style.width = 100 * o.end / o.max + '%'; $('ordT').className = o.end < 30 ? 'hurry' : '';
}
function tell(s, c = '', ms = 3200) { warn = { s, c, t: performance.now() + ms }; refresh(); }
const GIFT = { pollen: s => `+${2 + s.district} éléments`, capsule: () => 'une capsule', fievre: 'floraison offerte', graine: () => 'ta prochaine récolte repoussera en variante rare', grand: () => 'deux capsules et trois éléments' };
function feverOn(t = 'Floraison') { Snd.fever(); buzz([30, 40, 30, 40, 90]); R.flash = Math.max(R.flash, calm ? 0 : .3); R.pulse = 1; for (let i = 0; i < N * N; i++) if (S.grid[i]) burst(i, i % 2 ? '#ff8a3a' : '#ffd23f', 4); tell(`${t}. Tout pousse trois fois plus vite pendant ${Math.round(S.frenzy)} s`, 'goal', 3000); }
function district() {
  if (lit(S) >= 1 && S.film !== S.district && !panel && !Reveal.on && !chain && !$('dlg').open && !document.hidden) { if (++filmWait > 7) { filmWait = 0; return cityFilm(); } } else filmWait = 0;
const g = !Film.on && stepGift(S); if (!g) return; // un cadeau tous les 5 %
  const B = $('lum'); B.classList.remove('cran'); void B.offsetWidth; B.classList.add('cran'); R.pulse = Math.max(R.pulse, g.n % 2 ? .6 : 1); buzz(25); save();
  if (g.type === 'fievre') feverOn(`${g.n * 5} % rallumés : ${GIFT.fievre}`); else { Snd.gold(); tell(`${g.n === STEPS ? 'Toute la ville est rallumée' : `${g.n * 5} % rallumés`} : ${GIFT[g.type](S)}`, 'goal', 3000); }
}
// Tutoriel : une carte à la fois. tuto(id) valide une étape faite d'un geste.
let tutKey = '', tutQuiet = true;
function tuto(id) { if (S.tut.includes(id)) return; S.tut.push(id); const e = TUTO.find(q => q.id === id); if (e.core) tutoWin(e); tutKey = ''; save(); }
function tutoWin(e) { const r = e.r > 100 ? Math.round(ladderAt(e.r) * .3) : e.r || 0; S.lm += r; const n = coreDone(S); Snd.gold(); tell(`${e.t} : ${n === CORE.length ? 'c’était la dernière étape. Le reste s’expliquera en chemin' : 'réussi'}${r ? `. +${fmt(r)} lumens` : ''}`, 'goal', 2200); }
// Carte unique : une seule chose à faire, la plus utile maintenant. Le reste se déplie avec la flèche.
let more = false;
// Téléphone debout : la carte dépliée réserve sa hauteur, et la serre se range au-dessus.
function fitCard() {
  let c = 0; if (more && innerHeight > innerWidth) { const a = $('stage').getBoundingClientRect(), b = $('now').getBoundingClientRect(); c = Math.max(more && R.card || 0, Math.ceil((a.bottom - b.top + 26) / 16) * 16); }
  if (c !== (R.card || 0)) { R.card = c; resize(); }
}
// Marges du téléphone. Installé sur iPhone, le jeu peut passer sous l'horloge sans que le système l'annonce : on la réserve nous-mêmes.
function safeArea() {
  const d = document.documentElement.style, p = document.createElement('div'); d.removeProperty('--sat'); d.removeProperty('--sab'); p.style.cssText = 'position:fixed;visibility:hidden;height:var(--sat)'; document.body.append(p); let top = p.offsetHeight; p.remove();
  if (navigator.standalone === true && innerHeight > innerWidth && top < 8) { const gap = Math.max(screen.height, screen.width) - innerHeight; top = screen.height < 700 ? 20 : 50; d.setProperty('--sat', top + 'px'); if (gap > 19 && gap < 90) d.setProperty('--sab', '0px'); }
  top = innerHeight > innerWidth ? Math.max(0, top - 7) : 0; if (top !== (R.top || 0)) { R.top = top; if (view) resize(); }
}
const names = l => { const n = {}; l.forEach(q => { n[q.k] = (n[q.k] || 0) + 1; }); return Object.entries(n).map(([k, c]) => `${c > 1 ? c + ' ' : ''}${PLANTS[k].name}`).join(' et '); };
// Espèce suivie : la marche à suivre, étape par étape, et le bouton qui fait tout.
let solved = -1; // énigme dont on a demandé la réponse
function follow(k) {
  const { steps, g, red } = plan(S, k, BR), n = steps.findIndex(q => !q.ok), P = PLANTS[k], todo = g && (g.cells.length || g.clears.length), c = todo ? guideCost(S, g) : 0, out = red ? red.length : 0, last = steps[steps.length - 1];
  steps.forEach(q => { if (q.act && 'riddle' in q.act && solved !== k) q.d = 'Touche ici pour voir la réponse'; });
  if (g) { const marks = new Map(); steps.forEach((q, i) => q.cells.forEach(e => { if (!marks.has(e)) marks.set(e, i + 1); })); g.marks = marks; g.red = red; }
  return { id: 'suivi' + k, lab: 'Espèce suivie', t: P.from.map(p => PLANTS[p].name.split(/[- ]/)[0]).join(' + '), d: '', steps, n, guide: g && (todo || !(last.p > 0)) ? g : null, p: last.p > 0 ? last.p : undefined, stop: 1,
    b: todo && c <= S.lm ? `Tout faire pour moi${c ? ' · ' + fmt(c) : ''}${out ? `, en retire ${out}` : ''}` : '', f: () => autoPose(g) };
}
function autoPose(g) { const q = followGuide(S, g); q ? Snd.plant() : Snd.tick(); g.cells.forEach(({ i }) => { if (S.grid[i]) { wave(i, PLANTS[S.grid[i].k].col); burst(i, PLANTS[S.grid[i].k].col, 8); } }); save(); goals(); }
// Un appui sur une étape prend le bon outil et fait briller les cuves concernées.
function doStep(q) {
  const a = q.act; if (!a) return; Snd.tick();
  if ('tool' in a) { if (typeof a.tool === 'number') seedTab = isBase(a.tool) ? 0 : 1; if (tool !== a.tool) { tool = a.tool; mark = -1; } refresh(true); if (typeof a.tool === 'number') toSeed(); q.cells.forEach(i => { wave(i, a.tool === 'arrache' ? '#ff5a78' : '#7dff8a'); burst(i, a.tool === 'arrache' ? '#ff5a78' : '#7dff8a', 6); }); }
  if (a.shop) openPanel('atelier'); if ('floor' in a) lift(a.floor); if ('aim' in a) { S.aim = a.aim; save(); } if ('riddle' in a) solved = S.aim; goals();
}
let stepKey = '';
function unfollow() { if (S.aim < 0) return; const k = S.aim; S.lache = k; S.aim = -1; R.guide = null; more = false; Snd.tick(); save(); goals(); fitCard(); refresh(true); tell('Tu ne suis plus cette espèce. Tu la retrouveras dans l’Herbier', '', 2800); }
function drawSteps(g) {
  const el = $('tS'), l = g.steps; el.hidden = !l; $('tD').hidden = !g.d; $('tStop').hidden = !g.stop; $('tuto').classList.toggle('suivi', !!l); if (!l) { stepKey = ''; return; }
  const key = JSON.stringify([l.map(q => [q.t, q.d, q.ok]), g.n]); if (key === stepKey) return; const same = stepKey && el.children.length === l.length; stepKey = key;
  if (!same) el.innerHTML = l.map(() => '<li><button><b></b><span><strong></strong><small></small></span></button></li>').join('');
  l.forEach((q, i) => { const li = el.children[i], b = li.firstChild; li.className = (q.ok ? 'ok' : i === g.n ? 'now' : '') + (q.act && !q.ok ? ' tap' : ''); set(b.querySelector('b'), q.ok ? '✓' : String(i + 1)); set(b.querySelector('strong'), q.t); set(b.querySelector('small'), q.ok ? '' : q.d); b.onclick = () => { if (!q.ok) doStep(q); }; });
}
// Le croisement voulu est déjà posé à un autre étage : on le dit, au lieu de le faire poser une seconde fois.
const WHERE = ['sur le toit', 'au 1er étage', 'au rez-de-chaussée'];
const elsewhere = (k, f, lab, stop) => ({ id: 'ailleurs' + k, lab, t: PLANTS[k].from.map(p => PLANTS[p].name.split(/[- ]/)[0]).join(' + '), d: `Déjà en place ${WHERE[f]} : inutile de le refaire ici`, b: 'Y aller', f: () => lift(f), stop });
// L'espèce suivie : continuer là où on l'a commencée, sinon aller à l'étage le plus propice.
function followHere(k, away) {
  const a = aimFloor(S, k); S.lead = null;
  if (a.f !== S.fl) return { id: 'vers' + k + '-' + a.f, lab: 'Espèce suivie', t: PLANTS[k].from.map(p => PLANTS[p].name.split(/[- ]/)[0]).join(' + '), d: a.started ? `Tu l’as commencée ${WHERE[a.f]} : continue là-bas` : `Le mieux : la faire ${WHERE[a.f]}${a.why ? ` (${a.why})` : ''}`, b: 'Y aller', f: () => lift(a.f), stop: 1 };
  const c = follow(k); if (c.guide) { S.lead = { k, f: S.fl, g: c.guide }; if (!c.guide.cells.length && !c.guide.clears.length && startedAt(S, k) < 0 && floorCount(S) > 1) S.aimAt = [k, S.fl]; } return c;
}
function nowGoal(now) {
  const away = setElsewhere(S);
  const T = !S.tutOff && now, step = e => ({ id: 't-' + e.id, lab: `Tutoriel ${coreDone(S) + 1}/${CORE.length}`, t: e.t, d: e.d, el: e.el, b: e.lu ? 'Compris' : e.id === 'capsule' ? 'Ouvrir' : e.id === 'atelier' ? 'Ouvrir l’Atelier' : '', f: () => e.id === 'capsule' ? gifts() : e.id === 'atelier' ? openPanel('atelier') : tuto(e.id) });
  if (T && T.vite && !stepOld[T.id]) return step(T);
  const n = mutGain(S); if (n && S.film === S.district) return { id: 'train', lab: 'Ville rallumée', t: 'Prends le train', d: `Pars pour ${Film.where(S.district + 1)} : +${plur(n, 'graine')} mutante${n > 1 ? 's' : ''}`, b: 'Partir', f: askSurge, p: 1 };
  if (S.aim >= 0 && !S.found.includes(S.aim)) return followHere(S.aim, away);
  if (S.cli) return { id: 'client', lab: 'Client', t: '', kinds: S.cli.k, d: S.fl === 2 ? 'Relie-les d’un seul geste, dans l’ordre que tu veux. Les points roses montrent un chemin' : 'Il attend au rez-de-chaussée', b: S.fl === 2 ? '' : 'Descendre', f: () => lift(2), p: S.cli.t / S.cli.max };
  if (T && !T.long && !stepOld[T.id]) return step(T);
  let live = null; for (const q in BR) if (!live || BR[q] > live[1]) live = [q, BR[q]];
  if (live) { const [i, j] = live[0].split('-').map(Number), k = S.grid[i] && S.grid[j] ? pairKind(S, i, j) : -1; return { id: 'nait', lab: 'Naissance', t: k >= 0 && S.found.includes(k) ? PLANTS[k].name : 'Espèce inconnue', d: 'Elle arrive : ne récolte pas ses parents', p: live[1] / BREED }; }
  const o = S.ord; if (o && o.type !== 'espece') return { id: 'quete', lab: `Quête · ${clock(Math.ceil(o.end))}`, t: { recolte: 'Commande', circuit: 'Longs circuits', glitch: 'Nettoyage', gain: 'Coup de feu', pose: 'Nouvelle pousse', amelio: 'Mise à niveau' }[o.type], d: `${HOW[o.type](o)}. Tu gagnes ${fmt(o.lm * (tal(S, 2) ? 2 : 1))} lumens`, b: o.type === 'amelio' ? 'Ouvrir l’Atelier' : '', f: () => openPanel('atelier'), p: o.need.reduce((a, q) => a + q.d / q.n, 0) / o.need.length };
  const k = aimOf(S, away), pin = k >= 0 && (S.aim === k || o); if (o && away.has(k)) return elsewhere(k, away.get(k), `Quête · ${clock(Math.ceil(o.end))}`); if (k >= 0 && PLANTS[k].from.every(p => unlocked(S, p)) && (pin || soon(S, k))) {
    const g = guide(S, k), lab = S.aim === k ? 'Espèce suivie' : o ? `Quête · ${clock(Math.ceil(o.end))}` : 'Nouvelle espèce';
    if (g && (g.cells.length || g.clear >= 0)) { const c = guideCost(S, g), out = g.cells.filter(q => S.grid[q.i]).length + g.clears.length; if (pin || c <= S.lm * 8 + 50) return { id: 'pose' + k, lab, guide: g, t: c <= S.lm ? 'Un croisement possible' : 'Prépare un croisement', d: `${g.cells.length ? `Pose ${names(g.cells)} sur les cuves vertes` : 'Libère la cuve rouge'}${c > S.lm ? `. Il te faut ${fmt(c)} lumens` : ''}`, b: c <= S.lm ? `Placer${c ? ' · ' + fmt(c) : ''}${out ? `, en retire ${out}` : ''}` : '', f: () => autoPose(g), p: Math.min(1, c ? S.lm / c : 1) }; }
    else { const t = track(S, k, BR), w = t.steps.find(q => !q.ok); if (w) return { id: 'cond' + k, lab, t: PLANTS[k].from.map(p => PLANTS[p].name.split(/[- ]/)[0]).join(' + '), d: g && g.ok && /^Lumière|mûres$/.test(w.t) ? 'Tout est en place : laisse-les pousser' : `Il manque : ${w.t[0].toLowerCase() + w.t.slice(1)}`, p: t.done / t.steps.length }; }
  }
  if (T) return step(T);
  if (S.seen < BASE.length) { const c = PLANTS[BASE[S.seen]].cost * BAL.unlock; return { id: 'graine', lab: 'Prochaine graine', t: `Encore ${fmt(Math.max(1, c - S.run))} lumens`, d: 'Récolte en circuits pour aller plus vite', p: Math.min(1, S.run / c) }; }
  return { id: 'ville', lab: 'La ville', t: `Prochain cadeau à ${Math.min(100, (S.pal + 1) * 5)} %`, d: 'Chaque récolte rallume des immeubles', p: lit(S) * STEPS % 1 };
}
let nowG = null;
const stepAge = {}, stepOld = {};
// Une mécanique qui se présente s'explique une seule fois, en une phrase. Jamais deux de suite sans souffler.
let hintAt = 0;
function hints() {
  if (S.tutOff || tutQuiet || document.hidden || panel || Film.on || Reveal.on || $('dlg').open || warn && performance.now() < warn.t) return;
  const T = performance.now(), h = hintStep(S, T < hintAt); if (!h) return; hintAt = T + 45e3; tell(`${h.t}. ${h.d}`, 'goal', 9000); save();
  const el = h.el && visible(h.el); if (el) { el.classList.add('vu'); setTimeout(() => el.classList.remove('vu'), 6000); }
}
// Condensateur et avantages de ville : ce qu'on voit quand ils agissent
function zapAll() {
  const l = discharge(S); if (!l) { const p = Math.floor((S.ch || 0) * 100); Snd.no(); return tell(`Condensateur chargé à ${p} %. Chaque circuit le remplit`, '', 2600); }
  Snd.thunder(); Snd.fever(); buzz([20, 30, 80]); R.flash = Math.max(R.flash, calm ? 0 : .45); R.pulse = 1; gearPop('foudre', true); l.forEach(i => { wave(i, '#bfe9ff'); burst(i, '#7ff0ff', 8); }); for (let n = 1; n < l.length; n++) arc(l[n - 1], l[n]); if (l.length) cityZap(l[0], 7);
  tell(l.length ? `Décharge : ${plur(l.length, 'plante')} mûre${l.length > 1 ? 's' : ''} d’un coup` : 'Décharge : tout était déjà mûr', 'goal', 2600); refresh(); save();
}
function perkShow() { const e = S.pkEv; if (!e) return; S.pkEv = null; if (e.type === 'vague') { R.tide = 1.8; Snd.tone(220, 1.1, .05, 'triangle', 90); } else { Snd.gold(); tell(`Un cargo accoste : +${fmt(e.n)} lumens`, 'goal', 3000); } }
function goals() {
  const { now, won } = tutoStep(S, stepOld); if (now && nowG && nowG.id === 't-' + now.id && !document.hidden && (stepAge[now.id] = (stepAge[now.id] || 0) + 1) > 300) stepOld[now.id] = 1; if (won.length) { if (tutQuiet) save(); else won.forEach(tutoWin); } hints(); tutQuiet = false; // au chargement, ce qui est déjà acquis est coché en silence
  const g = nowG = nowGoal(now), el = $('tuto'), busy = warn && performance.now() < warn.t; $('msg').hidden = !busy; R.guide = g.guide || null;
  const key = g.id + S.tutOff + S.tut.length; if (key !== tutKey) { tutKey = key; if (!calm) { el.classList.remove('neuve'); void el.offsetWidth; el.classList.add('neuve'); } }
  set($('tN'), g.lab); set($('tT'), g.t); drawKinds(g.kinds); set($('tD'), g.d); set($('tOk'), g.b || ''); $('tOk').hidden = !g.b; el.querySelector('i').hidden = g.p === undefined; $('tP').style.width = (g.p || 0) * 100 + '%';
  drawSteps(g); $('more').hidden = !more; if (more || R.card) fitCard(); $('tX').setAttribute('aria-expanded', more);
  const t = g.el ? visible(g.el) : null; for (const q of document.querySelectorAll('.look')) if (q !== t) q.classList.remove('look'); if (t) t.classList.add('look');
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
  Film.travel({ district: S.district, plants: myPlants(), mid() { surge(S); crews(true); tool = 0; hist = []; save(true); }, done() { R.dark = 1; refresh(); openPanel('atelier'); ui.shelves[ui.shelves.length - 1].b.click(); tell(`Nouveau quartier : ${DISTRICTS[S.district % DISTRICTS.length].name}. Dépense tes graines mutantes au rayon « Pour toujours »`, 'goal', 6000); chooseTalent(); } });
}
const myPlants = () => { const n = {}; for (const g of S.floors) for (const p of g) if (p) n[p.k] = 1; return Object.keys(n).map(Number).sort((a, b) => PLANTS[b].cost - PLANTS[a].cost).slice(0, 11); };
// Quartier entièrement rallumé : le film se lance une fois, dès que le joueur a les mains libres.
let filmWait = 0;
function cityFilm(again) {
  const nx = Film.where(S.district + 1); S.film = S.district; save(); openPanel(null); chain = null; drones.hold = null; hideCombo();
  $('fMsg').textContent = `Le reste de la ville est encore éteint : pars pour ${nx} pour aller le rallumer. Pour prendre le train et passer à la zone suivante, ouvre le menu Atelier, le billet est tout en haut. Rien ne presse, tu peux aussi rester ici aussi longtemps que tu veux.`;
  $('fTitle').textContent = `${DISTRICTS[S.district % DISTRICTS.length].name} brille à nouveau`;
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
  if (p && p.v) { cure(S, i); tuto('glitch'); burst(i, '#ffffff', 14); Snd.zap(); if (!S.grid.some(o => o && o.v)) tell('Serre nettoyée. Soigner quatre glitchs donne un élément', 'goal', 2000); return; }
  if (tool === 'croix') { if (first) crossTap(i); return; }
  if (typeof tool === 'string' && tool.startsWith('pot')) { if (first) pour(i); return; }
  if (tool === 'arrache') { if (p) { const b = pull(S, i); tuto('arracher'); floatText(i, '+' + fmt(b).replace(' ', ''), '#ff9fce'); burst(i, '#ff7a9a', 8); Snd.tone(300, .15, .06, 'triangle', 120); } return; }
  if (!p) {
    const gh = R.guide && R.guide.cells.find(q => q.i === i); if (gh && (tool === null || tool === gh.k || R.guide.marks && typeof tool === 'number') && plant(S, i, gh.k)) { Snd.plant(); wave(i, PLANTS[gh.k].col); burst(i, PLANTS[gh.k].col, 8); return goals(); }
    if (typeof tool !== 'number') { if (first) tell('Choisis une graine pour planter ici', '', 1800); return; }
    if (plant(S, i, tool)) { Snd.plant(); wave(i, PLANTS[tool].col); burst(i, PLANTS[tool].col, 5); }
    else if (first) { tell(`Il manque ${fmt(Math.ceil(seedCost(S, tool) - S.lm))} lumens pour ${PLANTS[tool].name}`, 'warn', 1800); Snd.no(); }
  } else if (p.g >= 1) return;
  else if (first) { boost(S, i); tuto('pousse'); burst(i, PLANTS[p.k].col, 3); Snd.tick(); info(i); }
  goals();
}
// Verse la potion tenue en main.
function pour(i) {
  const n = +tool[3], q = POTS[n], r = usePotion(S, n, i, BR); if (!r) return tell('Touche une plante pour verser la potion', '', 2000); if (r.why) { Snd.no(); return tell(r.why, 'warn', 3500); }
  Snd.glass(); buzz(25); if (r.born) born(r.born); else r.cells.forEach((j, m) => { wave(j, q.col); burst(j, m % 2 ? '#ffffff' : q.col, 18); }); if (!S.pot[n]) { tool = null; tell(`Dernière dose de ${q.name} versée`, '', 2600); } save(); refresh(true); goals();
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
  chain.push(i); Snd.link(n); buzz(Math.min(30, 6 + n * 2)); wave(i, PLANTS[S.grid[i].k].col); showChain(); floatText(i, mulText(chainMult(S, chain)), '#ffffff');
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
function hideCombo() { clearTimeout(comboT); $('combo').hidden = true; $('app').classList.remove('combo'); markKinds(); }
function showChain() { markKinds(); if (chain.length < 2) return hideCombo(); combo(chainMult(S, chain), full ? `${chain.length} plantes, maximum` : `${chain.length} plantes`, '+' + fmt(chainValue(S, chain))); }
function fireChain() {
  const c = chain.filter(i => pickable(S, i)); chain = null; full = false; drones.hold = null; markKinds();
  if (!c.length) return hideCombo();
  const cut = c.findIndex((i, n) => n && !linkable(S, c[n - 1], i)), list = cut > 0 ? c.slice(0, cut) : c, who = S.cli?.who, asked = list.map(i => S.grid[i].k), q = harvestChain(S, list);
  if (!q.client && S.fl === 2 && S.cli && list.length > 1) { const miss = cliMiss(S, asked); if (miss.length && miss.length < S.cli.k.length) setTimeout(() => tell(`Guirlande incomplète : il manquait ${names(miss.map(k => ({ k })))} dans ce circuit`, 'warn', 3500), 80); }
  q.res.forEach(({ i, r }, n) => { const p = S.grid[i], k = p.k; if (n >= list.length) arc(list[list.length - 1], i); setTimeout(() => { if (S.grid[i] === p) { popHarvest(i, k, r, false); Snd.link(n); } }, n * 55); });
  if (q.client) { garland(list, who); Snd.garland(); buzz([15, 60, 15]); setTimeout(() => buzz([30, 40, 60]), 2150); setTimeout(() => tell(`Guirlande livrée : +${fmt(q.client.lm)} lumens et ${plur(q.client.pol, 'élément')}${q.client.caps ? ', et une capsule du cinquième client' : ''}`, 'goal', 4500), calm ? 60 : 2200); }
  if (list.length > 4) { cityZap(list[list.length - 1], list.length); Snd.strike(list.length); buzz([18, 30, 18 + list.length * 5]); }
  if (q.fever) setTimeout(feverOn, 420); const got = q.drops.length ? loot(q.drops) : '';
  if (list.length > 1) combo(q.m, got ? '+' + got : q.pol ? `+${plur(q.pol, 'élément')}` : `${list.length} plantes`, '+' + fmt(q.total), true);
  else if (q.pol) tell(`+${plur(q.pol, 'élément')}`, 'goal', 1500);
  goals();
}
// À partir de cinq plantes, le courant du circuit saute jusqu'aux immeubles voisins.
function cityZap(i, n) {
  const [x0, y0] = cellXY(i), l = City.near.filter(b => b.sx !== undefined && b.x + b.w > 4 && b.x < R.W - 4); R.pulse = Math.max(R.pulse, Math.min(1, n * .09)); if (calm) return;
  for (let q = 0; q < Math.min(6, n - 3); q++) { const b = l[Math.random() * l.length | 0], top = b ? Math.max(12, b.sy + UP) : R.hz * .6; R.zaps.push({ x0, y0: y0 - 10, x: Math.round(b ? Math.max(8, Math.min(R.W - 10, b.sx + PAD + 6 + Math.random() * Math.max(1, b.w - 12))) : Math.random() < .5 ? 14 + Math.random() * 40 : R.W - 14 - Math.random() * 40), y: Math.round(top + 10 + Math.random() * Math.max(8, Math.min(90, R.H - top - 24))), col: City.D.neon[Math.random() * 5 | 0], d: q * .09, l: 2 }); }
}
function crossTap(i) {
  if (!S.grid[i] || mark === i) { mark = -1; warn = null; return; } // retoucher la plante choisie l'abandonne
  tuto('pollen'); const r = pollinate(S, BR, i); mark = i; if (r.why) { Snd.tick(); return tell(r.why, '', 6000); } mark = -1; born(r);
}
const HOW = {
  gain: o => `Produis ${fmt(o.need[0].n)} lumens`, pose: o => `Plante ${o.need[0].n} ${PLANTS[o.need[0].k].name}`, amelio: o => `Achète un niveau de ${UPGRADES[o.need[0].u].name}`,
  recolte: o => 'Récolte ' + o.need.map(n => `${n.n} ${PLANTS[n.k].name}`).join(', '),
  espece: o => { const P = PLANTS[o.need[0].k]; return `Fais naître : ${PLANTS[P.from[0]].name} + ${PLANTS[P.from[1]].name}. Il faut\u00a0: ${recipe(o.need[0].k).map(condText).join(', ')}`; },
  circuit: o => `Réussis ${o.need[0].n} circuits d’au moins ${o.need[0].len} plantes${o.need[0].kinds > 1 ? ` et ${o.need[0].kinds} espèces` : ''}`,
  glitch: o => `Soigne ${o.need[0].n} glitchs`,
};
const prize = o => `${fmt(o.lm * (tal(S, 2) ? 2 : 1))} lumens, ${plur(elPts(o.pol), 'élément')}${o.mut ? ', 1 graine mutante' : ''} et 1 capsule`;
function born(r, far) {
  if (!r) return; const P = PLANTS[r.k]; if (far) { save(); if (r.fresh) Reveal.show(r.k); else tell(`${FEM(r.k) ? 'Une' : 'Un'} ${P.name} est né${FEM(r.k) ? 'e' : ''} ${['sur le toit', 'au 1er étage', 'au rez-de-chaussée'][far.f]}`, 'goal', 2500); return; }
  arc(r.i, r.at); arc(r.j, r.at); burst(r.at, P.col, 60); wave(r.at, P.col); wave(r.i, P.col); if (!r.fresh) Snd.gold(); R.pulse = r.fresh ? .7 : .25; save();
  if (r.fresh) { chain = null; drones.hold = null; hideCombo(); Reveal.show(r.k); } else tell(`${FEM(r.k) ? 'Une' : 'Un'} ${P.name} est né${FEM(r.k) ? 'e' : ''}`, 'goal', 2500);
}
function life(dt) { // saisons et clients
  if (stepSeason(S, dt)) { const [n, , ic] = SEASONS[S.sea.i]; R.key = ''; tell(`${n} : ${BASE.filter(k => unlocked(S, k) && seasonOf(k) === S.sea.i).map(k => PLANTS[k].name).slice(-4).join(', ') || 'aucune de tes graines n’est'}${BASE.some(k => unlocked(S, k) && seasonOf(k) === S.sea.i) ? ' : c’est leur saison' : ' de saison'}`, 'goal', 5000); Snd.link(2); }
  const c = stepClient(S, dt); if (c === 'arrive') { Snd.buy(); tell('Un client vient chercher de la lumière', 'goal', 3000); } else if (c === 'parti' && S.fl === 2) tell('Le client est reparti sans sa guirlande', 'warn', 2500);
}
const bouquet = c => names(c.k.map(k => ({ k })));
function forms() { // combinaisons formées pour la première fois
  const l = newPatterns(S); if (!l.length) return; save(); l.forEach((m, n) => { const P = PATTERNS[m.id], k = S.floors[m.f][m.gain[0]].k; if (m.f === S.fl) m.cells.forEach(i => { wave(i, P.col); burst(i, P.col, 10); });
  Reveal.show(k, { kind: 'motif', col: P.col, top: 'Combinaison découverte', name: P.name, info: P.info, count: `${S.pats.length - l.length + n + 1} sur ${PATTERNS.length} dans ton Carnet. Des éléments et une capsule` }); });
}
function drawCarnet() {
  const box = $('carnet'), key = [S.pats.length, S.tal, S.talP.join(), S.sea.i, S.district, S.seen, perFloor(S, () => [...new Set(motifs(S).list.map(m => m.id))].join('.')).join('/')].join('|'); if (box.dataset.k === key) return; box.dataset.k = key;
  const on = {}; perFloor(S, f => motifs(S).list.forEach(m => { (on[m.id] = on[m.id] || new Set()).add(FNAME[f]); })), T = TALENTS[S.tal], Q = SEASONS[S.sea.i], kin = [...BASE, ...HYB].filter(k => unlocked(S, k) && seasonOf(k) === S.sea.i);
  box.innerHTML = `<div class="ct"><section><h4>Saison : <span style="color:${Q[1]}">${Q[0].toLowerCase()}</span></h4><p>${kin.length ? `De saison : ${kin.map(k => PLANTS[k].name).join(', ')}.` : 'Aucune de tes espèces n’est de saison.'} Elles poussent 35 % plus vite et valent 15 % de plus.</p></section>
    <section><h4>Avantage de la ville</h4><div class="tal">${icon(perkOf(S)[2])}<strong>${perkOf(S)[0]}</strong><small>${perkOf(S)[1]}</small></div></section><section><h4>Carte</h4>${T ? `<div class="tal">${icon(T[2])}<strong>${T[0]}</strong><small>${T[1]}</small></div>` : S.talP.length ? '<button class="wide" id="tPick">Choisir ta carte</button>' : '<p>Tu en choisiras un en arrivant dans la ville suivante.</p>'}</section></div>
    <h4>Combinaisons <b>${S.pats.length}/${PATTERNS.length}</b></h4>` + PATTERNS.map((P, i) => { const got = S.pats.includes(i); return `<div class="pat${got ? ' got' : ''}" style="--c:${P.col}"><canvas width="25" height="25" data-p="${i}"></canvas><strong>${got ? P.name : '???'}</strong><small>${got ? P.info : `« ${P.hint} »`}</small>${on[i] && got ? `<em>Active : ${[...on[i]].join(', ')}</em>` : ''}</div>`; }).join('');
  box.querySelectorAll('canvas').forEach(c => { const i = +c.dataset.p, x = c.getContext('2d'), got = S.pats.includes(i); [...PATTERNS[i].shape].forEach((ch, n) => { x.fillStyle = !got ? '#24505f' : ch === '.' ? '#1b3b4b' : ch === 'A' ? PATTERNS[i].col : ch === 'B' ? '#e6f7f7' : '#7fa0a8'; x.fillRect(n % 5 * 5, (n / 5 | 0) * 5, 4, 4); }); });
  const b = $('tPick'); if (b) b.onclick = chooseTalent;
}
function chooseTalent() {
  if (!S.talP.length) return; const nw = has(S, 'motif') && NEWS[S.district], d = dialog('Choisis une carte', `<p class="avant">${icon(perkOf(S)[2])}<span><b>Avantage de la ville : ${perkOf(S)[0]}</b>${perkOf(S)[1]}</span></p><p>Ta carte s’y ajoute, jusqu’au prochain train.</p><div class="cards">${S.talP.map((n, i) => `<button class="card${n >= RARE ? ' rare' : ''}" style="--i:${i}" data-n="${n}"><em>${n >= RARE ? 'Rare' : 'Talent'}</em>${icon(TALENTS[n][2])}<strong>${TALENTS[n][0]}</strong><small>${TALENTS[n][1]}</small></button>`).join('')}</div>${nw ? `<h3>Nouveau dans cette ville</h3><ul>${nw.map(t => `<li>${t}</li>`).join('')}</ul>` : ''}`); d.classList.add('large');
  d.querySelectorAll('.card').forEach(b => b.onclick = () => { const n = +b.dataset.n; if (!pickTalent(S, n)) return; d.close(); Snd.gold(); buzz(40); save(); refresh(); tell(`${TALENTS[n][0]}. ${TALENTS[n][1]}`, 'goal', 4500); });
}
// Les plantes demandées par le client : montrées en images dans sa carte, leurs noms au toucher.
function drawKinds(kinds) {
  const el = $('tK'), key = kinds ? kinds.join() : ''; el.hidden = !kinds; $('tT').hidden = !!kinds; $('app').classList.toggle('cli', !!kinds); if (el.dataset.k === key) return; el.dataset.k = key; el.textContent = '';
  if (!kinds) return; el.setAttribute('aria-label', `Guirlande demandée : ${bouquet(S.cli)}`);
  kinds.forEach(k => { const q = mk(30, 33); q.dataset.k = k; q.getContext('2d').drawImage(SPR[k][STAGES - 1][2].A, 0, -7); el.append(q); });
  markKinds();
}
// Une plante demandée grossit dès que le circuit passe par elle.
function markKinds() { const on = (chain || []).map(i => String(S.grid[i]?.k)); for (const q of $('tK').children) { const n = on.indexOf(q.dataset.k); q.classList.toggle('pris', n >= 0); if (n >= 0) on.splice(n, 1); } }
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
  if (Math.random() < .5) { fever(S); if (tech(S, 'luciole')) S.frenzy = Math.max(S.frenzy, 25); feverOn('Luciole dorée : floraison'); }
  else { const g = flyPrize(S); tell(`Luciole dorée : +${fmt(g)} lumens`, 'goal'); }
}
function bind() {
  const v = $('view'), pos = e => { const b = v.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, low = p => p.map(a => a * R.dpr / R.sc);
  // Molette (PC) : vers le haut on monte, vers le bas on descend, seulement entre les étages achetés.
  // Un geste = un étage : l'élan d'un pavé tactile ne compte pas deux fois.
  let rolled = 0;
  addEventListener('wheel', e => { if (e.ctrlKey || Film.on || Reveal.on || !e.target.closest('#view, #floors') || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; e.preventDefault(); const again = e.timeStamp - rolled < 200; rolled = e.timeStamp; const f = S.fl + Math.sign(e.deltaY); if (!again && !R.move && f >= 0 && f < floorCount(S)) lift(f); }, { passive: false });
  let held = 0, heldAt = -1; const unhold = () => { clearTimeout(held); held = 0; };
  v.addEventListener('contextmenu', e => { e.preventDefault(); if (e.pointerType === 'touch' || Film.on) return; const i = cellAt(...pos(e)); if (i >= 0 && S.grid[i]) detail(i); });
  v.addEventListener('pointerdown', e => { if (e.button === 2) return; Snd.wake(); unhold(); heldAt = cellAt(...pos(e)); if (!Film.on && heldAt >= 0 && S.grid[heldAt] && (tool === null || typeof tool === 'number')) held = setTimeout(() => { held = 0; if (chain && chain.length > 1) return; chain = null; full = false; drones.hold = null; hideCombo(); drag = -1; detail(heldAt); }, 550); if (fiche >= 0 && !DESK.matches) openFiche(-1); const p = pos(e), q = low(p); R.ptr = q; try { v.setPointerCapture(e.pointerId); } catch (x) { } if (R.fly && Math.hypot(q[0] - R.fly.x, q[1] - R.fly.y) < 14) return catchFly(); drag = cellAt(...p); if (!Film.on && drag >= 0 && (tool === null || typeof tool === 'number') && isOpen(S, drag) && pickable(S, drag)) { chain = [drag]; full = false; hideCombo(); drones.hold = chain; Snd.link(0); wave(drag, PLANTS[S.grid[drag].k].col); } else touch(drag, true); refresh(); });
  v.addEventListener('pointermove', e => { const p = pos(e); R.ptr = low(p); if (!e.buttons) return; const i = cellAt(...p); if (held && i !== heldAt) unhold(); if (chain) { // seul le coeur de la case accroche, pour pouvoir passer en diagonale
    for (const ev of e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]) { const o = pos(ev), j = cellAt(...o); if (j < 0) continue; const [cx, cy] = cellXY(j), [lx, ly] = low(o); if (ISO ? Math.abs(lx - cx) / 13 + Math.abs(ly - (cy - 5)) / 9 < 1 : Math.abs(lx - cx) < 11 && Math.abs(ly - (cy - 7)) < 10) linkChain(j); } return; }
    if (i !== drag) { drag = i; touch(i, false); } });
  const end = e => { unhold(); if (chain) { if (e.type === 'pointerup') fireChain(); else if (e.type === 'pointercancel') { chain = null; full = false; drones.hold = null; hideCombo(); } else return; } if (e.type !== 'pointerup' || e.pointerType !== 'mouse') R.ptr = null; drag = -1; };
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) v.addEventListener(t, end);
  addEventListener('keydown', e => { if ($('dlg').open || e.ctrlKey || e.metaKey) return; if (e.key === 'Escape' && panel && !Reveal.on && !Film.on) { if (panel === 'herbier' && Herb.one >= 0) Herb.close(); else openPanel(null); return; } const n = +e.key; const vis = ui.order.filter(k => !ui.off.has(k)); if (n >= 1 && n <= 9 && vis[n - 1] !== undefined) pick(vis[n - 1]); else if (e.key === 'x') pick('arrache'); else if (e.key === 'c') pick('croix'); else if (e.key === 'p' && droneCount(S)) $('bPause').click(); else if (e.key === 'Escape') openPanel(null); });
  addEventListener('visibilitychange', () => { if (document.hidden) save(true); }); addEventListener('pagehide', () => save(true));
}

/* ---------- Boucle ---------- */
// Qualité automatique : si les images arrivent trop lentement trois fois de suite, on retire d'abord le flou des boutons, puis on allège la ville.
// Le choix du joueur passe avant. slow : nombre de crans déjà retirés, retenu d'une visite à l'autre.
const Gfx = { mode: 'auto', slow: 0, n: 0, t: 0, bad: 0, wait: 4,
  apply() { const m = this.mode; $('app').classList.toggle('flou', m === 'beau' || m === 'auto' && !this.slow); setQuality(m === 'beau' ? 2 : m === 'fluide' || this.slow > 1 ? 0 : 1); },
  init() { try { this.mode = localStorage['sz-gfx'] || 'auto'; this.slow = +localStorage['sz-crans'] || 0; } catch (e) { } this.apply(); },
  set(m) { this.mode = m; this.slow = this.bad = this.n = this.t = 0; this.wait = 4; try { localStorage['sz-gfx'] = m; delete localStorage['sz-crans']; } catch (e) { } this.apply(); },
  frame(gap) {
    if (this.mode !== 'auto' || this.slow > 1 || gap > .5 || document.hidden || Film.on || Reveal.on || (this.wait -= gap) > 0) return;
    this.n++; if ((this.t += gap) < 1.5) return; const m = this.t / this.n; this.n = this.t = 0; this.bad = m > .042 ? this.bad + 1 : 0;
    if (this.bad > 2) { this.slow++; this.bad = 0; this.wait = 2; try { localStorage['sz-crans'] = this.slow; } catch (e) { } this.apply(); }
  } };
let skipDraw = 0, breedT = 0, last = 0, acc = 0, uiT = 0, saveT = 0, farT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const gap = (now - last) / 1000; if (gap < .03) return; last = now;
  if (gap > 60) back(gap);
  acc += Math.min(gap, 60);
  while (acc >= .1) { acc -= .1; if (!Film.on) { stepAll(S, squads, .1, onHarvest, onCombo, onFar); perkShow(); if (gap < 5) { stepGlitch(S, .1); orders(.1); weather(.1); life(.1); if ((breedT += .1) >= .5) { breedT = 0; forms(); const here = S.fl, got = perFloor(S, f => { const r = stepBreed(S, births[f], .5); squads[f].lock = breedLock(S, births[f]); return r; }); got.forEach((r, f) => born(r, f === here ? null : { f })); } } } }
  const dt = Math.min(gap, .1); Gfx.frame(gap);
  R.chain = chain; R.mark = mark; R.seed = typeof tool === 'number' ? tool : -1; if (R.dark > 0 && !Film.on) R.dark = Math.max(0, R.dark - dt / 1.8);
  if (R.fly) { R.fly.t += dt; R.fly.x += dt * R.fly.v; R.fly.y = R.fly.y0 + Math.sin(R.fly.t * 1.6) * 14; if (R.fly.x < -20 || R.fly.x > R.W + 20) R.fly = null; }
  else if (S.harv > 15 && (flyIn -= dt) < 0) { flyIn = (60 + Math.random() * 60) / (1 + .3 * lvl(S, 'luciole')); const l = Math.random() < .5; R.fly = { x: l ? -10 : R.W + 10, y: 0, y0: R.by + 6 + Math.random() * 45, v: (l ? 1 : -1) * (R.W / 11), t: 0 }; }
  if (!(Reveal.on || Film.on || panel) || ++skipDraw % (Reveal.on || Film.on ? 6 : 20) === 0) draw(S, drones, dt); // la révélation a priorité ; un menu plein écran cache la serre
  if ((uiT += gap) > .2) { uiT = 0; if (rescue(S)) tell('Un voisin t’offre une Lumiherbe pour repartir', 'goal', 4000); goals(); district(); daily(); shop(); hist.push([now, S.all]); while (hist.length > 60) hist.shift(); refresh(); }
  if ((saveT += gap) > 10) { saveT = 0; save(); } if ((farT += gap) > 60) { farT = 0; save(true); }
}
S = load(); crews(true); Snd.on = S.snd; Mus.on = S.mus; build(); bind(); Gfx.init(); safeArea(); initView($('view')); addEventListener('resize', () => { safeArea(); fitCard(); }); refresh();
if (ISO && location.hostname.startsWith('isometrie.') && !loadedAt) { // adresse d'essai : une serre déjà garnie, pour juger la vue
  Object.assign(S, { lm: 54000, seen: 6, harv: 40, tutOff: true, film: S.district, up: { terrasse: 3, drone: 2 } }); for (let i = 0; i < 36; i++) S.grid[i] = { k: [0, 1, 2, 0, 3, 1, 4, 0, 2, 1, 0, 2, 5, 1, 0][(i * 7) % 15], g: [1, .7, 1, .3, 1, .5][i % 6] }; crews(true); refresh(true);
}
ensureDay(S, today()); if (loadedAt) back((Date.now() - loadedAt) / 1000);
toSeed();
if (matchMedia('(orientation:portrait) and (pointer:coarse)').matches) tell('Tourne ton téléphone : le jeu est pensé pour le paysage', 'goal', 4500);
if (S.talP.length) setTimeout(() => { if (!Film.on && !$('dlg').open) chooseTalent(); }, 900);
last = performance.now(); requestAnimationFrame(frame); linkCloud(); autoSync();
if (S.neuf) { delete S.neuf; hintAt = performance.now() + 14e3; setTimeout(() => tell('Le jeu a été rééquilibré : les prix sont bien plus bas, et tes lumens ont été convertis à la même valeur', 'goal', 11e3), 3500); save(true); }
