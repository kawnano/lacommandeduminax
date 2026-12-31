# 31/12, matin · Claude (dev-back, dev-front) · Plus ou moins : partie classique, huit thèmes, 3 195 cartes de plus

- Tâche : T-plus-ou-moins · Décision : `docs/decisions/validees/2026-12-31-plus-ou-moins-classique-et-themes.md` · PR 240

**Fait**
- Écran d'entrée : « Soulever » mélange tout, huit thèmes dessous.
- Neuf fichiers de cartes écrites (`src/server/plus-ou-moins/donnees/`) : 1 393 footballeurs, 416 villes, 141 monuments (16 avant), 149 animaux, 41 astres, 263 voitures, 303 marques, 198 aliments, 291 jeux vidéo.
- La réserve lit aussi les acteurs et les animés (TMDB), 178 chaînes (YouTube) et les jaquettes de jeux (Steam). Tous ces services étaient déjà autorisés.
- Dessins de toutes ces cartes, 220 icônes de game-icons.net copiées chez nous.
- La même question ne revient plus deux fois de suite dans un paquet ; l'adresse d'une carte écrite vient de son nom.

**Vérifié** : tests unitaires, tests navigateur du jeu, écrans à 320, 390, 740, 1280 et 1920 px.
**Pas vérifié ici** : les acteurs, les animés et les chaînes YouTube avec de vraies données, faute de clés hors du serveur. À regarder en préproduction après la fusion.

**Pour reprendre**
- Fusion seulement après le lancement de la Version 241 en production ; la migration 0037 porte le même numéro que celle de la PR 239.
- Ensuite, compter en préproduction : `select paquet, count(*) from carte_plus where nom <> '' and image is not null group by 1`.
- Refaire les cartes : fichiers et script dans le dossier partagé du projet, `plus-ou-moins/`.
