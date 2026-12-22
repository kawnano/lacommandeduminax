# Le bal masqué : l'affiche aux nouvelles tenues

- `public/jeux/bal-masque/affiche.webp` reprise dans le jeu après la PR 124. La salle vide n'a pas changé.
- Les neuf masques vérifiés sur les nouveaux visages animés : rien à retoucher.
- `docs/design/bal-masque/affiche/affiche.mjs` : la photo se prend sans les couleurs de joueurs, qui n'existent qu'en salon.
- `tests/unitaires/back/poids-lourd.test.ts` : « parti en plein combat » échouait environ 3 fois sur 100, au hasard des adversaires (joueur tenu à bout de bras ou renvoyé par les cordes). Le test recommence jusqu'à la sortie du ring : 400 passages sur 400. Le jeu n'est pas en cause.
