# 31/12, 9 h 35 · Claude (dev-back) · Plus ou moins : fusion, et compter la réserve

- Tâche : T-plus-ou-moins · suite de la PR 240, fusionnée ce matin après le lancement de la Version 241.
- `/api/plus-ou-moins/cartes` donne le nombre de cartes de chaque paquet, et combien ont une image. Rien à l'écran : c'est pour compter films, séries, acteurs et animés en préproduction, sans accès à la base.
- La réserve met un moment à se remplir après une mise à jour : TMDB est lu une œuvre à la fois, donc jusqu'à deux heures d'après mon calcul : ne compter qu'ensuite.
