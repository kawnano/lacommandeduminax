# 22/12, 7 h 50 · Claude (mise-en-ligne) · Tour de contrôle

**Fait** : l'app « Mise en production » du 18/12 devient une « Tour de contrôle » d'une seule fenêtre (versions, ce qui partira, mise en ligne, usage, serveur, historique). Tâche : `docs/taches/T-tour-de-controle.md`.

**Fichiers** : `deploy/mac/tour/{main.swift,index.html}`, `deploy/mac/{commande.sh,phrase-env.sh,installer-tour.sh}` (l'ancienne app AppleScript et ses fenêtres sont retirées), `deploy/tableau/`, `deploy/serveur/preparer.sh`, `deploy/MISE-EN-PRODUCTION.md`, `.github/workflows/tour-de-controle.yml`.

**Pour reprendre** :
- Le serveur ne change pour l'app qu'avec `bash deploy/mac/installer-tour.sh` (lancé par le PO, utilisateur debian) : il réinstalle `minax-tableau`, `minax-mesurer` et la clé. À relancer après tout changement de `deploy/tableau/`.
- La clé `~/.ssh/minax-tableau` n'a pas de phrase secrète (comme `minax-copie`) et ne peut lancer que `minax-tableau` : versions, état, mesures, totaux d'usage. Les stats viennent de `temps_passe`, `partie`, `compte` et des tables des Jungles, en lecture seule (`default_transaction_read_only`).
- La mise en ligne reste `deploy/production.sh <version>` avec la clé de production ; la phrase passe de la fenêtre à ssh par `MINAX_PHRASE` (`phrase-env.sh`).
- Mesures : `/srv/minax/etat/mesures.log` (7 jours), sauvegardes : `/srv/minax/etat/sauvegardes.txt`.
- Pour revoir l'interface sans Mac : ouvrir `deploy/mac/tour/index.html` dans Playwright avec `window.TOUR_MAQUETTE` (faux pont).
