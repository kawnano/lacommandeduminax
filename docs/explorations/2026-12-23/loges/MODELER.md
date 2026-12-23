# Modeler un objet de loge

Un objet = une entrée `Meuble` (`src/format.ts`) dans une liste de `src/meubles/`. Aucune image, aucun fichier : il se modèle au chargement avec `Volume` (`src/volume.ts`). Exemples soignés : `src/meubles/maison.ts`.

## Repère et taille
Posé au sol, centré, l'avant vers +z. Au mur : dos en z = 0, centré en x et y. Au plafond : le haut en y = 0. Une figurine mesure 1,5 (grosse tête, jambes très courtes : on s'assoit à 0,45 ou 0,5). La pièce : 8 x 6,5 x 3,6. `l`, `p`, `h` : la place vraiment prise, le plus juste possible.

## Regarder
```
node outils/planche.mjs canape lit          → /tmp/loges/planche.png : trois angles
NUIT=1 COULEUR=1 SORTIE=/tmp/x.png T=0.8 node outils/planche.mjs …
```
Toujours regarder l'image avant de dire que c'est fini. Refaire jusqu'à ce que l'objet se reconnaisse du premier coup d'œil, petit, de trois quarts.

## Le niveau attendu
- Un jouet en vinyle, comme les figurines : gros volumes, bords ronds (jamais une arête vive), proportions trapues, un peu exagérées. Rien de réaliste, rien de fin comme du fil.
- Une silhouette forte, deux ou trois couleurs franches, un détail drôle ou malin. Des matières qui se répondent : bois, tissu, laque, or.
- De vrais détails : poignées, boutons, coutures, vis, plis. Pas de grande face vide.
- Le dos aussi est fini (on tourne autour).
- 2 000 à 9 000 triangles. Un petit objet : moins de 3 000. `seg: 1` pour les petites pièces, `seg: 3` pour les gros coussins.
- Aucun texte écrit, aucun emoji, aucun prénom.
- `couleurs` : 3 ou 4 versions complètes, toutes belles.

## Pièges
- `tour` et `tube` n'ont pas de bouchon : `fut` et `baton` en ont.
- Une `nappe` se voit des deux côtés ; sa normale est u x v.
- Une forme fine ondulée demande assez de points (au moins 8 par bosse), sinon elle fait des dents.
- `plaque` : contour étoilé autour de son centre. Pour un trou, assembler plusieurs pièces.
- Deux faces au même endroit clignotent : écarter de 0,01.
- Ce qui bouge va dans `parties` (modelé autour de son pivot) ; ce qui est transparent dans `verre`.
- Ce qui s'allume : `m.lueur(couleur, force)` ; `lampe` éclaire la pièce autour (six au plus à la fois).
