# Le poids lourd · mêlée sur un ring de catch 

Tous sur le ring, le dernier debout gagne la ceinture. Demandé par le PO le 22/12 (« tous sur un ring et le dernier qui reste gagne »). Maquette validée (« c'est excellent j'aime beaucoup », 22/12), puis construit sur le site. Son univers est le ring de catch et son public (« chaque jeu a son propre univers », le PO, 22/12).

- Maquette en ligne (privée) : https://claude.ai/artifact/9XmGKwMJ3aSpJpYmu9ZNzv
- En local : `python3 construire-modeles.py` (produit `maquette/modeles.js`), puis `python3 -m http.server` dans `maquette/` et ouvrir `index.html`. `?test` arrête la boucle et expose `window.__pl` ; `essai.html` dessine une image précise d'un combat.

## Le combat
- De 4 à 9 figurines, un combat dure entre 1 min 30 et 2 min (« entre 1min30 et 2 minutes », le PO, 22/12), en quatre rounds. Les places vides sont jouées par l'ordinateur.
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

## Sur le site
- Page `/jeux/poids-lourd` : seul contre 3, 5 ou 8 adversaires, sans compte ; `/jeux/poids-lourd/CODE` : à distance, à 9 au plus, l'ordinateur prend les places vides et celles de ceux qui partent.
- Les règles (`src/lib/poids-lourd/regles.ts`) sont celles de la maquette et servent aux deux : le téléphone en solo, le serveur en salon (60 pas par seconde, 30 images envoyées, `melee.ts`). Le rythme se règle là, dans `RYTHME` et `CHUTES`.
- `src/server/salons/poids-lourd/` : le salon. `src/components/poids-lourd/` : scène 3D, sons, moteur, écrans. `src/styles/poids-lourd.css`.
- La figurine animée en perspective est commune : `src/components/jeux/figurines-perspective.ts` (`docs/design/modeles/LISEZMOI.md`).
- Pas de classement : le vainqueur porte la ceinture, le salon compte celles de chacun. Le jeu compte dans les parties en cours, les amis en ligne et les statistiques.
- Musique `poids-lourd` (rock de gala, `maquette/son.js`) : sur le site depuis le 22/12, à la demande du PO, un peu plus basse que dans la maquette (`niveau` dans `src/components/son/musique.ts`).
- Encore à vérifier sur un vrai téléphone : la fluidité à neuf (la scène se dessine moins fin seulement si ça la rend plus fluide, jamais pixelisée : `src/components/jeux/finesse.ts` ; sans carte graphique, menus et pause sur une image fixe, combat allégé ; `?ring3d` garde les menus animés).
