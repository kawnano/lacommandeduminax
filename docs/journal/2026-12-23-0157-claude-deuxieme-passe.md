# 23/12/2026 · Claude · Deuxième passe au peigne fin

Tout le site relu après l'arrivée de la tour du Roi gobelin : pages au téléphone (390 et 320 px, couché), tablette, ordinateur et 1920 px, clair et sombre ; jeux joués seul et à deux. Corrections listées dans `docs/taches/T-bilan-23-12.md`.

À savoir :
- `teteJoueur()` (`src/lib/tierlist.ts`) donne la tête d'un joueur de classement, figurine de base comprise : s'en servir plutôt qu'une initiale.
- `.j-aide header` est collé en haut : une feuille de jeu n'a rien à faire pour garder sa croix.
- Une page de jeu qui lit le compte doit commencer par `await connection()` : `identiteDuCompte().catch()` avale sinon le signal de Next.
- La tête et le sourire du Nain n'ont pas été touchés (autre chantier).
