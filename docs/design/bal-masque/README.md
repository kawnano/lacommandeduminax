# Le bal masqué · un mot secret, un intrus

Demandé par le PO le 22/12 : « j'imagine un jeu d'undercover, tu peux me proposer un truc dans ce genre ? ». Maquette retouchée avec lui le jour même, puis construit sur le site (PR 127). Son univers est une salle de bal, la nuit ; toutes les figurines portent un masque.

- Maquette en ligne (privée) : https://claude.ai/artifact/RNx2H1JEhxwnCVprJHZZga
- En local : `python3 construire-modeles.py` (produit `maquette/modeles.js`), puis ouvrir `maquette/index.html`. `?test` arrête la boucle et expose `window.__bal` ; `essai.html` dessine la salle ou un masque de près.

## La partie
Version classique, demandée par le PO le 22/12 (`docs/decisions/validees/2026-12-22-bal-masque-classique.md`).
- De 4 à 9 joueurs. Seul, l'ordinateur joue les autres ; à distance, il prend les places vides.
- **Le carton** : les invités ont tous le même mot. Un seul intrus, à tout nombre de joueurs.
- **Le mot de l'intrus** (réglage) : « Proche », il a un mot voisin et ne sait pas qu'il est l'intrus ; « Rien », il n'a pas de mot et le sait ; « Parfois rien » (par défaut), une partie sur trois sans mot. Sans mot, il ne parle jamais en premier.
- **Deux tours d'indices** : chacun son tour s'avance et dit un mot. Refusé : son propre mot, un mot déjà dit, une phrase.
- **Le vote** : tout le monde vote en même temps, quelqu'un ou « Encore un tour ». Seul en tête, quelqu'un perd son masque. Si « Encore un tour » est en tête, ou en cas d'égalité, on refait un tour d'indices puis un vote. Quatre tours au plus ; égalité au dernier vote, l'intrus s'en sort.
- **Fin** : l'intrus démasqué, les invités gagnent. Sinon, c'est lui.

Retirés à sa demande : la valse où l'on chuchotait un mot, le carton blanc en plus de l'intrus, les éliminations tour après tour, la dernière chance de l'intrus.

## Équilibre
`node simuler.mjs` : 3 000 parties entre ordinateurs par taille de groupe. L'intrus avec un mot proche est démasqué environ 2 fois sur 3 à quatre, 1 sur 2 à sept, 1 sur 3 à neuf ; sans mot, entre 6 et 8 fois sur 10. Un tour en plus dans un quart à la moitié des parties. L'ordinateur ne remplace pas de vrais amis : ces chiffres servent à vérifier que chaque camp peut gagner.

## Les mots
Quarante paires dans `src/server/salons/bal-masque/mots.ts`, avec les indices de l'ordinateur. Chaque paire sert dans les deux sens. Elles ne quittent jamais le serveur : chacun ne reçoit que son mot.

## Choix de Claude, à confirmer par le PO
La salle de bal, « Parfois rien » par défaut, quatre tours au plus, les indices écrits dans l'appli plutôt que dits à l'oral, l'ordinateur qui complète la table à distance.

## Sur le site
- **Seul** : sa figurine, le nombre de joueurs, le mot de l'intrus. Pas de minuteur ; « Une idée ? » propose un indice. La partie se joue dans un salon privé, avec le même moteur qu'à distance.
- **Avec des amis** : un salon par lien ou par code, chacun sa figurine. L'hôte règle le nombre de joueurs, le mot de l'intrus et le temps (30, 60 ou 90 secondes). Celui qui arrive en cours de partie regarde, puis joue la suivante. Si quelqu'un part ou ne répond pas à temps, l'ordinateur répond pour lui.
- **La couleur et le nom de chaque joueur** (règle commune, `docs/design/reconnaitre-les-joueurs/`) : en salon, le masque et le cercle au sol prennent la couleur du joueur, son nom est au-dessus de sa tête (trois lettres au téléphone à partir de quatre joueurs), les votes et la fin montrent de petites têtes avec leurs trois lettres. L'ordinateur a un masque gris, sans nom. Seul contre lui, chacun garde son masque à lui.
- Sans compte. La partie apparaît dans les parties en cours, les amis en ligne et les statistiques.

| Quoi | Où |
|---|---|
| Règles et joueurs de l'ordinateur, sans navigateur | `src/lib/bal-masque/regles.ts` |
| Ce que chacun a le droit de voir | `src/lib/bal-masque/salon.ts` |
| Mots, salon et minuteurs | `src/server/salons/bal-masque/` |
| Salle, masques, mise en scène | `src/components/bal-masque/scene.ts`, `masques.ts`, `moteur.ts` |
| Écrans | `src/components/bal-masque/BalMasque.tsx`, `SalonBal.tsx`, `Partie.tsx`, `src/styles/bal-masque.css` |
| Affiche et salle vide, prises dans le jeu | `public/jeux/bal-masque/` |

Sans carte graphique, les menus sont une image fixe et la partie tourne plus lentement ; `?bal3d` garde tout animé, pour les captures. Une figurine nouvelle demande une ligne dans `VISAGES` (`masques.ts`). Les figurines de l'atelier jouent avec une des neuf de base.

## À venir
- Des paires écrites par les membres, comme les cartes perso de La balance.
- La musique (une valse, `maquette/son.js`) passe par l'écoute du PO avant le site.
- À vérifier sur un vrai téléphone : la fluidité. Le jeu s'allège seul (finesse, puis reflets) si l'appareil peine et que ça sert vraiment : `src/components/jeux/finesse.ts`.
