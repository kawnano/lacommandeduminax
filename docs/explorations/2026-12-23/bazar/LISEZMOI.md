# Le Bazar et ses collections (prototype du 23/12/2026)

À essayer : https://claude.ai/artifact/2Fu1dHsKkuuSdA6qoHy3SF (privé). Rien n'est branché sur le site.

| Dossier | Ce qu'il contient |
|---|---|
| `objets/` | 68 sculptures (une par objet) |
| `modeles/`, `vignettes/` | les objets prêts à charger, et leur image à fond transparent |
| `figurines/` | quatre figurines tête nue, pour porter un chapeau (couronne, oreilles ou antenne ôtées) |
| `catalogue/` | nom, prix proposé, façon de l'obtenir, pièces et animations ; `collections.json` |
| `moteur/` | placement sur les 11 figurines, gestes, plateau vivant |
| `page/` | la présentation interactive |
| `outils/` | sculpter, cuire, essayer, construire la page, tester |

Format des objets et mode d'emploi : `FORMAT.md`.

```
node outils/apercu.mjs <id>          un objet, vite
node outils/cuire.mjs <id>           son modèle définitif (1 à 3 min)
node outils/essayage.mjs <id>        le même objet sur les 11 figurines
node outils/planches.mjs compagnons  les animations, image par image
node outils/vignettes.mjs            les vignettes
node outils/exporter.mjs             ajustements.json et catalogue.json
node outils/construire.mjs           la page, dans /tmp/bazar-page
node outils/verifier.mjs             les tests (catalogue, clics, achats, secrets, tailles d'écran)
```

Ajouter une figurine : une ligne dans `moteur/morphologies.ts`, puis `essayage.mjs`. Ajouter un objet : une sculpture et une ligne de catalogue ; il va sur tout le monde.

## Pour l'intégrer
- `src/lib/bazar.ts` : les nouvelles fiches et leurs prix ; en base, rien de plus que les achats actuels, sauf l'âge du compagnon (la date où il a été adopté).
- Le profil et le Bazar dessinent aujourd'hui des images fixes : `moteur/plateau.ts` les remplace, avec l'image fixe en secours sans carte graphique.
- Le Dragon du site (150 Minax) laisse la place à celui qui grandit, au même prix : ceux qui l'ont déjà le reçoivent sans payer.
- Les autres prix sont vérifiés par l'équipe progression (300 années simulées) : de 40 à 240 Minax.
- Les 9 compagnons actuels du site restent ; il leur manque les pièces mobiles pour vivre comme les nouveaux.
