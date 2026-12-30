# Tout droit

Jeu solo de minage incrémental. **Prototype du 30/12/2026, à valider par le PO.** Rien n'est construit sur le site.

À essayer : https://claude.ai/artifact/HcsBWW43XGDd7WhSuLzR7X (page privée du PO).

## Demande
Le PO veut le plaisir de miner de Minecraft dans un jeu incrémental. Il connaît Oreloop : progression appréciée, graphismes et sons pas assez satisfaisants. La priorité est donc la sensation de chaque coup. Nos propres images, sons et noms.

## Avis du PO (30/12/2026)
Le ressenti est « super », il adore les petits sons, le système de lampe est « top » : ne pas y toucher. Demandes : un arbre moins linéaire, avec de nouveaux arbres qui se découvrent ; un jeu infini, très rejouable, avec la meilleure boucle à lui proposer.

## L'idée (nom et univers proposés)
Le Randonneur refuse les détours : il traverse les montagnes tout droit. On reste appuyé, il creuse.

1. **La sortie** : la lampe dure environ 15 secondes au départ. On casse des blocs, la galerie avance.
2. **Le bivouac** : la carte des améliorations.
3. **La montagne percée** : on choisit la suivante parmi trois. Sans fin.

## La boucle proposée
Dans Oreloop, la carrière repart à chaque sortie. Ici la galerie reste creusée tant qu'on est dans la montagne, et c'est la montagne entière qui change.

| À chaque nouvelle montagne | Pour toujours |
|---|---|
| Le sentier (arbre principal), la pioche, les cailloux et les gemmes repartent de zéro | Les arbres trouvés, leurs améliorations, les edelweiss |

- **Le sentier** part de la pioche dans quatre directions. Deux embranchements obligent à choisir (« ou ») : une partie ne ressemble pas à la suivante.
- **Cinq arbres cachés**, visibles seulement en points d'interrogation : terrier (marmottes), poudrière (dynamite), grotte qui chante (gemmes), ciel (aides de départ), forge (feu). Une porte dans la roche garde chacun ; le ciel s'ouvre à la première montagne percée. Ils se paient en edelweiss, une fleur cueillie dans la roche.
- **Les montagnes** : dix caractères (creuse, minée, brûlante, sombre, immense…), ordre des roches et couleurs tirés au hasard, nom inventé. Les plus dures rapportent plus d'edelweiss.
- **Sans fin** : chaque arbre finit par une amélioration sans maximum.
- **Jamais coincé** : une sortie sans gagner un mètre donne x 1,3 en force jusqu'au bout de la montagne (« Têtu »).

Au premier écran : un mur, un compteur, « Reste appuyé pour creuser ». Les onglets n'apparaissent qu'au premier arbre trouvé.

Autres boucles écartées : tout remettre à zéro à chaque sortie (on perd le plaisir de la galerie qui avance) ; une seule montagne sans fond (on refait toujours la même chose, sans nouveau départ). Les joueurs de Keep on Mining, un jeu proche, reprochent surtout une fin courte et répétitive, et une partie d'entre eux demande un système de renaissance (https://vaporlens.app/app/3769130/keep_on_mining).

## Ce qui fait la sensation
- Un coup : élan, contact, court arrêt de l'image, fissures qui partent du point touché, éclats de la couleur de la roche, léger recul.
- Le bloc casse : morceaux en volume qui tombent et restent au sol, poussière, son plus grave, gemmes qui filent au compteur.
- Chaque roche a sa matière et son timbre, avec six variantes de coup pour éviter la répétition.
- Sept pioches, qui frappent un bloc, puis une ligne, une croix, 3 x 3, jusqu'à 5 x 5 sur deux rangs.

## Rythme simulé
`node docs/design/tout-droit/simuler.mjs [parties] [montagnes]` joue des parties entières. Première montagne : 15 à 18 sorties, 11 à 13 minutes avec un robot qui vise bien ; compter plus pour une personne. Les 34 premières montagnes prennent en général 7 à 20 minutes chacune. La table `DURETE` de `regles.js` règle ce rythme : à recalculer si on ajoute un arbre.

## Fichiers (`maquette/`)
| Fichier | Contenu |
|---|---|
| `regles.js` | roches, minerais, pioches, arbres, améliorations, caractères des montagnes : tout est en listes, on ajoute une ligne |
| `partie.js` | la partie, sans affichage |
| `robot.js` | joue seul (simulation et bouton « Voir plus loin ») |
| `moteur.js`, `nuanceurs.js` | moteur 3D WebGL2 maison, sans bibliothèque |
| `scene.js` | blocs, gemmes, pioches, marmottes, galerie |
| `sons.js` | bruitages et musique fabriqués par le code |
| `jeu.js`, `jeu.css`, `icones.js`, `index.html` | écrans, carte, sauvegarde |

Polices libres, copiées dans `polices/` (Dela Gothic One et Geologica, licence OFL). `index.html?essai` donne `window.__jeu` pour les tests.

## Vérifié
- Trois montagnes jouées d'affilée par la vraie page, en 390 x 664 et en 1280 x 760, sans erreur ; quatre portes trouvées, sauvegarde relue.
- Une partie commencée sur la première version garde son avancée.
- Balayage de la carte au doigt, écrans à 390 x 664, 844 x 390 et 1280 x 760.
- Niveau des sons mesuré : la fin de partie n'est pas plus forte que le début (pointe à -6 dB contre -8 dB).

## Pas vérifié
- Les nouveaux sons (portes, fleurs, comète, feu) n'ont pas été écoutés, seulement mesurés.
- La fluidité sur un vrai téléphone.
- Le rythme avec une vraie personne, surtout après la troisième montagne.

## À trancher par le PO
La boucle, les arbres cachés, le nom, l'univers du Randonneur et la musique. Ensuite seulement : classement (montagnes percées, mètres), compte, affiche et famille sur la page Jeux.
