# La tour du Roi gobelin

Jeu idle solo. « Est-ce que tu as une tour ? » : la tour du Roi gobelin monte étage par étage, chaque étage est un métier, des ouvriers y fabriquent de l'or et un troll le monte au trésor. On fait éclore des gobelins uniques, on les nomme chefs, on les envoie en expédition. Idée n° 4 du lot `docs/idees/2026-12-18-jeux-solo-et-gestion.md`.

- Conception complète : document « La tour du Roi gobelin · conception » (Claude Docs, https://claude.ai/artifact/EZJvR9esvbp7Tn8jb6yoXQ). Validée par le PO le 18/12 (`docs/decisions/validees/2026-12-18-tour-gobelin-conception.md`).
- Maquette jouable de l'étape 1, en 3D : `maquette/index.html` (servir le dossier, par exemple `python3 -m http.server`), artifact `0e9f1617-48e1-4f5f-8087-1dd276057c1f`. Tout y va beaucoup plus vite que dans le vrai jeu. `?test` dans l'adresse expose `window.__tour` ; `?test&jouer` saute l'écran de départ.

## Sur le site (22/12) : `/jeux/tour-gobelin`
Le PO (22/12, 22h16) : « je veux qu'on puisse dans le futur aller plus loin, faire plus de choses, pouvoir ajouter plus de choses et construire à l'infini, mais pour l'instant je kiffe, on peut faire ». Le jeu de la maquette v5, tour neuve et décrets compris, est construit sur le site ; décision `docs/decisions/validees/2026-12-22-tour-gobelin.md`, tâche `docs/taches/T-tour-gobelin.md`.

Où est quoi :
- `src/lib/tour-gobelin/regles.ts` : toutes les règles, sans navigateur ni serveur. **Tout le contenu est en listes** : `METIERS`, `AMELIORATIONS` (quatre par métier, plus celles du toucher), `DECRETS` (avec leur rang dans l'arbre), `R` (réglages). Ajouter un métier, une amélioration ou un décret, c'est ajouter une ligne. Un métier a un champ `tour` : le nombre de tours neuves à bâtir avant qu'il apparaisse (dresseur de chauves-souris après 1, banquier après 2, nécromancien après 4), pour que chaque tour neuve apporte du nouveau.
- L'état d'une partie (`Etat`) est lu par `lireEtat`, qui reprend toute valeur manquante : une couche ajoutée plus tard (exploits, gobelins nommés, expéditions…) arrive avec sa liste et son champ, et les anciennes parties restent valables.
- `src/components/tour-gobelin/` : `moteur3d.ts` (le moteur de la maquette, généré depuis `maquette/moteur.js`), `scene.ts` (la mine), `partie.ts` (la partie en cours et ses signaux), `TourGobelin.tsx` (l'écran), `sons.ts`. Styles : `src/styles/tour-gobelin.css` (classes `tg-`).
- Sauvegarde : toujours sur l'appareil ; avec un compte, aussi en base (table `tour_gobelin`, migration 0031), toutes les 30 s et en quittant. À l'ouverture, la partie la plus avancée gagne (appareil ou compte). Une partie jouée sans compte est reprise par le premier compte qui se connecte sur l'appareil.
- Classement : le plus de couronnes, puis le plus d'or gagné depuis le début. Dans le jeu (bouton trophée) et dans Jeux > Classements.
- Chaque tour neuve compte comme une partie dans l'historique (statistiques : parties ; record : couronnes).
- Sans 3D (vieil appareil), un bouton « Piocher » remplace la mine : la partie tourne quand même.
- Les gobelins (le PO, 23/12 : « les images des gobelins doivent être meilleures et de meilleure qualité ») : des images calculées par Blender avec l'atelier des affiches, dans le style de l'affiche, par `docs/design/tour-gobelin/gobelins/gobelins.py` (mode d'emploi en tête du fichier, 4 minutes pour tout refaire). Le Roi en cinq humeurs (vers ses gobelins, devant lui, vers les menaces, rire quand on lui apporte de l'or, colère contre le rat), quatre allures de piocheurs en trois temps du coup de pioche, deux pas de porteur pour chaque métier (sa coiffe, sa tunique et ce qu'il porte), un buste par métier pour la boutique. Fichiers : `public/jeux/tour-gobelin/gobelins/*.webp` (500 Ko en tout, chargés à la demande) ; leurs tailles et le point sous leurs pieds dans `src/components/tour-gobelin/sprites.json`, écrit par le script ; `sprites.ts` les charge et les pose. Un nouveau métier : sa ligne dans `porteur_de` (coiffe, objet, mains), puis `gobelins.py fini`. Le trésor sous le Roi aussi (le PO, 23/12 : « oui refais le tas d'or ») : quatre tailles qui grandissent avec l'or gagné, de la poignée de pièces à la montagne avec bijoux, calice et coffre ; le Roi se tient sur son sommet (`sommet` dans `sprites.json`). Le filon, la pépite et le rat restent dessinés par le moteur 3D.
- Affiche : `public/jeux/affiches/tour*.webp`, calculée par l'atelier des affiches (`docs/design/affiches-jeux/atelier/tour.py`).
- `?test` expose `window.__tour` (la partie et la scène) aux tests.

Choix de Claude, à confirmer par le PO : les trois métiers des tours suivantes et leurs chiffres ; pas de défi du jour pour l'instant.

## v5 : retour aux bases (22/12)
Le PO (22/12) : « ce qui fait le charme de Cookie Clicker c'est la simplicité d'affichage puis la complexité grandissante avec la progression » ; « on a oublié le fun et la simplicité de base » ; repartir du début avec une boucle simple et satisfaisante et une progression qui se complexifie petit à petit.

Maquette : `maquette/index.html` (la v4 reste dans `maquette/v4.html`). Une seule ressource, l'or. Un seul écran : le compteur en haut, le filon et le Roi au milieu, la liste des recrues en bas. Rythme réel (pas accéléré) ; le bouton « 10 min plus tard » sert seulement à voir la suite.

### La boucle
Toucher le filon donne de l'or. L'or recrute des gobelins qui en produisent tout seuls. Les gobelins rendent les recrues suivantes possibles. Chaque achat se voit : le gobelin apparaît et pioche, les porteurs défilent jusqu'au Roi, le tas d'or du Roi grossit.

### La progression, dans l'ordre où elle se dévoile
Dans la maquette :
1. 0 min : le filon et le compteur. Toucher = +1 or.
2. 15 or (≈ 15 touchers) : le gobelin à la pioche, la première production automatique.
3. 100 or : les premières améliorations, une par une (Doigts de troll : toucher ×2 ; Pioches en fer : gobelins ×2).
4. Les métiers se dévoilent un par un, à la moitié de leur prix ; le suivant reste « ??? » : Porteur (100), Fondeur (1 100), Forgeron (12 000), Brasseur (130 000), Contrebandier (1,4 million), Alchimiste (20 millions). Chacun a 4 améliorations ×2 (à 1, 5, 25 et 50 recrues). Prix +15 % à chaque recrue.
5. 2 000 or gagnés : la pépite dorée, toutes les 1 à 2,5 minutes, 13 secondes pour la toucher : frénésie ×7 pendant 30 s, ou un tas d'or.
6. Plus tard dans la partie : « Toucher en or » (le toucher rapporte aussi 1 % de la production).

Ensuite, hors maquette, une couche à la fois, chacune avec un seul bouton en plus quand elle arrive :
7. Les exploits (≈ 30 min) : de petits trophées (100 touchers, 50 piocheurs…), chacun +1 % de production.
8. La tour (≈ 1 h) : chaque métier débloqué ajoute son étage à la tour du Roi, derrière le filon ; paliers ×2 à 25, 50 et 100 recrues d'un même métier.
9. La tour neuve (≈ 2 à 3 h, 1 milliard gagné) : on repart de zéro avec des couronnes, +1 % de production chacune, pour toujours. **Dans la maquette depuis le 22/12.**
10. Les décrets du Roi : on dépense les couronnes dans un petit arbre (toucher, pioches, pépites, absence). **Dans la maquette depuis le 22/12.**

### La tour neuve et les décrets (maquette)
- Le bouton du trône (couronne, en haut à gauche) apparaît à 1 milliard d'or gagné depuis le début ; une pastille dit combien de couronnes on gagnerait.
- Couronnes totales = racine cubique de l'or gagné depuis le début, en milliards (1 milliard : 1 ; 8 milliards : 2 ; 1 000 milliards : 10). Chaque couronne : +1 % de production, pour toujours (+2 % avec « Couronne lourde »). Les couronnes servent aussi à payer les décrets, sans perdre leur bonus.
- L'écran du trône montre la tour (un étage par métier recruté, avec le nombre de recrues) et la tour neuve en pointillés, les couronnes à gagner, la jauge jusqu'à la prochaine, et le bouton « Bâtir la tour neuve » (deux touches pour confirmer).
- On repart de zéro : or, gobelins, améliorations. On garde ses couronnes, ses décrets et la liste des métiers déjà vus.
- Décrets (arbre à 4 rangs) : Doigts bénis (1, toucher ×3) ; Recrues fidèles (3, 10 piocheurs au départ), Pluie de pépites (3, pépite 2× plus souvent), Longue absence (5, 24 h au lieu de 8) ; Marchands du Roi (10, recrues −10 %), Frénésie tenace (10, pépite 2× plus longue et frénésie 60 s) ; Métiers connus (25, métiers déjà vus dévoilés), Couronne lourde (50).
- Boutons de maquette : « sauter loin » (or gagné ×10, au moins 1 milliard) et « tout effacer ».
11. Les gobelins nommés : un œuf à chaque tour neuve, un gobelin unique qu'on nomme chef d'un métier.
12. Les expéditions : un lieu au début, un bouton, un minuteur.
13. Le classement de la semaine : la plus haute tour.

## Historique
- v1 (18/12, 22 h 45) : salles à poser, poids, tour qui penche. Refusée : « un manque de logique », « le système de salle trop lourde pas ouf ».
- v2 (18/12, 23 h 05) : un idle simple en 2D (un métier par étage, chefs, tour neuve). Le PO : « l'idée est là » mais « trop basique » ; il veut une progression plus profonde, inspirée des jeux à succès, et des modèles dans la lignée des figurines 3D.
- Conception approfondie (18/12, 23 h 17), validée à 22 h 33 (heure du PO) : « je suis ok avec toutes tes reco go ».
- v3 (18/12, fin de soirée) : maquette 3D de l'étape 1, ce dossier.
- v3.1 (19/12, 0 h 30) : retours du PO (« on est sur le bon chemin ») : ouvriers qui vont au poste, travaillent, portent leur production à la caisse et paniquent au feu ; gobelins et expéditions qui apparaissent quand ils servent ; gong qui arrive tout seul ; classement réduit à un bouton avec le rang ; boutique de l'étage refaite (images 3D, piste des paliers, jauges).
- v3.2 (19/12, 0 h 50) : retours du PO (« le shop cache la tour », « trop d'événements », « les gobelins tapent le vide vers la caméra », « la tour est super moche ») : boutique en une rangée qui se replie quand on fait défiler ; une seule feuille « La troupe » (gobelins et expéditions) ; un événement à la fois ; gobelins de profil qui frappent l'objet de leur poste ; tour refaite (une couleur et une lumière par étage, pierre, charpente, toit, monte-charge à l'air libre).
- v3.3 (19/12, 1 h 20) : retours du PO (« un jeu chill satisfaisant et progressif », « beaucoup moins d'événements », « je ne comprends pas trop le système de chef », « il manque des indicateurs », pas convaincu par la caisse pleine) : plus de caisse qui bloque ; événements rares qui passent seuls ; chef réduit à un bonus en % et un pouvoir automatique ; chiffres partout (bonus, expérience, gain avant de nommer).
- v3.4 (19/12, 1 h 25) : retours du PO (« je ne savais pas qu'on pouvait améliorer la poulie », « des indicateurs sur ce que je peux améliorer », « des infos quand on monte de niveau », « un endroit dédié de gestion des gobelins et un autre pour les expéditions », « tout est mélangé ») : barre du bas à quatre écrans (Tour, Gobelins, Œufs, Expéditions), qui apparaissent quand ils servent ; écran Gobelins avec les chefs étage par étage et la troupe filtrée ; écran Œufs (couveuse, chances de rareté, garantie du légendaire, d'où viennent les œufs) ; écran Expéditions (lieux, équipe, derniers retours) ; flèche verte sur toute enseigne qu'on peut améliorer, enseigne « Niv. » sur le monte-charge ; annonce « avant → après » à chaque montée de niveau (palier, outils, monte-charge, chef, nouvel étage, nouvel œuf).
- v4 (19/12, 2 h) : retour du PO (« des boutons sur le côté comme sur Clash Royale avec des indicateurs clairs de temps », trop de menus, « devoir voir partout », gestion des équipes d'expédition ratée, « je ne sens pas la satisfaction ») : tout se fait depuis la tour. Plus de comptoir ni d'écrans : sur chaque étage, un bouton vert « +1 » avec son prix (appui long = achat en rafale), la pastille du nombre d'ouvriers, la barre du prochain ×2, les outils juste dessous, le chef sous l'enseigne (« + Chef » d'un toucher) ; monte-charge et construction améliorés d'un toucher sur leur panneau ; colonne de boutons ronds à gauche avec anneau de temps (Gobelins, Expéditions, Gong quand il sort, Achat ×1/×10/Max) ; couveuse de 4 places en bas, chaque œuf avec son temps ; expédition en un geste avec les meilleurs gobelins libres (un chef qui part retrouve son étage) et butin qui pleut au retour ; un objectif à la fois en haut avec récompense ; pièces qui volent jusqu'au compteur, étage qui s'illumine, gros « ×2 » tamponné.
- Pause (19/12) : « on hold, il faut y réfléchir ».
- v5 (22/12) : retour aux bases, voir plus haut.
- v5, passe visuelle (22/12 soir) : le filon devient un rocher 3D (même rendu que les gobelins, veines d'or lumineuses, pépites) qui s'écrase, brille et lance une onde à chaque toucher ; décor peint une fois (mur de pierres, entrée de mine boisée, torches qui vacillent, sol pailleté d'or, bords assombris) ; jusqu'à 8 piocheurs, chacun avec sa coiffe, son nez, sa peau ; le Roi respire et sautille quand on lui apporte de l'or ; trésor en pièces qui scintillent ; compteur sur bandeau de bois avec une grosse pièce ; boutique en plaques de bois cloutées (reflet doré quand on peut payer, prix en rouge sinon), titres en rubans, améliorations en médaillons ronds avec un ruban (« ×2 », « Toucher ×2 », « +1 % ») ; icônes en buste.
- v5, retours du PO (22/12 soir) : améliorations rangées en deux groupes côte à côte (« Ton toucher », « Tes gobelins ») avec ce que chacune rapporte maintenant (« +2 par toucher », « +1,1/s ») ; « +N par toucher » toujours affiché en haut ; le Roi en 3D (objet 1) avec trois regards : il surveille surtout ses gobelins, suit la pépite, sautille aux livraisons et aux recrues ; un rat vient parfois lorgner le trésor, le Roi le repère (« ! »), agite son sceptre et le rat file (on peut aussi le toucher), sans effet sur le jeu ; trésor en 3D (objet 8 : pièces, joyaux, coupe) en quatre tailles ; les porteurs sortent de derrière le filon et marchent vers le Roi dans le bon sens ; piocheurs : armer, frapper, tenir, relever.

## Le rendu 3D (`maquette/moteur.js`)
- Même technique que les figurines du site : des volumes mathématiques soudés, dessinés par la carte graphique du téléphone (pas de fichier 3D, pas de bibliothèque).
- Vue orthographique un peu plongeante (`TILT`) : chaque étage est rendu une fois en image qui couvre exactement une hauteur d'étage, et les images s'empilent sans couture. Le pied, l'échafaudage et le trésor (avec le toit) ont leur image.
- Chaque étage a sa matière et sa lumière : planches pourries et lanterne (décharge), briques rouges et four (fonderie), pierre sombre et braise (forge), carreaux verts (brasserie), tentures violettes et tapis (marché noir), pierre bleue à runes et chaudron vert (alchimie). La pièce est plus sombre que la charpente extérieure, éclairée par sa propre lumière.
- Les murs sont coupés (on voit l'épaisseur des pierres), deux poteaux tordus et leurs contrefiches encadrent chaque étage, de la mousse pousse sur les poutres. Le monte-charge est dehors, à droite, sur un échafaudage en croix. Le toit est pentu, en bardeaux, sa pointe penche.
- Paliers de décor à 25 puis 100 ouvriers : soubassement en bois, puis frises dorées.
- Les gobelins sont assemblés à partir de pièces : oreilles (pointues, tombantes, en chou, immenses percées), nez (crochu, patate, long), dents, yeux, coiffe (casque trop grand, bonnet, lunettes de soudeur, bandeau), ventre, couleur de peau et de tenue, outil du métier. Les légendaires portent un durag, un chat sur la tête ou une mini-fée.
- v5 : le filon est l'objet 7 (`filon`), un ellipsoïde taillé par plusieurs plans, bosselé, avec deux réseaux de veines d'or émissives (matières 30 et 31).
- Le Roi gobelin est sa vraie figurine (`roi.js` = copie de `docs/design/comptoir/figurines/gobelin.glsl`). Le troll, la cabine du monte-charge, l'oeuf, la pépite et le rat sont faits de la même façon.
- Les ouvriers ont sept images : trois pour travailler (outil levé, à mi-course, frappé), deux pour marcher, deux pour porter (sac, lingots, épée, tonnelet, caisse, fiole selon le métier). Ils sont vus de profil (angle `PROFIL`) : l'outil part vers le côté, jamais vers l'écran. Chaque métier a six postes (`STATIONS`) placés devant un objet du décor (tas d'ordures, gueule du four, enclume, cuve, caisses, chaudron) ; l'ouvrier s'y tourne vers l'objet, frappe, et des éclats en sortent au moment du coup (`ECLATS` : poussière, étincelles, bulles, pièces). Puis il porte à la caisse et revient ; au feu, tout le monde court. Ils ont toujours un outil en main, même au premier niveau (« vieux outils »). La fiche d'un gobelin le fait tourner en direct.
- Les gobelins qui partent en expédition sortent par la porte du pied de la tour ; au retour, ils rentrent avec un sac.
- Les rendus passent par une file d'attente (14 ms par image au plus) et sont gardés en mémoire.

## Les règles de la maquette (réglages dans `R` et `METIERS`)
- Six étages : décharge, fonderie, forge, brasserie, marché noir, alchimie. Production ×6 et prix ×9 d'un étage à l'autre. Ouvriers : +12 % de prix chacun, production ×2 à 10, 25, 50, 100 et 200. Outils : ×2 par niveau, des vieux outils au mithril.
- Chaque étage remplit sa caisse, sans limite : un étage ne s'arrête jamais. Le monte-charge reste la limite de ce qui arrive au trésor.
- Le monte-charge descend, ramasse les caisses étage par étage, remonte et vide au trésor. Niveau : capacité ×2, vitesse +8 %, prix ×2,6. La carte du monte-charge compare ce que la tour produit et ce que le troll monte.
- Boutique de l'étage (« comptoir » en bas) : une rangée de trois achats, recruter (avec le palier en cours), outils, chef. Elle se replie quand on fait défiler la tour et revient quand on touche un étage ou son en-tête. Sur ordinateur, elle reste à droite.
- Début de partie : seul l'étage et sa boutique. Le bouton rond de la troupe (un oeuf, en haut) apparaît avec le premier oeuf (cadeau du Roi à 10 ouvriers dans la décharge) ; l'onglet Expéditions s'active avec le premier gobelin ; la première expédition rapporte toujours un oeuf.
- La troupe : une feuille, deux onglets. Gobelins : les oeufs, puis la troupe triée (ceux qui ne font rien d'abord), avec ce que fait chacun (chef de quel étage et son bonus, expédition et temps restant, repos) et deux boutons directs « Chef » et « Partir ». Expéditions : chaque lieu avec ses chances ; on remplit trois places, « Équipe conseillée » choisit les gobelins libres (Fouineur d'abord) sans retirer de chef, le butin estimé et la chance d'oeuf se mettent à jour. Les expéditions en cours s'affichent en haut de l'écran avec leur temps.
- Oeufs : cadeaux du Roi (10 ouvriers, 3 et 5 étages), les expéditions, la pépite. Rareté tirée à l'éclosion : commun 70 %, rare 22 %, épique 7 %, légendaire 1 %, légendaire garanti au 30e oeuf. Commun ×1, rare ×1,5, épique ×2,5, légendaire ×4 ; 1, 2, 2 et 3 traits ; niveau max 10, 20, 30, 40.
- Traits : Costaud, Malin, Fouineur, Bricoleur, Chanceux, Bagarreur, Gourmand, Flemmard. 
- Chef, en une phrase : il fait produire son étage plus vite (bonus affiché en %, 0,25 × rareté × (1 + 0,15 par niveau au-dessus de 1)), le fait tourner quand on n'est pas là, et son pouvoir se déclenche tout seul (il crie dans une bulle). Pouvoirs : Coup de fouet (toutes les 90 s, ×3 pendant 20 s), Heures sup' (toutes les 2 min, 30 s de production d'un coup), Chanson (toutes les 100 s, son étage et les voisins ×1,5 pendant 30 s).
- Indicateurs : l'enseigne de chaque étage montre le chef et son bonus (ou « Sans chef ») ; la troupe résume chefs, gobelins en route et libres, et l'or gagné grâce aux chefs ; chaque gobelin affiche son bonus et sa barre d'expérience ; la fiche donne le bonus, ce que rapporte le niveau suivant et l'expérience ; avant de nommer un chef, chaque choix montre le gain en or par seconde, le meilleur est signalé. Retraite : la moitié de l'expérience va à un autre gobelin.
- Expéditions : marais (30 s, « 15 min »), mine (60 s, 3 étages), village (120 s, 5 étages). Jusqu'à trois gobelins ; or, chance d'oeuf, expérience, récit selon le lieu et les traits, bosse possible (40 s de repos).
- Jeu calme : un seul événement à la fois, puis 90 s de calme (`R.calme`), et tout événement passe tout seul.
- Incidents toutes les 7 à 11 min à partir de 3 étages : petit feu (65 %, production ÷2, s'éteint seul en 25 s ou en 3 touches ; le Bricoleur l'éteint) ou rats (ils grignotent la caisse et repartent seuls en 25 s ; le Bagarreur les chasse).
- Pépite toutes les 150 à 240 s : frénésie ×3, or, oeuf ou monte-charge ×3.
- Gong du roi : il apparaît tout seul (à partir de 2 étages, toutes les 5 à 8 min) et reste 14 s ; on le touche pour jouer : 8 battements sur le tempo de la musique, chaque coup juste ajoute 25 % pendant 20 s.
- Classement : un bouton avec ton rang ; il ouvre l'horizon des plus hautes tours (exemple). Le Roi annonce quand tu dépasses quelqu'un. Bouton « 8 h plus tard » pour voir l'absence.
- Musique : la fanfare gobeline de la v2 ; cloches à 3 étages, choeur à 5.

## Rythme simulé (joueur qui achète au mieux)
Étages 2 à 6 vers 30 s, 80 s, 140 s, 5 min 30 et 9 min. Le monte-charge reste un objectif constant (niveau 12 à 10 min).
