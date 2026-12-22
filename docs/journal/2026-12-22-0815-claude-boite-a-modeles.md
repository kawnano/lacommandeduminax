# Façades v2 et boîte à modèles commune

Fait :
- Façades v2 après le retour du PO (« dans le jeu c'est abominable, je ne vois rien », « plus de variance, plus de détail de couleur, dans notre DA ») : immeubles en jouet comme les figurines, 14 façades, store dans l'image ; dans le jeu, plus d'enseigne en drapeau ni de store qui avance, un arbre sur deux et plus petits, lampadaires et arbres effacés tout près de la caméra, nuit moins sombre.
- Le PO veut que tout asset serve dans tous les jeux : la figurine animée de La lucarne devient commune, sans changer l'image. `src/components/lucarne/rendu3d.ts` → `src/components/jeux/figurines3d.ts` (+ `adresseCorps`), proportions → `src/lib/figurines-animees.ts` (`PROPORTIONS`, réexportées par `regles.ts`). Inventaire et mode d'emploi : `docs/design/modeles/LISEZMOI.md`.

À savoir : fait après accord du fil de La lucarne (PR 105 et 111 fusionnées avant). Prochain rangement possible : objets des pouvoirs de La lucarne, figurine animée pour le Rat et le Contrôleur de la course. Façades v2 à valider par le PO avant fusion.
