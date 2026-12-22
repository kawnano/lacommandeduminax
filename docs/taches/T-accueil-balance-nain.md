---
responsable: claude (dev-front)
statut: fini
dépend de: T-accueil-jeux (kit commun, PR 75)
branche: claude/project-thread-opsn14
---
# L'accueil de La balance et du nain

Partie de `T-accueil-jeux` : appliquer le modèle de `docs/design/accueil-jeux/` à La balance et au Nain et les 5 questions.

## Étapes
- [x] La balance : accueil avec une manche jouée en démo (la balance voit la cible, l'indice, les têtes qui glissent, la révélation), code replié, « ? » avec les règles.
- [x] La balance : Qui es-tu ?, salon (code, places, ligne de réglages qui ouvre la feuille, cartes perso depuis la feuille), fin (podium, « Changer les réglages » et « Rejouer »), démo à droite sur ordinateur.
- [x] Le nain : accueil avec un duel d'une question en démo (le nain anime), « Défier » gardé pour les membres en ligne, « Créer un salon » et le code en petit, « ? » avec les règles et les touches 1 à 4.
- [x] Le nain : Qui es-tu ?, salon (code, places, le nain qui parle, ligne de réglages), fin (tampon Gagné/Perdu/Égalité, le duel, « Revanche »), démo à droite sur ordinateur.
- [x] Tests navigateur `balance.spec.ts` et `nain.spec.ts` mis à jour.

## Fini quand
Les deux accueils et leurs salons suivent le parcours commun, vérifiés à 390 px et à l'ordinateur ; lint, types et tests navigateur passent.
