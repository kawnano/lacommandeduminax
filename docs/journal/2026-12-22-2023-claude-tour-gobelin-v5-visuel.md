# Tour du Roi gobelin : passe visuelle de la v5

Le PO trouve l'idée de base de la v5 « excellente » et demande d'améliorer le visuel sur tous les aspects (22/12 19h15, heure de Casablanca).

## Fait
- `maquette/moteur.js` : nouvel objet 3D 7, le filon (rocher taillé, bosselé, veines d'or lumineuses, pépites), boîte de cadrage `BOITES[7]`, matières 30 (roche) et 31 (veine).
- `maquette/index.html` :
  - scène : décor peint une fois (mur de pierres, entrée de mine boisée, sol pailleté), torches qui vacillent, voile sombre sur les bords, filon 3D qui s'écrase et lance une onde dorée, 8 postes de piocheurs à l'allure tirée au hasard (coiffe, nez, peau), Roi qui respire et sautille à chaque livraison, trésor en pièces qui scintillent ;
  - haut : bandeau de bois, grosse pièce, nombre doré, « par seconde » en pastille, unité (« millions d'or ») sous le nombre ;
  - boutique : plaques de bois cloutées, reflet qui passe quand on peut payer, prix rouge sinon, titres en rubans, améliorations en médaillons ronds avec ruban d'effet, icônes en buste ; prix sans zéros inutiles (« 1,4 million ») ;
  - mode sombre et mouvements réduits pris en compte.
- README : ligne d'historique et note sur l'objet 7.

## Vérifié
Playwright (Chromium, rendu logiciel) à 390 px et 1280 px, mode clair et sombre : 16 touchers = 16 or, achat simple et appui long, pas de défilement horizontal, aucune erreur.

## Pour reprendre
Avis du PO attendu sur ce rendu. Rien sur le site. PR 71 reste ouverte.
