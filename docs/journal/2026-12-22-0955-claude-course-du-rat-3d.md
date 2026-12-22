# 22/12 9h55 · Claude · La course du rat entièrement en 3D

**Demande du PO** (après la rue 3D, fusionnée en PR 106) : « on y est beaucoup plus proche de ma vision maintenant améliorons le jeu en lui-même », figurines avec de vrais mouvements, cercles noirs qui bougent au sol, « tu sens quand le jeu génère la suite, il faut que ce soit seamless », obstacles plus mignons et plus variés, couloirs un peu plus larges.

**Fait.**
- Cercles noirs : les plaques d'égout changeaient de couloir à chaque tranche de 13 (leur couloir dépendait de la distance parcourue). Elles sont maintenant fixées par leur numéro dans le monde, comme les lampadaires et les arbres (dont le numéro pouvait aussi sauter par arrondi).
- Sans couture : tout naît au-delà de la brume (62) ; les immeubles changent de version seulement dans la brume (40) ; les variantes sont construites dans un Web Worker (`atelier.ts`), posées sur la carte graphique une par image.
- Tout le jeu en 3D quand l'appareil a une carte graphique : chaussée en morceaux de 12 qui se répètent, trottoirs en dalles, lampadaires (qui éclairent la chaussée la nuit), arbres, plaques, ombres douces, obstacles en 3D avec 3 ou 4 variantes par famille, billets et carte qui tournent.
- Rat et contrôleur articulés : modèles debout cuits depuis `coureur-anime.glsl` et `controleur-anime.glsl` (`docs/design/course-du-rat/figurines/cuire.mjs`, 70 Ko chacun), os posés par le jeu avec les formules des sculptures (foulée, saut groupé, glissade à plat ventre, chute, regard). Le contrôleur court un couloir à côté et contourne guichets et fourgons, au besoin par le trottoir.
- Couloirs à 1,3 (`VOIE`, les règles comptent toujours en couloirs), chaussée 2,05, façades à 3 ; caméra un peu reculée au téléphone.

**Fichiers.** Nouveaux : `src/components/jeux/decor3d/{objets,lettres,atelier}.ts`, `src/components/jeux/figurines-articulees.ts`, `public/jeux/course-du-rat/{rat,controleur}.corps`, `docs/design/course-du-rat/figurines/cuire.mjs`. Modifiés : `rue.ts` (scène générale : objets, route, ombres, lampes), `maillage.ts` (encre des lettres, prisme à plat), `figurines3d.ts` (exports), `course-du-rat/moteur.ts`, `docs/design/decor/LISEZMOI.md`, `docs/design/modeles/LISEZMOI.md`, `docs/taches/T-decor-facades.md`.

**À savoir pour reprendre.**
- Sans carte graphique (tests, CI), le jeu reste en 2D (planches) : les tests navigateur ne voient pas la 3D. `?rue3d` force la 3D pour les captures (lent en cloud : environ 1 image par seconde filmée).
- Unités des modèles cuits : sculpture = modèle / 1,125 + (0 ; 1,2778 ; 0) (réglages de cuisson de `cuire-corps.mjs`).
- Captures et vidéos : `/mnt/project-files/captures/course-du-rat/jeu3d/`.
- En attente : l'avis du PO.

**11h (Paris), retour du PO** : « le contrôleur apparaît juste quand tu trébuches et à la fin quand tu perds, et au tout début d'ailleurs ; il doit être derrière toi ». Fait : plus de contrôleur dans la démo de l'accueil ; en partie, il court dans le couloir du rat, juste derrière (`DERRIERE = -1.85`, sa tête arrive aux pieds du rat à l'écran), en rejouant le chemin du rat avec le décalage de sa distance (il saute, glisse et esquive aux mêmes endroits) ; distancé après 2,6 s, il sort par le bas ; à la fin il s'arrête un peu de côté, bras levé. Contre un guichet, un fourgon ou un péage, le rat rebondit en arrière (avant, il disparaissait dans l'obstacle) ; dans les factures ou attrapé, il tombe en avant.

**16h40 (Paris), retours du PO après la préproduction** : trop de bouches d'égout, arbres et lampadaires qui entrent dans le décor, billets d'une seule face, distributeurs mal affichés, trop de mots sur les obstacles. Corrigé : plaques une tous les 40 ; lampadaires à 2,3 et arbres à 2,32 (bord du trottoir), feuillage plus haut et penché vers la route ; « 10 » des deux côtés du billet ; toit du distributeur qui était au ras du haut du caisson (deux faces au même endroit, d'où le clignotement), sigle en pièce d'or ; mots gardés : À PAYER, CONTRÔLE, IMPÔTS, FISC (et le « 10 » des billets), les autres remplacés par un feu, un rideau, une étiquette sans mot ou le sigle €. Sa demande de hauteur (monter sur des bus, sauter plus haut) part en maquette jouable avant toute construction.
