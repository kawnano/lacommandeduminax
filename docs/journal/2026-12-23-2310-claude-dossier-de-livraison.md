# 23/12 · Dossier de la troisième mise en production

- Dossier : `docs/livraison/2026-12-23-troisieme-production.md`, pour la Version 225 (`11dffa50`). `docs/etat.md` à jour pour les PR 210 à 218 et pour la production, encore notée « pas encore lancée ».
- Mise à jour rejouée en local : base remplie par la version du 18/12 (`984ffc71`) et ses propres tests, puis migrations 0018 à 0033 et import. Toutes les lignes d'avant sont identiques ; seuls les numéros internes du palmarès 2025, réimporté à chaque lancement, changent.
- Retour en arrière rejoué : le site du 18/12 tourne sur la base mise à jour, 27 tests de l'époque réussis.
- **Cette PR se fusionne après la mise en production**, pas avant : une fusion changerait la version en préproduction. Noter d'abord le résultat en bas du dossier.
- **Accord avec la PR 192**, qui modifie aussi `docs/etat.md` : les deux ne touchent pas les mêmes lignes. Avant de fusionner la 192, y remplacer « Corrections prêtes, à intégrer en premier dans cet ordre… » par « Corrections : fusionnées le 23/12 (#210, #212, #214 à #218) ».
- Pour compter le numéro d'une version : `git rev-list --count --first-parent <commit>` sur une copie complète (`git fetch --unshallow`).
