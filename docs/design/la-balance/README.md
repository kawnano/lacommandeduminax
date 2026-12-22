# La balance : son univers

Maquette seulement : rien n'est changé sur le site. Les règles du jeu ne bougent pas (`src/lib/balance.ts`).

## Ce qui a été essayé
- 22/12, v1 : une poutre de chantier au bout d'une grue. **Refusée par le PO** : « j'aime pas du tout la balance sur la poutre, le système d'aiguille est quand même plus parlant, on doit pas réinventer la roue ». Leçon : l'aiguille et le cadran sont le jeu, l'univers se construit autour, sans y toucher.
- 22/12, v2 (cette maquette) : **le poste de police**. La balance, c'est celui qui sait.

| Dans le jeu | Au poste |
|---|---|
| Le cadran et l'aiguille | un détecteur posé sur le bureau ; même demi-cercle, mêmes traits, mêmes zones 4, 3 et 2, même geste que sur le site |
| La balance (celui qui voit la cible) | debout contre la toise, sous la lampe ; il tient son indice sur une pancarte |
| Se placer | on tourne l'aiguille au doigt, sa tête suit au bord du cadran |
| La révélation | toutes les têtes apparaissent, l'aiguille s'affole, puis s'arrête sur la cible |
| Deux têtes au même endroit | elles s'écartent, une tige montre leur vraie place |
| La fin | le podium devant la toise |

- Maquette jouable : https://claude.ai/artifact/3oEcR8qg8JGjR5p5zF9BvH, sources dans `maquette/`.
- Voir en local : `python3 docs/design/modeles/plein-jour/construire.py la-balance`, puis ouvrir `maquette/sortie/index.html`. Avec `?test`, `window.__jeu.avance(secondes)` déroule la partie sans attendre.
- Polices de la maquette : Archivo et Bowlby One (chargées chez Google ici ; à servir par notre serveur si on construit).
- Pas dans la maquette : les réglages du salon, la recherche d'affiches pour une œuvre, la musique (planche d'écoute du PO).
