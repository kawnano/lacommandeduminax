---
responsable: claude (designer, dev-front)
statut: en cours, version 2 à valider par le PO avant fusion
dépend de: docs/taches/T-course-du-rat.md
branche: claude/project-thread-e8as10
---
# Kit de façades réutilisable, d'abord pour La course du rat

Demande du PO (18/12) : « des façades plus jolies, plus variées ; l'idée est de créer des modèles réutilisables dans d'autres contextes ». Relancée le 22/12 : « travailler sur les modèles pour le jeu de la course du rat ».

Fichiers : `docs/design/decor/` (modèle 3D `facade.glsl`, réglages `immeubles.json`, fabrication `decor.mjs`, `rendre.mjs`, `planche.py`, mode d'emploi `LISEZMOI.md`), `public/jeux/course-du-rat/facades.webp` et `facades-nuit.webp`, `src/components/course-du-rat/facades.ts` (écrit par `planche.py`), `moteur.ts` (`dessinerFacade`) et `CourseDuRat.tsx` (images à charger).

Fini quand : la rue du jeu est faite des façades du kit, en perspective, de jour et de nuit, sans ralentir le jeu (390 px et ordinateur), le PO a validé le rendu, les tests passent.

Ajouté le 22/12 : la figurine animée de La lucarne rendue commune (`src/components/jeux/figurines3d.ts`, `src/lib/figurines-animees.ts`), et la boîte à modèles `docs/design/modeles/LISEZMOI.md`.
