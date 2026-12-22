# Les neuf vies · le platformer du Chat

Le PO, 22/12 : « j'aimerais bien un petit platformer », puis « oui les neuf vies mais je veux voir à quoi tu penses ». Après deux essais de la maquette, le même jour : « tu peux construire le jeu ». Il est sur le site : `/jeux/neuf-vies`. Ce dossier garde la maquette et les règles ; le code du jeu est décrit plus bas.

- Maquette en ligne (privée) : artifact `0f0579f6-3760-4a08-93f1-cf6258a0c46f`.
- En local : `python3 construire-modeles.py` (produit `maquette/modeles.js`, non versionné), puis servir `maquette/` (`python3 -m http.server`) et ouvrir `index.html`. `?test` arrête la boucle et expose `window.__nv`. `essai.html?graine=3` : `aller(20)` montre la partie du pilote après 20 secondes.

## L'univers
Une vieille ville perchée, la nuit : maisons empilées, volets, linge, tuiles, lanternes, grosse lune. Pas de comptoir. Quatre quartiers qui changent de lumière : La ville basse (0 m), Les tuiles (60 m), Les clochers (130 m), Au-dessus des nuages (210 m, l'aube). Plus on monte, plus le ciel s'ouvre.

## Les règles
- Un seul score : les mètres. Un parcours sans fin, différent à chaque partie.
- L'élan : resauter presque en touchant une prise plus haute donne un cran (cinq au plus). Chaque cran fait courir et sauter un peu mieux ; à cinq, on peut passer une prise sur deux. Traînée bleue puis dorée, note qui monte, salto dès le troisième cran. S'arrêter une demi-seconde, prendre une savate ou tomber dans la brume le fait retomber.
- La brume monte, de plus en plus vite. Elle est la seule chose qui prend une vie.
- Trois vies (le Chat en a déjà perdu six, d'où le nom) : à chaque chute, un petit chat fantôme remonte le Chat là où il était, jamais plus haut. Vingt sardines attrapées sans tomber rendent une vie perdue ; tomber vide la jauge.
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

22/12, sur le site : « le jeu est vraiment excellent », mais « un petit bug visuel sur un des toits », « une sensation de lenteur et de manque de satisfaction », « c'est peut-être un peu trop simple ». Repris : les toits (deux surfaces à la même hauteur se battaient à l'image) ; tout le mouvement 25 % plus vif, sans changer ce qui est à portée ; l'élan ; les mètres qui bondissent tous les 25 m ; une brume plus rapide, des prises plus fines plus tôt et des savates plus fréquentes.

Réglé avec quatre joueurs simulés (le pilote, avec du retard, des hésitations et des erreurs), 40 parties chacun, montée médiane avant et après : débutant 96 puis 36 m, moyen 120 puis 72 m, bon 241 puis 226 m, très bon 277 puis 322 m.

22/12 au soir : « je trouve que c'est trop facile de regagner une vie ». Une vie revenait tous les 33 m environ, et une jauge remplie d'avance annulait la chute suivante. Maintenant vingt sardines au lieu de dix, sans tomber. Vies regagnées par partie, en moyenne, avec les mêmes joueurs simulés : moyen 1,3 puis 0,1, bon 2,9 puis 0,6, très bon 2,8 puis 0,8.

## Sur le site
| Fichier | Rôle |
|---|---|
| `src/lib/neuf-vies/parcours.ts`, `jeu.ts` | Parcours et règles, sans navigateur ; la maquette garde les réglages d'avant l'élan |
| `src/lib/neuf-vies/classement.ts`, `src/server/neuf-vies/`, `db/schema/neuf-vies.ts` | Classement de la plus haute montée (migration 0027) |
| `src/components/neuf-vies/` | `NeufVies.tsx` (écrans), `moteur.ts` (boucle, commandes, haut de l'écran), `scene.ts`, `chantier.ts`, `lumieres.ts`, `sons.ts` |
| `src/components/jeux/ville3d/` | Le moteur de nuit et la vieille ville, à réutiliser (`docs/design/modeles/LISEZMOI.md`) |
| `docs/design/neuf-vies/affiche.mjs` | La photo de la ville pour l'affiche, à refaire si la figurine du Chat ou d'un voisin change |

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
