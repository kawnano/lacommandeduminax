# Le bal masqué · un mot secret, un intrus (maquette)

Demandé par le PO le 22/12 : « j'imagine un jeu d'undercover, tu peux me proposer un truc dans ce genre ? ». Maquette jouable seulement : rien n'est sur le site avant son feu vert. Son univers est une salle de bal, la nuit ; toutes les figurines portent un masque.

- Maquette en ligne (privée) : https://claude.ai/artifact/RNx2H1JEhxwnCVprJHZZga
- En local : `python3 construire-modeles.py` (produit `maquette/modeles.js`), puis ouvrir `maquette/index.html`. `?test` arrête la boucle et expose `window.__bal` ; `essai.html` dessine la salle ou un masque de près.

## La partie
Version classique, demandée par le PO le 22/12 (`docs/decisions/validees/2026-12-22-bal-masque-classique.md`).
- De 4 à 9 joueurs. Dans la maquette, l'ordinateur joue les autres.
- **Le carton** : les invités ont tous le même mot. Un seul intrus, à tout nombre de joueurs.
- **Le mot de l'intrus** (réglage) : « Proche », il a un mot voisin et ne sait pas qu'il est l'intrus ; « Rien », il n'a pas de mot et le sait ; « Parfois rien » (par défaut), une partie sur trois sans mot. Sans mot, il ne parle jamais en premier.
- **Deux tours d'indices** : chacun son tour s'avance et dit un mot. Refusé : son propre mot, un mot déjà dit, une phrase.
- **Un seul vote** : tout le monde vote en même temps, la salle s'éteint, le projecteur cherche, un masque tombe. À égalité, on revote entre les ex æquo ; encore à égalité, l'intrus s'en sort.
- **Fin** : l'intrus démasqué, les invités gagnent. Sinon, c'est lui.

Retirés à sa demande : la valse où l'on chuchotait un mot, le carton blanc en plus de l'intrus, les éliminations tour après tour, la dernière chance de l'intrus.

## Équilibre
`node simuler.mjs` : 4 000 parties entre ordinateurs par taille de groupe. L'intrus avec un mot proche est démasqué environ 6 fois sur 10 à quatre, 1 sur 2 à sept, 4 sur 10 à neuf ; sans mot, entre 6 et 7 fois sur 10. L'ordinateur ne remplace pas de vrais amis : ces chiffres servent à vérifier que chaque camp peut gagner.

## Les mots
`maquette/mots.js` : 22 paires, avec les indices de l'ordinateur. Chaque paire sert dans les deux sens.

## Choix de Claude, à confirmer par le PO
La salle de bal, le sens de « 2 rounds » (deux tours d'indices puis un vote), « Parfois rien » par défaut, le deuxième vote en cas d'égalité, les indices écrits dans l'appli plutôt que dits à l'oral.

## Pour le site, après le feu vert
- La partie passe par les salons (`src/server/salons/`) : `regles.js` n'utilise pas le navigateur et peut tourner sur le serveur, qui n'envoie à chacun que son mot. Minuteurs réglables, comme La balance.
- Beaucoup plus de paires, et des paires écrites par les membres, comme les cartes perso de La balance.
- À ranger dans la boîte à modèles (`docs/design/modeles/LISEZMOI.md`) : les masques (`masques.js`, moulés sur le visage de chaque figurine par le code) et la salle de bal (`scene.js`).
- Une figurine nouvelle demande une ligne dans `VISAGES` (`masques.js`). Les figurines de l'atelier n'ont pas encore de masque.
- La musique (une valse, `son.js`) passe par la planche d'écoute du PO avant le site.
- À vérifier sur un vrai téléphone : la fluidité. La maquette s'allège seule (finesse, puis reflets) si l'appareil peine.
