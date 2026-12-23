---
responsable: claude (dev-front, dev-back, designer)
statut: en préproduction ; premier retour du PO (23/12) traité, la suite de ses retours attendue
dépend de: rien
branche: claude/project-thread-ekxm23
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
- [ ] Vérifier en préproduction que la réserve se remplit (TMDB et Deezer sont injoignables depuis le cloud).
- [ ] La musique, après la planche d'écoute.
