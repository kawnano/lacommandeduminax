# Reconnaître chaque joueur en partie : une couleur et un nom, la petite figurine reste

- **Date** : 22/12/2026, 13h31 (Paris)
- **Question** : ajouter une couleur et un nom par joueur dans tous les jeux, pour distinguer deux joueurs qui ont la même figurine ?
- **Mots du PO** : « oui on ajoute le nom partout mais on ne supprime pas pour autant la petite figurine on est d'accord ? »
- **Décision** :
  1. La règle de `docs/design/reconnaitre-les-joueurs/README.md` s'applique à tous les jeux à plusieurs.
  2. La petite figurine reste partout, votes et réponses compris : le nom s'ajoute, il ne remplace rien.
  3. Le poids lourd accepte deux joueurs avec la même figurine.
