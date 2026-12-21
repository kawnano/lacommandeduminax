# Tests Safari (iPhone) remis au vert

**Fait** (PR 91) : cause de chaque échec Safari sur `main` trouvée. La plupart venaient de la neige du décor de Noël, trop
lourde pour le Safari des tests (sans carte graphique) : la suite principale tourne décor coupé, `periodes.spec.ts` le teste
exprès. Deux vrais défauts corrigés (bouton retour de « Toutes les tierlists » à 42 px ; menu des onglets qui attendait le
compte pour s'afficher). Safari ne joue plus qu'un navigateur à la fois en CI. Tests périmés ou fragiles mis à jour (détail dans `docs/taches/T-tests-safari-au-vert.md`).

**Fichiers** : `playwright.config.ts`, `src/styles/composants.css`, `src/components/site/{EnTete,LiensNavigation}.tsx`,
`tests/navigateur/{admin,contrat,iphone,navigation,periodes,profil,propositions,temps-passe,tierlist}.spec.ts`.

**Pour reprendre** :
- Safari se lance à la main sur une branche : `gh api -X POST repos/kawnano/lacommandeduminax/actions/workflows/verifier.yml/dispatches -f ref=<branche> -f 'inputs[navigateurs]=["iphone"]' -F 'inputs[navigateur_seul]=true'`.
- Les rapports Playwright de GitHub ne se téléchargent pas depuis une session cloud : imprimer avec `console.log` dans le journal du job ; restreindre `testMatch` du projet iphone sur une branche de diagnostic pour aller vite.
- Pour mesurer dans le Safari de GitHub : `page.addStyleTag` après chaque `goto` (un `<style>` posé par `addInitScript` sur `<html>` est retiré par React).
- Safari téléphone n'a ni `mouse.wheel` ni glissé du doigt dans Playwright.
- Le décor coûte peut-être aussi sur un vieux téléphone : non mesurable ici.
