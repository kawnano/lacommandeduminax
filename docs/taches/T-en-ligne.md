---
responsable: claude (dev-back, dev-front, testeur)
statut: fini, en préproduction après fusion
dépend de: T-parties-en-cours
branche: claude/project-thread-mf7cp1
pr: 119
---
# Qui est en ligne

Fichiers : `src/components/site/AmisEnLigne.tsx` (bouton et liste), `src/components/comptes/VisibleEnLigne.tsx` (interrupteur), `src/components/site/feuille.ts` (ouvrir une feuille depuis son bouton, commun avec les Réglages), `src/lib/en-ligne.ts` (« il y a 20 min »), `src/server/en-ligne.ts` (dernière connexion, comptes cachés), `src/app/api/en-ligne/route.ts`, `src/server/presence/`, `src/styles/en-ligne.css`, `db/migrations/0026_en_ligne.sql` (`compte.vu_le`, `compte.visible_en_ligne`). Tests : `tests/unitaires/en-ligne.test.ts`, `tests/unitaires/back/en-ligne.test.ts`, `tests/navigateur/en-ligne.spec.ts`, `tests/navigateur/partage.spec.ts`.

Fini quand : la maquette validée est en préproduction (`docs/design/en-ligne/README.md`).

## À savoir
- Qui est là : en mémoire, par `GET /api/presence`. Dernière connexion : en base, une écriture par minute au plus et par personne, lue seulement à l'ouverture de la liste (`GET /api/en-ligne`).
- La migration remplit la dernière connexion avec ce qu'on savait déjà (dernière session ouverte, dernier jour de temps passé avant aujourd'hui).
- Les comptes cachés sont gardés en mémoire et relus à chaque changement du réglage : un changement fait à la main dans la base demande un redémarrage.
