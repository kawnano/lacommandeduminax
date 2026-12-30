---
responsable: claude (dev-front, dev-back, designer)
statut: en préproduction ; second retour du PO (30/12, « ça tourne en rond ») traité, PR à fusionner après la Version 241 ; nouveaux sujets en attente de son choix
dépend de: rien
branche: claude/project-thread-9vx7nw
---
# Plus ou moins

Jeu solo de comparaison, avec le Gorille. Règles et maquette : `docs/design/plus-ou-moins/README.md`. Décision : `docs/decisions/validees/2026-12-22-plus-ou-moins.md`.

## Fichiers
`src/lib/plus-ou-moins.ts`, `src/server/plus-ou-moins/`, `src/app/api/plus-ou-moins/`, `src/components/plus-ou-moins/`, `src/styles/plus-ou-moins.css`, `db/schema/plus.ts` (migration 0025), `public/jeux/plus-ou-moins/`.

## Fini quand
- [x] Une maquette jouable, validée par le PO.
- [x] Le jeu, sans compte et avec, téléphone et ordinateur, clair et sombre.
- [x] Classement, affiche, fiche « Comment jouer », défis du jour, touches au choix.
- [x] Tests : règles, tirage, lecture des catalogues, réserve, partie, navigateur.
- [x] Retour du PO du 23/12 : la question en grand, les cartes agrandies, le Gorille en petit.
- [x] Retour du PO du 30/12 : beaucoup plus de cartes dans les sujets actuels, et plus de répétition d'une partie à l'autre.
- [ ] Nouveaux sujets, rangement et images : selon la réponse du PO.
- [ ] Compter les cartes de la réserve en préproduction après la fusion.
- [ ] La musique, après la planche d'écoute.
