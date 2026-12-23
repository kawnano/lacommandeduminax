# 23/12 15h25 · Claude (dev-front) · 3D : mémoire et retour d'arrière-plan

## Fait
- **Une page quittée rend sa toile 3D** (`src/components/jeux/toile-rendue.ts`) : Next garde les pages quittées, cachées, et la course,
  la Lucarne, le poids lourd, le bal, le profil et le logo gardaient chacun leur mémoire. Au retour, la page demande une toile neuve.
- **La Lucarne et la course quittées en pleine partie** reviennent à l'accueil du jeu, au lieu d'une partie figée.
- **Le téléphone reprend la 3D** : la Lucarne et la course refont leur scène (la course se met en pause) ; Balance, File, Nain, Dernier
  étage, Contrat et tierlist la remontent (`src/components/jeux/plein-jour/useRelance.ts`) ; l'atelier et la figurine du profil aussi.
- **Moins de dessins pour rien** : une seule image en pause (course, Lucarne), quatre par seconde pour les démos immobiles.
- **Bal masqué** : les masques se calculent huit fois plus vite, identiques.

## Vérifié
Style, types, 713 tests unitaires, tests navigateur des jeux touchés sous Chromium, captures avant et après. Safari n'est pas essayé ici.

## Fichiers
`src/components/` (`jeux/`, les jeux 3D, `atelier/`, `profil/`, `site/`), `tests/navigateur/memoire-3d.spec.ts`.

## Pour reprendre
Un nouveau jeu 3D appelle `rendreToile(gl)` en s'arrêtant, et `toileRendue` avec `<canvas key={neuve}>` au montage. Un décor monté par
`monterToile` n'a besoin que de `useRelance`.
