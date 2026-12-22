# Boutons dans le style du menu, morceau 1

Fait : le PO a validé la maquette « Boutons dans le style du menu » (planche + téléphones, sources dans `docs/design/boutons/`). Premier morceau appliqué :
- `src/styles/tokens.css` : `--r-relief`, `--bord-action`, `--bord-carte`, `--or-bord`, `--ombre-action` (clair et sombre).
- `src/styles/composants.css` : `.bouton` rouge en relief qui s'enfonce, `.bouton.second` carte posée, `.bouton.texte` discret avec un petit bord, `.bouton.sombre` en relief, `.rond` carte ronde (à plat dans un champ ou une infobulle), `.ici` en or, `.cartouche` (choix collés), `.pastille` carte posée et or quand choisie, `.jouet` qui se penche au survol d'un bouton.
- Sections aux couleurs propres : contrat (bureau et papier), Dernier étage (velours, feuille ivoire), récap jaune des Jungles.
- Écrans : Bazar (rayons en or), Classements (carte ronde), Rejoindre une partie, La fiche du jeu, barre du bas de l'atelier.
- `navigation.css` : seuls les ronds de la carte du compte restent à plat sur l'or (comme dans le menu validé).
- Copie du design system (`docs/design/comptoir/`) et README « Les boutons » réécrits.

Pour reprendre : morceaux 2 (choix en or) et 3 (jeux), voir `docs/taches/T-da-boutons-partout.md`. Outil pour trouver les boutons hors famille : regrouper les éléments cliquables par allure (forme, fond, bord) page par page.
