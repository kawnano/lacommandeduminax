# La file

Jeu coopératif en temps réel, pour jouer à distance avec le vocal Discord à côté. Construit le 18/12 (`docs/taches/T-la-file.md`), sur /jouer/file.

Maquette cliquable (téléphone et ordinateur, 10 écrans, partie jouable avec des joueurs simulés) : artifact `f455f68d-3c29-47cc-bb67-3e68d1c74d96` (« Jeux en temps réel · La file »).

Idée de départ : `docs/idees/2026-12-17-jeux-temps-reel.md` (PR 31). Les salons (code de 4 lettres, lien à coller sur Discord, réglages avant de lancer) sont construits par le fil des jeux temps réel : ce jeu s'y branche, il ne les refait pas.

> Depuis le 22/12, la file est le train d'un grand huit : l'univers, les mots et le moteur sont dans `univers.md`. Les règles n'ont pas changé.

## Le principe

Chacun tire un ticket secret de 1 à 100. Une carte donne une question et deux bouts. Chacun dit une réponse qui colle à son numéro, puis le groupe doit se ranger dans la file du plus petit au plus grand, sans jamais dire son numéro. On gagne ou on perd ensemble.

Ce qui est à nous : le train du grand huit, les tickets, les boulons du manège, la boucle où les nuls sont éjectés, la photo souvenir, le tampon « Nul », les figurines, des cartes sur le groupe et son monde, des réponses qui peuvent être un membre du groupe. Aucun nom, carte ou visuel repris d'un jeu existant.

## Une manche

1. **La carte.** Une question et deux bouts : « Ce qui te ferait peur », de 1 « Même pas peur » à 100 « Je quitte le pays ».
2. **Le ticket.** Chacun reçoit un numéro de 1 à 100 (ou de 1 à 10, réglage du salon), différent pour chaque joueur. Il est caché par défaut (on peut partager son écran sur Discord) : on le touche pour le voir. Un repère sur une échelle de 1 à 100 montre où il tombe.
3. **La réponse.** Chacun donne une réponse qui colle à son numéro : un mot, un membre du groupe ou une œuvre (film, série, jeu, musique, avec son affiche, cherchée dans le catalogue comme aux Jungles). Une carte peut appeler des œuvres (« Le film qui te fait pleurer ») : la file devient un mur d'affiches. Les réponses restent cachées jusqu'à ce que tout le monde ait validé, ou jusqu'à la fin du minuteur.
4. **La file.** Toutes les réponses apparaissent d'un coup, rangées au hasard dans la file. Le 1 est en bas, le 100 en haut. Chacun ne bouge que sa propre tête (monter, descendre : flèches, clavier, ou glisser son wagon), et voit les autres bouger en direct. On en parle sur Discord. Dire son numéro est interdit ; dire « je suis plus petit que toi », c'est le jeu.
5. **« Bien placé ».** Une coche apparaît à côté de la tête. Quand tout le monde est bien placé, ou à la fin du minuteur, c'est l'appel.
6. **L'appel.** Les tickets se retournent un par un, du 1 vers le 100.
7. **Le verdict.** Les têtes qu'il faudrait déplacer pour que la file soit dans l'ordre prennent le tampon « Nul » (le plus petit nombre possible de têtes). Chaque nul coûte une patience au groupe. Le train part et les nuls sont éjectés. Aucun nul : « Tour parfait », une patience revient (sans dépasser le départ).

## Une partie

- Score en équipe seulement : on gagne ou on perd ensemble, pas de classement entre joueurs (le PO, 17/12).
- 3, 5 ou 8 manches. Le groupe commence avec 3 patiences (les boulons, en haut de l'écran).
- Fin : « Terminus » au bout des manches, « Manège fermé » si la patience tombe à zéro.
- Écran de fin : la photo prise dans la descente, tours parfaits, nuls, manches jouées, le nul de la soirée, une pastille par manche.
- À garder en base (comme les autres jeux) : date, joueurs, cartes, résultats. Le nul de la soirée peut nourrir le récap.

## Réglages du salon (avant de lancer)

| Réglage | Choix | Par défaut |
|---|---|---|
| Cartes | paquets Entre nous, Bouffe, Culture, Absurde, Perso (les cartes écrites par les joueurs) | tous |
| Écrire une carte | une question, le bout 1, le bout 100, ajoutée à la pile perso | |
| Tickets | de 1 à 10, de 1 à 100 | 1 à 100 |
| Manches | 3, 5, 8 | 5 |
| Boulons (patience) | 1, 2, 3, 5 | 3 |
| Minuteur pour écrire | 30, 45, 60 secondes, sans | 45 |
| Minuteur pour se ranger | 60, 90, 120 secondes, sans | 90 |
| Réponses | écrites ou à l'oral (sur Discord) | écrites |
| Réponses cachées jusqu'à ce que tous valident | oui, non | oui |

Ce sont les mêmes familles de réglages que La balance (cartes, cartes perso, minuteur, réponses cachées) : un seul écran de réglages par jeu, dans le salon commun.

## Écrans

Même place pour tout, sur téléphone comme sur ordinateur, jamais de défilement pour jouer :
- en haut : la manche (à gauche), les patiences (au centre), mon ticket (à droite, toucher pour voir) ;
- sous le haut : la carte ;
- au centre : le jeu de force pendant qu'on écrit, puis le train ;
- en bas : le minuteur et un seul bouton rouge.

Sur ordinateur : l'interface dans une colonne à gauche, le train en grand à droite. Téléphone couché : le train entre la carte et l'action.

De 2 à 12 joueurs : la caméra recule et les planches s'allongent pour que tout le train tienne sans défiler. Sans 3D, la même partie se joue à plat, dans les mêmes couleurs (lignes de 52 px jusqu'à 6, plus fines au-delà).

## Cartes

Le mélange vise des réponses où le groupe peut débattre. Premières cartes de la maquette :

| Paquet | Question | 1 | 100 |
|---|---|---|---|
| Entre nous | Ce qui te ferait peur | Même pas peur | Je quitte le pays |
| Entre nous | L'excuse pour le retard | Crédible | Personne n'y croit |
| Bouffe | Le repas | Repas de pauvre | Repas de roi |
| Bouffe | Le piquant | Rien du tout | Hôpital |
| Absurde | Utile en randonnée | Inutile | Vital |
| Culture | Ce que tu paierais pour un concert | Gratuit ou rien | Je vends un rein |
| Culture (œuvres) | Le film qui te fait pleurer | Pas une larme | Je me noie |

À écrire pour la construction : une banque d'au moins 60 cartes (15 par paquet), sans prénom.

Aucun « la bande » dans l'interface (le PO, 17/12) : le paquet s'appelle « Entre nous ».

## Choix du PO

- 17/12 : tampon « Nul » (au lieu de « Resquille ») ; aucun « la bande » dans l'interface.
- 17/12 : score en équipe seulement ; réponse « œuvre » acceptée, très visuelle ; plage des tickets (1 à 10 ou 1 à 100) en option de salon.
- 22/12 : l'univers du grand huit (`docs/decisions/validees/2026-12-22-univers-balance-et-file.md`).
