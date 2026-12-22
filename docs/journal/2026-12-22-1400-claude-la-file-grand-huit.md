# La file au grand huit (PR 137)

- Fait : La file se joue dans le parc en 3D (accueil, salon, partie, appel, descente, fin avec la photo), à plat sans carte graphique, sans descente en mouvements réduits. Le 1 est en bas et le 100 en haut dans les deux. Affiche du jeu refaite.
- Moteur commun nouveau : `src/components/jeux/plein-jour/` (servira à La balance). Commun aussi : `src/components/ui/useMouvementsReduits.ts`.
- Fichiers : `src/components/file/`, `src/styles/file.css`, `accueil.css` et `parties.css` (l'affiche seulement), un message de `src/server/salons/file/moteur.ts`, tests.
- Vérifié : parties jouées à 390x844, 375x667, 844x390 et 1440x900, de 2 à 12 joueurs, à l'oral, sans 3D ; tests unitaires et navigateur de La file. Pas essayé sur un vrai téléphone : la fluidité et les bruits restent à juger par le PO.
- Pour reprendre : ne pas fusionner avant le signal du chef de projet. Ensuite, La balance au poste (`T-la-balance-au-poste.md`), et la couleur des joueurs une fois la PR 140 dans `main`.
