---
responsable: claude (designer, dev-front)
statut: en relecture
dépend de: T-da-design-system
branche: claude/boutons-da-179792114531376
pr: 53, 107, (troisième passage en cours)
---
# Une vraie DA pour tous les boutons, sélections et suggestions

Demande du PO (18/12) : « aucun bouton ne soit juste un texte souligné », une vraie DA respectée partout (sélection, suggestions, boutons), clair et sombre, téléphone et ordinateur.

Hors de cette tâche (autres fils) : inscription, profil, réglages son et apparence, aperçu du lien partagé et partage du site.

Fichiers : `src/styles/composants.css`, `src/styles/site.css`, feuilles de style des écrans (`src/styles/*.css`), composants qui utilisent un lien souligné ou un bouton maison, `docs/design/comptoir/` (composants et README).

Fini quand :
- plus aucun texte souligné qui sert de bouton ou de lien d'action ;
- les variantes de boutons sont définies une fois dans le style commun (principal rouge, contour, discret, rond, petit) avec survol, appui, choisi, désactivé et focus, en clair et en sombre ;
- sélections (pastilles, segments, œuvres choisies) et suggestions de recherche suivent les mêmes règles ;
- captures avant/après à 390 px et sur ordinateur, clair et sombre ;
- lint, types, tests unitaires et navigateur passent.

## Deuxième passage (22/12)
Demande du PO : réglages en jeu, invitation, tous les boutons. PR #107 : Inviter illustré, Fermer commun, La lucarne, Retour de l'atelier.

## Troisième passage (22/12) : le style du menu partout
Le PO : « quand je parle de la DA je parle des boutons de navigations très stylisés et très visuels ». Maquette validée (« Oui, applique partout ») : `docs/design/boutons/`, décision `docs/decisions/validees/2026-12-22-boutons-style-du-menu.md`.
- Morceau 1 : la famille commune (`composants.css`, `tokens.css`) en relief, cartes posées, or pour le choix ; sections aux couleurs propres (contrat, Dernier étage, papier) ; Bazar, Classements, Rejoindre, La fiche du jeu.
- Morceau 2 : choix en or partout (segments des salons, délais du contrat, paquets, modes et modèles de la Tierlist, tuiles de l'atelier, membres choisis), anneau d'or (`--or-trait`) autour des têtes, œuvres et vignettes choisies, interrupteurs d'or, touches en petites cartes.
- Morceau 3 : boutons propres aux jeux en relief (La lucarne : blanc, jaune, verre ; La course du rat ; ronds des salons et des jeux ; Dernier étage en velours) et la manette 3D sur « Créer un salon » et « Ouvrir une cabine ».
