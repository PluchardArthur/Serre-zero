// Toutes les valeurs d'équilibrage sont ici.
const N = 6; // la terrasse fait 6 x 6 cases au maximum

const PLANTS = [
  { name: 'Lumiherbe', col: '#3df5ff', cost: 10, time: 6, val: 4, light: .12, reach: 1, info: 'Pousse très vite' },
  { name: 'Champi-néon', col: '#ff3fa4', cost: 60, time: 14, val: 14, light: .35, reach: 1, info: 'Éclaire fort ses voisines' },
  { name: 'Fougère fibre', col: '#9dff4a', cost: 500, time: 30, val: 70, light: .15, reach: 1, info: 'Ses voisines valent +25 %' },
  { name: 'Cactus Tesla', col: '#ffd23f', cost: 7e3, time: 40, val: 480, light: .2, reach: 1, info: 'Récolté, il fait bondir ses voisines' },
  { name: 'Lotus plasma', col: '#9a7bff', cost: 1.2e5, time: 90, val: 5e3, light: .4, reach: 2, info: 'Éclaire à deux cases' },
  { name: 'Arbre-étoile', col: '#ff8a4a', cost: 2.5e6, time: 240, val: 9e4, light: .5, reach: 2, info: 'La lumière compte double pour lui' },
  // Espèces à créer. from : les deux parents, need : conditions à réunir, pol : pollen pour forcer la naissance.
  // L'ordre du tableau est figé : les sauvegardes retiennent les numéros.
  { name: 'Mousse-écho', col: '#4dffc8', cost: 900, time: 12, val: 45, light: .2, reach: 1, from: [0, 1], pol: 8, need: [['light', 1.3]], info: 'Compte double dans un circuit' },
  { name: 'Fil d’aurore', col: '#ffe04d', cost: 4e3, time: 20, val: 160, light: .12, reach: 1, from: [0, 2], pol: 16, need: [['ripe']], info: 'Pousse trois fois plus vite sans jumelle à côté' },
  { name: 'Morille-bobine', col: '#ff9b1e', cost: 3e4, time: 45, val: 900, light: .7, reach: 1, from: [1, 3], pol: 28, need: [['gear', 'bobine', 1]], info: 'Éclaire à fond même quand elle pousse' },
  { name: 'Liane-réseau', col: '#4d9bff', cost: 6e4, time: 40, val: 1500, light: .15, reach: 1, from: [2, 3], pol: 40, need: [['near', 14]], info: '+20 % pour chaque autre liane de la serre' },
  { name: 'Nénuphar-miroir', col: '#dbeeff', cost: 4e5, time: 60, val: 3e3, light: .3, reach: 1, from: [1, 4], pol: 60, need: [['light', 1.6], ['ripe']], info: 'Copie la valeur de sa plus riche voisine' },
  { name: 'Orchidée-orage', col: '#e85bff', cost: 1e6, time: 80, val: 12e3, light: .4, reach: 1, from: [3, 4], pol: 80, need: [['wx', 'orage']], info: 'Dans un circuit, récolte aussi ses voisines mûres' },
  { name: 'Saule-comète', col: '#39e0a8', cost: 1e7, time: 160, val: 1.2e5, light: .3, reach: 2, from: [2, 5], pol: 110, need: [['gear', 'nutri', 4]], info: 'Récolté à la main, donne du pollen' },
  { name: 'Baobab-nova', col: '#ff4d7e', cost: 5e7, time: 300, val: 6e5, light: .6, reach: 2, from: [4, 5], pol: 150, need: [['light', 2.5]], info: '+25 % par espèce différente dans la serre' },
  // Graines de base ajoutées
  { name: 'Bambou-pixel', col: '#7dff8a', cost: 200, time: 20, val: 30, light: .08, reach: 1, info: '+10 % à chaque récolte à la main, jusqu’à x2. Un drone remet à zéro' },
  { name: 'Sakura holo', col: '#ffb0dc', cost: 2200, time: 32, val: 200, light: .22, reach: 1, info: 'Ses voisines poussent 15 % plus vite' },
  { name: 'Courge-lanterne', col: '#ffb340', cost: 28e3, time: 60, val: 1500, light: .55, reach: 1, info: 'Laissée mûre, elle double de valeur en 25 s' },
  { name: 'Corail-synthé', col: '#ff6464', cost: 6e5, time: 130, val: 26e3, light: .3, reach: 1, info: '+30 % par cuve vide autour de lui' },
  // Espèces à créer avec elles
  { name: 'Bambou-carillon', col: '#a8fff0', cost: 1500, time: 18, val: 75, light: .15, reach: 1, from: [0, 14], pol: 12, need: [['gear', 'nutri', 1], ['ripe']], info: 'Dans un circuit, donne un pollen' },
  { name: 'Sakura de nuit', col: '#b06bff', cost: 9e5, time: 90, val: 15e3, light: .2, reach: 1, from: [4, 15], pol: 75, need: [['wx', 'lune']], info: 'Vaut le double sous une lumière de x1,5 ou moins' },
  { name: 'Courge-fantôme', col: '#d8ffe0', cost: 1.2e5, time: 55, val: 2600, light: .6, reach: 1, from: [1, 16], pol: 45, need: [['wx', 'brume']], info: 'Protège ses voisines des glitchs' },
  { name: 'Corail-laser', col: '#ff3b3b', cost: 5e6, time: 120, val: 6e4, light: .35, reach: 1, from: [3, 17], pol: 95, need: [['free', 3]], info: 'Récolté, fait pousser toute sa rangée' },
  { name: 'Bonsaï quantique', col: '#8affc1', cost: 2.5e7, time: 200, val: 2.4e5, light: .4, reach: 1, from: [5, 14], pol: 130, need: [['gear', 'main', 3], ['light', 1.8]], info: 'Une fois sur quatre, mûrit de nouveau aussitôt' },
  { name: 'Fleur de Kirin', col: '#fff0a0', cost: 3e8, time: 360, val: 2.2e6, light: .8, reach: 2, from: [5, 17], pol: 220, need: [['kinds', 8]], info: 'Toute la serre gagne 2 % par espèce créée' },
];
const isBase = k => !PLANTS[k].from;
const BASE = PLANTS.map((_, k) => k).filter(isBase).sort((a, b) => PLANTS[a].cost - PLANTS[b].cost); // ordre de déblocage
const HYB = PLANTS.map((_, k) => k).filter(k => !isBase(k)).sort((a, b) => PLANTS[a].cost - PLANTS[b].cost);

// Mutations technologiques : [niveau, nom, effet]. L'équipement change aussi d'allure dans la serre.
const TECH = {
  engrais: [5, 'Bio-réacteur', 'une récolte sur douze donne du pollen'],
  nutri: [5, 'Racines nano', 'les plantes repartent à 12 % après récolte'],
  reflet: [4, 'Miroirs actifs', 'la lumière porte une case plus loin'],
  prisme: [4, 'Spectre complet', 'circuits de 4 espèces ou plus : +40 %'],
  bobine: [4, 'Supraconducteur', 'les circuits sautent par-dessus une case'],
  main: [4, 'Main de foudre', 'toucher une pousse réveille aussi ses voisines'],
  drone: [3, 'Ruche', 'les drones récoltent 10 % de plus par drone'],
  combo: [5, 'Esprit d’essaim', 'les combos des drones donnent aussi du pollen'],
  rotor: [4, 'Drones soigneurs', 'ils réparent les glitchs'],
  luciole: [2, 'Essaim', 'la frénésie dure 25 s'],
  batterie: [2, 'Pile à fusion', 'hors ligne, les drones tournent à 75 %'],
};

// Maîtrise : [nom, couleur, gain]. Les seuils sont en récoltes, plus bas pour les plantes lentes.
const MASTERY = [['Bronze', '#e0955a', 1.2], ['Argent', '#e3eef7', 1.5], ['Or', '#ffd23f', 2]];
const mastNeed = (k, l) => Math.max(3, Math.round([25, 120, 400][l] * Math.min(1, Math.sqrt(10 / PLANTS[k].time))));
// Variantes rares : [nom, couleur, gain, une chance sur]
const VARIANTS = [['dorée', '#ffd84a', 5, 60], ['holographique', '#7ff0ff', 15, 180], ['noire', '#9a4dff', 50, 600]];
const DECOS = ['Maneki-neko', 'Lanterne', 'Daruma', 'Carillon', 'Bocal', 'Borne d’arcade', 'Bol de ramen', 'Torii'];
const MILES = [[5, 1.25], [10, 1.6], [14, 2.5]]; // paliers de collection

const WEATHER = {
  petales: { name: 'Pluie de pétales', info: 'tout pousse 50 % plus vite', time: 70, col: '#ffb0dc' },
  orage: { name: 'Orage', info: 'la foudre fait mûrir des plantes', time: 75, col: '#ffe04d' },
  brume: { name: 'Brume', info: 'moitié moins de lumière, mais les naissances vont deux fois plus vite', time: 80, col: '#b9d6e0' },
  lune: { name: 'Pleine lune', info: 'le pollen compte double', time: 80, col: '#dbe6ff' },
  essaim: { name: 'Nuée de lucioles', info: 'attrape-les', time: 40, col: '#ffd23f' },
};

const UPGRADES = {
  terrasse: { name: 'Terrasse', info: 'Agrandit la serre', costs: [250, 8e3, 4e5], max: 3 },
  drone: { name: 'Drone', info: 'Récolte tout seul', base: 400, mul: 9, max: 5 },
  bobine: { name: 'Bobine', info: 'Circuits plus longs d’une plante', base: 200, mul: 3.2, max: 12 },
  engrais: { name: 'Engrais quantique', info: 'Récoltes +25 %', base: 40, mul: 2.3 },
  nutri: { name: 'Nutriments', info: 'Pousse +12 %', base: 100, mul: 2.6 },
  reflet: { name: 'Réflecteurs', info: 'Effet de la lumière +20 %', base: 300, mul: 3 },
  prisme: { name: 'Prisme', info: 'Bonus de mélange +5 pts', base: 1200, mul: 3.4, max: 12 },
  main: { name: 'Main chaude', info: 'Toucher une pousse : +0,5 s', base: 60, mul: 2.5, max: 15 },
  combo: { name: 'Pilote de combos', info: 'Les drones récoltent en circuit, une plante de plus par niveau', base: 6e3, mul: 3.5, max: 10 },
  rotor: { name: 'Rotors', info: 'Drones 25 % plus rapides', base: 900, mul: 3, max: 10 },
  luciole: { name: 'Appât à lucioles', info: 'Lucioles dorées plus fréquentes', base: 3e3, mul: 6, max: 5 },
  batterie: { name: 'Batteries', info: '+2 h de récolte hors ligne', base: 2e3, mul: 6, max: 5 },
};

const LAB = {
  seve: { name: 'Sève ancestrale', info: 'Récoltes x1,5' },
  racine: { name: 'Racines vives', info: 'Pousse +25 %' },
  halo: { name: 'Halo mutant', info: 'Effet de la lumière +25 %' },
  mutation: { name: 'Mutation', info: '+3 % de chance de récolte x8', max: 8 },
  memoire: { name: 'Mémoire de vol', info: 'Un drone dès le départ', max: 3 },
  eclair: { name: 'Départ éclair', info: 'Commence avec bien plus de lumens', max: 6 },
};

// sky : haut, milieu, horizon et rue ; bld : tours lointaines -> proches ; neon : enseignes ; win : fenêtres
const DISTRICTS = [
  { name: 'Néo-Shinjuku', sky: ['#0a0720', '#2a1450', '#ff3d8b'], bld: ['#33265f', '#1d1a40', '#100f26'], neon: ['#ff2e7e', '#23e5ff', '#ffb02e', '#ff4438', '#b45cff'], win: ['#ffd49a', '#ffe9c4', '#8fe9ff'] },
  { name: 'Canal d’Akane', sky: ['#14040c', '#51101f', '#ff6a2d'], bld: ['#5c1f30', '#34121f', '#1b0a13'], neon: ['#ff3b30', '#ffb02e', '#ff5fa2', '#ffe9c4', '#3df5d0'], win: ['#ffc37a', '#ffdfae', '#ff8f7a'] },
  { name: 'Halles de Midori', sky: ['#020f14', '#073b42', '#4dff9d'], bld: ['#12474c', '#0a2b30', '#05171b'], neon: ['#3dff9a', '#d7ff3d', '#23e5ff', '#ff4fa0', '#ffffff'], win: ['#d9ffb0', '#8effd8', '#ffe39a'] },
  { name: 'Port d’Aoi', sky: ['#030a26', '#10307e', '#35c8ff'], bld: ['#1c3d8c', '#122457', '#0a1230'], neon: ['#2fd4ff', '#5a7dff', '#ffffff', '#ff4f8b', '#ffd23f'], win: ['#c4ecff', '#ffe9b8', '#8fb4ff'] },
  { name: 'Colline Sakura', sky: ['#1a0a26', '#5a2260', '#ff9fc4'], bld: ['#66306c', '#3b1c46', '#200e28'], neon: ['#ff8fc0', '#ffffff', '#c98cff', '#ff4a70', '#7fe9ff'], win: ['#ffd3e6', '#ffe9c4', '#e0b8ff'] },
  { name: 'Tokyo Zéro', sky: ['#050506', '#26262e', '#ffcf5a'], bld: ['#3c3c48', '#22222a', '#101014'], neon: ['#ffd23f', '#ffffff', '#ff3b30', '#23e5ff', '#ff8a2e'], win: ['#fff3cf', '#ffe08a', '#ffffff'] },
];

// Leçons : passent avant l'objectif en cours tant qu'elles ne sont pas faites.
const LESSONS = [
  { t: 'Circuit : glisse d’une plante mûre à ses voisines, puis lâche. Plus il est long et varié, plus il rapporte', on: s => s.harv >= 5, ok: s => s.best >= 3 },
  { t: 'Nouvelle espèce : un champi contre une lumiherbe, une cuve vide à côté, et une lumière de x1,3 sur les deux. Recettes dans l’Herbier', on: s => s.seen > 1 && s.harv > 15, ok: s => s.found.length > 0 },
];

const GOALS = [
  { t: 'Touche une cuve vide pour planter une lumiherbe', ok: s => s.grid.some(Boolean), r: 0 },
  { t: 'Récolte 5 plantes mûres en les touchant', ok: s => s.harv >= 5, r: 20 },
  { t: 'Plante un champi-néon', ok: s => s.grid.some(p => p && p.k === 1), r: 20 },
  { t: 'Colle des lumiherbes au champi : sa lumière les fait pousser', ok: s => s.grid.filter((p, i) => p && p.k === 0 && lightAt(s, i) >= .3).length >= 2, r: 40 },
  { t: 'Achète une amélioration dans l’Atelier', ok: s => Object.values(s.up).some(n => n > 0), r: 60 },
  { t: 'Achète ton premier drone', ok: s => droneCount(s) > 0, r: 100 },
  { t: 'Fais naître une nouvelle espèce : les recettes sont dans l’Herbier', ok: s => s.found.length > 0, r: 200 },
  { t: 'Cultive 3 espèces : chaque couleur voisine augmente la valeur', ok: s => species(s) >= 3, r: 600 },
  { t: 'Agrandis la terrasse', ok: s => lvl(s, 'terrasse') > 0, r: 800 },
  { t: 'Plante un cactus Tesla', ok: s => s.grid.some(p => p && p.k === 3), r: 4e3 },
  { t: 'Plante un lotus plasma', ok: s => s.grid.some(p => p && p.k === 4), r: 4e4 },
  { t: 'Éclaire tout le quartier', ok: s => s.run >= goalOf(s) || s.district > 0, r: 0 },
  { t: 'Déclenche la Surcharge depuis le Labo', ok: s => s.district > 0, r: 0 },
  { t: 'Plante un arbre-étoile', ok: s => s.grid.some(p => p && p.k === 5), r: 5e5 },
  { t: 'Atteins Tokyo Zéro, le sixième quartier', ok: s => s.district >= 5, r: 0 },
];
