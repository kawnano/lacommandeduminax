# La lucarne : personnages féminins

**Fait** : la Livreuse, l'Arbitre et la Figurine d'or sont des femmes (modèles 3D, versions Noël, portraits) ; nom « La Livreuse » dans le jeu et le README.

**Fichiers** : `docs/design/comptoir/figurines/{livreur,arbitre,dore}.glsl`, `noel.mjs` (le chignon de l'Arbitre disparaît sous le bonnet), `public/bande/corps/{livreur,arbitre,dore}{,-noel}.corps`, portraits correspondants, `src/components/accueil/corps.json` (empreinte f4f21e0b), `src/lib/lucarne/regles.ts`, commentaires dans `scene.ts`, `service.ts`, `moteur.ts`, test back, `docs/design/lucarne/README.md`, décision `2026-12-19-lucarne-personnages-feminins.md`.

**Pour reprendre** : cils = deux petits `cap` noirs au-dessus de chaque œil, bouche en couleur 16. Après `npx next build` à la main, lancer `node scripts/preparer-standalone.mjs`, sinon le serveur local sert d'anciens fichiers. Suite prévue : un personnage spécial à gagner, la fée du Randonneur.
