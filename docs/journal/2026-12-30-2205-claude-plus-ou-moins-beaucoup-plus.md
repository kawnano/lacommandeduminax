# 30/12, soir · Claude (dev-back, dev-front) · Plus ou moins : beaucoup plus de cartes, et plus de répétition

- Tâche : T-plus-ou-moins · Décision : `docs/decisions/validees/2026-12-30-plus-ou-moins-beaucoup-plus.md`

**Pourquoi ça tournait en rond** (mesuré sur 20 parties simulées) : « Tout » choisissait le sujet au hasard, donc un tiers des questions venait des 60 petites cartes de Pays, Monuments et Mercato ; une nouvelle partie ne savait rien de la précédente ; et les « dix genres » de Deezer rendaient dix fois le même classement.

**Fait**
- Tirage : un gros sujet passe plus souvent qu'un petit, la même question n'est pas posée trois fois de suite, et les cartes vues restent de côté d'une partie à l'autre (par compte ou par appareil, en mémoire du serveur).
- Films, séries : on lit bien plus loin dans TMDB, avec la rentabilité et l'année de fin. Musique : une liste d'artistes choisis, leurs voisins, et les albums (nouveau paquet). La recherche d'artiste se fait par nom exact.
- Pays : 193, sept questions. Mercato : 90 transferts, deux questions, maillots des nouveaux clubs. Drapeaux en images, servis par nous (flag-icons, licence MIT).
- `Barre.tsx` : une image déjà chargée ne relance plus l'affichage en boucle.

**Fichiers** : `src/lib/plus-ou-moins.ts`, `src/server/plus-ou-moins/`, `src/components/plus-ou-moins/`, `public/jeux/plus-ou-moins/drapeaux/`, migration 0037 (les artistes et les séries sont relus), tests.

**Mesuré** le 30/12, en remplissant une vraie réserve depuis Deezer : 947 artistes, 1 200 albums, 4 411 morceaux, soit 6 558 cartes de musique. Films (2 500 au plus) et séries (1 100 au plus) ne se comptent qu'en préproduction, faute de jeton TMDB ailleurs.

**Pour reprendre**
- Fusion seulement après le lancement de la Version 241 en production.
- Après la fusion, la réserve se remplit en fond ; la musique prend une à deux heures, une carte à la fois. Compter : `select paquet, count(*) from carte_plus where nom <> '' group by 1`.
- Le PO doit encore choisir les nouveaux sujets et les images ; rien n'est construit pour eux.
