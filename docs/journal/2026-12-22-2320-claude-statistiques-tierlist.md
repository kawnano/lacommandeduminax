# Tierlist : la page « Statistiques »

Maquette validée par le PO le 22/12 (« c'est excellent »), tâche `T-anciennes-tierlists.md`.

- **Où** : `/tierlist/statistiques`, bouton « Statistiques » sur l'accueil de la Tierlist quand on est connecté. Un visiteur est invité à se connecter, car la page compte aussi les tierlists réservées.
- **Ce qui compte** : toutes les tierlists qui classent au moins quatre membres, et surtout eux ; les classements des comptes et les anciens, importés. La page se met donc à jour toute seule.
- **Calculs** : `src/lib/tierlist-stats.ts` (purs, testés). Les lignes sont ramenées sur cinq rangs : la première compte comme S, la dernière comme F (la ligne D du site aussi). Une ligne ajoutée après F ne compte ni en bien ni en mal.
- **Qui a classé** : reconnu par sa figurine. Deux comptes avec la même figurine comptent donc ensemble.
- **Trop peu de tierlists** : un record n'apparaît qu'à partir de trois classements (sauf « le plus souvent en S » et « en F »).
