# Plus ou moins · maquette du jeu

Demande du PO le 22/12/2026 : « propose moi une maquette du jeu plus ou moins ». **Maquette seulement, rien sur le site.** Maquette en ligne (privée) : https://claude.ai/artifact/GDiYdDRv2iEbX9sKC4TGkf

En local : ouvrir `maquette/index.html` avec un petit serveur (`npx serve docs/design/plus-ou-moins/maquette`).

## Le jeu
Jeu solo, le monde du Gorille : il tient une barre au-dessus de la tête. Une question (« Note du public »), deux cartes, la valeur de la première est connue. La seconde vaut-elle plus ou moins ?

- Bonne réponse : des disques s'ajoutent, la seconde carte devient la première, et **la question change**.
- Plus les deux valeurs sont proches, plus le disque est lourd : +10, +20, +30 ou +40 kg.
- L'écart se resserre au fil de la partie.
- 10 secondes par réponse. Une erreur ou le temps écoulé : il lâche tout, c'est fini.
- Le score est en kilos (barre vide : 20 kg). À la fin, le prochain à battre.

Les valeurs sont dans `REGLES` et `POIDS`, en haut de `maquette/jeu.js`.

## Les écrans
Modèle commun des jeux (`docs/design/accueil-jeux/README.md`) : l'accueil joue tout seul, un bouton rouge « Soulever », l'aide sous « ? ». Rien ne défile. Clavier : flèches haut et bas. Le temps s'arrête et les cartes se cachent quand une feuille est ouverte.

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

## Un jeu presque infini (à construire)
La maquette ne peut pas appeler nos bases : elle montre un échantillon. Sur le site :
1. **Une réserve de cartes dans notre base**, remplie la nuit par notre serveur (`src/server/catalogue/`), pour que la partie n'attende jamais un service extérieur et continue s'il tombe. Il faut une requête par film ou série : les recettes et les épisodes ne sont que dans la fiche détaillée.
2. **Seulement du connu** : films et séries au-dessus d'un nombre de votes, artistes au-dessus d'un nombre de fans. Le seuil baisse pendant la partie : plus on tient, moins c'est évident.
3. **Écarter les valeurs vides** : recettes ou budget à zéro, vitesse à zéro (fréquent chez Deezer), note avec trop peu de votes. La carte reste, la question n'est pas posée.
4. **Les images** : TMDB a des images en largeur, sans titre, qui remplissent la carte mieux qu'une affiche ; Deezer donne la photo de l'artiste, relayée sans être gardée (règle déjà en place).
5. La phrase imposée par TMDB et le nom de Deezer, dans la feuille « ? ».
6. À vérifier avant : combien de temps les conditions de TMDB et de Deezer permettent de garder un chiffre, et que TMDB est allumé en production (`TMDB_JETON`).

## Ce qui reste au PO
1. La musique du jeu : aucune ici, seulement des bruits de fonte. Une piste passera par la planche d'écoute.

## Pour construire
La valeur de la seconde carte doit rester sur le serveur jusqu'à la réponse, et le score y être compté.

## Le Gorille
Trois poses calculées depuis `docs/design/comptoir/figurines/gorille.glsl`. Pour les refaire : `node maquette/modeles/rendre.mjs <tient|force|lache> 840 240 sortie.png` (environ 4 minutes par pose).

## Vérifié
Chromium à 320, 360, 390, 1000 et 1280 px, clair et sombre : partie complète, erreur, temps écoulé, aucun défilement, aucune erreur. Pas encore essayé sur un vrai iPhone.
