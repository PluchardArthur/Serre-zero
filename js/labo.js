// Le Labo : trois tubes d'éléments, un alambic, un résultat. Les règles sont dans core.js (assemble, usePotion), les recettes dans data.js (RECIPES).
const elIcon = (e, c = '') => `<span class="el ${c}" style="--e:${ELEMS[e][1]}">${icon('el' + e)}</span>`, elAny = '<span class="el vide">?</span>';
const TYPES = { potion: 'Potion', module: 'Module', plante: 'Plante de labo', decor: 'Décor' };
const Labo = {
  slots: [], fx: null, parts: [], key: '', T: 0, last: 0, on: false, W: 150, H: 84,
  build() {
    const C = $('chimie'); C.innerHTML = `<div id="cG"><canvas id="cLab" width="${this.W}" height="${this.H}" aria-hidden="true"></canvas><div id="cSlots">${[0, 1, 2].map(i => `<button data-i="${i}"></button>`).join('')}<button id="cGo">Assembler</button></div><p id="cSay" role="status"></p><div id="cEls"></div></div><div id="cD"><h4 id="cPotH">Potions</h4><div id="cPot"></div><h4>Recettes <b id="cN"></b></h4><div id="cRec"></div><p id="cMore"></p></div>`;
    $('cSlots').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { if (this.busy()) return; this.slots.splice(+b.dataset.i, 1); Snd.tick(); this.draw(); });
    $('cEls').innerHTML = ELEMS.map((e, i) => `<button data-e="${i}" style="--e:${e[1]}">${icon('el' + i)}<b></b><small>${e[0]}</small></button>`).join('');
    $('cEls').querySelectorAll('button').forEach(b => b.onclick = () => this.add(+b.dataset.e));
    $('cGo').onclick = () => this.go();
  },
  busy() { return !!(this.fx && this.fx.t < 1.9); },
  say(t, c = '') { set($('cSay'), t); $('cSay').className = c; },
  add(e) {
    if (this.busy()) return; if (this.slots.length > 2) return this.say('Les trois tubes sont pleins. Touche un tube pour le vider', 'bad');
    if (!payEl(S, [...this.slots, e])) { Snd.no(); return this.say(`Il faut ${doseOf(e)} ${ELEMS[e][0]} par tube, tu en as ${S.el[e]}`, 'bad'); }
    this.slots.push(e); Snd.link(this.slots.length * 2); this.pour(this.slots.length - 1, e); this.say(''); this.draw();
  },
  pour(i, e) { for (let n = 0; n < 10; n++) this.parts.push({ x: 27 + i * 22 + Math.random() * 6 - 3, y: 6 + Math.random() * 8, vx: 0, vy: 30 + Math.random() * 30, l: .5, c: ELEMS[e][1] }); },
  go() {
    if (this.busy()) return; if (this.slots.length < 3) { Snd.no(); return this.say('Remplis les trois tubes en touchant les éléments', 'bad'); }
    const c = this.slots.slice(), r = assemble(S, c); if (r.why) { Snd.no(); return this.say(r.why, 'bad'); }
    save(); this.fx = { t: calm ? 1.6 : 0, c, r }; this.slots = []; this.say(''); Snd.tone(90, 1.7, .06, 'triangle', r.q ? 520 : 140); this.draw(); tuto('labo2');
  },
  done() {
    const { c, r } = this.fx, q = r.q; if (q) {
      Snd.gold(); buzz([20, 30, 60]); this.boom(q.col, 46); R.key = '';
      this.say(q.type === 'potion' ? `${q.name} : une dose de plus` : `${q.name} est à toi pour toujours`, 'ok');
      if (r.first) Reveal.show(q.k ?? 0, { kind: q.type === 'plante' ? 'labo' : 'capsule', top: `${TYPES[q.type]} : découverte`, name: q.name, info: q.info + (q.type === 'module' && !lvl(S, q.m) ? `. Il te faut d’abord : ${UPGRADES[q.m].name}` : ''), icon: q.type === 'plante' ? undefined : ic4(q), col: q.col, count: q.type === 'plante' ? 'Sa graine t’attend parmi les espèces créées' : `${S.rec.length} recettes sur ${RECIPES.length}` });
    } else {
      Snd.no(); this.boom('#8a94a8', 30); const b = r.best;
      this.say(!b || !b.n ? 'Raté : aucun de ces éléments ne va avec les autres' : b.n === 2 ? `Presque ! Deux sur trois sont bons pour ${b.q.type === 'plante' ? 'une' : b.q.type === 'potion' ? 'une' : 'un'} ${TYPES[b.q.type].toLowerCase()} : l’essai est noté sur sa recette` : 'Raté : un seul élément sur trois est bon', 'bad');
    }
    this.draw(); refresh(true); goals();
  },
  boom(c, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 10 + Math.random() * 45; this.parts.push({ x: 122, y: 58, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 14, l: .5 + Math.random() * .7, c: i % 3 ? c : '#ffffff' }); } },
  // Tout le texte du panneau ; ne refait que ce qui a changé.
  draw() {
    const L = this.slots, need = needEl(L); $('cSlots').querySelectorAll('[data-i]').forEach((b, i) => { const e = L[i], k = String(e); if (b.dataset.k !== k) { b.dataset.k = k; b.innerHTML = e === undefined ? '<i>+</i>' : elIcon(e); b.setAttribute('aria-label', e === undefined ? 'Tube vide' : `${ELEMS[e][0]}, toucher pour vider`); } });
    $('cGo').disabled = L.length < 3 || this.busy();
    $('cEls').querySelectorAll('button').forEach((b, e) => { const left = S.el[e] - (need[e] || 0); b.hidden = !(S.elS & 1 << e); set(b.children[1], fmt(left)); b.classList.toggle('peu', left < doseOf(e)); });
    const key = JSON.stringify([S.rec, S.near, S.pot, S.elS, RECIPES.map(q => q.m && lvl(S, q.m) > 0)]); if (key === this.key) return; this.key = key;
    const has4 = POTS.map((q, n) => [q, n]).filter(([q]) => made(S, q.id)); $('cPotH').hidden = !has4.length;
    $('cPot').innerHTML = has4.map(([q, n]) => `<div class="rec" style="--c:${q.col}"><span class="ri">${icon(ic4(q))}</span><strong>${q.name}</strong><small>${q.info}</small><button data-n="${n}" ${S.pot[n] ? '' : 'disabled'}>${S.pot[n] ? `Verser (${S.pot[n]})` : 'Vide'}</button></div>`).join('');
    $('cPot').querySelectorAll('button').forEach(b => b.onclick = () => { openPanel(null); if (tool !== 'pot' + b.dataset.n) pick('pot' + b.dataset.n); tell(POTS[b.dataset.n].info, 'goal', 4000); });
    const vis = visRec(S), rank = q => made(S, q.id) ? 9 : 3 - ((S.near[q.id] || {}).n || 0); $('cN').textContent = `${S.rec.length}/${RECIPES.length}`;
    $('cRec').innerHTML = vis.sort((a, b) => rank(a) - rank(b)).map(q => {
      const ok = made(S, q.id), n = S.near[q.id];
      return `<button class="rec${ok ? ' ok' : ''}" data-r="${q.id}" style="--c:${ok ? q.col : '#4a7f90'}"><span class="ri">${q.type === 'plante' ? `<canvas width="30" height="30" data-k="${q.k}"></canvas>` : icon(ic4(q))}</span><strong>${ok ? q.name : TYPES[q.type] + ' inconnue'.slice(0, q.type === 'module' || q.type === 'decor' ? -1 : undefined)}</strong><small>${ok ? q.info + (q.m && !lvl(S, q.m) ? `. En attente de : ${UPGRADES[q.m].name}` : '') : n ? `Meilleur essai : ${n.c.map(e => ELEMS[e][0]).join(' + ')}, ${n.n} sur 3` : 'Trouve les deux éléments manquants'}</small><span class="es">${ok ? q.e.map(e => elIcon(e)).join('') : elIcon(q.e[0]) + elAny + elAny}</span></button>`;
    }).join('');
    $('cRec').querySelectorAll('canvas').forEach(c => c.getContext('2d').drawImage(SPR[c.dataset.k][STAGES - 1][2].A, 0, 30 - OY - 1));
    $('cRec').querySelectorAll('.rec').forEach(b => b.onclick = () => { const q = RECIPES.find(r => r.id === b.dataset.r); if (this.busy()) return; if (made(S, q.id) && q.type !== 'potion') return this.say(`${q.name} : tu l’as déjà`); this.slots = []; for (const e of made(S, q.id) ? q.e : [q.e[0]]) if (payEl(S, [...this.slots, e])) this.slots.push(e); else { this.say(`Il te manque : ${ELEMS[e][0]}`, 'bad'); break; } Snd.tick(); this.draw(); $('chimie').scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); });
    const hid = RECIPES.length - vis.length; $('cMore').hidden = !hid; set($('cMore'), `${hid} autres recettes apparaîtront quand tu auras rencontré leurs éléments. Les plus rares tombent des espèces créées.`);
  },
  open() { this.draw(); if (!this.on) { this.on = true; this.last = performance.now(); requestAnimationFrame(t => this.frame(t)); } },
  frame(now) {
    if (panel !== 'chimie') { if (this.fx && this.fx.t < 1.9) { this.fx.t = 1.9; this.done(); } this.on = false; return; } requestAnimationFrame(t => this.frame(t));
    const dt = Math.min(.06, (now - this.last) / 1000); if (dt < .03) return; this.last = now; this.T += dt; const f = this.fx; if (f) { const was = f.t; f.t += dt; if (was < 1.9 && f.t >= 1.9) this.done(); if (f.t > 4) this.fx = null; } this.paint(dt);
  },
  paint(dt) {
    const k = $('cLab').getContext('2d'), W = this.W, H = this.H, T = calm ? 1 : this.T, f = this.fx, u = f ? f.t : -1, run = u >= 0 && u < 1.9, c3 = f ? f.c : this.slots, jx = run && u > 1 && !calm ? Math.round(Math.sin(T * 70) * (u - .9)) : 0;
    const b = (x, y, w, h, c, a = 1) => { k.globalAlpha = a; k.fillStyle = c; k.fillRect(Math.round(x), Math.round(y), w, h); k.globalAlpha = 1; }, glow = (x, y, r, c, a) => { k.globalCompositeOperation = 'lighter'; k.globalAlpha = Math.min(1, a); k.drawImage(lightSpr(c), x - r, y - r, r * 2, r * 2); k.globalAlpha = 1; k.globalCompositeOperation = 'source-over'; };
    b(0, 0, W, H, '#081a26'); for (let y = 0; y < 66; y += 11) for (let x = 0; x < W; x += 15) b(x + (y / 11 % 2) * 7, y, 14, 10, '#0b2231'); b(0, 70, W, 14, '#1a3444'); b(0, 70, W, 1, '#5b8496'); b(0, 72, W, 1, '#0f2430');
    for (let i = 0; i < 9; i++) b(6 + i * 17, 76 + i % 2 * 3, 6, 1, '#234759'); // plan de travail
    // tubes : ils se vident pendant la réaction
    for (let i = 0; i < 3; i++) {
      const x = 22 + i * 22, e = c3[i], h = e === undefined || u >= 1.9 ? 0 : Math.round(20 * (run ? Math.max(0, 1 - Math.max(0, u - .1 * i) / .8) : 1)), c = e === undefined ? '#24505f' : ELEMS[e][1];
      if (h) glow(x + 5, 20, 20, c, .5); b(x - 2, 6, 14, 3, '#8fb4c8'); b(x - 2, 6, 14, 1, '#dff1f8'); b(x, 9, 10, 23, '#12303f'); b(x, 9, 1, 23, '#6f98aa'); b(x + 9, 9, 1, 23, '#3f6476'); b(x + 1, 32 - h, 8, h, c, .9); if (h) { b(x + 1, 32 - h, 8, 1, '#ffffff', .8); for (let j = 0; j < 3; j++) { const q = (T * .7 + j * .35 + i * .2) % 1; b(x + 2 + (j * 3) % 6, 31 - q * (h - 2), 1, 1, '#ffffff', 1 - q); } } b(x + 2, 10, 1, 20, '#ffffff', .35);
      b(x + 3, 32, 4, 3, '#8fb4c8'); b(x + 4, 35, 2, 6 + i * 2, '#5b7f90'); const y = 41 + i * 2; b(x + 4, y, 84 - x, 2, '#5b7f90'); b(x + 4, y, 84 - x, 1, '#9cc0d0');
      if (run && h) for (let j = 0; j < 7; j++) { const q = (T * 2 + j / 7) % 1; b(x + 4 + q * (82 - x), y, 2, 1, c); }
    }
    // alambic
    const X = 88 + jx, m = run ? Math.min(1, u / .9) : 0, hot = f && u > .3 && u < 2.6, mix = f ? f.c[Math.floor(T * 14) % 3] : c3[Math.floor(T * 1.5) % Math.max(1, c3.length)], mc = mix === undefined ? '#2b6a7d' : ELEMS[mix][1];
    if (hot) glow(X, 54, 34 + 6 * Math.sin(T * 20), mc, .9); b(X - 3, 28, 6, 14, '#1d4353'); b(X - 3, 28, 1, 14, '#8fb4c8'); b(X - 5, 26, 10, 3, '#8fb4c8');
    for (let y = -12; y <= 12; y++) { const r = Math.round(Math.sqrt(156 - y * y)); b(X - r, 54 + y, r * 2 + 1, 1, '#14384a'); const lv = 3 - m * 11 + Math.sin(T * 5) * .6; if (y > lv) for (let x = -r + 1; x < r; x++) { const s = Math.sin(x * .5 + y * .7 + T * (run ? 11 : 1.6)); b(X + x, 54 + y, 1, 1, f && u < 2.6 ? ELEMS[f.c[Math.abs(Math.floor(s * 1.5 + 1.5)) % 3]][1] : s > .4 ? '#3f93a8' : '#2b6a7d'); } b(X - r, 54 + y, 1, 1, '#a8cfdd'); b(X + r, 54 + y, 1, 1, '#4f7c8d'); }
    b(X - 7, 46, 2, 5, '#ffffff', .7); b(X - 6, 44, 2, 2, '#ffffff', .7); b(X - 8, 67, 17, 3, '#3a5a6a'); for (let i = 0; i < 5; i++) b(X - 5 + i * 2, 68 - (T * 9 + i * 1.7) % 3 - (run ? 2 : 0), 2, 2, i % 2 ? '#ffd23f' : '#ff7a3a', run ? 1 : .6);
    b(X + 3, 31, 24, 2, '#8fb4c8'); b(X + 26, 31, 2, 10, '#8fb4c8'); if (run && u > 1.1) for (let j = 0; j < 6; j++) b(X + 4 + ((T * 3 + j / 6) % 1) * 22, 31, 2, 1, mc);
    // socle du résultat
    const q = f && u > 1.9 ? f.r.q : null; b(112, 66, 22, 4, '#54798b'); b(114, 64, 18, 2, '#9cc0d0'); b(114, 64, 18, 1, q ? q.col : '#3df5ff'); if (run) glow(123, 58, 8 + u * 9, '#ffffff', u * .4);
    if (q) { glow(123, 52, 30, q.col, .9 * Math.min(1, 4 - u)); const by = 63 - Math.round(Math.abs(Math.sin(Math.min(3.14, (u - 1.9) * 5))) * 6); if (q.type === 'plante') k.drawImage(SPR[q.k][STAGES - 1][2].A, 123 - OX, by - OY); else { const h = ICONS[ic4(q)]; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (parseInt(h.substr(y * 2, 2), 16) >> (7 - x) & 1) b(115 + x * 2, by - 17 + y * 2, 2, 2, x + y < 5 ? '#ffffff' : q.col); } }
    else { k.globalAlpha = .8; b(112, 42, 1, 22, '#6f98aa', .5); b(133, 42, 1, 22, '#6f98aa', .5); for (let i = 0; i < 11; i++) { const r = 10 - i; b(123 - Math.round(Math.sqrt(121 - r * r)), 42 - r, 1, 1, '#a8cfdd', .6); b(122 + Math.round(Math.sqrt(121 - r * r)), 42 - r, 1, 1, '#a8cfdd', .6); } k.globalAlpha = 1; if (!f) for (let i = 0; i < 5; i++) { const x = 119 + i; b(x, 50 + (i === 0 || i === 4 ? 1 : 0), 1, 1, '#3f7486'); } }
    if (f && u > 1.9 && !q) for (let i = 0; i < 7; i++) { const s = (u - 1.9) * 9 + i * 2; b(116 + (i * 7) % 14 + Math.sin(T * 2 + i) * 2, 60 - s, 3, 3, '#6d7890', Math.max(0, .8 - (u - 1.9) * .5)); }
    this.parts = this.parts.filter(p => (p.l -= dt) > 0); for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 40 * dt; b(p.x, p.y, 1, 1, p.c, Math.min(1, p.l * 2)); }
  },
};
const ic4 = q => q.type === 'potion' ? 'fiole' : q.type === 'module' ? 'module' : q.id === 'fontaine' ? 'goutte' : 'fiole2';
// Gouttes d'éléments : elles sautent de la plante puis filent vers le compteur.
function loot(drops) {
  if (!drops.length) return; const p = $('pol'); p.hidden = false; const r = p.getBoundingClientRect(), tx = (r.left + 8) * R.dpr / R.sc, ty = (r.top + 8) * R.dpr / R.sc, n = {};
  drops.forEach((d, m) => { const [x, y] = cellXY(d.i); n[d.e] = (n[d.e] || 0) + 1; (R.loot = R.loot || []).push({ x, y: y - 12, x0: x, y0: y - 12, tx, ty, t: -m * .09, e: d.e, vx: (Math.random() - .5) * 26 }); });
  return Object.entries(n).map(([e, c]) => `${c > 1 ? c + ' ' : ''}${ELEMS[e][0]}`).join(', ');
}
function lootDraw(em, dt) {
  if (!R.loot || !R.loot.length) return; R.loot = R.loot.filter(d => (d.t += dt) < 1.25);
  for (const d of R.loot) { if (d.t < 0) continue; const c = ELEMS[d.e][1]; let x, y; if (d.t < .55) { x = d.x0 + d.vx * d.t; y = d.y0 - 46 * d.t + 74 * d.t * d.t; d.x = x; d.y = y; } else { const u = (d.t - .55) / .7, e = u * u * (3 - 2 * u); x = d.x + (d.tx - d.x) * e; y = d.y + (d.ty - d.y) * e; if (d.t > 1.2 && !d.ok) { d.ok = 1; const p = $('pol'); p.classList.remove('hop'); void p.offsetWidth; p.classList.add('hop'); } }
    x = Math.round(x); y = Math.round(y); em.fillStyle = c; em.fillRect(x - 2, y - 1, 5, 3); em.fillRect(x - 1, y - 2, 3, 5); em.fillStyle = '#ffffff'; em.fillRect(x - 1, y - 1, 1, 1); em.globalAlpha = .5; const s = lightSpr(c); em.drawImage(s, x - 9, y - 9, 18, 18); em.globalAlpha = 1; }
}
