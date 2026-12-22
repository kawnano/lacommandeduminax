---
responsable: claude (designer, dev-front)
statut: en cours, rue en vraie 3D à valider par le PO avant fusion
dépend de: docs/taches/T-course-du-rat.md
branche: claude/project-thread-e8as10
---
# Kit de façades réutilisable, d'abord pour La course du rat

Demande du PO (18/12) : « des façades plus jolies, plus variées ; l'idée est de créer des modèles réutilisables dans d'autres contextes ». Relancée le 22/12 : « travailler sur les modèles pour le jeu de la course du rat ».

Versions refusées le 22/12 : images plaquées sur les murs (« abominable, je ne vois rien »), puis images style jouet (« on voit que c'est des images », trottoirs trop grands, trop d'arbres et de lampadaires, « les 3 voies où l'on court c'est notre focus »).

Version actuelle : une rue en vraie 3D, dessinée en WebGL derrière le jeu. Fichiers : `src/components/jeux/decor3d/` (`maillage.ts`, `immeubles.ts`, `rue.ts`), `src/components/course-du-rat/moteur.ts` et `CourseDuRat.tsx`, mode d'emploi `docs/design/decor/LISEZMOI.md`. Sans carte graphique, ou si l'appareil est trop lent, le jeu garde la rue 2D ; `?rue3d` dans l'adresse force la 3D.

Fini quand : la rue du jeu est faite des façades du kit, en perspective, de jour et de nuit, sans ralentir le jeu (390 px et ordinateur), le PO a validé le rendu, les tests passent.

Ajouté le 22/12 : la figurine animée de La lucarne rendue commune (`src/components/jeux/figurines3d.ts`, `src/lib/figurines-animees.ts`), et la boîte à modèles `docs/design/modeles/LISEZMOI.md`.
