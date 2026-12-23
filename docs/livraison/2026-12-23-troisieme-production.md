# Dossier de livraison · Troisième mise en production

*Agent mise-en-ligne. Préparé le 23/12/2026 à 23 h (heure de Paris). Statut : **prêt**. Le PO lance lui-même depuis son Mac, avec la Tour de contrôle.*

## En bref
Tout ce qui a été construit depuis le 18/12 part en ligne : huit nouveaux jeux, le Bazar, l'atelier de la figurine, un nouveau profil et de nombreuses corrections. Les comptes, les réponses et les scores déjà en production restent.

**Dans la Tour de contrôle, la version s'appelle « Version 225 »**, avec le code `11dffa50` et le titre « La démo en pause : test allégé, et Le poids lourd s'arrête aussi en partant ». Le titre ne parle que de la dernière correction ; la liste « Ce qui partira » montre tout le reste. La dernière mise en production connue de ce dossier est la Version 55 (`984ffc71`, le 18/12).

## Le lien à essayer avant
https://preprod.lacommandeduminax.com, sur ton téléphone. C'est exactement ce que recevra la production.

## Ce qui change pour les joueurs
- **Huit nouveaux jeux** : Le nain et les 5 questions, Dernier étage, La lucarne, Plus ou moins, Le poids lourd, Le bal masqué, Les neuf vies, La tour du Roi gobelin.
- **Les jeux d'avant, refaits** : La course du rat en 3D avec les égouts, La balance au poste de police, La file au grand huit, la Tierlist en volume avec ses statistiques. Chaque jeu a son affiche, sa démo et sa fiche « Comment jouer ».
- **Jouer ensemble** : voir qui est en ligne, rejoindre une partie d'amis depuis l'accueil, reconnaître chaque joueur à sa couleur.
- **Progresser** : trois défis par jour, de l'XP, des niveaux et des Minax à dépenser au Bazar (compagnons et auras).
- **Sa figurine et son profil** : créer sa figurine dans l'atelier, nouvelles tenues, visages qui bougent, statistiques et souvenirs.
- **The Jungles** : même parcours, nouvel habillage de théâtre. Les questions n'ont pas changé.
- **Le reste** : décor de Noël, bouton inutile, réglages pendant une partie, site adapté aux grands écrans.
- **Les corrections du 23/12** : un record fait sans compte est gardé à l'inscription, une Tierlist commencée se reprend, les salons se reconnectent mieux, les pages et les jeux sont plus légers.

## À essayer sur ton téléphone, en préproduction (10 minutes)
1. **Accueil** : la bulle ne touche pas la figurine, le carrousel tourne sans à-coups.
2. **Un salon avec un ami** (Le nain ou La lucarne) : créer, inviter, jouer. Verrouille l'écran quelques secondes, puis reviens : la partie reprend.
3. **Créer un salon, puis revenir en arrière** : le bouton marche encore.
4. **Un jeu en 3D** (Les neuf vies ou Le poids lourd) : fluide, et le téléphone ne chauffe pas trop.
5. **Tierlist** : commence, quitte, reviens. Elle propose de reprendre.
6. **Un record sans compte** : joue déconnecté, puis crée un compte. Le record y est.
7. **Bazar et atelier** : achète ou porte un compagnon, change ta figurine, retrouve-la sur ton profil.
8. **The Jungles** : réponds à une question, reviens, la réponse est gardée.
9. **Le son** : musiques et bruitages te plaisent, « Son » les coupe.

## Ce qui a été vérifié
| Point | État |
|---|---|
| Vérifications automatiques sur la Version 225 | **vert** |
| Safari (iPhone) : 225 tests sur cette version (le même nombre par hasard) | **vert**, sans relance |
| Préproduction : 12 pages au format téléphone | **vert** |
| Mise à jour rejouée sur une copie locale de la version du 18/12, avec 27 comptes fictifs | **vert** : rien de perdu, les comptes restent connectés |
| Retour à la version du 18/12 après cette mise à jour, sur la même copie | **vert** : 27 parcours réussis |
| Essai sur un vrai téléphone | **à faire par toi**, c'est la liste ci-dessus |

## Les changements de la base
Seize migrations, de 0018 à 0033, appliquées toutes seules au lancement. Aucune table et aucune colonne n'est supprimée.
- **Nouvelles tables** : parties jouées et temps passé, figurines de l'atelier, progression et gains, scores des nouveaux jeux, cartes de Plus ou moins, tierlists importées, tour du Roi gobelin.
- **Nouvelles informations sur les comptes** : « Visible en ligne » (oui au départ, chacun peut le couper) et la dernière connexion, remplie à partir des connexions déjà connues.
- Le contenu des Jungles 2026 est identique à celui du 18/12.

## Risques
- **Parties en cours** : les salons ouverts sont perdus au moment du lancement. Lance quand personne ne joue.
- **Beaucoup de nouveautés d'un coup** : 170 versions d'écart. Les vrais téléphones n'ont pas été testés, surtout la 3D sur un modèle ancien.
- **Musiques** : Le bal masqué et Plus ou moins n'en ont pas encore ; celle du Poids lourd attend ton avis. Elles viendront ou changeront plus tard.
- **Films, séries et YouTube** : sans la clé TMDB en production, Plus ou moins et la recherche ont moins de films et de séries. Sans la clé YouTube, pas de recherche de vidéos. Les clés se posent quand tu veux (partie D de `deploy/MISE-EN-PRODUCTION.md`).
- **Tout le monde repart de zéro** en XP et en Minax : ceux gagnés en préproduction n'y sont pas.

## Le lancement
1. Ouvre la Tour de contrôle et clique sur « Mettre en ligne la version 225 ».
2. Vérifie le numéro **225** et le code `11dffa50`. Si c'est autre chose, annule et demande à Claude.
3. Tape ta phrase secrète. Au bout d'une à deux minutes : « C'est en ligne ».
4. Dis à Claude « c'est en ligne », avec les lignes « attention » s'il y en a.

Jusque-là, Claude ne fusionne rien dans `main`, pour que la version ne change pas.

## Revenir en arrière
Dans la Tour de contrôle, « Historique », puis « Remettre en ligne » sur la version qui était en ligne juste avant. Le serveur la garde. Les données restent. Demande d'abord à Claude.
En dernier recours : la sauvegarde de la nuit (`deploy/RESTAURER.md`).

## Après le lancement
- **Toi** : envoie le fichier des anciennes tierlists depuis ta page Admin, « Anciennes tierlists » (`docs/decisions/validees/2026-12-22-anciennes-tierlists.md`).
- **Claude** : vérifie la production, note le résultat en bas de ce dossier, puis fusionne la PR qui le contient.
