# Un univers pour le Nain et la Tierlist (maquettes du 22/12/2026)

Demande du PO : « la cérémonie c'est un chantier pour après pour le reste je veux bien que tu travaille dessus de manière parralèliser pour que je puisse voir ». Ici : Le nain et les 5 questions, et la Tierlist. **Maquettes seulement : rien sur le site avant son accord.** Les règles des deux jeux ne changent pas.

| Jeu | Univers | Maquette jouable |
|---|---|---|
| Le nain et les 5 questions | La mine | https://claude.ai/artifact/2TNjfwM7Mkx86z7gTEJzsg |
| Tierlist | La salle de classe | https://claude.ai/artifact/R5yGbLhi1y275Ap3f6iGgU |

## La mine du Nain
- Deux wagonnets sur une passerelle, le Nain et son détonateur entre les deux. La question est sur un panneau de bois, les quatre réponses sont des dalles de pierre.
- Le temps est une mèche qui brûle autour du panneau, avec les secondes en chiffres.
- Répondre : un coup de pioche dans la dalle. À la fin, la bonne dalle explose en cristaux. Les points sont des gemmes qui volent dans le wagonnet, une erreur est un caillou.
- Après chaque question, la passerelle s'effondre et tout le monde tombe d'un étage. Chaque étage a sa pierre et sa couleur ; la cinquième, qui compte double, est en or. La fin se passe dans la salle au trésor.
- Règles du site : 5 questions, 15 secondes, de 1 000 à 500 points, la dernière compte double. L'adversaire est joué par l'ordinateur.

## La Tierlist en salle de classe
- L'ardoise validée le 17/12 devient le tableau noir de la classe : cadre en bois, craie qui s'écrit, éponge sur le rebord.
- Les membres sont assis de dos à leurs pupitres. Celui qu'on classe se lève, puis se retourne et réagit à sa note ; elle reste collée derrière sa chaise.
- Le Contrôleur fait le maître : il montre la ligne avec sa baguette et commente en une phrase courte.
- « Annuler » passe l'éponge. « À l'aveugle » devient un contrôle surprise, lumière baissée, sans retour.
- « Comparer » : on tape un élève, le tableau affiche son classement, avec ta note en pastille là où vous n'êtes pas d'accord.
- « Partager » : la photo de classe. Tout le monde se retourne vers l'appareil, avec ton tableau derrière.
- Deux sujets dans la maquette, un avec les membres et un avec des mots, pour montrer que le décor marche avec n'importe quoi. Les classements des autres sont inventés.

## À confirmer par le PO
1. Les deux univers.
2. Le Contrôleur en maître de la Tierlist (aujourd'hui, l'hôte change selon la tierlist).
3. La photo de classe à la place de l'image à partager actuelle.

## Comment c'est fait
- `commun/` : `moteur.js` (3D sans bibliothèque, repris des Neuf vies ; la caméra décalée fait tomber les vrais boutons de la page pile sur les objets 3D), `ui.js` (horloge, sons fabriqués, feuilles), `ui.css`, `visages.mjs`.
- `mine/`, `classe/` : la page, la scène (`scene.js`) et la partie (`jeu.js`).
- Assembler : `node docs/design/univers/construire.mjs [dossier]`, puis ouvrir `<dossier>/mine/index.html` et `<dossier>/classe/index.html`. Avec `?test`, le temps n'avance que par `__mine.avance(ms)` ou `__classe.avance(ms)`.
- Les visages viennent de la PR 124 (expressions, pas encore fusionnée), sans aucune expression à langue tirée.
- Polices : Grenze Gotisch (`mine/polices/`) et Playwrite France Moderne (`classe/polices/`), licence SIL Open Font 1.1, servies par nous.

## Vérifié
390 × 664, 390 × 844, 360 × 600, 1280 × 720 et 1440 × 900 : rien ne déborde, on ne fait jamais défiler. Tierlist : taper, glisser, reprendre une carte, annuler, passer, corriger après la fin, comparer, aveugle, clavier. Mouvements réduits : essayé sur la classe.
**Pas vérifié** : la fluidité et le son sur un vrai téléphone (pas de carte graphique ni de haut-parleur dans le cloud). La classe est la plus lourde des deux : jusqu'à 660 000 triangles avec les neuf élèves et leurs têtes au tableau. L'image s'allège seule si l'appareil peine ; à la construction, il faudra des modèles allégés pour les élèves de dos.
