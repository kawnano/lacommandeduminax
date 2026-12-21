# Navigation et progression : ta figurine tient la maison

*Proposition du 21/12/2026 (designer), à partir du relais de Codex. Pas encore validée par le PO, rien n'est construit sur le site.*

Maquette cliquable : https://claude.ai/artifact/717hV9uwX7mRasDGWeWdpj. Sources : `maquette/`. Pour l'assembler : `python3 docs/design/navigation/maquette/construire.py <dossier>`, puis ouvrir `<dossier>/index.html`.

## Ce que la version de Codex posait comme problème
- L'ordinateur reprenait le menu du téléphone sur le côté : 9 boutons, et un accueil perdu au milieu du vide.
- La progression occupait 2 onglets sur 5, plus la collection, alors que les 3 onglets sont validés depuis le 18/12.
- Le Bazar vendait des lunettes de soleil déjà gratuites dans l'atelier de la figurine.
- « Défis » désignait déjà les défis entre joueurs (« te défie au nain »).
- On gagnait dans une fenêtre, loin de sa figurine.

## La proposition
1. **Les 3 onglets restent** (Accueil, The Jungles, Jeux), avec des objets en 3D à la place des icônes. La progression ne s'ajoute pas au menu : elle vit avec ta figurine.
2. **Ordinateur** : à gauche, toujours visible, ta figurine derrière son comptoir, ton niveau et la commande du jour. Survoler un objet du Bazar l'essaie tout de suite sur elle. Le menu est en haut.
3. **Téléphone** : un comptoir en bas, avec 4 objets posés dessus. Le quatrième est ta tête : la page « Moi » (figurine, niveau, commande, récaps, Tierlists, compte). La pastille compte ce qu'il reste à faire.
4. **La commande du jour** : un ticket de caisse de 3 lignes qui envoie vers les jeux. Complet, il est tamponné « Servi ».
5. **Le niveau** : la barre finit sur l'objet à gagner, pas sur un chiffre.
6. **Le Bazar** réunit boutique et collection (filtre « À moi »). Les murs changent tout le décor de la colonne.
7. **Le gain** : la figurine prend tout l'écran, reçoit ses Minax, passe au niveau suivant et montre sa nouvelle pose.
8. **Sans compte** : une figurine grise, « Il te manque une tête », et « Créer ma figurine ».

## À trancher par le PO
`docs/decisions/a-trancher/2026-12-21-navigation-et-progression.md`.

## Pour construire ensuite
- Les gains sont attribués par le serveur, jamais par le navigateur. Les parties sont déjà en base.
- Les défis entre joueurs (`Defis.tsx`) restent en place ; la maquette ne les montre pas.
- Un objet de tête se calcule pour chaque figurine, comme le bonnet de Noël (`noel.mjs`) ; un mur ou un compagnon marche avec toutes. Commencer par les murs et les compagnons.
- Pendant les fêtes, le bonnet de Noël et un objet de tête ne peuvent pas être portés ensemble : l'objet choisi par la personne gagne.
- Les personnages à débloquer dans La lucarne restent dans La lucarne.
- La colonne et ses images ne doivent pas ralentir le téléphone (budget des tests).
- Les pages de la maquette sont des captures du site au commit c5dcb44, avec ses styles figés (`site.css`).

## Vérifié
Parcours complet à 320, 390 (664 et 844 de haut), 820, 1100, 1280 et 1440 px, en clair et en sombre pour 390 et 1440 : aucun débordement, aucune erreur. Clavier, retour arrière et mouvements réduits vérifiés dans Chromium. Safari non vérifié.

Les objets et accessoires 3D se recalculent avec `objets-3d/` (`modeles.mjs`, `rendre.mjs`, `finir.py`).
