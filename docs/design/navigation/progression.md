# Navigation et progression : deux organisations, un même décor

*Proposition du 21/12/2026 (designer). 2e version, après le retour du PO. Pas encore validée, rien n'est construit sur le site.*

Maquette cliquable : https://claude.ai/artifact/717hV9uwX7mRasDGWeWdpj. Sources : `maquette/`. Pour l'assembler : `python3 docs/design/navigation/maquette/construire.py <dossier>`, puis ouvrir `<dossier>/index.html`.

## Le retour du PO sur la 1re version (21/12)
« Tu n'as pas pris en compte ce qu'on s'était dit avec Codex sur le fait de ne pas faire la même chose sur le desktop et téléphone, tu n'as pas repris les belles illustrations. Moi ce que je voulais comme ajustement c'est l'organisation, l'affichage et la logique expérience utilisateur à améliorer. Là tu as tout cassé du charme créé. »

La 1re version (figurine derrière un comptoir, 3 onglets, objets refaits) est abandonnée. **Le style de Codex est la base** : maison, trophée, manette, liste, boutique et roue en relief, carte jaune à rayons et son socle, ticket perforé, cartes d'objets pastel, écran de victoire.

## Ordinateur : tout se voit d'un coup, à la souris
- **Menu** en colonne, illustrations deux fois plus grandes, en deux groupes : jouer (Accueil, The Jungles, Jeux), puis gagner (Défis, Bazar, Collection). En bas, une seule carte : profil, niveau, solde, inviter, réglages.
- **Accueil** sur tout l'écran : l'affiche, les jeux, et la commande du jour en ruban dessous.
- **Défis, Bazar, Collection, Profil** : la figurine reste à gauche, seule la droite change.
- **Bazar** : survoler un objet l'essaie sur la figurine. Cliquer le garde et affiche le prix sous elle. Plus de fenêtre.
- **Gain** : figurine à gauche, récompenses à droite.

## Téléphone : une chose à la fois, au pouce
- **Menu** en bas, cinq entrées illustrées.
- **Défis** : le défi à finir passe en premier, en grand, avec son bouton. Les défis faits viennent après.
- **Bazar** : deux cartes par ligne, « À vendre » et « À moi ». Un objet s'ouvre dans une feuille qui monte du bas, la figurine le porte en grand, le bouton est sous le pouce.
- **Gain** : la même feuille, avec la figurine en grand.

## La logique
- L'XP fait monter de niveau, les Minax s'achètent au Bazar, les exploits ne s'achètent pas. Avant, « À débloquer » mélangeait les trois.
- « Encore un but ! » lance le jeu directement, sans repasser par Défis.
- Après le gain, le site propose un objet que l'on peut déjà payer.
- S'il manque des Minax, le bouton dit comment les gagner.

## Ce qui reste ouvert
- Cinq entrées remplacent les trois onglets validés le 18/12, et le mot « Défis » sert déjà aux défis entre joueurs : `docs/decisions/a-trancher/2026-12-21-navigation-et-progression.md`.
- La maquette est en clair seulement, avec compte. Le mode sombre et le visiteur sans compte viendront après la validation.

## Pour construire ensuite
- Les gains sont attribués par le serveur, jamais par le navigateur, une seule fois.
- Les lunettes et la pose se calculent figurine par figurine (`objets-3d/`) ; un compagnon ou une aura marche avec toutes. Sur le Roi gobelin, les lunettes sont encore un dessin posé.
- Les pages du site dans la maquette sont des captures au commit c5dcb44, avec leurs styles figés (`site.css`).
