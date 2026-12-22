---
responsable: claude (dev-back, dev-front)
statut: import et page « Statistiques » construits (22/12), fichier à charger en préproduction puis en production
dépend de: PR 170 (figurines rapides, envoi sur Discord), fusionnée
branche: claude/project-thread-ntrpay
---
# Reprendre les anciennes tierlists du salon Discord, et en tirer des statistiques

Demande du PO, 22/12 : récupérer toutes les tierlists du salon, les mettre dans la base de production, en faire des statistiques marrantes.
Décision : `docs/decisions/validees/2026-12-22-anciennes-tierlists.md`.

Le dépôt est public : ni les images, ni les titres, ni les classements n'y sont. Ils tiennent dans un fichier privé, envoyé depuis la page Admin.

## Fini quand
- [x] Le salon est lu en entier et les classements relevés.
- [x] La page Admin importe le fichier, sans doublon si on le renvoie.
- [x] Réservées aux comptes : un visiteur ne les voit ni dans la liste, ni par leur adresse, ni par leur image.
- [ ] Fichier importé et vérifié en préproduction.
- [x] Maquette de la page « Statistiques » validée par le PO (« c'est excellent », 22/12), puis construite.
- [ ] Fichier importé en production, par le PO, depuis sa page Admin.
