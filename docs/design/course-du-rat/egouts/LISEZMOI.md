# La course du rat descend dans les égouts (maquette, 22/12)

Le PO trouve la course « trop linéaire ». Première proposition (monter sur des bus garés, ressorts) : « ça ne va pas dans la DA, est-ce que ce ne serait pas mieux de descendre plutôt que monter ? ». Deuxième proposition, ici : le rat plonge dans les égouts, son monde.

- **Une plaque ouverte** apparaît de temps en temps dans la rue, au bout d'une file de billets, trois flèches jaunes au sol. On passe dessus en courant (pas en sautant) : on plonge. On peut aussi l'éviter.
- **Les égouts** : un tunnel voûté en briques, des arcs clairs qui défilent, des rigoles d'eau, des tuyaux, des lampes grillagées. Obstacles louches (retouche du PO, 18h39 : « des trucs shady ») : le bonneteau (sauter), l'écran de crypto qui s'effondre (glisser dessous), le vendeur à l'imperméable plein de montres et la machine à sous (éviter). Les billets y sont plus nombreux et comptent double.
- **La sortie** : au bout d'environ 15 secondes, le mur du fond et ses échelles ; on remonte dans la rue.
- Le passage d'un monde à l'autre : un rond noir qui se ferme sur le rat, puis se rouvre.
- Le reste vient du jeu : rue 3D, obstacles, billets, rat articulé. Pas de contrôleur ni de nuit dans la maquette.

Fichiers : `maquette.ts` (le jeu et les modèles des égouts), `page.html`, `construire.mjs` (rend `dist/`, non versionné, publié tel quel). `?auto` : le rat court tout seul ; `?egout` : la partie commence sous terre.

## Retouche du 22/12, 18h39

Le PO : « des obstacles comme les paris illégaux, des dealers, des placements crypto, des trucs shady. Il faut beaucoup mais beaucoup moins d'égouts, là il y en a tous les 2. Et il faut quand même quelques bus en haut pour donner un peu de hauteur. »

- Obstacles des égouts remplacés (voir plus haut). Pas de drogue montrée : le « dealer » est un vendeur à la sauvette.
- Plaques ouvertes : la première vers 150 m, puis au moins 380 m de rue entre deux (environ 25 s), au lieu d'une tous les trois motifs.
- Bus : de temps en temps (un motif sur six environ, dans la rue seulement), une rampe de chantier monte sur une file de deux ou trois bus garés ; on court sur les toits, on saute entre deux bus, on peut toujours passer en bas dans un autre couloir. Foncer dans l'arrière d'un bus fait perdre.
