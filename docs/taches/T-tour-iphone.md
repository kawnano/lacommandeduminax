---
responsable: claude (mise-en-ligne et sécurité)
statut: construite et testée ; à fusionner après le lancement de la Version 233, puis à installer par le PO
dépend de: T-tour-de-controle, docs/decisions/validees/2026-12-29-production-depuis-l-iphone.md
branche: claude/project-thread-fvwv51
---
# Tour de contrôle sur l'iPhone du PO

Demande du PO (29/12) : avoir la Tour de contrôle sur son iPhone, et lancer les mises en production depuis elle. Accord sur la protection le même jour.

Maquette et parcours : `docs/design/tour-iphone/`. Audit : `docs/securite/2026-12-29-tour-iphone.md`.

## Comment c'est fait (`deploy/tour/`)
| Quoi | Où |
|---|---|
| Le garde : iPhone reliés, sessions, défis, signatures, versions permises, lancement par `minax-deployer`. Utilisateur `deploiement`, prise locale seulement | `garde.py`, `minax-tour-garde.service` |
| La page web, sans aucun droit ni réseau, derrière Caddy | `page.py`, `page/`, `minax-tour-page.service`, `minax-tour-page.socket`, `tour.caddy` |
| Le lancement, détaché : l'iPhone peut se verrouiller | `minax-tour-lancer` |
| L'installation du serveur, lancée par `deploy/mac/installer-tour.sh` | `preparer-tour.sh` |
| Relier et retirer un iPhone, avec la clé de production | `iphone-relier` et `iphone-retirer` dans `minax-deployer` et `deploy/mac/commande.sh` |

- Un défi signé sert une fois, 2 minutes, pour une seule version.
- La version de préproduction n'est proposée que si elle est dans `main` avec la même configuration : le garde tient sa propre copie du dépôt public (`etat/tour/depot.git`), et y lit les titres.
- Revenir en arrière ne dépend ni de GitHub, ni de la base, ni du site.
- `minax-deployer` remet le bloc `tour.caddy` à chaque version : revenir à une ancienne ne coupe pas la Tour.

## Ce que le PO aura à faire
`deploy/MISE-EN-PRODUCTION.md`, « La Tour sur ton iPhone » : l'adresse chez OVHcloud, la ligne d'installation sur le Mac, relier l'iPhone.

## Reste
- À l'installation, vérifier sur le vrai serveur : les connexions lentes à travers Caddy, la page sans réseau, un vrai iPhone.
- `docs/taches/T-verrou-deployeur.md`.

## Fini quand
Le PO voit les versions, l'usage, le serveur et l'historique sur son iPhone, et une mise en ligne puis un retour en arrière y ont réussi.
