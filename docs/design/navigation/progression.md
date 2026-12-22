# Navigation et progression : deux organisations, un même décor

*21/12/2026 (designer). Validé par le PO : l’organisation (« j'aime beaucoup »), puis l’ensemble avec le mode sombre et la vue sans compte (« c'est magnifique ») : `docs/decisions/validees/2026-12-21-navigation-quatre-entrees.md`. Construction en cours : `docs/taches/T-navigation-progression.md`. Le profil a été redessiné ensuite.*

Maquette cliquable : https://claude.ai/artifact/717hV9uwX7mRasDGWeWdpj. Sources : `maquette/`. Pour l'assembler : `python3 docs/design/navigation/maquette/construire.py <dossier>`, puis ouvrir `<dossier>/index.html`.

## Le retour du PO sur la 1re version (21/12)
« Tu n'as pas pris en compte ce qu'on s'était dit avec Codex sur le fait de ne pas faire la même chose sur le desktop et téléphone, tu n'as pas repris les belles illustrations. Moi ce que je voulais comme ajustement c'est l'organisation, l'affichage et la logique expérience utilisateur à améliorer. Là tu as tout cassé du charme créé. »

La 1re version (figurine derrière un comptoir, 3 onglets, objets refaits) est abandonnée. **Le style de Codex est la base** : maison, trophée, manette, liste, boutique et roue en relief, carte jaune à rayons et son socle, ticket perforé, cartes d'objets pastel, écran de victoire.

## La 3e version : plus de page Défis (21/12, 23h20)
Le PO a demandé de justifier la page Défis. Elle ne tenait pas : on vient jouer, pas « voir ses défis » ; trois lignes ne font pas une page ; l'accueil montrait déjà la même chose ; elle prenait une place sur cinq au téléphone. « Propose cette nouvelle version. »

**Quatre entrées partout** : Accueil, The Jungles, Jeux, Bazar. On ne se perd pas d'un écran à l'autre ; c'est la façon de s'en servir qui change. S'il reste un défi, « 2/3 » s'affiche sur Accueil quand on est ailleurs.

| | Ordinateur : tout d'un coup, à la souris | Téléphone : une chose à la fois, au pouce |
|---|---|---|
| Menu | Colonne à gauche, avec profil, niveau et solde | Barre en bas ; solde et profil en haut |
| Défis | Le ticket entier, à droite sous les jeux ; The Jungles garde toute la hauteur à gauche | Le prochain défi et « Jouer », entre The Jungles et les jeux ; le reste se déplie |
| Bazar | Survoler essaie sur la figurine, cliquer affiche le prix sous elle | Deux cartes par ligne ; une feuille monte du bas, la figurine porte l'objet |
| Profil | Une grande scène : figurine à gauche, nom et trois portes à droite ; la porte ouverte prend leur place | La figurine occupe l'écran ; ce qu'on ouvre monte sous le pouce, en une rangée qui glisse |
| Gain | Figurine à gauche, récompenses à droite | La feuille, figurine en grand |

## La logique
- L'XP fait monter de niveau, les Minax s'échangent au Bazar, les exploits ne s'achètent pas.
- Un défi se lance de là où on le voit, sans page intermédiaire. L'affiche du jeu porte aussi l'étiquette du défi.
- Équiper la pose gagnée ouvre le profil : on la voit tout de suite sur sa figurine.
- Une fois la commande finie, le ticket propose un objet que l'on peut déjà payer.
- S'il manque des Minax, le bouton dit comment les gagner.
- Ce qui se vend est au Bazar, ce qui est à soi est dans le profil. Un seul endroit pour chaque chose.

## Le profil (22/12, 2e version : « c'est mieux »)
Le PO : « il faudra aussi changer le layout du profil vu qu'on rajoute pas mal de choses et on peut améliorer au passage le reste ». Première proposition refusée : sur ordinateur « il y a trop d'infos d'un coup », au téléphone « c'est pas mal mais je pense qu'on peut mieux faire ».

**Le principe : une loge.** On arrive devant sa figurine et son nom, rien d'autre. Trois portes (Ma tenue, Exploits, Souvenirs) et la barre de niveau, avec au bout le cadeau du niveau suivant. Chaque porte ouvre un seul sujet, à la même place, sans quitter la figurine.
- **Ma tenue** est l'action principale (rouge) : cinq emplacements, et seulement le rayon de celui qu'on a choisi. Un geste pour porter.
- **Mes niveaux** s'ouvrent en touchant la barre ; le chemin part du niveau où l'on est.
- **Exploits** en médailles qui se remplissent (noms d'exemple), **Souvenirs** : récaps et Tierlists.
- Le crayon change le nom et le titre. Connexion, admin et déconnexion sont dans les Réglages (la roue).
- Rien à faire défiler, ni sur ordinateur ni au téléphone. Au téléphone, le portrait du haut disparaît sur cette page : on est déjà chez soi.
- Les figurines d'aujourd'hui restent gratuites, comme sur le site.

**Tel que construit (22/12)** : trois emplacements (Figurine, Compagnon, Aura), les lunettes et les poses viendront avec leurs images. Le crayon change le nom ; le titre suit le niveau, on ne le choisit pas encore. Les exploits se comptent sur tout l'historique : 100 buts à La lucarne, 10 contrats remplis, le 15e étage. Ils ne donnent rien au Bazar. À Noël, le sapin est au pied de la figurine.

## Les règles, telles que construites (22/12)
- Trois défis par jour, les mêmes pour tous, changés à minuit (heure de Paris) : un facile (20 XP), un pour varier (30 XP), un plus corsé (50 XP). Tous se font seul. Une partie de moins de 20 secondes ne compte pas.
- Seule la commande du jour donne de l'XP : 100 par jour au plus, donc rejouer cent fois ne fait pas passer devant les autres.
- Commande complète : 25 Minax. Chaque niveau donne des Minax ou un titre (5, 10 et 15). On arrive avec 100 Minax, de quoi s'offrir un premier objet.
- Un défi fait s'annonce en un mot, en sortant du jeu ; la grande feuille est gardée pour la commande complète et les niveaux.
- Réglages dans `src/lib/progression.ts` : les changer ne demande aucune migration.

## Le Bazar, tel que construit (22/12)
- Treize objets qui vont avec toutes les figurines : neuf compagnons (75 à 200 Minax) et quatre auras (100 à 160). Aucun ne change quoi que ce soit dans un jeu.
- Les compagnons sont des personnages à part, jamais des figurines que l'on peut choisir : le Fantôme, la Pirate, l'Astronaute, la Sorcière, le Cow-boy, le Dragon, le Ninja, la Sirène (`docs/decisions/validees/2026-12-22-compagnons-a-part.md`).
- Seule L'IA est les deux. Elle est offerte au Randonneur : elle vole déjà à côté de lui dans son image, donc on ne la dessine pas une deuxième fois. Qui change de figurine sans l'avoir achetée la perd ; les autres peuvent l'acheter.
- Sur ordinateur, la vitrine garde la même place et la même taille quel que soit le rayon ou l'objet.
- Un objet acheté est porté tout de suite. Un par rayon. Trop cher : le bouton mène au prochain défi.
- Les lunettes et les poses attendent : elles se calculent figurine par figurine, et la question des lunettes de l'atelier reste ouverte.

## Mode sombre
Le jaune devient un projecteur sur une scène sombre, comme sur le site : la figurine et les illustrations gardent toutes leurs couleurs. Les fonds pastel baissent, le rouge reste l'action, le bouton noir devient clair. Les couleurs sont des réglages en tête de `maquette/app.css` (clair et sombre) ; textes à 4,5 de contraste au moins.

## Sans compte
- Trois entrées : Accueil, The Jungles, Jeux. Le Bazar et le profil n'ont pas de sens sans figurine.
- À la place du profil : quelques figurines et « Choisir ma figurine » (ordinateur), « Connexion » en haut (téléphone).
- On joue sans compte. Le but marqué, « 50 XP à garder » propose de créer le compte ; le ticket le rappelle ensuite.

## Ce qui reste ouvert
`docs/decisions/a-trancher/2026-12-21-navigation-et-progression.md`. Après la cérémonie, le ticket pourra remonter sur l'accueil.

## Pour construire ensuite
- Les gains sont attribués par le serveur, jamais par le navigateur, une seule fois.
- Les lunettes et la pose se calculent figurine par figurine (`objets-3d/`) ; un compagnon ou une aura marche avec toutes. Sur le Roi gobelin, les lunettes sont encore un dessin posé.
- Les pages du site dans la maquette sont des captures au commit c5dcb44, avec leurs styles figés (`site.css`).
- L'XP d'un visiteur se recompte à partir de ses parties, retrouvées par le jeton de son appareil (cookie que la page ne lit pas) : 200 au plus, sur 30 jours, données une seule fois au compte créé. Le navigateur n'annonce jamais d'XP.
