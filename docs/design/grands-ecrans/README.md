# Le site à toutes les tailles d'écran

Demande du PO (22/12) : « je voudrais que le site s'adapte à toutes les résolutions et toutes les tailles d'écran mais je ne veux pas que pour les gros écrans juste qu'on agrandisse bêtement parce que ça fera juste très moche et énorme ».

## La règle
Grand écran = `@media (min-width:100rem) and (min-height:50rem)`.

1. **La place en plus sert à montrer plus** : cinq affiches de jeux au lieu de trois, cinq jeux par rangée, les gagnants sur deux ou trois colonnes.
2. **Le contenu garde une largeur maximale** (112rem pour les pages, moins pour une question ou un formulaire) : on n'étire pas.
3. **Il se pose au milieu de la hauteur** quand il tient dans l'écran, au lieu de laisser tout le vide en bas.
4. **Le texte ne grossit que d'un cran** : 16 px jusqu'en 1920 x 1080, 18 px en 2560 x 1440, 21 px au plus en 4K.
5. **Pendant une partie**, l'écran de jeu garde une hauteur de lecture : les boutons restent près de ce qu'on regarde.

L'écran des questions des Jungles garde la disposition validée le 17/12.

## Où l'écrire
- Pages du site : `src/styles/grands-ecrans.css`.
- Jeux, profil, tierlist, contrat : à la fin de leur propre feuille. Elles sont chargées hors des calques et passent toujours devant `grands-ecrans.css`.
- Petits téléphones et tablettes : `src/styles/petits-ecrans.css`.

## Pièges
- Next garde la page quittée, cachée : un `:has()` sur une page doit écarter `[style*="display: none"]`.
- `align-content` d'une page est un utilitaire Tailwind : il faut `!important` pour le changer depuis un calque.
- Une taille maximale en pixels dans un dessin (la barre du Gorille) casse en 4K : la lier à la taille du dessin.

## Vérifier
Tailles à regarder : 320 x 568, 390 x 844, 768 x 1024, 1024 x 768, 1366 x 768, 1920 x 1080, 2560 x 1440, 3440 x 1440, 3840 x 2160. Tests : `tests/navigateur/grands-ecrans.spec.ts`.
