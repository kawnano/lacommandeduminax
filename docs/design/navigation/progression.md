# Navigation et progression : deux organisations, un même décor

*Proposition du 21/12/2026 (designer). 3e version. Pas encore validée, rien n'est construit sur le site.*

Maquette cliquable : https://claude.ai/artifact/717hV9uwX7mRasDGWeWdpj. Sources : `maquette/`. Pour l'assembler : `python3 docs/design/navigation/maquette/construire.py <dossier>`, puis ouvrir `<dossier>/index.html`.

## Le retour du PO sur la 1re version (21/12)
« Tu n'as pas pris en compte ce qu'on s'était dit avec Codex sur le fait de ne pas faire la même chose sur le desktop et téléphone, tu n'as pas repris les belles illustrations. Moi ce que je voulais comme ajustement c'est l'organisation, l'affichage et la logique expérience utilisateur à améliorer. Là tu as tout cassé du charme créé. »

La 1re version (figurine derrière un comptoir, 3 onglets, objets refaits) est abandonnée. **Le style de Codex est la base** : maison, trophée, manette, liste, boutique et roue en relief, carte jaune à rayons et son socle, ticket perforé, cartes d'objets pastel, écran de victoire.

## La 3e version : plus de page Défis (21/12, 23h20)
Le PO a demandé de justifier la page Défis. Elle ne tenait pas : on vient jouer, pas « voir ses défis » ; trois lignes ne font pas une page ; l'accueil montrait déjà la même chose ; elle prenait une place sur cinq au téléphone. « Propose cette nouvelle version. »

**Quatre entrées partout** : Accueil, The Jungles, Jeux, Bazar. On ne se perd pas d'un écran à l'autre ; c'est la façon de s'en servir qui change. S'il reste un défi, « 2/3 » s'affiche sur Accueil quand on est ailleurs.

| | Ordinateur : tout d'un coup, à la souris | Téléphone : une chose à la fois, au pouce |
|---|---|---|
| Menu | Colonne à gauche, avec profil, niveau et solde | Barre en bas ; solde et profil en haut |
| Défis | Le ticket entier, à droite sous les jeux ; The Jungles garde toute la hauteur à gauche | Le prochain défi et « Jouer », entre The Jungles et les jeux ; le reste se déplie |
| Bazar | Survoler essaie sur la figurine, cliquer affiche le prix sous elle | Deux cartes par ligne ; une feuille monte du bas, la figurine porte l'objet |
| Profil | Figurine fixe à gauche ; niveaux, collection et exploit à droite | Figurine, niveaux, collection, l'un après l'autre |
| Gain | Figurine à gauche, récompenses à droite | La feuille, figurine en grand |

## La logique
- L'XP fait monter de niveau, les Minax s'échangent au Bazar, les exploits ne s'achètent pas.
- Un défi se lance de là où on le voit, sans page intermédiaire. L'affiche du jeu porte aussi l'étiquette du défi.
- Équiper la pose gagnée ouvre le profil : on la voit tout de suite sur sa figurine.
- Une fois la commande finie, le ticket propose un objet que l'on peut déjà payer.
- S'il manque des Minax, le bouton dit comment les gagner.
- Ce qui se vend est au Bazar, ce qui est à soi est dans le profil. Un seul endroit pour chaque chose.

## Ce qui reste ouvert
- Le Bazar s'ajoute aux trois onglets validés le 18/12 : `docs/decisions/a-trancher/2026-12-21-navigation-et-progression.md`.
- La maquette est en clair seulement, avec compte. Le mode sombre et le visiteur sans compte viendront après la validation.
- Après la cérémonie, le ticket pourra remonter sur l'accueil.

## Pour construire ensuite
- Les gains sont attribués par le serveur, jamais par le navigateur, une seule fois.
- Les lunettes et la pose se calculent figurine par figurine (`objets-3d/`) ; un compagnon ou une aura marche avec toutes. Sur le Roi gobelin, les lunettes sont encore un dessin posé.
- Les pages du site dans la maquette sont des captures au commit c5dcb44, avec leurs styles figés (`site.css`).
