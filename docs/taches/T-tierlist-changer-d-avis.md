---
responsable: claude (dev-front)
statut: en relecture
dépend de: T-tierlist
branche: claude/project-thread-r946xy
pr: 99
---
# Tierlist : changer d'avis en plein classement

Fichiers : `src/components/tierlist/Jeu.tsx`, `Ardoise.tsx`, `glisser.ts`, `src/styles/tierlist-jeu.css`, `src/components/jeux/fiches.tsx` (étape de la fiche), `tests/navigateur/tierlist.spec.ts`.

Fini quand : pendant un classement, une carte déjà posée change de ligne en la touchant ou en la glissant, sans perdre la carte en cours ; « Annuler » défait ce changement ; rien ne bouge à l'aveugle ; tout tient sans défiler à 390 × 664 et 1280 × 720. Décision : `docs/decisions/validees/2026-12-22-tierlist-changer-d-avis.md`.
