/** Les salles du musée, en plan : x de gauche à droite, z du fond (-7) à l'entrée (7). Sans navigateur. */
export type Point = { x: number; z: number };
export type Mur = { x: number; z: number; l: number; p: number };
export type Rond = Point & { r: number };
export type IdOeuvre = "gemme" | "vase" | "tableau";
export type Etape = Point & { arret?: boolean };
export type Plan = {
  nom: string;
  depart: Point;
  /** La corde qui descend de la verrière. */
  corde: Point;
  /** Des murs bas (centre, demi-largeur, demi-profondeur) : ils cachent. */
  murs: Mur[];
  colonnes: Rond[];
  bancs: Mur[];
  /** Les vraies statues, tournées vers `dir`. */
  statues: (Point & { dir: number })[];
  /** Les socles vides : dessus, on est une statue comme les autres. */
  socles: Point[];
  oeuvres: Record<IdOeuvre, Point>;
  rondes: Etape[][];
};

/** Demi-largeur et demi-profondeur d'une salle. */
export const DX = 4.5;
export const DZ = 7;

export const PLANS: Plan[] = [
  {
    nom: "La grande salle",
    depart: { x: 0, z: 6.2 },
    corde: { x: 0, z: 4.6 },
    murs: [],
    colonnes: [
      { x: -1.9, z: 2.6, r: 0.42 },
      { x: 1.9, z: 2.6, r: 0.42 },
      { x: -1.9, z: -2.6, r: 0.42 },
      { x: 1.9, z: -2.6, r: 0.42 },
    ],
    bancs: [],
    statues: [
      { x: -3.95, z: 1.6, dir: 1.4 },
      { x: 3.95, z: -1.4, dir: -1.4 },
      { x: -3.95, z: -4, dir: 1.2 },
      { x: 3.95, z: 5.2, dir: -1.8 },
      { x: -1.7, z: -6.3, dir: 0.2 },
    ],
    socles: [
      { x: 3.95, z: 1.8 },
      { x: -3.95, z: -1.2 },
      { x: 1.8, z: -6.3 },
      { x: -3.95, z: 4.8 },
    ],
    oeuvres: { vase: { x: -3.7, z: -2.6 }, gemme: { x: 0, z: 0 }, tableau: { x: 3.4, z: -5.7 } },
    rondes: [
      [
        { x: -2.8, z: -4.4, arret: true },
        { x: 2.8, z: -4.4 },
        { x: 2.8, z: 0.6, arret: true },
        { x: 2.8, z: 4.2 },
        { x: -2.8, z: 4.2, arret: true },
        { x: -2.8, z: 0 },
      ],
    ],
  },
  {
    nom: "La galerie",
    depart: { x: -3.4, z: 6 },
    corde: { x: 3.3, z: 5.4 },
    murs: [
      { x: -1.7, z: 2.6, l: 2.8, p: 0.22 },
      { x: 1.7, z: -1.9, l: 2.8, p: 0.22 },
    ],
    colonnes: [
      { x: -1.4, z: -4.6, r: 0.42 },
      { x: 0.2, z: 0.4, r: 0.42 },
    ],
    bancs: [{ x: 0.2, z: 5.2, l: 0.9, p: 0.28 }],
    statues: [
      { x: -3.95, z: 1.5, dir: 1.6 },
      { x: 3.95, z: 1.8, dir: -1.6 },
      { x: 3.95, z: -3.1, dir: -1.2 },
      { x: 0.6, z: -6.35, dir: 0 },
      { x: -3.95, z: -5.8, dir: 0.8 },
    ],
    socles: [
      { x: -1.7, z: 1.75 },
      { x: 1.8, z: -2.8 },
      { x: 3.95, z: -0.7 },
      { x: -3.95, z: -2.6 },
    ],
    oeuvres: { vase: { x: -3.7, z: -0.7 }, gemme: { x: 3.6, z: -5.9 }, tableau: { x: 3.7, z: 0.5 } },
    rondes: [
      [
        { x: -2.6, z: 4.6, arret: true },
        { x: 2.4, z: 4 },
        { x: 2.4, z: 1.2 },
        { x: -2.7, z: 0.3, arret: true },
        { x: -2.7, z: -3.8 },
        { x: 2.6, z: -4.4, arret: true },
        { x: -2.7, z: -3.8 },
        { x: -2.7, z: 0.3 },
        { x: 2.4, z: 1.2, arret: true },
        { x: 2.4, z: 4 },
      ],
    ],
  },
  {
    nom: "Les deux gardiens",
    depart: { x: 3.4, z: 6 },
    corde: { x: 0, z: 0 },
    murs: [
      { x: -2.05, z: 0, l: 0.22, p: 1.9 },
      { x: 2.05, z: 0, l: 0.22, p: 1.9 },
      { x: 0, z: -4.4, l: 1.3, p: 0.22 },
      { x: 0, z: 4.4, l: 1.3, p: 0.22 },
    ],
    colonnes: [],
    bancs: [],
    statues: [
      { x: -3.95, z: 0, dir: 1.6 },
      { x: 3.95, z: -2.2, dir: -1.6 },
      { x: 3.95, z: 3.4, dir: -1.6 },
      { x: -1.5, z: -6.35, dir: 0.2 },
      { x: -3.95, z: 4.6, dir: 1.8 },
    ],
    socles: [
      { x: 3.95, z: 0.6 },
      { x: 0.9, z: 3.55 },
      { x: -0.9, z: -3.55 },
      { x: -3.95, z: -2.8 },
      { x: 1.4, z: -6.35 },
    ],
    oeuvres: { vase: { x: 0, z: 5.6 }, gemme: { x: 0, z: -5.6 }, tableau: { x: -3.7, z: 2.3 } },
    rondes: [
      [
        { x: 3, z: 3.2, arret: true },
        { x: 3, z: -5.2 },
        { x: -2.9, z: -5.2, arret: true },
        { x: -2.9, z: -3 },
        { x: 0.9, z: -2.7 },
        { x: 3, z: -2.7 },
      ],
      [
        { x: -2.9, z: -1.4, arret: true },
        { x: -2.9, z: 5.4 },
        { x: 2.4, z: 5.4, arret: true },
        { x: 2.6, z: 2.8 },
        { x: -0.8, z: 2.7 },
        { x: -2.9, z: 2.7 },
      ],
    ],
  },
];
