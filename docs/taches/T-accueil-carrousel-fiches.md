---
responsable: claude (designer et dev-front), reprise possible par Codex
statut: construit (21/12) : carrousel et accueil (PR 92), fiches des 8 jeux (PR suivante)
dépend de: demande du PO le 21/12 (docs/decisions/validees/2026-12-21-carrousel-en-cercle-et-jungles-en-avant.md)
branche: claude/project-thread-jnkpq5
---
# Carrousel en cercle, The Jungles en avant, fiche de chaque jeu

## 1. Carrousel en cercle (fait)
- Code : `src/components/jeux/Carrousel.tsx` (tout le comportement), utilisé par `RangeeJeux` dans `src/components/jeux/CarteJeu.tsx`.
- Principe : une position `pos` qui ne fait que monter ou descendre ; le décalage de chaque affiche sur le cercle = `decalage(i, pos, n)`, entre -n/2 et n/2. `place(o)` donne la place : au milieu net, à ±1 plus petite (0,8), tournée de 16°, floue (3 px) et assombrie, à ±2 cachée derrière (jamais hors de l'écran, sinon le test « pas de défilement de côté » échoue).
- Gestes : glisser (souris ou doigt, `touch-action: pan-y` pour garder le défilement vertical), flèches du clavier, boutons « Jeu précédent / suivant » (ordinateur), toucher une voisine = elle vient au milieu sans s'ouvrir. Un clic juste après un glissé n'ouvre rien (`vientDeGlisser`). Le focus clavier (Tab) fait tourner aussi, mais pas le focus donné par un clic (`:focus-visible`), sinon la voisine s'ouvrait.
- Avance seule toutes les 3,2 s ; pause au survol, au toucher, au focus, hors écran, onglet caché ; jamais seule en « mouvements réduits ».
- Styles : `src/styles/accueil.css`, bloc « Le carrousel des affiches ». `--l` = largeur de l'affiche du milieu (10,25 rem au téléphone, 15 rem tablette, `min(19rem, 50cqi)` dans la colonne de droite sur ordinateur). Le décalage des voisines (72 % de `--l`) est la constante `PAS` du composant.

## 2. The Jungles en avant (fait)
- `src/styles/accueil.css` : téléphone (bloc `max-width:47.99rem`) titre 2,5 rem et figurine sur 31 % ; ordinateur (bloc `min-width:64rem`) colonnes 1,3 / 1, titre sur toute la largeur de l'affiche, figurine à droite aussi grande que l'écran le permet (`max-width: clamp(10rem, (100dvh - 30rem) * .75, 100%)`).
- Le téléphone tient au pixel près (iPhone 14 : 390 x 664 utiles, menu du bas à 597 px) : toute ligne ajoutée sur l'accueil fera défiler. Le test `membre : l'accueil…` de `tests/navigateur/accueil.spec.ts` le vérifie.

## 3. Fiche de chaque jeu (fait)
- Ce que c'est : dans « Comment jouer », une fiche qui se lit en 5 secondes : **le but** (une grande vignette et une ligne), **3 ou 4 étapes** (une vignette dessinée numérotée et quelques mots chacune), **à combien on joue**. Les commandes au clavier restent dessous sur ordinateur seulement (`<Gestes clavierSeulement>`), puisque la fiche montre déjà les gestes au doigt.
- Accès : le « ? » en haut, et une pastille « La fiche du jeu » sous la phrase de l'accueil de chaque jeu en salon (kit `AccueilJeu`, `src/components/jeux/accueil.tsx`). La course du rat et La lucarne ont leur propre accueil : la fiche est derrière leur « ? ».
- Code : `src/components/jeux/fiche.tsx` (le composant `FicheJeu` et les petits dessins : `Tete`, `Ligne`, `Gros`, `Bulle`, `Tampon`, `Carte`, `Ticket`, `Cadran`, `Choix`, `Chrono`, `Fleche`, `Geste`, `Etages`, `Rangs`, `Ballon`, `Picto`) ; `src/components/jeux/fiches.tsx` (les 8 fiches, une entrée par jeu, clés de `IdJeu`). Styles : fin de `src/styles/jeux.css`, classes `jf-`. Les couleurs viennent du jeu (la feuille reçoit sa classe).
- Branchement par jeu : `file/EntreeFile.tsx`, `balance/Entree.tsx` (`AideBalance`), `etage/EntreeEtage.tsx` (l'ancienne liste `Regles` est remplacée), `nain/EntreeNain.tsx` (`AideNain`), `contrat/Entree.tsx` (`AideContrat`, garde la ligne « Dans la pile »), `tierlist/Entree.tsx`, `course-du-rat/CourseDuRat.tsx` (garde la légende des bonus), `lucarne/commun.tsx` (`CommentJouer`).
- Ajouter un jeu : une entrée dans `FICHES`, puis `<FicheJeu fiche={FICHES.<id>} />` dans son « Comment jouer ». Règle : pas plus de 5 mots par étape, aucune phrase d'explication en plus.
- Pistes si le PO en veut plus : vignettes animées (le geste qui bouge, comme `Indice`), fiche ouvrable depuis l'affiche du carrousel, fiche montrée seule à la toute première visite d'un jeu.

## Vérifié
- Captures : `/mnt/project-files/captures/accueil-cercle/`.
- Tests navigateur : `accueil.spec.ts` (cercle, voisine touchée, retour au premier après un tour) et `partage.spec.ts` (Inviter : un clic l'amène au milieu, le second l'ouvre). Les tests des jeux ouvrent un jeu depuis l'accueil avec `ouvrirJeuAccueil(page, id)` (`tests/navigateur/aide.ts`) : seule l'affiche du milieu s'ouvre. `balance.spec.ts` vérifie la pastille « La fiche du jeu » ; les autres, un mot de leur fiche.
- Captures des fiches : `/mnt/project-files/captures/fiches-jeux/`.
