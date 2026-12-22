# 22/12, 12h30 : les défauts nets du bilan

Onze des douze défauts du bilan sont corrigés (liste et fichiers : `docs/taches/T-bilan-22-12-defauts.md`). Le douzième, la bulle de la figurine des Jungles, revient à la PR 128.

À savoir pour la suite :
- `src/styles/petits-ecrans.css` est la feuille du téléphone couché et des téléphones courts. Les feuilles des jeux sont chargées hors des couches et passent toujours devant : leurs règles « couché » sont donc dans leur propre feuille.
- `html,body{overflow-x:clip}` (site.css) empêche un élément qui glisse d'élargir la page au téléphone. Ce qui colle en haut ou en bas continue de coller.
- `parTheme` (palmarès et cérémonie) écarte les questions sans réponse, donc aussi un thème entièrement vide.
- Tests ajoutés : `tests/navigateur/petits-ecrans.spec.ts` et un cas dans `tests/unitaires/resultats.test.ts`. Le test de l'édition complète attend maintenant « N questions sans réponse » à la fin d'un vote incomplet.
