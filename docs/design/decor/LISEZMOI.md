# Le kit de décor : des immeubles de ville

Des immeubles en jouet, faits avec le moteur des figurines : même plastique lisse, mêmes bords arrondis, mêmes couleurs franches, à poser dans n'importe quel jeu ou écran. Première utilisation : la rue de La course du rat (le PO, 18/12 puis 22/12 : « des façades plus jolies, plus variées, des modèles réutilisables dans d'autres contextes »).

## Un immeuble = une ligne de réglages
Chaque immeuble est une ligne de `immeubles.json`. Le modèle `facade.glsl` assemble les pièces :

| Réglage | Ce qu'il change |
|---|---|
| `L` | largeur, en unités du jeu (1 = un couloir de la course ; 4, 4,9 ou 5,8 dans la rue) |
| `NE`, `NF` | étages au-dessus de la boutique, fenêtres par étage |
| `STYLE` | 0 enduit, 1 pierre de taille, 2 brique, 3 bureaux (grandes baies) |
| `TOIT` | 0 zinc et lucarnes, 1 tuiles, 2 toit-terrasse, 3 pignon sur rue avec œil-de-bœuf |
| `ARC` | 0 fenêtres droites, 1 fenêtres en arc |
| `VOLETS`, `BALCON`, `FLEURS` | volets ; balconnets ou balcon filant au 1er ; jardinières |
| `BOUTIQUE` | 0 vitrine et porte, 1 vitrine sur toute la largeur, 2 porche |
| `MUR`, `VOLET`, `BOIS`, `CADRE`, `PORTE` | couleurs de l'enduit, des volets, de la devanture, des encadrements et de la corniche, de la porte |
| `enseigne`, `store` | texte du bandeau (écrit par le jeu), couleur des rayures du store (sans store si vide) |

Le bandeau de l'enseigne reste vide dans l'image : chaque jeu y écrit son texte, de jour comme de nuit.

## Fabriquer les images
Depuis ce dossier, après `npm ci` (session cloud : `CHEMIN_CHROMIUM=/opt/pw-browsers/chromium`) :

1. `node decor.mjs essai` puis `node rendre.mjs travail/liste.json` : un aperçu en quelques secondes par immeuble.
2. `node decor.mjs fin` puis `node rendre.mjs travail/liste.json` : les vraies images, de face, jour et nuit (la nuit ne garde que les fenêtres et vitrines allumées). Une à deux minutes par immeuble sans carte graphique ; on peut couper la liste en quatre et lancer quatre calculs à la fois.
3. `python3 planche.py` : range tout dans `public/jeux/course-du-rat/facades.webp` et `facades-nuit.webp`, et écrit `src/components/course-du-rat/facades.ts` (place, taille et enseigne de chaque façade). `travail/` n'est pas gardé dans le dépôt.

Un nouvel immeuble : une ligne de plus dans `immeubles.json`, puis les trois étapes. Le jeu le prend tout seul.

## Dans La course du rat
Les façades longent la rue, en vraie perspective : `dessinerFacade` (`src/components/course-du-rat/moteur.ts`) pose l'image tranche par tranche, chacune à sa profondeur. Le store fait partie de l'image : rien ne dépasse du mur, pour que la vue reste dégagée (le PO, 22/12). Les lampadaires et les arbres s'effacent tout près de la caméra. La nuit (mode sombre), la façade passe dans l'ombre et les fenêtres allumées gardent leur lumière. Tant que les images ne sont pas arrivées, la rue se dessine en aplats comme avant.

## Ailleurs
Les mêmes images, posées de face côte à côte, font une rue entière en toile de fond (accueil d'un jeu, page d'attente). Les pièces du modèle (fenêtre, volets, balcon, lucarne, cheminée, devanture) se reprennent pour un décor différent : une façade de comptoir, un immeuble de bureaux pour le contrôleur, une tour.
