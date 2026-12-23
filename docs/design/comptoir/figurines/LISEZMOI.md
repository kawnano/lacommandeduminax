# Ajouter un personnage à la bande

Le PO dit qui c'est et ce qui le résume. Un assistant fait le reste, depuis `docs/design/comptoir/figurines/`, après `npm ci` (macOS, pour la carte graphique).

1. **Créer** : `node figurine.mjs nouveau pirate "Pirate"`, avec le **rôle** du personnage, jamais son prénom (aucun prénom dans le dépôt). Le personnage est ajouté à `bande.json`, son fichier `pirate.glsl` part du modèle, et un aperçu sort sous quatre angles en quelques secondes.
2. **Régler** en haut de `pirate.glsl` : taille, carrure, cheveux, barbe, lunettes, couleurs.
3. **Le rendre unique** : lui ajouter un objet, une coiffe ou un costume. Les neuf autres fichiers servent d'exemples (casque, couronne, chapeau, capuche, sac, bouclier…).
4. **Regarder** : `node figurine.mjs apercu pirate`, autant de fois que nécessaire. Montrer l'aperçu au PO.
5. **Calculer** : `node figurine.mjs calculer pirate`, quelques minutes. Les trois images sont écrites dans `images/` et la page `bande.html` se met à jour.

Si la tête est mal cadrée dans son rond, changer `tete` dans `bande.json` : gauche, haut et côté du carré, pour une image de 600 de large.

## Règles
- Un trait de caractère et un objet suffisent. Le visage reste humain et sympathique, même dans un costume.
- Couleur de peau et coiffure fidèles à la personne. Jamais de caricature d'une origine.
- Un compagnon (comme celui du randonneur) va dans le fichier de la personne qu'il accompagne, avec `"avec"` dans `bande.json`.
- C'est le PO qui valide chaque personnage.

## Les tenues
Tout motif d'une tenue est une vraie pièce, avec son numéro de matière : col, ourlet, rayure, numéro, écusson, bouton. Un motif peint dans `mat` (`if(p.y>…)return rouge`) paraît net dans l'aperçu, mais il bave sur le modèle 3D du site, qui ne garde qu'une couleur par point (le PO, 22/12 : « certaines tenues sont horribles »). Pièces prêtes, dans `moteur.html` :

- `pose(tissu, bord, épaisseur)` : une pièce posée sur un volume déjà sculpté, là où `bord` est négatif. Un biais : `U(h,pose(maillot,p.y-.55,.011),4);`
- `tennis(h, q, pied, tige, gomme, lacet)` : une basket complète, avec trois matières.
- `dix(p)` et `seg(p,a,b,r)` : un numéro, un trait.

Une fourrure est faite de longues mèches douces (`pelage` dans `gorille.glsl`), jamais d'un grain fin : il devient des facettes. Ne pas toucher aux lignes du visage : `docs/design/expressions/nus.mjs` les retire en les cherchant par leur texte.

## Les compagnons du Bazar
De petits personnages à part, un fichier chacun dans `compagnons/`. Ils ne sont pas dans `bande.json` et personne ne peut les choisir comme figurine (le PO, 22/12). Leur silhouette commune est dans `moteur.html` : `boule` (la tête), `frimousse` (yeux, sourire, joues), `bottines`.

- `node compagnons.mjs pirate` calcule les deux images du site (`public/bande/compagnons/`), en 1 à 6 minutes sans carte graphique.
- Un nouveau : son fichier, son calcul, puis une ligne dans `src/lib/bazar.ts` avec son nom, son prix et la couleur de son fond.

## Le logo
Dans l'en-tête du site, la tête qui tourne est le vrai modèle 3D, dessiné en direct par le navigateur. `node cuire.mjs pirate` transforme la tête sculptée en modèle léger (`public/bande/pirate.tete`, 50 à 105 Ko). Sans nom, il refait toute la bande. Les autres têtes n'ont pas à être recalculées.

- Dans le fichier du personnage, `//@tete` et `//@corps` délimitent ce qui appartient à la tête.
- Dans `bande.json`, `boule` règle sa hauteur, sa profondeur et son échelle. `precision` (0.0085 sans rien) règle le détail : plus petit, plus fin et plus lourd.
- Le dessin en direct est dans `src/components/site/tetes3d.ts`, sans bibliothèque.

## La figurine de l'accueil
Sur l'affiche de l'accueil, un membre de la bande en entier, en vrai modèle 3D, lâche sa phrase culte ; un toucher fait parler le suivant.

- Les phrases sont dans `src/components/accueil/phrases.json` : un membre (son id dans `bande.json`) et sa phrase. `reponse` (facultatif) fait répondre tout le monde. Une figurine qui parle pour la première fois a aussi besoin de sa place dans `src/styles/jungles-soir.css` (`.gs-bulle[data-membre=…]`).
- Le modèle du personnage entier se fabrique en deux temps : `node ../../expressions/nus.mjs <id>` calcule le corps sans les traits du visage (`public/bande/visages/<id>.corps`, celui des expressions), puis `node ../../expressions/au-repos.mjs` y pose le visage au repos (`public/bande/corps/<id>.corps`). Une seule cuisson pour les deux. `NOEL=1` pour la version au bonnet. Compter une ou deux minutes sur un Mac, 3 à 5 minutes sans carte graphique, bien plus pour le nain et le randonneur (session cloud : `CHEMIN_CHROMIUM=/opt/pw-browsers/chromium`, quatre personnages à la fois au plus).
- Un personnage dans le personnage (le compagnon du randonneur) se pose avec `H a=compagnon(…);U(h,a.d*…,a.m+30);` : le cuiseur reconnaît cette forme. Ses matières, décalées, doivent rester sous 48.
- `au-repos.mjs` met aussi à jour `src/components/accueil/corps.json` : les navigateurs rechargent alors le nouveau modèle au lieu de garder l'ancien.

## Les portraits
Dans la Tierlist, chaque membre est représenté par sa tête seule, entière, avec ses accessoires, comme détachée de la figurine (le PO, 17/12). `node portraits.mjs` la dessine à partir du modèle 3D : ce qui se trouve entre `//@tete` et `//@corps` (la même tête que le logo), de trois quarts, sans corps ni ombre, puis la centre dans un carré à l'échelle du logo (3e nombre de `boule`). Aucun réglage à la main : un nouveau personnage a son portrait dès que ses repères sont posés. Sortie : `public/bande/portraits/<id>-128|256|512.webp`.

- `node portraits.mjs nain` refait un seul personnage, après un changement de son modèle. Un id hors de `bande.json` marche aussi, si son `<id>.glsl` existe.
- Compter une demi-minute à six minutes par tête sans carte graphique (session cloud : `CHEMIN_CHROMIUM=/opt/pw-browsers/chromium`), quelques secondes sur un Mac. Les rendus bruts restent dans le dossier temporaire : relancer sans changer le modèle est immédiat.
- Un compagnon peut voler à côté de la tête, seulement sur les portraits (le PO, 17/12 : l'IA du randonneur, maillet levé). Dans `map`, après `//@tete`, ses lignes vont entre `#ifdef PORTRAIT` et `#endif`, avec sa propre place (voir `versFee` dans `randonneur.glsl`). Ni la figurine entière ni le logo ne les voient. Le portrait reste centré sur la tête : le carré grandit juste assez pour garder le compagnon, et la tête est un peu plus petite.
- Le rond derrière est dessiné par le site (`img.tl-tete`, `src/styles/tierlist.css`), centré, rayon 40 % du carré.

## Changer une figurine partout
Une sculpture changée se retrouve sur le site par ces outils, rien d'autre n'est à retoucher. La liste des endroits est dans `docs/taches/T-tenues-figurines.md`.

1. Le modèle 3D : `nus.mjs` et `au-repos.mjs` (ci-dessus). `node cuire.mjs <id>` et `node portraits.mjs <id>` si la tête a changé.
2. `node images-site.mjs <id>` : l'image entière, le tour, la vignette, la tête, la danse et l'animateur.
3. `node composer.mjs` : l'aperçu des liens, la carte de partage, Le nain et les 5 questions, l'affiche de Plus ou moins.
4. Les poses des jeux, si la figurine y joue : `docs/design/course-du-rat/figurines/` (`cuire.mjs`, `poses.mjs`), `docs/design/plus-ou-moins/maquette/modeles/rendre.mjs`.

## Dans le site
Le site affiche le surnom de la figurine, jamais un prénom (le PO, 18/12) : `SURNOMS` dans `src/lib/bande.ts` (« Le Roi gobelin »). Après un nouveau personnage, y ajouter son surnom avec le PO ; sans surnom, il s'appelle comme son rôle. Les prénoms restent hors du dépôt, dans la variable `BANDE_PRENOMS` du serveur, seulement pour reconnaître un pseudo.

La liste des personnages se lit dans `bande.json`, elle n'est jamais écrite en dur dans un écran. Les images suivent toujours les mêmes noms : `<id>.webp` en entier, `tete-<id>.webp` pour le rond, `tour-<id>.webp` pour la rotation (24 vues, 6 colonnes sur 4 lignes). Une personne sans figurine garde son initiale : un nouveau membre peut donc s'inscrire avant que la sienne existe.

## Les figurines spéciales
Des personnages tout faits, hors des membres, que n'importe quel compte peut prendre à l'inscription, dans son profil et dans les salons (le PO, 19/12 : des figurines féminines). La première est la petite IA du randonneur (`fee.glsl`, surnom « L'IA », id technique `fee`), qui est aussi un personnage à gagner dans La lucarne. Jamais de prénom : un surnom seulement.

1. Le modèle : `<id>.glsl`, avec `map`, `mat`, `//@tete` (et `//@corps` si besoin). **Pas** dans `bande.json` : `cuire.mjs` en ferait un membre (logo, Tierlist des membres, danse).
2. Le bonnet de Noël : une ligne dans `BONNETS` de `noel.mjs`.
3. Les images : `node portraits.mjs <id>`, `NOEL=1 node portraits.mjs <id>`, `node ../../expressions/nus.mjs <id>`, `NOEL=1 node ../../expressions/nus.mjs <id>`, `node ../../expressions/au-repos.mjs`, puis `node speciale.mjs <id>` (image entière et tour de l'inscription, têtes de la Tierlist et des jeux). Une demi-heure en tout sans carte graphique, en parallèle.
4. Dans le site : son id dans `SPECIALES` et son surnom dans `SURNOMS` (`src/lib/bande.ts`). Le test `bande.test.ts` vérifie que toutes ses images existent.

Les autres personnages de La lucarne (`arbitre`, `controleur`, `dore`, `livreur`, `pere-noel`, `rat`, `troll`) ne sont ni des membres ni des figurines spéciales : seulement des personnages du jeu, avec leur corps et leurs portraits. Changer la taille d'un personnage du jeu oblige à recaler ses `proportions` dans `src/lib/lucarne/regles.ts`.

`sonnette.glsl` et `vierge.glsl` ne sont pas des membres : la sonnette du comptoir et une silhouette blanche.
