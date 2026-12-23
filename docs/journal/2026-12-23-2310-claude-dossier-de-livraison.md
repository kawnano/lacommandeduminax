# 23/12 · Dossier de livraison de la Version 225

- Dossier : `docs/livraison/2026-12-23-version-225.md`. `docs/etat.md` à jour pour les PR 210 à 218 et pour la production, encore notée « pas encore lancée ».
- **La production était à la Version 218** (`54ad7cfa`), pas à la 55 du 18/12 : aucun document du dépôt ne disait que le PO avait lancé depuis. Demander au PO la version « En ligne » de la Tour de contrôle avant d'écrire un dossier, et noter chaque lancement dans `docs/livraison/`.
- Passage 218 vers 225 rejoué en local : base remplie par la 218 et ses propres tests, puis migrations 0032 et 0033 (deux index) et import. Toutes les lignes sont identiques.
- Retour en arrière rejoué : la 218 tourne sur la base mise à jour, 41 de ses tests réussis.
- **Cette PR se fusionne après la mise en production**, pas avant : une fusion changerait la version en préproduction. Noter d'abord le résultat en bas du dossier.
- **Accord avec la PR 192**, qui modifie aussi `docs/etat.md` : les deux ne touchent pas les mêmes lignes. Avant de fusionner la 192, y remplacer « Corrections prêtes, à intégrer en premier dans cet ordre… » par « Corrections : fusionnées le 23/12 (#210, #212, #214 à #218) ».
- Pour compter le numéro d'une version : `git rev-list --count --first-parent <commit>` sur une copie complète (`git fetch --unshallow`). Ne pas le confondre avec le numéro de la PR, affiché avec un `#`.
