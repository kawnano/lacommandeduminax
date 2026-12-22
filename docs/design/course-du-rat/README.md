# La course du rat

Jeu solo, sans fin, d'environ une minute. Le rat coureur (figurine « coureur ») fuit le contrôleur des impôts dans une rue de la ville, vue de derrière : il change de couloir, saute, glisse et ramasse des billets. Chaque jeu garde un meilleur score, que tout le monde voit.

Sur le site : `/jeux/course-du-rat` (carte « La course du rat » dans Jeux et sur l'accueil), construit le 18/12 à la demande du PO. Maquette jouable : `maquette/index.html` (servir le dossier, par exemple `python3 -m http.server`).

## Historique
- v1 (18/12, 9 h) : un comptoir sans fin, assiettes, ardoises, cloches. Le PO : « très fluide, c'est ce que j'imaginais », « très marrant sur le principe ».
- v2 (18/12, 10 h 30), à la demande du PO : le monde du rat (il fuit les impôts, il évite de payer), un décor plus stylé sur les côtés, de vraies animations de la figurine (membres, tête qui se tourne, vraie glissade). Le PO : « vraiment bien ».
- Site (18/12, 11 h) : le PO choisit « Construire le jeu sur le site » avec ce décor et le vrai classement. Plus tard : nouveaux bonus et obstacles, façades plus jolies et variées en modèles réutilisables ailleurs.
- Égouts (22/12) : le jeu était « trop linéaire ». Monter en hauteur ne va pas dans la DA ; le PO : « mieux de descendre ». Maquettes v1 à v4 (`egouts/`), puis, sur la carte « Construire cette version dans le vrai jeu ? », « Oui, construis-la » (19 h 32). Construit en 3D seulement : sans carte graphique, le jeu reste dans la rue.

## Les règles
- **Trois couloirs** sur la chaussée. Le rat court tout seul, de plus en plus vite (de 10 à 24 couloirs par seconde en 70 s).
- **Gestes** : glisser à gauche ou à droite pour changer de couloir, vers le haut pour sauter, vers le bas pour glisser (en l'air, glisser fait retomber tout de suite). Au clavier : flèches ou ZQSD, Espace pour sauter, P ou Échap pour la pause.
- **Obstacles**
  | Objet | Que faire |
  |---|---|
  | Pile de factures « À payer » (basse) | sauter |
  | Barrière de péage | glisser dessous |
  | Guichet des impôts, fourgon du fisc (hauts) | changer de couloir |
- **Le contrôleur** court derrière le rat au départ, puis se laisse distancer. Heurter le coin d'un obstacle en changeant de couloir est un faux pas : le rat revient dans son couloir et le contrôleur revient sur ses talons pendant 7 s. Un deuxième faux pas pendant ce temps : attrapé. Le rat regarde par-dessus son épaule tant que le contrôleur est proche.
- **Un choc de face et c'est fini.** Le titre de fin dit ce qui a arrêté le rat : « Dans les factures », « Bloqué au péage », « Contre le guichet », « Contre le fourgon », « Attrapé par le contrôleur ». La fin montre le contrôleur, tampon levé.
- **Score, le magot, en euros** : 1 € par couloir parcouru, 10 € par billet. La carte « cote en hausse » (la courbe que tient le rat) double tout pendant 8 s.
- **Toujours un passage** : chaque rangée laisse au moins un couloir libre, et à pleine vitesse ce couloir est voisin du précédent.
- **Pendant la course** : en haut, le magot, le prochain à dépasser (sa figurine et son score) et les billets. « Tu passes devant… » s'affiche quand on dépasse quelqu'un, « Le contrôleur te rattrape » après un faux pas.
- **Fin** : magot, billets, durée, rang, les deux voisins au classement, tampon « Record » si c'est le meilleur score de la personne. Une action principale : « Rejouer ».
- **Les égouts (3D)** : une plaque ouverte, signalée par des flèches jaunes, arrive vers 20 s, puis toutes les 32 s (le PO, 22/12 21 h : « mettre les égouts un peu plus loin »). On passe dessus en courant (pas en sautant) : le rat plonge et le contrôleur perd sa trace. En bas, 14 s de tunnel avec des obstacles louches et des billets qui valent double, puis un jet d'eau qui le remonte dans la rue (la plaque saute).
  | Objet des égouts | Que faire |
  |---|---|
  | Table de bonneteau (basse) | sauter |
  | Écran de placement crypto suspendu | glisser dessous |
  | Vendeur à l'imperméable, machine à sous (hauts) | changer de couloir |
- **Les bus (3D)** : de temps en temps, une rampe de chantier et deux ou trois bus garés à la file. On monte par la rampe et on court sur les toits (sauter d'un bus à l'autre) ; foncer dans l'arrière d'un bus, c'est « Contre le bus ». On ne peut pas entrer dans un bus par le côté. Un autre couloir reste libre en bas.
- **Bonus (3D)** : ils brillent (halo, colonne de lumière, étincelles). Cote x2 : tout compte double pendant 8 s. Aimant : les billets proches viennent au rat pendant 7 s. Pot-de-vin : le prochain obstacle heurté est acheté et s'envole (contre un bus, il pose le rat sur le toit). Sans 3D, seule la cote x2.
- **Premier départ** : un compte à rebours avec les trois gestes et les trois obstacles en images. Ensuite, un compte à rebours court.

## Le décor
Une rue de ville, sans fin : façades pastel, boutiques et stores rayés, enseignes en drapeau (banque, tabac, impôts, mercato, café…), fenêtres et balcons, lampadaires, arbres, plaques d'égout. La nuit (mode sombre), les fenêtres et les vitrines s'allument. Tout est dessiné par le code, en vraie perspective (aucune image externe).

## Compte
- Jouable sans compte. Sans compte, le record reste sur l'appareil.
- Avec un compte, le meilleur score entre au classement visible de tous (nom affiché du compte et tête de sa figurine). Une ligne par personne : son meilleur score (table `score_course`). Le serveur refuse un score que le jeu ne peut pas produire (`scorePlausible`, `src/lib/course-du-rat.ts`) et limite les envois à 120 par heure.
- Le classement est vide tant que personne n'a couru : plus de scores d'exemple sur le site.

## Téléphone et ordinateur
- Plein écran, jamais de défilement. Vérifié à 390 x 664 et 1280 x 720, en clair et en sombre.
- Ordinateur : le classement à gauche, « Ce qui t'attend » et les touches à droite, la course au centre.
- Mouvements réduits : pas de secousse ni de rotation des billets ; la course reste jouable.

## Son
Sur le site, le jeu joue les effets du site (`jouerEffet`, `src/components/son/effets.ts`) : décompte = `compte`, départ = `cloche`, billet = `tic`, cote x2 = `valider`, dépassement = `revele`, faux pas = `erreur`, choc et attrapé = `tampon`, record = `victoire`. Les gestes répétés (couloir, saut, glissade) restent muets. La table `SONS` en tête de `src/components/course-du-rat/moteur.ts` est le seul endroit à changer. La maquette envoie encore l'ancien événement `minax:son`, que le site n'utilise pas (ce nom sert déjà aux réglages du son).

## Les figurines animées
Les poses sont de vraies images de la figurine, calculées avec le moteur des figurines (`docs/design/comptoir/figurines/moteur.html`), vues de derrière et d'en haut comme dans le jeu.
- `figurines/coureur-anime.glsl` : le coureur de `coureur.glsl`, articulé. Réglages en tête : `PHI` (foulée), `GROUPE` (saut), `GLISSE` (glissade à plat ventre), `REGARD` (tête tournée), `CHUTE`.
- `figurines/controleur-anime.glsl` : le contrôleur des impôts (personnage du jeu, pas un membre), `PHI` et `TAMPON` (tampon brandi).
- `figurines/rendu.mjs travaux.json` rend une liste de poses (sans ombre au sol) ; `figurines/planche.py` les assemble en planche (`maquette/img/rat.webp`, `controleur.webp`) avec leurs positions. Sur le site, les planches sont réduites à 80 % et lissées (`public/jeux/course-du-rat/`, rat 163 Ko au lieu de 360) ; leurs positions sont dans `src/components/course-du-rat/poses.ts`. Sans carte graphique, compter une minute par pose du rat et 25 s par pose du contrôleur (330 x 440, 120 passes).
- Le rat : 8 foulées, 8 foulées en regardant derrière, 2 sauts, 2 glissades, une chute, 2 virages. Le contrôleur : 8 foulées de dos, et de face tampon levé pour la fin.

## Réglages à confirmer avec le PO
Vitesse, écart entre obstacles, plaques et égouts (`premierePlaque`, `entrePlaques`, `egout`, `descente`, `montee`), aimant, euros par billet, durée du bonus et du contrôleur collé sont en tête du moteur (`const R`, `src/components/course-du-rat/moteur.ts`). Si la vitesse maximale ou les euros par billet changent, changer aussi `LIMITES_COURSE` (`src/lib/course-du-rat.ts`), sinon le serveur refuserait de bons scores. Les billets des égouts valent double : `scorePlausible` en tient compte.
