# Tout droit

Jeu solo de minage incrémental. **Prototype du 30/12/2026, à valider par le PO.** Rien n'est construit sur le site.

À essayer : https://claude.ai/artifact/HcsBWW43XGDd7WhSuLzR7X (page privée du PO).

## Demande
Le PO veut le plaisir de miner de Minecraft dans un jeu incrémental. Il connaît Oreloop : progression appréciée, graphismes et sons pas assez satisfaisants. La priorité est donc la sensation de chaque coup. Nos propres images, sons et noms.

## Avis du PO (30/12/2026)
Le ressenti est « super », il adore les petits sons, le système de lampe est « top » : ne pas y toucher. Demandes : un arbre moins linéaire, avec de nouveaux arbres qui se découvrent ; un jeu infini, très rejouable, avec la meilleure boucle à lui proposer.

Deuxième avis, le même jour : il refuse que tout reparte à chaque montagne. Il veut « toujours plus », puis un seul reset, au plafond, avec des bonus permanents pour avancer plus vite, et pouvoir toujours ajouter des paliers et des améliorations.

## L'idée (nom et univers proposés)
Le Randonneur refuse les détours : il traverse les montagnes tout droit. On reste appuyé, il creuse.

1. **La sortie** : la lampe dure environ 15 secondes au départ. On casse des blocs, la galerie avance.
2. **Le bivouac** : la carte des améliorations.
3. **La montagne percée** : on choisit la suivante parmi trois, et on continue avec tout ce qu'on a.

## Toujours plus
- **Une seule route**, sans remise à zéro : tous les douze mètres, une nouvelle roche, une nouvelle gemme, une pioche plus forte. Dix-huit paliers dessinés (trois montagnes), puis le jeu en fabrique sans fin, avec des gemmes de randonneur (chaussettite, ampoulite…).
- **Les maximums montent** à chaque montagne percée, et une amélioration par carte n'a pas de maximum : il reste toujours quelque chose à acheter.
- **Le sentier** part de la pioche dans quatre directions. Deux embranchements obligent à choisir (« ou »).
- **Six cartes cachées** : terrier (marmottes), poudrière (dynamite), grotte qui chante (gemmes), forge (feu, deuxième montagne), atelier (une foreuse qui creuse seule, troisième montagne), gardées par une porte dans la roche ; le ciel, après deux montagnes. Les cinq premières se paient en edelweiss.
- **Les montagnes** : dix caractères (creuse, minée, brûlante, sombre, immense…), nom inventé. Les plus dures rapportent plus d'edelweiss.

## Le plafond et le seul reset : le tour de la Terre
À partir de la troisième montagne, la roche durcit plus vite qu'on ne progresse : c'est le plafond. « À force d'aller tout droit, on revient au départ. »

- On le décide soi-même, sur la carte du ciel. Le jeu le propose après trois sorties sans gagner un mètre.
- Il donne des **étoiles**, plus on est allé loin plus il y en a, et double la force et les cailloux.
- Les étoiles achètent les bonus permanents du ciel : pioche de départ, niveaux du sentier gardés, cailloux de départ, lampe, comète, edelweiss, force sans maximum.

| On rend | On garde |
|---|---|
| Les mètres, la pioche, le sentier, les cailloux, les gemmes | Les étoiles et le ciel, les cartes trouvées et leurs améliorations, les edelweiss, les maximums atteints |

Jamais bloqué : une sortie sans gagner un mètre donne x 1,3 en force jusqu'au palier suivant (« Têtu »).

## Ajouter du contenu
Tout est en listes dans `regles.js` : un palier = une ligne à la fin de `PALIERS` ; une amélioration = une ligne dans `NOEUDS` ; une carte = une ligne dans `ARBRES`. Rien d'autre à changer pour un palier. Ensuite, relancer la simulation et ajuster `DURETE`.

Au premier écran : un mur, un compteur, « Reste appuyé pour creuser ». Les onglets n'apparaissent qu'au premier arbre trouvé.

Boucles écartées : tout remettre à zéro à chaque sortie (Oreloop) ; repartir à chaque montagne (refusé par le PO). Les joueurs de Keep on Mining, un jeu proche, reprochent surtout une fin courte et répétitive, et une partie d'entre eux demande un système de renaissance (https://vaporlens.app/app/3769130/keep_on_mining).

## Ce qui fait la sensation
- Un coup : élan, contact, court arrêt de l'image, fissures qui partent du point touché, éclats de la couleur de la roche, léger recul.
- Le bloc casse : morceaux en volume qui tombent et restent au sol, poussière, son plus grave, gemmes qui filent au compteur.
- Chaque roche a sa matière et son timbre, avec six variantes de coup pour éviter la répétition.
- Une pioche par palier : un bloc, puis une ligne, une croix, 3 x 3, 5 x 5, jusqu'à 9 x 9 sur quatre rangs.

## Rythme simulé
`node docs/design/tout-droit/simuler.mjs [parties] [tours]` joue des parties entières. Avec un robot, donc à rallonger pour une personne :

| | Durée jusqu'au plafond | Distance |
|---|---|---|
| Premier tour | 1 h 40 à 2 h (première montagne : 14 à 15 minutes) | environ 285 m |
| Tours suivants | 40 minutes à 1 h 30 | 340 à 540 m au bout de huit tours |

Les montagnes déjà connues se traversent ensuite en une ou deux sorties.

## Fichiers (`maquette/`)
| Fichier | Contenu |
|---|---|
| `regles.js` | paliers, cartes, améliorations, caractères des montagnes, tour de la Terre : tout est en listes |
| `partie.js` | la partie, sans affichage |
| `robot.js` | joue seul (simulation et bouton « Voir plus loin ») |
| `moteur.js`, `nuanceurs.js` | moteur 3D WebGL2 maison, sans bibliothèque |
| `scene.js` | blocs, gemmes, pioches, marmottes, foreuse, galerie |
| `sons.js` | bruitages et musique fabriqués par le code |
| `jeu.js`, `jeu.css`, `icones.js`, `index.html` | écrans, carte, sauvegarde |

Polices libres, copiées dans `polices/` (Dela Gothic One et Geologica, licence OFL). `index.html?essai` donne `window.__jeu` pour les tests.

## Vérifié
- Parties jouées par la vraie page, en 390 x 664 et en 1280 x 760, sans erreur : première montagne depuis zéro, puis deuxième et troisième, puis un tour de la Terre suivi de quatre montagnes. Les portes s'ouvrent, la sauvegarde suit.
- Les parties des deux versions précédentes gardent leur avancée ; ce que l'ancien reset avait repris est rendu.
- Un robot qui achète au hasard et ne vise jamais arrive aussi à la quatrième montagne.
- Écrans à 390 x 664, 844 x 390 et 1280 x 760.
- Niveau des sons mesuré, foreuse comprise : pas de saturation.

## Pas vérifié
- Les nouveaux sons (portes, fleurs, comète, feu, foreuse, tour de la Terre) n'ont pas été écoutés, seulement mesurés.
- La fluidité sur un vrai téléphone.
- Le rythme avec une vraie personne.

## À trancher par le PO
Le tour de la Terre, le nom, l'univers du Randonneur et la musique. Ensuite seulement : classement (distance, tours), compte, affiche et famille sur la page Jeux.
