---
responsable: claude (mise-en-ligne)
statut: à faire
dépend de: T-tour-iphone
---
# Un envoi de préproduction bloqué ne doit pas retarder un retour en arrière

`minax-deployer` prend son verrou avant de recevoir le paquet : si l'envoi se bloque, une mise en production ou un retour en arrière attend jusqu'à 10 minutes, puis échoue. Existait avant la Tour iPhone (audit du 29/12, M4).

À faire : recevoir le paquet avant de prendre le verrou, avec une durée maximale.

## Fini quand
Un envoi laissé ouvert n'empêche plus un `promouvoir` de partir tout de suite.
