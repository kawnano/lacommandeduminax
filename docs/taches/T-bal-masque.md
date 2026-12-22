---
responsable: claude (dev-front, dev-back)
statut: construit, en préproduction ; retours du PO attendus
dépend de: demande du PO le 22/12, `docs/decisions/validees/2026-12-22-bal-masque-classique.md`
branche: claude/project-thread-66y1qh (PR 127, puis la couleur des joueurs)
---
# Le bal masqué

Jeu à mot secret façon Undercover, dans une salle de bal en 3D. Règles, écrans, fichiers et choix à confirmer : `docs/design/bal-masque/README.md`.

- [x] Maquette, puis version classique : un intrus, deux tours, un vote, un intrus parfois sans mot, un tour de plus par le vote.
- [x] Seul contre l'ordinateur, sans compte ; à distance à 9 au plus.
- [x] Affiche, fiche, parties en cours, amis en ligne, statistiques.
- [x] Tests : règles, salon, navigateur.
- [x] Des personnages, films, séries et musiques à la place des mots, avec image et description (`docs/decisions/validees/2026-12-22-bal-masque-catalogues.md`).
- [ ] La musique, si le PO la garde.
- [ ] Fluidité et son sur un vrai téléphone.
- [x] Le repère commun des joueurs : masque, cercle au sol et nom à la couleur de chacun, votes en petites têtes.
- [ ] Refaire l'affiche quand les nouvelles tenues des figurines sont en ligne (PR 124) : elle montre les anciennes. Script : `docs/design/bal-masque/affiche/`.
