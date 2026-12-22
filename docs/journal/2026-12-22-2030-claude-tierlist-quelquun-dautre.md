# Tierlist : « Quelqu'un d'autre »

- **Qui** : Claude (dev-back, dev-front)
- **Fait** : cartes `personne` (figurine et nom), décision `docs/decisions/validees/2026-12-22-tierlist-quelquun-dautre.md`. Contrat : `GenreCarte` gagne `personne`, `aUneTete()` dit si une carte se dessine comme une tête. Migration `0028_carte_personne` (une valeur de plus dans `genre_carte`). Tête seule de l'IA calculée (`public/bande/visages/tetes/fee.corps`). En volume, les expressions suivent la carte et non plus la figurine.
- **Fichiers** : `src/lib/tierlist.ts`, `db/`, `src/server/tierlist/`, `src/components/tierlist/`, `src/styles/tierlist*.css`, tests.
- **Reste** : l'avis du PO.
