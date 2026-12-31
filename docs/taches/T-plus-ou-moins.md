---
responsable: claude (dev-front, dev-back, designer)
statut: en préproduction ; retours du PO du 30/12 et du 31/12 (plus de cartes, thèmes, toucher la carte, photos) traités dans la PR 240, fusionnée le 31/12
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
- [x] Partie classique ou un thème, huit thèmes, nouveaux paquets (30/12 au soir).
- [x] Retours du 31/12 : Jeux vidéo sans YouTube (572 jeux), Nature à 1 463 cartes, toucher la bonne carte.
- [x] Photos libres de Wikimedia Commons sur 3 751 cartes, avec la page des auteurs.
- [x] Acteurs, animés, jaquettes et photos vérifiés en préproduction ; réserve comptée le 31/12 : 2 456 films, 1 615 acteurs, 915 séries, 390 animés, 4 640 morceaux, 1 255 albums, 953 artistes, 268 jaquettes (17 256 cartes en tout).
- [x] Photos des joueurs, de la nature, des voitures et des aliments regardées (3 200), 42 changées, têtes coupées corrigées.
- [x] Écran d'entrée sans mise en page sur l'iPhone du PO (31/12) : le site redemande seul une feuille de style absente ou vide, sur toutes les pages.
- [ ] La musique, après la planche d'écoute.
