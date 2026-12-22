# Plus ou moins · maquette du jeu

Demande du PO le 22/12/2026 : « propose moi une maquette du jeu plus ou moins ». **Maquette seulement, rien sur le site.** Maquette en ligne (privée) : https://claude.ai/artifact/GDiYdDRv2iEbX9sKC4TGkf

En local : ouvrir `maquette/index.html` avec un petit serveur (`npx serve docs/design/plus-ou-moins/maquette`).

## Le jeu
Jeu solo, le monde du Gorille : il tient une barre au-dessus de la tête. Deux cartes, la valeur de la première est connue. La seconde vaut-elle plus ou moins ?

- Bonne réponse : des disques s'ajoutent, et la seconde carte devient la première.
- Plus les deux valeurs sont proches, plus le disque est lourd : +10, +20, +30 ou +40 kg.
- L'écart se resserre au fil de la partie.
- 10 secondes par réponse. Une erreur ou le temps écoulé : il lâche tout, c'est fini.
- Le score est en kilos (barre vide : 20 kg). À la fin, le prochain à battre.

Les valeurs sont dans `REGLES` et `POIDS`, en haut de `maquette/jeu.js`.

## Les écrans
Modèle commun des jeux (`docs/design/accueil-jeux/README.md`) : l'accueil joue tout seul, un bouton rouge « Soulever », l'aide sous « ? ». Rien ne défile. Clavier : flèches haut et bas. Le temps s'arrête et les cartes se cachent quand une feuille est ouverte.

## Le contenu
| Sujet | Cartes | D'où viennent les valeurs |
|---|---|---|
| Mercato | 16 | [Goal, 100 plus gros transferts](https://www.goal.com/en-gb/news/100-most-expensive-football-transfers-all-time/ikr3oojohla51fh9adq3qkwpu), hors bonus. Mbappé, Dembélé et Coutinho écartés : les sources divergent |
| Pays | 28 | [Worldometer, 2026](https://www.worldometers.info/fr/population-mondiale/population-par-pays/) |
| Monuments | 16 | **À vérifier avant construction**, sauf la Sagrada Família (172,5 m) |
| Films | 14 | Durées **à vérifier avant construction** |
| Entre nous | 9 figurines | **Chiffres inventés** ; sur le site, ceux de l'historique des parties |
| Tout | mélange | Change de sujet toutes les 3 réponses, sans Entre nous |

Le classement de fin est inventé lui aussi. Tous les dessins sont faits par nous (`maquette/dessins.js`) : aucun logo, aucune affiche ni photo reprise.

## Ce qui reste au PO
1. Les sujets à garder ou à ajouter. Recommandation : tout garder.
2. La musique : aucune ici, seulement des bruits de fonte. Une piste passera par la planche d'écoute.

## Pour construire
- La valeur de la seconde carte doit rester sur le serveur jusqu'à la réponse, et le score y être compté.
- « Entre nous » ne doit utiliser que des chiffres déjà visibles de tous (parties jouées, records), jamais une réponse secrète des Jungles.

## Le Gorille
Trois poses calculées depuis `docs/design/comptoir/figurines/gorille.glsl`. Pour les refaire : `node maquette/modeles/rendre.mjs <tient|force|lache> 840 240 sortie.png` (environ 4 minutes par pose).

## Vérifié
Chromium à 360, 390, 1000, 1280 et 1440 px, clair et sombre : partie complète, erreur, temps écoulé, aucun défilement, aucune erreur. Pas encore essayé sur un vrai iPhone.
