# Les nouvelles tenues, partout sur le site

- Qui : claude (designer) · Tâche : `docs/taches/T-tenues-figurines.md` · PR : #124
- Fait : les 18 tenues validées par le PO remplacent les anciennes sur tout le site : modèles 3D (accueil, profil, La lucarne, Le poids lourd, Les neuf vies, La course du rat), logo, portraits, figurines en pied, tours, animateur, affiches, aperçu des liens, partage, Père Noël du décor, versions au bonnet. L'atelier « Ma figurine » a les baskets, le tee-shirt, le sweat et la veste refaits. Le cou de l'Arbitre et la peluche de l'Ours sont corrigés.
- Outils nouveaux : `expressions/au-repos.mjs` (une seule cuisson pour le corps du site et celui des expressions), `figurines/images-site.mjs`, `figurines/composer.mjs`, `figurines/debruiter.mjs`, `course-du-rat/figurines/poses.mjs`, `neuf-vies/affiche.mjs`. Mode d'emploi : « Changer une figurine partout » dans `docs/design/comptoir/figurines/LISEZMOI.md`.
- Piège corrigé : le cuiseur jetait un grand triangle dont les trois coins étaient cachés, même si son milieu se voyait (un mollet entre le short et la chaussette).
- Expressions branchées sur l'accueil (la figurine dit sa phrase avec la bouche) et le profil (clignements, regard qui suit le doigt, réactions au toucher) : `src/components/figurines/vivante.ts`, visage préparé par petites étapes pour ne pas bloquer un téléphone.
- Pour reprendre : l'affiche du Bal masqué est refaite par son fil après la fusion. Reste à brancher les expressions dans les jeux et l'atelier.
