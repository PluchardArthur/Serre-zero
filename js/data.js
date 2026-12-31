// Toutes les valeurs d'équilibrage sont ici.
// Curseurs d'équilibre. node test/sim.js mesure leur effet sur la durée de chaque ville.
const BAL = {
  goals: [2.5e+8, 1.1e+10, 1.7e+11, 4.3e+11, 5.2e+11, 2.0e+12, 1.8e+12, 2.8e+12, 1.9e+12, 1.5e+12, 2.9e+12], goalMul: 2, // lumens à produire pour rallumer chaque ville, réglés avec CAL=1 node test/sim.js pour que chacune soit un peu plus longue que la précédente ; puis multiplicateur au-delà
  price: 1.7,                  // les améliorations coûtent tant de fois plus cher à chaque ville
  plantPrice: 2,               // et les plantes, tant de fois plus cher à planter
  engrais: .12, nutri: .07, reflet: .1, rotor: .15, // gain par niveau
  mix: .08, mixUp: .02,         // valeur par espèce voisine différente, puis par niveau de Prisme
  fern: .15,                    // fougère fibre
  ladder: 3.2, ladderUp: -.045, yield: .3, // prix d'une graine à l'autre, et part de cette hausse qui se retrouve dans les récoltes
  grow0: 5, growDbl: 9, growUp: 1.12, // temps de pousse : 5 s, doublé à chaque graine jusqu'au rang growDbl (43 min), puis x growUp par rang
  growTown: 1.2,                // et tant de fois plus long à chaque ville
  slowV: .6,                    // part de l'allongement qui se retrouve dans les récoltes : moins de 1, les grandes plantes se méritent
  t0: 10, tA: .35, tB: .1,      // ancienne courbe des temps, qui sert encore de base à la valeur des récoltes
  needs: 1, needV: 1.25, needWx: 2.2, // plantes exigeantes : actives, et ce que leur récolte vaut en plus
  unlock: 2.5,                  // part du prix à produire pour découvrir la graine suivante
  droneSpeed: 1.5, droneWait: .9, droneCut: .5, // cases par seconde, pause après récolte, part de la valeur récoltée
  soft: 2, softK: .4,           // la lumière accélère à fond jusqu'à x2, puis à 40 %
  same: .03, diff: .12, prisme: .25, // maillons d'un circuit, bonus du prisme muté
  inS: 1.35, inV: 1.15, offS: .8, // de saison : vitesse et valeur ; à contre-saison : vitesse
  client: 10,                  // une guirlande vaut tant de fois ses plantes
  cliLen: 5,                   // nombre de plantes d’une guirlande
  seed: 1.26,                   // une même graine coûte 26 % de plus à chaque exemplaire
  coll: .008, secret: .6, vari: .005,        // par espèce créée, valeur des plantes de ville et des naissances secrètes, par variante trouvée
  seve: 1.35, racine: .15, halo: .12, eclair: 5, // Labo
  fly: 15, flyLm: .02, caps: 40, capsLm: .03, order: .8, orderVal: 1.2, // lucioles, capsules, quêtes
  gates: 1,                     // 1 : les mécaniques arrivent ville après ville (voir GATE)
  fever: .012, feverT: 15,      // floraison : part de jauge par maillon au-delà du deuxième, durée en secondes
  off: .25, offTech: .4,        // hors ligne
};
const N = 6; // la terrasse fait 6 x 6 cases au maximum

const PLANTS = [
  { name: 'Lumiherbe', col: '#3df5ff', cost: 10, time: 6, val: 4, light: .12, reach: 1, info: 'Pousse très vite' },
  { name: 'Champi-néon', col: '#ff3fa4', cost: 60, time: 14, val: 14, light: .35, reach: 1, info: 'Éclaire fort ses voisines' },
  { name: 'Fougère fibre', col: '#9dff4a', cost: 500, time: 30, val: 70, light: .15, reach: 1, info: 'Ses voisines valent +15 %' },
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
  { name: 'Saule-comète', col: '#39e0a8', cost: 1e7, time: 160, val: 1.2e5, light: .3, reach: 2, from: [2, 5], pol: 110, need: [['gear', 'nutri', 4]], info: 'Récolté à la main, donne un élément' },
  { name: 'Baobab-nova', col: '#ff4d7e', cost: 5e7, time: 300, val: 6e5, light: .6, reach: 2, from: [4, 5], pol: 150, need: [['light', 2.5]], info: '+25 % par espèce différente dans la serre' },
  // Graines de base ajoutées
  { name: 'Bambou-pixel', col: '#7dff8a', cost: 200, time: 20, val: 30, light: .08, reach: 1, info: '+10 % à chaque récolte à la main, jusqu’à x2. Un drone remet à zéro' },
  { name: 'Sakura holo', col: '#ffb0dc', cost: 2200, time: 32, val: 200, light: .22, reach: 1, info: 'Ses voisines poussent 15 % plus vite' },
  { name: 'Courge-lanterne', col: '#ffb340', cost: 28e3, time: 60, val: 1500, light: .55, reach: 1, info: 'Laissée mûre, elle double de valeur en 25 s' },
  { name: 'Corail-synthé', col: '#ff6464', cost: 6e5, time: 130, val: 26e3, light: .3, reach: 1, info: '+30 % par cuve vide autour de lui' },
  // Espèces à créer avec elles
  { name: 'Bambou-carillon', col: '#a8fff0', cost: 1500, time: 18, val: 75, light: .15, reach: 1, from: [0, 14], pol: 12, need: [['gear', 'nutri', 1], ['ripe']], info: 'Dans un circuit, donne un élément' },
  { name: 'Sakura de nuit', col: '#b06bff', cost: 9e5, time: 90, val: 15e3, light: .2, reach: 1, from: [4, 15], pol: 75, need: [['wx', 'lune']], info: 'Vaut le double sous une lumière de x1,5 ou moins' },
  { name: 'Courge-fantôme', col: '#d8ffe0', cost: 1.2e5, time: 55, val: 2600, light: .6, reach: 1, from: [1, 16], pol: 45, need: [['wx', 'brume']], info: 'Protège ses voisines des glitchs' },
  { name: 'Corail-laser', col: '#ff3b3b', cost: 5e6, time: 120, val: 6e4, light: .35, reach: 1, from: [3, 17], pol: 95, need: [['free', 3]], info: 'Récolté, fait pousser toute sa rangée' },
  { name: 'Bonsaï quantique', col: '#8affc1', cost: 2.5e7, time: 200, val: 2.4e5, light: .4, reach: 1, from: [5, 14], pol: 130, need: [['gear', 'main', 3], ['light', 1.8]], info: 'Une fois sur quatre, mûrit de nouveau aussitôt' },
  { name: 'Fleur de Kirin', col: '#fff0a0', cost: 3e8, time: 360, val: 2.2e6, light: .8, reach: 2, from: [5, 17], pol: 220, need: [['kinds', 8]], info: 'Toute la serre gagne 2 % par espèce créée' },
  // Graines de base, deuxième vague. fx : effets lus par core.js (voir la fin de ce tableau).
  { name: 'Trèfle-puce', col: '#5dff9d', cost: 30, time: 9, val: 8, light: .12, reach: 1, fx: { luck: 2 }, info: 'Deux fois plus de chances de donner une variante rare' },
  { name: 'Iris d’encre', col: '#6f7bff', cost: 120, time: 16, val: 21, light: .15, reach: 1, fx: { kin: .08 }, info: '+8 % pour chaque autre iris de la serre' },
  { name: 'Mimosa-bulle', col: '#ffe97a', cost: 1000, time: 26, val: 90, light: .25, reach: 1, fx: { ripe: .15 }, info: '+15 % par voisine mûre' },
  { name: 'Pivoine-vapeur', col: '#ff7fae', cost: 14e3, time: 48, val: 780, light: .25, reach: 1, fx: { anyWx: 2 }, info: 'Vaut le double dès qu’il y a de la météo' },
  { name: 'Tournesol-radar', col: '#ffc21f', cost: 6e4, time: 70, val: 2700, light: .2, reach: 1, fx: { sun: 3 }, info: 'Sa valeur suit la lumière qu’il reçoit, jusqu’à x3' },
  { name: 'Glycine-câble', col: '#b48cff', cost: 3e5, time: 100, val: 11e3, light: .3, reach: 1, fx: { col: .12 }, info: '+12 % par autre plante dans sa colonne' },
  { name: 'Dahlia-turbine', col: '#ff5a4d', cost: 1e7, time: 150, val: 1.1e5, light: .35, reach: 1, fx: { growCol: .15 }, info: 'Récolté, fait pousser toute sa colonne' },
  { name: 'Méduse-ballon', col: '#7fd8ff', cost: 4e7, time: 180, val: 2.8e5, light: .45, reach: 2, fx: { young: .2 }, info: '+20 % par voisine en train de pousser' },
  { name: 'Érable-braise', col: '#ff6b2e', cost: 1.5e8, time: 200, val: 6.1e5, light: .4, reach: 1, fx: { quest: .05 }, info: '+5 % par quête réussie, jusqu’à x2' },
  { name: 'Ginkgo d’or', col: '#f7d64a', cost: 6e8, time: 220, val: 1.3e6, light: .35, reach: 1, fx: { pol: 3 }, info: 'Donne un élément toutes les trois récoltes' },
  { name: 'Edelweiss-givre', col: '#dff6ff', cost: 2.5e9, time: 240, val: 3.1e6, light: .4, reach: 1, fx: { edge: 2 }, info: 'Vaut le double au bord de la serre' },
  { name: 'Papyrus-code', col: '#b6ff6a', cost: 1e10, time: 200, val: 5.1e6, light: .25, reach: 1, fx: { best: .06 }, info: '+6 % par plante de ton plus long circuit' },
  { name: 'Anémone-pulsar', col: '#ff6fd8', cost: 4e10, time: 260, val: 1.3e7, light: .5, reach: 1, fx: { haste: .25 }, info: 'Ses voisines poussent 25 % plus vite' },
  { name: 'Tulipe-réacteur', col: '#ff8f3a', cost: 1.5e11, time: 280, val: 2.9e7, light: .55, reach: 1, fx: { growAll: .01 }, info: 'Chaque récolte fait avancer toute la serre de 1 %' },
  { name: 'Aloès-prisme', col: '#4dffd8', cost: 6e11, time: 300, val: 6.2e7, light: .4, reach: 1, fx: { hyb: .2 }, info: '+20 % par voisine issue d’un croisement' },
  { name: 'Rose noire de Ginza', col: '#ff2f5f', cost: 2.5e12, time: 320, val: 1.4e8, light: .3, reach: 1, fx: { only: 3 }, info: 'Vaut le triple si c’est la seule de la serre' },
  { name: 'Passiflore-horloge', col: '#c9a2ff', cost: 1e13, time: 340, val: 3e8, light: .4, reach: 1, fx: { tenth: 10 }, info: 'Une récolte sur dix compte dix fois' },
  { name: 'Lys-satellite', col: '#9fe8ff', cost: 4e13, time: 380, val: 6.7e8, light: .5, reach: 2, fx: { drone: .1 }, info: '+10 % par drone' },
  { name: 'Magnolia-cathédrale', col: '#ffe3f4', cost: 1.5e14, time: 420, val: 1.4e9, light: .5, reach: 1, fx: { cross: .06 }, info: 'Toute sa ligne et toute sa colonne valent 6 % de plus' },
  { name: 'Arbre-monde Zéro', col: '#aef7ff', cost: 6e14, time: 480, val: 3.3e9, light: .7, reach: 2, fx: { gold: .05 }, info: '+5 % par plante en maîtrise d’or' },
  // Espèces nées d'espèces créées. La génération se calcule d'après les parents (genOf) : 44 à 57 deuxième, 58 à 62 troisième, 63 quatrième.
  { name: 'Lichen-boréal', col: '#7dffb8', cost: 12e3, time: 22, val: 330, light: .25, reach: 1, from: [6, 7], pol: 30, need: [['ripe'], ['near', 24]], fx: { first: .5 }, info: 'Commence un circuit par lui : multiplicateur +0,5' },
  { name: 'Mousse-gong', col: '#ffd98a', cost: 25e3, time: 28, val: 650, light: .3, reach: 1, from: [6, 18], pol: 36, need: [['light', 1.5]], fx: { last: .5 }, info: 'Finis un circuit par elle : multiplicateur +0,5' },
  { name: 'Jonc-solaire', col: '#fff04d', cost: 5e4, time: 34, val: 1150, light: .3, reach: 1, from: [7, 18], pol: 44, need: [['gear', 'engrais', 5]], fx: { base: .15 }, info: '+15 % par voisine issue d’une simple graine' },
  { name: 'Citrouille-bobine', col: '#ff8a1e', cost: 2.5e5, time: 50, val: 4800, light: .8, reach: 1, from: [8, 20], pol: 60, need: [['near', 26]], fx: { full: 1, guard: 1 }, info: 'Éclaire à fond dès la pousse et protège ses voisines des glitchs' },
  { name: 'Vigne-filament', col: '#ffc47a', cost: 4e5, time: 60, val: 8100, light: .35, reach: 1, from: [8, 9], pol: 70, need: [['mast', 1]], fx: { row: .1 }, info: 'Toute sa ligne vaut 10 % de plus' },
  { name: 'Lierre-nocturne', col: '#6a5cff', cost: 2e6, time: 75, val: 24e3, light: .1, reach: 1, from: [9, 19], pol: 90, need: [['dark', 1.5]], fx: { vars: .03 }, info: '+3 % par variante rare déjà trouvée, jusqu’à x3' },
  { name: 'Lotus-tempête', col: '#5ab4ff', cost: 4e6, time: 90, val: 4.3e4, light: .45, reach: 1, from: [10, 11], pol: 105, need: [['wx', 'orage'], ['light', 2]], fx: { jolt: .25 }, info: 'Récolté, fait bondir ses voisines d’un quart' },
  { name: 'Corail-spectre', col: '#c8ffe8', cost: 8e6, time: 100, val: 6.8e4, light: .4, reach: 1, from: [20, 21], pol: 120, need: [['free', 2, 21]], fx: { auto: 2 }, info: 'Vaut le double quand un drone le récolte' },
  { name: 'Orchidée-éclipse', col: '#ff9a3d', cost: 1.5e7, time: 110, val: 1e5, light: .3, reach: 1, from: [11, 19], pol: 140, need: [['wx', 'lune'], ['ripe']], fx: { moon: 4 }, info: 'Vaut quatre fois plus pendant la pleine lune' },
  { name: 'Saule-miroir', col: '#c4dcff', cost: 4e7, time: 130, val: 2e5, light: .4, reach: 2, from: [10, 12], pol: 160, need: [['light', 2.5]], fx: { drain: .2 }, info: 'Ajoute à sa valeur 20 % de celle de chaque voisine' },
  { name: 'Bambou-comète', col: '#4de0ff', cost: 8e7, time: 120, val: 2.6e5, light: .3, reach: 1, from: [12, 18], pol: 180, need: [['gear', 'rotor', 3]], fx: { again: .4 }, info: 'Repousse à partir de 40 % après chaque récolte' },
  { name: 'Bonsaï-nova', col: '#ff9ad0', cost: 5e8, time: 200, val: 1.1e6, light: .5, reach: 1, from: [13, 22], pol: 220, need: [['kinds', 10]], fx: { luckAura: 2 }, info: 'Ses voisines donnent deux fois plus de variantes rares' },
  { name: 'Baobab-volcan', col: '#ff4a1c', cost: 1.5e9, time: 240, val: 2.4e6, light: .7, reach: 1, from: [13, 21], pol: 250, need: [['near', 3], ['gear', 'nutri', 6]], fx: { growRow: .1, growCol: .1 }, info: 'Récolté, fait pousser sa ligne et sa colonne' },
  { name: 'Jardin de Kirin', col: '#ffe680', cost: 8e9, time: 260, val: 5.8e6, light: .6, reach: 2, from: [22, 23], pol: 300, need: [['mast', 2]], fx: { hasteAll: .1 }, info: 'Toute la serre pousse 10 % plus vite' },
  { name: 'Mousse-symphonie', col: '#ff7af0', cost: 5e10, time: 180, val: 1.1e7, light: .4, reach: 1, from: [44, 45], pol: 340, need: [['gear', 'bobine', 6], ['ripe']], fx: { link: 3 }, info: 'Compte triple dans un circuit' },
  { name: 'Lanterne des abysses', col: '#3f8dff', cost: 3e11, time: 250, val: 3.5e7, light: 1, reach: 2, from: [47, 51], pol: 380, need: [['wx', 'brume'], ['near', 31]], fx: { full: 1 }, info: 'La plus forte lumière du jeu, dès la première pousse' },
  { name: 'Fleur-ouragan', col: '#8fd0ff', cost: 2e12, time: 280, val: 1.1e8, light: .5, reach: 1, from: [50, 52], pol: 420, need: [['wx', 'orage'], ['light', 3]], fx: { wxMore: 4 }, info: 'Récoltée à la main, fait durer la météo 4 s de plus' },
  { name: 'Bosquet de verre', col: '#e6faff', cost: 1.5e13, time: 320, val: 3.4e8, light: .6, reach: 1, from: [53, 54], pol: 480, need: [['free', 3, 53], ['gear', 'main', 6]], fx: { diverse: 3 }, info: 'Vaut le triple avec au moins 4 voisines, toutes différentes' },
  { name: 'Cœur de Tokyo', col: '#ff3f7f', cost: 1.5e14, time: 380, val: 1.3e9, light: .8, reach: 2, from: [55, 56], pol: 550, need: [['kinds', 12], ['mast', 2]], fx: { deco: .15 }, info: '+15 % par décoration sur le rebord de ta serre' },
  { name: 'Dragon Zéro', col: '#ffd76a', cost: 1.5e15, time: 480, val: 5.4e9, light: 1, reach: 2, from: [57, 62], pol: 700, need: [['kinds', 14], ['wx', 'lune']], fx: { found: .1 }, info: '+10 % par espèce créée' },
  // Troisième génération : au moins un parent de deuxième génération. Avec les espèces 58 à 62, il y en a vingt.
  { name: 'Genêt-aurore', col: '#ffe27a', cost: 2e8, time: 90, val: 3.2e5, light: .3, reach: 1, from: [44, 46], pol: 230, need: [['wx', 'petales']], fx: { twin: 2 }, info: 'Vaut le double à côté d’un autre genêt-aurore' },
  { name: 'Vigne-carillon', col: '#d8ff8a', cost: 6e8, time: 110, val: 6.8e5, light: .3, reach: 1, from: [45, 48], pol: 240, need: [['near', 25], ['ripe']], fx: { aura: .15 }, info: 'Ses voisines valent 15 % de plus' },
  { name: 'Potiron-soleil', col: '#ffb01e', cost: 2e9, time: 120, val: 1.4e6, light: .7, reach: 1, from: [46, 47], pol: 260, need: [['light', 3]], fx: { aged: [3, 40] }, info: 'Laissé mûr, il triple de valeur en 40 s. Les drones l’attendent' },
  { name: 'Treille de minuit', col: '#7a6aff', cost: 6e9, time: 140, val: 2.8e6, light: .2, reach: 1, from: [48, 49], pol: 280, need: [['dark', 1.6], ['mast', 1]], fx: { every: [4, 4] }, info: 'Une récolte sur quatre compte quatre fois' },
  { name: 'Belladone-éclipse', col: '#c05aff', cost: 2e10, time: 150, val: 5.5e6, light: .25, reach: 1, from: [49, 52], pol: 300, need: [['wx', 'lune'], ['mast', 1]], fx: { core: 2.5 }, info: 'Vaut deux fois et demie plus loin des bords de la serre' },
  { name: 'Nymphéa-cyclone', col: '#6ad8ff', cost: 6e10, time: 170, val: 1.1e7, light: .45, reach: 1, from: [50, 53], pol: 320, need: [['wx', 'orage'], ['gear', 'reflet', 5]], fx: { swift: 2 }, info: 'Pousse deux fois plus vite dès qu’il y a de la météo' },
  { name: 'Corail-cloche', col: '#ff9ac0', cost: 1.5e11, time: 190, val: 1.9e7, light: .4, reach: 1, from: [45, 51], pol: 340, need: [['free', 2, 51]], fx: { empty: .35 }, info: '+35 % par cuve vide autour de lui' },
  { name: 'Orchidée-mercure', col: '#e0e4ff', cost: 4e11, time: 200, val: 3.4e7, light: .4, reach: 1, from: [52, 53], pol: 360, need: [['light', 3], ['near', 34]], fx: { kinds: .1 }, info: '+10 % par espèce différente dans la serre' },
  { name: 'Bambou-fusée', col: '#ff7a5a', cost: 1e12, time: 160, val: 4.3e7, light: .4, reach: 1, from: [46, 54], pol: 380, need: [['gear', 'rotor', 6]], fx: { frenzy: [12, 6] }, info: 'Toutes les 12 récoltes, 6 s de frénésie' },
  { name: 'Bonsaï céleste', col: '#a8c4ff', cost: 3e12, time: 240, val: 1.1e8, light: .5, reach: 1, from: [55, 57], pol: 400, need: [['kinds', 12]], fx: { caps: 60 }, info: 'Toutes les 60 récoltes, une capsule' },
  { name: 'Lotus-magma', col: '#ff5a2a', cost: 8e12, time: 250, val: 1.9e8, light: .7, reach: 1, from: [50, 56], pol: 430, need: [['near', 30], ['gear', 'nutri', 10]], fx: { reap: 1 }, info: 'Dans un circuit, emporte aussi ses voisines mûres' },
  { name: 'Glycine de Kirin', col: '#ffc4e8', cost: 3e13, time: 270, val: 4.1e8, light: .5, reach: 2, from: [49, 57], pol: 460, need: [['wx', 'lune'], ['mast', 2]], fx: { pol: 1 }, info: 'Donne un élément à chaque récolte' },
  { name: 'Citrouille-volcan', col: '#ff6a1c', cost: 8e13, time: 280, val: 7.1e8, light: .8, reach: 1, from: [47, 56], pol: 490, need: [['near', 28], ['gear', 'engrais', 12]], fx: { guardAll: 1 }, info: 'Protège toute la serre des glitchs' },
  { name: 'Prunier-comète', col: '#ff8ab8', cost: 4e14, time: 300, val: 1.7e9, light: .5, reach: 1, from: [54, 55], pol: 520, need: [['wx', 'essaim']], fx: { mut: 80 }, info: 'Toutes les 80 récoltes, une graine mutante' },
  { name: 'Saule-arc-en-ciel', col: '#fff4d0', cost: 2e15, time: 320, val: 4.2e9, light: .7, reach: 2, from: [53, 57], pol: 560, need: [['light', 3.5], ['kinds', 12]], fx: { auraAll: .15 }, info: 'Toute la serre vaut 15 % de plus' },
  // Quatrième génération : au moins un parent de troisième. Avec le Dragon Zéro, il y en a douze.
  { name: 'Orgue de mousse', col: '#9affc8', cost: 5e15, time: 260, val: 5.4e9, light: .5, reach: 1, from: [58, 65], pol: 600, need: [['gear', 'bobine', 10], ['ripe']], fx: { first: 1, last: 1 }, info: 'Au début ou à la fin d’un circuit : multiplicateur +1' },
  { name: 'Lune abyssale', col: '#8ab4ff', cost: 2e16, time: 300, val: 1.3e10, light: .9, reach: 2, from: [59, 75], pol: 660, need: [['wx', 'brume'], ['mast', 2]], fx: { sun: 8 }, info: 'Sa valeur suit la lumière qu’elle reçoit, jusqu’à x8' },
  { name: 'Œil du cyclone', col: '#5affe4', cost: 1e17, time: 320, val: 3.1e10, light: .6, reach: 1, from: [60, 69], pol: 720, need: [['wx', 'orage'], ['light', 4]], fx: { call: 25 }, info: 'Toutes les 25 récoltes, il appelle une météo' },
  { name: 'Forêt de cristal', col: '#d0f4ff', cost: 5e17, time: 340, val: 7.4e10, light: .7, reach: 1, from: [61, 71], pol: 780, need: [['free', 3, 61], ['mast', 2]], fx: { drain: .4 }, info: 'Ajoute à sa valeur 40 % de celle de chaque voisine' },
  { name: 'Esprit de Tokyo', col: '#ff5a5a', cost: 2e18, time: 360, val: 1.6e11, light: .8, reach: 2, from: [62, 73], pol: 850, need: [['kinds', 16], ['mast', 2]], fx: { gens: .5 }, info: '+50 % par génération présente dans la serre' },
  { name: 'Forge solaire', col: '#ffc83a', cost: 1e19, time: 360, val: 3.6e11, light: 1, reach: 1, from: [66, 76], pol: 920, need: [['light', 4], ['gear', 'engrais', 15]], fx: { aged: [6, 60] }, info: 'Laissée mûre, elle vaut jusqu’à x6 en 60 s. Les drones l’attendent' },
  { name: 'Ombre-mère', col: '#9a3aff', cost: 5e19, time: 380, val: 8.7e11, light: .1, reach: 1, from: [67, 68], pol: 1000, need: [['dark', 1.5], ['wx', 'lune']], fx: { only: 6 }, info: 'Vaut six fois plus si c’est la seule de la serre' },
  { name: 'Ascenseur orbital', col: '#c4e8ff', cost: 2e20, time: 400, val: 1.8e12, light: .7, reach: 2, from: [72, 77], pol: 1100, need: [['gear', 'rotor', 10], ['kinds', 14]], fx: { again: .5, drone: .2 }, info: 'Repousse à partir de la moitié, et +20 % par drone' },
  { name: 'Récif de verre', col: '#ff9ae0', cost: 1e21, time: 420, val: 4.4e12, light: .6, reach: 1, from: [61, 70], pol: 1200, need: [['free', 3, 70], ['near', 36]], fx: { empty: .9 }, info: '+90 % par cuve vide autour de lui' },
  { name: 'Arbre-phénix', col: '#ff8a1e', cost: 5e21, time: 460, val: 1.1e13, light: 1, reach: 2, from: [74, 78], pol: 1350, need: [['wx', 'petales'], ['light', 4]], fx: { rebirth: .5 }, info: 'Une fois sur deux, mûrit de nouveau aussitôt' },
  { name: 'Zéro absolu', col: '#ffffff', cost: 3e22, time: 600, val: 3.6e13, light: 1, reach: 2, from: [75, 78], pol: 2000, need: [['kinds', 18], ['mast', 3]], fx: { auraFound: .02 }, info: 'Toute la serre vaut 2 % de plus par espèce créée' },
  // Troisième vague : une par ville (city : ville, saison où elle naît ailleurs une fois la ville quittée), puis des naissances à énigme ou à placement.
  // gap : les parents sont séparés par une cuve vide, et l'enfant naît dedans.
  { name: 'Volubilis-enseigne', col: '#ff6ac8', cost: 1700, time: 49, val: 451, light: 0.4, reach: 1, from: [14, 25], pol: 20, need: [['city', 'neo', 0]], fx: { trip: .1 }, info: '+10 % par ville déjà rallumée' },
  { name: 'Posidonie-marée', col: '#4de8c8', cost: 12000, time: 62, val: 1545, light: 0.3, reach: 1, from: [15, 3], pol: 34, need: [['city', 'umi', 1]], fx: { again: .3 }, info: 'Repousse à partir de 30 % après chaque récolte' },
  { name: 'Érythrine d’Akane', col: '#ff4a3a', cost: 50000, time: 73, val: 3766, light: 0.35, reach: 1, from: [27, 28], pol: 50, need: [['city', 'canal', 2]], fx: { aura: .12 }, info: 'Ses voisines valent 12 % de plus' },
  { name: 'Bleuet-luciole', col: '#5a8aff', cost: 100000, time: 80, val: 5877, light: 0.45, reach: 1, from: [26, 4], pol: 58, need: [['city', 'parc', 0]], fx: { pol: 3 }, info: 'Donne un élément toutes les 3 récoltes' },
  { name: 'Chou-néon de Midori', col: '#8aff5a', cost: 500000, time: 97, val: 16193, light: 0.4, reach: 1, from: [2, 17], pol: 72, need: [['city', 'halles', 1]], fx: { base: .2 }, info: '+20 % par voisine issue d’une simple graine' },
  { name: 'Hibiscus de Kabuki', col: '#ff2f8a', cost: 2.2e6, time: 115, val: 40870, light: 0.5, reach: 1, from: [28, 5], pol: 90, need: [['city', 'kabuki', 2]], fx: { link: 2 }, info: 'Compte double dans un circuit' },
  { name: 'Algue-phare d’Aoi', col: '#5ad0ff', cost: 3e7, time: 158, val: 210412, light: 0.8, reach: 2, from: [4, 31], pol: 150, need: [['city', 'port', 1]], fx: { full: 1 }, info: 'Éclaire fort et loin, dès la pousse' },
  { name: 'Camélia des neiges', col: '#ff5a6a', cost: 2e9, time: 261, val: 2959700, light: 0.35, reach: 1, from: [27, 34], pol: 255, need: [['city', 'yuki', 3]], fx: { twin: 2.5 }, info: 'Vaut deux fois et demie plus à côté d’un autre camélia' },
  { name: 'Cerisier céleste', col: '#ffa8e0', cost: 8e9, time: 309, val: 7105853, light: 0.5, reach: 2, from: [15, 35], pol: 290, need: [['city', 'colline', 0]], fx: { jolt: .3 }, info: 'Récolté, fait bondir ses voisines d’un tiers' },
  { name: 'Cactus d’Akiba', col: '#4dffe0', cost: 3e10, time: 362, val: 16335118, light: 0.5, reach: 1, from: [3, 36], pol: 310, need: [['city', 'akiba', 3]], fx: { every: [8, 8] }, info: 'Une récolte sur huit compte huit fois' },
  { name: 'Chrysanthème Zéro', col: '#ffd84a', cost: 4e11, time: 493, val: 83364160, light: 0.7, reach: 2, from: [33, 38], pol: 370, need: [['city', 'zero', 2]], fx: { found: .05 }, info: '+5 % par espèce créée' },
  { name: 'Jasmin-passerelle', col: '#fff4c4', cost: 2500, time: 51, val: 571, light: 0.25, reach: 1, from: [24, 26], pol: 24, need: [], fx: { first: .4 }, info: 'Commence un circuit par lui : multiplicateur +0,4', gap: 1 },
  { name: 'Pont d’étoiles', col: '#a88aff', cost: 5e6, time: 127, val: 67820, light: 0.5, reach: 2, from: [29, 5], pol: 110, need: [['ripe']], fx: { diverse: 2.5 }, info: 'Vaut deux fois et demie plus avec au moins 4 voisines, toutes différentes', gap: 1 },
  { name: 'Pensée-captive', col: '#c86aff', cost: 1500, time: 48, val: 414, light: 0.2, reach: 1, from: [1, 2], pol: 18, need: [['ring', 1, 2]], fx: { drain: .15 }, info: 'Ajoute à sa valeur 15 % de celle de chaque voisine' },
  { name: 'Lierre d’angle', col: '#5ac46a', cost: 11000, time: 61, val: 1454, light: 0.2, reach: 1, from: [25, 3], pol: 32, need: [['place', 'coin']], fx: { edge: 1.8 }, info: 'Vaut 80 % de plus au bord de la serre' },
  { name: 'Zinnia-noyau', col: '#ff9a3a', cost: 20000, time: 66, val: 2134, light: 0.4, reach: 1, from: [2, 27], pol: 38, need: [['place', 'centre']], fx: { core: 2 }, info: 'Vaut le double loin des bords de la serre' },
  { name: 'Fougère des caves', col: '#6ab0c8', cost: 40000, time: 71, val: 3269, light: 0.35, reach: 1, from: [2, 16], pol: 46, need: [['floor', 1]], fx: { haste: .15 }, info: 'Ses voisines poussent 15 % plus vite' },
  { name: 'Fleur-papillon', col: '#7ad0ff', cost: 4500, time: 55, val: 831, light: 0.3, reach: 1, from: [0, 15], pol: 28, need: [['mirror', 6]], fx: { tenth: 6 }, info: 'Une récolte sur dix compte six fois' },
  { name: 'Trille-trinité', col: '#e8fff0', cost: 1900, time: 49, val: 477, light: 0.3, reach: 1, from: [24, 14], pol: 22, need: [['trio', 26]], fx: { kinds: .04 }, info: '+4 % par espèce différente dans la serre' },
  { name: 'Triskèle-plasma', col: '#8a5aff', cost: 300000, time: 91, val: 11707, light: 0.5, reach: 1, from: [4, 16], pol: 66, need: [['trio', 28]], fx: { luckAura: 1.6 }, info: 'Ses voisines donnent bien plus de variantes rares' },
  { name: 'Perce-neige laser', col: '#c4f0ff', cost: 1300, time: 47, val: 377, light: 0.3, reach: 1, from: [0, 26], pol: 16, need: [['season', 3]], fx: { swift: 2 }, info: 'Pousse deux fois plus vite dès qu’il y a de la météo' },
  { name: 'Colchique-ambre', col: '#ffa83a', cost: 45000, time: 72, val: 3520, light: 0.35, reach: 1, from: [16, 25], pol: 48, need: [['season', 2]], fx: { aged: [2.5, 40] }, info: 'Laissé mûr, il vaut jusqu’à x2,5 en 40 s. Les drones l’attendent' },
  { name: 'Frangipanier-soleil', col: '#ffe89a', cost: 80000, time: 78, val: 5114, light: 0.45, reach: 1, from: [28, 3], pol: 56, need: [['season', 1]], fx: { sun: 3 }, info: 'Sa valeur suit la lumière qu’il reçoit, jusqu’à x3' },
  { name: 'Campanule-duo', col: '#8a9aff', cost: 3500, time: 53, val: 704, light: 0.25, reach: 1, from: [24, 15], pol: 26, need: [['sync', 3]], fx: { last: .4 }, info: 'Finis un circuit par elle : multiplicateur +0,4' },
  { name: 'Sauge-patience', col: '#b07aff', cost: 18000, time: 65, val: 1991, light: 0.25, reach: 1, from: [14, 27], pol: 36, need: [['aged', 60]], fx: { aged: [4, 90] }, info: 'Laissée mûre, elle vaut jusqu’à x4 en 90 s. Les drones l’attendent' },
  { name: 'Renoncule dorée', col: '#ffc83a', cost: 7000, time: 58, val: 1098, light: 0.35, reach: 1, from: [15, 25], pol: 30, need: [['rare']], fx: { luck: 2.5 }, info: 'Deux fois et demie plus de chances de donner une variante rare' },
  { name: 'Ronce-bogue', col: '#ff4ad0', cost: 9000, time: 60, val: 1291, light: 0.3, reach: 1, from: [14, 3], pol: 30, need: [['bug']], fx: { guard: 1 }, info: 'Protège ses voisines des glitchs' },
  { name: 'Silène muette', col: '#c8b8e8', cost: 35000, time: 70, val: 3011, light: 0.15, reach: 1, from: [26, 16], pol: 44, need: [['riddle', 0]], fx: { auto: 2 }, info: 'Vaut le double quand un drone la récolte' },
  { name: 'Saxifrage serrée', col: '#ff9ac0', cost: 8000, time: 59, val: 1195, light: 0.25, reach: 1, from: [24, 3], pol: 30, need: [['riddle', 1]], fx: { row: .08 }, info: 'Toute sa ligne vaut 8 % de plus' },
  { name: 'Belle-de-nuit', col: '#ffe0ff', cost: 180000, time: 85, val: 8427, light: 0.6, reach: 1, from: [25, 4], pol: 62, need: [['riddle', 2]], fx: { moon: 3 }, info: 'Vaut trois fois plus pendant la pleine lune' },
  // Plantes de labo : ni graine ni croisement, elles s'assemblent (RECIPES). Leurs effets valent à tout âge du jeu.
  { name: 'Fougère d’orage', lab: 'orage', col: '#8fe6ff', cost: 2e3, time: 30, val: 200, light: .3, reach: 1, fx: { jolt: 1 }, info: 'Récoltée, elle fait mûrir d’un coup toutes ses voisines d’une autre espèce' },
  { name: 'Rose-miroir', lab: 'miroir', col: '#f0dcff', cost: 9e3, time: 45, val: 600, light: .25, reach: 1, fx: { mime: 1.5 }, info: 'Vaut une fois et demie sa plus riche voisine' },
  { name: 'Mousse-horloge', lab: 'horloge', col: '#9fffe8', cost: 4e3, time: 35, val: 260, light: .2, reach: 1, fx: { haste: .6 }, info: 'Ses voisines poussent 60 % plus vite' },
  { name: 'Soleil en pot', lab: 'soleil', col: '#fff2a0', cost: 6e4, time: 60, val: 1500, light: 2, reach: 2, fx: { full: 1 }, info: 'Une lumière énorme, à deux cases, dès la pousse' },
  { name: 'Chardon-aimant', lab: 'aimant', col: '#ff7ac8', cost: 1.5e4, time: 45, val: 800, light: .25, reach: 1, fx: { link: 3, reap: 1 }, info: 'Dans un circuit, compte triple et emporte ses voisines mûres' },
  { name: 'Orchidée-alambic', lab: 'alambic', col: '#a8ff7a', cost: 7e3, time: 40, val: 420, light: .25, reach: 1, fx: { elem: 1 }, info: 'Donne un élément à chaque récolte à la main' },
  { name: 'Cœur de braise', lab: 'braisier', col: '#ff5a2a', cost: 3e4, time: 50, val: 1100, light: .5, reach: 1, fx: { aged: [8, 40] }, info: 'Laissé mûr, il vaut jusqu’à huit fois plus en 40 s' },
  { name: 'Lotus de gel', lab: 'gel', col: '#d8f4ff', cost: 2.5e4, time: 55, val: 950, light: .35, reach: 1, fx: { aura: .6 }, info: 'Ses voisines valent 60 % de plus' },
];
/* fx, sur la valeur de la plante : kin, ripe, young, hyb, base, col, quest, best, drone, gold, vars, deco, found, kinds, empty, gens (bonus par unité) ;
   trip (par ville rallumée), anyWx, moon, edge, core, twin, only, diverse (multiplicateurs) ; aged [maximum, secondes] ; swift (sa vitesse) ; sun (plafond) ; drain (part des voisines) ; auto (par un drone), tenth et every [n, x] (une récolte sur n).
   Sur les autres : haste, hasteAll, row, cross, aura, auraAll, auraFound, luckAura, guard, guardAll. Récolte : growCol, growRow, growAll, jolt, pol, again, wxMore, luck, rebirth ; toutes les n récoltes : pol, caps, mut, call, frenzy [n, secondes].
   Circuits : first, last, link, reap. Lumière : full. */
const fxOf = k => PLANTS[k].fx || NOFX, NOFX = {};
const genOf = k => PLANTS[k].from ? 1 + Math.max(...PLANTS[k].from.map(genOf)) : 0;
const FEM = k => /^(Lumiherbe|Fougère|Mousse|Morille|Liane|Orchidée|Courge|Fleur|Pivoine|Glycine|Méduse|Anémone|Tulipe|Rose|Passiflore|Citrouille|Vigne|Lanterne|Treille|Belladone|Lune|Forêt|Forge|Ombre|Posidonie|Érythrine|Algue|Pensée|Trille|Campanule|Sauge|Renoncule|Ronce|Silène|Saxifrage|Belle)/.test(PLANTS[k].name);
// Échelle des prix. Chaque graine coûte ladder fois la précédente, et ce facteur augmente lui-même de ladderUp à chaque marche :
// x10, x10,1, x10,2... Les prix écrits plus haut ne servent qu'à fixer l'ordre et la place des espèces croisées entre les graines.
const round2 = v => { const p = Math.pow(10, Math.floor(Math.log10(v)) - 1); return Math.round(v / p) * p; };
let ladderAt = c => c;
// Secondes de pousse de la graine de rang n : le temps double d'une graine à l'autre, puis monte plus doucement.
const growAt = n => BAL.grow0 * Math.pow(2, Math.min(n, BAL.growDbl)) * Math.pow(BAL.growUp, Math.max(0, n - BAL.growDbl));
let priceAt = r => r; // prix au rang r de l'échelle des graines : 0 pour la première, 9 pour la dixième. Il sert aussi aux améliorations
// Rang d'une espèce dans l'échelle : 0 pour la première graine, 29 pour la dernière. Une espèce croisée tombe entre deux graines.
let rankAt = () => 0;
function tunePlants() {
  for (const P of PLANTS) { P.raw = P.raw || P.val; P.old = P.old || P.cost; }
  const steps = PLANTS.filter(P => !P.from && !P.lab).map(P => P.old).sort((a, b) => a - b), now = [Math.log(10)];
  for (let n = 1; n < steps.length; n++) now.push(now[n - 1] + Math.log(BAL.ladder + BAL.ladderUp * (n - 1)));
  const last = steps.length - 1; priceAt = r => { const n = Math.max(0, Math.min(last - 1, Math.floor(r))); return round2(Math.exp(now[n] + (now[n + 1] - now[n]) * (r - n))); };
  rankAt = c => { if (c >= steps[last]) return last + Math.log(c / steps[last]) / 8; let n = 0; while (c > steps[n + 1]) n++; return n + Math.log(c / steps[n]) / Math.log(steps[n + 1] / steps[n]); };
  ladderAt = c => { if (c > steps[last]) return round2(Math.exp(now[last]) * Math.pow(c / steps[last], .6)); let n = 0; while (n < steps.length - 2 && c > steps[n + 1]) n++; const t = Math.log(c / steps[n]) / Math.log(steps[n + 1] / steps[n]); return round2(Math.exp(now[n] + (now[n + 1] - now[n]) * t)); };
  const law = c => c <= 2.5e6 ? .67 * Math.pow(c / 10, .51) : 375 * Math.pow(c / 2.5e6, c > 2.5e6 ? .51 : 1); // rendement d'origine, pour garder les forces et faiblesses de chacune
  PLANTS.forEach((P, k) => {
    P.t0 = P.t0 || P.time; const n = rankAt(P.old), own = Math.pow(Math.max(.6, Math.min(1.7, P.raw / P.t0 / law(P.old))), .25), need = NEEDS[k];
    P.cost = ladderAt(P.old); P.time = round2(growAt(n));
    const was = BAL.t0 * (1 + BAL.tA * n + BAL.tB * n * n), k2 = P.time / was;
    P.val = round2(.67 * Math.pow(P.cost / 10, BAL.yield) * own * was * (k2 > 1 ? Math.pow(k2, BAL.slowV) : k2) * (!need ? 1 : need[0] === 'wx' ? BAL.needWx : BAL.needV) * (k >= 90 && k < 120 ? BAL.secret : 1));
  });
}
// Plantes exigeantes : elles ne poussent que si leur condition est remplie là où elles sont. En échange, elles rapportent plus.
// light, dark : lumière au moins, au plus ; kin : une jumelle à côté ; alone : aucune jumelle à côté ; void, crowd : cuves vides, plantes autour ;
// mix : espèces différentes autour ; hyb : espèces créées autour ; edge : au bord de la serre ; wx : pendant une météo.
const NEEDS = {
  14: ['kin'], 26: ['light', 1.3], 3: ['void', 1], 16: ['crowd', 3], 28: ['light', 1.6], 4: ['mix', 2], 29: ['edge'], 17: ['void', 2], 5: ['light', 1.8], 30: ['mix', 3], 31: ['wx'],
  33: ['kin'], 34: ['dark', 1.6], 35: ['crowd', 5], 36: ['mix', 3], 37: ['light', 2], 38: ['hyb', 2], 39: ['alone'], 40: ['wx'], 41: ['edge'], 42: ['light', 2.2], 43: ['mix', 5],
  10: ['crowd', 4], 19: ['dark', 1.6], 22: ['alone'], 48: ['edge'], 49: ['dark', 1.6], 53: ['light', 2], 57: ['mix', 3], 61: ['void', 1], 63: ['mix', 4], 66: ['light', 2], 69: ['wx'], 70: ['void', 2], 71: ['mix', 3], 78: ['light', 2.2], 82: ['void', 1], 85: ['dark', 1.6], 88: ['light', 2.2], 89: ['mix', 6],
};
// Énigmes : la fiche ne donne que l'indice.
const RIDDLES = [
  ['Elle n’aime que le silence des moteurs', s => s.pause && droneCount(s) > 0, 'Mets tes drones en pause'],
  ['Elle attend la toute dernière place', s => s.grid.filter((p, i) => !p && isOpen(s, i)).length === 1, 'Remplis toute la serre, sauf une seule cuve'],
  ['Elle a peur des lumières de la ville', s => lit(s) < .3, 'Fais-la naître avant que la ville soit éclairée à 30 %'],
];
const isBase = k => !PLANTS[k].from && !PLANTS[k].lab;
const BASE = PLANTS.map((_, k) => k).filter(isBase).sort((a, b) => PLANTS[a].cost - PLANTS[b].cost); // ordre de déblocage
const LABP = PLANTS.map((_, k) => k).filter(k => PLANTS[k].lab);
const HYB = PLANTS.map((_, k) => k).filter(k => PLANTS[k].from).sort((a, b) => PLANTS[a].cost - PLANTS[b].cost);

// Mutations technologiques : [niveau, nom, effet]. L'équipement change aussi d'allure dans la serre.
const TECH = {
  engrais: [5, 'Bio-réacteur', 'une récolte sur douze donne un élément'],
  nutri: [5, 'Racines nano', 'les plantes repartent à 12 % après récolte'],
  reflet: [4, 'Miroirs actifs', 'la lumière porte une case plus loin'],
  prisme: [4, 'Spectre complet', 'circuits de 4 espèces ou plus : +25 %'],
  bobine: [4, 'Supraconducteur', 'les circuits sautent par-dessus une case'],
  main: [4, 'Main de foudre', 'toucher une pousse réveille aussi ses voisines'],
  drone: [3, 'Ruche', 'les drones récoltent 5 % de plus par drone'],
  combo: [5, 'Esprit d’essaim', 'les combos des drones donnent aussi des éléments'],
  rotor: [4, 'Drones soigneurs', 'ils réparent les glitchs'],
  luciole: [2, 'Essaim', 'la frénésie dure 25 s'],
  batterie: [2, 'Pile à fusion', 'hors ligne, les drones tournent à 40 %'],
};

// Maîtrise : [nom, couleur, gain]. Les seuils sont en récoltes, plus bas pour les plantes lentes.
const MASTERY = [['Bronze', '#e0955a', 1.1], ['Argent', '#e3eef7', 1.25], ['Or', '#ffd23f', 1.5]];
const mastNeed = (k, l) => Math.max(3, Math.round([25, 120, 400][l] * Math.min(1, Math.sqrt(10 / PLANTS[k].time))));
// Variantes rares : [nom, couleur, gain, une chance sur]
const VARIANTS = [['dorée', '#ffd84a', 3, 60], ['holographique', '#7ff0ff', 8, 180], ['noire', '#9a4dff', 25, 600]];
const DECOS = ['Maneki-neko', 'Lanterne', 'Daruma', 'Carillon', 'Bocal', 'Borne d’arcade', 'Bol de ramen', 'Torii'];
const MILES = [[8, 1.05], [18, 1.1], [30, 1.2], [42, 1.35], [54, 1.5], [66, 1.8], [78, 2.3], [90, 3]]; // paliers de collection

// Combinaisons : des formes à découvrir dans la serre. shape se lit sur 5 x 5. v : valeur, s : vitesse, pour les cases concernées.
const PATTERNS = [
  { name: 'Rangée', hint: 'Quatre sœurs, épaule contre épaule', info: 'Quatre plantes identiques sur une ligne : elles valent 25 % de plus', shape: '..........AAAA...........', col: '#3df5ff', v: 1.25 },
  { name: 'Tige', hint: 'Elles poussent les unes au-dessus des autres', info: 'Quatre plantes identiques dans une colonne : elles poussent 30 % plus vite', shape: '..A....A....A....A.......', col: '#7dff8a', s: 1.3 },
  { name: 'Étoile filante', hint: 'Une trace en travers du ciel', info: 'Quatre plantes identiques en diagonale : elles valent 35 % de plus', shape: 'A.....A.....A.....A......', col: '#ffd23f', v: 1.35 },
  { name: 'Croix', hint: 'Quatre gardiennes, une protégée', info: 'Quatre plantes identiques autour d’une autre : celle du centre vaut le double', shape: '.......B...BAB...B.......', col: '#ff8fd0', v: 2 },
  { name: 'Damier', hint: 'Une case sur deux, comme au jeu', info: 'Deux espèces en alternance sur 3 x 3 : les neuf valent 25 % de plus', shape: '......ABA..BAB..ABA......', col: '#c98cff', v: 1.25 },
  { name: 'Couronne', hint: 'Huit sujettes autour de leur reine', info: 'Huit plantes identiques autour d’une autre : celle du centre vaut quatre fois plus', shape: '......BBB..BAB..BBB......', col: '#ffb340', v: 4 },
  { name: 'Quatre coins', hint: 'Tiens la serre par ses bords', info: 'La même plante aux quatre coins de l’étage : tout l’étage vaut 10 % de plus', shape: 'A...A...............A...A', col: '#8fb4ff', v: 1.1 },
  { name: 'Photo de famille', hint: 'L’enfant, au milieu de ses parents', info: 'Une espèce créée entre ses deux parents, sur une même ligne ou colonne : elle vaut 60 % de plus', shape: '...........BAC...........', col: '#ff9a8a', v: 1.6 },
];

// Saisons : quatre minutes chacune. Une plante de saison pousse plus vite et vaut plus ; à la saison opposée, elle traîne.
const SEASONS = [['Printemps', '#ffb0dc', 'fleur'], ['Été', '#ffd23f', 'soleil'], ['Automne', '#ff9a4a', 'feuille'], ['Hiver', '#cfeaff', 'flocon']], SEASON_T = 240;
const FAVOR = { 1: 2, 2: 0, 3: 1, 4: 1, 5: 3, 14: 0, 15: 0, 16: 2, 17: 1, 24: 0, 25: 0, 26: 3, 27: 0, 28: 1, 29: 0, 30: 2, 31: 1, 32: 2, 33: 2, 34: 3, 35: 1, 36: 3, 37: 0, 38: 1, 39: 2, 40: 1, 41: 3, 42: 0 }; // les autres poussent toute l'année
const seasonOf = k => PLANTS[k].from ? seasonOf(PLANTS[k].from[0]) : FAVOR[k] ?? -1; // une espèce créée tient de son premier parent

// Talents : un au choix parmi trois en arrivant dans une ville, valable jusqu'à la suivante.
const RARE = 10; // à partir de ce rang, les talents sont des cartes rares
const TALENTS = [
  ['Grand soleil', 'La lumière agit 30 % plus fort', 'reflet'], ['Doigts de fée', 'Circuits plus longs de 2 plantes, et toucher une pousse compte double', 'main'],
  ['Beau parleur', 'Quêtes et clients paient le double', 'cadeau'], ['Marieur', 'Les naissances vont deux fois plus vite', 'pollen'],
  ['Dresseur', 'Les drones gardent 75 % de la valeur au lieu de 50 %', 'drone'], ['Faiseur de pluie', 'La météo revient deux fois plus souvent', 'nutri'],
  ['Pépiniériste', 'Replanter la même espèce coûte bien moins cher', 'seve'], ['Architecte', 'Terrasse et étages coûtent quatre fois moins cher', 'terrasse'],
  ['Chercheur d’or', 'Variantes rares deux fois et demie plus fréquentes', 'mutation'], ['Quatre saisons', 'Toutes tes plantes sont toujours de saison', 'soleil'],
  // cartes rares : elles changent la façon de jouer
  ['Cœur en floraison', 'La floraison se remplit deux fois plus vite et dure 25 s', 'luciole'], ['Monoculture', 'Chaque voisine de la même espèce : +20 %. Mais le mélange ne rapporte plus rien', 'engrais'],
  ['Jardin clairsemé', 'Chaque cuve vide à côté d’une plante : +25 %', 'arrache'], ['Loterie', 'Une récolte sur vingt-cinq vaut quinze fois plus. Les autres valent 20 % de moins', 'eclair'],
  ['Grand circuit', 'Les circuits de 7 plantes ou plus valent moitié plus', 'bobine'], ['Contrebande', 'Les graines coûtent moitié moins cher, mais les améliorations moitié plus', 'cadeau'],
];

const WEATHER = {
  petales: { name: 'Pluie de pétales', info: 'tout pousse 50 % plus vite', time: 70, col: '#ffb0dc' },
  orage: { name: 'Orage', info: 'la foudre fait mûrir des plantes', time: 75, col: '#ffe04d' },
  brume: { name: 'Brume', info: 'moitié moins de lumière, mais les naissances vont deux fois plus vite', time: 80, col: '#b9d6e0' },
  lune: { name: 'Pleine lune', info: 'les éléments comptent double', time: 80, col: '#dbe6ff' },
  essaim: { name: 'Nuée de lucioles', info: 'attrape-les', time: 40, col: '#ffd23f' },
};

// r : rang du premier prix dans l'échelle des graines, d : rangs gagnés à chaque niveau (voir priceAt) ; costs : prix en unités d'origine, remis à l'échelle par ladderAt.
const UPGRADES = {
  terrasse: { name: 'Terrasse', info: 'Agrandit la serre', costs: [200, 3e3, 5e4], max: 3 },
  etage: { name: 'Étage inférieur', info: 'D’abord le 1er étage (pousse +15 %), puis la boutique au rez-de-chaussée (valeur +20 %). Chacun a ses drones', costs: [1.4e4, 6e4], max: 2 },
  drone: { name: 'Drone', info: 'Récolte tout seul, mais ne garde que la moitié de la valeur', r: 6.5, d: 1.9, max: 5 },
  bobine: { name: 'Bobine', info: 'Circuits plus longs d’une plante, main plus chaude et lucioles plus fréquentes', r: 1.3, d: 1.3, max: 12 },
  engrais: { name: 'Engrais quantique', info: 'Récoltes +12 %, et mélanger les espèces rapporte plus', r: .8, d: 1.4 },
  nutri: { name: 'Nutriments', info: 'Pousse +7 %, et la lumière agit plus fort', r: 1.2, d: 1.45 },
  reflet: { name: 'Réflecteurs', info: 'Effet de la lumière +10 %', r: 1, d: .5 },
  prisme: { name: 'Prisme', info: 'Bonus de mélange +2 pts', r: 1, d: .5, max: 12 },
  main: { name: 'Main chaude', info: 'Toucher une pousse : +0,5 s', r: 1, d: .5, max: 15 },
  combo: { name: 'Pilote de combos', info: 'Les drones récoltent en circuit, une plante de plus par niveau', r: 1, d: .5, max: 10 },
  rotor: { name: 'Pilotage', info: 'Drones plus rapides, circuits plus longs, et plus d’heures hors ligne', r: 7, d: .85, max: 10 },
  luciole: { name: 'Appât à lucioles', info: 'Lucioles dorées plus fréquentes', r: 1, d: .5, max: 5 },
  batterie: { name: 'Batteries', info: '+2 h de récolte hors ligne', r: 1, d: .5, max: 5 },
  // Machines : trois niveaux chacune, visibles dans la serre (js/machines.js)
  arros: { name: 'Arroseurs', info: 'Toutes les 12 s, ils arrosent une rangée : sa pousse avance d’un coup de 4 s par niveau', costs: [150, 2e3, 2e4], max: 3 },
  ruche: { name: 'Ruche', info: 'Les abeilles rapportent des éléments et accélèrent les naissances de 20 % par niveau', costs: [400, 5e3, 4e4], max: 3 },
  brume: { name: 'Jungle', info: 'Fougères et brumisateurs : pousse +10 % et bonus de mélange +3 pts par niveau', costs: [1e3, 1e4, 8e4], max: 3 },
  foudre: { name: 'Condensateur', info: 'Tes circuits le chargent. Plein, un bouton éclair fait mûrir toute la serre d’un coup', costs: [5e3, 3e4, 2e5], max: 3 },
};
const MACH = ['arros', 'ruche', 'brume', 'foudre'];

// L'Atelier est rangé par thème.
const SHELVES = [['Serre', ['engrais', 'nutri', 'bobine', 'terrasse', 'etage'], 'terrasse'], ['Machines', MACH, 'ruche'], ['Drones', ['drone', 'rotor'], 'drone']];

// Sept améliorations en boutique. Les autres sont comprises dedans : [amélioration mère, niveaux gagnés par niveau de la mère].
const MERGED = { prisme: ['engrais', .5], reflet: ['nutri', .8], main: ['bobine', 1], luciole: ['bobine', .4], combo: ['rotor', 1], batterie: ['rotor', .5] };
const SHOP = Object.keys(UPGRADES).filter(k => !MERGED[k]);
// Niveau de l'amélioration en boutique qui donne le niveau n de k.
const needLvl = (k, n) => MERGED[k] ? [MERGED[k][0], Math.ceil(n / MERGED[k][1] - 1e-9)] : [k, n];
// Mutations d'une amélioration et de celles qu'elle contient, dans l'ordre où elles arrivent.
const techsOf = k => [k, ...Object.keys(MERGED).filter(m => MERGED[m][0] === k)].filter(m => TECH[m]).map(m => ({ k: m, at: needLvl(m, TECH[m][0])[1], name: TECH[m][1], info: TECH[m][2] })).sort((a, b) => a.at - b.at);
// Ville (0 pour la première) où chaque mécanique apparaît.
const GATE = { motif: 1, saison: 1, besoin: 1, meteo: 2, glitch: 2, client: 2 };
const NEWS = { 1: ['Le Labo : assemble trois éléments pour créer plantes, modules, potions et décors', 'Les saisons : une plante de saison pousse plus vite et vaut plus', 'Les plantes exigeantes : certaines veulent des conditions précises, et rapportent plus', 'Les combinaisons : des formes de plantes qui donnent un bonus'], 2: ['La météo : pluie de pétales, orage, brume…', 'Les glitchs : touche une plante qui grésille pour la soigner', 'Les clients de la boutique, au rez-de-chaussée'] };

/* ---------- Le Labo : éléments et recettes ---------- */
// Huit éléments de base, un par famille de plantes, puis quatre rares, lâchés par les espèces créées selon leur génération.
const ELEMS = [
  ['Lumière', '#ffe45a'], ['Sève', '#6dff8a'], ['Spore', '#ff8fd8'], ['Épine', '#c8a06a'], ['Givre', '#a8e8ff'], ['Braise', '#ff7a3a'], ['Foudre', '#6a9cff'], ['Écho', '#c08aff'],
  ['Nectar', '#ffb84a'], ['Prisme', '#7affea'], ['Nova', '#ff4a7a'], ['Zéro', '#ffffff'],
];
const EL0 = { 0: 0, 24: 1, 1: 2, 25: 4, 14: 1, 2: 2, 26: 0, 15: 7, 3: 6, 27: 5, 16: 5, 28: 0, 4: 7, 29: 6, 17: 3, 5: 0, 30: 3, 31: 4, 32: 5, 33: 1, 34: 4, 35: 7, 36: 6, 37: 5, 38: 3, 39: 3, 40: 7, 41: 6, 42: 2, 43: 1 };
const elemOf = k => PLANTS[k].from ? elemOf(PLANTS[k].from[k % 2]) : EL0[k] ?? 0, rareOf = k => PLANTS[k].from ? 7 + genOf(k) : -1; // une espèce créée tient d'un de ses parents
const doseOf = e => e > 7 ? 1 : 3; // unités par emplacement
// e : les trois éléments, le premier est toujours montré. Une potion se refabrique ; le reste est acquis pour toujours.
const RECIPES = [
  { id: 'pousse', type: 'potion', e: [1, 1, 0], name: 'Élixir de pousse', info: 'Verse-le sur une plante : toute sa rangée mûrit d’un coup', col: '#6dff8a' },
  { id: 'naissance', type: 'potion', e: [2, 2, 0], name: 'Philtre de naissance', info: 'Touche une plante : elle se croise avec une voisine, même si les conditions manquent', col: '#ff8fd8' },
  { id: 'or', type: 'potion', e: [5, 0, 0], name: 'Potion d’or', info: 'La prochaine récolte de la plante vaut dix fois plus', col: '#ffd23f' },
  { id: 'arc', type: 'potion', e: [7, 4, 0], name: 'Potion arc-en-ciel', info: 'La plante devient holographique : sa récolte vaut huit fois plus', col: '#7ff0ff' },
  { id: 'miel', type: 'module', e: [2, 1, 2], m: 'ruche', name: 'Miel doré', info: 'Les abeilles rapportent deux éléments à la fois, dont parfois un rare' },
  { id: 'averse', type: 'module', e: [4, 1, 1], m: 'arros', name: 'Grande averse', info: 'Les arroseurs arrosent deux rangées à la fois' },
  { id: 'surcharge', type: 'module', e: [6, 5, 0], m: 'foudre', name: 'Surcharge', info: 'La décharge du condensateur lance aussi une floraison' },
  { id: 'tropiques', type: 'module', e: [5, 2, 4], m: 'brume', name: 'Cœur tropical', info: 'Avec la jungle, toute la serre vaut 25 % de plus' },
  { id: 'orage', type: 'plante', e: [6, 6, 1] }, { id: 'horloge', type: 'plante', e: [7, 4, 1] }, { id: 'miroir', type: 'plante', e: [7, 7, 0] }, { id: 'aimant', type: 'plante', e: [3, 6, 7] },
  { id: 'alambic', type: 'plante', e: [8, 2, 1] }, { id: 'gel', type: 'plante', e: [9, 4, 4] }, { id: 'braisier', type: 'plante', e: [10, 5, 5] }, { id: 'soleil', type: 'plante', e: [11, 0, 0] },
  { id: 'fontaine', type: 'decor', e: [4, 0, 6], name: 'Fontaine de néon', info: 'Posée devant la serre : la lumière agit 15 % plus fort', col: '#7ff0ff' },
  { id: 'autel', type: 'decor', e: [3, 2, 7], name: 'Alambic géant', info: 'Posé devant la serre : les circuits lâchent 30 % d’éléments en plus', col: '#c08aff' },
];
RECIPES.forEach(q => { if (q.type === 'plante') { q.k = PLANTS.findIndex(P => P.lab === q.id); Object.assign(q, { name: PLANTS[q.k].name, info: PLANTS[q.k].info, col: PLANTS[q.k].col }); } else q.col = q.col || '#ffd23f'; });
const elSum = s => s.el.reduce((a, b) => a + b, 0), labOpen = s => s.district > 0, made = (s, id) => s.rec.includes(id), POTS = RECIPES.filter(q => q.type === 'potion');

const LAB = {
  seve: { name: 'Sève ancestrale', info: 'Récoltes +35 %' },
  racine: { name: 'Racines vives', info: 'Pousse +15 %' },
  halo: { name: 'Halo mutant', info: 'Effet de la lumière +12 %' },
  mutation: { name: 'Mutation', info: '+1 % de chance de récolte x8', max: 8 },
  memoire: { name: 'Mémoire de vol', info: 'Un drone dès le départ', max: 3, from: 8 },
  eclair: { name: 'Départ éclair', info: 'Commence avec cinq fois plus de lumens', max: 6 },
};

// sky : haut, milieu, horizon et rue ; bld : tours lointaines -> proches ; neon : enseignes ; win : fenêtres
// kind : décor de fond (plage, parc, neige ; nuit : enseignes serrées). dens : quantité de tours. pave, road : couleurs du sol en bas.
const DISTRICTS = [
  { id: 'neo', name: 'Néo-Shinjuku', sky: ['#0a0720', '#2a1450', '#ff3d8b'], bld: ['#33265f', '#1d1a40', '#100f26'], neon: ['#ff2e7e', '#23e5ff', '#ffb02e', '#ff4438', '#b45cff'], win: ['#ffd49a', '#ffe9c4', '#8fe9ff'] },
  { id: 'umi', kind: 'plage', dens: .45, name: 'Baie d’Umi', sky: ['#04102a', '#164672', '#ff9a6a'], bld: ['#2c4c6c', '#1b3249', '#0d1c2c'], neon: ['#ffb36a', '#5fe0ff', '#ff7a8a', '#fff0c0', '#7dffd0'], win: ['#ffdca0', '#ffe9c4', '#a8e8ff'], pave: ['#7a5a40', '#9a7654'], road: ['#c0a078', '#d8bc90'] },
  { id: 'canal', name: 'Canal d’Akane', sky: ['#14040c', '#51101f', '#ff6a2d'], bld: ['#5c1f30', '#34121f', '#1b0a13'], neon: ['#ff3b30', '#ffb02e', '#ff5fa2', '#ffe9c4', '#3df5d0'], win: ['#ffc37a', '#ffdfae', '#ff8f7a'] },
  { id: 'parc', kind: 'parc', dens: .35, name: 'Parc Hoshi', sky: ['#050a18', '#17324a', '#7fd6a0'], bld: ['#24444c', '#173230', '#0b1c1a'], neon: ['#ffe08a', '#8dffb0', '#ffb46a', '#ff9ad0', '#9fe8ff'], win: ['#ffe9b8', '#ffd48a', '#c4ffe0'], pave: ['#5a5a48', '#74725a'], road: ['#1f4a34', '#2f6a44'] },
  { id: 'halles', name: 'Halles de Midori', sky: ['#020f14', '#073b42', '#4dff9d'], bld: ['#12474c', '#0a2b30', '#05171b'], neon: ['#3dff9a', '#d7ff3d', '#23e5ff', '#ff4fa0', '#ffffff'], win: ['#d9ffb0', '#8effd8', '#ffe39a'] },
  { id: 'kabuki', kind: 'nuit', dens: 1.15, signs: .25, name: 'Nuits de Kabuki', sky: ['#12021a', '#4a0a4a', '#ff2a7a'], bld: ['#4a1a4a', '#2c1030', '#16081a'], neon: ['#ff2a6a', '#ffd23f', '#ff5adf', '#3df5ff', '#ff7a2a'], win: ['#ffd49a', '#ff9ac0', '#ffe9c4'] },
  { id: 'port', name: 'Port d’Aoi', sky: ['#030a26', '#10307e', '#35c8ff'], bld: ['#1c3d8c', '#122457', '#0a1230'], neon: ['#2fd4ff', '#5a7dff', '#ffffff', '#ff4f8b', '#ffd23f'], win: ['#c4ecff', '#ffe9b8', '#8fb4ff'] },
  { id: 'yuki', kind: 'neige', dens: .4, name: 'Onsen de Yuki', sky: ['#060c20', '#27406f', '#b8d4ff'], bld: ['#3d4e70', '#283552', '#151d32'], neon: ['#ffb45a', '#ffe0a0', '#ff8a5a', '#9fd0ff', '#ffffff'], win: ['#ffcf8a', '#ffe0a8', '#ffb870'], pave: ['#8fa4c0', '#c4d4e8'], road: ['#a8bcd8', '#d4e2f2'] },
  { id: 'colline', name: 'Colline Sakura', sky: ['#1a0a26', '#5a2260', '#ff9fc4'], bld: ['#66306c', '#3b1c46', '#200e28'], neon: ['#ff8fc0', '#ffffff', '#c98cff', '#ff4a70', '#7fe9ff'], win: ['#ffd3e6', '#ffe9c4', '#e0b8ff'] },
  { id: 'akiba', kind: 'nuit', dens: .95, signs: .4, name: 'Akiba Électrique', sky: ['#03081c', '#1a1a6a', '#4dffe0'], bld: ['#26307a', '#161c4c', '#0a0e28'], neon: ['#3df5ff', '#ff3fd0', '#a0ff3d', '#ffe04d', '#6a7aff'], win: ['#c4f4ff', '#ffc4f0', '#e8ffc4'] },
  { id: 'zero', name: 'Tokyo Zéro', sky: ['#050506', '#26262e', '#ffcf5a'], bld: ['#3c3c48', '#22222a', '#101014'], neon: ['#ffd23f', '#ffffff', '#ff3b30', '#23e5ff', '#ff8a2e'], win: ['#fff3cf', '#ffe08a', '#ffffff'] },
];

// Chaque ville offre un avantage, actif tant qu'on y est : [nom, effet, icône].
const PERKS = {
  neo: ['Néons vifs', 'Les circuits de 5 plantes ou plus valent 25 % de plus', 'bobine'],
  umi: ['Marée', 'Toutes les 45 s, une vague fait bondir les deux rangées du bas', 'pollen'],
  canal: ['Lanternes', 'La lumière des plantes agit 30 % plus fort', 'ampoule'],
  parc: ['Abeilles', 'Les naissances vont deux fois plus vite', 'fleur'],
  halles: ['Grand marché', 'Toutes les graines coûtent 30 % de moins', 'cadeau'],
  kabuki: ['Nuit de fête', 'La jauge de floraison se remplit deux fois plus vite', 'soleil'],
  port: ['Cargos', 'Toutes les 2 min 30, un cargo t’apporte 45 s de revenus', 'capsule'],
  yuki: ['Source chaude', 'Loin des bords de la serre, tout pousse 50 % plus vite', 'flocon'],
  colline: ['Pluie de pétales', 'Les variantes rares sont deux fois plus fréquentes', 'feuille'],
  akiba: ['Surtension', 'Les drones volent deux fois plus vite', 'drone'],
  zero: ['Cœur de la ville', 'Chaque espèce différente dans la serre ajoute 4 % à toutes les récoltes', 'mutation'],
};
const perk = (s, id) => DISTRICTS[s.district % DISTRICTS.length].id === id, perkOf = s => PERKS[DISTRICTS[s.district % DISTRICTS.length].id];

// Tutoriel : une carte à la fois, jusqu'à ce que chaque mécanique ait été vue. on : l'étape a un sens maintenant ; ok : elle est faite.
// ev : validée par un geste (tuto(id) dans main.js) ; lu : simple information, validée par « Compris » ; vite : passe devant tant qu'elle est d'actualité ;
// el : élément à faire briller ; r : récompense en lumens, avant mise à l'échelle.
const planted = (s, k) => s.floors.some(g => g.some(p => p && p.k === k));
const TUTO = [
  { id: 'planter', core: 1, t: 'Planter', d: 'Choisis la lumiherbe, puis touche une cuve vide de la serre', el: '.seed:not([hidden])', ok: s => s.floors.some(g => g.some(Boolean)) },
  { id: 'recolter', core: 1, t: 'Récolter', d: 'Un trait blanc sous la plante : elle est mûre. Touche-la. Fais-le 5 fois', ok: s => s.harv >= 5, r: 20 },
  { id: 'pousse', core: 1, t: 'Main chaude', d: 'Touche une plante qui pousse encore : elle grandit plus vite', ev: 1, on: s => s.harv >= 2 },
  { id: 'circuit', core: 1, t: 'Circuit', d: 'Glisse le doigt d’une plante mûre à ses voisines, puis lâche. Relies-en 3', ok: s => s.best >= 3, on: s => s.harv >= 5, r: 40 },
  { id: 'atelier', core: 1, t: 'Atelier', d: 'Dépense tes lumens dans une amélioration', el: '.menu[data-tab=atelier]', ok: s => Object.values(s.up).some(n => n > 0) || s.district > 0, on: s => s.harv >= 8, r: 60 },
  { id: 'lumiere', t: 'Lumière', d: 'Les plantes s’éclairent entre elles, et la lumière accélère la pousse. Colle deux lumiherbes à un champi-néon', ok: s => s.district > 0 || s.grid.filter((p, i) => p && p.k === 0 && lightAt(s, i) >= .3).length >= 2, on: s => s.seen > 2, r: 100 },
  { id: 'melange', core: 1, t: 'Mélange', d: 'Chaque espèce différente à côté d’une plante augmente sa valeur. Cultive 3 espèces', ok: s => species(s) >= 3, on: s => s.seen > 2, r: 200 },
  { id: 'naissance', core: 1, long: 1, t: 'Croisement', d: 'Deux espèces côte à côte peuvent en créer une troisième. Les cuves vertes te montrent où les poser', el: '#aim', ok: s => s.found.length > 0, on: s => s.seen > 2 && s.harv > 15, r: 300 },
  { id: 'herbier', t: 'Herbier', d: 'Toutes les recettes sont ici. Ouvre une fiche et choisis « Suivre cette espèce »', el: '.menu[data-tab=herbier]', ev: 1, on: s => s.found.length > 0 },
  { id: 'motif', long: 1, t: 'Combinaisons', d: 'Certaines formes donnent un bonus. Essaie quatre plantes identiques en ligne', ok: s => s.pats.length > 0, on: s => has(s, 'motif') && s.harv > 25 && lvl(s, 'terrasse') > 0, r: 400 },
  { id: 'carnet', t: 'Carnet', d: 'Ouvre l’Herbier, puis l’onglet Carnet : il garde tes combinaisons et donne un indice pour chacune des autres', el: '.menu[data-tab=herbier]', ev: 1, on: s => s.pats.length > 0 },
  { id: 'besoin', t: 'Plantes exigeantes', d: 'Certaines plantes ne poussent que dans de bonnes conditions. Choisis le bambou-pixel : les cuves où il se plairait s’allument en vert. Plantes-en deux côte à côte', ok: s => s.floors.some((g, f) => g.some((p, i) => p && NEEDS[p.k] && p.g > .1 && onFloor(s, f, () => growOk(s, i)))), on: s => has(s, 'besoin') && s.seen > 4, r: 300 },
  { id: 'terrasse', core: 1, long: 1, t: 'Terrasse', d: 'Agrandis la serre avec la Terrasse, dans l’Atelier', el: '.menu[data-tab=atelier]', ok: s => lvl(s, 'terrasse') > 0 || s.district > 0, on: s => s.seen > 3, r: 200 },
  { id: 'saison', t: 'Saisons', d: 'La saison change toutes les 4 minutes. Une plante de saison pousse plus vite et vaut plus ; elle porte une pastille dans la liste', el: '#sea', lu: 1, on: s => has(s, 'saison') && s.harv > 40 },
  { id: 'maitrise', long: 1, t: 'Maîtrise', d: 'Récolte souvent la même espèce : elle passe bronze, argent puis or, et rapporte plus, pour toujours', ok: s => PLANTS.some((_, k) => mastery(s, k) > 0), on: s => s.harv > 20, r: 300 },
  { id: 'souvenir', t: 'Plante de la ville', d: 'Chaque ville a une espèce qui ne naît que chez elle. Pars sans elle, et elle ne reviendra qu’à sa saison. Cherche « Plantes des villes » dans l’Herbier', lu: 1, on: s => s.found.length > 0 && s.district > 0 },
  { id: 'secret', t: 'Naissances secrètes', d: 'Miroir, coin, glitch, plantes qu’on laisse mûrir… certaines espèces ont des exigences étranges, ou ne donnent qu’une énigme. Leurs fiches sont dans l’Herbier', lu: 1, on: s => s.found.length > 4 && s.district > 0 },
  { id: 'code', t: 'Sauvegarde', d: 'Ta partie s’enregistre seule sur ce téléphone. Dans les Paramètres, crée un code pour la mettre à l’abri', el: '#bSet', ev: 1, on: s => s.harv > 90 },
  { id: 'fievre', long: 1, t: 'Floraison', d: 'Chaque circuit remplit la jauge sous tes lumens. Pleine, elle déclenche la floraison : tout pousse trois fois plus vite', el: '#fev', ok: s => s.fevN > 0, on: s => s.best >= 3 && s.harv > 30, r: 300 },
  { id: 'replanter', t: 'Replanter', d: 'Ce bouton remet d’un coup tes plantes là où elles étaient, ou remplit les cuves vides avec la graine choisie', el: '#bPlan', ev: 1, on: () => !document.getElementById('bPlan').hidden },
  { id: 'pollen', t: 'Croiser', d: 'Avec Croiser, touche une plante : tu sauras ce qui manque pour un croisement, ou tu le forceras avec des éléments', el: '[data-tool=croix]', ev: 1, on: s => s.found.length > 1 && elSum(s) >= 12 },
  { id: 'elem', t: 'Éléments', d: 'Tes circuits font tomber des éléments, différents selon les plantes. Garde-les : ils serviront au Labo dès la deuxième ville', el: '#pol', on: s => elSum(s) >= 2 },
  { id: 'labo2', t: 'Le Labo est ouvert', d: 'Pose trois éléments dans la machine et regarde ce qui en sort : plantes, modules, potions, décors', el: '.menu[data-tab=chimie]', on: s => labOpen(s) },
  { id: 'detail', t: 'D’où vient la valeur', d: 'Appui long sur une plante (clic droit sur ordinateur) : tu vois tout ce qui la fait valoir plus', ev: 1, on: s => s.harv > 40 },
  { id: 'rdc', t: 'La boutique de lumière', d: 'Des habitants viennent chercher des guirlandes au rez-de-chaussée', on: () => false },
  { id: 'arracher', t: 'Arracher', d: 'Avec Arracher, tu libères une cuve et récupères la moitié du prix payé', el: '[data-tool=arrache]', ev: 1, on: s => s.seen > 4 },
  { id: 'glitch', t: 'Glitch', d: 'Une plante grésille : elle est bloquée et contamine ses voisines identiques. Touche-la pour la soigner', ev: 1, vite: 1, on: s => s.grid.some(p => p && p.v) },
  { id: 'luciole', t: 'Luciole dorée', d: 'Attrape-la avant qu’elle ne s’envole', ev: 1, vite: 1, on: () => !!R.fly },
  { id: 'meteo', t: 'Météo', d: 'La météo change tout pendant une minute, et certaines espèces ne naissent que sous elle. Son nom s’affiche en haut à gauche', el: '#wx', lu: 1, vite: 1, on: s => !!s.wx },
  { id: 'quete', core: 1, long: 1, t: 'Quêtes', d: 'Des demandes arrivent de temps en temps. Réussis-en une', ok: s => s.ordN > 0, on: s => !!s.ord, r: 500 },
  { id: 'capsule', t: 'Capsules', d: 'Tu as gagné une capsule. Ouvre-la ici, et regarde le défi du jour', el: '#bGift', ev: 1, vite: 1, on: s => s.caps > 0 },
  { id: 'variante', long: 1, t: 'Variantes', d: 'Une plante peut repousser dorée, holographique ou noire et valoir jusqu’à 25 fois plus. Les longs circuits aident', ok: s => varCount(s) > 0, on: s => s.harv > 120 },
  { id: 'drone', long: 1, t: 'Drone', d: 'Un drone récolte à ta place, mais garde la moitié de la valeur. C’est cher : économise', el: '.menu[data-tab=atelier]', ok: s => droneCount(s) > 0, on: s => s.seen > 7 },
  { id: 'pause', t: 'Pause des drones', d: 'Ce bouton arrête les drones, pratique pour garder tes plantes mûres et faire un long circuit', el: '#bPause', ev: 1, on: s => droneCount(s) > 0 },
  { id: 'ville', core: 1, long: 1, t: 'Rallumer la ville', d: 'La jauge tout en haut montre la lumière de la ville. Un cadeau tombe tous les 5 %, et à 100 % tu pars pour la ville suivante', el: '#lum', ok: s => lit(s) >= 1 || s.district > 0, on: s => s.seen > 6 },
  { id: 'etage', long: 1, t: 'Étages', d: 'Achète l’étage inférieur : une deuxième serre, sous la première', el: '.menu[data-tab=atelier]', ok: s => floorCount(s) > 1, on: s => s.run > rawUp(UPGRADES.etage, 0) * priceK(s) * .1 },
  { id: 'ascenseur', t: 'Ascenseur', d: 'Change d’étage avec ces boutons. Tous les étages produisent en même temps', el: '#floors', ev: 1, on: s => floorCount(s) > 1 },
  { id: 'client', t: 'Clients', d: 'Un client attend au rez-de-chaussée. Relie toutes les plantes de sa guirlande dans un même circuit, dans l’ordre que tu veux', el: '#floors', ok: s => s.served > 0, on: s => floorCount(s) > 2, r: 0 },
  { id: 'train', t: 'Le train de nuit', d: 'La ville est rallumée. Le billet est tout en haut de l’Atelier : pars pour la suivante quand tu veux', el: '.menu[data-tab=atelier]', ok: s => s.district > 0, on: s => lit(s) >= 1 },
  { id: 'talent', t: 'Ta carte', d: 'Choisis ta carte pour cette ville : elle est dans le Carnet, à côté de l’Herbier', el: '.menu[data-tab=herbier]', ok: s => s.tal >= 0, vite: 1, on: s => s.talP.length > 0 },
  { id: 'avantage', t: 'Avantage de la ville', d: s => `${perkOf(s)[0]}. ${perkOf(s)[1]}`, on: s => s.harv > 60 },
  { id: 'machine', t: 'Machines', d: 'L’Atelier a un rayon Machines : arroseurs, ruche, jungle… Tu les verras travailler dans la serre', on: s => s.seen > 5 },
  { id: 'eclairs', t: 'Condensateur', d: 'Fais des circuits pour le charger. Quand le bouton éclair brille, touche-le : toute la serre mûrit', on: s => lvl(s, 'foudre') > 0 },
  { id: 'labo', t: 'Pour toujours', d: 'Dépense tes graines mutantes en bas de l’Atelier, rayon « Pour toujours » : ces bonus ne se perdent jamais', el: '.menu[data-tab=atelier]', ok: s => Object.values(s.lab).some(n => n > 0), on: s => s.mut > 0 && s.district > 0 },
];
// Étape à montrer, ou null. Celles déjà réussies sont cochées au passage et rendues dans won.
// core : les dix étapes du tutoriel. Les autres s'affichent une fois, en une phrase, quand la mécanique se présente (hintStep).
const CORE = TUTO.filter(e => e.core), coreDone = s => CORE.filter(e => s.tut.includes(e.id)).length;
function tutoStep(s, skip = {}) { // skip : étapes montrées trop longtemps, elles laissent la place
  const won = []; for (const e of CORE) if (e.ok && !s.tut.includes(e.id) && e.ok(s)) { s.tut.push(e.id); won.push(e); }
  const l = CORE.filter(e => !s.tut.includes(e.id) && (!e.on || e.on(s))); return { now: l.find(e => !e.long && !skip[e.id]) || l[0] || null, won };
}
function hintStep(s, fast) { // fast : seulement ce qui presse (glitch, luciole, météo…)
  for (const e of TUTO) { if (e.core || s.tut.includes(e.id) || fast && !e.vite || e.on && !e.on(s)) continue; s.tut.push(e.id); if (e.ok && e.ok(s)) continue; return { t: e.t, d: typeof e.d === 'function' ? e.d(s) : e.d, el: e.el }; }
  return null;
}

tunePlants();
