# Le film « La Commande du Minax »

Une fausse bande-annonce de blockbuster, très sérieuse, pour un simple colis. 30 plans, 1 min 37. Le PO a demandé le 23/12 d'animer les 30 premières secondes (plans 1 à 9) : c'est la scène pilote.

**L'idée.** Le colis est au nom du Minax (le PO, 23/12 : « c'est la commande du minax, pas le nain »). Personne ne sait qui c'est, donc tout le monde prétend que c'est lui. À la dernière seconde, le vrai Minax vient chercher sa commande : une ombre immense, puis un éclair, et c'est le Dealer (le PO, 23/12). Il ne ment jamais avant : au plan 7, il est le seul à se taire et nous fait un clin d'œil.

Le texte du film (action, répliques, caméra, son, durées) est dans `page/film.js`, une seule source pour la page et pour la suite.

| Fichier | Rôle |
|---|---|
| `page/` | La page à feuilleter : lecteur qui joue le film en images, puis le découpage. Il lui faut les images dans `page/i/`. |
| `outils.py`, `kit.py` | La caméra de cinéma (2:1), la pluie, le colis, les bandages, et la reprise des décors des affiches de jeux. |
| `livraison.py` | Plans 01 à 09 : la montagne, la porte, le titre. |
| `poursuite.py` | Plans 10 à 17 : la rue, le stade, le bureau, la ruelle, la Tierlist. |
| `fin.py` | Plans 18 à 29 : la tour, la bataille, The Jungles, l'ombre, le Dealer. |
| `anim.py`, `visage.mjs` | L'animation : les acteurs (expressions qui glissent, paroles, clignements), les courbes de temps, la pluie qui tombe. |
| `pilote.py` | Les plans 1 à 9 animés, sur les décors de `livraison.py`. |
| `voix.py`, `son.py`, `montage.py` | Les voix provisoires, les bruits et la musique, puis la vidéo avec ses sous-titres. |

```
pip install bpy pillow                 # Python 3.13, et esbuild dans node_modules
python3 livraison.py 02                # un brouillon, quelques secondes
python3 livraison.py 02 fini           # l'image du storyboard, 30 à 60 secondes
```
Pour la scène pilote :
```
python3 pilote.py 05 images=0,24,48 large=640 grains=4 dossier=/tmp/film/ap   # quelques images d'un plan
python3 pilote.py large=1152 grains=5                                        # les 754 images, environ 1 h (reprend où il s'est arrêté)
python3 voix.py ; python3 son.py ; python3 montage.py /tmp/film/pilote.mp4
```
Les images sortent dans `/tmp/film/plans/`. Celles du storyboard sont gardées dans les fichiers du projet, dossier `film/`.

À savoir : le plan 23 du film (la bataille) est un écran noir, sans image ; le numéro d'un plan et celui de son image se décalent donc d'un à partir de là.
