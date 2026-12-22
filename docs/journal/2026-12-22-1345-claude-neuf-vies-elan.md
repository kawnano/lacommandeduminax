# Les neuf vies : plus vif, avec de l'élan

- Qui : claude (dev-front) · Tâche : `docs/taches/T-neuf-vies.md` · PR 134
- Le PO, après avoir joué en préproduction : « le jeu est vraiment excellent », « un petit bug visuel sur un des toits », « une sensation de lenteur et de manque de satisfaction », « peut-être un peu trop simple ».
- Fait : toits réparés (tours et maisons du fond), mouvement 25 % plus vif, élan quand on enchaîne les sauts (traînée, salto, note qui monte), mètres fêtés tous les 25 m, brume et prises plus exigeantes. Un écran très fin passe à une finesse normale dès que l'image n'est plus à 60 par seconde.
- Fichiers : `src/lib/neuf-vies/`, `src/components/neuf-vies/`, `src/components/jeux/ville3d/` (toits, ombres calées), `src/components/jeux/fiche.tsx` et `fiches.tsx`, `src/styles/neuf-vies.css`, tests.
- Vérifié : tests unitaires et navigateur du jeu, images à 390 px. Pas vérifié : les sensations, qui se jugent en jouant, et la fluidité sur un vrai téléphone.
- À savoir : les réglages sont dans `R` (`src/lib/neuf-vies/parcours.ts`) ; les records gardés avant ce changement ont été faits sur la version plus facile.
