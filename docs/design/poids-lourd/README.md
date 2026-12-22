# Le poids lourd · mêlée sur un ring de catch (maquette)

Tous sur le ring, le dernier debout gagne la ceinture. Demandé par le PO le 22/12 (« tous sur un ring et le dernier qui reste gagne »). Maquette jouable seulement : rien n'est sur le site avant son feu vert. Son univers est le ring de catch et son public (« chaque jeu a son propre univers », le PO, 22/12).

- Maquette en ligne (privée) : https://claude.ai/artifact/9XmGKwMJ3aSpJpYmu9ZNzv
- En local : `python3 construire-modeles.py` (produit `maquette/modeles.js`), puis `python3 -m http.server` dans `maquette/` et ouvrir `index.html`. `?test` arrête la boucle et expose `window.__pl` ; `essai.html` dessine une image précise d'un combat.

## Le combat
- De 4 à 9 figurines, un combat dure entre 1 min 30 et 2 min (« entre 1min30 et 2 minutes », le PO, 22/12), en quatre rounds. Les autres sont joués par l'ordinateur dans la maquette.
- **Charger** : maintenir, relâcher. Plus on maintient, plus le choc est fort et long.
- **Saisir** : tout près, on soulève l'adversaire, on le porte vers le bord et on le jette. Il passe par-dessus les cordes si une a déjà cassé de ce côté. Celui qui est porté se débat en tapant vite.
- **Les cordes** : trois par côté. Elles renvoient ; un corps projeté fort en casse une. À zéro, le côté est ouvert.
- **Le ring rétrécit** : un bord tremble quatre secondes puis tombe (alertes à 34, 62 et 88 s). Des cordes neuves montent autour de ce qui reste : trois par côté aux rounds 2 et 3, une seule au dernier. Vers 1 min 40, les quatre derniers panneaux tombent un par un. Il y a toujours un gagnant.
- **Le poids** : sortir quelqu'un donne 22 % de son poids. On grossit, on cogne plus fort, on va moins vite.
- **Le public lance** une chaise (prochain choc bien plus fort), une banane (glissade) ou un poulet (+14 kg).
- **Éliminé, on reste dans la partie** : on rejoint le premier rang et on choisit quoi lancer, et où.
- Commandes : pouce gauche pour bouger, boutons Charger et Saisir ; au clavier flèches, Espace, Entrée. Les gestes s'affichent une fois, quand ils servent.

## Équilibre
400 combats simulés par taille de groupe (4, 6 et 9) : durée médiane 1 min 42 à 1 min 44, 93 à 96 % des combats entre 1 min 30 et 2 min. À neuf, la première sortie arrive vers 20 s et il reste cinq figurines à une minute ; chaque figurine gagne entre 8 et 14 % du temps (11 % serait parfait). Les lourds poussent plus fort, les légers courent et chargent plus vite. Tout le rythme se règle dans `RYTHME` et `CHUTES`, en haut de `regles.js`.

## Choix de Claude, à confirmer par le PO
Le poids gagné en sortant quelqu'un, le lancer depuis le public, les trois objets, aucun pouvoir propre à chaque figurine (La lucarne en a déjà).

## Pour le site, après le feu vert
- Le combat à distance passe par les salons (`src/server/salons/`), comme le duel de La lucarne : `regles.js` n'utilise pas le navigateur et peut tourner sur le serveur.
- `figurines.js` est la figurine animée commune avec une caméra en perspective, une bascule du corps et une ombre portée : à ajouter au modèle commun (`docs/design/modeles/LISEZMOI.md`, PR 106) avec le fil qui en est propriétaire. Les objets (chaise, banane, poulet, ceinture), le ring et le public sont dans `scene.js` et peuvent servir ailleurs.
- Musique `poids-lourd` (rock de gala, `son.js`) : à passer par la planche d'écoute du PO avant le site.
- À vérifier sur un vrai téléphone : la fluidité à neuf figurines (la maquette dessine moins fin si l'appareil est lent).
