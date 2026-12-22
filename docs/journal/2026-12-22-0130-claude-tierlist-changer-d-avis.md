# Tierlist : changer d'avis en plein classement

- **Fait** : en classant, toucher une carte posée la reprend en grand, puis on touche sa nouvelle ligne ; ou on la fait glisser. « Laisser en S » la repose, « Annuler » défait aussi un changement. Rappel d'une ligne à la première tierlist sur l'appareil, et une étape dans « Comment jouer ». Même glissement à la souris sur « Ta tierlist ».
- **Fichiers** : `src/components/tierlist/` (`Jeu.tsx`, `Ardoise.tsx`, `glisser.ts` nouveau), `src/styles/tierlist-jeu.css`, `src/components/jeux/fiches.tsx`, `tests/navigateur/tierlist.spec.ts` (2 tests de plus).
- **À savoir** : au doigt, le glissement n'est actif que là où la feuille de style coupe le défilement (`touch-action: none`, l'écran de jeu). Sur « Ta tierlist », la page défile : on touche la carte puis la ligne. `histo` garde pour chaque geste la ligne d'avant (`de`), ou `null` si la carte venait de la pile.
- `docs/etat.md` n'est pas touché ici : la PR 98 le modifie déjà.
