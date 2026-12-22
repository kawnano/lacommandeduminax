# 22/12/2026, 11 h 15 · Claude · Statistiques personnelles, de la maquette au site

- Fait : maquette validée par le PO (« j'aime beaucoup »), puis construite dans le profil, porte « Exploits ».
- Fichiers : `src/lib/statistiques.ts`, `src/server/progression/statistiques.ts`, `src/components/profil/` (`Exploits.tsx`, `Emblemes.tsx`, `Loge.tsx`), `src/styles/profil.css`, `src/lib/activite.ts` (zone « bazar »), tests, `docs/design/statistiques/`.
- Au passage : la loge ne peut plus se décaler quand on amène à l'écran une case hors champ (`overflow:clip`).
- À savoir : à Noël, le bonnet de L'Ours est coupé en haut de sa toile 3D, déjà avant ce changement (`CADRE` de `Figurine3d.tsx`).
- Pour reprendre : `docs/taches/T-statistiques.md`.
