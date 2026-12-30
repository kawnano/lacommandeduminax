# 30/12, matin · Claude (mise-en-ligne) · La Tour iPhone est en service

**Fait** : adresse `tour` ajoutée chez OVHcloud à la demande du PO, dans sa session ; Tour installée et iPhone relié par le PO. Il a ensuite essayé un lancement avec la Version 235, sans changement pour les amis : « tout fonctionne ».

**Vérifié en vrai** :
- `tour.lacommandeduminax.com` répond ; sans Face ID, tableau, suivi et lancement sont refusés.
- La production sert la même construction que la préproduction (même identifiant), donc la Version 235. `/api/sante` répond `ok` ; accueil, Jeux, The Jungles, Recos et Tierlist répondent 200.

**Pas essayé en vrai** : un retour en arrière depuis l'iPhone, les connexions lentes à travers Caddy, l'isolement réseau de la page.

**Pour reprendre** : une fusion ne met pas la Tour à jour. Après un changement de `deploy/tour/`, `deploy/tableau/`, `minax-deployer` ou de l'app, le PO relance `deploy/mac/installer-tour.sh`.
