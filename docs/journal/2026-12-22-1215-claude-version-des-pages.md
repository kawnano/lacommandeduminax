# 22/12 12 h 15 · Claude · Une page ouverte ne garde plus une ancienne version

Contexte : le PO a revu le rectangle derrière la figurine des Jungles à 11 h 51, sur la préprod. La PR 128 était fusionnée à 11 h 35, mais sa mise en ligne a été annulée par la suivante (PR 130), encore en cours à 11 h 51 : la préprod servait la version d'avant.

Pour qu'un onglet resté ouvert ne garde pas un ancien style après une mise en ligne : l'image Docker de la préprod (reprise telle quelle en production) est construite avec `NEXT_DEPLOYMENT_ID` = le commit. Next.js ajoute alors `?dpl=<commit>` aux fichiers du site, pose `data-dpl-id` sur la page, et recharge la page en entier à la navigation suivante quand la version du serveur a changé.

Fichiers : Dockerfile (ARG NEXT_DEPLOYMENT_ID, vide dans les vérifications), .github/workflows/preprod.yml (--build-arg).
