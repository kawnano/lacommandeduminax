# Les neuf vies · le platformer du Chat (maquette)

Le PO, 22/12 : « j'aimerais bien un petit platformer », puis « oui les neuf vies mais je veux voir à quoi tu penses ». Maquette jouable seulement : rien n'est sur le site avant son feu vert.

- Maquette en ligne (privée) : artifact `0f0579f6-3760-4a08-93f1-cf6258a0c46f`.
- En local : `python3 construire-modeles.py` (produit `maquette/modeles.js`, non versionné), puis servir `maquette/` (`python3 -m http.server`) et ouvrir `index.html`. `?test` arrête la boucle et expose `window.__nv`. `essai.html?graine=3` : `aller(20)` montre la partie du pilote après 20 secondes.

## L'univers
Une vieille ville perchée, la nuit : maisons empilées, volets, linge, tuiles, lanternes, grosse lune. Pas de comptoir. Quatre quartiers qui changent de lumière : La ville basse (0 m), Les tuiles (60 m), Les clochers (130 m), Au-dessus des nuages (210 m, l'aube). Plus on monte, plus le ciel s'ouvre.

## Les règles
- Un seul score : les mètres. Un parcours sans fin, différent à chaque partie.
- La brume monte, de plus en plus vite. Elle est la seule chose qui prend une vie.
- Neuf vies : à chaque chute, un petit chat fantôme remonte le Chat là où il était, jamais plus haut. Dix sardines rendent une vie.
- Courir, sauter (appui long = plus haut), s'agripper à un mur et sauter en face. Deux sauts de suite sur le même mur : non.
- Prises : balcon, tuiles, planche suspendue, corde à linge (rebond léger), store (rebond très haut), planche fragile (tombe), panier qui se balance, cheminée (la fumée porte).
- Les voisins : une fenêtre s'allume, une figurine lance une savate. Touché, le Chat est sonné et peut tomber.
- Les records des amis sont des guirlandes accrochées à leur hauteur. Scores d'exemple dans la maquette.
- Téléphone : deux flèches à gauche, saut à droite (le pouce glisse d'une flèche à l'autre). Ordinateur : flèches et Espace.

## Lisibilité (retours du PO sur la rue de La course du rat)
- Tout est en vrais volumes, aucune image collée. Les murs du fond sont assombris, les prises gardent un dessus clair.
- Rien ne passe devant le Chat : en sautant il passe devant les balcons, puis se pose dessus ; les rambardes sont derrière lui.
- Sur ordinateur, les tours de chaque côté du couloir sont dans l'ombre.

## Les fichiers
| Fichier | Rôle |
|---|---|
| `parcours.js`, `jeu.js` | Règles et parcours, sans navigateur : réutilisables sur le serveur. Le pilote de la vitrine sert aussi à vérifier que les parcours se montent. |
| `moteur3d.js` | Moteur WebGL maison (perspective, ombres, lanternes, brume), sans bibliothèque ; figurines du site dans la scène |
| `briques.js`, `ville.js` | Volumes arrondis, maisons, prises, chats, pigeons, savate |
| `scene.js`, `ui.js`, `son.js` | Caméra et animation, écrans et commandes, musique « À pas de chat » |

## Vérifié, et pas vérifié
- 80 parcours montés pendant deux minutes par le pilote, sans blocage. Avec un pilote maladroit, la hauteur médiane va de 31 à 76 m.
- Clavier, doigts et rendu à 390 px et 1280 px vérifiés en navigateur simulé. Pas encore essayé sur un vrai téléphone : fluidité à confirmer (l'image s'allège toute seule si l'appareil peine).

## Choix à confirmer par le PO
Nom, brume, savates des voisins, sardines, musique, seul le Chat jouable.
