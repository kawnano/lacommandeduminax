# Recos, l'écran d'ordinateur rempli

- Demande du PO : « sur ordi c'est trop vide sur les côtés des affiches ».
- Dès 46 rem de large, la carte occupe la largeur : l'œuvre dans son lieu en 3D à gauche, la phrase, le titre, les réactions, les mots et la ligne pour écrire à droite. Le téléphone garde sa présentation.
- `cadrer()` dans `app.js` pose l'œuvre dans le cadre du décor. La classe s'appelle `.lieu3d` : `.scene` existe déjà dans le style du site et écrasait l'affiche sur téléphone.
- Vérifié de 320 à 2560 px dans Chromium. Pas essayé sur un vrai téléphone ni dans Safari.

Fichiers : `docs/design/recos/`, `docs/taches/T-recos.md`, `docs/decisions/validees/2026-12-24-recos-meme-importance.md`. Suite : l'avis du PO.
