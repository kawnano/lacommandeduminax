# Tour du Roi gobelin : retours du PO sur la maquette 3D

Le PO (19/12, 0 h 08) : « on est sur le bon chemin ». À revoir : classement trop encombrant, boutique, animations des gobelins liées à leurs actions et à leur décor, début de partie (gobelins et expéditions vides), gong qui doit arriver seul.

## Fait (maquette, PR 71)
- `moteur.js` : jambes qui marchent (`uPas`), porter à deux mains (`uPorte` : sac, lingots, épée, tonnelet, caisse, fiole).
- `index.html` : ouvriers animés (poste de travail par métier, travail, transport à la caisse, panique au feu, attente quand la caisse est pleine), chef qui patrouille ; boutons Gobelins et Expéditions cachés tant qu'ils ne servent pas, premier oeuf à 10 ouvriers, première expédition avec un oeuf garanti ; gong en événement ; classement réduit à un bouton avec le rang ; boutique refaite.
- README mis à jour.

## Vérifié
Playwright local : 390 × 844 et 1280 × 800 sombre, aucune erreur, pas de défilement horizontal, parcours complet (oeufs, chefs, expédition, feu, rats, pépite, gong, absence).
