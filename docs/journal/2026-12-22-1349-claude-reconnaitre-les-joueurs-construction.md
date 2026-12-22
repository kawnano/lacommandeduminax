# Reconnaître chaque joueur : règle commune, Dernier étage et La lucarne

- **Qui** : Claude (dev-front et dev-back)
- **Fait** : une couleur par joueur donnée par le serveur à l'arrivée, qui ne bouge plus si quelqu'un part ; petite tête et trois lettres, ou pseudo entier quand il y a la place. Branché dans le salon commun, Dernier étage (votes compris) et La lucarne en duel (cercle au sol, pseudo au-dessus, noms en haut et au salon). Contre l'ordinateur, La lucarne ne change pas.
- **Contrat** : `couleur: number` en plus dans `JoueurEtageVue` et `JoueurLucarneVue`, facultatif dans `JoueurSalon`.
- **Défaut corrigé au passage** : dans Dernier étage, l'énoncé pouvait partir vide quand le minuteur d'ouverture des portes sonnait une milliseconde trop tôt ; la question restait cachée jusqu'à la fin du chrono. Même code dans `src/server/salons/nain/moteur.ts` (`poser`), à corriger par le chantier du Nain.
- **Fichiers** : `src/lib/joueurs.ts`, `src/components/jeux/marque.tsx`, `src/styles/marque.css`, `src/components/jeux/salon.tsx`, `src/components/etage/`, `src/components/lucarne/`, `src/server/salons/{etage,lucarne}/moteur.ts`, `src/lib/etage.ts`, `src/lib/lucarne/duel.ts`, `src/styles/etage.css`.
- **Vérifié** : à 375, 390 et 1280 px, avec 2, 4 et 8 joueurs, dont des figurines en double et huit votes sur la même réponse. Pas essayé sur un vrai téléphone.
- **Pour reprendre** : brancher les autres jeux après la fusion de leurs chantiers, mode d'emploi dans `docs/design/reconnaitre-les-joueurs/README.md`.
