# Les neuf vies · le platformer du Chat

Le PO, 22/12 : « j'aimerais bien un petit platformer », puis « oui les neuf vies mais je veux voir à quoi tu penses ». Après deux essais de la maquette, le même jour : « tu peux construire le jeu ». Il est sur le site : `/jeux/neuf-vies`. Ce dossier garde la maquette et les règles ; le code du jeu est décrit plus bas.

- Maquette en ligne (privée) : artifact `0f0579f6-3760-4a08-93f1-cf6258a0c46f`.
- En local : `python3 construire-modeles.py` (produit `maquette/modeles.js`, non versionné), puis servir `maquette/` (`python3 -m http.server`) et ouvrir `index.html`. `?test` arrête la boucle et expose `window.__nv`. `essai.html?graine=3` : `aller(20)` montre la partie du pilote après 20 secondes.

## L'univers
Une vieille ville perchée, la nuit : maisons empilées, volets, linge, tuiles, lanternes, grosse lune. Pas de comptoir. Quatre quartiers qui changent de lumière : La ville basse (0 m), Les tuiles (60 m), Les clochers (130 m), Au-dessus des nuages (210 m, l'aube). Plus on monte, plus le ciel s'ouvre.

## Les règles
- Un seul score : les mètres. Un parcours sans fin, différent à chaque partie.
- La brume monte, de plus en plus vite. Elle est la seule chose qui prend une vie.
- Trois vies (le Chat en a déjà perdu six, d'où le nom) : à chaque chute, un petit chat fantôme remonte le Chat là où il était, jamais plus haut. Dix sardines rendent une vie perdue ; s'il a ses trois vies, la jauge attend, pleine.
- Courir, sauter (appui long = plus haut). Contre un mur il s'accroche tout seul ; un appui sur saut l'envoie en face, sans toucher aux flèches. Deux sauts de suite sur le même mur : non. Presque en haut, il se hisse.
- On pardonne : un pied jusqu'à 32 cm trop bas ou 30 cm à côté d'une prise se pose quand même.
- Prises : balcon, tuiles, planche suspendue, corde à linge (rebond léger), store (rebond très haut), planche fragile (tombe), panier qui se balance, cheminée (la fumée porte).
- Les voisins : une fenêtre s'allume, une figurine lance une savate. Touché, le Chat est sonné et peut tomber.
- Les records des amis sont des guirlandes accrochées à leur hauteur. Sur le site, ce sont les vrais records du classement (et le tien) : à partir de 5 m, et jamais deux à moins de 3 m l'un de l'autre. Scores d'exemple dans la maquette.
- Téléphone : deux flèches à gauche, saut à droite (le pouce glisse d'une flèche à l'autre). Ordinateur : flèches et Espace.

## Lisibilité (retours du PO sur la rue de La course du rat)
- Tout est en vrais volumes, aucune image collée. Les murs du fond sont assombris, les prises gardent un dessus clair.
- Rien ne passe devant le Chat : en sautant il passe devant les balcons, puis se pose dessus ; les rambardes sont derrière lui.
- Sur ordinateur, les tours de chaque côté du couloir sont dans l'ombre.

- Ce qui est plein se voit : pierre blonde, console dessous et griffoirs de corde sur les murs où l'on grimpe. Les maisons du fond n'ont plus de corniche claire, qu'on prenait pour un sol.
- Les tuiles sont presque à plat : on se pose exactement là où on les voit.

## Retours du PO
22/12, premier essai : « c'est super », mais « 9 vies c'est beaucoup trop », « des fois je saute sur des murs invisibles », « l'impression de traverser le sol surtout sur les sortes de tuiles », « le système de saut d'un mur à l'autre est super dur ». Les quatre points sont repris ci-dessus.

22/12, deuxième essai : « il y a des fois où la modélisation ne se fait pas à fond, il y a la structure logique, je peux m'accrocher, grimper et sauter, mais je ne vois pas le mur ». Cause : une maison déjà passée sous l'image était rebâtie à chaque image et prenait la place de la suivante dans la file (une par image). Réglé : les murs solides d'abord, tout ce qui va se voir est bâti tout de suite, jamais ce qui est passé. `Chantier.trous()` compte les murs solides visibles et pas dessinés ; un test vérifie qu'il y en a toujours zéro.

## Sur le site
| Fichier | Rôle |
|---|---|
| `src/lib/neuf-vies/parcours.ts`, `jeu.ts` | Parcours et règles, sans navigateur ; mêmes parties que la maquette, au pas près |
| `src/lib/neuf-vies/classement.ts`, `src/server/neuf-vies/`, `db/schema/neuf-vies.ts` | Classement de la plus haute montée (migration 0027) |
| `src/components/neuf-vies/` | `NeufVies.tsx` (écrans), `moteur.ts` (boucle, commandes, haut de l'écran), `scene.ts`, `chantier.ts`, `lumieres.ts`, `sons.ts` |
| `src/components/jeux/ville3d/` | Le moteur de nuit et la vieille ville, à réutiliser (`docs/design/modeles/LISEZMOI.md`) |

Appareil trop lent : l'image s'allège toute seule (finesse, puis ombres refaites une image sur trois). Mouvements réduits, pas de carte graphique ou appareil vraiment trop lent : l'accueil montre une image fixe (`?ville3d` dans l'adresse garde la démo animée).

## Les fichiers de la maquette
| Fichier | Rôle |
|---|---|
| `parcours.js`, `jeu.js` | Règles et parcours, sans navigateur : réutilisables sur le serveur. Le pilote de la vitrine sert aussi à vérifier que les parcours se montent. |
| `moteur3d.js` | Moteur WebGL maison (perspective, ombres, lanternes, brume), sans bibliothèque ; figurines du site dans la scène |
| `briques.js`, `ville.js` | Volumes arrondis, maisons, prises, chats, pigeons, savate |
| `scene.js`, `ui.js`, `son.js` | Caméra et animation, écrans et commandes, musique « À pas de chat » |

## Vérifié, et pas vérifié
- 80 parcours montés pendant deux minutes par le pilote, sans blocage. Un pilote maladroit tient environ une minute à une minute et demie avec trois vies.
- 60 passages entre deux murs, en appuyant seulement sur saut (flèche lâchée) : 60 réussis, à trois rythmes différents.
- Clavier, doigts et rendu à 390 px et 1280 px vérifiés en navigateur simulé. Pas encore essayé sur un vrai téléphone : fluidité à confirmer (l'image s'allège toute seule si l'appareil peine).

## Choix à confirmer par le PO
Nom, brume, savates des voisins, sardines, musique, seul le Chat jouable.
