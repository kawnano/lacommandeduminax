# Le bal masqué · un mot secret, un intrus (maquette)

Demandé par le PO le 22/12 : « j'imagine un jeu d'undercover, tu peux me proposer un truc dans ce genre ? ». Maquette jouable seulement : rien n'est sur le site avant son feu vert. Son univers est une salle de bal, la nuit ; toutes les figurines portent un masque.

- Maquette en ligne (privée) : https://claude.ai/artifact/RNx2H1JEhxwnCVprJHZZga
- En local : `python3 construire-modeles.py` (produit `maquette/modeles.js`), puis ouvrir `maquette/index.html`. `?test` arrête la boucle et expose `window.__bal` ; `essai.html` dessine la salle ou un masque de près.

## La partie
- De 4 à 9 joueurs. Dans la maquette, l'ordinateur joue les autres.
- **Le carton** : les invités ont tous le même mot. L'intrus a un mot proche et ne sait pas qu'il est l'intrus. À partir de huit joueurs, ils sont deux. Le carton blanc (réglable) n'a pas de mot, et le sait ; il ne parle jamais en premier.
- **Les indices** : chacun son tour s'avance et dit un mot. Refusé : son propre mot, un mot déjà dit, une phrase.
- **La valse** (réglable) : on danse avec quelqu'un et on lui chuchote un mot que lui seul entend. C'est ce que ce jeu a de neuf : chacun sait quelque chose que les autres ignorent, et peut mentir dessus pendant la discussion. À nombre impair, un trio se passe le mot en rond.
- **Le vote** : tout le monde vote en même temps, la salle s'éteint, le projecteur cherche, un masque tombe. À égalité, le projecteur choisit parmi les ex æquo.
- **La dernière chance** : un intrus ou un carton blanc démasqué gagne quand même s'il trouve le mot des invités.
- **Fin** : les invités gagnent quand tous les intrus sont démasqués ; les intrus gagnent quand ils sont aussi nombreux que les invités. Démasqué, on voit le rôle de tout le monde et la partie accélère.

## Équilibre
`node simuler.mjs` : 1 000 parties entre ordinateurs par taille de groupe. À sept, les invités gagnent environ 6 fois sur 10, un démasqué vole la victoire 1 fois sur 4, les intrus tiennent jusqu'au bout 1 fois sur 10, en 3 tours. À huit ou neuf, avec deux intrus, c'est à peu près un tiers chacun, en 4 tours. L'ordinateur ne remplace pas de vrais amis : ces chiffres servent à vérifier que chaque camp peut gagner.

## Les mots
`maquette/mots.js` : 22 paires, avec les indices de l'ordinateur. Chaque paire sert dans les deux sens.

## Choix de Claude, à confirmer par le PO
La salle de bal, la valse, la dernière chance donnée aussi à l'intrus (dans le jeu d'origine, seulement à celui qui n'a pas de mot), les indices écrits dans l'appli plutôt que dits à l'oral.

## Pour le site, après le feu vert
- La partie passe par les salons (`src/server/salons/`) : `regles.js` n'utilise pas le navigateur et peut tourner sur le serveur, qui n'envoie à chacun que son mot et ses chuchotements. Minuteurs réglables, comme La balance.
- Beaucoup plus de paires, et des paires écrites par les membres, comme les cartes perso de La balance.
- À ranger dans la boîte à modèles (`docs/design/modeles/LISEZMOI.md`) : les masques (`masques.js`, moulés sur le visage de chaque figurine par le code) et la salle de bal (`scene.js`).
- Une figurine nouvelle demande une ligne dans `VISAGES` (`masques.js`). Les figurines de l'atelier n'ont pas encore de masque.
- La musique (une valse, `son.js`) passe par la planche d'écoute du PO avant le site.
- À vérifier sur un vrai téléphone : la fluidité. La maquette s'allège seule (finesse, puis reflets) si l'appareil peine.
