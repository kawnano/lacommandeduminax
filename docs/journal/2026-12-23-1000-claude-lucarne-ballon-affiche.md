# La lucarne : le ballon de l'affiche

**Fait** : le PO voulait un ballon « plus dans la DA », comme sur l'affiche. Le ballon du jeu était un disque blanc avec six taches plates. Il est maintenant dessiné comme celui de l'affiche 3D (`docs/design/affiches-jeux/atelier/lucarne.py`) : vrai ballon à 12 pentagones bleu nuit et 20 hexagones blancs, vu en 3D et penché comme sur l'affiche, coutures lilas, lumière des projecteurs en haut à gauche, reflet vernis, ombre bleutée. Il tourne quand il roule. La taille et les règles du jeu ne changent pas.

**Fichiers** : `src/components/jeux/ballon.ts` (nouveau, réutilisable par tout jeu), `src/components/lucarne/scene.ts`, `docs/design/modeles/LISEZMOI.md` (inventaire).

**Pour reprendre** : la couture garde au moins 0,7 pixel d'écran, pour rester visible sur un téléphone où le ballon fait une quinzaine de pixels.
