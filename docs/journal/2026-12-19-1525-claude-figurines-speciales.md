# Figurines spéciales : la Fée

## Fait
- PR 85 (atelier, figurines féminines) fusionnée après la réparation de main. Le test de l'atelier tourne maintenant seul, après l'édition complète (`playwright.config.ts`) : ses dessins sans carte graphique faisaient échouer les tests voisins.
- Figurines spéciales : `SPECIALES` et surnom dans `src/lib/bande.ts`, `A_CHOISIR` dans `src/lib/figurines.ts` (inscription, profil, salons). `estFigurine` et `figurineActuelle` les acceptent.
- La Fée (`fee.glsl`, faite par le fil de La lucarne) : TAILLE 0,8, corps et portraits recuits (avec Noël), image entière, tour et têtes par le nouveau script `docs/design/comptoir/figurines/speciale.mjs`. Proportions de La lucarne recalées (hr, cou, hanche, larg), taille en jeu inchangée.
- `src/server/salons/lucarne/moteur.ts` : la figurine du compte n'est prise par défaut que si c'est une figurine de départ.

## Fichiers
`src/lib/bande.ts`, `src/lib/figurines.ts`, `src/components/comptes/{ChoixFigurine,SceneFigurine,Vitrine}.tsx`, `src/components/jeux/salon.tsx`, `src/lib/lucarne/regles.ts`, `src/server/salons/lucarne/moteur.ts`, `docs/design/comptoir/figurines/{fee.glsl,speciale.mjs,LISEZMOI.md}`, `public/bande/*/fee*`, `tests/unitaires/bande.test.ts`, `docs/architecture/avatar-figurine.md`.

## Pour reprendre
- Attendre la validation du PO (captures dans /mnt/project-files/captures/figurines-speciales/) avant de fusionner.
- Nouvelle spéciale : voir « Les figurines spéciales » dans le LISEZMOI des figurines. Jamais dans `bande.json`.
