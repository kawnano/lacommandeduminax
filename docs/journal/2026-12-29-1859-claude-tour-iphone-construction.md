# 29/12, soir · Claude (mise-en-ligne) · Construction de la Tour iPhone

**Fait** : le PO a dit oui, avec le lancement. Garde, page, liaison depuis le Mac, installation du serveur ; audit de sécurité puis corrections. Règle d'`AGENTS.md` mise à jour (Mac ou iPhone relié, toujours par le PO).

**Fichiers** : `deploy/tour/`, `deploy/serveur/minax-deployer`, `deploy/tableau/minax-tableau`, `deploy/mac/`, `.github/workflows/tour-de-controle.yml`, `tests/unitaires/tour/`, `docs/securite/2026-12-29-tour-iphone.md`, `docs/decisions/validees/2026-12-29-production-depuis-l-iphone.md`.

**Essayé** : 22 tests avec un faux iPhone qui signe ; parcours complet dans Chromium avec une clé d'accès simulée ; installation rejouée dans une copie jetable ; configuration de Caddy validée. **Pas essayé** : le vrai serveur, un vrai iPhone.

**Pour reprendre** : ne pas fusionner avant le lancement de la Version 233 (`main` gelé). Rien n'est ouvert sur le serveur tant que le PO n'a pas relancé l'installation depuis son Mac.
