# Tous les écrans : trois propositions

Exploration du 23/12 (équipe 4). Rien ici n'est branché sur le site : le PO valide d'abord.

Page à manipuler : https://claude.ai/artifact/F6mgPzmmLVoWeNpqrrM3U9 (privée). En local, ouvrir `page/index.html`.

| Proposition | Ce qui change | À intégrer dans | Taille |
|---|---|---|---|
| Fin de partie | Titre, score, classement, « Rejouer » à gauche : pareil dans dix jeux, chacun dans son décor. « Autre jeu » emmène tout le groupe au salon suivant (un changement côté serveur) | l'écran de fin de chaque jeu, un par un | moyenne |
| Salon | Les figurines arrivent dans le décor ; le code entier se touche ; le bouton dit ce qui manque | le salon des sept jeux à plusieurs, après les PR 197 et 202 | moyenne |
| Sans compte | Profil, Bazar, contrat, palmarès : on touche quelque chose avant de s'inscrire | les quatre pages qui affichent « Connecte-toi pour continuer » | faible |

Quatrième onglet : 25 écrans avant et après les corrections des PR 197, 206, 207 et 208.

## Fichiers
- `page/donnees.js` : jeux, couleurs, scores fictifs, comparaisons.
- `page/ecrans.js` et `ecrans.css` : les trois propositions, en requêtes de conteneur (téléphone, couché, ordinateur).
- `page/page.js` et `page.css` : la page autour.
- `page/img/`, `page/polices/` : copies des images et polices du site.
- `outils/` : données fictives et photos automatiques de chaque écran.

Aucune bibliothèque, aucun service, aucune donnée réelle. « Mouvements réduits » coupe les animations.
