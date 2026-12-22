# Le Bazar : huit compagnons chibis, personnages à part

Demande du PO : les compagnons ne sont plus des figurines en petit (`docs/decisions/validees/2026-12-22-compagnons-a-part.md`).

- **Dessin** : huit personnages dans `docs/design/comptoir/figurines/compagnons/`, calculés par `compagnons.mjs` en 240 et 480 px de large (nets en Retina). L'IA reprend l'image de sa figurine.
- **Site** : `imageCompagnon()` dans `src/lib/figurines.ts`, `garderobe()` et `compagnonOffert()` dans `src/lib/bazar.ts`. Le serveur ajoute L'IA à ce que possède Le Randonneur, sans l'écrire dans les achats.
- **Base** : migration 0029, qui échange les quatre anciens compagnons chez ceux qui les ont.
- **Vitrine du Bazar** : avec plus d'objets, elle bougeait encore sur grand écran (la page était centrée d'après la liste). Elle est maintenant centrée d'après sa propre hauteur.

Un nouveau dossier d'images dans `public/bande/` doit être ajouté à `versionBande()` (`next.config.ts`), sinon une image refaite reste l'ancienne pendant un an chez ceux qui l'ont déjà vue.
