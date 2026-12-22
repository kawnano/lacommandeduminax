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
  "course-0": [0, 0, 200, 334, -104, -319],
  "course-1": [202, 0, 200, 333, -104, -325],
  "course-2": [404, 0, 201, 339, -105, -331],
  "course-3": [607, 0, 200, 342, -104, -325],
  "course-4": [809, 0, 200, 334, -104, -319],
  "course-5": [1011, 0, 215, 333, -106, -325],
  "course-6": [0, 344, 226, 339, -107, -331],
  "course-7": [228, 344, 215, 342, -106, -325],
  "regard-0": [445, 344, 198, 354, -104, -339],
  "regard-1": [645, 344, 199, 352, -104, -344],
  "regard-2": [846, 344, 200, 358, -105, -350],
  "regard-3": [1048, 344, 199, 361, -104, -344],
  "regard-4": [0, 707, 198, 354, -104, -339],
  "regard-5": [200, 707, 215, 352, -106, -344],
  "regard-6": [417, 707, 226, 358, -107, -350],
  "regard-7": [645, 707, 215, 361, -106, -344],
  "saut-0": [862, 707, 202, 337, -106, -331],
  "saut-1": [1066, 707, 210, 319, -113, -332],
  "glisse-0": [0, 1070, 203, 353, -108, -321],
  "glisse-1": [205, 1070, 205, 287, -110, -215],
  "chute": [412, 1070, 195, 345, -102, -336],
  "gauche": [609, 1070, 223, 349, -123, -337],
  "droite": [834, 1070, 204, 349, -98, -337],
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
