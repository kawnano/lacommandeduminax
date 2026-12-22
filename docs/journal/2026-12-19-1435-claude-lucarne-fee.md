# La lucarne : la Fée, personnage spécial à gagner

**Fait** : nouveau personnage à gagner, la Fée (la petite IA du Randonneur, en grand). Pouvoir « Le bug » : l'adversaire a gauche et droite inversées 4 secondes, avec un petit écran qui grésille au-dessus de sa tête. Objectif : gagner 5 matchs. La Figurine d'or demande maintenant les 6 autres. La grille de choix passe à 9 colonnes au-delà de 16 personnages (pendant les fêtes, avec le Père Noël). La fonction `versHiba` de `randonneur.glsl` s'appelle maintenant `versCompagnon` (aucun prénom dans le dépôt).

**Fichiers** : `docs/design/comptoir/figurines/fee.glsl` (copie du compagnon de `randonneur.glsl`), `noel.mjs`, `public/bande/corps/fee{,-noel}.corps`, `public/bande/portraits/fee-*.webp`, `src/components/accueil/corps.json` (190f8950), `src/lib/lucarne/{regles,objectifs}.ts`, `src/components/lucarne/{scene,sons,commun}.ts(x)`, `src/styles/lucarne.css`, `tests/unitaires/lucarne.test.ts`, `docs/design/lucarne/README.md`, décision `2026-12-19-lucarne-fee.md`.

**Pour reprendre** : un changement du compagnon dans `randonneur.glsl` se reporte à la main dans `fee.glsl`.
