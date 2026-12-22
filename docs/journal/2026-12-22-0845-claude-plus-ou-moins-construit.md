# Plus ou moins : le jeu est construit

- Qui : claude (dev-front, dev-back) · Tâche : `docs/taches/T-plus-ou-moins.md`
- Fait : le jeu du Gorille sur le site, comme la maquette validée par le PO. Le serveur tire les cartes, garde la seconde valeur jusqu'à la réponse et compte les kilos. Films, séries, artistes et morceaux viennent d'une réserve en base, remplie en fond depuis TMDB et Deezer. Classement, affiche, fiche, deux défis du jour, touches au choix.
- Fichiers : voir la tâche. Partagés : `src/lib/progression.ts` (défis `plus` et `kilos`), `src/server/activite/service.ts`, `src/components/jeux/` (cartes, fiches, touches), page des classements, `src/styles/accueil.css` (affiche), `src/server/catalogue/reponse.ts` (réponse d'image, sortie de la route du catalogue).
- Vérifié : tests unitaires, tests navigateur, écrans à 320, 390, 1000 et 1280 px. Pas vérifié : la réserve avec les vrais catalogues (injoignables depuis le cloud), un vrai iPhone.
- Pour reprendre : une nouvelle mesure = une entrée dans `MESURES`, et la valeur lue dans `catalogues.ts`. Les cartes écrites à la main ont des valeurs en partie de mémoire (sources dans le README du design). Les parties en cours sont en mémoire : une mise en ligne les coupe.
