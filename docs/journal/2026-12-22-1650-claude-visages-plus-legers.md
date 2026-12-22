# 22/12/2026, 16 h 50 · Claude · des visages plus légers dans les jeux

Les tests navigateur du Bal masqué à deux échouaient sur la PR 124 : sans carte graphique, les figurines au visage qui bouge pesaient trop lourd.

- `src/components/figurines/visage3d.ts` : la préparation d'un visage est environ 3 fois plus rapide (100 ms deviennent 30). Seules les pièces de la tête sont retravaillées, le reste de la figurine est recopié. Mêmes points, même lumière : comparé sur les 35 modèles.
- `src/components/figurines/visage-jeu.ts` : `ouvrirModele` lit le modèle pour les quatre moteurs de jeu. Sans carte graphique, il prend la figurine au visage fixe (`public/bande/corps/`), qui a moitié moins de triangles. `?visages` dans l'adresse garde les visages, pour les captures.
- Le bal masqué à deux, sur un seul processeur : 35 s avant, 28 s après.

À savoir : sur un vrai téléphone, rien ne change à l'écran, les jeux s'ouvrent seulement un peu plus vite.
