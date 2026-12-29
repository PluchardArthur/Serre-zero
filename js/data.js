// Toutes les valeurs d'équilibrage sont ici.
const N = 6; // la terrasse fait 6 x 6 cases au maximum

const PLANTS = [
  { name: 'Lumiherbe', col: '#3df5ff', cost: 10, time: 6, val: 4, light: .12, reach: 1, info: 'Pousse très vite' },
  { name: 'Champi-néon', col: '#ff3fa4', cost: 60, time: 14, val: 14, light: .35, reach: 1, info: 'Éclaire fort ses voisines' },
  { name: 'Fougère fibre', col: '#9dff4a', cost: 500, time: 30, val: 70, light: .15, reach: 1, info: 'Ses voisines valent +25 %' },
  { name: 'Cactus Tesla', col: '#ffd23f', cost: 7e3, time: 40, val: 480, light: .2, reach: 1, info: 'Récolté, il fait bondir ses voisines' },
  { name: 'Lotus plasma', col: '#9a7bff', cost: 1.2e5, time: 90, val: 5e3, light: .4, reach: 2, info: 'Éclaire à deux cases' },
  { name: 'Arbre-étoile', col: '#ff8a4a', cost: 2.5e6, time: 240, val: 9e4, light: .5, reach: 2, info: 'La lumière compte double pour lui' },
];

const UPGRADES = {
  terrasse: { name: 'Terrasse', info: 'Agrandit la serre', costs: [250, 8e3, 4e5], max: 3 },
  drone: { name: 'Drone', info: 'Récolte tout seul', base: 400, mul: 9, max: 5 },
  engrais: { name: 'Engrais quantique', info: 'Récoltes +25 %', base: 40, mul: 2.3 },
  nutri: { name: 'Nutriments', info: 'Pousse +12 %', base: 100, mul: 2.6 },
  reflet: { name: 'Réflecteurs', info: 'Effet de la lumière +20 %', base: 300, mul: 3 },
  prisme: { name: 'Prisme', info: 'Bonus de mélange +5 pts', base: 1200, mul: 3.4, max: 12 },
  main: { name: 'Main chaude', info: 'Toucher une pousse : +0,5 s', base: 60, mul: 2.5, max: 15 },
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

const GOALS = [
  { t: 'Touche une cuve vide pour planter une lumiherbe', ok: s => s.grid.some(Boolean), r: 0 },
  { t: 'Récolte 5 plantes mûres en les touchant', ok: s => s.harv >= 5, r: 20 },
  { t: 'Plante un champi-néon', ok: s => s.grid.some(p => p && p.k === 1), r: 20 },
  { t: 'Colle des lumiherbes au champi : sa lumière les fait pousser', ok: s => s.grid.filter((p, i) => p && p.k === 0 && lightAt(s, i) >= .3).length >= 2, r: 40 },
  { t: 'Achète une amélioration dans l’Atelier', ok: s => Object.values(s.up).some(n => n > 0), r: 60 },
  { t: 'Achète ton premier drone', ok: s => droneCount(s) > 0, r: 100 },
  { t: 'Allume une lampe : une plante mûre éclaire à fond, les drones la laisseront', ok: s => s.grid.some(p => p && p.lamp), r: 200 },
  { t: 'Cultive 3 espèces : chaque couleur voisine augmente la valeur', ok: s => species(s) >= 3, r: 600 },
  { t: 'Agrandis la terrasse', ok: s => lvl(s, 'terrasse') > 0, r: 800 },
  { t: 'Plante un cactus Tesla', ok: s => s.grid.some(p => p && p.k === 3), r: 4e3 },
  { t: 'Plante un lotus plasma', ok: s => s.grid.some(p => p && p.k === 4), r: 4e4 },
  { t: 'Éclaire tout le quartier', ok: s => s.run >= goalOf(s) || s.district > 0, r: 0 },
  { t: 'Déclenche la Surcharge depuis le Labo', ok: s => s.district > 0, r: 0 },
  { t: 'Plante un arbre-étoile', ok: s => s.grid.some(p => p && p.k === 5), r: 5e5 },
  { t: 'Atteins Tokyo Zéro, le sixième quartier', ok: s => s.district >= 5, r: 0 },
];
