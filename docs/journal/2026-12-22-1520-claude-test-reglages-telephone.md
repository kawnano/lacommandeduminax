# 22/12 15h20 · Claude (testeur) · Test des Réglages au téléphone

## Fait
- `partage.spec.ts` (« membre : le même bouton ouvre les amis en ligne ») échouait 3 fois sur 3 sur iPhone, sur `main`.
  Il attendait le bouton Réglages caché en haut au téléphone avec un compte. Décision plus récente du PO (22/12, 11h43,
  `docs/decisions/validees/2026-12-22-suite-du-bilan.md`) : la roue des réglages est de nouveau en haut de toutes les
  pages au téléphone ; la PR 133 l'a fait dans le site sans mettre ce test à jour. Le test attend maintenant le bouton
  visible, sur téléphone comme sur ordinateur.
- Vérifié en local : `partage.spec.ts` passe en ordinateur et en iPhone simulé.

## Fichiers
`tests/navigateur/partage.spec.ts`, `docs/taches/T-tests-instables-3d.md`.

## À savoir
« Safari sur main » s'affiche en vert même quand un job Safari échoue (il ne bloque pas) : lire chaque job.
