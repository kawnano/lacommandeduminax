# Figurines nettes sur les écrans Retina

Retour du PO sur la fenêtre « Niveau 2 » : la grande figurine à gauche était floue.

**Cause** : `public/bande/entiere/` fait 480 × 640, affiché à près de 900 px réels sur un écran Retina.

**Fait**
- Une image deux fois plus grande (`-2x.webp`) pour chaque figurine en pied, chaque tête et la carte Inviter. Les écrans ordinaires gardent la petite.
- `enPied()`, `teteNette()` et `portraitNet()` dans `src/lib/figurines.ts` : à étaler sur un `<img>` dès que l'image s'affiche en grand.
- Utilisées par la scène (gains, Bazar, profil), l'inscription, les affiches des jeux et la démo du Contrat. La figurine 3D du profil se dessine jusqu'à 1 400 px de large (900 avant).
- `tests/unitaires/images-nettes.test.ts` : chaque figurine a sa grande image.

- `docs/design/comptoir/figurines/grandes.mjs` calcule ces images ; `ombre.mjs` est sorti de `images-site.mjs` pour servir aux deux. À relancer après `images-site.mjs` quand une tenue change, sinon les écrans fins gardent l'ancienne.

**À reprendre**
- En 960 × 1280 : Nain, figurine de base, Roi gobelin, Chat, Parrain, Ours. Les cinq autres sont en 720 × 960 (mêmes tenues), leur calcul en 960 est en cours.
- `rideau.webp` et `scene-debout.avif` (The Jungles) s'affichent plus grands que leur fichier : signalé au fil qui les tient.
