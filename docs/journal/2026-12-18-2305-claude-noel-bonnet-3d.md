# 18/12 23 h 05 · Noël v2 : bonnet en 3D, scène du bas, réglage

Retour du PO sur la maquette (21 h 09) : le bonnet doit être un vrai modèle qui suit les têtes qui tournent, plus d'accessoires de décor (sapins, Père Noël), musique validée, réglage pour couper le décor, allumé par défaut.

Fait :
- Bonnet 3D posé tête par tête (`docs/design/comptoir/figurines/noel.mjs`, aperçu `node noel.mjs apercu <id>`). Le gobelin perd sa couronne pendant Noël, le chat du Chat porte le bonnet. Cuit pour les 9 têtes du logo, les 10 portraits, les 10 figurines entières (`NOEL=1`). Cloud : têtes 40 s à 11 min, portraits 1 à 11 min, corps 3 à 25 min.
- Site : `habitDeSaison()` (logo, accueil, profil), `HabitsDeSaison.tsx` (tous les portraits, attend que React ait pris la page sinon avertissement d'hydratation), repli sur la version de tous les jours si un fichier de Noël manque.
- Scène du bas : sapin, cadeaux, bonhomme de neige, Père Noël (`docs/design/comptoir/decor-noel/`, images dans `public/decor/noel/`, 9 à 24 Ko).
- Réglage « Décor de saison » dans Réglages : coupe décor, bonnets et musique de Noël, gardé sur l'appareil.
- Corrigé : écran Jeux, la tête du nain chevauchait son titre sur trois lignes (les grandes cartes grandissent avec leur contenu).
- Tests unitaires et navigateur des périodes. Maquette v2 mise à jour (artifact « Le site à Noël »).

Fichiers : `src/components/site/{periode.ts,HabitsDeSaison.tsx,Decor.tsx,LogoBande.tsx,Reglages.tsx}`, `src/components/accueil/Figurine.tsx`, `src/components/comptes/Vitrine.tsx`, `src/components/son/Son.tsx`, `src/styles/{periodes,son,accueil}.css`, `src/app/layout.tsx`, `src/app/(site)/layout.tsx`, figurines `cuire*.mjs`, `portraits.mjs`, `noel.mjs`, `public/bande/**-noel*`, `public/decor/noel/`.

Pour reprendre : une nouvelle figurine doit avoir sa ligne dans `BONNETS` (noel.mjs), puis les trois cuissons avec `NOEL=1`. PR 69 en brouillon jusqu'à l'accord du PO.
