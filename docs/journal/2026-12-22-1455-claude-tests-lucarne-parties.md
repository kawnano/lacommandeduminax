# 22/12 14h55 · Claude (testeur) · La lucarne et parties en cours

## Fait
- **La lucarne, vrai défaut corrigé** : cliquer sur « Match rapide » juste après la fin du chargement relançait la démo
  de l'accueil par-dessus le match (tableau figé à 0-0, 1:00). L'effet du décor des menus, resté en attente du rendu
  précédent, passait après le clic et rappelait `menu()`. Correction : `Lucarne.tsx` garde l'écran demandé dans une
  référence mise à jour au clic (`ecranVoulu`), et le décor la lit. Reproduit 4 fois sur 4 avant, 0 sur 4 après.
- Nouveau test : « un match lancé dès la fin du chargement démarre » (clic fait dans la page à l'instant où le
  chargement s'en va).
- « Un match rapide va jusqu'au bout » : attend la fin tant que le tableau bouge (au plus 45 s sans changement), au lieu
  d'un délai fixe de 150 s. Le match dure 1 min 25 à plus de 2 min (horloge arrêtée 3,3 s après chaque but).
- Parties en cours : 9 passages répétés sur GitHub, 0 échec. Rien changé.
- Fiche `docs/taches/T-tests-instables-3d.md` passée à « fini ».

## Fichiers
`src/components/lucarne/Lucarne.tsx`, `tests/navigateur/lucarne.spec.ts`, `docs/taches/T-tests-instables-3d.md`.

## À savoir pour reprendre
- Même forme de code ailleurs (un clic qui lance le moteur tout de suite, et un effet qui rappelle `menu()` selon l'écran) :
  `PoidsLourd.tsx`. Essayé avec le même clic immédiat : le combat démarrait, pas de défaut constaté.
- Diagnostic utile pour un jeu 3D qui « n'avance plus » en CI : compter les images (`requestAnimationFrame`) et les
  tâches longues pendant le test, et imprimer le tableau toutes les 2 s. Ici l'écran tournait à 17-45 images par seconde
  alors que le match ne bougeait pas : ce n'était pas la lenteur.
