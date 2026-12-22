# Un univers pour le Nain et la Tierlist (maquettes du 22/12/2026)

Demande du PO : « la cérémonie c'est un chantier pour après pour le reste je veux bien que tu travaille dessus de manière parralèliser pour que je puisse voir ». Ici : Le nain et les 5 questions, et la Tierlist. **Maquettes seulement : rien sur le site avant son accord.** Les règles des deux jeux ne changent pas.

| Jeu | Univers | Maquette jouable |
|---|---|---|
| Le nain et les 5 questions | La mine | https://claude.ai/artifact/2TNjfwM7Mkx86z7gTEJzsg |
| Tierlist | L'ardoise et la craie | https://claude.ai/artifact/R5yGbLhi1y275Ap3f6iGgU |

**Deuxième version, sobre.** Le PO a trouvé la première trop chargée : « habillé mais resté simple, pas trop chargé et surtout visuellement clair » (`docs/decisions/validees/2026-12-22-univers-sobres.md`). Un thème, peu d'objets, un fond calme ; la question ou le classement se lit d'abord.

## La mine du Nain
- Un fond uni par question, deux wagonnets sur un rail, le Nain entre les deux. La question est écrite en grand sur le fond.
- Le temps est une mèche droite qui brûle jusqu'au bâton de dynamite, avec les secondes à côté.
- Répondre : un coup de pioche dans la dalle. À la fin, la bonne dalle se retourne en gemme, les autres s'éteignent. Les points vont dans le wagonnet, une erreur est un caillou.
- Entre deux questions, le rail descend d'un étage : la couleur du fond change. La cinquième, qui compte double, est dorée.
- Règles du site : 5 questions, 15 secondes, de 1 000 à 500 points, la dernière compte double. L'adversaire est joué par l'ordinateur.

## La Tierlist à la craie
- L'ardoise validée le 17/12 prend tout l'écran : cinq lignes à la craie, la carte à classer en grand, une tablette en bois en bas.
- La tablette porte les cartes à venir (cachées « À l'aveugle ») et le Contrôleur, qui commente en une phrase courte.
- La tête qu'on pose réagit à sa note, directement sur le tableau. « Annuler » passe l'éponge.
- « Comparer » : les neuf têtes sur la tablette ; on en tape une, le tableau affiche son classement, avec ta note en pastille là où vous n'êtes pas d'accord.
- « Partager » : l'image du tableau seul, avec le sujet en titre.
- Deux sujets dans la maquette, un avec les membres et un avec des mots. Les classements des autres sont inventés.

## À confirmer par le PO
1. Les deux maquettes allégées.
2. Le Contrôleur comme hôte de la Tierlist (aujourd'hui, l'hôte change selon la tierlist).

## Comment c'est fait
- `commun/` : `moteur.js` (3D sans bibliothèque, repris des Neuf vies ; la caméra décalée fait tomber les vrais boutons de la page pile sur les objets 3D), `ui.js` (horloge, sons fabriqués, feuilles), `ui.css`, `visages.mjs`.
- `mine/`, `classe/` : la page, la scène (`scene.js`) et la partie (`jeu.js`).
- Assembler : `node docs/design/univers/construire.mjs [dossier]`, puis ouvrir `<dossier>/mine/index.html` et `<dossier>/classe/index.html`. Avec `?test`, le temps n'avance que par `__mine.avance(ms)` ou `__classe.avance(ms)`.
- Les visages viennent de la PR 124 (expressions, pas encore fusionnée), sans aucune expression à langue tirée.
- Polices : Grenze Gotisch (`mine/polices/`) et Playwrite France Moderne (`classe/polices/`), licence SIL Open Font 1.1, servies par nous.

## Vérifié
390 × 664, 390 × 844, 360 × 600, 1280 × 720 et 1440 × 900 : rien ne déborde, on ne fait jamais défiler. Tierlist : taper, glisser, reprendre une carte, annuler, passer, corriger après la fin, comparer, aveugle, clavier. Mouvements réduits : essayé sur les deux.
**Pas vérifié** : la fluidité et le son sur un vrai téléphone (pas de carte graphique ni de haut-parleur dans le cloud). La Tierlist dessine environ 340 000 triangles, 620 000 quand on compare (les neuf têtes deux fois) ; l'image s'allège seule si l'appareil peine, et il faudra des têtes allégées à la construction.
