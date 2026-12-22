# Vitesse des pages connectées : la mesure était faussée

- Qui : claude (testeur, dev-front)
- Pourquoi : « vitesse des pages connectées » dépassait 300 ms sur `main` après la PR 118 et bloquait la préproduction. La PR 108 (Plus ou moins) était soupçonnée.
- Trouvé : la PR 108 n'est pas la cause. À vitesse de machine égale, les mesures sont les mêmes avant et après (l'accueil connecté était déjà à 287 ms avant elle). Le test laissait un onglet ouvert avec la figurine 3D, qui ralentissait les pages mesurées. Preuves dans `docs/qualite/budgets.md`.
- Fait : l'onglet est vidé avant de mesurer, plafond inchangé. Et deux vrais allègements : le script de saison du `<head>` calcule l'heure de Paris sans `Intl` (50 à 130 ms de calcul en moins sur chaque page, téléphone moyen simulé), et l'affiche du Gorille passe de 45 à 33 Ko.
- Fichiers : `tests/navigateur/budgets.spec.ts`, `docs/qualite/budgets.md`, `src/components/site/periode.ts`, `tests/unitaires/periodes.test.ts`, `public/jeux/plus-ou-moins/gorille-affiche.webp`.
- Pour reprendre : le plus gros calcul au chargement reste le démarrage de React (100 à 150 ms, téléphone moyen simulé), commun à toutes les pages.
