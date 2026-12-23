# Les loges

Chacun a sa pièce en 3D : sa figurine y vit, son compagnon la suit, ses vrais trophées s'y posent, et on passe d'une loge à l'autre par un couloir. Prototype du 23/12/2026, sans aucun lien avec le site : rien n'est modifié ailleurs que dans ce dossier.

## Ce qu'on peut faire
- **Vivre** : toucher un meuble (18 gestes : s'asseoir, dormir, jouer, cuisiner, danser…), une lampe, un trophée, la figurine, le compagnon ou le sol. Laissée seule, la figurine s'occupe.
- **Aménager** : 142 objets (dont 8 meubles rares du Bazar), 14 ambiances toutes faites, murs, sols, trois heures de la journée, 24 compagnons (dont 15 du Bazar, qui grandissent en trois étapes). On glisse, on tourne, on recolore, on range ; annuler et refaire. Un objet se pose au sol, au mur, au plafond ou sur un autre meuble, qu'il suit.
- **Trophées** : 13 trophées, en bronze, argent ou or selon les scores. Un trophée pas encore gagné montre où on en est et ne se pose pas.
- **Le couloir** : une porte par personne, à ses couleurs. On entre, on visite, on fait coucou : les deux figurines se rejoignent et la vue s'approche. L'hôte apprend en rentrant qui est passé. Un panneau « Nouveau » pend à la porte de ceux chez qui quelque chose a changé depuis la dernière visite.

Ordinateur : panneau à droite, on tire une vignette dans la pièce, molette, clavier (R tourne, flèches, Suppr, Ctrl+Z, E). Téléphone : la vue suit la figurine, le panneau monte du bas, l'objet tenu flotte au-dessus du doigt, deux doigts pour tourner et zoomer.

## Lancer
```
node construire.mjs            → dist/ (à servir par n'importe quel serveur de fichiers)
node outils/verifier.mjs       les essais, dans un vrai navigateur (amenagement, vie, cadres, secours, memoire, lecture)
node outils/captures.mjs <dossier>
node outils/photos.mjs            la photo de chaque loge, si une loge a changé
node outils/decors.mjs            quatre loges en décors pour le photomaton (src/cuisson.ts, outils/decors.py ; dans decors/, hors du dépôt)
node outils/loge.mjs <ambiance>   regarder une ambiance        node outils/planche.mjs   tous les meubles
node outils/vignettes.mjs [rayon] recalculer les vignettes
npx tsc -p tsconfig.json
```
Les modèles du Bazar viennent de `../bazar/modeles` (branche `claude/explo-bazar`) ou du dossier commun du projet ; `node outils/raretes.mjs` recopie leurs fiches.

Aucune dépendance ajoutée : esbuild et Playwright sont déjà ceux du site. Ajouter un meuble : `MODELER.md`.

## Comment c'est fait
| Fichier | Rôle |
|---|---|
| `src/monde.ts` | Les règles, sans navigateur : place, collisions, murs, chemin, validation d'une loge |
| `src/moteur.ts`, `src/decor.ts` | Le rendu (WebGL2, sans bibliothèque), la pièce, les lumières |
| `src/vie.ts` | La figurine et le compagnon : où aller, quoi faire, comment bouger |
| `src/meubles/` | 134 objets modelés en code, sans fichier à télécharger, et les 8 du Bazar (`raretes.ts`), téléchargés seulement s'ils sont dans la pièce |
| `src/pieces.ts`, `src/raretes.json` | Les modèles du Bazar, animés pièce par pièce |
| `src/ambiances.ts`, `src/profils.ts` | Les 14 loges prêtes, les profils et scores fictifs |
| `src/couloir.ts`, `src/app.ts` | Le couloir, l'interface |
| `src/plat.ts`, `src/parler.ts`, `src/carnet.ts` | La loge sans 3D, la loge en mots, ce qu'on retient des visites |

Les figurines, leurs visages, les affiches, les portraits et les couleurs sont ceux du site. Les 8 compagnons sont recalculés en 3D depuis leurs sculptures (`compagnons/`).

## Quand la 3D n'est pas là, ou s'en va
- **Pas de 3D** (iPhone en mode isolement, très vieux téléphone) : `src/plat.ts` montre la photo de chaque loge et un couloir en images. On visite, on fait coucou, on voit ce qui est nouveau ; on n'aménage pas. Sur le site, la photo se prend en fermant « Aménager » (`photo()` dans `app.ts`) et s'enregistre avec la loge ; elle peut aussi servir d'image au profil. Pour l'essayer : toucher son portrait, puis « Voir sans la 3D ».
- **Safari reprend la 3D** (`webglcontextlost`) : la loge se rouvre au même endroit, dans le même mode, et on peut encore annuler. Trois fois en une minute : la photo prend le relais, avec un bouton « Essayer la 3D ».
- **Arrière-plan** : un meuble tenu revient à sa place, le son se tait, rien ne se dessine.
- **Mémoire** : en changeant de loge, on rend les meubles, les modèles et les images de la précédente. Après dix visites : 35 Mo, contre 121 avant ce ménage.
- **Démonter** : `demarrer()` rend `arreter()`, qui coupe tout (écoutes, boucle, 3D). C'est ce qu'un composant React appelle en partant.

## Sans la souris, sans l'écran
Un vrai bouton invisible est posé sur chaque chose de la pièce et chaque porte. Tab y entre, les flèches passent de l'un à l'autre, Entrée s'en sert. En aménageant : Entrée choisit, les flèches poussent, R tourne, Suppr range, et la place de l'objet se dit à voix haute. La loge se décrit en deux phrases (`src/parler.ts`), les couleurs ont un nom. Contrôle automatique (axe, WCAG 2.2 AA) sans défaut sur chaque écran, avec et sans 3D.

## Vitesse
Mesuré sans carte graphique : 0,9 à 1 Mo à la première visite, 38 à 46 dessins et 230 000 à 330 000 triangles par image, 0,3 à 1,9 ms de calcul par image. Les ombres des meubles ne sont recalculées que si un meuble bouge ; la netteté baisse toute seule si l'appareil peine. **Pas encore essayé sur un vrai iPhone ni dans Safari.**

## Pour le mettre sur le site
Complexité moyenne à forte, en trois étapes :
1. Une table `loge` (une ligne par compte, la pièce en JSON, environ 3 Ko) et une table `visite` (qui, chez qui, quand, coucou ou non) : elle suffit pour « Nouveau » et pour savoir qui est passé. Le serveur refait `valider()` de `monde.ts` : objets connus, à leur place, trophées réellement gagnés.
2. Les scores réels à la place de `profils.ts` : ils existent déjà pour les statistiques et les exploits.
3. L'écran `/profil/<pseudo>/loge`, chargé à la demande ; le moteur peut rejoindre celui des autres jeux en 3D.

## À voir sur un vrai iPhone
Safari n'existe pas dans l'environnement où la maquette a été faite : tout ce qui précède est simulé dans Chromium. À essayer, dix minutes suffisent :
1. La fluidité, surtout en glissant un meuble et dans le couloir.
2. Passer sur une autre appli une minute, puis revenir ; verrouiller l'écran, puis revenir.
3. Visiter les dix loges d'affilée : la page ne doit pas se recharger.
4. VoiceOver : balayer dans la pièce, double toucher un canapé.
5. Les bruitages, et le bouton silencieux.

## À décider par le PO
Voir `decisions_po` dans la fiche de la galerie : place de la loge dans le profil, façon d'obtenir les meubles, ce qu'un visiteur peut laisser.
