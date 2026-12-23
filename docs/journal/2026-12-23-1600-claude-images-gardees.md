# Images et polices gardées d'une visite à l'autre

Audit technique du 23/12, partie chargement. Branche `claude/technique-chargement`.

## Fait
- Les images hors de `/bande/` (affiches des jeux, menu, récompenses, décor, partage) étaient servies sans durée : le téléphone les redemandait une par une à chaque page. Leur adresse porte maintenant une empreinte (`?v=`), et il les garde un an. Une image changée change d'empreinte, donc d'adresse.
- Les polices sont gardées une semaine, puis revérifiées sans faire attendre.
- L'accueil ne télécharge plus que les affiches en vue ; les autres arrivent quand le carrousel tourne.

## Mesuré (390 px, avant puis après)
- Deuxième visite de cinq pages : 142 demandes, puis 48 ; images, polices et modèles : 99, puis 5.
- Première visite de l'accueil, connecté : 1 611 Ko, puis 1 087 Ko.

## À savoir pour la suite
- Toute image ou tout modèle de `public/{awards,decor,jeux,menu,partage}` écrit dans un composant passe par `imageSite()` (`src/lib/images.ts`). Celles de `/bande/` gardent `imageBande()`. La tour du Roi gobelin a sa propre empreinte, laissée telle quelle.
- Les images appelées par les feuilles de style n'ont pas d'empreinte : elles restent revérifiées à chaque visite.
- Tests : `tests/navigateur/images-gardees.spec.ts`, `tests/unitaires/images-site.test.ts`.
