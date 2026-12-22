# Le bal masqué, plus léger sans carte graphique

- La préproduction de 468ab53 était bloquée : le test « à distance » du Bal masqué dépassait ses délais sur les machines de GitHub (sans carte graphique), depuis les figurines aux nouvelles tenues.
- `src/components/bal-masque/moteur.ts`, seulement sans carte graphique : la partie redessine au plus une image pour quatre fois ce qu'elle coûte (`rythme3d`), les menus ne sont refaits que si une figurine montrée arrive, et les figurines qu'on ne montre pas ne sont plus préparées d'avance.
- Rien ne change sur un téléphone ou un ordinateur avec carte graphique.
- Test rejoué deux fois sur un seul cœur : 22 s puis 18 s (28 s avant).
