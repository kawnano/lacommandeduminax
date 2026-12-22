# La boîte à modèles : ce que tout jeu peut reprendre

Le PO, 22/12 : « toutes les figurines et assets qu'on fait sont disponibles à utiliser dans n'importe quel jeu ». Ce fichier dit ce qui existe, où, et comment s'en servir. Un nouveau modèle se range ici, pas dans le dossier d'un jeu.

## Figurines
| Quoi | Où | Pour s'en servir |
|---|---|---|
| Les modèles sculptés (les 9 de base, Rat, Contrôleur, Arbitre, Troll, Livreuse, IA, Figurine d'or, Père Noël, figurine de base) | `docs/design/comptoir/figurines/*.glsl` | Mode d'emploi : `docs/design/comptoir/figurines/LISEZMOI.md` |
| Les figurines en 3D légère, tenue normale et de Noël | `public/bande/corps/<id>(-noel).corps` | `adresseCorps(id, habit)` de `src/components/jeux/figurines3d.ts` |
| La figurine animée : grosse tête, jambes qui marchent, saut écrasé, tête qui regarde | `src/components/jeux/figurines3d.ts` | `creerRendu3D(toile)`, puis `charger(adresseCorps(id))`, `effacer(...)` à chaque image et `dessiner({ modele, proportions, x, y, angle, jA, jB, ... })`. Exemple complet : `src/components/lucarne/scene.ts` |
| Comment chaque figurine s'anime (cou, hanche, taille de la tête) | `src/lib/figurines-animees.ts` (`PROPORTIONS`) | Sans navigateur : les règles d'un jeu peuvent s'en servir sur le serveur (collisions) |
| Têtes, portraits, figurines entières en image | `public/bande/` | Toujours par `imageBande()` / `portraitFigurine()` de `src/lib/figurines.ts` (cache) |
| Objets du Bazar (lunettes, poses, compagnons, auras) | `docs/design/navigation/objets-3d/` | Ils se posent sur n'importe quelle figurine |

Pour une nouvelle figurine animée : son modèle (`cuire-corps.mjs`), puis une ligne dans `PROPORTIONS`. Une tête enfoncée dans les épaules (le Gorille) garde `tete: 1`.

## Décors
| Quoi | Où | Pour s'en servir |
|---|---|---|
| Immeubles de ville en jouet, de jour et de nuit (14 façades) | `docs/design/decor/` | Mode d'emploi : `docs/design/decor/LISEZMOI.md`. Une ligne de réglages = un immeuble |

## Encore dans un seul jeu (à ranger ici quand un autre jeu en a besoin)
- La lucarne : les objets des pouvoirs (tour, valise, colis, bras du troll, neige) et le stade de nuit, dessinés par le code dans `src/components/lucarne/scene.ts` et `decor.ts`.
- La course du rat : le Rat et le Contrôleur courent en images précalculées (`src/components/course-du-rat/poses.ts`), pas avec la figurine animée.
