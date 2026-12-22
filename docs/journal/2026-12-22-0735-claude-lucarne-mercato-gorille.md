# La lucarne : le Roi du mercato et le Gorille corrigés

**Fait** : leurs proportions en jeu coupaient la tête au milieu du visage (cou à -0.04 et 0.0, alors que le menton est vers -0.34) : le bas du visage prenait l'échelle du corps et le haut celle de la tête. Nouveaux réglages : Roi du mercato `hr 0.51, cou -0.34, tete 1.4, corps 0.82` ; Gorille `hr 0.39, cou -0.36, tete 1.45, corps 0.85`. Le rayon de tête du Gorille en jeu reste proche d'avant (0,66 contre 0,69), son cou monte un peu (1,12 contre 1,05).

**Fichiers** : `src/lib/lucarne/regles.ts` (deux lignes).

**Pour reprendre** : dans le repère des proportions, y = y du modèle GLSL - 1,44 (pieds à `bas`). Le cou doit passer sous le menton, sinon le visage se déforme. Les proportions changent aussi les mesures de jeu (`mesures()` : cou et rayon de tête).
