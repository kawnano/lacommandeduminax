# La balance : son univers

Proposition du 22/12, maquette seulement : rien n'est changé sur le site. Les règles du jeu ne bougent pas (`src/lib/balance.ts`).

**Une poutre de chantier, en plein ciel, au bout d'une grue, au-dessus de la ville.** La poutre est l'échelle de 0 à 100.

| Dans le jeu | Sur le chantier |
|---|---|
| La balance (celui qui voit la cible) | dans la cabine de la grue ; lui seul voit les zones 4, 3 et 2 peintes sur la poutre |
| L'indice (mot, membre, œuvre) | une grande pancarte pendue à la grue |
| Se placer | on glisse sa figurine sur la poutre ; « Je pose » : elle s'assoit |
| La révélation | tout le monde atterrit, les uns sur les autres si c'est serré ; le crochet descend sur la cible et soulève |
| Trop loin | parachute |
| La fin | podium de poutres empilées |

- Maquette jouable : https://claude.ai/artifact/3oEcR8qg8JGjR5p5zF9BvH, sources dans `maquette/`.
- Voir en local : `python3 docs/design/modeles/plein-jour/construire.py la-balance`, puis ouvrir `maquette/sortie/index.html`. Avec `?test`, `window.__jeu.avance(secondes)` déroule la partie sans attendre.
- Polices de la maquette : Saira et Saira Stencil One (chargées chez Google ici ; à servir par notre serveur si on construit).
- Pas dans la maquette : les réglages du salon, la recherche d'affiches pour une œuvre, la musique (planche d'écoute du PO).
- À confirmer par le PO : l'univers, et la musique ensuite.
