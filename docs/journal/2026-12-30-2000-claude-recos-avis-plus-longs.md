# 30/12, soir · Claude (dev-front et dev-back) · Des avis plus longs dans Recos

**Fait** : un avis jusqu'à 1 500 caractères, « les plus » et « les moins » facultatifs, l'essentiel dans le fil et tout d'un toucher. Migration `0036_recos_avis.sql` : deux colonnes ajoutées, une limite élargie, aucune donnée modifiée.

**Présentation**, choisie par le PO sur images : aperçu A, la personne à côté de son avis, sans bulle.

**Fichiers** : `src/components/recos/Avis.tsx` (nouveau : lire et écrire un avis), `Affiche.tsx`, `EnGrand.tsx`, `Ajouter.tsx`, `src/styles/recos.css`, `src/lib/recos.ts`, `src/server/recos/service.ts`, `db/schema/recos.ts`, `public/recos/les-plus.webp` et `les-moins.webp` (`docs/design/recos/plus-moins.py`).

**Vérifié** : 320, 390 et 1440 px, clair et sombre, avis de la longueur maximale ; 63 recos d'une base d'essai identiques avant et après la migration ; tests de Recos, dont un nouveau.

**Pas vérifié** : un vrai téléphone, avec son clavier.

**Pour reprendre** : une reco publiée ne se modifie toujours pas ; on la retire et on la refait.
