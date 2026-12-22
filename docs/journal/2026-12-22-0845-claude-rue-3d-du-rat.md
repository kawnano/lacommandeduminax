# 22/12 8h45 · Claude · La course du rat : la rue en vraie 3D

**Fait.** Le PO a refusé les deux versions en images (« on voit que c'est des images », trottoirs trop grands, trop d'arbres et de lampadaires, « les 3 voies où l'on court c'est notre focus »). La rue est maintenant faite d'immeubles en 3D construits par le code, dessinés en WebGL derrière le jeu avec la même caméra : stores, balcons, corniches, toits et pignons en relief, matière jouet des figurines, une graine par partie. Trottoirs ramenés à 2,5 (FACADE), un lampadaire sur deux côtés en alternance, un arbre sur trois. La nuit, fenêtres, vitrines et enseignes allumées.

**Fichiers.** Nouveaux : `src/components/jeux/decor3d/maillage.ts`, `immeubles.ts`, `rue.ts`. Modifiés : `src/components/course-du-rat/moteur.ts`, `CourseDuRat.tsx`, `docs/design/decor/LISEZMOI.md`, `docs/design/modeles/LISEZMOI.md`, `docs/taches/T-decor-facades.md`. Supprimés : l'ancien kit en images (`facades.ts`, `public/jeux/course-du-rat/facades*.webp`, `docs/design/decor/*.glsl|json|mjs|py`).

**À savoir pour reprendre.**
- Sans GPU (SwiftShader, llvmpipe) la 3D se coupe et la rue 2D reste ; elle se coupe aussi si une image prend plus de 1/22 s en moyenne sur 3 s. `?rue3d` force la 3D (captures, tests manuels en cloud).
- Les variantes d'immeubles se construisent petit à petit (10 au départ, puis 4 ms par image) pour ne jamais bloquer la page.
- Immeubles au-delà de 26 m : version simple sans arrondis.
- Tests navigateur du rat et de La lucarne : 7 passés. tsc et eslint propres.
- En attente : l'avis du PO (carte posée), puis fusion de la PR 106 et mise à jour de `docs/etat.md`.
