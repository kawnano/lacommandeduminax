# Tests instables : le logo et les figurines 3D saturaient le navigateur des tests

**Fait** : causes des échecs au 1er essai (navigation, profil) et de la course du rat sur iPhone trouvées et corrigées,
détail dans `docs/taches/T-tests-instables-3d.md`. Correction côté site : `rythme3d.ts` (logo, figurines de l'accueil et
du profil), Tierlist sur Safari (`glisser.ts`).

**Fichiers** : `src/components/site/{rythme3d.ts,LogoBande.tsx}`, `src/components/accueil/Figurine.tsx`,
`src/components/profil/Figurine3d.tsx`, `src/components/tierlist/glisser.ts`,
`tests/navigateur/{course-du-rat,bouton-inutile}.spec.ts`.

**Pour reprendre** :
- Tout nouveau dessin 3D qui bouge en continu passe par `rythme3d()` (image, respirer, dessine).
- Pour mesurer une page dans le navigateur des tests : compter les `requestAnimationFrame` sur 4 s, avec des variantes
  (`page.addStyleTag` qui cache une toile, coupe les animations…), dans un test temporaire limité par `testMatch`.
- Un diagnostic posé dans `afterEach` doit allonger son délai (`info.setTimeout`), sinon il est coupé avec le test.
