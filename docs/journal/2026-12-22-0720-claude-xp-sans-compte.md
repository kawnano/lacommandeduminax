# 22/12, 7 h 20 : garder ses XP sans compte (étape 4)

- PR 102 (Bazar) fusionnée, préproduction à jour.
- Un visiteur voit le ticket (« Ramasser 100 billets · Sans compte · +50 XP »). Après un défi réussi : une feuille « 50 XP à garder », une seule fois, puis un simple mot. Le ticket garde « Garder ».
- Aucune XP n'est écrite dans le navigateur. `partie_joueur.appareil` (migration 0024) garde l'empreinte du jeton déjà utilisé par les salons ; `reprendreAppareil` passe les parties au compte à l'inscription (mot de passe ou passkey) et efface l'empreinte. Plafond 200 XP, 30 jours. Se connecter à un compte existant ne reprend rien.
- Tests : `tests/unitaires/back/progression.test.ts`, `tests/navigateur/progression.spec.ts`.
- Pour reprendre : il reste l'étape 5, le profil « loge » (maquette : `docs/design/navigation/maquette/`, fonctions `loge`, `tenue`, `niveaux`, `exploits`, `souvenirs`).
