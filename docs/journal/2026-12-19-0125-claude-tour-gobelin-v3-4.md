# Tour du Roi gobelin v3.4 : écrans dédiés, repères, annonces

Claude, 19/12/2026, 1 h 25 (heure de Paris).

## Fait
Retours du PO sur la v3.3 : il ne savait pas que le monte-charge s'améliore, veut des repères sur ce qui est améliorable, des infos quand quelque chose monte de niveau, et un endroit dédié pour les gobelins et un autre pour les expéditions (« tout est mélangé entre la gestion de la tour, les expéditions et les œufs »).

- Barre du bas : Tour, Gobelins, Œufs, Expéditions. Elle apparaît au premier œuf ; Gobelins et Expéditions au premier gobelin. Pastilles sur les onglets (œuf prêt, gobelin libre, retour d'expédition).
- Écran Gobelins : résumé, chefs étage par étage (avec « X ferait mieux, +N/s »), troupe filtrable (tous, libres, chefs, en route).
- Écran Œufs : couveuse (œufs avec leur origine et leur temps), chances de rareté, barre de garantie du légendaire, d'où viennent les œufs.
- Écran Expéditions : lieux, équipe conseillée, butin estimé, derniers récits.
- Flèche verte sur une enseigne d'étage quand une recrue ou un outil est abordable ; enseigne « Niv. N » au-dessus de la cabine du monte-charge (rouge s'il est trop lent, flèche verte s'il est abordable) ; puce « Troll trop lent » qui ouvre le monte-charge.
- Annonces « avant → après » (palier, outils, monte-charge, chef, expérience d'expédition, nouvel étage, nouvel œuf).
- La tour n'est plus dessinée pendant qu'un écran est ouvert. Sur ordinateur, la barre flotte en bas à gauche.

## Fichiers
`docs/design/tour-gobelin/maquette/index.html`, `docs/design/tour-gobelin/README.md`.

## Pour reprendre
Artifact mis à jour (même lien). Tests locaux : `?test&jouer`, `window.__tour.montrer("gobs")`, `__tour.annonce(...)`. Avis du PO en attente ; PR 71 reste ouverte.
