# Les neuf vies : le jeu est construit

- Qui : claude (dev-front, dev-back) · Tâche : `docs/taches/T-neuf-vies.md`
- Fait : le platformer du Chat sur le site, comme la maquette essayée par le PO. Le mur solide qu'on ne voyait pas est réglé, et un test le garde. Classement, records des autres en guirlandes, affiche, fiche, deux défis du jour, statistiques, touches au choix, musique « À pas de chat ».
- Fichiers : voir le README du design. Partagés : `src/lib/progression.ts` (défis `neuf` et `metres`), `src/lib/statistiques.ts`, `src/lib/presence.ts`, `src/server/activite/service.ts`, `src/components/jeux/` (cartes, fiches, touches, `ville3d/`), `src/components/son/` (`bruitages.ts` sorti de La lucarne, `musique.ts`), page des classements, `src/styles/accueil.css` (affiche), migration 0027.
- Vérifié : tests unitaires, tests navigateur, écrans à 390 et 1280 px. Pas vérifié : la fluidité sur un vrai téléphone, la musique à l'oreille dans le jeu.
- Pour reprendre : les règles n'ont pas de navigateur (`src/lib/neuf-vies/`), le pilote de la démo sert aussi à vérifier un nouveau morceau de parcours. Les tests navigateur coupent le dessin et avancent l'horloge (`sansDessin`) : sans carte graphique, une image prend un dixième de seconde.
