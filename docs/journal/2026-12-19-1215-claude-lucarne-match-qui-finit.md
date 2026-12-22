# La lucarne : un match finit toujours (toit des cages, ordinateur bloqué)

Un autre fil a vu le test « deux ordinateurs jouent un match jusqu'au bout » échouer une fois (gobelin contre nain). Cause trouvée en rejouant 150 à 500 matchs :
1. Le ballon pouvait rester posé sur le toit d'une cage, hors d'atteinte : plus aucun but possible (11 matchs sur 150 avant la PR 78, en comptant le ballon coincé entre les joueurs).
2. L'ordinateur pouvait pousser sans fin l'adversaire qui lui barrait le chemin.

## Fait
- Le toit des cages penche vers le terrain (`R.toitPente`) : un ballon posé dessus roule et retombe en jeu, en solo comme en duel.
- L'ordinateur saute par-dessus l'adversaire qui lui barre le chemin.
- Test : ballon posé sur chaque toit, il doit retomber en jeu en moins de 2,5 s. Après correction, 500 matchs ordinateur contre ordinateur finissent tous en moins de 150 s (avant : jusqu'à 260 s et plus).

## Fichiers
`src/lib/lucarne/regles.ts`, `tests/unitaires/lucarne.test.ts`.
