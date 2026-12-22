# Figurines nettes sur les écrans Retina

Retour du PO sur la fenêtre « Niveau 2 » : la grande figurine à gauche était floue.

**Cause** : `public/bande/entiere/` fait 480 × 640, affiché à près de 900 px réels sur un écran Retina.

**Fait**
- Une image deux fois plus grande (`-2x.webp`) pour chaque figurine en pied, chaque tête et la carte Inviter. Les écrans ordinaires gardent la petite.
- `enPied()`, `teteNette()` et `portraitNet()` dans `src/lib/figurines.ts` : à étaler sur un `<img>` dès que l'image s'affiche en grand.
- Utilisées par la scène (gains, Bazar, profil), l'inscription, les affiches des jeux et la démo du Contrat. La figurine 3D du profil se dessine jusqu'à 1 400 px de large (900 avant).
- `tests/unitaires/images-nettes.test.ts` : chaque figurine a sa grande image.

**À reprendre**
- Les grandes images en pied sont provisoires (720 × 960, tirées de `docs/design/comptoir/images/`). Les définitives (960 × 1280) sont en calcul avec les nouvelles tenues de la PR 124 : à remplacer dès qu'elle est fusionnée, avec les têtes et la carte Inviter.
- `/menu/trophee.webp` (160 px) s'affiche trop grand sur The Jungles : à refaire après la PR 135.
