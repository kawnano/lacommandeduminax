# La boîte à modèles : ce que tout jeu peut reprendre

Le PO, 22/12 : « toutes les figurines et assets qu'on fait sont disponibles à utiliser dans n'importe quel jeu ». Ce fichier dit ce qui existe, où, et comment s'en servir. Un nouveau modèle se range ici, pas dans le dossier d'un jeu.

## Figurines
| Quoi | Où | Pour s'en servir |
|---|---|---|
| Les modèles sculptés (les 9 de base, Rat, Contrôleur, Arbitre, Troll, Livreuse, IA, Figurine d'or, Père Noël, figurine de base) | `docs/design/comptoir/figurines/*.glsl` | Mode d'emploi : `docs/design/comptoir/figurines/LISEZMOI.md` |
| Les figurines en 3D légère, tenue normale et de Noël | `public/bande/corps/<id>(-noel).corps` | `adresseCorps(id, habit)` de `src/components/jeux/figurines3d.ts` |
| Les mêmes, avec un visage qui vit (rire, peur, K.-O., parole…) | `public/bande/visages/<id>(-noel).corps` | `adresseVisage` et `preparerVisage` de `src/components/figurines/visage-jeu.ts`, puis une `humeur` par figurine. Mode d'emploi : `docs/design/expressions/LISEZMOI.md` |
| La figurine animée : grosse tête, jambes qui marchent, saut écrasé, tête qui regarde | `src/components/jeux/figurines3d.ts` | `creerRendu3D(toile)`, puis `charger(adresseCorps(id))`, `effacer(...)` à chaque image et `dessiner({ modele, proportions, x, y, angle, jA, jB, ... })`. Exemple complet : `src/components/lucarne/scene.ts` |
| La même figurine vue en perspective, qui bascule, avec son ombre (le ring du Poids lourd) | `src/components/jeux/figurines-perspective.ts` | `creerFigurines(gl)`, puis `charger(adresseCorps(id, habit))` et `dessiner(...)` avec une pose par figurine à chaque image |
| La figurine articulée : cuisses, genoux, bras, tête et queue qui tournent autour de leurs articulations (course, saut groupé, glissade, chute, coup d'œil en arrière), en perspective, dans une scène 3D | `src/components/jeux/figurines-articulees.ts`, modèles `public/jeux/course-du-rat/rat.corps` et `controleur.corps` | `creerFigurinesArticulees(gl)` (le contexte de la rue 3D), `charger(adresse, RAT)` puis `dessiner(modele, { x, y, z, taille, roulis, lacet, mouvement }, camera, nuit)`. Les modèles sortent de `docs/design/course-du-rat/figurines/cuire.mjs` (sculptures à articulations `coureur-anime.glsl`, `controleur-anime.glsl`). Un nouveau personnage articulé : une sculpture à articulations et un `Squelette`. Exemple : `src/components/course-du-rat/moteur.ts` |
| Comment chaque figurine s'anime (cou, hanche, taille de la tête) | `src/lib/figurines-animees.ts` (`PROPORTIONS`) | Sans navigateur : les règles d'un jeu peuvent s'en servir sur le serveur (collisions) |
| Têtes, portraits, figurines entières en image | `public/bande/` | Toujours par `imageBande()` / `portraitFigurine()` de `src/lib/figurines.ts` (cache) |
| Le Gorille haltérophile : trois poses (tient, force, lâche) et l'affiche, en image détourée | `public/jeux/plus-ou-moins/`, scènes dans `docs/design/plus-ou-moins/maquette/modeles/` | `rendre.mjs` refait une pose ou en ajoute une (environ 4 minutes) |
| Un masque de bal moulé sur le visage de chacune des neuf figurines, qui se pose et tombe | `src/components/bal-masque/masques.ts` | Le masque se calcule dans le navigateur à partir du `.corps` ; `VISAGES` dit où sont les yeux. `matriceTete` de `figurines-perspective.ts` pose n'importe quel objet sur une tête animée. Exemple : `src/components/bal-masque/scene.ts` |
| Objets du Bazar (lunettes, poses, compagnons, auras) | `docs/design/navigation/objets-3d/` | Ils se posent sur n'importe quelle figurine |
| Les expressions : 41 visages, parole, regard, clignements, sur toutes les figurines | `src/lib/expressions.ts`, `src/lib/visages.ts`, `src/components/figurines/visage3d.ts` | Mode d'emploi : `docs/design/expressions/LISEZMOI.md` |

Pour une nouvelle figurine animée : son modèle (`docs/design/expressions/nus.mjs` puis `au-repos.mjs`), puis une ligne dans `PROPORTIONS`. Une tête enfoncée dans les épaules (le Gorille) garde `tete: 1`.

## Décors
| Quoi | Où | Pour s'en servir |
|---|---|---|
| Rue de ville en vraie 3D : immeubles en jouet, chaussée, trottoirs, lampadaires, arbres, plaques, jour et nuit | `src/components/jeux/decor3d/` | Mode d'emploi : `docs/design/decor/LISEZMOI.md` |
| Obstacles et objets en jouet, en variantes : factures, caisse, barrières, péage, banderole, portique, guichet, kiosque, distributeur, fourgons, billet, carte | `src/components/jeux/decor3d/objets.ts` | `rue3d.modeles.<famille>[n]`, à poser dans `scene.objets` |
| Égouts : tunnel voûté en briques (rigoles, tuyaux, lampes, par tronçons de 12), jet d'eau, plaque ouverte avec flèches, bouche et couvercle qui saute ; obstacles louches : table de bonneteau, écran crypto et sa pièce, vendeur à l'imperméable, machine à sous | `src/components/jeux/decor3d/egouts.ts` | Un `Maillage` par modèle (`tunnel()`, `bonneteau()`…), à envoyer une fois par `rue3d.poser(m)`, puis dans `scene.objets` ; `scene.sansRue` retire la chaussée. Exemple : `sceneRue` de `src/components/course-du-rat/moteur.ts` |
| Bus de ville (3 livrées, toit à 1,8) et rampe de chantier | `src/components/jeux/decor3d/bus.ts` | `bus(couleur, bande)`, `rampe()`, `LIVREES` |
| Bonus qui brillent : aimant, ticket de cote x2, pot-de-vin (enveloppe de billets) | `src/components/jeux/decor3d/bonus.ts` | `aimant()`, `cote()`, `potDeVin()` ; une `lum` entre 1 et 2 fait briller dans sa propre couleur |
| Outils pour en modeler d'autres : palette jouet, bâtons, pans, axes ; surface tournée (`Maillage.tour`, profil qui tourne autour d'un axe : pièces, bouteilles, lampes) | `src/components/jeux/decor3d/formes.ts`, `maillage.ts` | `baton(m, a, b, r, couleur)`, `pan(...)`, `m.tour(profil, centre, couleur, o)` |
| Vieille ville en vraie 3D, la nuit : maisons, donjons, balcons, tuiles, stores, linge, cheminées, chats, pigeons, sardine, savate, fanions | `src/components/jeux/ville3d/` | `creerMoteur3D(toile)`, `mailler(maille)` pour envoyer un volume (`briques.ts`), `ville.ts` pour les modèles, `dessiner({ objets, figurines, lampes, ronds, ... })` ; les figurines du site s'y posent. Exemple : `src/components/neuf-vies/scene.ts` |
| Scène en plein jour : soleil et ombres portées, ciel, panneaux où l'on écrit, figurines du site sur un support qui bouge (wagon, siège) | `src/components/jeux/plein-jour/` | `creerPleinJour(toile)` rend `null` sans carte graphique ; volumes de `ville3d/briques.ts` ; exemples : `src/components/file/grandhuit/scene.ts`, `src/components/balance/poste/scene.ts` |
| Pour monter une scène en plein jour : la toile et ses pannes, les figurines par leur nom, les confettis, une planche avec image, la démo de l'accueil | `toile.ts`, `troupe.ts`, `pieces.ts`, `panneaux.ts`, `DemoScene.tsx`, au même endroit | `monterToile(hote, { creer, pas, … })`, `creerTroupe(moteur, hauteur)`, `creerPieces(couleurs)`, `ecrirePlanche(…)` |
| Décor vu de face, calé au pixel près sur les vrais boutons de la page : volumes, images à plat (craie, affiches), figurines en entier ou tête seule, lampes, ombres, étincelles | `src/components/jeux/de-face/` | `creerDeFace(toile, { forcer })` rend `null` sans carte graphique ; lire les places dans la page, puis dessiner ; exemples : `src/components/tierlist/salle/` (ardoise, salle de classe, pupitre, pendule), `src/components/nain/mine/` (roche taillée, étais, lanternes, gemmes, pioche, dynamite) |
| Têtes seules des figurines, avec leur visage qui vit | `public/bande/visages/tetes/` | `charger(adresseVisage("tetes/<id>"))`, puis `tete: true` ; faites par `docs/design/expressions/nus-tetes.mjs` |
| Salle de bal la nuit : rideaux, fenêtres, lustre, chandeliers, horloge, parquet en damier avec reflet, projecteur et noir | `src/components/bal-masque/scene.ts`, volumes dans `formes.ts` | `creerScene(toile)` : `placer`, `cercle`, `projo`, `nuit`, `rendre(dt, camera)` |

## Dessins et objets
| Quoi | Où | Pour s'en servir |
|---|---|---|
| Le ballon de foot de l'affiche de La lucarne : 12 pentagones et 20 hexagones vus en 3D, coutures, reflet, qui roule | `src/components/jeux/ballon.ts` | `dessinerBallon(contexte, rayon, roulis)` sur une toile 2D, centré sur l'origine. Exemple : `src/components/lucarne/scene.ts` |
| Vignettes à plat : maillots, drapeaux, monuments, films, séries, vinyles | `src/components/plus-ou-moins/dessins.ts` | `dessiner(["monument", "eiffel"])` rend le SVG |
| Barre et disques de fonte, qui se chargent selon un poids | `src/components/plus-ou-moins/Barre.tsx` | Donner la pose, les disques et les kilos |
| Bruitages de jeu : notes, souffles, écho | `src/components/son/bruitages.ts` | `note(...)` et `souffle(...)` ; exemples : `src/components/neuf-vies/sons.ts`, `src/components/lucarne/sons.ts` |

## Encore dans un seul jeu (à ranger ici quand un autre jeu en a besoin)
- La lucarne : les objets des pouvoirs (tour, valise, colis, bras du troll, neige) et le stade de nuit, dessinés par le code dans `src/components/lucarne/scene.ts` et `decor.ts`.
- La course du rat : les planches 2D du Rat et du Contrôleur (`src/components/course-du-rat/poses.ts`) ne servent plus qu'aux appareils sans carte graphique.
