// L'herbier : un musée botanique. Un hall avec les plus belles plantes, des salles de vitrines animées, une fiche plein cadre par espèce.
const RANGS = ['Graine de curieux', 'Jardinier des toits', 'Botaniste', 'Collectionneur', 'Conservateur', 'Maître des serres', 'Grand herboriste', 'Légende de Néo-Tokyo', 'Gardien du Zéro']; // un rang par palier de MILES
const SALLES = ['1re génération', '2e génération', '3e génération', '4e génération', 'Plante des villes', 'Naissance secrète', 'Plante de labo', 'Graine'];
const Herb = {
  rooms: [], el: {}, vis: new Set(), on: false, T: 0, last: 0, filt: 0, one: -1, oneT: 0, var: 0, parts: [], ombre: {}, vus: null,
  build(gens) {
    this.rooms = gens.map(([n, l], i) => ({ n, l, i })); try { const v = JSON.parse(localStorage.getItem('sz-vus')); if (Array.isArray(v)) this.vus = new Set(v); } catch {}
    $('herbier').innerHTML = `<div id="hAll"><div id="hHall"><canvas id="hVit" height="70"></canvas><div id="hRang"><small>Ta collection</small><h2 id="hTi"></h2><p id="hPal"></p><i class="hb"><b id="hBar"></b></i></div><div id="hNb"></div></div><button id="hNext" hidden><canvas width="48" height="48"></canvas><span><small>À portée de main</small><strong></strong><em></em><i class="hb"><b></b></i></span></button><div id="hFil">${['Tout', 'Découvertes', 'À découvrir'].map((t, i) => `<button data-i="${i}" aria-pressed="${!i}">${t}</button>`).join('')}</div>${this.rooms.map(r => `<section data-r="${r.i}"><h3>${r.n}<b></b></h3><i class="hb"><b></b></i><div class="sg"></div></section>`).join('')}</div><div id="hOne" hidden><div id="hSc"><canvas></canvas><button id="hBk" aria-label="Retour à la collection">‹ Collection</button><button class="hp" data-d="-1" aria-label="Plante précédente">‹</button><button class="hp" data-d="1" aria-label="Plante suivante">›</button><div id="hNom"></div></div><div id="hTx"></div></div>`;
    this.io = 'IntersectionObserver' in window ? new IntersectionObserver(l => l.forEach(e => e.isIntersecting ? this.vis.add(e.target) : this.vis.delete(e.target)), { root: $('hAll'), rootMargin: '60px' }) : null;
    for (const r of this.rooms) {
      const g = $('herbier').querySelector(`[data-r="${r.i}"]`); r.el = g; const box = g.lastChild;
      for (const k of r.l) { const b = document.createElement('button'); b.className = 'spec'; b.k = k; b.r = r.i; b.style.setProperty('--c', PLANTS[k].col); b.innerHTML = '<canvas width="64" height="58"></canvas><strong></strong><small></small>'; b.onclick = () => { Snd.tick(); this.open(k); }; box.append(b); this.el[k] = b; this.io ? this.io.observe(b) : this.vis.add(b); }
      const s = document.createElement('div'); s.className = 'spec scel'; s.innerHTML = '<canvas width="64" height="58"></canvas><strong></strong><small>Crée d’autres espèces pour les révéler</small>'; box.append(s); r.sc = s;
    }
    $('hFil').querySelectorAll('button').forEach(b => b.onclick = () => { this.filt = +b.dataset.i; $('hFil').querySelectorAll('button').forEach(c => c.setAttribute('aria-pressed', c === b)); Snd.tick(); this.key = ''; this.list(); });
    $('hNext').onclick = () => { Snd.tick(); this.open(aimOf(S)); }; $('hBk').onclick = () => { Snd.tick(); this.close(); };
    $('hOne').querySelectorAll('.hp').forEach(b => b.onclick = () => this.step(+b.dataset.d)); $('hSc').firstChild.onclick = () => { if (unlocked(S, this.one)) { this.oneT = 0; Snd.link(4); } };
    let x0 = null, y0 = 0; $('hSc').addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true }); $('hSc').addEventListener('touchend', e => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0, h = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(d) > 45 && Math.abs(d) > Math.abs(h) * 1.5) this.step(d < 0 ? 1 : -1); });
    $('hVit').onclick = e => { const r = e.currentTarget.getBoundingClientRect(), n = Math.floor((e.clientX - r.left) / r.width * (this.best || []).length), k = (this.best || [])[n]; if (k >= 0) { Snd.tick(); this.open(k); } };
  },
  // Ce que l'on peut voir : trouvé, suivi, ou faisable maintenant. Le reste est scellé.
  seen(q) { const P = PLANTS[q]; return unlocked(S, q) || q === S.aim || (P.lab ? false : P.from ? P.from.every(p => unlocked(S, p)) && P.need.every(c => c[0] !== 'city' || townOf(c[1]) <= S.district) : BASE.indexOf(q) === S.seen); },
  salle(k) { return this.rooms.find(r => r.l.includes(k)); },
  neuf(k) { return !!this.vus && unlocked(S, k) && !this.vus.has(k); },
  voir(k) { if (!this.vus) return; this.vus.add(k); this.garde(); },
  garde() { try { localStorage.setItem('sz-vus', JSON.stringify([...this.vus])); } catch {} },
  // Au tout premier passage, ce que le joueur possède déjà n'est pas « nouveau ».
  tick() { if (!this.vus) { this.vus = new Set(PLANTS.map((_, k) => k).filter(k => unlocked(S, k))); this.garde(); } return PLANTS.some((_, k) => PLANTS[k].from && this.neuf(k)); },
  enter(k = -1) { if (k >= 0) this.open(k); else if (this.one >= 0) this.close(); this.draw(true); if (!this.on) { this.on = true; this.last = performance.now(); requestAnimationFrame(t => this.frame(t)); } },
  open(k) { if (k < 0) return; this.one = k; this.oneT = 0; this.var = 0; this.parts = []; this.fk = ''; $('hAll').hidden = true; $('hOne').hidden = false; $('hTx').scrollTop = 0; $('hOne').scrollTop = 0; this.voir(k); this.fiche(); },
  close() { const k = this.one; this.one = -1; $('hOne').hidden = true; $('hAll').hidden = false; this.key = ''; this.list(); if (this.el[k] && !this.el[k].hidden) this.el[k].scrollIntoView({ block: 'nearest' }); },
  step(d) { const l = this.rooms.flatMap(r => r.l).filter(k => this.seen(k)), n = l.indexOf(this.one); Snd.tick(); this.open(l[(n + d + l.length) % l.length]); },
  draw(force) { if (this.one >= 0) this.fiche(); else if (force || this.T - (this.lt || 0) > 1) { this.lt = this.T; this.list(); } },
  // ---- le hall et les salles ----
  list() {
    const got = PLANTS.map((_, k) => k).filter(k => unlocked(S, k)), n = S.found.length, ran = MILES.filter(([m]) => n >= m).length, nx = MILES[ran], pv = ran ? MILES[ran - 1][0] : 0, or = goldCount(S), va = varCount(S), aim = aimOf(S), at = aim >= 0 ? track(S, aim, BR) : null;
    const key = [got.length, n, or, va, this.filt, S.aim, aim, at && at.done, S.district, S.seen, collBonus(S).toFixed(3), [...this.vus || []].length, Object.keys(S.xp).map(k => mastery(S, k)).join('')].join('|'); if (key === this.key) return; this.key = key;
    set($('hTi'), RANGS[ran]); $('hPal').innerHTML = nx ? `Encore <b>${nx[0] - n}</b> espèce${nx[0] - n > 1 ? 's' : ''} avant le rang <b>${RANGS[ran + 1]}</b>` : 'Le rang le plus haut. Personne n’a une collection comme la tienne.'; $('hBar').style.width = (nx ? (n - pv) / (nx[0] - pv) * 100 : 100) + '%';
    $('hNb').innerHTML = [[`${got.length}<i>/${PLANTS.length}</i>`, 'plantes'], [`+${Math.round((collBonus(S) - 1) * 100)}<i> %</i>`, 'de gains'], [or, 'en or'], [va, va > 1 ? 'variantes' : 'variante']].map(([a, b]) => `<span><b>${a}</b>${b}</span>`).join('');
    this.best = [...S.found, ...LABP.filter(k => unlocked(S, k))].sort((a, b) => genOf(b) - genOf(a) || PLANTS[b].cost - PLANTS[a].cost).concat(BASE.slice(0, S.seen).reverse());
    const N = $('hNext'); N.hidden = aim < 0 || this.filt === 1; if (!N.hidden) { N.style.setProperty('--c', PLANTS[aim].col); set(N.querySelector('strong'), this.nom(aim)); set(N.querySelector('em'), at.done === at.steps.length ? 'Tout est réuni, la naissance approche' : `${at.done} condition${at.done > 1 ? 's' : ''} sur ${at.steps.length} déjà réunie${at.done > 1 ? 's' : ''}`); N.querySelector('.hb b').style.width = at.done / at.steps.length * 100 + '%'; }
    for (const r of this.rooms) {
      let hid = 0, show = 0, g = 0; const cac = [];
      for (const k of r.l) {
        const e = this.el[k], ok = unlocked(S, k), v = this.seen(k); if (ok) g++; if (!v) { hid++; cac.push(k); } e.hidden = !v || this.filt === 1 && !ok || this.filt === 2 && ok; if (e.hidden) continue; show++;
        const m = mastery(S, k), t = !ok && PLANTS[k].from ? track(S, k, BR) : null; e.className = 'spec' + (ok ? ' got' : '') + (m ? ' m' + m : '') + (k === S.aim ? ' aim' : '') + (this.neuf(k) ? ' neuf' : ''); e.m = m; e.ok = ok; e.va = S.vars[k];
        set(e.children[1], ok ? PLANTS[k].name : this.nom(k)); set(e.children[2], ok ? m ? `Maîtrise ${MASTERY[m - 1][0].toLowerCase()}` : `${fmt(S.xp[k] || 0)} récolte${(S.xp[k] || 0) > 1 ? 's' : ''}` : t ? `${t.done}/${t.steps.length} conditions réunies` : 'Prochaine graine'); e.setAttribute('aria-label', ok ? PLANTS[k].name : 'Plante à découvrir, ' + this.nom(k));
      }
      r.sc.hidden = !hid || this.filt === 1; r.cac = cac; if (hid) { set(r.sc.children[1], `${hid} scellée${hid > 1 ? 's' : ''}`); set(r.sc.children[2], r.i === 6 ? 'Elles s’assemblent au Labo' : r.i === 7 ? 'Elles arrivent en boutique avec tes lumens' : r.i === 4 ? 'Elles t’attendent dans d’autres villes' : 'Crée d’autres espèces pour les révéler'); }
      r.el.hidden = !show && (r.sc.hidden || !g && r.i > 0 && !(this.rooms[r.i - 1] || { g: 1 }).g); r.g = g; const full = g === r.l.length; r.el.classList.toggle('plein', full); set(r.el.querySelector('h3 b'), full ? 'Salle complète' : `${g}/${r.l.length}`); r.el.querySelector('.hb b').style.width = g / r.l.length * 100 + '%'; if (!r.sc.hidden) this.scelle(r);
    }
  },
  nom(k) { const P = PLANTS[k]; return P.from ? P.from.map(p => unlocked(S, p) ? PLANTS[p].name.split(/[- ]/)[0] : '?').join(' + ') : 'Graine mystère'; },
  // ---- dessin ----
  // Silhouette : le corps presque noir et son liseré dans la couleur de la plante. Assez pour reconnaître une forme, pas la plante.
  ombr(k) {
    if (this.ombre[k]) return this.ombre[k]; const a = Reveal.sprite(k, STAGES - 1, 2).A, tint = c => { const m = mk(PW + 2, PH + 2), x = m.getContext('2d'); x.drawImage(a, 1, 1); x.globalCompositeOperation = 'source-in'; x.fillStyle = c; x.fillRect(0, 0, PW + 2, PH + 2); return m; };
    const L = tint(PLANTS[k].col), B = tint('#06121c'), r = mk(PW + 2, PH + 2), x = r.getContext('2d'); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) x.drawImage(L, i, j); return this.ombre[k] = [r, B];
  },
  lit(c, x, y, r, col, a) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.max(0, Math.min(1, a)); c.drawImage(lightSpr(col), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; },
  // Fond de vitrine : un motif par salle, éclairé d'en haut.
  fond(c, W, H, sol, i, col, on) {
    const [r, g, b] = rgb(col), z = on ? 1 : .35; for (let y = 0; y < H; y += 2) { const u = y / H, q = z * (.1 + .16 * u); c.fillStyle = `rgb(${8 + r * q | 0},${18 + g * q | 0},${30 + b * q | 0})`; c.fillRect(0, y, W, 2); }
    c.fillStyle = col; c.globalAlpha = on ? .13 : .06; const cx = W >> 1;
    if (i === 0) for (let x = 5; x < W; x += 9) c.fillRect(x, 0, 1, sol); // serre
    else if (i === 1) for (let q = 12; q < W; q += 12) for (let a = 0; a < 40; a++) c.fillRect(Math.round(cx + Math.cos(a / 40 * 3.1416) * q), Math.round(sol - Math.sin(a / 40 * 3.1416) * q), 1, 1); // arches
    else if (i === 2) for (let y = 4; y < sol; y += 8) for (let x = y / 8 % 2 ? 2 : 8; x < W; x += 12) { c.fillRect(x, y, 5, 1); c.fillRect(x - 1, y + 1, 1, 3); c.fillRect(x + 5, y + 1, 1, 3); c.fillRect(x, y + 4, 5, 1); } // alvéoles
    else if (i === 3) for (let n = 0; n < 34; n++) c.fillRect(n * 37 % W, n * 23 % sol, n % 5 ? 1 : 2, n % 5 ? 1 : 2); // nuit étoilée
    else if (i === 4) for (let x = 0, n = 0; x < W; n++) { const w = 6 + n * 5 % 6, h = 14 + n * 17 % 26; c.fillRect(x, sol - h, w, h); x += w + 1; } // la ville
    else if (i === 5) for (let y = 0; y < sol; y += 6) for (let x = y % 12 ? 3 : 0; x < W; x += 6) c.fillRect(x, y, 3, 3); // damier
    else if (i === 6) for (let y = 6; y < sol; y += 10) { c.fillRect(0, y, W, 1); for (let x = 4 + y % 7; x < W; x += 13) c.fillRect(x, y - 5, 3, 5); } // étagères à fioles
    else for (let y = 5; y < sol; y += 9) c.fillRect(0, y, W, 1);
    c.globalAlpha = 1; c.fillStyle = '#071019'; c.fillRect(0, sol + 3, W, H - sol - 3); c.fillStyle = on ? col : '#24505f'; c.globalAlpha = on ? .35 : .3; c.fillRect(0, sol + 3, W, 1); c.globalAlpha = 1;
  },
  socle(c, x, y, w, col, on) { const p = (a, b, d, e, f) => { c.fillStyle = f; c.fillRect(Math.round(a), b, d, e); }; p(x - w / 2, y, w, 2, on ? '#c8dbe4' : '#3a5664'); p(x - w / 2, y + 2, w, 1, on ? col : '#24505f'); p(x - w / 2 + 2, y + 3, w - 4, 5, on ? '#33475a' : '#182c38'); p(x - w / 2 + 2, y + 3, 1, 5, on ? '#7f9fb0' : '#24404e'); },
  rayon(c, x, y0, y1, w, col, a) { c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(0, y0, 0, y1), q = rgb(col).join(); g.addColorStop(0, `rgba(${q},${a})`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.beginPath(); c.moveTo(x - w * .25, y0); c.lineTo(x + w * .25, y0); c.lineTo(x + w, y1); c.lineTo(x - w, y1); c.fill(); c.globalCompositeOperation = 'source-over'; },
  balance(n = 0) { return calm ? 2 : Math.round(2 + 1.9 * Math.sin(this.T * 1.7 + n)); },
  carte(e) {
    const c = e.firstChild.getContext('2d'), k = e.k, P = PLANTS[k], W = 64, H = 58, x = 32, y = 47, T = calm ? 1 : this.T + k * 1.7; c.imageSmoothingEnabled = false;
    if (!e.bg || e.bg.ok !== e.ok) { const b = e.bg = mk(W, H); b.ok = e.ok; const q = b.getContext('2d'); this.fond(q, W, H, y, e.r, P.col, e.ok); if (e.ok) this.rayon(q, x, 0, y, 20, '#ffffff', .22); this.socle(q, x, y, 28, P.col, e.ok); }
    c.drawImage(e.bg, 0, 0);
    if (e.ok) {
      this.lit(c, x, y - 16, 30, P.col, .55 + .12 * Math.sin(T * 1.6)); const s = Reveal.sprite(k, STAGES - 1, this.balance(k)); c.drawImage(s.A, x - OX, y - OY - 1);
      c.fillStyle = P.col; for (let i = 0; i < 6; i++) { const u = (T * .16 + i * .173) % 1; c.globalAlpha = Math.sin(u * 3.14); c.fillRect(Math.round(x + Math.sin(T * .5 + i * 2.3) * 22), Math.round(y - 4 - u * 38), 1, 1); } c.globalAlpha = 1;
      if (e.m) { const M = MASTERY[e.m - 1][1]; c.fillStyle = M; for (const [a, b, f, g] of [[0, 0, 1, 1], [W, 0, -1, 1], [0, H, 1, -1], [W, H, -1, -1]]) { const L = e.m === 3 ? 14 : 8; c.fillRect(f > 0 ? a : a - L, g > 0 ? b : b - 2, L, 2); c.fillRect(f > 0 ? a : a - 2, g > 0 ? b : b - L, 2, L); } if (e.m === 3) { const u = (T * .35) % 1.6; c.fillStyle = '#ffffff'; if (u < 1) { c.globalAlpha = Math.sin(u * 3.14); const X = Math.round(4 + u * (W - 9)); c.fillRect(X - 2, 1, 5, 1); c.fillRect(X, 0, 1, 3); c.globalAlpha = 1; } } }
      if (e.va) VARIANTS.forEach((v, i) => { if (!e.va[i]) return; const X = 5, Y = 6 + i * 6; c.fillStyle = v[1]; c.fillRect(X - 1, Y, 3, 1); c.fillRect(X, Y - 1, 1, 3); c.fillStyle = '#fff'; c.fillRect(X, Y, 1, 1); });
    } else { const [r, b] = this.ombr(k), u = .5 + .4 * Math.sin(T * 1.8); this.lit(c, x, y - 16, 26, P.col, .16 + .14 * u); c.globalAlpha = .35 + .55 * u; c.drawImage(r, x - OX - 1, y - OY - 2); c.globalAlpha = 1; c.drawImage(b, x - OX - 1, y - OY - 2); this.question(c, x, y - 17, P.col, .6 + .4 * u); }
  },
  question(c, x, y, col, a, z = 1) { c.globalAlpha = a; c.fillStyle = '#ffffff'; ['.###.', '#...#', '...#.', '..#..', '.....', '..#..'].forEach((l, j) => [...l].forEach((h, i) => { if (h === '#') c.fillRect(x - 2 * z + (i - 0) * z, y - 3 * z + j * z, z, z); })); c.globalAlpha = 1; },
  scelle(r) {
    const c = r.sc.firstChild.getContext('2d'); c.imageSmoothingEnabled = false; this.fond(c, 64, 58, 47, r.i, '#6f98a6', false); const l = r.cac.slice(0, 3); l.forEach((k, i) => { const [o, b] = this.ombr(k), x = [32, 14, 50][i], y = i ? 44 : 48; c.globalAlpha = i ? .3 : .5; c.drawImage(o, x - OX - 1, y - OY - 2); c.globalAlpha = 1; c.drawImage(b, x - OX - 1, y - OY - 2); });
    c.fillStyle = '#0b1c28'; c.fillRect(24, 26, 17, 14); c.fillStyle = '#ffd23f'; c.fillRect(25, 27, 15, 12); c.fillStyle = '#ffe9a0'; c.fillRect(25, 27, 15, 2); c.fillStyle = '#d5e8eb'; c.fillRect(28, 20, 2, 7); c.fillRect(35, 20, 2, 7); c.fillRect(29, 19, 7, 2); c.fillStyle = '#3a2406'; c.fillRect(31, 31, 3, 3); c.fillRect(32, 33, 1, 3);
  },
  // Le hall : les plus belles plantes sous les verrières, la plus rare au centre.
  hall() {
    const cv = $('hVit'), w = cv.clientWidth; if (!w) return; const n = Math.max(3, Math.min(9, Math.floor(w / 100))) | 1, W = Math.max(n * 36, Math.round(w / 3)), H = 70; if (cv.width !== W) { cv.width = W; this.hbg = null; }
    const c = cv.getContext('2d'), y = 56, l = (this.best || []).slice(0, n), T = calm ? 1 : this.T, pas = W / n, at = Array(n).fill(-1); c.imageSmoothingEnabled = false; l.forEach((k, i) => { at[(n >> 1) + (i % 2 ? 1 : -1) * Math.ceil(i / 2)] = k; });
    if (!this.hbg) { const b = this.hbg = mk(W, H), q = b.getContext('2d'); for (let j = 0; j < H; j += 2) { q.fillStyle = `rgb(${12 + j * .5 | 0},${16 + j * .22 | 0},${38 + j * .5 | 0})`; q.fillRect(0, j, W, 2); } for (let x = 0, i = 0; x < W; i++) { const a = 5 + i * 7 % 9, h = 16 + i * 19 % 30; q.fillStyle = i % 2 ? '#101a3a' : '#151f44'; q.fillRect(x, y - h, a, h); for (let j = y - h + 3; j < y - 3; j += 4) if ((i * 5 + j) % 3) { q.fillStyle = ['#ff5fae', '#ffd27a', '#5fe0ff'][(i + j) % 3]; q.globalAlpha = .55; q.fillRect(x + 1 + (j + i) % Math.max(1, a - 2), j, 1, 1); q.globalAlpha = 1; } x += a; }
      for (let i = 0; i <= n; i++) { const x = Math.round(i * pas); q.fillStyle = '#5f7f92'; q.fillRect(x - 1, 0, 3, y); q.fillStyle = '#c4dbe6'; q.fillRect(x - 1, 0, 1, y); } for (let i = 0; i < n; i++) for (let a = 0; a <= pas; a++) { const v = (a / pas - .5) * 2, h = Math.round(11 * v * v); q.fillStyle = '#24394a'; q.fillRect(Math.round(i * pas + a), 0, 1, h); q.fillStyle = '#8fb0c0'; q.fillRect(Math.round(i * pas + a), h, 1, 1); } q.fillStyle = '#0c1420'; q.fillRect(0, y + 3, W, H); q.fillStyle = '#ffd23f'; q.globalAlpha = .5; q.fillRect(0, y + 3, W, 1); q.globalAlpha = 1; }
    c.drawImage(this.hbg, 0, 0); this.best && (this.ordre = at);
    at.forEach((k, i) => { const x = Math.round((i + .5) * pas), mid = i === n >> 1, Y = y - (mid ? 6 : 0); if (k < 0) { this.socle(c, x, Y, 24, '#24505f', false); return; } const P = PLANTS[k]; this.rayon(c, x, 4, Y, 15, P.col, .35); this.lit(c, x, Y - 14, mid ? 34 : 26, P.col, .6 + .15 * Math.sin(T * 1.5 + i)); if (mid) this.socle(c, x, Y + 5, 32, '#ffd23f', true); this.socle(c, x, Y, 24, mid ? '#ffd23f' : P.col, true); c.drawImage(Reveal.sprite(k, STAGES - 1, this.balance(i)).A, x - OX, Y - OY - 1); });
    c.fillStyle = '#ffe9a8'; for (let i = 0; i < 14; i++) { const u = (T * .06 + i * .071) % 1; c.globalAlpha = .7 * Math.sin(u * 3.14); c.fillRect(Math.round((i * 53 + Math.sin(T * .4 + i) * 9) % W), Math.round(y - u * 46), 1, 1); } c.globalAlpha = 1;
  },
  suite() { const N = $('hNext'), k = aimOf(S); if (N.hidden || k < 0) return; const c = N.firstChild.getContext('2d'), u = .5 + .5 * Math.sin((calm ? 0 : this.T) * 2.4), [r, b] = this.ombr(k); c.clearRect(0, 0, 48, 48); this.lit(c, 24, 26, 26, PLANTS[k].col, .3 + .35 * u); c.globalAlpha = .5 + .5 * u; c.drawImage(r, 8, 4); c.globalAlpha = 1; c.drawImage(b, 8, 4); this.question(c, 24, 26, '#fff', 1); },
  // ---- la fiche ----
  fiche() {
    const k = this.one, P = PLANTS[k], ok = unlocked(S, k), t = P.from ? track(S, k, BR) : null, ml = mastery(S, k), xp = S.xp[k] || 0, vr = S.vars[k] || [0, 0, 0], r = this.salle(k), kids = usesOf(k), kid = h => unlocked(S, h) ? 2 : this.seen(h) ? 1 : 0;
    const key = [k, ok, S.aim, t && stepsHtml(t), ml, xp, vr, this.var, kids.map(kid).join(''), S.district].join('|'); if (key === this.fk) return; this.fk = key; $('hOne').style.setProperty('--c', P.col);
    $('hNom').innerHTML = `<small>${SALLES[r.i]} · n° ${String(k + 1).padStart(3, '0')}</small><h2>${ok ? P.name : P.from ? 'Espèce inconnue' : 'Graine mystère'}</h2>`;
    const mini = (q, m) => `<button class="mi${m === 2 ? '' : m ? ' nuit' : ' nuit clos'}" ${m ? `data-k="${q}"` : 'disabled'} style="--c:${PLANTS[q].col}"><canvas width="34" height="40" data-s="${q}" data-m="${m}"></canvas><span>${m === 2 ? PLANTS[q].name : m ? 'À découvrir' : 'Scellée'}</span></button>`;
    const nx = ml < 3 ? mastNeed(k, ml) : 0, sais = has(S, 'saison') ? seasonOf(k) >= 0 ? `<span style="color:${SEASONS[seasonOf(k)][1]}">${SEASONS[seasonOf(k)][0]}</span>` : 'Toutes' : '';
    $('hTx').innerHTML = `<p class="eff">${P.info}${needy(k) ? `<small>${FEM(k) ? 'Elle' : 'Il'} ${onlyIf(k)}</small>` : ''}</p>`
      + (ok ? `<div class="stt">${[[clock(growTime(S, k)), 'pour pousser'], [fmt(valOf(S, k) * (ml ? MASTERY[ml - 1][2] : 1)), 'lumens de base'], [fmt(xp), xp > 1 ? 'récoltes' : 'récolte'], sais && [sais, sais === "Toutes" ? "les saisons" : "sa saison"]].filter(Boolean).map(([a, b]) => `<span><b>${a}</b>${b}</span>`).join('')}</div>` : '')
      + (!ok && t ? `<h4>Ce qu’il faut réunir <b>${t.done}/${t.steps.length}</b></h4><div class="st">${stepsHtml(t)}</div><button class="fol" aria-pressed="${S.aim === k}">${S.aim === k ? 'Ne plus suivre' : 'Me guider pour la créer'}</button><p class="ti">Naît en ${BREED} s quand tout est coché, ou tout de suite contre ${costText(forceCost(k))} avec Croiser.</p>` : '')
      + (ok ? `<h4>Maîtrise <b>${ml ? `gains x${String(MASTERY[ml - 1][2]).replace('.', ',')}` : ''}</b></h4><div class="med">${MASTERY.map((m, i) => `<span class="${ml > i ? 'on' : ''}" style="--m:${m[1]}"><i></i>${m[0]}<small>${fmt(mastNeed(k, i))}</small></span>`).join('')}</div><i class="hb"><b style="width:${ml < 3 ? Math.min(100, xp / nx * 100) : 100}%;background:${MASTERY[Math.min(2, ml)][1]}"></b></i><p class="ti">${ml < 3 ? `Encore ${fmt(nx - xp)} récolte${nx - xp > 1 ? 's' : ''} pour ${ml === 0 ? 'le bronze' : ml === 1 ? 'l’argent' : 'l’or'}` : 'Maîtrise parfaite'}</p>`
        + `<h4>Variantes rares <b>${vr.filter(Boolean).length}/3</b></h4><div class="vas"><button data-v="0" aria-pressed="${!this.var}" style="--m:${P.col}"><canvas width="34" height="40"></canvas>Normale</button>${VARIANTS.map((v, i) => `<button data-v="${i + 1}" ${vr[i] ? '' : 'disabled'} aria-pressed="${this.var === i + 1}" style="--m:${v[1]}"><canvas width="34" height="40"></canvas>${['Dorée', 'Holo', 'Noire'][i]}${vr[i] ? ` x${vr[i]}` : ''}</button>`).join('')}</div>` : '')
      + (P.from ? `<h4>Ses parents</h4><div class="fam">${P.from.map(q => mini(q, unlocked(S, q) ? 2 : this.seen(q) ? 1 : 0)).join('')}</div>${ok ? `<p class="ti">Pour en refaire naître une : ${costText(forceCost(k))} avec Croiser.</p>` : ''}` : P.lab && ok ? '<p class="ti">Assemblée au Labo.</p>' : '')
      + (ok && kids.length ? `<h4>Ses descendants <b>${kids.filter(h => kid(h) === 2).length}/${kids.length}</b></h4><div class="fam">${kids.sort((a, b) => kid(b) - kid(a)).map(h => mini(h, kid(h))).join('')}</div>` : '')
      + (ok ? `<button class="plt">La planter · ${fmt(seedCost(S, k))}</button>` : '');
    $('hTx').querySelectorAll('.mi').forEach(b => { const c = b.firstChild, x = c.getContext('2d'), q = +c.dataset.s; if (c.dataset.m === '2') { this.lit(x, 17, 24, 20, PLANTS[q].col, .45); x.drawImage(Reveal.sprite(q, STAGES - 1, 2).A, 2, 1); } else { const [o, d] = this.ombr(q); x.globalAlpha = c.dataset.m === '1' ? .9 : .35; x.drawImage(o, 1, 0); x.globalAlpha = 1; x.drawImage(d, 1, 0); } if (b.dataset.k) b.onclick = () => { Snd.tick(); this.open(q); }; });
    $('hTx').querySelectorAll('.vas button').forEach(b => { const v = +b.dataset.v, x = b.firstChild.getContext('2d'); if (!v || vr[v - 1]) { this.lit(x, 17, 24, 20, v ? VARIANTS[v - 1][1] : P.col, .45); x.drawImage((v ? varSpr(k, STAGES - 1, 2, v, 0) : Reveal.sprite(k, STAGES - 1, 2)).A, 2, 1); } else { x.globalAlpha = .5; const [o, d] = this.ombr(k); x.drawImage(o, 1, 0); x.globalAlpha = 1; x.drawImage(d, 1, 0); } b.onclick = () => { this.var = v; Snd.link(3 + v * 2); this.fiche(); }; });
    const f = $('hTx').querySelector('.fol'), p = $('hTx').querySelector('.plt');
    if (f) f.onclick = () => { tuto('herbier'); if (S.aim === k) { unfollow(); return this.fiche(); } S.aim = k; Snd.tick(); save(); openPanel(null); tell(`Espèce suivie : ${this.nom(k)}`, 'goal', 2600); goals(); };
    if (p) p.onclick = () => { openPanel(null); if (tool !== k) pick(k); tell(`${P.name} : touche une cuve pour la planter`, 'goal', 3000); };
  },
  // La plante pousse sous les yeux du joueur, éclot, puis se balance. Toucher la vitrine rejoue la scène.
  scene(dt) {
    const cv = $('hSc').firstChild, w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; const sc = Math.max(2, Math.min(Math.floor(h / 62), Math.floor(w / 60))), W = Math.ceil(w / sc), H = Math.ceil(h / sc); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; this.sbg = null; }
    const k = this.one, P = PLANTS[k], ok = unlocked(S, k), i = this.salle(k).i, c = cv.getContext('2d'), x = W >> 1, y = Math.round(H * .7), T = calm ? 1 : this.T, col = this.var ? VARIANTS[this.var - 1][1] : P.col, id = [k, ok, col].join(); c.imageSmoothingEnabled = false; const was = this.oneT; this.oneT += dt; const t = calm ? 9 : this.oneT, ec = 1.5;
    if (!this.sbg || this.sbg.id !== id) { const b = this.sbg = mk(W, H), q = b.getContext('2d'); b.id = id; this.fond(q, W, H, y, i, col, ok); this.socle(q, x, y, 34, mastery(S, k) === 3 ? '#ffd23f' : col, ok); }
    c.drawImage(this.sbg, 0, 0);
    if (!ok) { const [r, b] = this.ombr(k), u = .5 + .5 * Math.sin(T * 1.8); this.lit(c, x, y - 18, 46, col, .25 + .25 * u); for (let n = 0; n < 16; n++) { const a = n * 2.4 + T * .5, d = 16 + (n * 13 + T * 6) % 26; c.globalAlpha = .7 * (1 - (d - 16) / 26); c.fillStyle = col; c.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y - 18 + Math.sin(a) * d * .8), 1, 1); } c.globalAlpha = .5 + .5 * u; c.drawImage(r, x - OX - 1, y - OY - 2); c.globalAlpha = 1; c.drawImage(b, x - OX - 1, y - OY - 2); this.question(c, x, y - 18, '#fff', 1, 2); return; }
    const mur = t >= ec, z = mur ? Math.min(1, (t - ec) * 2) : 0; this.rayon(c, x, 0, y, 30, '#ffffff', .1 + .16 * z);
    if (z) { c.globalCompositeOperation = 'lighter'; const [r, g, b] = rgb(col); for (let n = 0; n < 10; n++) { const a = n * .6283 + T * .15; const L = c.createRadialGradient(x, y - 18, 8, x, y - 18, 64); L.addColorStop(0, `rgba(${r},${g},${b},${.2 * z})`); L.addColorStop(1, `rgba(${r},${g},${b},0)`); c.fillStyle = L; c.beginPath(); c.moveTo(x, y - 18); c.arc(x, y - 18, 64, a, a + .22); c.fill(); } c.globalCompositeOperation = 'source-over'; }
    this.lit(c, x, y - 18, 22 + 26 * z, col, .35 + .4 * z); const st = mur ? STAGES - 1 : Math.min(STAGES - 2, Math.floor(t / ec * (STAGES - 1))), sw = this.balance(), s = this.var ? varSpr(k, st, sw, this.var, 0) : Reveal.sprite(k, st, sw);
    c.save(); c.globalAlpha = .22; c.translate(0, 2 * y + 8); c.scale(1, -1); c.drawImage(s.A, x - OX, y - OY - 1); c.restore(); c.fillStyle = ok ? '#c8dbe4' : '#3a5664'; c.drawImage(this.sbg, x - 17, y, 34, 8, x - 17, y, 34, 8); c.drawImage(s.A, x - OX, y - OY - 1);
    if (was < ec && t >= ec && !calm) for (let n = 0; n < 46; n++) { const a = Math.random() * 6.28, v = 14 + Math.random() * 50; this.parts.push({ x, y: y - 18, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 12, l: .6 + Math.random() * .9, c: n % 3 ? col : '#ffffff' }); }
    this.parts = this.parts.filter(p => (p.l -= dt) > 0); for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 22 * dt; p.vx *= 1 - dt; c.globalAlpha = Math.min(1, p.l * 1.6); c.fillStyle = p.c; c.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
    for (let n = 0; n < 16; n++) { const u = (T * .11 + n * .0625) % 1; c.globalAlpha = z * Math.sin(u * 3.14); c.fillStyle = n % 4 ? col : '#ffffff'; c.fillRect(Math.round(x + Math.sin(T * .4 + n * 2.3) * (14 + n * 2)), Math.round(y - u * 52), 1, 1); } c.globalAlpha = 1;
  },
  frame(now) {
    if (panel !== 'herbier') { this.on = false; return; } requestAnimationFrame(t => this.frame(t)); const dt = Math.min(.2, (now - this.last) / 1000), one = this.one >= 0; if (dt < (one ? .04 : .09) || Reveal.on) return; this.last = now; this.T += dt;
    if (one) return this.scene(dt); for (const e of this.vis) if (!e.hidden) this.carte(e); if ($('hAll').scrollTop < 260) { this.hall(); this.suite(); }
  },
};
