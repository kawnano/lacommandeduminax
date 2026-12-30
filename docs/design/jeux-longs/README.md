# Jeux solo plus longs : cinq pistes

Le PO, 30/12 : « commencer à réfléchir à des jeux solo plus longs avec une histoire ou des levels, par exemple un jeu d'horreur ou un jeu de plateforme », et « explorer d'autres DA en gardant les persos ». Ce sont des pistes à comparer : rien n'est construit, rien ne va sur le site avant son choix.

- La page : `page/index.html` (publiée en privé pour le PO).
- Les images : `atelier/`, calculées avec les vraies figurines.

| Jeu | Genre, héros | DA | Niveaux | Durée visée | Travail |
|---|---|---|---|---|---|
| **Rien derrière toi** | horreur, le Randonneur et L'IA | console de 1998 : gros pixels, brouillard | 6 nuits | 1 h 15 | petit |
| **Un long hiver** | plateforme, l'Ours | une par rêve : encre, pixels, bande dessinée, vitrail, quatre à dessiner | 8 rêves, 24 niveaux | 4 h | gros, par morceaux |
| **Les tours qui marchent** | aventure, le Roi gobelin | ligne claire | 7 tours | 2 h 30 | gros |
| **Le Nain n'est pas d'accord** | conte à énigmes, le Nain | livre animé en papier | 10 doubles pages | 1 h 30 | moyen |
| **Tout le monde ment** | enquête, le Parrain | gravure en noir et blanc, le rouge sur un mensonge | 5 wagons | 2 h | moyen, beaucoup de texte |

Durées et travail : nos estimations. Histoires, règles et fins : dans la page.

**Recommandation** : une première nuit jouable de Rien derrière toi, puis Un long hiver, un rêve à la fois.

## Ce qui les distingue de ce qui existe
- Les neuf vies : montée sans fin, pour un score. Un long hiver a des niveaux, une histoire, une arrivée.
- La tour du Roi gobelin : jeu de gestion. Les tours qui marchent : même héros, autre genre.
- Le sommet (R&D, 18/12, sans réponse) : la fée IA qui se trompe y servait un jeu d'escalade. Rien derrière toi reprend cette idée pour faire peur.

## Ce qu'on a regardé
- Horreur en peu de facettes : cacher la chose fait plus peur que la montrer ([GamesRadar](https://www.gamesradar.com/games/survival-horror/indie-devs-discuss-why-low-poly-works-so-well-for-horror-i-actually-think-those-limitations-encourage-weird-unique-compromises)).
- Horreur sur téléphone : les jeux de salon portés tels quels ratent, les coupures cassent la peur ([PocketGamer.biz](https://www.pocketgamer.biz/screams-on-screens-the-unrealised-potential-of-horror-in-mobile-gaming)). D'où des nuits courtes, et peu de commandes.
- Livre animé : tirer et plier au doigt marche très bien, la marche lente et l'énigme mal expliquée lassent ([Tengami, GamesRadar](https://www.gamesradar.com/tengami-review)).
- Aventure à histoire : cinq heures semblent courtes, mais les passages répétitifs se remarquent ([Planet of Lana II, Neowin](https://www.neowin.net/amp/planet-of-lana-ii-review-gorgeous-sci-fi-adventure-that-ends-too-soon/)).

## Refaire une image
Blender par Python, comme l'atelier des affiches (`docs/design/affiches-jeux/atelier/`), dont on reprend `studio.py`.
```
python3.13 -m venv /tmp/b3d && /tmp/b3d/bin/pip install bpy pillow numpy scipy OpenEXR
cd docs/design/jeux-longs/atelier
BROUILLON=1 /tmp/b3d/bin/python horreur.py jeu   # quelques secondes, moitié moins large → /tmp/longs/
/tmp/b3d/bin/python enquete.py                   # taille finale, environ une minute par image
```
`rendus.py` calcule la scène une fois et en sort les couches (lumière, couleur, relief, distance) ; chaque style redessine l'image à partir d'elles. Un nouveau style = une fonction qui prend ces couches.

Pas encore prouvé : ces styles sont calculés à l'avance. En jeu, il faudra les refaire dans la carte graphique du téléphone. Le plus simple est celui de l'horreur ; la gravure et le vitrail sont à essayer avant de s'engager.
