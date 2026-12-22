# La lucarne : plus de match sans fin

**Fait** : sur 1 200 matchs simulés entre deux ordinateurs, 3 ne finissaient jamais. Le ballon s'arrêtait sur la ligne de but (centre à 18,3 pour un terrain de 18), sans être assez entré pour compter, et le défenseur restait planté devant. Deux corrections dans `pasBallon` : le sol des cages penche vers le filet (`R.cagePente`), et un ballon arrêté au sol pendant le jeu plus de `ARRET` (3 s) repart en l'air vers le milieu (champ `arret` du ballon). Résultat : 0 sur 2 400 matchs simulés.

**Fichiers** : `src/lib/lucarne/regles.ts`, `tests/unitaires/lucarne.test.ts` (deux tests qui rejouent ces positions et échouent sans la correction).

**Pour reprendre** : simulation rapide, 400 matchs en 7 s avec `npx tsx` et un hasard à graine (voir le test « deux ordinateurs jouent un match jusqu'au bout »).
