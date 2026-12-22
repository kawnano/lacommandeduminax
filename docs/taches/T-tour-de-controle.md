---
responsable: claude (mise-en-ligne)
statut: en cours
dépend de: T-bouton-mise-en-production
branche: claude/project-thread-sjbir6
---
# Tour de contrôle de la production (app du Mac du PO)

Demande du PO (22/12) : « une tour de contrôle où je peux voir des statistiques sur les usages, avoir une bonne visibilité de la version en préprod et en prod, mettre en prod et voir les performances du serveur », à la place des petites fenêtres de l'app du 18/12. Et « des noms plus clairs sur les versions ».

Fichiers :
- `deploy/mac/tour/` : `main.swift` (fenêtre, pont vers `commande.sh`), `index.html` (toute l'interface) ;
- `deploy/mac/commande.sh` (tableau, historique, sites, production), `deploy/mac/phrase-env.sh` (phrase secrète pour ssh), `deploy/mac/installer-tour.sh` ;
- `deploy/tableau/` : `minax-tableau` (lecture seule, JSON), `minax-mesurer` (+ service et minuterie, toutes les 5 minutes), `preparer-tableau.sh` ;
- `deploy/serveur/preparer.sh` garde la clé du tableau ; `.github/workflows/tour-de-controle.yml` construit l'app sur un Mac de GitHub.

Noms des versions : « Version N », N = rang du commit dans l'historique de main (premier parent), calculé sur le Mac depuis la copie du projet. Le titre vient de la PR fusionnée.

Fini quand : l'app s'installe en une ligne chez le PO, montre les deux versions, ce qui partira, les stats, le serveur et l'historique, et met en ligne avec la phrase secrète tapée dans la fenêtre.

État : serveur testé ici sur une base d'essai (toutes les requêtes, données simulées) ; interface testée dans un navigateur avec un faux pont (clair, sombre, mise en ligne réussie, phrase refusée, en cours) ; l'app est construite sur un Mac de GitHub. Reste : l'installation par le PO.
