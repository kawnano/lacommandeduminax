# L'accueil des jeux

Demande du PO (19/12) : l'accueil de chaque jeu explique le jeu de façon ludique, donne envie de lancer une partie sans texte verbeux, et les commandes ne sont plus affichées en permanence.

Maquette cliquable (La course du rat, La file, La lucarne) : artifact `e620eb74-3f78-44fa-9b19-5372529cf81e` (« Accueil des jeux qui donne envie »). Copie des écrans dans ce dossier (`*.dc.html`). Validée par le PO le 19/12 (`docs/decisions/validees/2026-12-19-accueil-des-jeux.md`).

## Le modèle commun
1. **La vitrine joue toute seule.** Le fond de l'accueil, c'est le jeu qui se joue tout seul (le vrai moteur en pilote automatique quand le jeu en a un, sinon une manche jouée en quelques secondes). Chaque geste clé s'affiche en deux ou trois mots au moment où il arrive.
2. **Un titre, une phrase, un gros bouton.** Le reste est en petit (code de salon replié, classement résumé en une ligne).
3. **Les commandes derrière « ? ».** Un bouton rond « ? » ouvre la feuille « Comment jouer » (touches sur ordinateur, gestes ou boutons au doigt). On la retrouve aussi dans Pause. Rien n'est affiché en permanence pendant la partie.
4. **La première partie montre le geste au bon moment.** Juste avant le premier obstacle de chaque sorte, le geste à faire apparaît (doigt qui glisse, ou touche), puis plus jamais sur cet appareil.

## Le même parcours partout (le PO, 19/12 : « le tunnel de création de salon ou de jeu solo doit être standardisé partout »)
- **Jeu en salon** : Accueil → Qui es-tu ? (sans compte seulement : pseudo et figurine, « Avec un compte, cette étape saute. ») → Salon (code en grand, Inviter, places, une ligne de réglages qui ouvre la feuille, « Lancer la partie » ou l'attente) → Partie → Fin (tampon, le chiffre qui compte, quelques chiffres, Rejouer).
- **Jeu solo** : Accueil → Partie → Fin (Rejouer, Quitter). Pause : Reprendre, Quitter, Comment jouer.
- Chaque jeu garde ses couleurs et sa police de titre ; la structure et les places ne changent pas.
- **Ordinateur** : l'accueil met la démo en grand, le titre et l'action dans un panneau à gauche ; le salon est une colonne à gauche, la démo du jeu à droite (« Comment on joue »).

Écrans de la maquette : `TelQui`, `TelSalon`, `TelFin`, `OrdiAccueil`, `OrdiSalon` (et `DemoFile`, la démo de La file).

## Le kit, dans le code
- `src/components/jeux/aide.tsx` : `BoutonAide` (le « ? ») et `FeuilleAide` (« Comment jouer », aussi depuis Pause), `Gestes` (commandes en cases : geste au doigt ou touches au clavier selon l'appareil, `useClavier`), `Etapes` (règles en étapes numérotées), `Indice` (le geste de la première partie), `LegendeDemo` (le geste de la démo), `dejaVu`/`marquerVu` (ce qui a été montré sur l'appareil).
- `src/components/jeux/accueil.tsx` : `AccueilJeu` (le cadre : retour, « ? », réglages, titre, phrase, démo, action, second), `CadreDemo` (une démo à taille fixe réduite pour tenir, animations calées sur la même horloge), `JaiUnCode` et `SaisieCode` (le code reçu, replié).
- `src/components/jeux/salon.tsx` : `EcranQui`, `CadreSalon` (haut, milieu, bas, démo à droite sur ordinateur), `CodeSalon`, `Places`, `LigneReglages`, `LancerOuAttendre`, `Bilan` (tampon, chiffre, stats), `Rejouer`.
- `src/styles/jeux.css` : les styles du kit (classes `j-`). Un jeu règle ses couleurs par les variables du site (`--fond`, `--surface`, `--texte`, `--action`) et sa police de titre par `--j-titre`.
- Exemples : La file (`src/components/file/EntreeFile.tsx`, `DemoFile.tsx`, `SalonFile.tsx`), La course du rat (`src/components/course-du-rat/`, démo en pilote automatique dans `moteur.ts`).
