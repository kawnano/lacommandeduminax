# Tous les écrans : corrections et trois propositions

- Qui : Claude (équipe 4 de la session du 23/12)
- Tâche : `docs/taches/T-explo-ux.md`

## Fait
Tout le site et les jeux regardés de 320 à 2560 px, debout, couché, clair et sombre. Défauts corrigés dans les PR 197, 206, 207 et 208. Une page à manipuler réunit trois propositions et 25 comparaisons.

Après relecture par la galerie : au téléphone la maquette passe avant les réglages, les affiches de « Autre jeu » sont alignées, le Bazar sans compte remplit la hauteur, les guillemets ne partent plus seuls à la ligne.

## Pour reprendre
- Les PR de corrections sont fusionnées : 197 par la 210, puis 206, 207 et 208 par la 214.
- Le menu caché derrière un jeu gardait son logo 3D, qui se dessinait pour rien : corrigé dans la 214.
- Lancer deux lots de tests navigateur à la fois dans le même dossier fait échouer `admin.spec.ts` et `contrat.spec.ts` : ils partagent le fichier de session de l'administrateur.
- `outils/` refait les photos de chaque écran avec des données fictives.

## Fichiers
`docs/explorations/2026-12-23/ux/`, `docs/taches/T-explo-ux.md`.
