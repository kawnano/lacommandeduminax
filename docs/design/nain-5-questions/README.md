# Le nain et les 5 questions

Quiz en duel, un contre un, à distance. Cinq questions de culture générale, quatre choix, 15 secondes au plus par question. Le nain (figurine 3D, mégaphone à la main) anime : il pose les questions, réagit aux réponses et chambre le perdant.

Idée du PO, le 18/12 : « que des questions de culture générale pour le moment », nom « Le nain et les 5 questions ». Feu vert pour une **maquette seulement**, rien sur le site avant sa validation.

Maquette jouable : `maquette/index.html` (servir le dossier, par exemple `python3 -m http.server`). L'adversaire y est simulé.

## Les règles
- **Défier quelqu'un** : l'accueil montre qui est en ligne maintenant (têtes des figurines, point vert). On en choisit un, « Défier le Chat » : il reçoit l'invitation sur le site, accepte, et le duel part tout seul. Pour quelqu'un qui n'est pas en ligne : « Copier le lien », à envoyer sur Discord ; il arrive directement dans le duel. Sur le site, ce serait les salons temps réel de La balance. La figurine du joueur est celle de son compte.
- **Une question à la fois**, la même pour les deux, en même temps. Le choix de l'autre reste caché ; on voit seulement qu'il a répondu (coche sur sa tête).
- **La question se ferme** quand les deux ont répondu, ou au bout de 15 s. Puis la bonne réponse s'allume, avec la tête de chacun sur son choix.
- **Points** : bonne réponse = de 1 000 (tout de suite) à 500 (à la dernière seconde), en ligne droite. Mauvaise réponse ou pas de réponse = 0. **La dernière question compte double** (pour garder du suspense jusqu'au bout).
- **Fin** : Gagné, Perdu ou Égalité ; score, bonnes réponses et temps moyen des bonnes réponses de chacun ; tampon « Vainqueur ». Action principale : « Revanche ».

## Le nain
- Répliques courtes à chaque moment : début, arrivée de l'adversaire, chaque question, en attente de l'autre, l'autre a répondu avant toi, temps écoulé, révélation (selon qui a juste et qui était le plus rapide), fin. Liste dans `LIGNES`, en tête du script.
- Mouvements : il respire au repos, sautille quand il parle, fait un tour complet sur lui-même (les 24 vues du tour de la figurine) quand tu as juste et que tu es le plus rapide, ou quand tu gagnes, et secoue la tête quand tu te trompes ou perds. Rien de tout ça en mode « mouvements réduits ».
- Images : `img/nain.webp` (figurine entière, découpée dans `docs/design/comptoir/images/nain.webp`) et `img/nain-tour.webp` (les 24 vues de `tour-nain.webp`, même cadrage).

## Questions
45 questions de culture générale dans `QUESTIONS` (question, bonne réponse, trois mauvaises). Cinq tirées au hasard à chaque partie, choix mélangés.

## Écrans
- Accueil et salon, partie, fin. Toujours sans défilement : vérifié à 390 x 664, 360 x 600, 1280 x 720 et 1440 x 900, en clair et en sombre.
- Téléphone : les deux joueurs en haut (toi à gauche en jaune, l'adversaire à droite), le nain debout sur la carte de la question, les quatre choix en colonne.
- Ordinateur : les joueurs de chaque côté, la question et les choix (2 x 2) au centre. Touches 1 à 4 ou A à D.
- Bouton Réglages en haut à droite (effets sonores ; apparence), comme sur le site. Le duel continue pendant les réglages.

## Son
Effets seulement, en Web Audio, aucun fichier (pas de musique : le PO a trouvé la boucle de basse « horrible », 18/12) : cloche à chaque question, tic dans les 4 dernières secondes, son quand l'adversaire répond, juste ou faux à la révélation, victoire ou défaite. Sur le site, il faudrait passer par `jouerEffet` (`src/components/son/effets.ts`) et l'ambiance « jeu ».

## Réglages à confirmer avec le PO
En tête du script (`const R`) : temps par question, nombre de questions, points maximum et minimum, dernière question double, justesse et vitesse de l'adversaire simulé.

## Retours du PO
- 18/12, 15 h 51 : 30 secondes, c'est trop long (passé à 15) ; la musique est horrible (retirée) ; il faut pouvoir provoquer quelqu'un en duel (ajouté : en ligne maintenant, ou par lien). Le mot « pote » est refusé dans l'interface.
- 18/12, 16 h : « est-ce qu'on utiliserait juste pas le système déjà créé des salons ? », puis « pas besoin de changer la maquette, go le faire, je te fais confiance ».

## Sur le site (construit le 18/12)
Construit sur les salons de La balance (voir `docs/taches/T-nain-5-questions.md`). Ce qui change par rapport à la maquette :
- Défier : l'accueil du jeu (`/jouer/nain`) montre les membres en ligne depuis moins d'une minute ; « Défier X » ouvre un salon avec X invité. X voit un bandeau « X te défie au nain » en haut de n'importe quelle page du site (Jouer ou Plus tard). Le lien du salon marche aussi pour les visiteurs sans compte (pseudo et figurine).
- Le salon avant le duel : code, Inviter, les deux places, réglages de l'hôte (temps 10, 15 ou 20 s ; dernière question double ou normale), « Lancer la partie ». Revanche depuis la fin.
- Rien à lire pendant le compte à rebours : l'énoncé et les choix arrivent à l'ouverture de la question, les deux joueurs en même temps.
- Les questions viennent de la réserve commune aux deux quiz : 770, en 12 thèmes (`src/server/salons/questions/`, 30/12). La difficulté monte de la première à la dernière.
- Musique : la partition « nain » (taverne) du fil son, validée sur la planche d'écoute.
