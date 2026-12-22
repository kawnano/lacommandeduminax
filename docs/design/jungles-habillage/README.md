# The Jungles, l'habillage « le grand soir »

Maquette jouable, téléphone et ordinateur : https://claude.ai/artifact/6H9ZDo8163LUP8eq4r4yuE (22/12/2026). **En attente de l'avis du PO : rien n'est construit sur le site.**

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

## Pour construire
- `habillage.css` se pose par-dessus les styles du site ; `habiller.js` montre les quelques changements de balises (`Affiche.tsx`, `Animateur.tsx`, `Nommes.tsx`, `FinNominations.tsx`, page The Jungles).
- `images/` : les décors prêts (0,6 Mo en tout, un seul décor chargé par thème, environ 20 Ko).
- Mode sombre : pas traité, à régler à la construction (les tons sont déjà foncés).
- `bungee.woff2` n'a pas le Œ : l'ajouter (« Œuvre de l'année »). La maquette écrit « OE ».
- Accueil au téléphone : la carte est plus haute, le carrousel des jeux est un peu réduit (8,75rem).
- La figurine 3D en direct de l'accueil est remplacée par la scène.
- Neige et guirlande de saison : inchangées.
- **Défaut du site actuel** : sur ordinateur, `Nommes` tombe dans la grille à deux colonnes de `.questionnaire` sans zones ; les nommés sont serrés à droite et le milieu est vide. À corriger même sans l'habillage.

## Refaire les images et la maquette
```
pip install bpy pillow fonttools brotli numpy            # Python 3.13
python decors/affiche.py af-debout.png debout 1100 40     # couche 1200, passee 620
python decors/titre.py titre.png 2 1200 48
python decors/themes.py <dossier> 1000 32 0 1 2 3 4 5 6 7 8
node maquette/capturer.mjs site.json 3100 3101             # deux sites en simulation : propositions, nominations
python maquette/construire.py site.json <dossier des png> <sortie>
```
