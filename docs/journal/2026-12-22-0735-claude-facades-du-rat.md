# Kit de façades pour La course du rat

Fait : un modèle d'immeuble 3D réglable (`docs/design/decor/facade.glsl`, moteur des figurines), 8 façades (`immeubles.json`) calculées de face, de jour et de nuit, rangées dans `public/jeux/course-du-rat/facades.webp` (175 Ko) et `facades-nuit.webp` (28 Ko). Le jeu les pose en perspective le long de la rue (`dessinerFacade` dans `moteur.ts`), ajoute stores et enseignes en drapeau, écrit le nom de la boutique sur le bandeau ; la nuit, façade dans l'ombre et fenêtres allumées. Ancien dessin en aplats gardé tant que les images ne sont pas chargées.

Fichiers : `docs/design/decor/` (LISEZMOI.md pour ajouter un immeuble), `src/components/course-du-rat/{facades.ts,moteur.ts,CourseDuRat.tsx}`, `public/jeux/course-du-rat/facades*.webp`, `.gitignore` (`docs/design/decor/travail/`), `docs/taches/T-decor-facades.md`.

À savoir pour reprendre : rendu à valider par le PO avant fusion (planche dans les captures du projet). Le PO veut que figurines, objets et décors servent dans tous les jeux : prochaine étape, sortir la figurine animée de La lucarne (`rendu3d.ts` et les proportions de `regles.ts`) vers un endroit commun, après la PR 105 ; `mesures()` de `regles.ts` doit pouvoir lire les proportions côté serveur, et `rendu3d.ts` lit la version des modèles dans `src/components/accueil/corps.json`.
