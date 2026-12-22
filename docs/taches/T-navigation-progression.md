---
responsable: claude (designer, dev-back, dev-front, testeur)
statut: en cours (maquette validée, étapes 1 à 5 faites, lunettes et poses à venir)
dépend de: docs/decisions/validees/2026-12-21-navigation-quatre-entrees.md
branche: claude/project-thread-gynorr
---
# Navigation globale et progression

Maquette et raisons : `docs/design/navigation/progression.md`. Jusqu'à la préproduction seulement.

## Étapes, une PR chacune
1. **Menu illustré et accueil** : colonne à gauche (dès 1100 px), menu en bas et solde en haut au téléphone, accueil en deux colonnes. Le Bazar n'entre dans le menu qu'avec sa page. **Fait le 22/12** (`src/styles/navigation.css`, `src/components/site/`).
2. **La commande du jour** : trois défis par jour, XP, niveaux et Minax, comptés par le serveur à partir des parties (`src/server/activite/`), une seule fois. Le ticket sur l'accueil, le gain. **Fait le 22/12** (`src/lib/progression.ts`, `src/server/progression/`, `src/components/progression/`, migration 0022).
3. **Bazar** : objets, achat, porter. Compagnons et auras d'abord (ils vont avec toutes les figurines), lunettes et poses calculées figurine par figurine ensuite. **Compagnons et auras faits le 22/12** (`src/lib/bazar.ts`, `src/components/bazar/`, migration 0023). Compagnons refaits en personnages à part le même jour (migration 0029).
4. **Sans compte** : les parties d'un visiteur portent l'empreinte du jeton de son appareil ; le serveur en déduit l'XP de côté (200 au plus, un mois) et les donne au compte créé, une seule fois. Ticket et feuille « XP à garder ». **Fait le 22/12** (`src/server/progression/visiteur.ts`, `src/components/progression/Visiteur.tsx`, migration 0024).
5. **Profil** : la « loge » de la maquette (2e version). Connexion, admin et déconnexion dans les Réglages, sans toucher à la feuille elle-même (section passée en enfant). **Fait le 22/12** (`src/components/profil/`, `src/components/comptes/ReglagesCompte.tsx`, `src/server/progression/exploits.ts`, `src/styles/profil.css`).

Fini quand : les cinq étapes sont en préproduction, vérifiées à 390 px, en clair, en sombre et sans compte.
