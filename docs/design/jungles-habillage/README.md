# The Jungles, l'habillage « le grand soir »

Maquette jouable, téléphone et ordinateur : https://claude.ai/artifact/6H9ZDo8163LUP8eq4r4yuE (22/12/2026). **Validée par le PO le 22/12 (« C'est 1000 fois mieux ») et construite sur le site le même jour.**

## Pourquoi
Le PO, 22/12 : « en comparaison visuel avec le reste du site que ce soit l'affiche ou les nominations sont très/ trop basique. Je pense qu'on peut juste mieux habiller le tout la structure en tant que telle est bien ».
Donc : la structure validée le 17/12 reste, seul l'habillage change. Les trois présentations écartées le même jour sont dans `../questions-jungles/`.

## L'idée
Les Jungles sont une cérémonie : tout se passe dans un théâtre. Rideaux d'or, velours bleu nuit, rampe d'ampoules, estrade ronde, et la cloche des awards qui se lève sur la coupe. Même matière que les figurines (vraie 3D).

- **Affiche** (accueil et page The Jungles) : la scène, les neuf figurines, le titre en enseigne d'ampoules. Les trois temps passent en ligne, en bas, avec la date, l'avancement et le bouton rouge. Le gobelin et le chat gardent leurs phrases (toucher l'affiche passe à l'autre).
- **Édition finie** (2025) : le rideau est retombé, la coupe reste sous le projecteur.
- **Questions** : un ton calme par thème et deux ou trois gros objets derrière la figurine (« sobre mais habillé », le PO, 22/12). Titre en Bungee, médaillons d'or pour les thèmes finis, rampe d'ampoules au bord de la barre du bas. Champ, mur, assiette et boutons à la même place.
- **Nommés** : même décor que le thème, chaque nommé dans un cadre d'or.
- **Fin** : la scène de l'affiche au-dessus des cartes.

| Thème | Figurine | Ton | Décor |
|---|---|---|---|
| Ton année | nain | ambre | gâteau, ballons, cadeau |
| Musique | gobelin | violet | enceintes, micro, vinyle |
| Séries | chat | pétrole | télé, canapé, lampadaire |
| Anime & manga | parrain | rose | torii, cerisier, tomes |
| Cinéma | randonneur | prune | clap, projecteur, pop-corn |
| Jeux vidéo | coureur | bleu | borne, manette, pièces |
| Culture & internet | gorille | vert | téléphone, livres, bulles |
| Top 2026 | ours | brun et or | marches, coupe, lauriers |
| 2027 | durag | bleu nuit | boule de cristal, fusée, lune |

## Vérifié sur la maquette
Les 41 questions jouées à 390 x 844, 375 x 667, 1280 x 720 et 1440 x 900 : aucun débordement, « Suivant » à la même hauteur partout. Regardé aussi en 820 x 1180. Pas essayé sur un vrai téléphone.

## Sur le site
| Quoi | Où |
|---|---|
| Tous les styles de l'habillage | `src/styles/jungles-soir.css`, hors des calques : il passe devant les autres feuilles |
| Thème, figurine et image | `src/components/jungles/decors.ts`, par le nom du thème (au vote et aux nommés, il manque des thèmes) |
| La scène et les phrases | `src/components/accueil/SceneAffiche.tsx` |
| Les images | `public/bande/jungles/`, toujours par `imageSoir()` |

- **Cinq formes de la scène**, une seule chargée : `scene-debout` (ordinateur), `scene-large` (tablette, très grand écran), `scene-couche` (téléphone), `scene-courte` (accueil d'un iPhone dans Safari : l'affiche, le ticket et les jeux tiennent sans défiler), et la même, à droite du titre, sur un téléphone couché.
- **Mode sombre** : l'habillage est le même, il est déjà foncé.
- La figurine 3D en direct de l'accueil est remplacée par la scène (les modèles 3D servent toujours au profil et aux jeux).
- Les nommés ont maintenant la même disposition que les questions : la page n'est plus vide sur ordinateur.
- `habillage.css` et `habiller.js` ne servent plus qu'à la maquette.
- **Quand les tenues des figurines changent** : refaire les quatre scènes avec `decors/affiche.py`, puis les convertir en WebP (qualité 70) dans `public/bande/jungles/`.

## Refaire les images et la maquette
```
pip install bpy pillow fonttools brotli numpy            # Python 3.13
python decors/affiche.py af-debout.png debout 1100 40     # couche 1200, courte 900, passee 620
python decors/titre.py titre.png 2 1200 48
python decors/themes.py <dossier> 1000 32 0 1 2 3 4 5 6 7 8
node maquette/capturer.mjs site.json 3100 3101             # deux sites en simulation : propositions, nominations
python maquette/construire.py site.json <dossier des png> <sortie>
```

## Taille et poids des images
Chaque image existe en AVIF, et en WebP pour les navigateurs plus anciens.

| Image | Où | Largeur | Écrans fins (`-2x`) |
|---|---|---|---|
| `scene-debout` | ordinateur | 1000 | 1600 |
| `scene-large` | tablette, très grand écran | 1200 | 1800 |
| `scene-couche` | téléphone, écran de fin | 1120 | la même |
| `scene-courte` | accueil d'un téléphone court | 1120 | la même |
| `rideau` | édition finie | 600 | 1200 |
| `enseigne` | titre en ampoules | 900 | la même |

Une scène refaite se calcule avec `decors/affiche.py` (`debout 1600`, `couche 1800`, `courte 1400`, `passee 1200`, 64 passes : 4 à 8 minutes chacune sans carte graphique), puis se convertit : AVIF qualité 50, WebP qualité 68 à 70. Accueil sur un téléphone moyen simulé : scène affichée en 2 s environ (limite : 2,5 s).

Sur ordinateur sans compte, l'affiche est seule sur la page The Jungles : elle garde la forme de la scène, au milieu.
