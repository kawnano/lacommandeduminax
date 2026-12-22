# 22/12/2026, 1 h 50 · Claude · la commande du jour

## Fait
- **Serveur** : `src/lib/progression.ts` (règles pures), `src/server/progression/service.ts` (`avancer`), tables `progression` et `gain` (migration 0022). Tout part des parties et des Tierlists déjà notées ; le navigateur ne demande jamais un gain. Une clé par gain (`defi:2026-12-22:buts`, `commande:…`, `niveau:4`, `bienvenue`) : rien n'est donné deux fois, même si dix demandes arrivent ensemble.
- **Écrans** : le ticket sur l'accueil (`src/components/progression/Ticket.tsx`), le niveau et l'XP dans le menu, « 2/3 » sur Accueil quand on est ailleurs, l'étiquette du défi sur l'affiche du jeu, l'annonce des gains (`Recompenses.tsx`).
- L'accueil au téléphone : la date des propositions disparaît sous 800 px de haut pour que l'affiche, le ticket et les jeux tiennent ensemble ; elle reste dans The Jungles.

## Pour reprendre
- Le menu ne se recharge pas d'une page à l'autre : `magasin.ts` garde la dernière commande lue, `Recompenses.tsx` relit `/api/progression` à chaque page hors des jeux.
- `iphone.spec.ts` ignore désormais ce qui est replié (invisible) quand il cherche la fin de la page.
- L'ordre de vérification local : `minax_unit` pour les tests unitaires sur base réelle.
- Sans compte, rien n'est encore montré : étape 4.
- Le solde de Minax n'est pas dans le menu tant que le Bazar n'existe pas (étape 3).
