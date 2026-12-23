# R&D du 23/12 : cinq expériences et trente idées

Des prototypes, avec des données inventées. Rien ici n'est chargé par le site.

| Dossier | Ce que c'est |
|---|---|
| `serie/` | La série : trois épisodes et la table du scénariste |
| `pigeon/` | Le pigeon : envoyer, attraper, trafiquer, deviner |
| `bus/` | Le dernier bus : une nuit de trois minutes |
| `biscuit/` | Le biscuit : prédiction, mission, complice |
| `fouilles/` | Fouilles 3026 : creuser, contredire, exposer |
| `idees/` | La page pour trier les trente idées (`docs/idees/2026-12-23-trente-idees.md`) |
| `vignettes/` | L'atelier 3D où sont photographiées les images des idées |
| `commun/` | Le kit : assemblage en une page, plateau 3D, voix, photos |

## Mode d'emploi
- Assembler : `node docs/explorations/2026-12-23/rd/commun/construire.mjs serie` écrit `/tmp/rd-dist/serie.html`, une page autonome.
- Photographier : `node …/commun/photo.mjs /tmp/rd-dist/serie.html sortie.png --l 390 --h 844 --avance 2`.
- Refaire les vignettes : `construire.mjs vignettes`, puis `node …/vignettes/photographier.mjs /tmp/rd-dist/vignettes.html <dossier>`. Une scène = une entrée de `vignettes/scenes.ts`.

## Vérifié, et pas vérifié
Parcours joués par script, images regardées une à une, sur téléphone (390, 320, couché) et sur ordinateur, sans carte graphique. **Les sons n'ont jamais été écoutés et la fluidité n'a jamais été sentie sur un vrai téléphone.**

## Pour passer sur le site
- La série : garder les épisodes en base et les partager par un lien.
- Le pigeon : les messages, les mots changés et qui les a changés ; une limite de longueur et un signalement.
- Le dernier bus : la présence en direct (salons existants) et les dessins de la nuit.
- Le biscuit : à greffer sur Le contrat.
- Fouilles 3026 : choisir les objets à partir des vraies parties et tierlists.
