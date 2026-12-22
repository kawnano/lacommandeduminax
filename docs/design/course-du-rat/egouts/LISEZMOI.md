# La course du rat descend dans les égouts (maquette, 22/12)

Le PO trouve la course « trop linéaire ». Première proposition (monter sur des bus garés, ressorts) : « ça ne va pas dans la DA, est-ce que ce ne serait pas mieux de descendre plutôt que monter ? ». Deuxième proposition, ici : le rat plonge dans les égouts, son monde.

- **Une plaque ouverte** apparaît de temps en temps dans la rue, au bout d'une file de billets, trois flèches jaunes au sol. On passe dessus en courant (pas en sautant) : on plonge. On peut aussi l'éviter.
- **Les égouts** : un tunnel voûté en briques, des arcs clairs qui défilent, des rigoles d'eau, des tuyaux, des lampes grillagées. Obstacles louches (retouche du PO, 18h39 : « des trucs shady ») : le bonneteau (sauter), l'écran de crypto qui s'effondre (glisser dessous), le vendeur à l'imperméable plein de montres et la machine à sous (éviter). Les billets y sont plus nombreux et comptent double.
- **La sortie** : au bout d'environ 15 secondes, trois jets d'eau ; celui de ton couloir te propulse, tu ressors par une plaque dans la rue.
- Le passage d'un monde à l'autre : un rond noir qui se ferme sur le rat, puis se rouvre.
- Le reste vient du jeu : rue 3D, obstacles, billets, rat articulé. Pas de contrôleur ni de nuit dans la maquette.

Fichiers : `maquette.ts` (le jeu et les modèles des égouts), `page.html`, `construire.mjs` (rend `dist/`, non versionné, publié tel quel). `?auto` : le rat court tout seul ; `?egout` : la partie commence sous terre.

## Retouche du 22/12, 18h39

Le PO : « des obstacles comme les paris illégaux, des dealers, des placements crypto, des trucs shady. Il faut beaucoup mais beaucoup moins d'égouts, là il y en a tous les 2. Et il faut quand même quelques bus en haut pour donner un peu de hauteur. »

- Obstacles des égouts remplacés (voir plus haut). Pas de drogue montrée : le « dealer » est un vendeur à la sauvette.
- Plaques ouvertes : la première vers 150 m, puis au moins 380 m de rue entre deux (environ 25 s), au lieu d'une tous les trois motifs.
- Bus : de temps en temps (un motif sur six environ, dans la rue seulement), une rampe de chantier monte sur une file de deux ou trois bus garés ; on court sur les toits, on saute entre deux bus, on peut toujours passer en bas dans un autre couloir. Foncer dans l'arrière d'un bus fait perdre.

## Retouche du 22/12, 19h11

Le PO : « les modélisations du bas sont approximatives mais c'est la bonne idée ; l'animation de la descente dans l'égout doit être encore améliorée, la même pour la montée, mais cela ne doit surtout pas impacter la fluidité de ta run ; il faut aussi des bonus avec plus d'animation et d'effets visuels, et qui ressortent bien, pas comme les gros trucs actuels ».

- Modèles du bas refaits (`modeles.ts`, avec la nouvelle pièce tournée `Maillage.tour`) : table pliante du bonneteau et gobelet soulevé sur la bille, écran de crypto sur pieds avec bougies et bandeau de cours, pièce qui tourne au-dessus, vendeur qui tient son imperméable ouvert à bout de bras (montres, chapeau, lunettes, moustache), machine à sous à dôme, rouleaux, manette et ampoules qui clignotent.
- Descente (0,5 s, sans ralentir) : le rat saute dans la plaque en boule, éclaboussure, la caméra plonge, le trou grandit jusqu'à tout avaler avec des traits qui filent ; en bas, le noir s'ouvre en rond, le rat tombe du plafond dans un puits de lumière et atterrit dans une gerbe d'eau.
- Remontée : au bout, trois jets d'eau sous trois ronds de jour ; le jet emporte le rat en vrille, le jour l'éblouit ; dans la rue, la plaque saute sur le côté et le rat jaillit du trou dans une gerbe, retombe et court.
- Bonus (petits, brillants : halo, rayons qui tournent, colonne de lumière, étincelles ; flash et anneau à l'attrape, pastille ronde qui se vide en haut) : l'aimant (7 s, les billets viennent à toi), la cote x2 (8 s, tout compte double), le pot-de-vin (te sauve d'un choc : l'obstacle s'envole ; contre un bus, il te pose sur le toit). Les billets sont un peu plus petits ; « +10 » s'affiche à chaque billet.
- Les effets sont dessinés sur une toile 2D au-dessus de la 3D (peu coûteux) ; mouvements réduits : moins de particules, pas de secousse.
- Pour filmer : `?film` (le jeu avance image par image, au vrai rythme), `?court` (égouts de 45 m), `?bonus=aimant|cote|potdevin`.
