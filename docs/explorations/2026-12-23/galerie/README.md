# La galerie des prototypes (23/12/2026)

Un point d'entrée unique pour tout ce que la grande session du 23/12 a produit : une carte par chantier, les prototypes à essayer, les questions pour le PO et le bilan. Page privée, hors du site.

| Fichier | Rôle |
|---|---|
| `chantiers.json` | Les onze chantiers, leur ordre et leur illustration d'attente |
| `page/` | La page (style repris de « Le comptoir ») |
| `assembler.mjs` | Lit les fiches des équipes, réduit les images, écrit la page prête à mettre en ligne |
| `affiche.py` | L'image d'accueil, une scène en 3D (atelier : `docs/design/affiches-jeux/atelier/`) |
| `avis.json`, `bilan.json` | L'avis de la revue sur chaque chantier, le bilan de la session |
| `avant-apres.json` | Les légendes des comparaisons avant et après de l'audit des écrans |
| `PASSATION.md` | La note de passation : branches, PR, tests, ordre conseillé |

Les réponses du PO aux questions sont gardées avec la page (collection `choix`).
