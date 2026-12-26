# 26/12 · Dossier de livraison : Recos et les jeux rangés

- Le PO valide Recos et Jeux. Dossier : `docs/livraison/2026-12-26-recos-et-jeux.md`.
- Passage de la 225 à `main` rejoué en local (base remplie par les tests de la 225), puis 44 tests de la 225 sur la base mise à jour : tout passe. Seuls les identifiants internes des résultats 2025 changent, comme à chaque import ; leur contenu est identique.
- Clés de production : une seule ligne recopie celles de la préproduction, sans les afficher. Plus besoin d'un second secret Google.
- **Cette PR se fusionne après la mise en production**, pas avant : une fusion changerait la version en préproduction. Remplir d'abord la vérification en bas du dossier.
