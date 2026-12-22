# Tour du Roi gobelin : tour neuve et décrets dans la maquette

Le PO a demandé comment avancer plus loin (reset, late game) ; réponse donnée dans le fil, puis « go » (22/12 20h55, heure de Casablanca) pour maquetter la tour neuve et les décrets.

## Fait
- `maquette/index.html` : or gagné depuis le début (`S.vie`), couronnes (racine cubique en milliards, +1 % chacune), bouton du trône avec pastille, écran du trône (dessin de la tour et de la tour neuve, jauge, bâtir en deux touches), reset (éclair doré, pluie de couronnes, le Roi parle), 8 décrets en arbre appliqués aux calculs (toucher, départ, pépite, absence, prix, frénésie, métiers, couronnes), boutons de maquette « sauter loin » et « tout effacer ».
- README : section « La tour neuve et les décrets ».

## Vérifié
Playwright à 390 px et 1280 px : trône caché puis visible à 1 milliard, 10 couronnes à 1 000 milliards, confirmation en deux touches, reset (or 0, 10 couronnes, tour 2), décrets achetés, toucher ×3 effectif, aucun défilement horizontal, aucune erreur.

## Pour reprendre
Avis du PO attendu. Prochaines couches possibles : exploits, étages de la tour visibles dans la scène, gobelins nommés.
