# Reconnaître chaque joueur en partie

Le problème (bilan du 22/12) : tout le monde choisit sa figurine et les doublons sont permis. En partie, deux Nains côte à côte sont la même image.

Maquette : https://claude.ai/artifact/4JwUHP4GkSMhpczx7DbGBu (vrais écrans du site, avant et après, téléphone et ordinateur). **À valider par le PO : rien n'est changé sur le site.**

## La règle
Chaque joueur reçoit **une couleur** et **une étiquette**, les mêmes du salon aux résultats, dans tous les jeux.

- **La couleur** est derrière la tête. Le jeu la donne tout seul, dans l'ordre d'arrivée, pour toute la durée du salon : la première libre qui ne ressemble pas à la figurine (un Gobelin n'est jamais en vert).
- **L'étiquette** porte la même couleur. Le pseudo en entier quand il y a la place (salon, podium, ordinateur) ; trois lettres quand c'est petit (en-tête, cadran, liste). Sur son propre écran, on est « Toi » ou « TOI ».
- **Pas de place pour une tête** (votes, réponses) : l'étiquette seule.
- **En 3D** : un cercle de la couleur au sol et le pseudo au-dessus.
- **Ce qui n'est pas un joueur n'a ni couleur ni étiquette** : L'Ours en réponse dans La file, le nain qui pose les questions, le patron de l'ascenseur.
- La couleur n'est jamais seule : les lettres l'accompagnent toujours, pour ceux qui distinguent mal les couleurs.

Chaque jeu garde son univers : la règle n'ajoute que le rond et l'étiquette, sur le fond du jeu.

## Les douze couleurs, dans l'ordre
| Couleur | Code | À éviter avec |
|---|---|---|
| Bleu | `#4aa3ff` | Le Dealer |
| Orange | `#ff9a2e` | |
| Rose | `#ff8ac6` | |
| Vert | `#35c46a` | Le Roi gobelin |
| Jaune | `#ffd935` | |
| Violet | `#a386ff` | La fée |
| Turquoise | `#2fd0cc` | |
| Corail | `#ff6652` | Le Roi du mercato |
| Citron | `#b9e23c` | Le Roi gobelin |
| Caramel | `#c4895a` | L'Ours |
| Ciel | `#b4dcff` | Le Dealer |
| Perle | `#e9e2d6` | La figurine de base |

Texte des étiquettes : `#16191b`, contraste d'au moins 5,9 sur les douze.

**Trois lettres uniques** : les trois premières du pseudo ; si elles sont prises, les deux premières et une lettre plus loin ; sinon un chiffre.

## Jeu par jeu
- **Le salon commun** : rond de couleur, pseudo en étiquette.
- **La balance** : au téléphone, à partir de sept joueurs, les scores passent sur leur propre ligne (deux lignes à partir de dix). Sur le cadran, les têtes se décalent pour ne plus se cacher, et un trait de leur couleur garde leur vraie place. Les points sont dans l'étiquette.
- **Dernier étage** : les votes sont des étiquettes, plus des petites têtes.
- **La file** : trois lettres sous chaque tête de la file ; le Nul du soir en pseudo entier.
- **Le nain et les 5 questions** : pseudo en étiquette à côté du score, étiquettes sur les réponses.
- **La lucarne** : cercle au sol et pseudo au-dessus des deux joueurs, qui n'ont aucun nom pendant le match aujourd'hui.
- **Le poids lourd** (PR 116) : la couleur du joueur remplace celle de la figurine. Le jeu refuse aujourd'hui deux fois la même figurine (`persoLibre`) : avec la règle, ce refus peut sauter.
- **Le bal masqué** (maquette, PR 127) : le masque prend la couleur du joueur, les votes sont des étiquettes.

## Vérifié
Neuf joueurs avec des doublons dans chaque jeu à plusieurs (deux dans les duels, huit dans Dernier étage), à 390 px et à 1280 px ; douze joueurs dans La balance en sombre et dans La file en clair ; les étiquettes restent lisibles et rien ne déborde. Pas essayé sur un vrai téléphone.

## Pour construire
Un seul endroit : `src/components/jeux/marque.tsx` (couleurs, lettres, étiquette) et une feuille de style commune ; chaque jeu ne fait que l'appeler. Le serveur n'a rien à changer : l'ordre d'arrivée des joueurs suffit, à condition de garder la place de ceux qui partent, pour que les couleurs ne bougent pas en cours de partie.

`essai/` garde le code qui a servi aux captures, à reprendre comme point de départ et non tel quel : `marque.tsx.txt`, `marque.css`, `jeux-du-site.patch` (sur `main` du 22/12 au matin), `poids-lourd.patch` (sur la PR 116). Les fils qui refont l'univers de La balance, de La file et du Nain touchent les mêmes écrans : construire après eux, ou leur donner cette règle.

`maquette/` : la source de la page en ligne ; ses images sont dans la page et dans les captures du projet.
