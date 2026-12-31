# Plus ou moins · maquette et règles du jeu

Demande du PO le 22/12/2026 : « propose moi une maquette du jeu plus ou moins ». Validé et construit le même jour (`docs/decisions/validees/2026-12-22-plus-ou-moins.md`). Maquette en ligne (privée) : https://claude.ai/artifact/GDiYdDRv2iEbX9sKC4TGkf

En local : ouvrir `maquette/index.html` avec un petit serveur (`npx serve docs/design/plus-ou-moins/maquette`).

## Le jeu
Jeu solo, le monde du Gorille : il tient une barre au-dessus de la tête. Une question (« Note du public »), deux cartes, la valeur de la première est connue. La seconde vaut-elle plus ou moins ? Depuis le 31/12, on ne répond plus par « plus » ou « moins » : on touche la carte qui répond à la question.

- Bonne réponse : des disques s'ajoutent, la seconde carte devient la première, et **la question change**.
- Plus les deux valeurs sont proches, plus le disque est lourd : +10, +20, +30 ou +40 kg.
- L'écart se resserre au fil de la partie.
- 10 secondes par réponse. Une erreur ou le temps écoulé : il lâche tout, c'est fini.
- Le score est en kilos (barre vide : 20 kg). À la fin, le prochain à battre.

Sur le site, les valeurs sont dans `REGLES`, en haut de `src/lib/plus-ou-moins.ts`.

## Les écrans
Modèle commun des jeux (`docs/design/accueil-jeux/README.md`) : l'accueil joue tout seul, un bouton rouge « Soulever », l'aide sous « ? ». Rien ne défile. Clavier : flèches gauche et droite, une par carte. Le temps s'arrête et les cartes se cachent quand une feuille est ouverte.

**En jeu, depuis le 23/12** (`docs/decisions/validees/2026-12-23-plus-ou-moins-question-et-cartes.md`, la maquette montre encore l'ancienne place) : la question en plaque dorée juste au-dessus des cartes, puis les deux cartes, qui prennent la place. Le Gorille est petit : en haut au téléphone, entre les deux cartes sur ordinateur et téléphone couché. Un dessin sur une carte haute garde son sujet entier, son ciel et son sol s'étirent.

**Répondre, depuis le 31/12** (`docs/decisions/validees/2026-12-31-plus-ou-moins-toucher-la-carte-et-photos.md`) : la question est entière et parle comme on parle (« Où coule le plus d'eau ? », 30 signes au plus, dans `MESURES`). Chaque carte est un bouton : à gauche la valeur connue, à droite celle à deviner. Après la réponse, la bonne carte passe au vert ; si on a touché l'autre, elle passe à l'orange.

## Le contenu
Avis du PO le 22/12 : « Entre nous » enlevé (« j'aime pas »), Pays et Monuments gardés (« c'est déjà cool »), les bases de films, séries et musique du site doivent rendre le jeu presque infini. Puis : « ça doit être plus varié, on peut faire des comparaisons sur toutes les métriques possibles, note du public, recette, longueur » ; « sur le reste j'aime beaucoup ».

| Sujet | Ce qu'on compare | Dans la maquette | Sur le site |
|---|---|---|---|
| Films | recettes, durée, note du public, année de sortie, budget | 38 films | TMDB : `revenue`, `runtime`, `vote_average`, `release_date`, `budget` |
| Séries | épisodes, saisons, note du public, année de début | 27 séries | TMDB : `number_of_episodes`, `number_of_seasons`, `vote_average`, `first_air_date` |
| Musique, morceaux | durée, année de sortie, vitesse | 30 morceaux | Deezer : `duration`, `release_date`, `bpm` |
| Musique, artistes | public | 39 artistes, auditeurs par mois sur Spotify | Deezer : `nb_fan` (nombre de fans) |
| Mercato | prix du transfert | 16 | liste fixe |
| Pays | habitants | 28 | liste fixe, à compléter |
| Monuments | hauteur | 16 | liste fixe, à compléter |
| Tout | un autre sujet toutes les 2 ou 3 réponses | | |

Une question n'est posée que si les deux cartes ont la valeur. Pour une note, une année, une durée ou une vitesse, la difficulté vient de la différence et non du rapport (`loin`, dans `MESURES`).

### Depuis le 30/12 : beaucoup plus de cartes
Le PO, 30/12 : « des fois ça tourne en rond », puis « pour les sujets qui existent, encore plus, mais beaucoup plus, surtout tous les films et les musiques » (`docs/decisions/validees/2026-12-30-plus-ou-moins-beaucoup-plus.md`). Le tableau ci-dessus décrit la première version ; puis, le 30/12 :

| Sujet | Cartes | Ce qu'on compare |
|---|---|---|
| Films | jusqu'à 2 500 (TMDB : les 2 000 plus votés, 500 français) | recettes, durée, note, sortie, budget, rentabilité (recettes divisées par budget) |
| Séries | jusqu'à 1 100 (TMDB : 1 000 et 100 françaises) | épisodes, saisons, note, début, fin quand la série est terminée |
| Artistes | la liste `artistes.ts`, leurs voisins très suivis, le classement du moment | fans sur Deezer |
| Morceaux | 8 par artiste choisi, 3 par voisin | durée, année, vitesse, popularité du moment (le rang de Deezer, ramené sur 100) |
| Albums | 3 par artiste choisi, 1 par voisin | durée, nombre de morceaux, fans, année |
| Pays | 193 | habitants, superficie, densité, richesse par habitant, sommet, espérance de vie, âge médian |
| Mercato | 90 transferts | prix, année |

**Pourquoi la musique était pauvre** : les listes d'artistes « par genre » de Deezer renvoient toutes le même classement de 100. Et la recherche par nom prenait l'artiste le plus suivi des résultats, pas celui demandé (SCH donnait PNL).

**Le tirage** : chaque joueur garde en mémoire ses dernières cartes (compte ou appareil, 600 au plus, oubliées au redémarrage du serveur) ; la partie suivante en montre d'autres. Dans « Tout », un sujet sort selon ce qu'il a à montrer (`richesse`, dans `tirage.ts`). Les deux dernières questions ne reviennent pas tout de suite.

**Sources des cartes écrites, relevées le 30/12/2026** (une valeur sur laquelle deux sources ne s'accordent pas n'est pas posée) :
- Pays (`pays.ts`), sur Wikipédia : [population](https://fr.wikipedia.org/wiki/Liste_des_pays_par_population) (ONU, projection au 1/1/2027), [superficie](https://fr.wikipedia.org/wiki/Liste_des_pays_et_territoires_par_superficie) (écartée si elle diffère de plus de 3 % du jeu de données world-countries : 15 pays, dont la France et les États-Unis), [PIB par habitant](https://fr.wikipedia.org/wiki/Liste_des_pays_par_PIB_nominal_par_habitant) (FMI 2026), [point culminant](https://fr.wikipedia.org/wiki/Liste_des_pays_par_point_culminant), [espérance de vie](https://fr.wikipedia.org/wiki/Liste_des_pays_par_esp%C3%A9rance_de_vie) (2024), [âge médian](https://fr.wikipedia.org/wiki/Liste_des_pays_par_%C3%A2ge_m%C3%A9dian) (2025).
- Mercato, hors bonus : [Goal](https://www.goal.com/en-gb/news/100-most-expensive-football-transfers-all-time/ikr3oojohla51fh9adq3qkwpu), [FootballTransfers](https://www.footballtransfers.com/us/transfer-news/uk-premier-league/2026/11/what-are-the-most-expensive-transfers-of-all-time-the-50-highest-fees-in-history), [Sky Sport](https://sport.sky.it/calciomercato/calciomercato-acquisti-piu-costosi-di-sempre) et la page Wikipédia de chaque joueur. Les moins chers n'ont que Wikipédia. Écartés, faute d'accord : Mbappé, Dembélé, Coutinho, Hazard, Kane, De Jong, De Ligt, Vlahović, Sterling, entre autres.
- Albums écrits à la main : Deezer.
- Drapeaux (`public/jeux/plus-ou-moins/drapeaux/`) : [flag-icons](https://github.com/lipis/flag-icons) 7.10, licence MIT, copiés chez nous.

### Depuis le 31/12 : une partie classique, ou un thème
Le PO, 30/12 au soir : de meilleures catégories, plus de sujets, et « la manière classique c'est tous les sujets, puis un thème si tu veux » (`docs/decisions/validees/2026-12-31-plus-ou-moins-classique-et-themes.md`).

**L'écran d'entrée** : « Soulever » lance la partie classique, tous les thèmes mélangés. Dessous, huit thèmes : on en touche un, sa partie part. Rien n'est coché d'avance.

| Thème | Paquets | Ce qu'on compare |
|---|---|---|
| Football | 1 393 footballeurs et footballeuses, 90 transferts | taille, naissance, sélections, buts en sélection ; prix, année |
| Cinéma | films (2 500 au plus), acteurs (réserve) | voir plus haut ; naissance, premier film, nombre de films, note moyenne de ses films |
| Séries | séries (1 100 au plus), animés (400 au plus) | épisodes, saisons, note, début, fin |
| Musique | morceaux, artistes, albums | voir plus haut |
| Géographie | 193 pays, 416 villes, 141 monuments | voir plus haut ; habitants, distance de Paris, nord ou sud, altitude ; hauteur, étages, ouverture |
| Jeux vidéo | 572 jeux | exemplaires vendus, sortie, note de la presse |
| Nature | 1 463 cartes : 345 animaux, 93 dinosaures et bêtes disparues, 133 chiens, 231 sommets, 189 fleuves, 169 mers et lacs, 262 îles, 41 astres | vitesse, poids, longévité, gestation ; longueur, époque ; garrot ; altitude, première ascension ; longueur, débit ; superficie, profondeur ; habitants, sommet ; diamètre, découverte, orbite, gravité |
| Quotidien | 263 voitures, 303 marques, 198 aliments | puissance, vitesse, lancement ; création ; calories, sucre, protéines, gras pour 100 g |

**Les cartes écrites** sont dans `src/server/plus-ou-moins/donnees/`, une par ligne, de la plus connue à la moins connue. Relevées par script le 31/12/2026 : Wikipédia confrontée à Wikidata (une valeur sur laquelle elles ne s'accordent pas est absente), base de l'USDA (SR 28, domaine public) pour les aliments. Les fichiers de travail et le script sont dans le dossier partagé du projet, `plus-ou-moins/`.

**La réserve lit en plus** : chez TMDB, les cinq premiers rôles des 400 films les plus vus et des 200 films français les plus vus, et les animés japonais ; chez Steam, la jaquette des jeux dont le titre est exactement le même. Un paquet de moins de huit cartes n'est pas joué.

**Les dessins** (`dessins.ts`) : maillot de la sélection au nom du joueur, cinq gratte-ciel, astres, paysages (sommets, fleuves, mers, îles), quatre carrosseries, enseignes au nom de la marque (jamais un logo). Un dessin ne donne pas la réponse : même taille pour tous. Animaux, aliments et jeux : icônes de [game-icons.net](https://game-icons.net), CC BY 3.0, copiées chez nous et citées sous « Comment jouer ». Une carte qui a une vraie image la montre ; si l'image manque, son dessin la remplace.

**Les photos** (depuis le 31/12) : 3 751 cartes en ont une, de Wikimedia Commons, sous licence libre seulement (domaine public, CC0, CC BY, CC BY-SA, licence Art Libre…). La liste est dans `donnees/photos.ts` : carte, fichier, auteur, licence. Notre serveur prend chaque photo à la première demande (une par seconde au plus, Wikimedia refuse davantage), la réduit (640 px, webp) et la garde ; le navigateur ne va jamais chez Wikimedia. Tant qu'elle n'est pas là, ou si les catalogues sont coupés, le dessin est montré. Animaux, dinosaures, chiens et voitures se montrent en entier, posés sur leur photo floutée ; les autres remplissent la carte. Écartés : montages de villes, cartes, drapeaux, photos à côté du sujet ; toutes regardées une à une le 31/12, environ 150 remplacées ou écartées (un aliment se montre dans l'assiette, pas l'animal vivant). Une photo très haute perd le bas, jamais la tête (`HAUT`, `images.ts`). L'adresse d'une photo porte son empreinte : en choisir une autre la change tout de suite sur les téléphones. Les auteurs sont cités sur `/jeux/plus-ou-moins/photos`, liée sous « Comment jouer ». Marques, pays et jeux gardent enseignes, drapeaux et jaquettes.

**Une question n'est plus posée deux fois de suite** dans le même paquet : quand la carte ne sait répondre qu'à celle-là, on change de paquet.

### D'où viennent les valeurs de la maquette
- Films : [The Numbers, 100 premiers](https://the-numbers.com/box-office-records/worldwide/all-movies/cumulative/all-time) et [301 à 400](https://www.the-numbers.com/box-office-records/worldwide/all-movies/cumulative/all-time/301), [Wikipédia](https://en.wikipedia.org/wiki/High_grossing_films) pour Les Dents de la mer, Toy Story et Le Parrain (bas de la fourchette). **De mémoire** : Inception, Interstellar, Forrest Gump, Matrix, Pulp Fiction, Fight Club.
- Durées, notes, années et budgets des films, et tous les morceaux : **de mémoire**. Les notes sont celles de TMDB à un dixième près environ.
- Séries : **de mémoire**, sauf les épisodes de Breaking Bad, Game of Thrones et Dr House ([Fun.com](https://www.fun.com/blog/p-1448-how-long-to-watch-popular-tv-series.aspx)).
- Musique : [Kworb, 22/12/2026](https://kworb.net/spotify/listeners.html) ; Céline Dion, Indila, Aya Nakamura et Jul viennent de la [RTBF](https://www.rtbf.be/article/devant-celine-dion-et-aya-nakamura-pourquoi-stromae-est-l-artiste-francophone-le-plus-ecoute-au-monde-en-streaming-11537161), donc à une autre date.
- Mercato : [Goal](https://www.goal.com/en-gb/news/100-most-expensive-football-transfers-all-time/ikr3oojohla51fh9adq3qkwpu), hors bonus. Mbappé, Dembélé et Coutinho écartés : les sources divergent.
- Pays : [Worldometer, 2026](https://www.worldometers.info/fr/population-mondiale/population-par-pays/). Monuments : **de mémoire**, sauf la Sagrada Família ; à vérifier avant construction.
- Le classement de fin est inventé.

Tous les dessins sont faits par nous (`maquette/dessins.js`) : aucun logo, aucune affiche ni photo reprise dans la maquette.

## Sur le site
- **La réserve** (`src/server/plus-ou-moins/reserve.ts`, table `carte_plus`) : notre serveur lit les films et séries les plus votés chez TMDB, les artistes et morceaux connus chez Deezer, en fond, deux fois par jour au plus et avec la moitié du quota. Une partie n'attend jamais un service extérieur. Une carte est relue au bout de 30 jours et oubliée à 90.
- **Tant qu'un sujet a moins de 60 cartes**, les cartes écrites à la main (`contenu.ts`) servent. C'est aussi ce que voient les tests, catalogues coupés.
- **Du plus connu au moins connu** : la partie commence avec les œuvres les plus votées ou écoutées, puis élargit.
- **Une valeur vide ou douteuse n'est pas posée** : recettes à zéro, vitesse absente. L'année d'un morceau n'est posée que si le disque et l'enregistrement disent la même (les rééditions trompent).
- **Images** : affiches TMDB et photos Deezer, relayées par notre serveur, jamais gardées. L'affiche plutôt que l'image large : elle remplit mieux la carte du téléphone.
- **Artistes** : « Fans sur Deezer » (la maquette montrait les auditeurs de Spotify).
- **La seconde valeur reste sur le serveur** jusqu'à la réponse ; le serveur compte les kilos et le temps.
- Sans compte, le record reste sur l'appareil. Avec un compte, il entre au classement (table `score_plus`).

## Ce qui reste au PO
La musique du jeu : aucune, seulement des bruits de fonte. Une piste passera par la planche d'écoute.

## Le Gorille
Trois poses calculées depuis `docs/design/comptoir/figurines/gorille.glsl`. Pour les refaire : `node maquette/modeles/rendre.mjs <tient|force|lache> 840 240 sortie.png` (environ 4 minutes par pose). Versions `-2x` (1190 x 1400, ordinateurs) : la même commande avec `1400 90`.

## Vérifié
Chromium à 320, 360, 390, 1000 et 1280 px, clair et sombre : partie complète, erreur, temps écoulé, aucun défilement, aucune erreur. Pas encore essayé sur un vrai iPhone.
