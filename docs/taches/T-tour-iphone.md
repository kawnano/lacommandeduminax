---
responsable: claude (designer, puis mise-en-ligne et sécurité)
statut: maquette à valider par le PO
dépend de: T-tour-de-controle, docs/decisions/a-trancher/2026-12-29-production-depuis-l-iphone.md
branche: claude/project-thread-fvwv51
---
# Tour de contrôle sur l'iPhone du PO

Demande du PO (29/12) : avoir la Tour de contrôle sur son iPhone, et lancer les mises en production depuis elle.

Maquette : `docs/design/tour-iphone/maquette/` (parcours dans `docs/design/tour-iphone/parcours.md`).

## Construction, après l'accord du PO
1. **Service à part** (`deploy/tour/`), hors des conteneurs du site, sur un port local, derrière Caddy (`tour.{$DOMAINE}`). Il sert la page et la sortie de `minax-tableau`. Aucun accès à Docker, à la base ni aux secrets.
2. **Clé d'accès** (passkey) propre à `tour.lacommandeduminax.com` : le site principal ne peut pas la demander. Vérification de la personne obligatoire.
3. **Lancement signé** : le défi signé contient l'action et la version, sert une fois, expire en 60 secondes. La signature est vérifiée par un second programme, seul autorisé à appeler `minax-deployer` ; la page ne peut donc rien lancer seule, même si elle est compromise. Clés publiques dans un fichier de root.
4. **Relier et retirer** l'iPhone : depuis la Tour du Mac, avec la clé de production et sa phrase. Code à usage unique, 5 minutes.
5. Mise en service détachée de la page (iPhone verrouillé), déroulé relu au retour. Même verrou et même historique que depuis le Mac.
6. Titres des versions : gardés sur le serveur à la réception du paquet (le Mac les lit aujourd'hui dans sa copie du projet).
7. Relecture par la sécurité avant l'ouverture ; tests du refus (signature fausse, rejouée, expirée, version jamais passée en préproduction, iPhone retiré).

## Ce que le PO aura à faire
- Ajouter l'adresse `tour` chez OVHcloud, vers le serveur (comme `preprod`).
- Relancer une fois l'installation de la Tour sur le Mac, puis une mise en ligne depuis le Mac : le réglage de Caddy ne s'applique qu'à ce moment-là.
- Relier l'iPhone.

## Fini quand
Le PO voit les versions, l'usage, le serveur et l'historique sur son iPhone, et une mise en ligne puis un retour en arrière y ont réussi.
