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
- Score : œuvres, plus 3 points par seconde restante (au prorata des œuvres), plus 300 « Comme une ombre » si le doute n'a jamais passé la moitié. Attrapé : rien. À 2:00, le jour se lève.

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
- Un voleur accusé redevient lui-même, gêné. Une vraie statue tremble et s'ébrèche : un coup de sifflet perdu, sur trois.
- Les voleurs vont à une œuvre, la prennent, repartent vers la corde. Les nuits 1 et 2, un peu de poussière de marbre reste là où ils étaient. Ensuite, plus de poussière et des pas plus courts.
- « Éteindre » passe tout de suite au noir quand on est sûr de soi.
- Gagné : plus un voleur dans la salle. Perdu : plus de sifflet, ou deux œuvres envolées. Score : 200 par voleur, 100 par œuvre sauvée, 100 par coup de sifflet restant, 25 par noir gagné sous douze.

## Les chiffres (`npx tsx simuler.ts 80`, 30 secondes)
Un voleur automatique plus ou moins prudent, 80 parties par case :

| Nuits gagnées | Fonceur | Normal | Prudent | Durée (prudent) |
|---|---|---|---|---|
| 1 | 79 % | 85 % | 100 % | 23 s |
| 2 | 14 % | 73 % | 90 % | 46 s |
| 3 | 14 % | 56 % | 69 % | 30 s |
| 4 | 21 % | 66 % | 66 % | 32 s |
| 5 | 20 % | 26 % | 61 % | 49 s |

Un gardien automatique selon son œil (la chance de remarquer un changement net), 400 parties par case :

| Nuits gagnées | Distrait (15 %) | Moyen (35 %) | Attentif (60 %) |
|---|---|---|---|
| 1 | 73 % en 9.2 noirs | 95 % en 5.4 | 98 % en 2.9 |
| 2 | 71 % en 9.5 noirs | 94 % en 5.8 | 97 % en 3.6 |
| 3 | 71 % en 9.2 noirs | 94 % en 5.3 | 99 % en 3.0 |
| 4 | 65 % en 11.2 noirs | 89 % en 6.4 | 96 % en 3.8 |

Personne n'attend le jour ; une nuit gagnée dure 20 à 50 secondes pour l'ordinateur, sans doute le double pour une personne. Foncer ne marche que la première nuit : c'est voulu.

## À plusieurs (ensuite, par les salons)
Un gardien, trois à huit voleurs, chacun sa figurine ; on change de gardien à chaque manche. Les règles (`regles.ts`, `gardien.ts`) ne touchent pas au navigateur et sont rejouables avec une graine : elles peuvent tourner telles quelles sur notre serveur.

## Les fichiers
`plans.ts` les salles · `regles.ts` le voleur · `gardien.ts` le gardien · `robot.ts` le joueur automatique (accueil et simulateur) · `scene.ts`, `decor.ts`, `poses.ts` l'image · `sons.ts` · `jeu.ts`, `jeu.css` la page · `affiche/` la scène de l'affiche.
