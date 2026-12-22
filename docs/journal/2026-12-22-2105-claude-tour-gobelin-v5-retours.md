# Tour du Roi gobelin : retours du PO sur la passe visuelle

Retours du PO (22/12 19h36, heure de Casablanca) : mieux présenter les améliorations du toucher et des gobelins, mieux animer le Roi qui surveille ses gobelins et les menaces, tas d'or raté, gobelins qui marchent à reculons, valeur du toucher invisible.

## Fait
- `maquette/moteur.js` : objet 8, le trésor (monticule de pièces, joyaux, coupe, taille réglée par `fill`), matières 32 à 34.
- `maquette/index.html` : deux groupes d'améliorations avec le gain chiffré ; « +N par toucher » en haut ; Roi rendu en 3D sous trois angles qui change de regard (gobelins, pépite, rat), sautille, agite son sceptre ; rat d'ambiance rare (70 à 130 s, après 300 or) chassé par le Roi ; trésor 3D en quatre tailles ; porteurs dans le bon sens, partant du filon ; nouveau rythme des coups de pioche.
- README : ligne d'historique.

## Vérifié
Playwright à 390 px et 1280 px (sombre) : touchers, achats, appui long, rat repéré puis parti, aucun défilement horizontal, aucune erreur.

## Pour reprendre
Avis du PO attendu. Le rat d'ambiance est à retirer s'il le juge de trop.
