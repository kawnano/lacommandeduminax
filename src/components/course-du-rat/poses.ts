/**
 * Les poses des figurines du jeu, rendues avec le moteur des figurines (docs/design/course-du-rat/figurines/).
 * Chaque pose : [x, y, largeur, hauteur, décalage x, décalage y], en pixels du rendu 330 x 440 ;
 * le décalage place les pieds de la figurine sur son point d'appui. Les planches sont réduites de ECHELLE_PLANCHE.
 */
export type Pose = readonly [number, number, number, number, number, number];
export type Poses = Readonly<Record<string, Pose>>;

/** Les planches publiées sont à 80 % du rendu (poids divisé par deux, net sur téléphone). */
export const ECHELLE_PLANCHE = 0.8;

export const POSES_RAT: Poses = {
  "course-0": [0, 0, 199, 323, -103, -318],
  "course-1": [201, 0, 199, 323, -103, -324],
  "course-2": [402, 0, 200, 336, -104, -330],
  "course-3": [604, 0, 199, 335, -103, -324],
  "course-4": [805, 0, 199, 323, -103, -318],
  "course-5": [1006, 0, 214, 323, -105, -324],
  "course-6": [0, 338, 225, 336, -106, -330],
  "course-7": [227, 338, 214, 335, -105, -324],
  "regard-0": [443, 338, 197, 344, -103, -339],
  "regard-1": [642, 338, 198, 344, -103, -345],
  "regard-2": [842, 338, 199, 357, -104, -351],
  "regard-3": [1043, 338, 198, 356, -103, -345],
  "regard-4": [0, 697, 197, 344, -103, -339],
  "regard-5": [199, 697, 214, 344, -105, -345],
  "regard-6": [415, 697, 225, 357, -106, -351],
  "regard-7": [642, 697, 214, 356, -105, -345],
  "saut-0": [858, 697, 202, 330, -106, -330],
  "saut-1": [1062, 697, 209, 312, -112, -331],
  "glisse-0": [0, 1056, 205, 338, -109, -307],
  "glisse-1": [207, 1056, 204, 284, -109, -217],
  "chute": [413, 1056, 191, 316, -99, -322],
  "gauche": [606, 1056, 235, 349, -126, -339],
  "droite": [843, 1056, 180, 338, -90, -339],
};

export const POSES_CONTROLEUR: Poses = {
  "course-0": [0, 0, 184, 278, -92, -274],
  "course-1": [186, 0, 184, 279, -91, -279],
  "course-2": [372, 0, 185, 292, -91, -284],
  "course-3": [559, 0, 184, 290, -91, -279],
  "course-4": [745, 0, 184, 278, -92, -274],
  "course-5": [931, 0, 184, 279, -93, -279],
  "course-6": [1117, 0, 184, 292, -93, -284],
  "course-7": [0, 294, 184, 290, -93, -279],
};
