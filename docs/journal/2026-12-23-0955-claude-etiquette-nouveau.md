# 23/12/2026, 9 h 55 · Claude · L'étiquette « Nouveau » sur les jeux récents

- **Fait** : une étiquette rose « Nouveau » au-dessus du nom des cinq jeux arrivés les 22 et 23/12, sur l'accueil et dans Jeux. Elle s'en va seule après 14 jours.
- **Fichiers** : `src/components/jeux/cartes.ts`, `src/components/jeux/CarteJeu.tsx`, `src/styles/accueil.css`, `tests/unitaires/cartes-jeux.test.ts`.
- **Vérifié** : 320, 390 et 1280 px, en clair et en sombre, avec un défi du jour sur la même affiche ; tests de l'accueil, des parties, de la progression, des petits et des grands écrans.
- **À savoir** : pour un nouveau jeu, ajouter son jour d'arrivée dans `ARRIVEES` (`cartes.ts`). Détail : `docs/taches/T-etiquette-nouveau.md`.
- **Aussi** : la page « Nouvelle tierlist » dépassait parfois 2,5 s sur téléphone lent (déjà le cas sur d'autres branches, rattrapé à la relance) : ses grandes têtes se chargeaient en même temps que tout le reste. Elles passent devant, les mini-têtes du modèle derrière (`Visuel.tsx`, `Creer.tsx`) : 1,7 à 1,9 s mesurées en local au lieu de 2 à 2,8 s.
