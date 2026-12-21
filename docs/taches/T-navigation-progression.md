---
responsable: claude (designer, dev-back, dev-front, testeur)
statut: en cours (maquette validée, construction lancée ; profil à valider)
dépend de: docs/decisions/validees/2026-12-21-navigation-quatre-entrees.md
branche: claude/project-thread-gynorr
---
# Navigation globale et progression

Maquette et raisons : `docs/design/navigation/progression.md`. Jusqu'à la préproduction seulement.

## Étapes, une PR chacune
1. **Menu illustré et accueil** : colonne à gauche (dès 1100 px), menu en bas et solde en haut au téléphone, accueil en deux colonnes. Le Bazar n'entre dans le menu qu'avec sa page.
2. **La commande du jour** : trois défis par jour, XP, niveaux et Minax, comptés par le serveur à partir des parties (`src/server/activite/`), une seule fois. Le ticket sur l'accueil, le gain.
3. **Bazar** : objets, achat, porter. Compagnons et auras d'abord (ils vont avec toutes les figurines), lunettes et poses calculées figurine par figurine ensuite.
4. **Sans compte** : gains notés sur l'appareil, repris une fois à l'inscription, avec un plafond.
5. **Profil** : après l'avis du PO sur sa mise en page.

Fini quand : les cinq étapes sont en préproduction, vérifiées à 390 px, en clair, en sombre et sans compte.
