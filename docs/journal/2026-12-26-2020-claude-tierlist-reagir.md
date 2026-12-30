# Tierlist : réagir à celle d'un ami

- Fait : cœur, tomate et mots sur un classement, repris de Recos (`tomate.ts` et les images sont communs ; les répliques passent dans `src/components/recos/reparties.ts`).
- Base : migration 0036, tables `reaction_tierlist` et `mot_tierlist`. `cible_id` vide vise le classement importé de la tierlist : il change d'identifiant à chaque import, la réaction reste.
- Écrans : `Reagir.tsx` (les gestes, le bouton sur la sienne, la feuille des mots), `useEchanges.ts` (affiché tout de suite, remis comme avant si l'envoi échoue).
- Tests : `tierlist.spec.ts`, `tests/unitaires/back/tierlist.test.ts`.
