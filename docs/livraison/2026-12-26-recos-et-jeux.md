# Dossier de livraison · Recos, les jeux rangés et le Nouvel An (Version 233)

*Agent mise-en-ligne. Préparé le 26/12/2026. Statut : **en ligne**, annoncé par le PO le 30/12, voir la vérification en bas.*

## En bref
La production était à la **Version 225** (`11dffa50`), lancée par le PO le 24/12. La **Version 233** (`1bf52b55`) apporte Recos et la page Jeux rangée, que le PO a validés le 26/12, et le décor du Nouvel An. Les comptes, les scores et les réponses restent.

## Le lien à essayer avant
https://preprod.lacommandeduminax.com, sur ton téléphone. C'est exactement ce que recevra la production.

## Ce qui change pour les joueurs
- **Recos** (nouvelle page, avec un compte) : conseiller un film, une série, un son, une playlist, un livre, un jeu, un resto ou un bon plan ; réagir, répondre, lancer une tomate ; garder dans Ma liste ; montrer ce qu'on regarde en ce moment.
- **Regarder et Écouter** : ouvrent Stremio (l'appli ou le navigateur), Spotify, YouTube Music ou Apple Music. Le choix se change dans Ma liste, « Mes applis ».
- **Importer une playlist** dans son YouTube Music, en un bouton.
- **Jeux** : rangements par famille, favoris, derniers joués.
- **Rejoindre avec un code** : quatre cases à remplir, la partie s'ouvre à la dernière lettre.
- **Nouvel An** : du 27 décembre au 2 janvier, étoiles, confettis, feux d'artifice, serpentins, champagne et « 2027 » en ballons. Se coupe dans les réglages, « Décor de saison ».
- **« Tes données »** : nouvelle page publique, demandée par Google pour l'import.

## Pas encore validé par le PO
1. **Le nouveau bouton « Rejoindre »**, refait le 26/12 à sa demande.
2. **La page « Tes données »** : elle promet d'effacer les données de quelqu'un « sous sept jours » s'il le demande, à l'adresse de contact. C'est le PO qui répond.
3. **L'écran de Google pendant un import** : il montre l'adresse Gmail du PO à l'ami qui importe. Pour l'éviter, il faut un compte Google réservé au site.
4. **Le décor du Nouvel An enrichi** : le PO a vu la maquette, pas encore le résultat sur le site (https://preprod.lacommandeduminax.com/?periode=nouvel-an).

## Ce qui a été vérifié
| Point | État |
|---|---|
| Vérifications automatiques sur la version proposée | **vert** : lint, types, tests unitaires, tous les tests navigateur |
| Safari (iPhone) sur la version proposée | **vert** : 235 tests. Deux trop lents au premier essai (Tierlist, Le nain), réussis au second ; ils passaient du premier coup sur la 232, dont le site est identique |
| Mise à jour de la base (migrations 0034 et 0035), depuis la 225, rejouée en local avec 39 comptes fictifs | **vert** : aucune donnée d'avant changée |
| Retour à la 225 après cette mise à jour, sur la même base | **vert** : 44 tests réussis |
| Préproduction au format téléphone, avec un compte : 11 pages, dont Recos, Jeux et « Tes données » | **vert**, aucune erreur |
| Import d'une vraie playlist YouTube Music, en préproduction | **vert** le 24/12 ; pas refait avec Google depuis la correction de l'affichage du suivi |
| Ligne à coller pour les clés | essayée sur un faux serveur ; elle s'arrête sans rien changer s'il manque une clé |
| Vraie appli Stremio, vrai téléphone | **pas essayé** |

## Les changements de la base
Deux migrations, 0034 et 0035, appliquées toutes seules. Elles ajoutent sept tables vides (six pour Recos, une pour les jeux favoris) et une colonne vide sur les œuvres. Rien n'est supprimé. Le contenu des Jungles ne change pas.

## Risques
- **Parties en cours** : les salons ouverts sont perdus au lancement, et une seconde fois quand on colle la ligne des clés. À faire quand personne ne joue.
- **Import YouTube Music** : 100 personnes au plus, et environ 190 titres par jour pour tout le monde. Google affiche un avertissement avant la première connexion.
- **Les recos de la préproduction ne suivent pas** : les deux sites ont chacun leur base. Recos commence vide.

## Le lancement
1. Dans la Tour de contrôle, vérifie : « En ligne » montre la Version 225 (`11dffa50`), « Préproduction » la Version 233 (`1bf52b55`), et la liste « Ce qui partira » compte 8 lignes. Si tu vois autre chose, ne lance pas et demande à Claude.
2. Clique sur « Mettre en ligne la version 233 » et tape ta phrase secrète. Au bout d'une à deux minutes : « C'est en ligne ».
3. Ouvre le Terminal et colle cette ligne, d'un bloc. Elle recopie les clés de la préproduction vers le vrai site, sans les afficher :

```
ssh -t debian@lacommandeduminax.com 'sudo bash -ec "umask 077; cd /srv/minax/secrets; grep -q ^GOOGLE_ID= preprod.env; grep -q ^GOOGLE_SECRET= preprod.env; grep -q ^CONTACT_SITE= preprod.env; grep -v -e ^GOOGLE_ID= -e ^GOOGLE_SECRET= -e ^CONTACT_SITE= production.env > /root/cles.tmp; grep -h -e ^GOOGLE_ID= -e ^GOOGLE_SECRET= -e ^CONTACT_SITE= preprod.env >> /root/cles.tmp; grep -q ^YOUTUBE_CLE= production.env || grep -h ^YOUTUBE_CLE= preprod.env >> /root/cles.tmp; grep -q ^TMDB_JETON= production.env || grep -h ^TMDB_JETON= preprod.env >> /root/cles.tmp; cat /root/cles.tmp > production.env; rm /root/cles.tmp; cd ..; docker compose up -d --no-deps --force-recreate app_production; echo Cles copiees, le site redemarre."'
```

4. Elle finit par « Cles copiees, le site redemarre. ». Si tu ne vois pas cette phrase, ne recommence pas et montre le texte à Claude.
5. Dis à Claude « c'est en ligne ».

Ce que fait la ligne : elle recopie `GOOGLE_ID`, `GOOGLE_SECRET` et `CONTACT_SITE`. Elle ajoute aussi `YOUTUBE_CLE` et `TMDB_JETON` (affiches de films, lecture des playlists), seulement s'ils manquent sur le vrai site. Le même secret Google sert donc aux deux sites : pas besoin d'en créer un second.

Sans cette ligne, Recos marche, mais le bouton « Importer » n'apparaît pas.

## Revenir en arrière
Dans la Tour de contrôle, « Historique », puis « Remettre en ligne » sur la Version 225. Les recos déjà écrites restent en base et reviennent avec la version suivante. Demande d'abord à Claude.
En dernier recours : la sauvegarde de la nuit (`deploy/RESTAURER.md`).

## Après le lancement
Claude vérifie la production, note le résultat ici, puis fusionne la PR qui contient ce dossier. Rien d'autre n'est fusionné dans `main` avant.

## Vérification après le lancement (30/12, 7 h 30)
Contrôle en lecture seule, sans compte, avec le navigateur du Mac :
- La production sert la même construction que la préproduction à ce moment-là (même identifiant), donc la Version 233 (`1bf52b55`).
- `/api/sante` : `{"statut":"ok"}`.
- 12 pages répondent 200 en moins d'une seconde, dont Recos, Jeux, « Tes données » et les classements. Le champ « Rejoindre » et le décor du Nouvel An sont là.
- **La ligne des clés n'a pas pris effet** : « Tes données » n'affiche pas l'adresse de contact, donc « Importer » n'apparaît pas encore non plus. Réglé à 8 h, voir la ligne suivante.
- **8 h : le PO a collé la ligne.** « Tes données » affiche l'adresse de contact, donc les clés sont arrivées ; elles sont copiées toutes ensemble.
- Pas vérifié : les pages d'un compte connecté, dont le bouton « Importer », et un vrai téléphone.
