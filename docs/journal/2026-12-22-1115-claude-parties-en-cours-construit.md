# Parties en cours : construit
- Qui : claude (dev-back et dev-front) · Tâche : T-parties-en-cours · PR : #122
- Fait : affiches « Rejoindre » dans le carrousel de l'accueil et en tête de Jeux ; têtes en petit sur l'affiche normale quand on ne peut pas entrer ; réglage « Sur l'accueil » dans les cinq salons ; une seule lecture de `/api/presence` pour tout le site.
- Fichiers : `src/lib/presence.ts`, `src/server/presence/`, `src/server/salons/parties.ts`, `src/components/jeux/`, `src/components/site/presence.ts`, `src/styles/parties.css`, `tests/navigateur/parties.spec.ts`.
- Pour reprendre : les salons des autres tests apparaissent dans le carrousel des membres ; un test qui cherche l'affiche d'un jeu ignore `[data-partie]`. Les styles de La lucarne passent avant ceux du site : une règle pour ses écrans va dans `src/styles/lucarne.css`. « Visible en ligne » reste à brancher par le fil « Qui est en ligne ».
