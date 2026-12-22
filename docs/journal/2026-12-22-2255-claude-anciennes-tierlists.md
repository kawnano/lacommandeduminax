# Tierlist : importer les anciennes tierlists

Demande du PO (`docs/decisions/validees/2026-12-22-anciennes-tierlists.md`, tâche `T-anciennes-tierlists.md`).

- **Base** : migration 0030. `tierlist.origine` (unique : renvoyer le fichier met à jour, sans doublon), `tierlist.reservee` (comptes seulement), et la table `classement_importe` : le classement d'un ami fait ailleurs, sans compte.
- **Serveur** : `src/server/tierlist/import.ts` (format du fichier et import, tout ou rien). Dans `service.ts`, les classements importés comptent dans le nombre de participants et dans « Comparer ». Tout nouvel appel à `lire()` doit dire si la personne est connectée, sinon une tierlist réservée est « introuvable ».
- **Admin** : section « Anciennes tierlists », un bouton qui prend le fichier.
- **Ardoise** : une sixième couleur de ligne (mauve, celle de l'image à partager), car deux anciennes tierlists ont six lignes. L'import n'en accepte pas plus.
- **Codes d'image** : jusqu'à 120 cartes au lieu de 60.

Le fichier à importer est privé, hors du dépôt.
