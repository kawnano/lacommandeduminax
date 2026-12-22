# La balance : son univers

Construit le 22/12 sur /jouer, d'après la maquette jouable. Les règles du jeu ne bougent pas (`src/lib/balance.ts`).

## Ce qui a été essayé
- 22/12, v1 : une poutre de chantier au bout d'une grue. **Refusée par le PO** : « j'aime pas du tout la balance sur la poutre, le système d'aiguille est quand même plus parlant, on doit pas réinventer la roue ». Leçon : l'aiguille et le cadran sont le jeu, l'univers se construit autour, sans y toucher.
- 22/12, v2, validée par le PO : **le poste de police**. La balance, c'est celui qui sait.

| Dans le jeu | Au poste |
|---|---|
| Le cadran et l'aiguille | un détecteur posé sur le bureau ; même demi-cercle, mêmes traits, mêmes zones 4, 3 et 2, même geste que sur le site |
| La balance (celui qui voit la cible) | debout contre la toise ; il tient son indice sur une pancarte |
| Se placer | on tourne l'aiguille au doigt, sa tête suit au bord du cadran |
| La révélation | toutes les têtes apparaissent, l'aiguille s'affole, puis s'arrête sur la cible |
| Deux têtes au même endroit | elles s'écartent, une tige montre leur vraie place |
| La fin | le podium devant la toise |

- Maquette jouable : https://claude.ai/artifact/3oEcR8qg8JGjR5p5zF9BvH, sources dans `maquette/`.
- Voir en local : `python3 docs/design/modeles/plein-jour/construire.py la-balance`, puis ouvrir `maquette/sortie/index.html`. Avec `?test`, `window.__jeu.avance(secondes)` déroule la partie sans attendre.
- Polices de la maquette : Archivo et Bowlby One (chargées chez Google ici ; à servir par notre serveur si on construit).
- Pas dans la maquette : les réglages du salon, la recherche d'affiches pour une œuvre, la musique (planche d'écoute du PO).

## Sobre mais habillé (le PO, 22/12)
« On reste sobre mais habillé, et avec de l'interaction et un thème général. » Le site a donc moins de décor que la maquette : un mur uni, la toise, un bureau uni. Ni lampe, ni classeur, ni tableau d'enquête, ni gyrophare. Les couleurs vives sont celles des joueurs et des zones.

## Sur le site
| Fichier (`src/components/balance/`) | Ce qu'il fait |
|---|---|
| `poste/cadran.ts` | Où tombe une valeur sur le cadran, et comment les têtes s'écartent (servi aussi au cadran à plat) |
| `poste/horloge.ts`, `poste/revelation.ts` | Le déroulé de la révélation : les têtes, l'aiguille qui s'affole, l'arrêt, les points |
| `poste/modeles.ts`, `poste/scene.ts` | Le détecteur, la toise, la pancarte, le podium, les cadrages |
| `poste/partie.ts`, `poste/demo.ts` | La scène suit une vraie partie ; la manche qui se joue seule à l'accueil |
| `Poste.tsx`, `poste/lien.ts` | Le branchement à l'écran ; la 3D n'est téléchargée qu'en partie |

- **Reconnaître chaque joueur** : sa couleur derrière sa tête et sur sa tige, ses trois lettres au pied, remplacées par ses points à la révélation ; le nom de la balance est sur sa pancarte.
- **Sans 3D** : le même jeu à plat. **Mouvements réduits** : la révélation est montrée d'un coup.
- **`?balance3d`** dans l'adresse force la 3D sans carte graphique (captures et tests).
