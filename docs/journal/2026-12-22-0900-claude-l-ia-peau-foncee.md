# L'IA en brun foncé (22/12, 9 h)

- Demande du PO, teinte validée sur capture (`docs/decisions/validees/2026-12-22-l-ia-peau-foncee.md`).
- Modèles : matière 4 (peau) de `fee.glsl` et de `compagnonMat` (`randonneur.glsl`) passée à `vec3(.17,.072,.04)` ; le cœur de la robe a sa propre matière 12, de l'ancienne couleur.
- Images refaites : `portraits.mjs` (fee, randonneur, avec et sans NOEL), `cuire-corps.mjs` (idem, `corps.json` à jour), `speciale.mjs fee`, `figurine.mjs calculer randonneur` (image principale ; le tour de 24 vues calculé en morceaux parallèles avec les mêmes réglages, puis les dérivés du site : entiere, tours 12 vues, animateur l/s, figurines, tetes, danse).
- Pour reprendre : en session cloud, le tour 24 vues d'un membre prend environ 1 h 15 sur 3 navigateurs ; `figurine.mjs calculer` seul en ferait plus de 2.
