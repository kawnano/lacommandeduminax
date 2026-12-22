# L'atelier des affiches de jeux

Le PO, 22/12 : « je trouve l'affiche du bal masqué exceptionnelle et je voudrais remettre au niveau les autres affiches de jeu que je trouve un peu datées ».

Chaque affiche est une vraie scène en 3D, avec les figurines du site (nouvelles tenues, expressions), éclairée et calculée par Blender, un logiciel libre qui ne tourne que sur la machine qui prépare les images. Le site ne sert que des images.

| Fichier | Rôle |
|---|---|
| `studio.py` | Tout le vocabulaire : caméra, volumes arrondis, matières, lampes, figurines qui prennent la pose, rendu. À lire en entier avant de commencer. |
| `regarder.py <id> [expression]` | Une figurine de face et de côté sur une grille, pour lire où sont ses mains et ses coudes. |
| `figurine.mjs` | Sort une figurine et son expression du code du site (appelé par `studio.py`). |
| `<jeu>.py` | La scène d'une affiche. Exemple de référence : `lucarne.py`. |
| `<jeu>.json` | Son titre, sa police, ses couleurs. |
| `apercu.mjs <jeu>` | L'affiche habillée comme sur le site, aux trois tailles où on la voit. |

```
python3.13 -m venv /tmp/b3d && /tmp/b3d/bin/pip install bpy pillow
/tmp/b3d/bin/python lucarne.py          # brouillon, une dizaine de secondes → /tmp/affiches/lucarne.png
node apercu.mjs lucarne                 # → /tmp/affiches/apercu-lucarne.png
/tmp/b3d/bin/python lucarne.py fini     # les images du site → public/jeux/affiches/
```

L'affiche du Bal masqué garde son propre script (`docs/design/bal-masque/affiche/`) : le PO l'aime telle quelle.

Sur le site : `src/components/jeux/Scene.tsx` montre l'image, `src/styles/affiches-jeux.css` reprend les couleurs des `.json` (`masque` devient `--net` et `--fondu`). Six titres ont leur police à eux, réduite aux lettres du titre (1 à 3 Ko) :
```
/tmp/b3d/bin/pip install fonttools brotli
/tmp/b3d/bin/pyftsubset public/polices/rozha-one.woff2 --text="Le bal masqué" --flavor=woff2 --layout-features='*' --name-IDs='' --output-file=public/polices/titres/bal.woff2
```

Une image « salle » (`rendre(nom, salle=True)`) montre le décor sans les figurines : `CartePartie.tsx` y pose les têtes de ceux qui jouent. Une figurine redessinée : effacer `/tmp/affiches/*.bin`, puis relancer les scènes où elle joue avec `fini` (environ 2 minutes chacune sur 4 cœurs).

Quelques scènes ont leurs propres outils, à reprendre au besoin : `Corps` et `Lot` (`course.py`, plier un corps sans le déchirer, regrouper des immeubles), `pli` et `affiner` (`plus.py`), `bras_leves` et `ciel` (`file.py`), `tete` et `bois` (`tierlist.py`), `capiton` (`contrat.py`), `pieces`, `groupe`, `rond` (`neuf.py`, `nain.py`).

## Ce qui fait une bonne affiche
1. **Une histoire en un coup d'œil** : le geste du jeu, au moment le plus fort, joué par une à trois figurines qui ont une vraie expression et une vraie pose. À 188 px de large, on comprend encore.
2. **L'univers du jeu, pas un autre** : son décor, ses couleurs, sa lumière. Deux affiches côte à côte ne se ressemblent pas.
3. **De la profondeur** : un premier plan, les figurines, un fond qui s'éloigne. Une lumière principale, un contre-jour qui détache les épaules, des ombres au sol. Rien ne flotte.
4. **Un décor habité mais lisible** : trois ou quatre éléments bien modelés, un fond calme derrière les visages. Volumes ronds et lisses, comme des jouets ; pas d'images plaquées, pas de motif peint.
5. **La place des textes** : la pastille occupe le haut (de 4 à 14 % de la hauteur), le titre et sa ligne le bas (à partir de 68 %). Visages et action entre 16 et 66 %.
6. **Des couleurs franches et des visages bien éclairés.** Une affiche sombre reste vive.

Pas de texte dans l'image, sauf s'il fait partie d'un objet (un numéro sur un ticket). Pas d'emoji. Aucun nom réel.
