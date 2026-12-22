# La balance sur Safari : l'annonce qui dépassait, et le test joué en 3D sans le vouloir

22/12/2026, dev interface.

- **7 px de trop au résultat** (`balance.spec.ts`, « au poste de police, en 3D ») : « Dans le mille » arrivait agrandi 1,8 fois et penché sur toute la largeur, et sortait du bas de l'écran un tiers de seconde. Safari mesurait pendant ce temps. L'annonce tient maintenant à la largeur de ses mots et arrive avec moins d'élan. Même réglage pour les annonces de La file, qui dépassaient sur les côtés.
- **30 s dépassées** (« une manche à deux ») : le jeu n'était pas lent. Safari cache le nom de sa carte graphique, donc la partie y passait en 3D, et le test attendait le cadran à plat, qui n'existe pas en 3D. Les tests de la partie à plat la demandent maintenant (`nouvelAppareil(browser, { aPlat })`), dans La balance et dans La file ; la 3D garde ses propres tests.
- `debordementDuJeu` (`tests/navigateur/aide.ts`) mesure aussi la première image de chaque animation : l'ancien défaut est repéré à tous les coups au format iPhone, 15 px.
- Pas vérifié : la fluidité sur un vrai iPhone.

Fichiers : `src/styles/poste.css`, `src/styles/file.css`, `tests/navigateur/aide.ts`, `balance.spec.ts`, `file.spec.ts`.
