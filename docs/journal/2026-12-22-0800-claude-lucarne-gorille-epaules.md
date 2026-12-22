# La lucarne : les épaules du Gorille

**Fait** : le PO trouvait les bras et les épaules du Gorille faux après la PR 105. Le jeu agrandit tout ce qui est au-dessus du cou, et la tête du Gorille est enfoncée dans ses épaules : les épaules grossissaient avec elle, mais pas les bras en dessous. Le Gorille n'agrandit plus sa tête (`tete 1.0, corps 1.0`), il est rendu comme sa figurine d'origine ; `gabarit` 2.5 → 2.6 pour garder sa présence. Rayon de tête en jeu : 0,52 (avant 0,66).

**Fichiers** : `src/lib/lucarne/regles.ts` (une ligne).

**Pour reprendre** : une figurine dont la tête est enfoncée dans les épaules ne supporte pas l'agrandissement de la tête par le seul seuil `cou` (rendu3d.ts ne regarde que la hauteur).
