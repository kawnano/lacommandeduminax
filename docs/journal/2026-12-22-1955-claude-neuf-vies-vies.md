# Les neuf vies : des vies plus dures à regagner

- Qui : claude (dev-front) · Tâche : `docs/taches/T-neuf-vies.md`
- Le PO, en jouant : « je trouve que c'est trop facile de regagner une vie ».
- Constat, avec des joueurs simulés : une vie revenait tous les 33 m environ, et une jauge remplie d'avance annulait la chute suivante.
- Fait : vingt sardines au lieu de dix, sans tomber (la chute vide la jauge, les sardines s'échappent à l'image). Aide et conseil à jour.
- Fichiers : `src/lib/neuf-vies/`, `src/components/neuf-vies/`, `src/components/jeux/fiches.tsx`, tests, `docs/design/neuf-vies/README.md`, décision du 22/12.
- À savoir : le nombre se règle dans `R.sardines` (`src/lib/neuf-vies/parcours.ts`) ; l'aide « Comment jouer » l'écrit en toutes lettres.
