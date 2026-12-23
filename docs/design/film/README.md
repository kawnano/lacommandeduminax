# Le film « La Commande du Minax »

Une fausse bande-annonce de blockbuster, très sérieuse, pour un simple colis. 29 plans, 1 min 33. Scénario et storyboard proposés le 23/12, à valider par le PO : rien n'est animé.

**L'idée.** Le colis est au nom du Minax (le PO, 23/12 : « c'est la commande du minax, pas le nain »). Personne ne sait qui c'est, donc tout le monde prétend que c'est lui. À la dernière seconde, le vrai Minax vient chercher sa commande ; on ne voit que son ombre.

Le texte du film (action, répliques, caméra, son, durées) est dans `page/film.js`, une seule source pour la page et pour la suite.

| Fichier | Rôle |
|---|---|
| `page/` | La page à feuilleter : lecteur qui joue le film en images, puis le découpage. Il lui faut les images dans `page/i/`. |
| `outils.py`, `kit.py` | La caméra de cinéma (2:1), la pluie, le colis, les bandages, et la reprise des décors des affiches de jeux. |
| `livraison.py` | Plans 01 à 09 : la montagne, la porte, le titre. |
| `poursuite.py` | Plans 10 à 17 : la rue, le stade, le bureau, la ruelle, la Tierlist. |
| `fin.py` | Plans 18 à 28 : la tour, la bataille, The Jungles, l'ombre. |

```
pip install bpy pillow                 # Python 3.13, et esbuild dans node_modules
python3 livraison.py 02                # un brouillon, quelques secondes
python3 livraison.py 02 fini           # l'image du storyboard, 30 à 60 secondes
```
Les images sortent dans `/tmp/film/plans/`. Celles du storyboard sont gardées dans les fichiers du projet, dossier `film/`.

À savoir : le plan 23 du film (la bataille) est un écran noir, sans image ; le numéro d'un plan et celui de son image se décalent donc d'un à partir de là.
