# Serre Zéro

Petit jeu de ferme incrémental en pixel art néon. Tu cultives des plantes lumineuses sur le toit d'une ville éteinte ; leur lumière fait pousser les voisines et rallume les immeubles.

## Jouer

Ouvre `index.html` dans un navigateur. Il n'y a rien à installer.

- Touche une cuve vide pour planter, une plante mûre pour récolter, une jeune pousse pour l'accélérer. Tu peux aussi glisser le doigt.
- **Circuit** : glisse d'une plante mûre à ses voisines puis lâche. Plus la chaîne est longue et variée, plus elle rapporte, et elle fait tomber des éléments (12, selon les plantes).
- **Labo** (dès la 2ᵉ ville) : trois éléments assemblés donnent une plante de labo, un module de machine, une potion ou un décor (20 recettes, `RECIPES` dans `js/data.js`).
- **Nouvelles espèces** : deux plantes voisines se croisent toutes seules en 25 s quand leurs conditions sont réunies (lumière, météo, équipement, cuve vide…). Il y a 30 graines et 90 espèces à créer, sur quatre générations : à partir de la deuxième, les parents sont eux-mêmes des espèces créées. Les recettes sont dans l'herbier. L'outil Croiser dit ce qui manque, ou force la naissance avec du pollen.
- **Plantes des villes et naissances secrètes** : 11 espèces ne naissent que dans leur ville (ou plus tard, à leur saison), 19 autres demandent un placement (coin, centre, miroir, trio, cuve entre les deux…), un moment (saison, maturité) ou la résolution d'une énigme. Conditions dans `EXTRA` (`js/core.js`).
- **Étages** : deux serres de plus sous le toit, à acheter à l'Atelier : la salle des eaux au 1er (pousse +15 %) et la boutique de fleurs au rez-de-chaussée (valeur +20 %). La caméra descend le long de l'immeuble, jusqu'à la rue. Chacune a sa grille, ses drones et ses croisements, et toutes produisent en même temps.
- **Combinaisons** : huit formes de plantation à découvrir (rangée, croix, damier…), notées dans le Carnet avec un indice pour les autres. Leur effet est dans `PATTERNS`.
- **Saisons** : quatre minutes chacune ; une plante de saison pousse plus vite et vaut plus.
- **Clients** : au rez-de-chaussée, un bouquet à récolter dans un seul circuit.
- **Onze villes** : gratte-ciel, bord de mer, parc, quartiers de nuit, montagne enneigée… La jauge en haut de l'écran montre la lumière de la ville ; à 100 %, le train part pour la suivante.
- **Musique** : un morceau par ville, joué en direct par `js/music.js` (`SONGS`) : lofi, bossa, koto, valse, groove, synthwave, sonar, cloches, shamisen, chiptune et final.
- **Cartes** : une au choix parmi trois en arrivant dans chaque ville, dont au moins une rare (`TALENTS`).
- **Une seule carte** : l'écran montre un objectif à la fois (`nowGoal` dans `js/main.js`) : tutoriel (`TUTO`), croisement possible, quête ou prochaine graine. La flèche déplie le reste.
- **Mécaniques par ville** : saisons, plantes exigeantes et combinaisons arrivent à la 2e ville ; météo, glitchs et clients à la 3e (`GATE` dans `js/data.js`, `BAL.gates` pour tout ouvrir).
- **Guide** : quand un croisement est possible, les cuves à remplir s'allument et le bouton Placer plante les parents (`guide`, `followGuide`).
- **Espèce suivie** : la carte donne la marche à suivre, étape par étape (`plan` dans `js/core.js`). Les numéros des étapes sont dessinés sur les cuves ; toucher une étape prend le bon outil ; « Tout faire pour moi » applique le plan.
- **Replanter** : remet dans chaque cuve vide la dernière plante qui y poussait.
- **Fiche d'une plante** : sur ordinateur, les graines sont en barre au bas de l'écran ; un clic montre ce que la plante sert à créer (`drawFiche`), et « Me guider » suit l'espèce. Sur téléphone : appui long sur la graine.
- **Cadeaux** : un tous les 5 % de lumière (`GIFTS`, `stepGift`).
- **Floraison** : récolter remplit une jauge ; pleine, tout pousse trois fois plus vite pendant 15 s.
- **Retour** : après une absence, une plante de la serre a muté.
- **Temps de pousse** : chaque graine pousse plus lentement que la précédente (`grow0`, `growA`, `growB` dans `BAL`). Certaines sont exigeantes et ne poussent qu'à bonne lumière, bien entourées, au bord, pendant une météo… (`NEEDS`).
- **Glitch** : une plante qui grésille est bloquée et contamine ses voisines de même espèce. Touche-la pour la soigner.
- **Quêtes** : réglées sur la partie du moment (`newOrder`) : le revenu réel des 45 dernières secondes, ce qu'on peut payer et ce qui pousse déjà. Sept sortes : récolter, produire, planter, améliorer, circuits, glitchs, créer une espèce.
- **Météo** : pluie de pétales, orage, brume, pleine lune, nuée de lucioles.
- **Équipement** : sept améliorations de base (`SHOP`), chacune visible dans la serre. Certaines en regroupent deux (`MERGED`).
- **Machines** (`MACH`, règles dans `machines` de `js/core.js`, dessin dans `js/machines.js`) : arroseurs, ruche, chat mécanique, jungle, robot jardinier, condensateur. Trois niveaux chacune.
- **Avantage de ville** : un bonus par ville (`PERKS`), actif tant qu'on y est.
- **Tutoriel** : dix étapes (`core` dans `TUTO`). Les autres mécaniques s'expliquent une seule fois, quand elles se présentent (`hintStep`).
- **Barre de graines** : triée par utilité (`planSeeds`) ; les trop faibles et les trop chères sont derrière le dernier bouton.
- **Équilibre** : prix d'une graine à l'autre x3,2, puis de moins en moins (`ladder`, `ladderUp`) ; les améliorations se règlent en rangs de cette échelle (`r`, `d`, `priceAt`). `CAL=1 Q=11 node test/sim.js` calcule les objectifs des villes d'après les durées voulues. Les parties d'avant la version 4 sont converties dans `cleanState`.
- **Pilotage** : cette amélioration accélère les drones, puis les fait récolter en circuit.
- **Maîtrise** : chaque espèce passe bronze, argent puis or à force de récoltes.
- **Variantes** : une plante peut repousser dorée, holographique ou noire. Les longs circuits augmentent les chances.
- **Collection** : +0,8 % par espèce créée, paliers à 8, 18, 30, 42, 54, 66, 78 et 90, +0,5 % par variante trouvée.
- **Défi du jour et capsules** : tout se gagne en jouant, il n'y a aucun achat.
- Toutes les plantes éclairent leurs voisines, de plus en plus fort en poussant.
- Chaque espèce différente à côté augmente la valeur de la récolte.
- Clavier : `1` à `6` pour les graines, `X` pour arracher, `C` pour croiser, `P` pour mettre les drones en pause.

L'interface est pensée pour le paysage (ville plein écran, boutons en colonnes sur les côtés) et s'adapte au portrait.

## Installer sur un téléphone

Ouvre https://serre-zero.pages.dev puis « Installer l'application » ou « Ajouter à l'écran d'accueil ». L'icône et le plein écran viennent de `manifest.webmanifest` et du dossier `icons`.

## Code

| Fichier | Rôle |
| --- | --- |
| `js/data.js` | Plantes, améliorations, quartiers, objectifs : tout l'équilibrage |
| `js/core.js` | Règles du jeu, sans affichage |
| `js/sprites.js` | Pixel art dessiné par le code |
| `js/city.js` | La ville en fausse 3D fixe : plans, tours en perspective, enseignes, circulation, carpe |
| `js/render.js` | Toit, serre, lumière, particules |
| `js/machines.js` | Dessin des machines : robot, chat, ruche… |
| `js/gear.js` | Équipement visible de la serre et effets de météo |
| `js/reveal.js` | Animation de naissance d'une espèce |
| `js/film.js` | Films : la ville rallumée, puis le voyage en train vers la suivante |
| `js/audio.js` | Sons synthétiques |
| `js/music.js` | Musique lofi 8 bits générée en direct |
| `js/main.js` | Interface, gestes, sauvegarde, boucle |
| `functions/api/save.js` | Sauvegarde par code court (Cloudflare Pages + D1) |

Tous les curseurs d'équilibre sont dans `BAL`, en haut de `js/data.js`. `node test/sim.js` lance un robot joueur attentif qui mesure la durée de chaque ville ; `GESTES=.35` simule un joueur plus lent. `SEEDS=1` affiche l'heure de découverte de chaque graine. Prix : chaque graine coûte `ladder` fois la précédente, et ce facteur grandit de `ladderUp` à chaque marche. Repère : une demi-heure et dix graines pour la première ville.

## Performances

Le jeu est dessiné à un pixel de sortie par pixel du jeu, et le navigateur l'agrandit. La ville n'est recomposée qu'une image sur deux. Les niveaux sont dans `QUALITY` (`js/render.js`) ; `Gfx` (`js/main.js`) allège tout seul si les images arrivent trop lentement, et le joueur peut choisir dans les Paramètres. Le flou des boutons est en CSS (classe `flou`) ; c'est le premier effet retiré si le jeu rame.

## Sauvegarde

La partie est gardée dans le navigateur. Sur le site, le bouton Sauvegarde crée aussi un code court : la partie est alors stockée dans la base D1 `serre-zero-saves`, liée au projet Pages sous le nom `DB`. `node test/save.mjs` teste cette partie.

## En ligne

https://serre-zero.pages.dev, mis à jour à chaque envoi sur `main`.
