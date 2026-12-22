# 22/12 16h23 · Claude (testeur) · Safari : les appareils restés ouverts

## Fait
- Trois tests Safari échouaient au premier essai, au milieu de la suite seulement : `navigation.spec.ts` (aspect après
  les questions), `periodes.spec.ts` (décor coupé), `bouton-inutile.spec.ts` (« Rien. »). Joués seuls : 108 passages sans
  échec. Relevé des images par seconde au moment des échecs : 0 à 8, sur une page presque vide.
- Cause : un appareil ouvert avec `browser.newContext` (directement, `nouvelAppareil`, `pageAdmin`) n'est pas fermé par
  Playwright à la fin du test. Ses pages (jeux 3D, salons en direct) continuaient de tourner jusqu'à la fin du morceau.
  Correction : `test` exporté par `tests/navigateur/aide.ts` (fixture automatique `fermerLesAppareils`), utilisé par les
  18 fichiers qui ouvrent des appareils. Vérifié : un 2e test ne voit plus l'appareil du 1er.
- Suite Safari complète, avant : 5 morceaux sur 6 avec ces échecs. Après : plus aucun échec pour `navigation` ni pour le
  bouton inutile.
- Tierlist (`tierlist.spec.ts`, « changer d'avis ») : le vol de la carte part à l'image suivante (`voler`, rAF) ; le test
  visait sa place d'arrivée avant le départ du vol, l'appui tombait sur la ligne et y posait la carte en main. Le test attend
  deux images, puis la fin du vol. Deux pistes essayées avant, fausses : le clic après glissement arrivé plus d'une seconde
  après, et un glissement de moins de 8 px. Site inchangé.
- `boutons.spec.ts` : 5 s par page (demande du chantier de la PR 138).

## Fichiers
`tests/navigateur/aide.ts`, les 18 fichiers `*.spec.ts` qui importent maintenant `test` depuis `./aide`,
`tests/navigateur/boutons.spec.ts`, `tests/navigateur/tierlist.spec.ts`, `docs/taches/T-tests-instables-3d.md`.

## À savoir pour reprendre
- Tout nouveau fichier de test qui ouvre un autre appareil importe `test` depuis `./aide`, pas depuis `@playwright/test`.
- `edition/edition-complete.spec.ts` garde le `test` de Playwright : son appareil sert à toute la suite, à dessein.
