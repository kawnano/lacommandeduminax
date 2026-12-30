# Tout droit

Jeu solo de minage incrémental. **Prototype du 30/12/2026, à valider par le PO.** Rien n'est construit sur le site.

À essayer : https://claude.ai/artifact/HcsBWW43XGDd7WhSuLzR7X (page privée du PO).

## Demande
Le PO veut le plaisir de miner de Minecraft dans un jeu incrémental. Il connaît Oreloop : progression appréciée, graphismes et sons pas assez satisfaisants. La priorité est donc la sensation de chaque coup. Nos propres images, sons et noms.

## L'idée (nom et univers proposés)
Le Randonneur refuse les détours : il traverse la montagne tout droit. On reste appuyé, il creuse.

1. **La sortie** : la lampe dure environ 20 secondes au départ. On casse des blocs, on ramasse cailloux et gemmes, la galerie avance.
2. **Le bivouac** : une carte de randonnée où chaque amélioration est une étape. Les étapes apparaissent peu à peu.
3. **La suite** : la galerie reste creusée, on repart d'où on s'est arrêté. Six roches (terre, grès, granit, glacier, géode, lave) sur 72 m, puis une montagne plus dure et plus riche.

Au premier écran : un mur, un compteur, « Reste appuyé pour creuser ». Le reste arrive avec la progression.

## Ce qui fait la sensation
- Un coup : élan, contact, court arrêt de l'image, fissures qui partent du point touché, éclats de la couleur de la roche, léger recul.
- Le bloc casse : morceaux en volume qui tombent et restent au sol, poussière, son plus grave, gemmes qui filent au compteur.
- Chaque roche a sa matière et son timbre, avec six variantes de coup pour éviter la répétition.
- Sept pioches, qui frappent un bloc, puis une ligne, une croix, 3 x 3, jusqu'à 5 x 5 sur deux rangs.

## Rythme simulé
`node docs/design/tout-droit/simuler.mjs [parties]` joue des parties entières. Première montagne : 17 à 26 sorties, 11 à 16 minutes de jeu avec un robot qui vise bien (30 parties) ; compter plus pour une personne. `soif` augmente la chance de trouver le minerai manquant : aucun ordre d'achat ne bloque.

## Fichiers (`maquette/`)
| Fichier | Contenu |
|---|---|
| `regles.js` | roches, minerais, pioches, étapes de la carte : tout est en listes, on ajoute une ligne |
| `partie.js` | la partie, sans affichage |
| `robot.js` | joue seul (simulation et bouton « Voir plus loin ») |
| `moteur.js`, `nuanceurs.js` | moteur 3D WebGL2 maison, sans bibliothèque |
| `scene.js` | blocs, gemmes, pioches, marmottes, galerie |
| `sons.js` | bruitages et musique fabriqués par le code |
| `jeu.js`, `jeu.css`, `icones.js`, `index.html` | écrans, carte, sauvegarde |

Polices libres, copiées dans `polices/` (Dela Gothic One et Geologica, licence OFL). `index.html?essai` donne `window.__jeu` pour les tests.

## Vérifié
- Partie entière jouée par la vraie page jusqu'à la montagne percée, sans erreur ; la suivante démarre.
- Écrans à 390 x 664, 390 x 760, 844 x 390 et 1280 x 760.
- Niveau des sons mesuré : pointe à -11 dB au début, -5 dB dans le granit, -3 dB au plus fort de la lave.

## Pas vérifié
- Les sons n'ont jamais été écoutés, seulement mesurés.
- La fluidité sur un vrai téléphone (pas de carte graphique dans l'environnement de travail).

## À trancher par le PO
Le nom, l'univers du Randonneur, la sensation d'un coup, les sons et la musique. Ensuite seulement : classement, compte, affiche et famille sur la page Jeux.
