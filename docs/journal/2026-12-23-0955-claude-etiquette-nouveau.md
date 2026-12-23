# 23/12/2026, 9 h 55 · Claude · L'étiquette « Nouveau » sur les jeux récents

- **Fait** : une étiquette rose « Nouveau » au-dessus du nom des cinq jeux arrivés les 22 et 23/12, sur l'accueil et dans Jeux. Elle s'en va seule après 14 jours.
- **Fichiers** : `src/components/jeux/cartes.ts`, `src/components/jeux/CarteJeu.tsx`, `src/styles/accueil.css`, `tests/unitaires/cartes-jeux.test.ts`.
- **Vérifié** : 320, 390 et 1280 px, en clair et en sombre, avec un défi du jour sur la même affiche ; tests de l'accueil, des parties, de la progression, des petits et des grands écrans.
- **À savoir** : pour un nouveau jeu, ajouter son jour d'arrivée dans `ARRIVEES` (`cartes.ts`). Détail : `docs/taches/T-etiquette-nouveau.md`.
