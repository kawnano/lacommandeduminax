# Tour du Roi gobelin · v3.2 de la maquette

Qui : Claude (designer). Fil « Maquetter la tour du Roi gobelin ».

## Retours du PO (19/12, 0 h 24 heure de Paris)
« le shop cache la tour on peut faire un meilleur shop à 100% mieux gérer les expédition et les goblins et je trouve qu'il ya trop d'évenements type rats etc je ne suis pas encore satisfait et les goblin tappe le vide fin vers la caméra au lieu de vers l'endroit qu'il faudrait c'est bizarre alors il ya des vrais interractions masi on est pas encore au top et la tour est super moche on peut faire mieux »

## Fait
- Boutique : une rangée de trois achats (recruter avec son palier, outils, chef), 150 px au lieu de 265 ; elle se replie quand on fait défiler la tour. Les boutons Gobelins / Expéditions du bas sont remplacés par un bouton rond en haut (la troupe) et des puces d'expédition en cours.
- La troupe : une feuille à deux onglets. Gobelins triés (ceux qui ne font rien d'abord), statut lisible, boutons « Chef » et « Partir ». Expéditions : trois places, équipe conseillée, butin estimé et chance d'oeuf en direct. Départ et retour visibles au pied de la tour.
- Événements : un seul à la fois puis 45 s de calme ; incidents à partir de 3 étages, toutes les 150 à 230 s ; pépite 80 à 140 s ; gong 160 à 260 s.
- Gobelins : rendus de profil, six postes par métier devant un objet du décor, ils se tournent vers lui, frappent, des éclats en sortent. Toujours un outil en main (le niveau 0 s'appelle « vieux outils »).
- Tour : une matière et une lumière par étage, pièces plus sombres que la charpente, murs de pierre coupés, poteaux tordus, mousse, enseignes en bois, toit pentu en bardeaux, monte-charge dehors sur un échafaudage, tour centrée.

## Fichiers
`docs/design/tour-gobelin/maquette/index.html`, `docs/design/tour-gobelin/maquette/moteur.js`, `docs/design/tour-gobelin/README.md`.

## Vérifié
Parcours complet en local (Playwright, Chromium logiciel) à 390 px et 1280 px en sombre : départ, oeuf, éclosion, chef, troupe, expédition (équipe conseillée, départ, retour, récit), incident, comptoir replié puis déplié, monte-charge, absence. Aucune erreur, pas de défilement horizontal.

## Pour reprendre
Avis du PO attendu sur la v3.2 (artifact mis à jour, même lien). PR 71 ouverte.
