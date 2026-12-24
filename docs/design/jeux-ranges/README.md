# La page Jeux rangée

Le PO, 24/12 : « avec le nombre de jeux je pense qu'il faut pouvoir les catégoriser, avoir des favoris, les joués récemment ».

Statut : maquette, avis du PO attendu. Rien sur le site.

## La proposition
Une seule grille d'affiches, comme décidé le 19/12 (pas de titres, pas de séparation). Au-dessus, une ligne d'objets en 3D, dans la famille des icônes du menu. En toucher un ne garde que ses jeux ; le retoucher remontre tout. Le code d'une partie et les classements ne bougent pas.

| Rangement | Ce qu'on y trouve |
|---|---|
| Tous | la grille actuelle, dans son ordre |
| Favoris | les jeux dont on a touché l'étoile |
| Récents | les derniers joués d'abord, avec quand (« Hier ») à la place de l'accroche |
| À plusieurs | tous ceux qui se jouent à deux ou plus, quelle que soit leur famille |
| Action | La course du rat, La lucarne, Le poids lourd, Les neuf vies |
| Quiz | Plus ou moins, Dernier étage, Le nain et les 5 questions |
| Ambiance | Le contrat, Le bal masqué, La balance, La file |
| Tranquille | La tour du Roi gobelin, Tierlist |

Chaque jeu est dans une seule famille. « En direct » passe au-dessus du nom pour laisser le coin de l'affiche à l'étoile. Dans Favoris, retirer une étoile laisse l'affiche en place jusqu'à la prochaine ouverture : rien ne glisse sous le doigt. Pas de rangement « Seul » : neuf jeux sur treize s'y trouveraient.

## Pour construire
- La famille d'un jeu : un champ dans `src/components/jeux/cartes.ts`, obligatoire pour tout nouveau jeu.
- Récents : l'historique existe déjà en base (`partie`, `partie_joueur`). La Tierlist n'a pas de parties : à noter à part.
- Favoris : une nouvelle table par compte. Sans compte, favoris et récents restent sur l'appareil.
- Très grands écrans : la page est centrée en hauteur (`grands-ecrans.css`) ; la ligne des rangements ne doit pas bouger quand la grille raccourcit.
- Les parties en cours des amis restent en tête de la grille.

## Fichiers
`icones/icones.py` dessine les huit objets (Blender, atelier des affiches), `icones/images/` les range. `maquette/construire.py` monte la maquette à partir de la vraie page.
