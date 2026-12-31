# 31/12, matin · Claude (dev-back, dev-front) · Plus ou moins : toucher la carte, photos libres, Nature

- Tâche : T-plus-ou-moins · Décision : `docs/decisions/validees/2026-12-31-plus-ou-moins-toucher-la-carte-et-photos.md` · PR 240

**Fait**
- On répond en touchant une des deux cartes ; une vraie question par mesure ; flèches gauche et droite au clavier.
- « Geek » devient « Jeux vidéo » (572 jeux) ; les chaînes YouTube sont retirées avec leur code.
- Nature : 1 463 cartes, six nouveaux paquets.
- 3 762 cartes ont une photo libre de Wikimedia Commons, prise et gardée par notre serveur ; page des auteurs `/jeux/plus-ou-moins/photos`.

**Pas vérifié ici** : Wikimedia limite l'adresse partagée du cloud (erreur 429), donc quelques dizaines de photos ont été vues, le reste trié sur le nom des fichiers. Regarder l'arrivée des photos en préproduction, avec les acteurs, les animés et les jaquettes.

**Pour reprendre**
- Fusion seulement après le lancement de la Version 241 en production ; la migration 0037 porte le même numéro que celle de la PR 239.
- Une photo mal choisie : changer ou enlever sa ligne dans `src/server/plus-ou-moins/donnees/photos.ts`, le dessin revient.
- Scripts et données de travail : dossier partagé du projet, `plus-ou-moins/`.
