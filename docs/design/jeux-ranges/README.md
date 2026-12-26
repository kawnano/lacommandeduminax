# La page Jeux rangée

Le PO, 24/12 : « avec le nombre de jeux je pense qu'il faut pouvoir les catégoriser, avoir des favoris, les joués récemment ».

Statut : maquette validée par le PO le 24/12 (« c'est parfait »), construite sur le site le même jour.

## La proposition
Une seule grille d'affiches, comme décidé le 19/12 (pas de titres, pas de séparation). Au-dessus, une ligne d'objets en 3D, dans la famille des icônes du menu. En toucher un ne garde que ses jeux ; le retoucher remontre tout. Le code d'une partie et les classements ne bougent pas.

| Rangement | Ce qu'on y trouve |
|---|---|
| Tous | la grille actuelle, dans son ordre |
| Favoris | les jeux dont on a touché l'étoile |
| Récents | les derniers joués d'abord, avec quand (« Hier ») à la place de l'accroche |
| À plusieurs | tous ceux qui se jouent à deux ou plus, quelle que soit leur famille |
| Action | La course du rat, La lucarne, Le poids lourd, Les neuf vies |
| Quiz | Plus ou moins, Dernier étage, Le nain et les 5 questions |
| Ambiance | Le contrat, Le bal masqué, La balance, La file |
| Tranquille | La tour du Roi gobelin, Tierlist |

Chaque jeu est dans une seule famille. « En direct » passe au-dessus du nom pour laisser le coin de l'affiche à l'étoile. Dans Favoris, retirer une étoile laisse l'affiche en place jusqu'à la prochaine ouverture : rien ne glisse sous le doigt. Pas de rangement « Seul » : neuf jeux sur treize s'y trouveraient.

## Sur le site
- Les règles (familles, rangements, « Il y a 40 min ») : `src/lib/jeux-ranges.ts`. **Un nouveau jeu** s'ajoute à `IDS_JEUX`, puis reçoit sa `famille` et `plusieurs` dans `src/components/jeux/cartes.ts` (obligatoires).
- La page : `src/components/jeux/Rangements.tsx`, `src/styles/jeux-ranges.css`. Objets servis depuis `public/menu/rangements/`.
- Favoris : table `jeu_favori`, un favori par compte et par jeu. Sans compte, ils restent sur l'appareil (`src/components/jeux/favoris.ts`) et passent au compte à la première visite de Jeux connecté.
- Récents : aucune table en plus. Ils se lisent dans l'historique des parties, complété par la tour, le contrat et la Tierlist, qui n'y sont pas ou pas entièrement (`src/server/jeux-ranges/service.ts`). Huit jeux au plus. Sans compte : les parties de l'appareil. La Tierlist n'y entre qu'avec un compte.
- De retour d'un jeu, la page relit `/api/jeux-ranges` : le jeu qu'on vient de quitter est en tête.
- Très grands écrans : la page est centrée en hauteur ; la grille garde sa hauteur entière quand on range, pour que rien ne bouge.
- Rejoindre avec un code : une carte, une clé, quatre places ; la dernière lettre fait entrer (`src/components/jeux/RejoindrePartie.tsx`, 26/12).
- Les parties en cours des amis restent en tête de la grille, si leur jeu est dans le rangement choisi.

## Fichiers
`icones/icones.py` dessine les huit objets (Blender, atelier des affiches), `icones/images/` les range. `maquette/construire.py` monte la maquette à partir de la vraie page.
