# 23/12 · La bulle de l'accueil, et un appui perdu sur l'accueil du nain

- **Accueil au téléphone** : la bulle de la figurine est décollée du titre. Au moins 4 px d'écart, pour toutes les phrases, mesurés sur treize tailles de 320 à 440 px de large. Seules les hauteurs des bulles changent (`src/styles/jungles-soir.css`). Le test de l'accueil exige maintenant 3 px sous le titre (il tolérait un recouvrement d'un dixième).
- **Accueil du nain, membre connecté** : quand la liste des amis en ligne arrivait pendant l'appui, « Créer un salon » changeait de place et l'appui était perdu. Les boutons n'apparaissent plus qu'une fois la liste connue (une seconde au plus), et rien ne bouge tant qu'un doigt est posé (`EntreeNain.tsx`). Test ajouté dans `nain.spec.ts`.
- **Test du duel** : la révélation (3,5 s) est regardée sur les deux écrans en même temps ; l'un après l'autre, elle était parfois finie sur le second.

À savoir : trois tests Safari n'étaient passés qu'à la relance après la 215. `parties.spec.ts` venait du défaut du nain ci-dessus, `nain.spec.ts` du test lui-même. « Après Le poids lourd » (`navigation.spec.ts`) n'a pas pu être reproduit : la machine de test, sans carte graphique, met parfois plus de 5 s à quitter ce jeu en 3D.
