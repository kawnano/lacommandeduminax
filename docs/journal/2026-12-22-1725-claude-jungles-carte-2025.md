# The Jungles : contrôle avec un compte, carte 2025 corrigée

- Contrôle en préproduction avec `claude-test`, sans rien proposer : accueil, page The Jungles, une question de chaque thème (téléphone et ordinateur). La page des nommés n'est pas ouverte en préproduction, elle a été regardée en simulation.
- Trouvé et corrigé : sur ordinateur, l'année de la carte 2025 flottait au milieu de la carte. L'image Retina, posée dans la grille (PR 160), prenait une ligne. Un test vérifie que l'année reste sous le titre.
- Fichiers : `src/styles/jungles-soir.css`, `tests/navigateur/accueil.spec.ts`.
