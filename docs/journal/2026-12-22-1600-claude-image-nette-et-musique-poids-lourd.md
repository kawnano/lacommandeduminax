# Image nette dans les jeux en 3D, musique du Poids lourd

- Le PO (22/12) : « c'est tout pixelisé je ne sais pas d'ou ca vient ce n'était pas comme ça au début », puis « et il n'ya pas de musique ».
- Cause : chaque jeu en 3D baissait sa définition dès que les images arrivaient lentement, sans vérifier que ça aidait. À 30 images par seconde (économie d'énergie d'un Mac ou d'un iPhone), elle tombait au plus bas et y restait. Reproduit sur la préproduction : 2 points par point d'écran, puis 0,5 en 10 secondes.
- Fait : règle commune `src/components/jeux/finesse.ts` (essayer un cran, comparer, revenir si rien ne change, remonter quand c'est fluide, jamais sous 1), branchée dans Le poids lourd, Les neuf vies, Le bal masqué et `plein-jour/toile.ts` (La file, La balance). Tests : `tests/unitaires/finesse.test.ts`.
- Musique : la partition de la maquette dans `src/components/son/musique.ts` (piste `riff`, guitare), `niveau: 0.6`, environ 3 dB sous celle de La lucarne.
- À savoir : un nouveau jeu en 3D prend `creerFinesse()` au lieu d'écrire sa propre baisse de définition.
