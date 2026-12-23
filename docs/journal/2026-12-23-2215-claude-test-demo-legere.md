# 23/12 · Le test de la démo en pause, allégé ; Le poids lourd s'arrête aussi en partant

- La 217 n'est pas partie en préproduction : son nouveau test (`nain.spec.ts`, « dès l'appui… ») dessinait la vraie 3D et dépassait 30 s sur la machine de GitHub, trois fois de suite. Il compte maintenant les dessins sans les faire. Il vérifie la même chose, en 4 à 7 s au lieu de 21.
- Le poids lourd : la mêlée derrière l'accueil s'arrête dès qu'on touche « Retour aux jeux » ou « Créer un salon », comme les autres démos (`plein-jour/depart.ts`). « Après Le poids lourd, les autres pages défilent encore » ne passait parfois qu'à la relance dans Safari : le retour dépassait 5 s sur une machine sans carte graphique.
