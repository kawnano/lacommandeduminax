# Tour du Roi gobelin v5 : retour aux bases

Claude, 22/12/2026, 20 h 05 (heure de Paris).

## Pourquoi
Le PO lève la pause (22/12) : le charme de Cookie Clicker, c'est un affichage simple puis une complexité qui grandit avec la progression ; « on a oublié le fun et la simplicité de base ». Les retours sur les v1 à v4 disaient déjà ce qui le lassait : trop de menus, trop d'événements, des systèmes mélangés, pas assez de satisfaction.

## Fait
- Nouvelle maquette `docs/design/tour-gobelin/maquette/index.html` ; la v4 est gardée dans `maquette/v4.html`.
- Un seul écran, une seule ressource : compteur, filon à toucher, Roi sur son tas d'or qui grossit, liste des recrues.
- 7 métiers qui se dévoilent un par un (le suivant en « ??? »), 28 améliorations ×2 et 5 améliorations du toucher qui apparaissent une par une, pépite dorée après 2 000 or (frénésie ×7 ou tas d'or). Appui long sur une recrue = achat en rafale.
- Les piocheurs frappent le filon (éclats à chaque coup), les porteurs des autres métiers défilent jusqu'au Roi.
- Rythme réel ; « 10 min plus tard » pour voir la suite. Sauvegarde `tour-gobelin-v5`.
- La progression complète, couche par couche, est écrite dans le README.

## Pour reprendre
`?test` expose `window.__jeu`. Avis du PO attendu ; PR 71 reste ouverte. Rien sur le site avant son accord.
