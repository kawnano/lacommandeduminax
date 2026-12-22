# 22/12, 7 h 45 : le nouveau profil (étape 5)

- PR 103 (XP gardés sans compte) fusionnée.
- `/profil` devient la loge : `src/components/profil/` (`Loge`, `Tenue`, `Souvenirs`, `Figurine3d`), `src/styles/profil.css`. Une porte à la fois ; toucher une figurine, un compagnon ou une aura le porte tout de suite ; ce que l'on n'a pas mène au Bazar.
- Exploits lus dans l'historique des parties et des contrats (`src/server/progression/exploits.ts`). Aucune migration.
- Connexion, admin et déconnexion : section « Compte » des Réglages (`src/components/comptes/ReglagesCompte.tsx`). Au téléphone, avec un compte, la roue des Réglages est dans le haut du profil, à la place d'Inviter et du portrait.
- Supprimés, remplacés par ce qui précède : `comptes/Profil.tsx`, `comptes/Vitrine.tsx`, `recap/MesRecaps.tsx`, `tierlist/MesTierlists.tsx`.
- Tests : aides `ouvrirPorte` et `ouvrirReglages` (`tests/navigateur/aide.ts`), `profil.spec.ts` réécrit, unitaires du chemin des niveaux et des exploits.
- Vérifié à 320, 390, 820, 1100, 1280 et 1440 px, téléphone couché, clair, sombre et Noël. Safari n'est vérifié nulle part sur cette page.
- Pour reprendre : vérifier l'ensemble en préproduction, puis lunettes et poses (question ouverte dans `docs/decisions/a-trancher/`).
