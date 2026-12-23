---
responsable: claude (dev-front)
statut: en relecture
dépend de: rien
branche: claude/project-thread-yqwrt1
pr: 185
---
# L'étiquette « Nouveau » sur les jeux qui viennent d'arriver

Le PO, 23/12 : « je voudrais mettre un petit indicateur sur les jeux qui ont été ajoutés de manière temporaire pour dire que c'est nouveau ».

Fichiers : `src/components/jeux/cartes.ts` (`ARRIVEES`, `estNouveau`), `src/components/jeux/CarteJeu.tsx`, `src/styles/accueil.css` (`.cj-nouveau`), `tests/unitaires/cartes-jeux.test.ts`.

- Une étiquette rose, collée de travers au-dessus du nom du jeu, sur l'accueil et dans Jeux. Rose pour ne se confondre ni avec le rouge (l'action), ni avec le jaune (le défi du jour, ce qui attend).
- Elle reste 14 jours (jour d'arrivée compris, heure de Paris), puis s'en va toute seule.
- Aujourd'hui : Plus ou moins, Les neuf vies, Le poids lourd, Le bal masqué (22/12), La tour du Roi gobelin (23/12). Les jeux d'avant n'ont pas de date.
- Un nouveau jeu : son jour d'arrivée dans `ARRIVEES`. Si la production part bien après, mettre plutôt ce jour-là.

Fini quand : les affiches sont vérifiées à 390 px et sur ordinateur, en clair et en sombre ; vérifications au vert ; en préproduction.
