# Note de passation, grande session du 23/12/2026

Pour reprendre sans rien avoir suivi. Tenue par le fil de la galerie. Rien de ces prototypes n'est sur le site, ni en préproduction, ni fusionné : le PO valide d'abord.

## Par où commencer
1. La galerie : https://claude.ai/artifact/Dehn5hgMdM9c7WUjQugeGN (privée). Une fiche par chantier, le prototype à essayer, les questions.
2. Les réponses du PO sont dans la base de cette page, collection `choix` : les lire avant de lui reposer une question.
3. L'avis de la revue par chantier : `avis.json`. Le bilan : `bilan.json`.
4. Mettre la galerie à jour : `node assembler.mjs`, puis remettre en ligne le dossier produit, toujours sur la même page. Cette note se refait avec `node passation.mjs` (début et fin : `passation-tete.md` et `passation-pied.md`).

## Les corrections (site actuel)
Ce ne sont pas des nouveautés : elles attendent une fusion par le chef de projet, vérifications au vert. Cet ordre remplace les consignes plus anciennes des fiches (« 202 avant 197 » est déjà réglé dans la 210).
| Ordre | PR | Contenu |
|---|---|---|
| 1 | #210 | Tout l'audit technique, déjà accordé avec les salons : remplace #197, #201, #202, #203, #204 et #209. Deux migrations |
| 2 | #212 | Vérifications des parties et des envois |
| 3 | #206 | Jeux solo : écrans coupés, pauses, fins de partie |
| 4 | #207 | Tierlist : rien ne se perd |
| 5 | #208 | Récap, atelier, accueil, contrat à toutes les tailles |

## Les prototypes
Chaque branche `claude/explo-…` porte son code sous `docs/explorations/2026-12-23/<dossier>/`, avec son mode d'emploi. Les PR sont des brouillons à ne pas fusionner telles quelles : on en reprend le code dans une tâche.

### Le journal du Minax
- Branche : `claude/explo-journal`, PR #194
- Le Petit Minax : https://claude.ai/artifact/HKmPbKHhLZGLRsNMVMCeay
- Difficulté : moyenne : le moteur est prêt et lit déjà la base du site ; restent deux petites tables, deux réglages par compte et l'écran à porter
- Dépend de : rien
- Tests : 16 tests du moteur : 40 histoires inventées, puis 60 jours de suite à trois rythmes de jeu, sans histoire répétée ni texte repris avant 6 jours ; même journal relu depuis une base locale à la structure du site ; parcours complet dans le navigateur à 8 tailles d'écran (320 à 2560 px), jours calmes compris. Safari non essayé
- Reste : Les quatre choix du PO ; Essai sur iPhone ; Les données manquantes ci-dessus
- Questions ouvertes : Quel nom pour le journal ? (conseil : Le Petit Minax) / Tout le monde paraît dans le journal par défaut ? (conseil : Oui, avec le réglage et le droit de retirer un article) / Nomme-t-on qui enchaîne les défaites ? (conseil : Oui : une moquerie au plus par personne et par numéro, sur le score) / Les contrats remplis paraissent-ils ? (conseil : Oui, sans dire la mission)

### Les loges en 3D
- Branche : `claude/explo-loges`, PR #196
- La loge, manipulable (ordinateur et téléphone) : https://claude.ai/artifact/PSPAPLX98Pr1LGpNSEBrap
- Difficulté : moyenne à forte : deux petites tables (la pièce, les visites) et une vérification sur le serveur, les vrais scores à brancher, puis l'écran ; le moteur et les objets sont prêts
- Dépend de : Les scores et exploits déjà enregistrés par le site ; Le Bazar, si les meubles s'achètent en Minax ; Aucun service externe, aucune bibliothèque ajoutée
- Tests : Essais automatiques dans un vrai navigateur, tous verts, à la souris, au doigt et au clavier ; 7 tailles d'écran de 320 à 1920 px ; animations réduites. Perte de la 3D (rendue, pas rendue, trois fois de suite), arrière-plan un meuble en main, appareil sans 3D. Mémoire après dix visites : 35 Mo, contre 121 avant. Contrôle d'accessibilité (WCAG 2.2 AA) sans défaut sur chaque écran. Safari est simulé dans Chromium :…
- Reste : Dix minutes sur un vrai iPhone : fluidité, retour d'une autre appli, dix visites d'affilée, VoiceOver (liste dans LISEZMOI.md) ; Ton avis sur les bruitages
- Questions ouvertes : Où vit la loge ? (conseil : Une porte de plus d'abord : le profil actuel te plaît, et on remplace seulement si tout le monde passe son temps dans la loge) / Comment obtient-on les meubles ? (conseil : Une base offerte et le reste au Bazar, avec une ambiance offerte par jeu quand on y gagne son premier trophée) / Un visiteur peut-il laisser quelque chose ? (conseil : Un petit cadeau, plus tard. La blague est drôle, mais une loge bien rangée doit le rester)

### Nouveaux mini-jeux
- Branche : `claude/explo-jeux`, PR #200
- Perdre la boule : https://claude.ai/artifact/BDcPC2qKJuEBFXdBxrBtCC
- Pas un geste : https://claude.ai/artifact/XF6Go7r7oSjUP4wNhbGzwL
- Le magot : https://claude.ai/artifact/H4KhLZUE95ATBHE9MtZRCR
- Allô la tour : https://claude.ai/artifact/ExZMrASJYTZNPoQJ6PQTEC
- Vingt idées de jeux : https://claude.ai/artifact/5j3NXxKg7wvqNdxCAtPLFX
- Difficulté : moyenne pour Perdre la boule et Pas un geste, faible à moyenne pour Le magot et Allô la tour : règles et écran sont séparés, les salons existants suffisent
- Dépend de : Salons en temps réel (déjà sur le site) pour jouer à plusieurs ; Mode soirée (équipe 6) : Le magot y est déjà une épreuve ; Aucune bibliothèque ni service externe
- Tests : Parties entières jouées par script au téléphone et sur ordinateur, sans erreur, avec de vrais gestes ; 320, 390, 844x390 et 1280 px sans défilement ; mouvements réduits ; équilibre simulé (3 000 parties par taille pour Le magot, 80 par nuit pour Pas un geste, 10 par niveau pour Perdre la boule, 100 par nuit pour Allô la tour, dont le carnet a été relu sur 600 vols sans une réponse fausse). Pas encore essayé sur un…
- Reste : L'essayer sur un vrai téléphone ; Allô la tour : l'essayer à deux vraies personnes, c'est là qu'est le jeu ; Écouter les quatre musiques ; Le magot à neuf : un coffre sur trois coule, à adoucir ; Pas un geste, quatrième nuit : partir avec deux œuvres est presque toujours le bon choix
- Questions ouvertes : Quel jeu construire en premier ? (conseil : Perdre la boule : on comprend en un geste, on y joue seul comme à plusieurs, et rien ne lui ressemble sur le site) / Quelle idée prototyper ensuite ? (conseil : La cordée : grimper ensemble en sachant que chacun peut couper)

### Le mode soirée
- Branche : `claude/explo-soiree`, PR #193
- La soirée complète, avec des joueurs fictifs : https://claude.ai/artifact/Wi1fbb2ZnP1RdF8ikFxXeE
- Difficulté : forte : deux écrans neufs et un chef d'orchestre au-dessus des salons, mais les jeux et les salons existants se réutilisent
- Dépend de : rien
- Tests : 46 tests du moteur, dont cinq soirées de suite (aucune question en double, une phrase redite sur 188) et les neuf figurines, Dealer compris, chacune sur une soirée entière. Une soirée de sept minutes à huit téléphones simulés, 52 flux cassés exprès, aucun geste refusé. 13 situations de coupure sur 13 rattrapées dans de vrais navigateurs. Page regardée sur téléphone (320 et 390 px) et ordinateur, avec et sans carte…
- Reste : Essai sur une vraie télé et de vrais téléphones, sons compris ; Jouer Le magot entre amis pour régler les tics et la vitesse des promesses ; Plus de questions de quiz avant une vraie utilisation ; Retirer Le poids lourd du tirage sur une télé sans WebGL 2 ; Réessayer quand une figurine ne se charge pas sur la télé
- Questions ouvertes : On construit la soirée sur le site ? (conseil : Oui, avec ces sept épreuves : deux viennent du site (La balance, Le poids lourd), les cinq autres sont courtes et déjà jouables ici) / Quel nom pour le mode ? (conseil : La grande soirée)

### Le photomaton
- Branche : `claude/explo-photomaton`, PR #205
- Le photomaton (studio, cabine, souvenirs), ordinateur et téléphone : https://claude.ai/artifact/DrucFxNassgaYvvL7XP9vv
- Difficulté : moyenne : tout se passe dans le navigateur, rien à enregistrer pour commencer ; il reste à brancher les vrais résultats des parties et des Jungles
- Dépend de : Les objets et compagnons de la branche du Bazar ; Les résultats de partie déjà enregistrés par le site ; Les gagnants des Jungles ; Aucun service externe, aucune bibliothèque ajoutée
- Tests : Essayé dans un vrai navigateur à 390 x 844, 375 x 620, 844 x 390 et 1440 x 900, en clair, en sombre et en mouvements réduits. Safari et un vrai téléphone restent à essayer
- Reste : Un essai sur un vrai téléphone et dans Safari ; Brancher les vrais résultats des parties, si le PO valide
- Questions ouvertes : Où vivent les photos ? (conseil : Sur l'appareil d'abord : rien à stocker, et on voit si tout le monde s'en sert avant de créer un album) / La photo d'après-partie s'affiche-t-elle toute seule ? (conseil : Sur l'écran de fin des jeux à plusieurs, une seule photo, jamais deux fois la même)

### Le Bazar en grand
- Branche : `claude/explo-bazar`, PR #199
- Le Bazar à essayer : https://claude.ai/artifact/2Fu1dHsKkuuSdA6qoHy3SF
- Difficulté : moyenne : le moteur reprend celui du site ; il reste les achats en base et la fiche de chaque objet dans src/lib/bazar.ts
- Dépend de : rien
- Tests : 17 vérifications automatiques passées, aucune ratée : catalogue, chaque objet essayé, achats, évolution, secrets, mouvements réduits, 360 px, 390 px et ordinateur. Accessoires regardés sur les 11 figurines, sous tous les angles. Pas encore essayée sur un vrai téléphone
- Reste : Essai sur un vrai téléphone ; Animer les 9 compagnons actuels du site comme les nouveaux
- Questions ouvertes : Comment un compagnon grandit-il ? (conseil : Les jours passés ensemble : personne ne peut l'acheter, et on s'attache à lui) / Par quoi commencer sur le site ? (conseil : Compagnons et accessoires : ce sont les plus visibles, et le profil les montre déjà)

### Les secrets du site
- Branche : `claude/explo-secrets`, PR #195
- Les secrets à essayer (ordinateur et téléphone) : https://claude.ai/artifact/EJcTjpF4JAdNX1k8SA9aay
- Difficulté : moyenne : le moteur du bouton inutile sert déjà. Des six conseillés, trois ne demandent que l'écoute du geste, un ajoute la règle « une fois par jour » (codée), un lit les dernières parties, et la figurine qu'on attrape partage celle du profil. 0,5 Ko de plus à l'ouverture d'une page, le reste arrive au geste
- Dépend de : Compagnons en 3D de l'équipe des loges (pour leurs huit tours) ; Aucun service externe
- Tests : 35 lignes « Montrer » jouées au navigateur à 390 et 1280 px sans erreur, la plupart aussi en sombre ; une partie aussi à 360, 820, 844 couché et 1920 px. Vrais gestes vérifiés sur ordinateur et téléphone, dont tenir la figurine et tirer le rideau. 12 tests pour la règle « une fois par jour ». Le menu coupe toujours la scène. Pas encore jugés : la fluidité et le son sur un vrai téléphone
- Reste : Essai sur un vrai téléphone (fluidité, son) ; Après le choix du PO : brancher les premiers secrets, dans l'ordre de BRANCHEMENT.md
- Questions ouvertes : Les amis voient-ils combien de secrets ils ont trouvés ? (conseil : Seulement une fois le premier trouvé : le mystère reste, et on a envie de chercher la suite) / Combien en mettre d'abord ? (conseil : Six d'abord : la figurine qu'on attrape, le sous-sol, l'arrière-boutique, un deux trois soleil, la bataille de neige et les condoléances) / Les objets du Dealer s'achètent-ils un jour ? (conseil : Non pour l'instant : rien de ce qui est caché ne doit donner un avantage)

### La R&D libre
- Branche : `claude/explo-rd`, PR #213
- La série : https://claude.ai/artifact/Cnx5GAJmFp4ZqzcRxqcYmf
- Le pigeon : https://claude.ai/artifact/8crVoD1Tj7824ruwC3kYgd
- Le dernier bus : https://claude.ai/artifact/FhD5TdDJPNBndozywMeYxk
- Le biscuit : https://claude.ai/artifact/NbmM7fZvTpiJFEsEx7QmeW
- Fouilles 3026 : https://claude.ai/artifact/ABvyBp1ia9ygHP7BjnFjzf
- Les trente idées : https://claude.ai/artifact/HfwLVacbJkhZEVLN6qyNtX
- Difficulté : moyenne : les scènes existent, il reste les données partagées entre amis
- Dépend de : comptes ; présence en ligne (Le dernier bus) ; Le contrat (Le biscuit)
- Tests : Parcours complets joués dans un navigateur sans carte graphique, téléphone et ordinateur. Son jamais écouté, fluidité à sentir sur un vrai téléphone
- Reste : Écouter les sons et sentir la fluidité sur un vrai téléphone ; Pour le site : partager un épisode de La série par un lien, garder les messages du pigeon, la présence en direct dans le bus
- Questions ouvertes : Laquelle construire en premier ? (conseil : La série d'abord, Le pigeon ensuite. La place des résolutions seulement si elle peut partir avant le 1er janvier)

### Progression et économie
- Branche : `claude/explo-progression`, PR #198
- L'année en une minute : https://claude.ai/artifact/AMW6CQLjBKpbB1x5pHuMGj
- La grande commande de la semaine : https://claude.ai/artifact/AMW6CQLjBKpbB1x5pHuMGj
- La statue du groupe : https://claude.ai/artifact/AMW6CQLjBKpbB1x5pHuMGj
- Les six saisons : https://claude.ai/artifact/AMW6CQLjBKpbB1x5pHuMGj
- Trophées, titres et exploits secrets : https://claude.ai/artifact/AMW6CQLjBKpbB1x5pHuMGj
- Difficulté : moyenne : prix, tickets gardés et niveaux sont des réglages ; la grande commande et la statue demandent deux tables et un calcul chaque dimanche. Peut se faire en trois étapes séparées
- Dépend de : Les parties déjà enregistrées par le site ; Les objets du Bazar et les meubles des loges : 148 au départ, un de plus chaque vendredi pendant un an ; Aucun service externe
- Tests : 11 essais automatiques de l'économie, 300 années simulées par réglage. Maquette vérifiée dans un vrai navigateur de 320 à 1920 px, téléphone couché, clair et sombre. Les rythmes de jeu sont des hypothèses, pas vos vraies habitudes. Pas essayé sur un vrai iPhone
- Reste : Essayer sur un vrai iPhone ; Régler les rythmes de jeu avec les vraies parties enregistrées par le site
- Questions ouvertes : Les défis des jours ratés attendent-ils ? (conseil : Oui, trois au plus : celui qui vient une fois par semaine n'est plus largué) / Une grande commande à remplir ensemble chaque semaine ? (conseil : Oui : c'est elle qui aide le plus ceux qui jouent peu (21 objets par an au lieu de 13)) / À quel rythme arrivent les nouveaux objets ? (conseil : Un chaque vendredi : le Bazar ne se vide plus de toute façon, mais cela donne un rendez-vous) / Le groupe construit-il des statues ? (conseil : Oui : cela fait un but commun, et ce que chacun verse est toujours facultatif)

### Tous les écrans au peigne fin
- Branche : `claude/explo-ux`, PR #211
- Une seule fin de partie, et « Autre jeu » sans quitter le groupe : https://claude.ai/artifact/F6mgPzmmLVoWeNpqrrM3U9#fin
- Un seul salon : https://claude.ai/artifact/F6mgPzmmLVoWeNpqrrM3U9#salon
- Sans compte, une vraie invitation : https://claude.ai/artifact/F6mgPzmmLVoWeNpqrrM3U9#sans-compte
- Difficulté : Corrections : prêtes à fusionner. Sans compte : faible, quatre pages. Fin de partie commune : moyenne, dix jeux à passer un par un. Salon commun : moyenne, sept jeux
- Dépend de : fusionner la PR 202 avant la 197
- Tests : 36 nouveaux tests navigateur. Les huit pull requests de corrections réunies (les miennes et 201 à 204) : types, lint, 81 fichiers de tests unitaires et toute la suite navigateur réussis (cinq tests ont échoué quand la machine faisait tourner deux lots à la fois, et passent rejoués seuls). La page de propositions est vérifiée à 320, 390, 1366 et 1440 px, claire et sombre. Les quatre pull requests de corrections (197,…
- Reste : Vérification sur Safari avant une mise en production
- Questions ouvertes : La même fin de partie dans les dix jeux, avec « Autre jeu » pour garder le groupe ? (conseil : Oui, en commençant par les jeux en solo) / Des figurines dans le décor à la place des listes de joueurs dans les salons ? (conseil : Oui : on voit tout de suite qui est là) / De vraies pages d'invitation à la place de « Connecte-toi pour continuer » ? (conseil : Oui, en premier : c'est le plus rapide et c'est ce que voit un nouvel ami) / Reprendre aussi les records de l'appareil quand on se connecte à un compte qui existe déjà ? (conseil : Seulement à l'inscription : sur un téléphone prêté, le score d'un autre irait sur ton compte) / Le rouge des boutons du Poids lourd et du Bal, un peu plus foncé pour mieux lire ? (conseil : Oui : la différence se voit à peine et le texte se lit mieux)

## L'ordre conseillé
1. Les corrections : Écrans et technique d'abord : tout le reste s'appuie dessus.
2. Les pages d'invitation, puis la fin de partie : Quatre pages d'abord, puis les dix jeux un par un.
3. Le Bazar et les réglages de progression : Des objets à acheter avant que les premiers aient tout.
4. Perdre la boule : Seul d'abord, puis à plusieurs.
5. Les photos souvenirs : Sur l'écran de fin des jeux à plusieurs. Le studio complet ensuite.
6. Six secrets : Petits, rapides, et ils réveillent tout le site.
7. Le journal : Une fois que les parties sont bien enregistrées partout.
8. Allô la tour et Le magot : Les deux jeux les plus simples à jouer à distance.
9. Le pigeon et la série : Pour faire rire entre deux soirées de jeu.
10. Les loges : Quand le Bazar a de quoi les meubler.
11. La grande soirée : Le plus gros morceau, à préparer pour une vraie soirée ensemble.

## Ce qui manque à tous
- Aucun essai sur un vrai téléphone, une vraie télé, ni entre vraies personnes. Les rendus ont été vérifiés dans un navigateur sans carte graphique : la fluidité reste à sentir.
- Aucun son n'a été écouté.
- Les données des prototypes sont inventées.

## Reprendre un chantier validé
1. Écrire la tâche dans `docs/taches/` et la décision du PO dans `docs/decisions/validees/`.
2. Partir de `main`, reprendre le code de la branche d'exploration par morceaux (règles d'abord, écran ensuite).
3. Un nouveau jeu : son jour d'arrivée dans `ARRIVEES` (`src/components/jeux/cartes.ts`), sa fiche, son affiche, sa musique.
4. Jamais de prénom, jamais de service externe, 390 px d'abord, mouvements réduits.
