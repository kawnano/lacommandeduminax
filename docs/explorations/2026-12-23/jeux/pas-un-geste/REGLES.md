# Pas un geste · le jeu asymétrique

**En une phrase** : un gardien de nuit contre des voleurs déguisés en statues. On bouge dans le noir ; dans la lumière, pas un geste.

**Son univers** : un musée la nuit. Marbre, murs bordeaux, dalles bleu nuit, cadres dorés, verrière et lune, lampe torche. Les vraies statues sont nos figurines en marbre. Musique : contrebasse pincée, claquements de doigts, vibraphone (coupée par défaut).

**Ce qui manque au catalogue** : aucun jeu n'oppose un rôle à un autre. Ici les deux se jouent, seul contre l'ordinateur.

## Voleur (action)
- **Glisser pour marcher, lâcher pour faire la statue** (flèches ou ZQSD au clavier). Arrêté, on devient de marbre et on prend une pose au hasard.
- **Le tapis rouge est la ronde du gardien** : on sait d'un coup d'œil où il passera. Le faisceau au sol est exactement ce qu'il voit ; colonnes et cloisons le coupent.
- **Une seule jauge, le doute** (l'œil au-dessus de la tête) : bouger dans la lumière la remplit en une demi-seconde ; s'y figer la remplit doucement, plus vite s'il est tout près ; dans le noir, elle redescend. Il vient regarder les statues louches de près : il faut tenir.
- **Un socle vide rend invisible.** Tant qu'on n'en bouge pas, rien ne monte.
- Il a de la mémoire : une statue déjà vue ailleurs (« Elle était pas là, celle-là… ») l'intrigue davantage ; une qu'il vient d'examiner et qui n'a pas bougé le laisse tranquille. Il fait demi-tour par surprise, avec un petit signe avant. S'il voit un socle vidé de son œuvre, il accélère.
- Jauge pleine : il siffle, puis court. Le semer (casser la vue) ou courir à la corde.
- **Trois œuvres** : vase 200, gemme 300, portrait 500. Rester 1,35 s à côté pour la prendre ; chacune ralentit de 7 %.
- **Dès la première œuvre, la corde tombe** au milieu de la lune : filer, ou continuer. C'est le choix du jeu.
- **Après la deuxième œuvre, « Il se méfie »** : le gardien le plus proche de la corde quitte le tapis et va de la corde à la dernière œuvre (ses pas dorés montrent son nouveau chemin). À la corde, il s'arrête et la balaie de sa lampe. Il marche 10 % plus vite, sa lampe s'ouvre, il doute 20 % plus vite. À deux gardiens, ces trois effets sont réduits à 40 % : l'autre continue sa ronde. Au-dessus de la dernière œuvre, ce qu'elle vaut encore (« +800 »).
- Score : œuvres, plus 300 pour les trois, plus 3 points par seconde restante (au prorata des œuvres), plus 300 « Comme une ombre » si le doute n'a jamais passé la moitié. Attrapé : rien. Le jour se lève après 60 s (grande salle), 85 s (galerie) ou 70 s (les deux gardiens).
- La figurine jouée a une lueur claire derrière elle et un anneau turquoise au sol : même noire, elle se voit sur les dalles.

| Nuit | Salle | Ce qui change |
|---|---|---|
| 1 | La grande salle | un gardien, une ronde carrée |
| 2 | La galerie | des cloisons, un chemin en zigzag |
| 3 | Les deux gardiens | deux rondes qui se croisent |
| 4 | La grande salle | deux gardiens |
| 5 | La galerie | un seul, pressé, méfiant, demi-tours fréquents |
| 6 et plus | les trois salles tournent | plus vite, lampe plus longue |

Premier contact : « Glisse pour marcher ». La première fois que la lampe touche le joueur en marche, le temps ralentit et « Lâche ! » s'affiche. Puis « Plus un geste… », « Prends une œuvre », et le socle après la première œuvre.

## Gardien (observation)
- Huit ou neuf statues, trois voleurs. **La lumière s'éteint, se rallume : qui a bougé ?** Toucher une statue l'éclaire ; « Siffler » l'accuse.
- Un voleur accusé redevient lui-même, gêné. Une vraie statue tremble et s'ébrèche : un coup de sifflet perdu.
- Les trois voleurs bougent à chaque noir : ils vont à une œuvre, la prennent, repartent vers la corde. Les nuits 1 et 2, un peu de poussière de marbre reste là où ils étaient. Ensuite, plus de poussière et des pas plus courts.
- **Un masque au-dessus de chaque œuvre visée** : son anneau se remplit à mesure que le voleur approche. Plein, il est à un pas : le masque devient rouge, l'écran rougit, un cœur bat de plus en plus vite. Au prochain noir, l'œuvre est volée. Accuser le voleur efface le masque.
- Il y a toujours deux statues près des œuvres, au début toujours de vraies : être à côté ne suffit pas pour être coupable.
- La lumière dure 11 s la nuit 1, puis de moins en moins, à chaque noir et à chaque nuit ; 6 s au plus quand une œuvre est dans un sac. Jamais moins de 5,5 s.
- La nuit 5 et les suivantes, deux coups de sifflet au lieu de trois.
- « Éteindre » passe tout de suite au noir quand on est sûr de soi.
- Gagné : plus un voleur dans la salle. Perdu : plus de sifflet, ou trop d'œuvres envolées (deux les nuits 1 et 2, une seule ensuite). Score : 200 par voleur, 100 par œuvre sauvée, 100 par coup de sifflet restant, 25 par noir gagné sous douze.

## Les chiffres (`npx tsx simuler.ts 400`)
**Filer ou continuer ?** Un voleur automatique, 400 parties par case, qui vise deux œuvres ou les trois. Nuits gagnées, puis points en moyenne (attrapé = 0) :

| Nuit | Normal, deux œuvres | Normal, les trois | Prudent, deux œuvres | Prudent, les trois |
|---|---|---|---|---|
| 1 | 90 %, 738 | 50 %, 771 | 100 %, 835 | 66 %, 1 006 |
| 2 | 92 %, 867 | 47 %, 687 | 100 %, 905 | 80 %, 1 150 |
| 3 | 84 %, 859 | 53 %, 779 | 81 %, 824 | 53 %, 766 |
| 4 | 73 %, 502 | 28 %, 390 | 82 %, 551 | 25 %, 345 |
| 5 | 80 %, 747 | 55 %, 829 | 92 %, 823 | 41 %, 592 |

Tout prendre se rate environ une fois sur deux et rapporte presque pareil en moyenne : le choix dépend du moment, pas d'une recette. La nuit 4 est la seule où mieux vaut presque toujours filer. Foncer sans regarder ne paie jamais pour les trois. Une nuit gagnée dure 15 à 40 secondes pour l'ordinateur, sans doute le double pour une personne.

**Le gardien** : un joueur automatique selon son œil (la chance de remarquer un changement net), 2 000 parties par case. Il ne regarde pas les masques au-dessus des œuvres : une personne devrait faire un peu mieux.

| Nuits gagnées | Distrait (15 %) | Moyen (35 %) | Attentif (60 %) |
|---|---|---|---|
| 1 | 70 % en 8,5 noirs | 95 % en 5,0 | 99 % en 2,6 |
| 2 | 62 % en 8,7 noirs | 91 % en 5,2 | 97 % en 2,9 |
| 3 | 30 % en 8,3 noirs | 78 % en 5,5 | 96 % en 3,1 |
| 4 | 28 % en 8,6 noirs | 77 % en 5,7 | 96 % en 3,2 |
| 5 | 22 % en 7,2 noirs | 62 % en 5,1 | 86 % en 3,2 |

## À plusieurs (ensuite, par les salons)
Un gardien, trois à huit voleurs, chacun sa figurine ; on change de gardien à chaque manche. Les règles (`regles.ts`, `gardien.ts`) ne touchent pas au navigateur et sont rejouables avec une graine : elles peuvent tourner telles quelles sur notre serveur.

## Les fichiers
`plans.ts` les salles · `regles.ts` le voleur · `gardien.ts` le gardien · `robot.ts` le joueur automatique (accueil et simulateur) · `scene.ts`, `decor.ts`, `poses.ts` l'image · `sons.ts` · `jeu.ts`, `jeu.css` la page · `affiche/` la scène de l'affiche.
