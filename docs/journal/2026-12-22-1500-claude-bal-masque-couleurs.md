# 22/12/2026, 15 h · Claude · Le bal masqué : une couleur et un nom par joueur

**Fait** : la règle commune des joueurs (`docs/design/reconnaitre-les-joueurs/`, validée par le PO) dans Le bal masqué, en salon : masque et cercle au sol à la couleur du joueur, nom au-dessus de la tête, votes et fin en petites têtes avec leurs trois lettres. Masque gris pour l'ordinateur ; rien ne change seul contre lui. Le script de l'affiche est rangé dans `docs/design/bal-masque/affiche/`.

**Fichiers** : `src/components/bal-masque/`, `src/server/salons/bal-masque/moteur.ts`, `src/lib/bal-masque/salon.ts`, `src/styles/bal-masque.css`, tests.

**Vérifié** : à neuf sur téléphone, à sept téléphone couché, à cinq sur ordinateur.

**Pour reprendre** : refaire l'affiche quand les nouvelles tenues (PR 124) sont dans `main`.
