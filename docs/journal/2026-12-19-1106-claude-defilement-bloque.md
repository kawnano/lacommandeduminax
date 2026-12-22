# Défilement bloqué après un jeu en plein écran (19/12)

Le PO : « des fois il est impossible de scroll sur plusieurs écrans, il faut que je refresh ».

## Cause
Next garde la page quittée dans le document, cachée (`display: none`). La course du rat et la lucarne bloquaient le défilement avec `html:has(.cr-page)` / `html:has(.lu-page)` : la règle restait vraie après les avoir quittées, donc plus aucune page ne défilait jusqu'au rechargement. Même piège que `body:has(.questionnaire)` (PR 70).

Piège voisin trouvé en route : une feuille (`<dialog>` ouverte en modale) laissée ouverte sur la page quittée (retour arrière du téléphone) rend tout le reste du site impossible à toucher.

## Fait
- `src/styles/course-du-rat.css`, `src/styles/lucarne.css` : le `:has()` ne regarde que la page affichée (même filtre que les autres).
- `src/components/site/FermerFeuillesCachees.tsx` (dans `src/app/layout.tsx`) : à chaque changement de page, ferme les feuilles restées ouvertes dans une page cachée.
- `tests/navigateur/navigation.spec.ts` : 3 tests (après chaque jeu, /jeux et l'accueil défilent ; une feuille restée ouverte ne bloque pas la page suivante). Ils échouent sans la correction.

## À savoir
Tout nouveau `html:has()` ou `body:has()` qui bloque ou change la page entière doit filtrer les pages cachées : `.x:not([style*="display: none"]):not([style*="display: none"] *)`.
