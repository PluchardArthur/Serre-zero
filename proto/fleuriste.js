// La fleuriste de nuit : cinq nuits, des habitants, des demandes à mots couverts. On croise des plantes pour leur répondre.
const SAVE = 'sz-fleuriste';
const T = { calme: 'calme', sommeil: 'sommeil', courage: 'courage', souvenir: 'souvenir', joie: 'joie', chaleur: 'chaleur', clarte: 'clarté', lien: 'lien' };
const TR = { // les vertus de chaque plante
  0: ['clarte', 'calme'], 1: ['joie', 'lien'], 2: ['sommeil', 'calme'], 3: ['courage', 'clarte'], 4: ['souvenir', 'calme'], 5: ['chaleur', 'courage'],
  6: ['lien', 'souvenir'], 7: ['joie', 'clarte'], 8: ['chaleur', 'lien'], 9: ['courage', 'joie'], 10: ['sommeil', 'clarte'], 11: ['courage', 'calme'],
  12: ['souvenir', 'joie'], 13: ['chaleur', 'sommeil'], 14: ['souvenir', 'sommeil'], 15: ['courage', 'lien'], 16: ['chaleur', 'joie'], 17: ['chaleur', 'souvenir'],
};
const CROSS = { '0+1': 6, '0+3': 7, '1+2': 8, '1+3': 9, '0+2': 10, '2+3': 11, '1+4': 12, '2+5': 13, '2+4': 14, '3+4': 15, '1+5': 16, '4+5': 17, '0+4': 6, '0+5': 16, '3+5': 15 };
const WHO = {
  haru: { n: 'Haru', d: 'étudiant', skin: '#e8bfa4', hair: '#2a2030', coat: '#3a5a8a', style: 0 },
  mika: { n: 'Mika', d: '8 ans, cinquième étage', skin: '#f0c8a8', hair: '#6a3a24', coat: '#d8a020', style: 1 },
  sato: { n: 'Mme Sato', d: 'retraitée', skin: '#d8b098', hair: '#c8c8d4', coat: '#6a3a6a', style: 2 },
  ren: { n: 'Ren', d: 'coursière', skin: '#c89478', hair: '#d8486a', coat: '#2a6a5a', style: 3 },
  kuro: { n: 'M. Kuroda', d: 'gardien d’immeuble', skin: '#d0a888', hair: '#4a4a52', coat: '#5a4a3a', style: 4 },
};
// want : les deux vertus attendues ; no : celle à éviter. good / mid / bad : la réaction.
const V = {
  haru1: { w: 'haru', say: 'Demain je passe un oral. Je connais tout par cœur… mais dès qu’on me regarde, ma tête se vide.', ask: '« Ce qu’il me faudrait ? Ne plus trembler. Et surtout y voir net dans mes idées. »', want: ['courage', 'clarte'], good: 'Rien qu’en la tenant, j’ai envie de parler fort. Merci !', mid: 'C’est gentil. J’essaierai de ne pas trop bafouiller…', bad: 'Euh… je crois que je vais m’endormir sur ma chaise.' },
  mika1: { w: 'mika', say: 'Depuis que les lumières sont parties, il y a des bruits dans ma chambre. J’aime pas ça.', ask: '« Je voudrais qu’on voie bien partout. Et que mon ventre arrête de faire des nœuds. »', want: ['clarte', 'calme'], no: 'courage', good: 'On voit tous les coins ! Y a rien du tout, en fait.', mid: 'C’est joli… mais je crois que j’entends encore un peu.', bad: 'Elle fait des étincelles ! Je la mets pas à côté de mon lit.' },
  sato1: { w: 'sato', say: 'Je ne dors plus, voyez-vous. Depuis que Kenji n’est plus là, la nuit est très longue.', ask: '« Dormir, oui. Mais sans cesser de penser à lui. »', want: ['sommeil', 'souvenir'], alt: ['sommeil', 'calme'], good: 'J’ai l’impression qu’il est dans la pièce. Je crois que je vais dormir.', mid: 'C’est apaisant. Je vais essayer, ma petite.', bad: 'Oh… c’est bien agité pour une vieille dame.' },
  ren1: { w: 'ren', say: 'Quatorze heures à pédaler sous la pluie. J’ai froid jusque dans les os.', ask: '« Un truc qui réchauffe. Et qui me mette de bonne humeur, si tu as ça en stock. »', want: ['chaleur', 'joie'], alt: ['chaleur', 'lien'], good: 'Ahh. Ça, c’est un radiateur qui sourit. Je reviendrai.', mid: 'Pas mal. Mes doigts sont toujours gelés, mais pas mal.', bad: 'Sérieux ? J’ai déjà assez froid comme ça.' },
  kuro1: { w: 'kuro', say: 'Mon frère habite en face. Dix ans qu’on ne se parle plus. Ne me demandez pas pourquoi je vous raconte ça.', ask: '« Quelque chose qui… rapproche. Qui rappelle le temps d’avant. Voilà. C’est ridicule. »', want: ['lien', 'souvenir'], good: 'Ça sent le jardin de notre mère. Bon. Je… je vais la poser à la fenêtre.', mid: 'Hum. Ce n’est pas désagréable.', bad: 'Qu’est-ce que c’est que ce machin ? On ne m’y reprendra pas.' },
  haru2: { w: 'haru', say: 'Il y a une fille, au café. Je voudrais l’inviter au festival des lanternes.', ask: '« Oser lui parler. Et que ça se passe dans la bonne humeur, pas comme un interrogatoire. »', want: ['courage', 'joie'], good: 'Elle a dit oui ! Enfin, elle dira oui. J’y vais tout de suite.', mid: 'Bon. Je vais au moins passer devant le café.', bad: 'Je ne vais quand même pas lui offrir une sieste…' },
  mika2: { w: 'mika', say: 'Maman travaille la nuit maintenant. L’appartement est tout grand sans elle.', ask: '« Un truc chaud comme un câlin. Et qui me fasse penser à elle. »', want: ['chaleur', 'souvenir'], alt: ['chaleur', 'lien'], good: 'Elle sent comme l’écharpe de maman. Je la garde avec moi.', mid: 'Merci. Je vais lui dessiner.', bad: 'Elle est froide. Maman, elle est pas froide.' },
  sato2: { w: 'sato', say: 'C’était notre anniversaire de mariage. Je voudrais le fêter quand même.', ask: '« Me souvenir de lui en riant, cette fois. Il riait tout le temps. »', want: ['souvenir', 'joie'], good: 'J’ai ri toute seule dans ma cuisine. Il aurait adoré ça.', mid: 'C’est une jolie attention.', bad: 'Ce n’est pas tout à fait un soir à ça, je crois.' },
  ren2: { w: 'ren', say: 'J’ai une course à trois heures du matin, à travers le quartier éteint. Et je suis crevée.', ask: '« Voir la route. Et le cran d’y aller. Pas question de somnoler. »', want: ['clarte', 'courage'], no: 'sommeil', good: 'On dirait un phare avec un moteur. Je file !', mid: 'Ça ira. Je roulerai doucement.', bad: 'Tu veux que je m’endorme sur mon guidon ?' },
  kuro2: { w: 'kuro', say: 'Il a allumé sa fenêtre. Mon frère. Alors maintenant je suis censé aller sonner, je suppose.', ask: '« Il me faut du cran. Et quelque chose à partager avec lui. »', want: ['courage', 'lien'], good: 'J’y vais. Si je ne reviens pas dans une heure, c’est que ça s’est bien passé.', mid: 'Peut-être demain. Ou après-demain.', bad: 'Je reste chez moi, tiens.' },
  haru3: { w: 'haru', say: 'Les résultats tombent à l’aube. Impossible de fermer l’œil.', ask: '« Dormir. Sans rêver de mon jury, si possible : la tête vide et tranquille. »', want: ['sommeil', 'calme'], good: 'Je sens que je vais ronfler. Réveillez-moi si j’ai réussi.', mid: 'J’aurai peut-être deux heures.', bad: 'Super, maintenant je suis encore plus réveillé.' },
  mika3: { w: 'mika', say: 'Demain c’est la fête de l’immeuble ! Je veux apporter la plus belle chose.', ask: '« Que tout le monde rigole et reste ensemble ! »', want: ['joie', 'lien'], good: 'Tout le monde va vouloir s’asseoir à côté de moi !', mid: 'C’est bien. La voisine du deuxième aimera.', bad: 'Ils vont tous bâiller…' },
  sato3: { w: 'sato', say: 'La petite du cinquième est souvent seule le soir. J’ai pensé qu’elle pourrait dîner chez moi.', ask: '« Que sa soirée soit douce et chaude, et que nous devenions un peu une famille. »', want: ['chaleur', 'lien'], good: 'Nous avons fait des boulettes. Elle en a mis partout. Quel bonheur.', mid: 'Elle est restée un petit moment.', bad: 'Elle a préféré rentrer, la pauvre.' },
  ren3: { w: 'ren', say: 'Dernière course faite. Première vraie nuit de repos depuis un mois.', ask: '« Dormir au chaud. C’est tout ce que je demande à la vie. »', want: ['sommeil', 'chaleur'], good: 'Je ne répondrai à personne avant midi. Tu es une magicienne.', mid: 'Ça fera l’affaire. Bonne nuit.', bad: 'Impossible de dormir avec ça. Tant pis.' },
  kuro3: { w: 'kuro', say: 'Mon frère vient dîner. Chez moi. Il faut que ça se passe bien.', ask: '« De la chaleur. Et qu’on reparle du passé sans se disputer. »', want: ['chaleur', 'souvenir'], good: 'On a parlé jusqu’au matin. Il a gardé la photo de maman, vous savez.', mid: 'On a mangé. C’est déjà ça.', bad: 'Il est reparti après la soupe.' },
};
const NIGHTS = [['haru1', 'mika1', 'sato1'], ['ren1', 'kuro1', 'haru2'], ['mika2', 'sato2', 'ren2'], ['kuro2', 'haru3', 'mika3'], ['sato3', 'ren3', 'kuro3']];
const ARRIVAL = [null, [4, 'Un bulbe de <b>Lotus plasma</b> est arrivé ce soir.'], [5, 'Un jeune <b>Arbre-étoile</b> a pris racine dans l’arrière-boutique.'], null, null];
const END = {
  haru: ['Haru a réussi son oral, et il n’est pas allé seul aux lanternes.', 'Haru repassera son oral au printemps. Il passe encore devant le café.'],
  mika: ['Mika n’a plus peur du noir : c’est elle qui rassure les petits du premier.', 'Mika dort encore avec la lumière du couloir.'],
  sato: ['Chez Mme Sato, on met désormais deux couverts tous les soirs.', 'Mme Sato tient bon. Sa fenêtre reste allumée tard.'],
  ren: ['Ren a monté sa coopérative de coursiers. Réunion le lundi, plantes obligatoires.', 'Ren pédale toujours. Elle s’arrête parfois devant la vitrine.'],
  kuro: ['Les deux frères Kuroda se disputent à nouveau tous les jours. Ensemble, à la même table.', 'M. Kuroda regarde la fenêtre d’en face. La prochaine fois, peut-être.'],
};
let S, sel = null, mix2 = null, phase = 'ask', reply = '';
const fresh = () => ({ night: 0, i: 0, shelf: [0, 1, 2, 3], hearts: { haru: 0, mika: 0, sato: 0, ren: 0, kuro: 0 }, lit: 0, asked: false });
const load = () => { try { const o = JSON.parse(localStorage.getItem(SAVE)); if (o && o.shelf) return o; } catch (e) { } return fresh(); };
const keep = () => { try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) { } };
const visit = () => V[NIGHTS[S.night][S.i]];
const names = l => l.map(t => T[t]).join(' et ');
const grade = (v, k) => { if (v.no && TR[k].includes(v.no)) return 0; const n = w => w.filter(t => TR[k].includes(t)).length, m = Math.max(n(v.want), v.alt && n(v.alt) === 2 ? 2 : 0); return m >= 2 ? 2 : m; };

function render() {
  const v = visit(), w = WHO[v.w];
  $('hud').innerHTML = `<span>Nuit <b>${S.night + 1}</b>/5</span><span>Client <b>${S.i + 1}</b>/3</span><span>Fenêtres rallumées <b>${S.lit}</b></span><div id="bar"><i style="width:${(S.night * 3 + S.i) / 15 * 100}%"></i></div>`;
  const t = $('tray'); t.innerHTML = '';
  const btn = (txt, fn, cls) => { const b = document.createElement('button'); b.textContent = txt; b.className = cls || ''; b.onclick = fn; t.appendChild(b); return b; };
  if (phase === 'done') { $('msg').innerHTML = `<b>${w.n}</b> : « ${reply} »`; btn('Client suivant', next, 'go'); return; }
  $('msg').innerHTML = mix2 ? (mix2.length ? `Choisis la seconde plante à croiser avec <b>${NAME(mix2[0])}</b>.` : 'Table de croisement : choisis <b>deux plantes de base</b>.') : `<b>${w.n}</b> <span style="color:#8fa6b8">(${w.d})</span> : « ${v.say} »` + (S.asked ? `<br><em>${v.ask}</em>` : '');
  for (const k of S.shelf) {
    const b = document.createElement('button'); b.className = 'card' + (k === sel || (mix2 && mix2.includes(k)) ? ' on' : ''); b.appendChild(seedIcon(k));
    b.insertAdjacentHTML('beforeend', `<strong>${NAME(k)}</strong><span>${TR[k].map(x => T[x]).join(', ')}</span>`); b.disabled = !!mix2 && k > 5; b.onclick = () => pick(k); t.appendChild(b);
  }
  if (!mix2) { if (!S.asked) btn('Que cherchez-vous ?', () => { S.asked = true; keep(); render(); }); btn('Croiser', () => { mix2 = []; sel = null; render(); }); btn(sel == null ? 'Choisis une plante' : 'Offrir', give, sel == null ? '' : 'go').disabled = sel == null; }
  else btn('Annuler', () => { mix2 = null; render(); });
}
function pick(k) {
  if (!mix2) { sel = k; Snd.tick(); return render(); }
  if (mix2.includes(k)) mix2 = []; else mix2.push(k);
  if (mix2.length < 2) { Snd.tick(); return render(); }
  const key = [...mix2].sort((a, b) => a - b).join('+'), h = CROSS[key]; mix2 = null;
  if (h == null) { Snd.no(); render(); return $('msg').insertAdjacentHTML('beforeend', '<br><em>Ces deux-là ne prennent pas.</em>'); }
  const neu = !S.shelf.includes(h); if (neu) S.shelf.push(h); sel = h; keep(); Snd.birth(); sparks(60, 40, COL(h)); render();
  if (neu) $('msg').insertAdjacentHTML('beforeend', `<br><em>Nouvelle plante : ${NAME(h)} (${names(TR[h])}).</em>`);
}
function give() {
  const v = visit(), g = grade(v, sel); reply = [v.bad, v.mid, v.good][g]; S.hearts[v.w] += g; S.lit += g; phase = 'done'; held = sel; mood = g; sel = null;
  if (g === 2) { Snd.garland(); sparks(60, 40, '#ff8fd0'); } else if (g === 1) Snd.gold(); else Snd.no();
  render();
}
let held = null, mood = 1;
function next() {
  phase = 'ask'; held = null; S.asked = false; S.i++;
  if (S.i >= 3) { S.i = 0; S.night++; if (S.night >= 5) return ending(); const n = ARRIVAL[S.night]; if (n) S.shelf.push(n[0]); panel(`Nuit ${S.night + 1}`, `<p>La boutique rouvre. Fenêtres rallumées dans le quartier : <b>${S.lit}</b>.</p>${n ? `<p>${n[1]}</p>` : ''}`, [['Ouvrir la boutique']]); }
  keep(); city(.12 + .85 * S.lit / 30); render();
}
function ending() {
  const best = Object.keys(END).filter(k => S.hearts[k] >= 5).length;
  panel(S.lit >= 26 ? 'Le quartier brille' : S.lit >= 16 ? 'Le quartier revit' : 'Quelques lumières', `<p><b>${S.lit}</b> fenêtres sur 30, ${best} histoire${best > 1 ? 's' : ''} bien finie${best > 1 ? 's' : ''} sur 5.</p>` + Object.keys(END).map(k => `<p><b>${WHO[k].n}</b> : ${END[k][S.hearts[k] >= 5 ? 0 : 1]}</p>`).join(''), [['Recommencer', () => { S = fresh(); keep(); phase = 'ask'; city(.12); render(); }]]);
  S.night = 4; S.i = 2;
}

/* ---------- La boutique ---------- */
const cv = $('view'), c = cv.getContext('2d'); cv.width = 120; cv.height = 80;
const fitS = () => { const b = $('stage').getBoundingClientRect(), s = Math.min(b.width / 120, b.height / 80); cv.style.width = 120 * s + 'px'; cv.style.height = 80 * s + 'px'; };
new ResizeObserver(fitS).observe($('stage'));
let parts = [], time = 0;
function sparks(x, y, col) { for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, v = 10 + Math.random() * 40; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 15, l: .5 + Math.random() * .6, col }); } }
const R = (x, y, w, h, q) => { c.fillStyle = q; c.fillRect(Math.round(x), Math.round(y), w, h); };
function person(w, x, y, mood) {
  const breathe = Math.round(Math.sin(time * 2.2) * .6), kid = w.style === 1, top = y + (kid ? 10 : 0) + breathe;
  R(x - 13, top + 27, 26, 40, w.coat); R(x - 15, top + 31, 30, 36, w.coat); R(x - 3, top + 27, 6, 5, '#e8e0d4'); R(x - 1, top + 32, 2, 30, '#00000044');
  R(x - 9, top + 6, 18, 20, w.skin); R(x - 7, top + 26, 14, 2, w.skin);
  R(x - 10, top + 2, 20, 7, w.hair); R(x - 10, top + 9, 3, w.style === 2 || w.style === 1 ? 16 : 7, w.hair); R(x + 7, top + 9, 3, w.style === 2 || w.style === 1 ? 16 : 7, w.hair);
  if (w.style === 2) R(x - 5, top - 3, 10, 6, w.hair); if (w.style === 1) { R(x - 14, top + 8, 5, 7, w.hair); R(x + 9, top + 8, 5, 7, w.hair); } if (w.style === 3) { R(x - 11, top, 22, 5, '#2a6a5a'); R(x + 6, top + 4, 9, 2, '#2a6a5a'); } if (w.style === 0) R(x - 10, top + 7, 12, 4, w.hair);
  const blink = (time + w.style) % 4 < .12;
  for (const ex of [x - 5, x + 3]) { if (mood === 2 && phase === 'done') { R(ex, top + 14, 1, 1, '#2a1a20'); R(ex + 1, top + 13, 1, 1, '#2a1a20'); R(ex + 2, top + 14, 1, 1, '#2a1a20'); } else R(ex, top + 13, 2, blink ? 1 : 3, '#2a1a20'); }
  if (w.style === 4 || w.style === 2) { for (const ex of [x - 7, x + 1]) { R(ex, top + 11, 6, 1, '#c4d8e2'); R(ex, top + 17, 6, 1, '#c4d8e2'); R(ex, top + 11, 1, 7, '#c4d8e2'); R(ex + 5, top + 11, 1, 7, '#c4d8e2'); } }
  if (w.style === 4) R(x - 5, top + 20, 10, 2, w.hair);
  const m = phase === 'done' ? mood : 1; if (m === 2) { R(x - 3, top + 21, 6, 1, '#8a2a3a'); R(x - 4, top + 20, 1, 1, '#8a2a3a'); R(x + 3, top + 20, 1, 1, '#8a2a3a'); R(x - 2, top + 22, 4, 1, '#8a2a3a'); } else if (m === 0) { R(x - 3, top + 22, 6, 1, '#8a2a3a'); R(x - 4, top + 23, 1, 1, '#8a2a3a'); R(x + 3, top + 23, 1, 1, '#8a2a3a'); } else R(x - 2, top + 21, 4, 1, '#8a2a3a');
  if (m === 2) { R(x - 8, top + 18, 3, 2, '#f08a90'); R(x + 5, top + 18, 3, 2, '#f08a90'); }
}
function scene(dt) {
  time += dt; R(0, 0, 120, 80, '#2a1e30'); for (let x = 0; x < 120; x += 10) R(x, 0, 1, 80, '#35263a');
  // la vitrine : l'immeuble d'en face se rallume à mesure qu'on aide
  R(6, 5, 52, 48, '#5a4030'); R(8, 7, 48, 44, '#0c1430'); R(12, 12, 40, 39, '#16203a');
  for (let i = 0; i < 30; i++) { const x = 14 + (i % 6) * 6, y = 14 + (i / 6 | 0) * 7; R(x, y, 4, 5, (i * 7) % 30 < S.lit ? ['#ffd890', '#8fe8ff', '#ff9ad0'][i % 3] : '#0a0f20'); }
  for (let i = 0; i < 16; i++) { const x = 8 + (i * 31) % 46, y = 7 + (i * 17 + time * 45) % 42; c.globalAlpha = .35; R(x, y, 1, 3, '#a9dcf0'); c.globalAlpha = 1; } R(31, 7, 2, 44, '#5a4030');
  // étagère et guirlande
  R(0, 58, 120, 2, '#7a5238'); for (let x = 4; x < 120; x += 9) { R(x, 3 + Math.sin(x / 14) * 1.5, 2, 2, ['#ffd23f', '#ff4fa8', '#3df5ff'][x % 3]); }
  person(WHO[visit().w], 88, 22, mood);
  // le comptoir
  R(0, 66, 120, 14, '#6a4632'); R(0, 66, 120, 2, '#c89468'); for (let x = 8; x < 120; x += 16) R(x, 70, 1, 10, '#4a2e20');
  const show = held != null ? held : sel;
  if (show != null) { const sp = SPR[show][STAGES - 1][Math.round(2 + 1.5 * Math.sin(time * 1.4))], x = phase === 'done' ? 66 : 34, y = 70; R(x - 8, y - 6, 16, 8, '#a84f30'); R(x - 9, y - 7, 18, 2, '#e08a5a'); c.drawImage(sp.A, x - OX, y - OY - 5); c.drawImage(sp.E, x - OX, y - OY - 5); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .45; c.drawImage(lightSpr(COL(show)), x - 30, y - 48, 60, 60); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  parts = parts.filter(p => (p.l -= dt) > 0); for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 40 * dt; R(p.x, p.y, 1, 1, p.col); }
}
addEventListener('pointerdown', () => Snd.wake());
const rules = () => panel('La fleuriste de nuit', '<p>Le quartier est dans le noir. Tes plantes, elles, éclairent, et chacune a des <b>vertus</b>.</p><p>Écoute la demande, pose la question si tu hésites, puis offre la bonne plante. Il faut en général <b>deux vertus</b> à la fois.</p><p>Tu ne l’as pas ? <b>Croise</b> deux plantes de base pour en créer une nouvelle.</p>', [['Ouvrir la boutique']]);
S = load(); $('bHelp').onclick = () => { rules(); const b = document.createElement('button'); b.textContent = 'Tout recommencer'; b.onclick = () => { S = fresh(); keep(); phase = 'ask'; sel = held = mix2 = null; $('panel').hidden = true; city(.12); render(); }; $('panel').querySelector('.row').appendChild(b); };
city(.12 + .85 * S.lit / 30); render(); rules(); loop(scene);
