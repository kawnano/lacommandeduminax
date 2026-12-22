# 22/12 01:12 · Claude · menu illustré et accueil (étape 1)

- **Ordinateur (dès 1100 px)** : colonne à gauche (menu illustré, carte jaune du compte). **Téléphone et tablette** : ligne en haut qui suit, menu illustré au pouce qui flotte au-dessus du bord. Tout est dans `src/styles/navigation.css` ; `--colonne` et `--bas-menu` disent aux pages la place prise.
- Accueil : The Jungles sur toute la hauteur, les jeux à droite. The Jungles : le roi gobelin sur l'édition en cours, le trophée sur les éditions finies. Sans compte, la même page.
- Carrousel : l'écart entre les affiches se règle par `--pas`.
- Réglages : `BoutonReglages illustre` (la roue en relief) ; la feuille s'ouvre à côté de la colonne (`data-colonne`).
- Tests : `iphone.spec.ts` attend un menu qui flotte à 12 px au plus du bord (avant : collé), nouveau test de la colonne dans `navigation.spec.ts`.
- Vérifié de 320 à 1280 px, clair, sombre, fêtes, avec et sans compte. Safari : par les vérifications de GitHub.
- Suite : étape 2, la commande du jour côté serveur.
- Ajouté à 1 h 15, demande du PO (« des fois tu ne veux pas voir tout le menu sur le desktop, il y a une version repliée ? ») : la colonne se replie en une bande d'illustrations (`src/components/site/menu.ts`, `BoutonMenu.tsx`), choix gardé sur l'appareil. Pendant un jeu, l'écran du jeu couvre le menu : vérifié par un test sur les six jeux.
