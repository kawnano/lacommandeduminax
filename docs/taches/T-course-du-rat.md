---
responsable: claude (dev-back, dev-front, testeur)
statut: fini, en préproduction après fusion
dépend de: docs/design/course-du-rat/README.md (maquette v2 validée par le PO)
branche: claude/project-thread-e8as10
---
# La course du rat (jeu solo, runner à trois couloirs)

Fichiers : `db/schema/course.ts` et `db/migrations/0017_course.sql` (table `score_course`, un meilleur score par compte), `src/lib/course-du-rat.ts` (types, `scorePlausible`), `src/server/course-du-rat/` (service, lecture, action `enregistrerCourse`), `src/components/course-du-rat/` (moteur sur toile 2D, poses des figurines, écrans React), `src/app/(plein-ecran)/jeux/course-du-rat/page.tsx`, `src/styles/course-du-rat.css` (classes `cr-`), `public/jeux/course-du-rat/` (planches des figurines). Touchés : carte « course » dans `src/components/jeux/cartes.ts` et `CarteJeu.tsx`, son fond dans `src/styles/accueil.css`. Tests : `tests/unitaires/course-du-rat.test.ts`, `tests/navigateur/course-du-rat.spec.ts`, `cartes-jeux.test.ts` et `accueil.spec.ts` mis à jour.

Fini quand : la maquette v2 se joue sur le site, sans compte (record sur l'appareil) et avec (classement de tous), sans défilement au téléphone (390 px) ni sur ordinateur, tests verts.

## Comment ça marche
- Le moteur (`moteur.ts`) ne connaît ni React ni le serveur : la page lui donne la scène, il rend la main à chaque changement d'écran (menu, jeu, pause, fin) et à la fin de la course.
- Fin de course avec un compte : l'action garde le score s'il bat le record du compte, et renvoie le classement à jour. Sans compte : `localStorage` (`course-du-rat`).
- Le serveur refuse un score impossible (magot plus grand que la course à pleine vitesse avec le bonus tout du long et les billets doublés des égouts, plus de 16 billets par seconde, plus d'une heure).
- Égouts, bus et bonus (22/12, PR 154) : en 3D seulement. Deux mondes dans le moteur (`monde`, `passage`, `changerDeMonde`), rangées `rangeePlaque`, `rangeeBus`, `rangeeEgout`, ce qui porte le rat `appuiSous`, effets dessinés sur la toile 2D au-dessus de la 3D (`effets`, particules `parts`). Si la 3D se perd en cours de partie, retour dans la rue en 2D. Modèles : `src/components/jeux/decor3d/egouts.ts`, `bus.ts`, `bonus.ts`, `formes.ts`.
- Classement : les 30 meilleurs, à magot égal même rang ; ma ligne en plus si je suis plus loin.

## Plus tard (PO)
Kit de façades réutilisable : fait (PR 106). Nouveaux bonus et obstacles : faits avec les égouts (PR 154).
