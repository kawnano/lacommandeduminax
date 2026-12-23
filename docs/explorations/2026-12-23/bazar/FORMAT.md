# Le format des objets 3D du Bazar

Compagnons, lunettes, chapeaux, objets portés, meubles, socles : un seul format, celui des figurines du site. Tout moteur du site qui sait dessiner une figurine sait dessiner un objet.

## Un objet = un fichier et une fiche
| Quoi | Où |
|---|---|
| Le modèle | `modeles/<id>.corps` |
| Sa vignette (fond transparent, 320 x 320) | `vignettes/<id>.webp` |
| Sa fiche (nom, rayon, collection, pièces, animations) | `catalogue.json`, un objet par ligne |
| Sa sculpture, d'où sort le modèle | `objets/<id>.glsl` |

Dans le dépôt : `docs/explorations/2026-12-23/bazar/` (branche `claude/explo-bazar`). Copie prête à servir : `/mnt/project-files/explorations-2026-12-23/bazar/`.

## Le fichier `.corps`
Exactement celui de `public/bande/corps/` : `deballer` (`src/components/jeux/figurines3d.ts`) le lit sans changement ; couleurs, brillance, ombres et lumière sont dans les points.
**En plus**, à la toute fin du fichier décompressé : une colonne d'un octet par point, le **numéro de pièce** (0 : le corps, 1, 2… : les pièces mobiles). Les moteurs actuels l'ignorent : l'objet s'affiche immobile. Pour l'animer :

```ts
const o = new Uint8Array(await new Response(flux.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
const n = new DataView(o.buffer).getUint32(0, true);
const pieces = o.subarray(o.length - n);          // la pièce de chaque point
```

## Repère
Celui de la sculpture des figurines : x vers la gauche de l'objet, y vers le haut, z vers l'avant, 1 = 0,4 figurine environ (une figurine mesure 2,3).
Du fichier à la sculpture : `x * K`, `y * K + C`, `z * K`, avec `K = 0.8889`, `C = 1.27778` (le même décalage que les figurines : posés au même endroit, une figurine et un meuble ont les pieds au même niveau, y = 0 en sculpture).

| `repere` de la fiche | Où est l'objet dans son fichier | Pour le poser |
|---|---|---|
| `sol` (compagnons, meubles, socles) | posé en y = 0, centré en x = z = 0, l'avant vers +z | tel quel ; `sol: [largeur, profondeur]` donne sa place au sol |
| `yeux` (lunettes) | sur le visage de la figurine de base | `ajustements.json` → `<figurine>.yeux` |
| `crane` (chapeaux) | bord du chapeau centré en (0, 1.66, -0.03), rayon 0,47 | `ajustements.json` → `<figurine>.crane` |
| `cou` (nœuds, médailles) | devant le cou de la figurine de base | `ajustements.json` → `<figurine>.cou` |
| `dos` (ailes, sacs) | accroché au dos de la figurine de base | `ajustements.json` → `<figurine>.dos` |

`ajustements.json` donne pour chaque figurine et chaque repère une matrice 4 x 4 (colonnes, repère de la sculpture) : `place = tete * ajustement * sculpture`. Une seule sculpture par objet, un seul réglage par figurine : un nouveau chapeau va tout de suite sur tout le monde.

## Les pièces et les animations
Dans la fiche :
```json
"pieces": { "1": { "nom": "bras droit", "pivot": [-0.2, 0.62, 0.02] }, "3": { "nom": "yeux", "pivot": [0, 0.985, 0.4], "parent": 4 }, "4": { "nom": "tête", "pivot": [0, 0.7, 0] } },
"anims": { "repos": [["4", "rz", 3, 2.4]], "joie": [["tout", "y", 0.25, 0.5, 0, 0, "saut"], ["1", "rx", 40, 0.25]] }
```
Une animation est une liste de mouvements `[pièce, canal, amplitude, durée du cycle (s), départ (0 à 1), valeur de base, forme]`.
Pièce : son numéro, ou `"tout"`. Canal : `rx ry rz` (degrés, autour du pivot), `x y z` (déplacement), `s sx sy sz` (grossissement ajouté à 1). Forme : `sin` (par défaut), `saut` (0 vers 1, rebondit), `tour` (de 0 à 1 puis recommence), `coup` (une impulsion brève par cycle).
Le code qui les joue : `moteur/mouvement.ts` (sans navigateur, une centaine de lignes) : `poserPieces(fiche, "joie", t)` rend une matrice par pièce. Les yeux clignent tout seuls.

Animations prévues pour chaque compagnon : `repos`, `marche`, `joie`, `special` (la sienne propre), `dodo`.

## Numéros de matière (pour sculpter)
La matière `m` appartient à la pièce `floor(m / 10)`. Compagnons : 1 à 9 corps, 11 à 19 bras droit (x négatif), 21 à 29 bras gauche, 31 yeux, 32 reflet des yeux, 41 à 49 tête, 51 et plus : ce qu'on veut (ailes, queue, objet qui tourne). Chaque matière utilisée doit apparaître sous la forme `m==N` dans `mat()`.
```
node outils/apercu.mjs <id>            quatre angles en 6 secondes  → /tmp/bazar/<id>.png
SUR=nain node outils/apercu.mjs <id>   posé sur une figurine
node outils/cuire.mjs <id>             le modèle du site, environ une minute
```

## Ce qui est prêt à prendre

| Quoi | Où |
|---|---|
| Où poser un objet sur chaque figurine | `ajustements.json` (écrit par `outils/exporter.mjs` d'après `moteur/morphologies.ts`) ; `oter` : les couleurs à cacher sous des lunettes |
| La figurine quand elle met un chapeau | `figurines/<id>-nu.corps` à la place de son corps habituel : pour le Roi gobelin et L'IA avec tout chapeau (`nu: true`), pour le Rat et l'Ours seulement si le chapeau a `couvre: true` (`nu: "couvre"`). Refaits par `outils/tetes-nues.mjs` |
| Poses, victoires, entrées en scène, mines | `moteur/gestes.ts` : des formules `faire(geste, avancement, secondes)`, valables pour toutes les figurines ; `poserFigurine` (`moteur/scene.ts`) en fait des matrices |
| Auras et fonds de profil | `moteur/gestes.ts`, avec les volumes `fx-*` |
| Tout ensemble, vivant | `moteur/plateau.ts` : `creerPlateau(toile, …)` puis `mettre(figurine, tenue)`, `jouer(geste)`, `dessiner(ms, dt)` |
