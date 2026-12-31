# Une page ne reste plus sans sa mise en page

- **Vu par le PO** (31/12, 18 h 40, iPhone, Safari) : l'écran d'entrée de Plus ou moins en vrac, et recharger ne change rien.
- **Constat** : la production et la préproduction servent la page et sa feuille de style entières (sans compression, gzip et zstd comparés, HTTP/3 essayé). La capture se reproduit à l'identique en bloquant la seule feuille du jeu.
- **Cause probable, non prouvée** : Safari garde une copie abîmée du fichier, valable un an (`immutable`), et la reprend au rechargement. D'autres sites décrivent des feuilles non chargées sous iOS 26 : https://developer.apple.com/forums/thread/826025
- **Correction** : `src/components/site/mise-en-page.ts`, un petit script dans le `<head>` de toutes les pages. Feuille absente, vide, illisible ou jamais arrivée après 4 s : il la redemande sous une adresse neuve (`?secours=`), jusqu'à quatre fois, et remplace la copie gardée.
- **Piège** : pour une feuille en échec, Chromium rend un objet `sheet` dont `cssRules` lève une erreur ; il faut la compter comme manquante.
- **Limite** : une feuille arrivée à moitié (quelques règles lues) n'est pas détectée.
- **Tests** : `tests/navigateur/mise-en-page.spec.ts` (fichier coupé, vide, premier secours raté, et rien de redemandé quand tout va bien).
