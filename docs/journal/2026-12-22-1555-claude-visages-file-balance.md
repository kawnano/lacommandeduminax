# 22/12/2026, 15 h 55 · Claude · les visages dans La file et La balance

Les deux jeux passés en 3D dans la journée (PR 137) prennent aussi les visages qui bougent, comme tous les autres jeux en 3D (PR 124).

- La file : à l'arrêt chacun sourit, celui dont la réponse est nulle est gêné ; dans la descente les uns rient, les autres ont peur ; un éjecté est choqué, puis il a peur sous ses ballons. À l'écran du numéro, la figurine force quand le palet monte.
- La balance : la balance réfléchit, puis prend un air malicieux quand son indice est écrit. Sur le podium, le premier fête sa victoire et le troisième boude.
- Fichiers : `src/components/jeux/plein-jour/` (`figurines.ts`, `moteur.ts`, `troupe.ts`), les deux `scene.ts`, `src/components/figurines/visage-jeu.ts`.

À savoir : dans `visage-jeu.ts`, `qui` est devenu facultatif. Sans lui, deux joueurs avec la même figurine et la même humeur partagent leur visage ; avec des humeurs différentes, le temps passé à changer de visage est plafonné à chaque image.
