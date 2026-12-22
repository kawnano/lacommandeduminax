# 22/12 : Le poids lourd, construit sur le site

- Le PO a validé la maquette (« c'est excellent j'aime beaucoup ») : le jeu est construit, seul et à distance.
- Règles partagées : `src/lib/poids-lourd/`. Salon : `src/server/salons/poids-lourd/`, `src/app/api/poids-lourd/`. Écrans : `src/components/poids-lourd/`, `src/styles/poids-lourd.css`, `src/app/(plein-ecran)/jeux/poids-lourd/`.
- Commun : `src/components/jeux/figurines-perspective.ts` (figurine animée en perspective), une image « ring » dans `fiche.tsx`.
- Branché sur l'affiche, la fiche, les touches, les parties en cours, les amis en ligne et les statistiques. Aucune migration.
- Tests : `tests/unitaires/poids-lourd.test.ts`, `tests/unitaires/back/poids-lourd.test.ts`, `tests/navigateur/poids-lourd.spec.ts`.
- À savoir : Next garde la page quittée, cachée. La scène s'arrête et repart à neuf au retour ; on ne libère pas le contexte 3D nous-mêmes, sinon la page revenue reste vide.
- Pour reprendre : la musique attend l'avis du PO ; la fluidité à neuf reste à voir sur un vrai téléphone.
