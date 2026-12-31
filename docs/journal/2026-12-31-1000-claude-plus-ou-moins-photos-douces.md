# 31/12, 10 h · Claude (dev-back, dev-front) · Plus ou moins : photos demandées en douceur, villes et monuments revus

- Tâche : T-plus-ou-moins · suite des PR 240 et 241.

**Vu en préproduction** : les photos arrivent (environ 1 seconde la première fois, puis elles sont chez nous). Mais Wikimedia refuse les demandes trop rapprochées : 38 refus sur 65 quand on en demande trois à la fois.

**Fait**
- Une seule demande à Wikimedia par seconde, un second essai si elle est refusée ; au-delà de cinq secondes d'attente, la carte garde son dessin (`src/server/catalogue/images.ts`).
- Le dessin est montré le temps que la photo arrive, au lieu d'une carte vide.
- Les 548 photos de villes et de monuments ont été regardées, sept étaient mauvaises ; les montages, une gravure et une vue satellite sont remplacés, ou retirés (le dessin revient).
- La sauvegarde de nuit ne copie plus `fichiers/catalogue` : ce sont des images que le site reprend tout seul, et elles y seraient quatorze fois.

**À savoir**
- Le nouveau script de sauvegarde ne sert qu'une fois réinstallé sur le serveur, depuis le Mac du PO (`deploy/sauvegarde/COPIE-SUR-LE-MAC.md`). Sans urgence : les photos arrivent au fil des parties. Toutes ensemble, elles pèseraient environ 300 Mo.
- C'est pour cela que le site ne télécharge pas toutes les photos d'avance : le disque du serveur fait 40 Go.
