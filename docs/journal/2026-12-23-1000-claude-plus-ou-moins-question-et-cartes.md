# Plus ou moins : la question et les cartes d'abord

- Qui : Claude (dev-front, designer)
- Tâche : `docs/taches/T-plus-ou-moins.md`

## Fait
- La question est une plaque dorée, au-dessus des cartes, qui rebondit quand elle change.
- Les deux cartes prennent la place ; le Gorille est réduit, entre elles sur ordinateur.
- Les dessins (drapeaux, maillots, monuments) restent entiers sur les cartes hautes : leur première et leur dernière ligne s'étirent.
- Téléphone couché : le bouton « Soulever » était hors de l'écran, l'accueil, la partie et la fin tiennent maintenant.
- Boutons plus clairs pour les épisodes, les saisons et les recettes.

## Fichiers
`src/styles/plus-ou-moins.css`, `src/components/plus-ou-moins/dessins.ts`, `src/lib/plus-ou-moins.ts` (trois libellés), `tests/navigateur/plus-ou-moins.spec.ts`.

## À savoir
Le test du jeu vérifie que la question est grande, collée aux cartes, et qu'une carte occupe au moins deux fois la place du Gorille.
