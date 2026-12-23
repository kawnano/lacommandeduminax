/** Les neuf gâteaux du parcours. On part de z = 2 et on avance vers les z négatifs. Une idée par gâteau, dite par sa matière. */
import type { Fouet, Gateau, Mur, Part, Sol, V2 } from "./physique";

const HAUT = 0.62;
const rect = (x0: number, x1: number, z0: number, z1: number, sol: Sol = "biscuit", o: Partial<Part> = {}): Part => ({
  pts: [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ],
  y: 0,
  sol,
  ...o,
});
const disque = (x: number, z: number, r: number, y: number, sol: Sol = "biscuit", n = 28): Part => ({
  pts: Array.from({ length: n }, (_, i): V2 => [x + Math.cos((i / n) * Math.PI * 2) * r, z + Math.sin((i / n) * Math.PI * 2) * r]),
  y,
  sol,
});
/** Des murs qui se suivent. */
const bord = (pts: V2[], o: Partial<Mur> = {}): Mur[] => pts.slice(1).map((b, i) => ({ a: pts[i], b, r: 0.24, bas: -0.4, haut: HAUT, genre: "sucre", ...o }));
const gelee = (a: V2, b: V2, o: Partial<Mur> = {}): Mur => ({ a, b, r: 0.38, bas: -0.4, haut: 0.95, gelee: true, genre: "gelee", ...o });
const plot = (x: number, z: number, r = 0.55, o: Partial<Mur> = {}): Mur => ({ a: [x, z], b: [x, z], r, bas: -0.2, haut: 0.95, gelee: true, genre: "gelee", ...o });
const meringue = (x: number, z: number, r = 0.6, o: Partial<Mur> = {}): Mur => plot(x, z, r, { gelee: false, genre: "meringue", haut: 0.85, ...o });
const bougie = (x: number, z: number, y: number): Mur => ({ a: [x, z], b: [x, z], r: 0.2, bas: y - 0.1, haut: y + 1.7, genre: "bougie" });
const fouet = (x: number, z: number, long: number, vitesse: number, phase = 0): Fouet => ({ x, z, long, r: 0.24, bas: 0.05, haut: 0.75, vitesse, phase });

/** Une rampe de gaufre qui monte de `y0` à `y1` en allant vers les z négatifs. */
const rampe = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number): Part => rect(x0, x1, z0, z1, "biscuit", { y: y0, pente: [0, (y1 - y0) / (z1 - z0)], ref: [0, z0] });

export const GATEAUX: Gateau[] = [
  {
    nom: "Le boudoir",
    par: 2,
    depart: [0, 0],
    trou: { x: 0, z: -13, y: 0 },
    chemin: [
      [0, 0],
      [0, -13],
    ],
    parts: [rect(-2.6, 2.6, 2, -15.4)],
    murs: [
      ...bord([
        [-2.6, 2],
        [2.6, 2],
        [2.6, -15.4],
        [-2.6, -15.4],
        [-2.6, 2],
      ]),
      meringue(0, -7, 0.7),
    ],
    fouets: [],
  },
  {
    nom: "La gelée",
    par: 2,
    depart: [0, 0],
    trou: { x: 9.6, z: -12.6, y: 0 },
    chemin: [
      [0, 0],
      [0, -12.4],
      [9.6, -12.6],
    ],
    parts: [rect(-2.4, 2.4, 2, -10), rect(-2.4, 12, -10, -15)],
    murs: [
      ...bord([
        [2.4, -10],
        [2.4, 2],
        [-2.4, 2],
        [-2.4, -11.4],
      ]),
      ...bord([
        [1.4, -15],
        [12, -15],
        [12, -10],
        [2.4, -10],
      ]),
      gelee([-2.3, -11.4], [1.3, -15]),
    ],
    fouets: [],
  },
  {
    nom: "Les dragées",
    par: 3,
    depart: [0, 0],
    trou: { x: 0, z: -17, y: 0 },
    chemin: [
      [0, 0],
      [0, -17],
    ],
    parts: [
      {
        y: 0,
        sol: "biscuit",
        pts: [
          [-2, 2],
          [2, 2],
          [4.6, -3],
          [4.6, -15],
          [2.4, -19.4],
          [-2.4, -19.4],
          [-4.6, -15],
          [-4.6, -3],
        ],
      },
    ],
    murs: [
      ...bord([
        [-2, 2],
        [2, 2],
        [4.6, -3],
        [4.6, -15],
        [2.4, -19.4],
        [-2.4, -19.4],
        [-4.6, -15],
        [-4.6, -3],
        [-2, 2],
      ]),
      plot(-1.7, -5),
      plot(1.7, -5),
      plot(-3.2, -8.2),
      plot(0, -8.2),
      plot(3.2, -8.2),
      plot(-1.7, -11.4),
      plot(1.7, -11.4),
      plot(0, -14.2, 0.5),
    ],
    fouets: [],
  },
  {
    nom: "Le fouet",
    par: 3,
    depart: [0, 0],
    trou: { x: 0, z: -18, y: 0 },
    chemin: [
      [0, 0],
      [0, -18],
    ],
    parts: [rect(-2.6, 2.6, 2, -20.4)],
    murs: bord([
      [-2.6, 2],
      [2.6, 2],
      [2.6, -20.4],
      [-2.6, -20.4],
      [-2.6, 2],
    ]),
    fouets: [fouet(0, -7, 2, 1.7), fouet(0, -13, 2, -2.2, 0.8)],
  },
  {
    nom: "La rivière",
    par: 3,
    depart: [0, 0],
    trou: { x: 0, z: -20.4, y: 0 },
    chemin: [
      [0, 0],
      [0, -20.4],
    ],
    parts: [rect(-2.6, 5.4, 2, -6), rampe(-1.5, 1.5, -6, -9, 0, 1.25), rect(3.5, 4.8, -6, -13.4), rect(-3, 5.4, -13.4, -23)],
    murs: [
      ...bord([
        [-1.5, -6],
        [-2.6, -6],
        [-2.6, 2],
        [5.4, 2],
        [5.4, -6],
      ]),
      ...bord([
        [1.5, -6],
        [3.2, -6],
      ]),
      ...bord([
        [5.4, -13.4],
        [5.4, -23],
        [-3, -23],
        [-3, -13.4],
      ]),
      meringue(2.4, -17.4, 0.7),
    ],
    fouets: [],
  },
  {
    nom: "Le glaçage",
    par: 3,
    depart: [0, 0],
    trou: { x: 3.4, z: -19, y: 0 },
    chemin: [
      [0, 0],
      [-1.5, -10],
      [3.4, -19],
    ],
    parts: [rect(-2.2, 2.2, 2, -4), rect(-5, 6, -4, -21.6, "glacage"), { ...disque(3.4, -19, 2.1, 0.01) }],
    murs: [
      ...bord([
        [-2.2, -4],
        [-2.2, 2],
        [2.2, 2],
        [2.2, -4],
      ]),
      ...bord([
        [-5, -4],
        [-2.2, -4],
      ]),
      ...bord([
        [2.2, -4],
        [6, -4],
        [6, -9],
      ]),
      gelee([1.6, -9.4], [5.6, -12.4]),
      gelee([-4.7, -13], [-2.4, -17]),
      ...bord([
        [6, -21.6],
        [-1.4, -21.6],
      ]),
    ],
    fouets: [],
  },
  {
    nom: "Le caramel",
    par: 3,
    depart: [0, 0],
    trou: { x: 0, z: -18.4, y: 0 },
    chemin: [
      [0, 0],
      [0, -18.4],
    ],
    parts: [rect(-3, 3, 2, -21), rect(-2.8, 2.8, -4.6, -6.8, "caramel", { y: 0.02 }), rect(-2.8, 2.8, -11.4, -13.8, "caramel", { y: 0.02 }), { ...disque(-1.9, -17.4, 0.9, 0.02, "chantilly", 14) }],
    murs: [
      ...bord([
        [-3, 2],
        [3, 2],
        [3, -21],
        [-3, -21],
        [-3, 2],
      ]),
      plot(-1.5, -9.2, 0.5),
      plot(1.5, -9.2, 0.5),
      meringue(1.3, -16, 0.5),
    ],
    fouets: [],
  },
  {
    nom: "L'anniversaire",
    par: 3,
    depart: [0, 0.6],
    trou: { x: 0, z: -13.6, y: 0 },
    chemin: [
      [0, 0.6],
      [0, -13.6],
    ],
    parts: [disque(0, 0, 3.1, 2.3), disque(0, -2.6, 6.2, 1.15), disque(0, -7, 9.2, 0)],
    murs: [
      ...[-2.3, 2.3].map((x) => bougie(x, -0.4, 2.3)),
      ...[-3.6, -1.3, 1.3, 3.6].map((x) => bougie(x, -6 + Math.abs(x) * 0.25, 1.15)),
      ...arc(0, -7, 9, 20, 160, 9),
      ...arc(0, -7, 9, 200, 340, 9),
      plot(-3.4, -12, 0.55),
      plot(3.4, -12, 0.55),
    ],
    fouets: [],
  },
  {
    nom: "La pièce montée",
    par: 4,
    depart: [0, 0],
    trou: { x: 0, z: -26.4, y: 1.5 },
    chemin: [
      [0, 0],
      [0, -26.4],
    ],
    parts: [
      rect(-2.6, 2.6, 2, -4.4),
      rect(-1.9, 1.9, -4.7, -8.7, "biscuit", { bouge: { x: 2.4, periode: 5 } }),
      rect(-3, 3, -9, -17),
      rampe(-1.7, 1.7, -17, -21.4, 0, 1.5),
      disque(0, -25.2, 4.2, 1.5),
    ],
    murs: [
      ...bord([
        [-2.6, -4.4],
        [-2.6, 2],
        [2.6, 2],
        [2.6, -4.4],
      ]),
      ...bord([
        [-3, -9],
        [-3, -17],
        [-1.7, -17],
      ]),
      ...bord([
        [3, -9],
        [3, -17],
        [1.7, -17],
      ]),
      ...bord(
        [
          [-1.7, -17],
          [-1.7, -21.2],
        ],
        { haut: 1.9 },
      ),
      ...bord(
        [
          [1.7, -17],
          [1.7, -21.2],
        ],
        { haut: 1.9 },
      ),
      ...arc(0, -25.2, 4, 118, 422, 12, { bas: 1.1, haut: 2.15 }),
    ],
    fouets: [fouet(0, -13, 2.3, 1.9)],
  },
];

/** Un mur en arc, du premier au second angle (degrés, 90 : vers le joueur). */
function arc(x: number, z: number, r: number, de: number, a: number, n: number, o: Partial<Mur> = {}): Mur[] {
  return bord(
    Array.from({ length: n + 1 }, (_, i): V2 => {
      const u = ((de + ((a - de) * i) / n) * Math.PI) / 180;
      return [x + Math.cos(u) * r, z + Math.sin(u) * r];
    }),
    o,
  );
}

export const PAR_TOTAL = GATEAUX.reduce((s, g) => s + g.par, 0);
