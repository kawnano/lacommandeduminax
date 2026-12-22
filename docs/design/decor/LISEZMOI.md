# Le kit de décor : une rue de ville en vraie 3D

Une rue entière en jouet, de la même matière que les figurines (plastique lisse, bords arrondis, couleurs franches), construite par le code et dessinée en direct en WebGL : immeubles, chaussée, trottoirs, mobilier, obstacles et billets. Première utilisation : La course du rat.

## Pourquoi en vraie 3D
Le PO, 22/12, sur des façades calculées en images puis posées en perspective : « il n'y a pas assez de profondeur, on voit que c'est des images ». Les immeubles sont donc de vrais volumes : stores, balcons, corniches, toits et pignons dépassent, et la lumière tourne avec eux. Autres consignes du même jour : les trois couloirs restent au centre de tout, trottoirs étroits, peu d'arbres et de lampadaires, rien ne doit cacher la vue. Puis, sur la rue 3D (« on y est beaucoup plus proche de ma vision ») : des couloirs plus larges pour laisser respirer le jeu, une suite sans à-coup, des obstacles plus mignons et plus variés, des figurines qui bougent vraiment.

## Les fichiers
| Fichier | Rôle |
|---|---|
| `src/components/jeux/decor3d/maillage.ts` | Construire un maillage : boîtes aux bords arrondis, boules, prismes (debout, couchés ou à plat). Sans navigateur. |
| `src/components/jeux/decor3d/immeubles.ts` | Un immeuble au hasard : largeur, étages, couleurs, toit (zinc et lucarnes, tuiles, terrasse, pignon sur rue), volets, balcons, fleurs, chaînages de pierre, boutique, étalage, store rayé, enseigne. Couleurs et enseignes en tête du fichier. |
| `src/components/jeux/decor3d/objets.ts` | Les objets, avec leurs variantes. À sauter : pile de factures, caisse « URGENT », barrière basse de chantier, cartons. À passer dessous : barrière de péage, banderole « CONTRÔLE », portique de chantier. À éviter : guichet des impôts, kiosque à journaux, distributeur de billets, et trois fourgons (fisc, huissier, trésor). À ramasser : billet, carte « cote en hausse ». Mobilier : lampadaire, arbres (dont un en fleurs), plaque d'égout. Et le morceau de rue de 12 qui se répète sans couture. |
| `src/components/jeux/decor3d/lettres.ts` | La texture des mots : enseignes et mots des objets. Un mot de plus = une ligne dans `ENSEIGNES` ou `ETIQUETTES`. |
| `src/components/jeux/decor3d/atelier.ts` | L'atelier en arrière-plan qui construit les variantes d'immeubles pendant que le jeu tourne. |
| `src/components/jeux/decor3d/rue.ts` | La rue en WebGL 2 : ciel, chaussée, sol, immeubles, objets, ombres douces, jour et nuit (fenêtres, vitrines, enseignes et lampadaires allumés, lumière des lampadaires sur la chaussée), brume au loin. |
| `src/components/jeux/figurines-articulees.ts` | Les figurines articulées qui se dessinent dans la même toile (voir `docs/design/modeles/LISEZMOI.md`). |

## Sans couture
Tout naît au-delà de la brume (`BRUME.fin`, 62) : immeubles, obstacles et mobilier apparaissent fondus dans le ciel, jamais d'un coup. Les plaques d'égout, lampadaires et arbres sont rangés par leur numéro dans le monde : ils ne changent jamais de place. Les immeubles du fond (au-delà de 40, déjà dans la brume) sont dessinés sans arrondis. Les variantes se construisent dans l'atelier, en arrière-plan : la page n'a qu'à les poser sur la carte graphique, une par image au plus.

## S'en servir dans un autre jeu
Une toile WebGL : `creerRue3D(toile, { facade, voie, route })`, puis à chaque image `dessiner(camera, dist, scene, ambiance)`. La caméra est celle d'une perspective simple (X = W / 2 + x F / D, Y = HZ + (camH - y) F / D, D = z + camD). `scene` dit quels immeubles sont où (`largeurs` donne la longueur de chaque variante), quels objets poser (`modeles.factures[2]`, `modeles.billet`…, avec leur place, leur rotation et leur taille), les ombres et les lampadaires allumés. Les figurines articulées se dessinent ensuite dans la même toile, avec la même caméra. Exemple complet : `src/components/course-du-rat/moteur.ts` (`sceneRue`, `poseRat`).

Sans carte graphique (rendu par le processeur), ou si l'appareil n'arrive pas à suivre, la course retombe sur l'ancienne rue dessinée en 2D. `?rue3d` dans l'adresse force la 3D (captures, essais).

## Ajouter de la variété
Une couleur, une enseigne ou une forme de toit de plus dans `immeubles.ts` : chaque partie tire 28 variantes parmi toutes les combinaisons. Un obstacle de plus : une fonction de plus dans `objets.ts`, ajoutée à sa famille dans `modeles()`. Il doit garder la forme de sa famille : bas (moins de 0,5) pour sauter, barre à partir de 1 pour glisser dessous, bloc ou véhicule pour changer de couloir.
