# La file : la couleur et l'étiquette de chaque joueur

- La règle commune (`docs/design/reconnaitre-les-joueurs/README.md`, PR 140) est branchée sur La file, dans la PR 137 : le serveur donne la couleur à l'arrivée ; dans le train, elle est derrière la tête et au bord de la planche, avec l'étiquette au-dessus du ticket (trois lettres au téléphone, pseudo sur un grand écran). À plat, dans les statuts et au Nul du soir : `Tete` et `Nom`.
- `main` (Le bal masqué, couleurs des joueurs) fusionné dans la branche.
- Vérifié en 3D et à plat, de 5 à 12 joueurs, à 375, 390, 1280 et 1440 px. Tests unitaires : 552 passent.
- Fichiers : `src/server/salons/file/moteur.ts`, `src/lib/file.ts`, `src/components/file/`, `src/styles/file.css`.
- Reste : La balance au poste (même règle), dans sa propre PR.
