# Le magot · le jeu de trahison

**En une phrase** : un coffre d'or sur le pont, chacun choisit en secret de partager, de voler ou de surveiller quelqu'un. Le plus pauvre finit à la planche.

**Son univers** : un bateau de pirates, la nuit, sous une lune énorme. Lanternes orange, mer bleu nuit, bois, or.

**Ce qui manque au catalogue** : aucun jeu ne demande de trahir quelqu'un en face. Le bal masqué cache un intrus tiré au sort ; ici, c'est toi qui décides de trahir.

## Une partie : 7 coffres, 4 à 9 pirates, 2 à 4 minutes
Chacun part avec 10 pièces. Un coffre contient, par pirate à bord : 4, 5, 6, 6 (doublé), 7, 8 puis 10 pièces.

1. **Le coffre s'ouvre.** Quatre coffres ont une particularité : « Silence ! » (personne ne parle), « Le perroquet » (il se pose sur un menteur), « Coffre double », « Dernier coffre ».
2. **La parole** (un toucher). Chacun annonce ce qu'il va faire. Mentir est permis, et ça se voit après.
3. **Le choix secret** (un toucher).
   - **Partager** : l'or est divisé entre ceux qui partagent.
   - **Voler** : seul voleur en liberté, tu prends tout. À plusieurs, c'est la bagarre : le coffre tombe à la mer.
   - **Surveiller quelqu'un** : s'il vole, il paie la moitié du coffre de sa poche (jamais plus que ce qu'il a) et tu as ta part du reste. S'il ne volait pas, tu n'as pas ta part.
   - **Tout le monde partage** : équipage soudé, moitié d'or en plus.
4. **La révélation.** Nuit noire, des pas, puis une seule lumière sur le coffre et sur ceux qui y ont la main. Ensuite, le vrai choix de chacun s'affiche, avec « menti » quand il avait dit autre chose.
5. **La fin.** Le plus pauvre marche sur la planche et saute ; le plus riche reçoit le chapeau de capitaine. À égalité, celui qui a le moins menti passe devant.

Personne n'est éliminé. Rien n'est tiré au sort quand les choix sont faits : on perd toujours à cause de quelqu'un.

## Lire les visages
Chaque figurine a son caractère (envie de voler, de surveiller, rancune, peur des menaces) et **un tic** : le Chat rit trop, l'Ours a les yeux humides, le Parrain sifflote… Le tic sort dans 65 à 90 % de ses mensonges, et une fois sur dix alors qu'elle dit vrai. Après deux mensonges trahis par le même signe, le carnet le note. Il reste sur l'appareil d'une partie à l'autre, avec la part des coffres que chacun a volés.

## L'équilibre (simuler.ts, 3 000 parties par taille d'équipage)
`npx tsx docs/explorations/2026-12-23/jeux/le-magot/simuler.ts`, quelques secondes.

| Part de parties gagnées par celui qui joue toujours pareil | 4 pirates | 6 pirates | 9 pirates |
|---|---|---|---|
| La part juste (un sur n) | 25 % | 17 % | 11 % |
| Toujours partager | 17 % | 3 % | 1 % |
| Toujours voler | 4 % | 2 % | 2 % |
| Toujours surveiller quelqu'un au hasard | 11 % | 5 % | 2 % |
| Toujours surveiller le plus riche | 14 % | 8 % | 4 % |
| Au hasard | 24 % | 16 % | 14 % |
| **Lire les visages** (surveiller qui a son tic ; si personne n'a l'air louche, voler une fois sur deux, sauf si on est menacé) | **55 %** | **41 %** | **28 %** |
| Les figurines entre elles, de la moins bonne à la meilleure | 19 à 31 % | 14 à 19 % | 9 à 13 % |

| Ce que deviennent les coffres | 4 pirates | 6 pirates | 9 pirates |
|---|---|---|---|
| Volés | 38 % | 39 % | 38 % |
| Partagés | 39 % | 34 % | 29 % |
| À la mer | 20 % | 26 % | 32 % |
| Équipage soudé | 2 % | 2 % | 1 % |

Aucune habitude fixe ne gagne, varier suffit à tenir sa place, et regarder les autres paie plus que tout.

**Réglages faits après simulation** : à 9, la moitié des coffres finissait en bagarre ; les pirates se retiennent maintenant un peu plus quand l'équipage est grand.

## À savoir pour la suite
- `regles.ts` ne touche pas au navigateur : il servirait tel quel à un salon à plusieurs (une parole et un choix secret par personne, puis la même révélation chez tous).
- « Équipage soudé » est rare contre l'ordinateur (1 à 2 % des coffres) ; à plusieurs vraies personnes, ce sera un vrai sujet de négociation.
