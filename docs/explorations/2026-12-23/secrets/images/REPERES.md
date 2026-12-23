# Repères des images (pixels de l'image, origine en haut à gauche)

État : tout est livré (23/12). Scripts : `../atelier/`.

## 1. Le sous-sol
| Image | Taille | Repères |
|---|---|---|
| `sous-sol.webp` | 2400 x 1050 | sol (là où posent les pieds, au milieu de la profondeur) y = 924 ; bord avant des planches y = 955 ; axe de la roue (1200, 532) ; plancher du site : tout le haut jusqu'à y = 150 (poutres) |
| `roue.webp` | 900 x 900 | axe (450, 450), pile au centre ; diamètre 880 ; à poser à 777 x 777 px sur le fond (échelle 0,8636), centrée sur (1200, 532) : elle fait alors 760 px et son bas arrive à y = 912 |
| `roue-devant.webp` | 900 x 900 | même cadrage : le cercle avant de la roue seul, à poser par-dessus le rat et à tourner avec le même angle que `roue` |

- Le rat court sur les barreaux : ses pieds à 365 px de l'axe dans `roue` (315 px sur le fond, donc y = 847). Le cercle avant commence à 385 px de l'axe (332 px sur le fond, donc y = 864) : pour qu'il cache un peu le bas des pattes, descendre le rat à 390 px (y = 869).
- Ordre : fond, `roue`, rat, `roue-devant`.
- Les 780 px du centre vont de x = 810 à x = 1590.
- La roue a 12 rayons et 36 barreaux (un douzième de tour et elle a la même allure).
- L'ombre de la roue sur le sol et le mur est déjà dans le fond.

## 2. La porte secrète (trois couches de 1000 x 1500, même cadrage)
Ordre, du fond vers l'avant : l'intérieur et le visage, `volet`, `porte`, `mur`. Le mur passe devant : il cache les bords du battant et du volet.

| Image | Repères |
|---|---|
| `mur.webp` | baie transparente : x de 189 à 811, y de 316 (haut de l'arc ; 385 aux coins) à 1318 (seuil) ; lampe : ampoule en (500, 135) ; pavé à partir de y = 1420 |
| `porte.webp` | battant : x de 167 à 833, y de 286 à 1344 (il dépasse sous le mur) ; judas transparent : x de 289 à 711, y de 527 à 658 (422 x 131), centre (500, 592) ; anneau : centre (704, 1040), rayon 80 ; charnières à gauche (axe x = 189) |
| `volet.webp` | plaque : x de 242 à 758, y de 485 à 695 ; pour ouvrir, la glisser de 480 px (48 % de la largeur) vers la droite : elle disparaît derrière le battant et le mur |

## 3. L'arrière-boutique
Ordre : `arriere-boutique`, objets, personnage, `comptoir`. Le comptoir est aussi dans le fond, au même endroit.

| | Téléphone 1000 x 1800 | Ordinateur 2200 x 1300 |
|---|---|---|
| Fichiers | `arriere-boutique.webp`, `comptoir.webp` | `arriere-boutique-large.webp`, `comptoir-large.webp` |
| Étagères, bord avant du dessus (y) | 389, 635, 881 | 329, 575, 821 |
| Où poser le bas d'un objet (y) | 398, 642, 884 | 340, 582, 822 |
| Place utile en largeur (x) | 100 à 900 | meuble de gauche 155 à 705, meuble de droite 1495 à 2045 |
| Hauteur libre au-dessus d'une planche | 200 px | 200 px |
| Dessus du comptoir (y) | bord arrière 1475, bord avant 1611 | bord arrière 989, bord avant 1048 |
| Personnage | centré sur x = 500, coupé par le comptoir à y = 1475 ; rideau libre de x = 250 à 780, à partir de y = 940 | centré sur x = 1100, coupé à y = 989 ; rideau de x = 780 à 1410, à partir de y = 230 ; coffre de x = 755 à 975 et tapis roulés de x = 1280 à 1410 en bas, une grosse tête les cache en partie |
| Ampoule de la lampe | (500, 135) | (1100, 240) |

Essayé avec des objets affichés à 230 px : trois par planche au téléphone, deux par planche et par meuble sur ordinateur.

## 4. Les objets (420 x 420)
Le bas de l'objet (y) à faire tomber sur la planche : `o-brique` 348, `o-slip` 382, `o-bocal` 382, `o-boite` 385, `o-boite-ouverte` 378, `o-bouton` 360, `o-oeuf` et `o-oeuf-fele` 388. L'ombre est comprise.
- Même cadrage pour `o-oeuf` et `o-oeuf-fele` : on peut les échanger d'un coup. Lueur de la fissure centrée en (213, 158).
- `o-boite-ouverte` est un peu plus petite que `o-boite` (les rabats prennent la place) : l'agrandir de 1,28 pour la même caisse ; bas à 378 contre 385.
- Étiquette vierge de `o-brique` : x de 232 à 315, y de 250 à 326.
- Le bocal est vraiment transparent : on voit ce qu'il y a derrière.

## 5. Les petits objets
| Image | Taille | Repères |
|---|---|---|
| `bouton-rouge.webp`, `bouton-rouge-bas.webp` | 264 x 220 | même cadrage ; ensemble x de 23 à 241, y de 37 à 203 ; dôme centré en (132, 90) |
| `pancarte.webp` | 400 x 300 | texte dans x de 30 à 360, y de 48 à 196 (trois planches, joints à y = 97 et 148) ; clous en (46, 63), (353, 63), (46, 179), (353, 179) ; pointe du piquet (200, 300) |
| `boule-de-neige.webp` | 200 x 200 | boule de 168 px, centrée, sans ombre au sol |
| `piece.webp` (le M), `piece-pile.webp` (la sonnette) | 300 x 300 | disque de 294 px, centré en (150, 150) |
