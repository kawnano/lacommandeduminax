# 23/12 15h40 · Claude (dev-back) · Images : une seule file, des limites plus justes

- Fait : les portraits des figurines rapides passent par la même file que les autres images (`src/server/dessin.ts`) ; le nombre de nouvelles images se compte par visiteur, une image déjà faite est toujours servie ; une image de catalogue n'est gardée qu'une fois sur le disque, et plus du tout quand la place manque ; l'aperçu d'une partie finie est le même pour toutes ; en-tête de sécurité des pages dans `next.config.ts` ; le limiteur ne relit sa mémoire qu'une fois par minute.
- Vérifié : tests unitaires ajoutés (`dessin.test.ts`, catalogue, limiteur, portraits, contrat).
- Pour reprendre : toute nouvelle image dessinée par le serveur passe par `aSonTour` ou `dessiner`.
