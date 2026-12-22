# La file : son univers

Proposition du 22/12, maquette seulement : rien n'est changé sur le site. Les règles restent celles de `README.md` et de `src/lib/file.ts`. Cet univers remplacerait la file d'attente du comptoir.

**Le grand huit d'un parc, au coucher du soleil.** La file, c'est le train arrêté dans la descente : le 1 dans le wagon de tête, en bas, le 100 tout en haut.

| Dans le jeu | Au parc |
|---|---|
| Le ticket secret | caché, on le touche pour le voir ; le palet d'un jeu de force monte à son numéro |
| La réponse | une planche à côté de son wagon |
| Se ranger | on saute dans le wagon d'à côté (deux flèches, ou glisser) |
| L'appel | les tickets se retournent un par un, du 1 vers le 100 |
| Le verdict | tampon « Nul », puis le train part : les nuls sont éjectés dans la boucle, avec des ballons |
| La patience (sonnettes) | les boulons du manège : un nul, un boulon qui tombe |
| « Service parfait » | « Tour parfait » : un boulon revient |
| « Comptoir fermé », « Service terminé » | « Manège fermé », « Terminus » |
| La fin | la photo souvenir, prise pour de vrai dans la descente |

- Maquette jouable : https://claude.ai/artifact/QLgwiowPSmYJ3t6uaPWyHT, sources dans `maquette/`.
- Voir en local : `python3 docs/design/modeles/plein-jour/construire.py la-file`, puis ouvrir `maquette/sortie/index.html`. Avec `?test`, `window.__jeu.avance(secondes)` déroule la partie sans attendre.
- La maquette joue 3 manches (5 par défaut sur le site) et 8 cartes.
- Polices de la maquette : Bungee et Baloo 2 (chargées chez Google ici ; à servir par notre serveur si on construit).
- Pas dans la maquette : les réglages du salon, la recherche d'affiches, plus de 9 joueurs, la musique (planche d'écoute du PO).
- À confirmer par le PO : l'univers, les boulons à la place des sonnettes, les nouveaux mots, la musique ensuite.
