---
responsable: claude (designer, dev-front)
statut: en cours
dépend de: décision du 19/12 (docs/decisions/validees/2026-12-19-accueil-des-jeux.md)
branche: claude/project-thread-jmrv97
---
# L'accueil des jeux qui donne envie

Appliquer le modèle de `docs/design/accueil-jeux/` aux 8 jeux.

## Étapes
- [x] Communs : bouton « ? » et feuille « Comment jouer », geste de la première partie, légende de la démo, cadre d'accueil, écrans communs du salon (kit décrit dans `docs/design/accueil-jeux/README.md`).
- [x] La course du rat : démo en pilote automatique, panneaux « Ce qui t'attend » et « Commandes » retirés, classement en une ligne (« À battre »), gestes à la première course, « Comment jouer » dans Pause, panneau à gauche sur ordinateur.
- [x] La file : manche jouée en démo, code replié, « ? », parcours salon standard, démo à droite sur ordinateur.
- [ ] La lucarne (proposé au fil de La lucarne, qui travaille sur ses fichiers) : démo en pilote automatique, aide clavier fixe retirée du match, commandes dans « ? » et Pause.
- [x] Dernier étage : une montée jouée en démo (vrais éléments du jeu : cadran, question, réponses, pions), règles derrière le « ? », code replié, parcours salon commun (réglages dans une feuille), démo à droite sur ordinateur.
- [ ] La balance, Le nain et les 5 questions : fil « Accueil de La balance et du nain ».
- [ ] Le contrat, Tierlist : « ? » et démo courte (fil « Accueil du contrat et de la Tierlist »).

## Fini quand
Chaque jeu a son accueil vérifié à 390 px et à l'ordinateur ; plus aucune commande affichée en permanence ; lint, tests unitaires et navigateur passent.
