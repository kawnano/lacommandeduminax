# La tour du Roi gobelin : le tas d'or refait

Le PO (23/12) : « oui refais le tas d'or ».

## Fait
- Le trésor sous le Roi est calculé par Blender, comme les gobelins : quatre tailles qui grandissent avec l'or gagné (poignée de pièces, puis bijoux, calice, coffre). Pièces penchées vers la caméra pour qu'on voie leur face, or de jouet peu métallique (un métal sans reflet autour paraît orange).
- Le Roi se tient sur le sommet du tas (`sommet` dans `sprites.json`). Le moteur 3D ne dessine plus que le filon, la pépite et le rat.

## Fichiers
`docs/design/tour-gobelin/gobelins/gobelins.py` (fonction `tresor`), `public/jeux/tour-gobelin/gobelins/tresor-*.webp`, `src/components/tour-gobelin/sprites.json`, `sprites.ts`, `scene.ts`, `tests/unitaires/tour-gobelin.test.ts`, README du jeu.

## Pour reprendre
`/tmp/b3d/bin/python docs/design/tour-gobelin/gobelins/gobelins.py fini tresor` refait les quatre tailles en une minute.
