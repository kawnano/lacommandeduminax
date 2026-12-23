# Plus ou moins · maquette et règles du jeu

Demande du PO le 22/12/2026 : « propose moi une maquette du jeu plus ou moins ». Validé et construit le même jour (`docs/decisions/validees/2026-12-22-plus-ou-moins.md`). Maquette en ligne (privée) : https://claude.ai/artifact/GDiYdDRv2iEbX9sKC4TGkf

En local : ouvrir `maquette/index.html` avec un petit serveur (`npx serve docs/design/plus-ou-moins/maquette`).

## Le jeu
Jeu solo, le monde du Gorille : il tient une barre au-dessus de la tête. Une question (« Note du public »), deux cartes, la valeur de la première est connue. La seconde vaut-elle plus ou moins ?

- Bonne réponse : des disques s'ajoutent, la seconde carte devient la première, et **la question change**.
- Plus les deux valeurs sont proches, plus le disque est lourd : +10, +20, +30 ou +40 kg.
- L'écart se resserre au fil de la partie.
- 10 secondes par réponse. Une erreur ou le temps écoulé : il lâche tout, c'est fini.
- Le score est en kilos (barre vide : 20 kg). À la fin, le prochain à battre.

Sur le site, les valeurs sont dans `REGLES`, en haut de `src/lib/plus-ou-moins.ts`.

## Les écrans
Modèle commun des jeux (`docs/design/accueil-jeux/README.md`) : l'accueil joue tout seul, un bouton rouge « Soulever », l'aide sous « ? ». Rien ne défile. Clavier : flèches haut et bas. Le temps s'arrête et les cartes se cachent quand une feuille est ouverte.

**En jeu, depuis le 23/12** (`docs/decisions/validees/2026-12-23-plus-ou-moins-question-et-cartes.md`, la maquette montre encore l'ancienne place) : la question en plaque dorée juste au-dessus des cartes, puis les deux cartes, qui prennent la place, puis les réponses. Le Gorille est petit : en haut au téléphone, entre les deux cartes sur ordinateur et téléphone couché. Un dessin sur une carte haute garde son sujet entier, son ciel et son sol s'étirent.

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

### D'où viennent les valeurs de la maquette
- Films : [The Numbers, 100 premiers](https://the-numbers.com/box-office-records/worldwide/all-movies/cumulative/all-time) et [301 à 400](https://www.the-numbers.com/box-office-records/worldwide/all-movies/cumulative/all-time/301), [Wikipédia](https://en.wikipedia.org/wiki/High_grossing_films) pour Les Dents de la mer, Toy Story et Le Parrain (bas de la fourchette). **De mémoire** : Inception, Interstellar, Forrest Gump, Matrix, Pulp Fiction, Fight Club.
- Durées, notes, années et budgets des films, et tous les morceaux : **de mémoire**. Les notes sont celles de TMDB à un dixième près environ.
- Séries : **de mémoire**, sauf les épisodes de Breaking Bad, Game of Thrones et Dr House ([Fun.com](https://www.fun.com/blog/p-1448-how-long-to-watch-popular-tv-series.aspx)).
- Musique : [Kworb, 22/12/2026](https://kworb.net/spotify/listeners.html) ; Céline Dion, Indila, Aya Nakamura et Jul viennent de la [RTBF](https://www.rtbf.be/article/devant-celine-dion-et-aya-nakamura-pourquoi-stromae-est-l-artiste-francophone-le-plus-ecoute-au-monde-en-streaming-11537161), donc à une autre date.
- Mercato : [Goal](https://www.goal.com/en-gb/news/100-most-expensive-football-transfers-all-time/ikr3oojohla51fh9adq3qkwpu), hors bonus. Mbappé, Dembélé et Coutinho écartés : les sources divergent.
- Pays : [Worldometer, 2026](https://www.worldometers.info/fr/population-mondiale/population-par-pays/). Monuments : **de mémoire**, sauf la Sagrada Família ; à vérifier avant construction.
- Le classement de fin est inventé.

Tous les dessins sont faits par nous (`maquette/dessins.js`) : aucun logo, aucune affiche ni photo reprise.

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
