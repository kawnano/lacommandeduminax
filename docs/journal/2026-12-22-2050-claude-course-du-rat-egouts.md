# Course du rat : les égouts dans le vrai jeu

Fait : la maquette des égouts (v4) est construite dans le moteur du site, en 3D seulement. Plaques, passages joués en courant, tunnel et obstacles louches, bus et rampe, bonus aimant / cote x2 / pot-de-vin avec effets sur la toile 2D, caméra qui suit la hauteur du rat, contrôleur qui perd la trace, retour à la rue si la 3D se perd. Vidéo du vrai jeu : `/mnt/project-files/captures/course-du-rat/jeu3d/jeu-egouts.mp4` (filmée avec des attentes raccourcies).

Fichiers : `src/components/course-du-rat/moteur.ts`, `CourseDuRat.tsx`, `src/styles/course-du-rat.css`, `src/lib/course-du-rat.ts` (`scorePlausible`, 16 billets/s), `src/components/jeux/decor3d/` (`egouts.ts`, `bus.ts`, `bonus.ts`, `formes.ts`, `maillage.ts` `tour`, `rue.ts` `poser` et `sansRue`), docs `docs/design/course-du-rat/` et `docs/design/modeles/LISEZMOI.md`, décision `2026-12-22-course-du-rat-egouts.md`.

Pour reprendre : la CI n'a pas de carte graphique, elle ne joue que la rue 2D ; pour voir les égouts, `?rue3d` force la 3D. Filmer : un crochet `?film` local (non versionné) qui avance le jeu image par image et pilote le rat. Avis du PO en jouant : attendu.
