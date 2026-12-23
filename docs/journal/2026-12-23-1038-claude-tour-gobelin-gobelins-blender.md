# La tour du Roi gobelin : des gobelins plus beaux et plus nets

Le PO (23/12) : « les images des gobelins doivent être meilleures et de meilleure qualité dans le jeu du gobelin » ; précisé ensuite : dans le jeu, pas sur l'affiche.

## Fait
- Tous les gobelins du jeu sont maintenant des images calculées par Blender avec l'atelier des affiches, dans le style de l'affiche validée : la tête et les pieds du Roi (figurine du site, avec ses expressions), tunique de travail, bras posés à la main, coiffe et objet du métier.
- Le Roi : cinq humeurs (vers ses gobelins, devant lui, vers les menaces, rire quand un porteur arrive, colère contre le rat). Les piocheurs : quatre allures, trois temps du coup de pioche. Les porteurs : deux pas par métier (sac, lingots, épée, tonneau, coffre, fiole, chauve-souris, haut-de-forme, capuche). La boutique : un buste par métier.
- Le moteur 3D du jeu ne dessine plus que le filon, la pépite, le trésor et le rat. Les gobelins arrivent en images (500 Ko en tout, chargées à la demande) ; le démarrage calcule une trentaine d'images 3D de moins.
- Test : chaque métier a son buste et ses porteurs, et chaque image existe.

## Fichiers
`docs/design/tour-gobelin/gobelins/` (gobelins.py, metiers.json), `public/jeux/tour-gobelin/gobelins/`, `src/components/tour-gobelin/sprites.ts` et `sprites.json`, `scene.ts`, `TourGobelin.tsx`, `src/styles/tour-gobelin.css`, `tests/unitaires/tour-gobelin.test.ts`, README et tâche du jeu.

## Pour reprendre
- Refaire les images : `python3.13 -m venv /tmp/b3d && /tmp/b3d/bin/pip install bpy pillow`, puis `/tmp/b3d/bin/python docs/design/tour-gobelin/gobelins/gobelins.py fini` (4 minutes sur 4 cœurs). Le script écrit aussi `sprites.json`.
- Le trésor sous le Roi est encore dessiné par l'ancien moteur : il paraît moins fin que le Roi. À refaire de la même façon si le PO le demande.
- La branche du fil (`claude/project-thread-8tdgjb`) porte encore l'historique de la PR 71, déjà fusionnée : ce travail est sur sa propre branche.
