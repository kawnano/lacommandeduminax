/**
 * Le visage de chaque figurine : où sont ses yeux, ses sourcils et sa bouche, et leurs couleurs.
 * C'est ce qui permet à toutes les figurines de jouer les mêmes expressions (src/lib/expressions.ts) en gardant leur tête :
 * le sourcil unique de l'Ours, les yeux jaunes du Roi gobelin, l'écran de L'IA.
 *
 * Les mesures sont celles des modèles sculptés (docs/design/comptoir/figurines/<id>.glsl), dans le repère de leur tête :
 * x vers sa gauche, y vers le haut (les yeux vers 1,36), z vers l'avant. `place` dit comment ce repère se pose dans le modèle entier.
 * Une figurine nouvelle ou modifiée : recopier ses nombres de son .glsl. Rien d'autre à calculer.
 */

export type Couleur = readonly [number, number, number];

/** Le bas du visage, sans autre précision. */
export const MENTON = 1.045;

export type Visage = {
  /** Échelle et décalage du repère de la tête dans le modèle (TAILLE, E, HS… du .glsl). */
  place?: readonly [echelle: number, x: number, y: number, z: number];
  /** Écart au milieu, hauteur, profondeur, taille : les nombres de `yeux(…)`. */
  oeil: readonly [number, number, number, number];
  /** Bout intérieur (x, y), bout extérieur (x, y), épaisseurs. */
  sourcil: readonly [number, number, number, number, number, number];
  /** Des sourcils invisibles au repos (le Dealer n'en a pas) : ils poussent avec l'expression. */
  sourcilDiscret?: boolean;
  /** Milieu (x, y le plus bas), demi-largeur, creux du sourire, demi-épaisseur du trait. */
  bouche: readonly [number, number, number, number, number];
  /** Une bouche en boudin : fermée, ses bouts sont ronds au lieu d'être coupés net. */
  boutsRonds?: boolean;
  /** L'épaisseur du bord de la bouche ouverte (1 sans rien). */
  levre?: number;
  /** Des fossettes creusées dans les joues de la sculpture, plus creuses quand il sourit : écart, hauteur, rayon, creux ajouté. */
  fossettes?: readonly [number, number, number, number];
  /** Une bouche invisible au repos (cachée sous la moustache). */
  boucheDiscrete?: boolean;
  /** La bouche au repos est déjà ouverte sur les dents (le Gorille) : hauteur, sous le trait du haut. */
  dents?: number;
  /** Largeur de la bouche grande ouverte par rapport au repos (les petites bouches dans la barbe s'ouvrent plus). */
  ampleur?: number;
  /** Le bas du menton : une bouche grande ouverte ne descend pas plus bas. */
  menton?: number;
  /** Une tache de poils sous le museau : la bouche s'y ouvre comme dans la peau. */
  fourrure?: Couleur;
  /** Combien la peau change de couleur (colère, dégoût) : moins sur une peau verte. */
  teint?: number;
  /** La hauteur d'une moustache qui reste devant : la bouche joue dessous. */
  moustache?: number;
  /** Des paupières lourdes au repos : part couverte, pente. */
  paupiere?: readonly [number, number];
  poils: Couleur;
  trait: Couleur;
  /** Le blanc de l'œil, seulement montré quand l'œil s'écarquille, sauf `iris` : toujours montré (Roi gobelin). */
  blanc?: Couleur;
  iris?: readonly [blancX: number, blancY: number, pupilleX: number, pupilleY: number];
  cils?: boolean;
  /** Deux dents qui dépassent sous la lèvre, bouche fermée aussi : écart, hauteur par rapport à la lèvre, demi-largeur, demi-hauteur. */
  lapin?: readonly [number, number, number, number];
  /** Deux crocs plantés dans la lèvre du bas : pied (x, y), pointe (x, y), épaisseurs, couleur. */
  crocs?: readonly [number, number, number, number, number, number];
  dent?: Couleur;
  /** Un visage d'écran : traits lumineux, bouche plate, yeux en chevrons au repos. */
  ecran?: Couleur;
  /** Matière de la peau : 1,3 pour l'or, sinon mate. */
  peau?: number;
  /** Pièces posées devant le visage (lunettes…), à ignorer pour trouver la peau : leur couleur dans le .glsl. */
  devant?: readonly Couleur[];
};

/** `sourire(p, te, c, r, e, coupe)` du .glsl, dit autrement. */
const arc = (cx: number, cy: number, r: number, e: number, coupe: number): Visage["bouche"] => [cx, cy - r, Math.sqrt(r * r - coupe * coupe) / 0.92, r - coupe, e];

const BASE: Visage = {
  oeil: [0.175, 1.36, 0.405, 1],
  sourcil: [0.1, 1.475, 0.26, 1.485, 0.028, 0.018],
  bouche: arc(0, 1.23, 0.11, 0.014, 0.05),
  poils: [0.13, 0.13, 0.135],
  trait: [0.1, 0.05, 0.049],
};

export const VISAGES: Readonly<Record<string, Visage>> = {
  base: BASE,
  nain: {
    place: [0.81, 0, -0.2541, 0],
    oeil: [0.17, 1.37, 0.395, 1.12],
    sourcil: [0.1, 1.485, 0.25, 1.49, 0.027, 0.018],
    bouche: arc(0, 1.235, 0.115, 0.0145, 0.047),
    boutsRonds: true,
    levre: 0.6,
    fossettes: [0.262, 1.232, 0.026, 0.024],
    poils: [0.045, 0.02, 0.011],
    trait: [0.17, 0.042, 0.03],
  },
  gobelin: {
    teint: 0.5,
    menton: 1.0,
    oeil: [0.18, 1.35, 0.395, 1],
    sourcil: [0.06, 1.415, 0.3, 1.5, 0.047, 0.026],
    bouche: arc(0, 1.2, 0.17, 0.014, 0.075),
    poils: [0.05, 0.13, 0.03],
    trait: [0.03, 0.05, 0.015],
    blanc: [0.85, 0.6, 0.05],
    iris: [0.1, 0.082, 0.028, 0.053],
    crocs: [0.12, 1.07, 0.125, 1.145, 0.03, 0.007],
  },
  chat: {
    menton: 1.1,
    oeil: [0.175, 1.375, 0.415, 1.02],
    sourcil: [0.115, 1.508, 0.25, 1.492, 0.02, 0.015],
    bouche: arc(0, 1.25, 0.105, 0.017, 0.028),
    poils: [0.011, 0.009, 0.009],
    trait: [0.035, 0.008, 0.008],
    devant: [[0.698, 0.233, 0.0465]],
  },
  parrain: {
    menton: 0.98,
    paupiere: [0.36, -0.12],
    oeil: [0.18, 1.385, 0.425, 1],
    sourcil: [0.09, 1.49, 0.28, 1.51, 0.032, 0.022],
    bouche: [0, 1.163, 0.05, 0, 0.02],
    ampleur: 2,
    poils: [0.016, 0.012, 0.011],
    trait: [0.45, 0.15, 0.11],
    devant: [[0.75, 0.38, 0.045]],
  },
  randonneur: {
    menton: 1.1,
    oeil: [0.18, 1.4, 0.41, 0.95],
    sourcil: [0.09, 1.552, 0.28, 1.6, 0.028, 0.018],
    bouche: arc(0.02, 1.27, 0.1, 0.014, 0.05),
    poils: [0.028, 0.014, 0.009],
    trait: [0.16, 0.04, 0.025],
    devant: [[0.02, 0.02, 0.02]],
  },
  coureur: {
    menton: 1.16,
    oeil: [0.175, 1.47, 0.41, 1],
    sourcil: [0.1, 1.565, 0.25, 1.6, 0.024, 0.016],
    bouche: arc(0, 1.35, 0.11, 0.014, 0.045),
    lapin: [0.03, -0.025, 0.028, 0.045],
    poils: [0.022, 0.012, 0.008],
    trait: [0.1, 0.02, 0.015],
  },
  gorille: {
    menton: 1.06,
    place: [0.84, 0, 0.252, 0.2016],
    oeil: [0.135, 1.355, 0.33, 0.82],
    sourcil: [0.055, 1.445, 0.22, 1.495, 0.032, 0.02],
    bouche: [0.01, 1.195, 0.115, 0, 0.008],
    dents: 0.072,
    poils: [0.016, 0.01, 0.008],
    trait: [0.12, 0.03, 0.025],
    devant: [[0.1, 0.1, 0.115]],
  },
  ours: {
    menton: 0.97,
    oeil: [0.17, 1.46, 0.43, 0.95],
    sourcil: [0, 1.575, 0.31, 1.575, 0.034, 0.014],
    bouche: [0, 1.183, 0.048, 0, 0.026],
    ampleur: 2,
    poils: [0.024, 0.012, 0.008],
    trait: [0.5, 0.16, 0.12],
  },
  durag: {
    moustache: 1.222,
    menton: 1.09,
    oeil: [0.18, 1.415, 0.41, 0.95],
    sourcil: [0.1, 1.55, 0.27, 1.555, 0.024, 0.015],
    sourcilDiscret: true,
    bouche: arc(0.03, 1.285, 0.095, 0.014, 0.05),
    poils: [0.026, 0.014, 0.01],
    trait: [0.12, 0.03, 0.02],
    devant: [[0.75, 0.38, 0.045]],
  },
  fee: {
    menton: 1.165,
    place: [0.8, 0, 0, 0],
    oeil: [0.17, 1.45, 0.362, 1],
    sourcil: [0.11, 1.575, 0.24, 1.575, 0.017, 0.017],
    sourcilDiscret: true,
    bouche: [0, 1.3, 0.077, -0.05, 0.016],
    poils: [0.35, 0.95, 1],
    trait: [0.35, 0.95, 1],
    ecran: [0.35, 0.95, 1],
    peau: 1,
  },
  arbitre: {
    oeil: [0.175, 1.36, 0.405, 0.95],
    sourcil: [0.08, 1.49, 0.27, 1.485, 0.024, 0.013],
    bouche: [0, 1.17, 0.05, 0, 0.011],
    ampleur: 1.9,
    poils: [0.03, 0.02, 0.015],
    trait: [0.3, 0.12, 0.1],
    cils: true,
  },
  controleur: {
    oeil: [0.17, 1.37, 0.4, 0.9],
    sourcil: [0.07, 1.47, 0.26, 1.52, 0.028, 0.02],
    bouche: [0, 1.125, 0.085, 0, 0.012],
    boucheDiscrete: true,
    poils: [0.42, 0.42, 0.44],
    trait: [0.2, 0.06, 0.04],
    devant: [[0.75, 0.62, 0.3]],
  },
  dore: { ...BASE, poils: [0.72, 0.46, 0.1], trait: [0.18, 0.066, 0.022], cils: true, peau: 1.3 },
  livreur: {
    ...BASE,
    sourcil: [0.1, 1.49, 0.26, 1.485, 0.022, 0.012],
    bouche: arc(0, 1.23, 0.12, 0.019, 0.04),
    poils: [0.04, 0.025, 0.015],
    trait: [0.55, 0.16, 0.18],
    cils: true,
    devant: [[0.92, 0.88, 0.76], [0.72, 0.06, 0.05]],
  },
  "pere-noel": { ...BASE, bouche: [0, 1.13, 0.085, 0.03, 0.014], boucheDiscrete: true, moustache: 1.165, poils: [0.93, 0.92, 0.9], trait: [0.156, 0.052, 0.042] },
  rat: {
    ampleur: 1.4,
    menton: 1.05,
    oeil: [0.165, 1.44, 0.37, 0.9],
    sourcil: [0.08, 1.56, 0.25, 1.58, 0.024, 0.016],
    bouche: [0, 1.115, 0.1, 0.02, 0.012],
    lapin: [0.026, -0.015, 0.024, 0.05],
    boucheDiscrete: true,
    poils: [0.05, 0.045, 0.05],
    trait: [0.2, 0.05, 0.05],
    devant: [[0.85, 0.42, 0.46]],
    fourrure: [0.72, 0.7, 0.7],
    moustache: 1.155,
  },
  troll: {
    teint: 0.35,
    devant: [[0.17, 0.07, 0.03], [0.42, 0.2, 0.075]],
    menton: 0.93,
    oeil: [0.15, 1.42, 0.39, 0.75],
    sourcil: [0.04, 1.53, 0.27, 1.5, 0.05, 0.03],
    bouche: arc(0, 1.13, 0.19, 0.016, 0.06),
    crocs: [0.15, 1.08, 0.17, 1.2, 0.032, 0.01],
    dent: [0.85, 0.82, 0.7],
    poils: [0.12, 0.08, 0.06],
    trait: [0.12, 0.05, 0.04],
  },
};
