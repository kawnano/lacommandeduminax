# 22/12 23h05 · Claude · La fiche de La course du rat

- La démo de l'écran d'entrée était déjà à jour (nouveau rat, rue en 3D) : rien à changer.
- Fiche « Comment jouer » : les petits dessins (billet, x2, aimant, pot-de-vin, obstacles) sont dessinés deux fois plus fin, donc nets au téléphone. Le Contrôleur est montré de face (image de la fin de partie) au lieu de l'ancienne planche de dos.
- Fichiers : `src/components/course-du-rat/{CourseDuRat.tsx,moteur.ts}`, `src/styles/course-du-rat.css`.
- Vérifié à 390 px, écran 3x. Tâche : `docs/taches/T-demos-des-jeux.md`, PR 173.

## Vitesse des démos sans 3D (00h45)

- Le test de vitesse refusait la PR : sans carte graphique, le dessin à plat de la Tierlist et du Contrat n'arrivait qu'après 4 s (plafond 2,5 s).
- `DemoScene` demande maintenant si l'appareil sait faire de la 3D avant de la télécharger (`plein-jour/possible.ts`). Avec `platTot`, le dessin à plat est déjà dans la page, caché, et un petit script le montre avant React : 1,5 s pour la Tierlist, 1,6 s pour le Contrat, mesurés en local.
- Une image de ce dessin à plat se met en `loading="lazy"` (rien à télécharger quand la 3D joue), sauf le Parrain du Contrat, trop lourd pour arriver à temps sinon.
