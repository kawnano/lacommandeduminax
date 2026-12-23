# Les corrections des écrans, réunies

Les PR 206, 207 et 208 réunies sur `main` (210 et 212 comprises), testées ensemble.

- Accord : `Carte.tsx` garde `imageSite()` et le titre de niveau 2.
- Le menu caché derrière un jeu (208) gardait son logo en 3D : il se dessinait sans être vu et ralentissait le jeu. Il ne se dessine plus que pour l'icône de l'onglet, une fois par tour (`LogoBande.tsx`). Mesuré sans carte graphique dans le salon du Nain : 48 images par seconde, puis 59 ; un quart du temps de la page, puis un vingtième.
- Tests : `envoyerLeVraiTemps` (`aide.ts`) sert à tout test qui joue aux Neuf vies en avançant l'horloge ; un test de `ux-salons.spec.ts` ferme chaque salon avant d'ouvrir le suivant.
