# 19/12 12h03 · Claude (dev-front) · Accueil du Contrat et de la Tierlist

Modèle de l'accueil des jeux (`docs/design/accueil-jeux/`, décision du 19/12) appliqué au Contrat et à la Tierlist, avec le kit commun (`src/components/jeux/`), sans le modifier.

## Fait
- **Le contrat** (`/contrat`) : sans contrat et sans rien qui presse, l'accueil du jeu en plein écran : titre, « Une cible. Une mission. Pas un mot. », une démo de 9 s (le parrain glisse une enveloppe, le contrat sort, la cible dit la phrase, tampon « Rempli »), « Écrire un contrat » en rouge (choix du PO du 17/12), « Demander un contrat » à côté, le registre replié dans une feuille (« Le registre »), les règles derrière « ? ». Avec un contrat en main, ou une affaire à trancher, le bureau reste comme avant, avec un « ? » dans son coin.
- **La Tierlist** (`/tierlist`) : l'accueil du jeu : titre, « Classe tout, de S à D. », une démo de 8 s (une carte à la fois tombe sur sa ligne de l'ardoise, puis « Partage l'image »), « Classer » la tierlist des membres (ou « Créer une tierlist » s'il n'y en a pas), puis en petit « Créer une tierlist » et « Toutes les tierlists ». La liste complète passe à `/tierlist/toutes` (les flèches retour du jeu et de la création y mènent).
- Ordinateur : le panneau à gauche, la démo à droite (cadre du kit). Mouvements réduits : la démo s'arrête sur la fin.
- Tests : accueil de la Tierlist (action, « ? », liste à part, mise en page ordinateur), accueil du contrat dans le parcours « demander » ; `/tierlist/toutes` ajoutée aux pages publiques vérifiées.

## Fichiers
`src/components/contrat/` (Entree, DemoContrat, Bureau), `src/app/(site)/contrat/page.tsx`, `src/components/tierlist/` (Entree, DemoTierlist, Creer, Jeu), `src/app/(site)/tierlist/page.tsx` et `toutes/page.tsx`, `src/styles/contrat.css`, `src/styles/tierlist.css`, `tests/navigateur/` (contrat, tierlist, aide).

## Pour reprendre
- La case « Le contrat, Tierlist » de `docs/taches/T-accueil-jeux.md` est à cocher par le fil qui tient cette tâche.
- Captures : `/mnt/project-files/captures/accueil-contrat-tierlist/`.
- Vérifié en Chromium à 375, 390 (664 et 844 de haut) et 1280 ; Safari se vérifie dans les vérifications de GitHub.
