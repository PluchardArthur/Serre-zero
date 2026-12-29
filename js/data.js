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

// sky : haut, milieu, horizon ; bld : immeubles lointains -> proches ; neon : enseignes
const DISTRICTS = [
  { name: 'Toits de Brume', sky: ['#04101c', '#0c2f45', '#c2417e'], bld: ['#1d3f58', '#12293f', '#0a1828'], win: ['#ffd9a0', '#7ff0ff', '#ff8cc6'] },
  { name: 'Canal Écarlate', sky: ['#12061a', '#4a1238', '#ff6a3d'], bld: ['#5a2240', '#38132e', '#1d0a1c'], win: ['#ffcf7a', '#ff7a9a', '#8ff5e0'] },
  { name: 'Halles Suspendues', sky: ['#021414', '#07403d', '#b7d94c'], bld: ['#155049', '#0c332f', '#061c1b'], win: ['#e9ff9a', '#6effc8', '#ffb45e'] },
  { name: 'Port Magnétique', sky: ['#050a24', '#1b2a7a', '#48d6e8'], bld: ['#24378a', '#152059', '#0a1030'], win: ['#bfe9ff', '#ffe08a', '#ff86d5'] },
  { name: 'Colline des Antennes', sky: ['#0d0820', '#3f1f6b', '#ff8fb0'], bld: ['#4a2d77', '#2d1a4e', '#170d2b'], win: ['#ffc6e6', '#ffe39a', '#8fe6ff'] },
  { name: 'Zéro Central', sky: ['#0a0a0e', '#2c2c3c', '#ffe7b0'], bld: ['#444458', '#292936', '#14141c'], win: ['#ffffff', '#ffd23f', '#3df5ff'] },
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
  { t: 'Atteins Zéro Central, le sixième quartier', ok: s => s.district >= 5, r: 0 },
];
