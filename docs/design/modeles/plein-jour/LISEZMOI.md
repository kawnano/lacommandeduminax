# Décor 3D en plein jour

Le moteur commun aux maquettes de La balance et de La file (22/12), réutilisable pour un autre jeu en extérieur. WebGL 2 sans bibliothèque.

- `briques.js` : fabriquer des objets en code (boîtes arrondies, boules, tubes, tours, nappes), en chaîne après `peindre(couleur, { brille, braise })`.
- `figurines.js` : les figurines de `public/bande/corps`, animées (tête, bras, jambes, assise), avec ombre reçue.
- `moteur.js` : soleil et ombres, ciel, brume, panneaux de texte, confettis, cadrage qui garde le sujet entier dans la place libre de l'écran.
- `construire.py <jeu>` : rassemble une maquette dans `docs/design/<jeu>/maquette/sortie/` (non versionné).
