# Jeux rangés : construit sur le site

- Fait : rangements, étoiles et jeux récents dans Jeux, avec et sans compte (maquette validée par le PO le 24/12).
- Fichiers : `src/lib/jeux-ranges.ts`, `src/server/jeux-ranges/`, `src/app/api/jeux-ranges/`, `src/components/jeux/{Rangements,CarteJeu,PartiesGrille}.tsx`, `favoris.ts`, `cartes.ts`, `src/styles/jeux-ranges.css`, `src/styles/grands-ecrans.css`, `db/schema/jeux.ts`, migration 0035 (une table ajoutée, rien de changé ailleurs).
- Tests : `tests/unitaires/jeux-ranges.test.ts`, `tests/unitaires/back/jeux-ranges.test.ts`, `tests/navigateur/jeux-ranges.spec.ts`.
- À savoir : l'historique des parties commence au 18/12 ; un jeu joué avant n'apparaît pas dans Récents.
