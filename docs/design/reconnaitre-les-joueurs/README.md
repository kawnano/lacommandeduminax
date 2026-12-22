# Reconnaître chaque joueur en partie

Le problème (bilan du 22/12) : tout le monde choisit sa figurine et les doublons sont permis. En partie, deux Nains côte à côte sont la même image.

Maquette : https://claude.ai/artifact/4JwUHP4GkSMhpczx7DbGBu (vrais écrans du site, avant et après, téléphone et ordinateur). Validé par le PO le 22/12, à une condition : la petite figurine reste partout (`docs/decisions/validees/2026-12-22-reconnaitre-les-joueurs.md`).

## La règle
Chaque joueur reçoit **une couleur** et **une étiquette**, les mêmes du salon aux résultats, dans tous les jeux.

- **La couleur** est derrière la tête. Le jeu la donne tout seul, dans l'ordre d'arrivée, pour toute la durée du salon : la première libre qui ne ressemble pas à la figurine (un Gobelin n'est jamais en vert).
- **L'étiquette** porte la même couleur. Le pseudo en entier quand il y a la place (salon, podium, ordinateur) ; trois lettres quand c'est petit (en-tête, cadran, liste). Sur son propre écran, on est « Toi » ou « TOI ».
- **La petite figurine ne disparaît jamais** : dans les votes et les réponses aussi, une petite tête sur sa couleur, avec les trois lettres au pied.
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
- **Dernier étage** : chaque vote est une petite tête avec ses trois lettres ; à partir de six votes sur la même réponse, quatre par rang. Jusqu'à cinq joueurs, le pseudo est en entier sous les têtes, au téléphone aussi.
- **La file** : trois lettres sous chaque tête de la file ; le Nul du soir en pseudo entier.
- **Le nain et les 5 questions** : pseudo en étiquette à côté du score, petite tête et trois lettres sur les réponses.
- **La lucarne** : cercle au sol et pseudo au-dessus des deux joueurs, qui n'ont aucun nom pendant le match aujourd'hui.
- **Le poids lourd** : en salon, cercle et pseudo à la couleur du joueur sur le ring, petite tête et trois lettres en haut, dans le fil des sorties et dans l'ordre d'arrivée ; l'ordinateur n'a ni couleur ni nom. Deux joueurs peuvent prendre la même figurine (accord du PO) : un lutteur se reconnaît à son numéro `k`, plus à sa figurine. Contre l'ordinateur, rien ne change.
- **Le bal masqué** : en salon, le masque et le cercle au sol prennent la couleur du joueur, son nom est au-dessus de sa tête, les votes sont de petites têtes avec leurs trois lettres. L'ordinateur a un masque gris.

## Vérifié
Neuf joueurs avec des doublons dans chaque jeu à plusieurs (deux dans les duels, huit dans Dernier étage), à 390 px et à 1280 px ; douze joueurs dans La balance en sombre et dans La file en clair ; les étiquettes restent lisibles et rien ne déborde. Pas essayé sur un vrai téléphone.

## Brancher un jeu
Fait : le salon commun, Dernier étage, La lucarne (duel), Le poids lourd (salon), Le bal masqué (salon). La balance et La file sont branchées par leurs propres chantiers ; reste Le nain.

1. **Serveur** (`src/server/salons/<jeu>/moteur.ts`) : `couleur: number` dans `Joueur`, donnée à l'arrivée par `couleurLibre(couleurs prises, figurine)` de `src/lib/joueurs.ts`, et envoyée dans la vue. Elle ne bouge plus, même si quelqu'un part.
2. **Salon** : rien à faire, `Places` montre la couleur et l'étiquette dès que les joueurs ont une `couleur`.
3. **Écrans** (`src/components/jeux/marque.tsx`) : `<Tete joueurs id moi />` pour une petite tête avec ses trois lettres (sa taille se règle sur `.mq-tete`), `<Nom couleur>` pour le pseudo, `teinte(couleur)` et la classe `mq-portrait` pour un portrait déjà en place. `--mq-bord` : le fond sous l'étiquette, pour son liseré.
4. **Scène dessinée ou 3D** : `teinteJoueur(couleur)` pour le cercle au sol, `ENCRE_ETIQUETTE` pour le texte ; exemple dans `src/components/lucarne/scene.ts` (`cercleAuSol`, `etiquette`).

`essai/` garde le code qui a servi aux captures, à reprendre comme point de départ et non tel quel : `marque.tsx.txt`, `marque.css`, `jeux-du-site.patch` (sur `main` du 22/12 au matin), `poids-lourd.patch` (sur la PR 116).

`maquette/` : la source de la page en ligne ; ses images sont dans la page et dans les captures du projet.
