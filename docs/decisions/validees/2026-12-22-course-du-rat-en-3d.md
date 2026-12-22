# La course du rat en vraie 3D (22/12/2026)

**Décision du PO.** Le jeu passe entièrement en 3D quand l'appareil a une carte graphique ; l'ancienne version 2D reste pour les autres. Validé sur carte le 22/12 à 11h29 (Paris) : « Validé, en préproduction ».

**Ses mots.**
- 07h04 (Paris 08h04), sur les façades en images : « il n'y a pas assez de profondeur, on voit que c'est des images » ; « c'est les 3 voies où l'on court, c'est notre focus ».
- 07h49 (Paris 08h49), sur la rue 3D : « on y est beaucoup plus proche de ma vision maintenant, améliorons le jeu en lui-même » : figurines aux vrais mouvements, plus de cercles noirs qui bougent au sol, une suite « seamless », obstacles plus mignons et variés, voies un peu plus larges « pour laisser le jeu respirer ».
- 10h00 (Paris 11h00) : « le contrôleur apparaît juste quand tu trébuches et à la fin quand tu perds, et au tout début d'ailleurs ; il doit être derrière toi ».

**Ce qui en découle.** Rat et contrôleur articulés ; contrôleur dans le couloir du rat, juste derrière, seulement au départ, aux faux pas et à la fin (jamais dans la démo de l'accueil) ; couloirs à 1,3 ; obstacles en 3 ou 4 variantes ; tout naît dans la brume. Modèles réutilisables par tous les jeux (`src/components/jeux/decor3d/`, `src/components/jeux/figurines-articulees.ts`). PR 106 et 121.
