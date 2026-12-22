# Le kit de décor : une rue de ville en vraie 3D

Des immeubles en jouet, de la même matière que les figurines (plastique lisse, bords arrondis, couleurs franches), construits par le code et dessinés en direct en WebGL. Première utilisation : la rue de La course du rat.

## Pourquoi en vraie 3D
Le PO, 22/12, sur des façades calculées en images puis posées en perspective : « il n'y a pas assez de profondeur, on voit que c'est des images ». Les immeubles sont donc de vrais volumes : stores, balcons, corniches, toits et pignons dépassent, et la lumière tourne avec eux. Autres consignes du même jour : les trois couloirs restent au centre de tout, trottoirs étroits, peu d'arbres et de lampadaires, rien ne doit cacher la vue.

## Les fichiers
| Fichier | Rôle |
|---|---|
| `src/components/jeux/decor3d/maillage.ts` | Construire un maillage : boîtes aux bords arrondis, boules, prismes. Sans navigateur. |
| `src/components/jeux/decor3d/immeubles.ts` | Un immeuble au hasard : largeur, étages, couleurs, toit (zinc et lucarnes, tuiles, terrasse, pignon sur rue), volets, balcons, fleurs, chaînages de pierre, boutique, étalage, store rayé, enseigne. Couleurs et enseignes en tête du fichier. |
| `src/components/jeux/decor3d/rue.ts` | La rue en WebGL 2 : ciel, sol au-delà des façades, immeubles, jour et nuit (fenêtres et vitrines allumées, enseignes qui brillent), brume au loin. Les immeubles du fond sont dessinés sans arrondis (dix fois moins de triangles). |

## S'en servir dans un autre jeu
Une toile WebGL derrière la toile du jeu : `creerRue3D(toile, { facade })`, puis à chaque image `dessiner(camera, dist, poses, ambiance)`. La caméra est celle d'une perspective simple (X = W / 2 + x F / D, Y = HZ + (camH - y) F / D, D = z + camD) ; `poses` dit quel immeuble est où, de chaque côté (`largeurs` donne la longueur de chaque variante). Le jeu dessine par-dessus, en 2D, ce qui est plus près que la ligne des façades. Exemple complet : `src/components/course-du-rat/moteur.ts`. Sans WebGL 2, la course retombe sur l'ancienne rue en aplats.

## Ajouter de la variété
Une couleur, une enseigne ou une forme de toit de plus dans `immeubles.ts` : chaque nouvelle partie tire 28 variantes au hasard parmi toutes les combinaisons.
