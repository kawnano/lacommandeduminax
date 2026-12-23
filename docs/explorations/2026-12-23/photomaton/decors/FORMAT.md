# Le format des décors du photomaton (`.decor`)

Un décor est une vraie scène 3D éclairée d'avance par Blender (lumière, ombres et rebonds cuits point par point), légère à dessiner et que l'on peut regarder sous plusieurs angles.

Repère : x à droite, y en haut, z vers l'appareil photo (une figurine regarde vers +z, pieds à y = 0, environ 2,7 de haut). De Blender : `(x, y, z)` devient `(x, z, -y)`.

Fichier = gzip de :
1. `uint32` petit-boutiste : longueur de l'en-tête en octets.
2. L'en-tête, JSON en UTF-8 :
   - `n` points, `ni` indices, `echelle` (demi-étendue), `centre` [x,y,z] : position = centre + entier / 32767 * echelle
   - `lum` : la lumière maximale ; lumière = (octet / 255)² * lum
   - `env` : {l, h, max} de la petite image du décor vue du milieu de la scène
   - `sh` : 27 nombres, la lumière du décor vue du milieu de la scène, en harmoniques sphériques ; même ordre et mêmes fonctions que `lumiere()` de `src/components/jeux/figurines3d.ts` (coefficient j, canal v : j * 3 + v), en radiance linéaire
   - `cle` : {vers: [x,y,z] unitaire, du sujet vers la lampe principale du décor ; part: 0 à 1, sa part dans la lumière du sol} (pour l'ombre des figurines)
   - `vue` : {cible: [x,y,z], distance, azimut, hauteur (degrés), focale (mm, capteur de 36 mm de HAUT en 3:4)} le cadrage de départ
   - `limites` : {azimut: [min,max], hauteur: [min,max], distance: [min,max]} ce que l'on peut regarder sans voir l'envers du décor
   - `zone` : {x: [min,max], z: [min,max], y: 0} où l'on peut poser une figurine
   - `places` : (facultatif) endroits remarquables, [{nom, x, y, z, lacet}] (marches d'un podium, tabouret)
   - `sol` : 0 à 1, brillance du sol (0 mat ; au-dessus, le studio dessine le reflet des figurines)
3. Les colonnes, à la suite, chacune complète pour tous les points : x, y, z (chacune : octets bas puis octets hauts d'un entier 16 bits signé, valeur i moins valeur i-1 modulo 65536) ; normale en octaèdre (2 × int8, même codage que les `.corps`) ; couleur propre rvb (3 × uint8, racine carrée du linéaire) ; lumière sortante rvb (3 × uint8, voir `lum` : couleur propre x lumière reçue, plus ce que la matière émet) ; rugosité (uint8, 0 à 255) ; genre (uint8 : 0 mat, 255 métal ; entre les deux, un vernis).
   Pour un métal, « lumière sortante » est la couleur propre x lumière reçue comme s'il était mat : le studio s'en sert pour assombrir ses reflets.
4. Les indices : écart zigzag avec l'indice précédent, sur 24 bits, en trois plans d'octets (bas, milieu, haut).
5. L'image `env` : l x h x 3 octets, équirectangulaire, (octet / 255)² * max ; colonne i : direction d'azimut a = (i + 0.5) / l * 2π - π, x = sin a, z = cos a ; ligne 0 en haut (y = 1).
