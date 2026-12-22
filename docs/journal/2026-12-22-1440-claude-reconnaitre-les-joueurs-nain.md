# Reconnaître chaque joueur : Le nain

- **Qui** : Claude (dev-front et dev-back)
- **Fait** : couleur et nom des deux joueurs dans Le nain (salon, en-tête, réponses, résultats) ; la petite figurine reste dans les réponses, avec ses trois lettres. Le nain qui mène le jeu n'a ni couleur ni nom.
- **Contrat** : `couleur: number` en plus dans `JoueurNainVue`.
- **Pour reprendre** : le nouvel univers du Nain (la mine, PR 138) garde cette couleur ; mode d'emploi dans `docs/design/reconnaitre-les-joueurs/README.md`.
