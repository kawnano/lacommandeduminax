# Affiches des jeux construites

- Qui : Claude (dev-front), fil « Rendre les affiches de jeux plus attirantes »
- Fait : feu vert du PO (« c'est très bien ») ; affiches des 8 jeux, carrousel automatique de l'accueil (téléphone et ordinateur), page Jeux (code + Classements + grille unique), nouvelle page `/jeux/classements`.
- Fichiers : `src/components/jeux/CarteJeu.tsx`, `cartes.ts`, `Carrousel.tsx` (nouveau), `RejoindrePartie.tsx`, `src/components/partage/CarteInviter.tsx`, `src/app/(site)/page.tsx`, `src/app/(site)/jeux/page.tsx`, `src/app/(site)/jeux/classements/page.tsx` (nouveau), `src/styles/accueil.css`, `partage.css`, `periodes.css` (cadeaux de Noël retirés des cartes, bonhomme décalé avant les points du carrousel), tests `accueil.spec.ts`, `aide.ts` (page publique en plus), `cartes-jeux.test.ts`.
- À savoir : l'accueil au téléphone tient au pixel près (affiche des jeux 188 x 251, bas à 593 px pour un menu à 597) ; toute ligne ajoutée à l'affiche des Jungles ou au titre « Jeux » fera défiler. Un nouveau jeu = une entrée dans `cartes.ts` et son décor dans `CarteJeu.tsx` + une règle `.carte-jeu[data-jeu=…]` dans `accueil.css`.
