# La tour du Roi gobelin sur le site

**Qui** : Claude (designer, dev-front, dev-back). **Branche** : claude/project-thread-8tdgjb (PR 71).

## Fait
- Le PO (22h16) : « pour l'instant je kiffe, on peut faire », avec l'exigence de pouvoir ajouter des choses sans fin plus tard. Décision `docs/decisions/validees/2026-12-22-tour-gobelin.md`.
- Règles en listes de données (`src/lib/tour-gobelin/regles.ts`) : 10 métiers (3 apparaissent après des tours neuves), 4 améliorations par métier, toucher, 8 décrets, réglages `R`. `lireEtat` reprend toute valeur manquante.
- Moteur 3D et scène de la mine repris de la maquette (`src/components/tour-gobelin/`), écran du jeu, trône, décrets, classement, « Comment jouer ».
- Sauvegarde : appareil toujours, compte en plus (table `tour_gobelin`, migration 0031) ; la partie la plus avancée gagne. Chaque tour neuve entre dans l'historique.
- Branché : affiche dans Jeux (image rendue par le moteur du jeu), Classements, statistiques et Exploits, présence et « qui est en ligne ».
- Tests : `tests/unitaires/tour-gobelin.test.ts`, `tests/unitaires/back/tour-gobelin.test.ts`, `tests/navigateur/tour-gobelin.spec.ts` ; comptes de cartes mis à jour dans `accueil.spec.ts`, `cartes-jeux.test.ts`, `statistiques.test.ts`.

## Fichiers touchés
`db/schema/tour-gobelin.ts`, `db/migrations/0031_tour_gobelin.sql`, `src/lib/tour-gobelin/`, `src/server/tour-gobelin/`, `src/components/tour-gobelin/`, `src/app/(plein-ecran)/jeux/tour-gobelin/`, `src/styles/tour-gobelin.css`, `public/jeux/tour-gobelin/affiche.webp`, et une ligne dans `cartes.ts`, `fiches.tsx`, `CarteJeu.tsx`, `accueil.css`, `classements/page.tsx`, `statistiques.ts` (lib et serveur), `Exploits.tsx`, `presence.ts`, `en-ligne.ts`, `activite/service.ts`.

## Pour reprendre
- Ajouter du contenu : une ligne dans `METIERS`, `AMELIORATIONS` ou `DECRETS`. Une nouvelle couche : sa liste dans `regles.ts`, son champ dans `Etat` (avec sa valeur de départ dans `neuf()` et sa lecture dans `lireEtat`), son affichage dans `TourGobelin.tsx`.
- Le moteur 3D se régénère depuis `docs/design/tour-gobelin/maquette/moteur.js` si la maquette change (même GLSL).
- Attendu : l'avis du PO en jeu, sur téléphone.
