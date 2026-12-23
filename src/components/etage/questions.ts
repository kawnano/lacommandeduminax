/** Ce que joue la démo de l'accueil, en 3D comme à plat : trois questions, les votes de cinq figurines, et les temps d'une question. */
export const QUESTIONS = [
  { texte: "Combien de pattes a une araignée ?", choix: ["6", "8", "10", "12"], juste: 1, votes: [0, 1, 1, 3, 1] },
  { texte: "Quelle planète est la plus proche du Soleil ?", choix: ["Vénus", "Mars", "Mercure", "Terre"], juste: 2, votes: [2, 2, 0, 2, 1] },
  { texte: "Combien de joueurs dans une équipe de foot ?", choix: ["9", "10", "11", "12"], juste: 2, votes: [2, 2, 1, 2, 3] },
];
/** Le randonneur à gauche : L'IA, qui vole à côté de lui, ne passe devant le visage de personne. */
export const FIGURINES = ["randonneur", "ours", "gorille", "parrain", "chat"];
/** Le temps d'une question : elle s'affiche (0), chacun vote (1), la majorité répond (2), ça monte (3). */
export type Temps = 0 | 1 | 2 | 3;
/** Les temps de la boucle, en millisecondes depuis le début de la question. */
export const PAS = [0, 1700, 3700, 5200, 7400];
/** L'étage de départ de la question `n` : la montée continue jusqu'au dernier, puis recommence. */
export const etageDe = (n: number) => 3 + (n % 12);
