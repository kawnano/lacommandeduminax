# Tour du Roi gobelin : maquette 3D de l'étape 1

Le PO a validé la conception (« je suis ok avec toutes tes reco go ») : légendaires avec accessoires clin d'oeil, Roi narrateur, première version limitée à l'étape 1, maquette 3D de cette étape.

## Fait
- `docs/design/tour-gobelin/maquette/moteur.js` : moteur 3D par volumes mathématiques (comme les figurines), vue orthographique plongeante. Étages en diorama empilables (6 métiers × 3 décors, pied, échafaudage, trésor avec toit), gobelins à pièces, Roi (copie de sa figurine dans `roi.glsl`), troll, cabine, oeuf, pépite, rat.
- `maquette/index.html` refait : monte-charge réel (descend, charge, remonte), caisses qui bloquent, gobelins nommés (oeufs, rareté au hasard avec garantie, traits, niveaux, pouvoirs, retraite), fiche avec le gobelin qui tourne en direct, expéditions avec récits, incendies et rats, pépite, gong rythmé, absence, classement, Roi narrateur, musique qui s'enrichit.
- Décision : `docs/decisions/validees/2026-12-18-tour-gobelin-conception.md`. README réécrit.

## Vérifié
- Playwright en local (Chromium avec SwiftShader) : 390 × 844, 1280 × 800 en sombre ; aucune erreur de page ; pas de défilement horizontal ; éclosion, fiche, chefs, expédition complète, incendie, rats, pépite, gong, absence.
- Simulation d'un joueur qui achète au mieux : étages 2 à 6 vers 30 s, 80 s, 140 s, 5 min 30, 9 min.

## Pour reprendre
- Retours du PO attendus sur le rendu et le plaisir de jeu. La v2 est remplacée dans le même dossier (historique git).
- Le rendu des étages coûte quelques dixièmes de seconde par image sur téléphone : rendus faits au démarrage puis à la demande.
