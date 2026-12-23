/** La salle du fond : la table à nappe rouge, son plateau tournant, la vaisselle, le paravent où l'on épingle ses papiers, les lanternes. */
import { Maille, melange, nuance, type Couleur, type P3 } from "@/components/jeux/ville3d/briques";

export const TABLE = { rayon: 2.55, plateau: 1.55, sol: -1.9 };
/** Une place : où l'on s'assoit, l'angle vu du milieu (0 au fond, positif à droite), et vers où l'on se tourne. */
export type Place = { x: number; z: number; a: number; face: number };
/**
 * La forme de la table : ronde et large quand l'écran est large ; en longueur, tout le monde en fer à cheval, sur un téléphone tenu debout.
 * `n` : 2 pour un ovale, plus pour des côtés droits. `couvert` : de l'assiette au siège.
 */
export type Forme = { rx: number; rz: number; z0: number; n: number; plateau: { k: number; z: number }; couvert: number; places: Place[] };
export const RONDE: Forme = {
  rx: 2.55,
  rz: 2.55,
  z0: 0,
  n: 2,
  plateau: { k: 1, z: 0 },
  couvert: 0.99,
  places: Array.from({ length: 9 }, (_, i) => {
    const a = (i - 4) * 0.47;
    return { x: Math.sin(a) * 3.02, z: -Math.cos(a) * 3.02, a, face: -a * (0.72 - 0.16 * Math.abs(a)) };
  }),
};
export const LONGUE: Forme = {
  rx: 1.86,
  rz: 2.95,
  z0: -0.4,
  n: 2.7,
  plateau: { k: 0.71, z: -0.55 },
  couvert: 0.8,
  places: ([[-2.2, 0.85, -1.5, 0.55], [-2.24, -0.85, -1.4, 0.5], [-2.12, -2.5, -1.05, 0.4], [-1.13, -3.66, -0.4, 0.18], [0, -3.86, 0, 0], [1.13, -3.66, 0.4, -0.18], [2.12, -2.55, 1.05, -0.4], [2.24, -0.95, 1.4, -0.5], [2.3, 0.95, 1.5, -0.55]] as const).map(([x, z, a, face]) => ({ x, z, a, face })),
};
/** Mon assiette, au premier plan. */
export const ASSIETTE: P3 = [0, 0.045, 1.98];

const ROUGE = "#690c1b";
const LAQUE = "#2a1114";
const OR = "#dda63f";
const BLANC = "#f4f2ea";
const BLEU = "#24509f";
const TAU = Math.PI * 2;

/** Une surface tournée, peinte point par point : `couleur(a, u)`, l'angle et la hauteur, de 0 à 1. */
function tourner(m: Maille, [x, y, z]: P3, profil: readonly (readonly [number, number])[], seg: number, couleur: (a: number, u: number) => Couleur, matiere = { brille: 0.7 } as { brille?: number; braise?: number }, plis: (a: number, u: number) => number = () => 0, contour?: (a: number, r: number) => [number, number]) {
  const n = profil.length;
  const point = (i: number, j: number): P3 => {
    const a = (i / seg) * TAU;
    const [r, h] = profil[j];
    const R = r + plis(a, j / (n - 1));
    if (contour) {
      const [px, pz] = contour(a, R);
      return [px, h, pz];
    }
    return [Math.cos(a) * R, h, Math.sin(a) * R];
  };
  const debut = m.n;
  for (let j = 0; j < n; j++)
    for (let i = 0; i <= seg; i++) {
      const p = point(i, j);
      const [a, b, c, d] = [point(i - 1, j), point(i + 1, j), point(i, Math.max(0, j - 1)), point(i, Math.min(n - 1, j + 1))];
      const U = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const V = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
      let N = [V[1] * U[2] - V[2] * U[1], V[2] * U[0] - V[0] * U[2], V[0] * U[1] - V[1] * U[0]];
      const l = Math.hypot(...N);
      N = l < 1e-9 ? [0, 1, 0] : N.map((q) => q / l);
      m.peindre(couleur((i / seg) * TAU, j / (n - 1)), matiere).som(x + p[0], y + p[1], z + p[2], N[0], N[1], N[2]);
    }
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < seg; i++) {
      const a = debut + j * (seg + 1) + i;
      m.quad(a, a + seg + 1, a + seg + 2, a + 1);
    }
}
/** Une assiette blanche à filets bleus. */
function assiette(m: Maille, x: number, y: number, z: number, r: number, seg = 40) {
  const profil = [[0, 0.012], [r * 0.55, 0.012], [r * 0.7, 0.022], [r * 0.86, 0.06], [r * 0.93, 0.074], [r * 0.985, 0.082], [r, 0.078], [r * 0.97, 0.062], [r * 0.6, 0]] as const;
  tourner(m, [x, y, z], profil, seg, (a, u) => (u > 0.56 && u < 0.7 ? BLEU : u > 0.4 && u < 0.52 && Math.sin(a * 14) > 0.1 ? "#7f9fd6" : BLANC), { brille: 0.9 });
}
function bol(m: Maille, x: number, y: number, z: number, r: number) {
  const profil = [[r * 0.45, 0], [r * 0.5, r * 0.12], [r * 0.8, r * 0.38], [r * 0.97, r * 0.75], [r, r * 0.88], [r * 0.95, r * 0.88], [r * 0.86, r * 0.62]] as const;
  tourner(m, [x, y, z], profil, 28, (a, u) => (u > 0.6 && u < 0.7 ? BLEU : u > 0.25 && u < 0.6 && Math.sin(a * 9 + u * 6) > 0.45 ? BLEU : BLANC), { brille: 0.9 });
}

/** Où est l'assiette de quelqu'un : devant lui, vers le milieu ; `cote` la décale le long du bord, `loin` vers le milieu. */
export const devant = (f: Forme, p: Place, cote = 0, loin = 0): [number, number] => [p.x - Math.sin(p.a) * (f.couvert + loin) + Math.cos(p.a) * cote, p.z + Math.cos(p.a) * (f.couvert + loin) + Math.sin(p.a) * cote];

/** La table, sa nappe à plis, le socle du plateau, les couverts de chacun. */
export function table(f: Forme) {
  const m = new Maille();
  const R = TABLE.rayon;
  const puissance = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / f.n);
  const contour = (a: number, r: number): [number, number] => [(puissance(Math.cos(a)) * f.rx * r) / R, f.z0 + (puissance(Math.sin(a)) * f.rz * r) / R];
  // Le dessus : plus clair sous les lanternes, un galon doré au bord.
  tourner(m, [0, 0, 0], [[0, 0], [0.8, 0], [1.6, 0], [R * 0.86, 0], [R * 0.9, 0.002], [R * 0.93, 0.002], [R * 0.985, -0.006]], 96, (_a, u) => (u > 0.6 && u < 0.88 ? (u > 0.7 ? "#c98a34" : ROUGE) : nuance(ROUGE, 1.12 - u * 0.2)), { brille: 0.12 }, undefined, contour);
  const plis = (a: number, u: number) => u * u * (0.075 * Math.sin(a * 17) + 0.05 * Math.sin(a * 9 + 1.3));
  tourner(m, [0, 0, 0], [[R * 0.985, -0.006], [R, -0.025], [R + 0.015, -0.12], [R + 0.03, -0.4], [R + 0.05, -0.8], [R + 0.08, -1.2]], 200, (a, u) => nuance(ROUGE, (0.86 - u * 0.34) * (1 + 0.22 * Math.sin(a * 17) * u)), { brille: 0.1 }, plis, contour);
  // Le socle du plateau
  m.peindre(LAQUE, { brille: 0.8 }).tour(0, 0, f.plateau.z, [[0.9 * f.plateau.k, 0], [0.86 * f.plateau.k, 0.05], [0.8 * f.plateau.k, 0.09]], 40);
  for (const p of f.places) {
    const [x, z] = devant(f, p);
    assiette(m, x, 0.004, z, 0.29, 28);
    // Une tasse, à côté
    const [tx, tz] = devant(f, p, 0.43, -0.05);
    tourner(m, [tx, 0.004, tz], [[0.05, 0], [0.085, 0.03], [0.1, 0.1], [0.104, 0.13], [0.094, 0.13], [0.09, 0.1], [0, 0.1]], 18, (_a, u) => (u > 0.75 ? "#b5762c" : u > 0.42 && u < 0.6 ? BLEU : BLANC), { brille: 0.9 });
  }
  assiette(m, ASSIETTE[0], 0.004, ASSIETTE[2], 0.5, 56);
  // Mes baguettes et ma tasse
  m.poser(0.72, 0.03, 1.86, { ry: -0.2 }, () => {
    m.peindre("#5b1a17", { brille: 0.7 });
    for (const x of [0, 0.055]) m.tube([[x, 0, -0.42], [x * 0.9, 0, 0.42]], (u) => 0.017 - u * 0.006, 8);
    m.peindre(OR, { brille: 0.8 });
    for (const x of [0, 0.055]) m.tube([[x, 0, -0.43], [x, 0, -0.36]], 0.0185, 8);
    m.peindre(BLANC, { brille: 0.9 }).boite(0.027, -0.012, 0.2, 0.1, 0.014, 0.035, 0.012, "");
  });
  tourner(m, [-0.76, 0.004, 1.72], [[0.075, 0], [0.12, 0.04], [0.145, 0.14], [0.15, 0.19], [0.138, 0.19], [0.13, 0.15], [0, 0.15]], 28, (a, u) => (u > 0.75 ? "#b5762c" : u > 0.42 && u < 0.62 ? BLEU : u < 0.42 && Math.sin(a * 8) > 0.5 ? "#7f9fd6" : BLANC), { brille: 0.9 });
  return m;
}

/** Le biscuit déjà ouvert de quelqu'un, et son papier qu'il cache. */
export function biscuitOuvert() {
  const m = new Maille();
  const croute = (a0: number, a1: number, lace: number, dx: number) =>
    m.poser(dx, 0.07, 0, { ry: lace, rx: 0.5 }, () => {
      m.peindre("#d8983f", { brille: 0.4 }).nappe((u, v) => {
        const a = a0 + (a1 - a0) * u;
        const b = (v - 0.5) * 2.4;
        const r = 0.13 * (1 + 0.06 * Math.sin(u * 19 + v * 11));
        return [Math.cos(a) * r * Math.cos(b * 0.6), Math.sin(b) * 0.09, Math.sin(a) * r];
      }, 10, 6, (u, v) => melange("#e8b25c", "#a8642a", Math.abs(v - 0.5) * 1.6 + (u > 0.85 ? 0.2 : 0)));
    });
  croute(0.2, 2.6, 0.4, -0.08);
  croute(3.4, 5.9, -0.5, 0.09);
  return m;
}
/** Un petit papier posé, un peu courbé : crème d'un côté, rouge de l'autre. */
export function petitPapier(face: Couleur) {
  return new Maille().peindre(face, { brille: 0.08 }).nappe((u, v) => [(u - 0.5) * 0.4, 0.02 + 0.05 * (u - 0.5) ** 2 * 4, (v - 0.5) * 0.14], 8, 1);
}

function brioche(m: Maille, x: number, y: number, z: number, r: number) {
  tourner(m, [x, y, z], [[r * 0.7, 0], [r * 0.98, r * 0.22], [r, r * 0.45], [r * 0.82, r * 0.82], [r * 0.4, r * 1.06], [r * 0.12, r * 1.16], [0, r * 1.1]], 22, (_a, u) => melange("#fff8ea", "#ecd7b2", Math.max(0, u - 0.6)), { brille: 0.25 }, (a, u) => (u > 0.5 && u < 0.95 ? r * 0.05 * Math.sin(a * 9) : 0));
}
function clementine(m: Maille, x: number, y: number, z: number, r: number) {
  m.peindre("#f08a1d", { brille: 0.5 }).boule(x, y, z, r, r * 0.88, r, 18);
  m.peindre("#3f7d35", { brille: 0.4 }).boule(x + 0.02, y + r * 0.9, z, 0.035, 0.01, 0.018, 8);
}

/** Le plateau qui tourne : six plats, un par jour, et la théière au milieu. Les noms des jours se posent sur le bord. */
export function plateau() {
  const m = new Maille();
  const R = TABLE.plateau;
  tourner(m, [0, 0.1, 0], [[0, 0.05], [0.42, 0.05], [0.44, 0.05], [1.18, 0.05], [1.2, 0.055], [1.225, 0.055], [1.235, 0.05], [R - 0.06, 0.012], [R - 0.05, 0.016], [R - 0.01, 0.008], [R, -0.02], [R - 0.05, -0.05], [0.7, -0.05]], 96, (_a, u) => {
    const j = Math.round(u * 12);
    return j === 4 || j === 5 || j === 8 || j === 9 || j === 10 ? OR : j < 4 ? "#4c1a1c" : LAQUE;
  }, { brille: 0.85 });
  // La théière
  tourner(m, [0, 0.15, 0], [[0.16, 0], [0.19, 0.02], [0.27, 0.12], [0.285, 0.2], [0.24, 0.3], [0.15, 0.345], [0.155, 0.36], [0.1, 0.39], [0.03, 0.405], [0.028, 0.42], [0.045, 0.445], [0.03, 0.475], [0, 0.48]], 36, (a, u) => (u > 0.46 && u < 0.56 ? BLEU : u > 0.15 && u < 0.4 && Math.sin(a * 7 + u * 5) > 0.55 ? BLEU : u > 0.8 ? BLEU : BLANC), { brille: 0.95 });
  m.peindre(BLANC, { brille: 0.95 }).tube([[0.25, 0.27, 0], [0.36, 0.32, 0], [0.42, 0.44, 0], [0.47, 0.5, 0]], (u) => 0.055 - u * 0.025, 12);
  m.peindre("#8a5a2b", { brille: 0.4 }).tube(Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * Math.PI) * 0.22, 0.47 + Math.sin((i / 12) * Math.PI) * 0.26, 0]), 0.018, 8);
  const plat = (k: number, f: () => void) => {
    const a = (k / 6) * TAU;
    m.poser(Math.sin(a) * 0.83, 0.15, Math.cos(a) * 0.83, { ry: a }, f);
  };
  // 0 : panier vapeur et brioches
  plat(0, () => {
    tourner(m, [0, 0, 0], [[0.3, 0], [0.33, 0.01], [0.33, 0.07], [0.325, 0.08], [0.33, 0.09], [0.33, 0.15], [0.3, 0.155], [0.295, 0.08], [0, 0.08]], 32, (a, u) => (u > 0.8 ? "#d9b378" : Math.sin(a * 40) > 0 ? "#c4914c" : "#b57f3c"), { brille: 0.25 });
    for (let i = 0; i < 4; i++) brioche(m, Math.cos(i * 1.57 + 0.4) * 0.145, 0.09, Math.sin(i * 1.57 + 0.4) * 0.145, 0.115);
  });
  // 1 : pyramide de clémentines
  plat(1, () => {
    assiette(m, 0, 0, 0, 0.34, 32);
    for (let i = 0; i < 5; i++) clementine(m, Math.cos(i * 1.257) * 0.155, 0.12, Math.sin(i * 1.257) * 0.155, 0.095);
    clementine(m, 0, 0.13, 0, 0.09);
    for (let i = 0; i < 3; i++) clementine(m, Math.cos(i * 2.09 + 0.5) * 0.085, 0.25, Math.sin(i * 2.09 + 0.5) * 0.085, 0.088);
    clementine(m, 0, 0.375, 0, 0.085);
  });
  // 2 : raviolis en rond
  plat(2, () => {
    assiette(m, 0, 0, 0, 0.35, 32);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      m.poser(Math.cos(a) * 0.185, 0.03, Math.sin(a) * 0.185, { ry: -a + 0.5 }, () => {
        m.peindre("#f3dcae", { brille: 0.6 }).nappe((u, v) => {
          const t = (u - 0.5) * 2;
          const h = Math.sqrt(Math.max(0, 1 - t * t));
          const b = (v - 0.5) * Math.PI;
          return [t * 0.095, Math.cos(b) * h * 0.085 + 0.012 * Math.sin(u * 40) * Math.cos(b), Math.sin(b) * h * 0.055];
        }, 14, 6, (u, v) => (Math.abs(v - 0.5) < 0.1 ? "#fbeccb" : "#e9c98c"));
      });
    }
    bol(m, 0, 0.02, 0, 0.09);
    m.peindre("#3a1408", { brille: 1 }).tour(0, 0.085, 0, [[0.08, 0], [0, 0]], 16);
  });
  // 3 : bol de nouilles et ses baguettes
  plat(3, () => {
    bol(m, 0, 0, 0, 0.32);
    m.peindre("#c9792a", { brille: 0.9 }).tour(0, 0.2, 0, [[0.29, 0], [0, 0.015]], 28);
    m.peindre("#f4d489", { brille: 0.5 });
    for (let k = 0; k < 7; k++) m.tube(Array.from({ length: 26 }, (_, i) => [Math.cos(i * 0.5 + k) * (0.06 + k * 0.026) + Math.sin(k * 3) * 0.02, 0.215 + 0.022 * Math.sin(i * 0.9 + k * 2), Math.sin(i * 0.5 + k) * (0.06 + k * 0.026)]), 0.013, 5);
    m.peindre("#fffaf0", { brille: 0.7 }).boule(0.12, 0.235, 0.06, 0.085, 0.04, 0.07, 14);
    m.peindre("#f59a1a", { brille: 0.8 }).boule(0.12, 0.262, 0.06, 0.045, 0.025, 0.04, 12);
    m.peindre("#4f9a3c").boule(-0.1, 0.24, 0.1, 0.05, 0.015, 0.03, 8).boule(-0.13, 0.24, 0.02, 0.04, 0.015, 0.03, 8);
    m.peindre("#7a1d18", { brille: 0.7 }).tube([[-0.3, 0.3, -0.12], [0.36, 0.34, -0.2]], 0.014, 7).tube([[-0.3, 0.3, -0.16], [0.36, 0.34, -0.26]], 0.014, 7);
  });
  // 4 : des rouleaux dorés, en tas
  plat(4, () => {
    assiette(m, 0, 0, 0, 0.35, 32);
    m.peindre("#c7772a", { brille: 0.55 });
    const rouleau = (x: number, y: number, z: number, r: number) => m.poser(x, y, z, { ry: r }, () => void m.tube([[-0.165, 0, 0], [-0.15, 0, 0], [0.15, 0, 0], [0.165, 0, 0]], (u) => (u === 0 || u === 1 ? 0.02 : 0.05), 12));
    for (let i = 0; i < 4; i++) rouleau(0, 0.075, -0.16 + i * 0.105, 0.05);
    m.peindre("#d98a35", { brille: 0.55 });
    for (let i = 0; i < 3; i++) rouleau(0.01, 0.16, -0.105 + i * 0.105, -0.08);
    m.peindre("#b8641f", { brille: 0.55 });
    rouleau(0, 0.245, 0, 0.3);
    m.peindre("#4f9a3c").boule(0.2, 0.09, 0.14, 0.09, 0.03, 0.06, 9).boule(-0.2, 0.09, 0.13, 0.08, 0.03, 0.05, 9);
  });
  // 5 : le dernier ravioli, tout seul sur sa grande assiette
  plat(5, () => {
    assiette(m, 0, 0, 0, 0.35, 32);
    m.peindre("#f3dcae", { brille: 0.6 }).nappe((u, v) => {
      const t = (u - 0.5) * 2;
      const h = Math.sqrt(Math.max(0, 1 - t * t));
      const b = (v - 0.5) * Math.PI;
      return [t * 0.12, 0.02 + Math.cos(b) * h * 0.11, Math.sin(b) * h * 0.07];
    }, 16, 6);
  });
  return m;
}

/** Le paravent : trois panneaux laqués en accordéon, cinq papiers par panneau. */
export const PARAVENT = { z: -4.9, y: 0.05, l: 1.62, h: 4.3, pli: 0.2 };
export const NB_CASES = 15;
/** Où s'épingle le papier `n` : au milieu de sa case, avec l'angle de son panneau. */
export function casePapier(n: number): { p: P3; ry: number; l: number; h: number } {
  const colonne = n % 3;
  const rang = Math.floor(n / 3);
  const c = colonne - 1;
  const ry = c === 0 ? 0 : -c * PARAVENT.pli;
  const x = c * (PARAVENT.l * 0.5 + (PARAVENT.l * Math.cos(PARAVENT.pli)) / 2);
  const z = PARAVENT.z + (c === 0 ? 0 : (Math.sin(PARAVENT.pli) * PARAVENT.l) / 2);
  return { p: [x + Math.sin(ry) * 0.06, PARAVENT.y + PARAVENT.h - 0.56 - rang * 0.78, z + Math.cos(ry) * 0.06], ry, l: 1.3, h: 0.605 };
}
export function salle() {
  const m = new Maille();
  const S = TABLE.sol;
  // Le parquet, sombre, plus clair autour de la table
  for (let i = -16; i < 16; i++) m.peindre(nuance("#3b1d17", 0.85 + 0.3 * Math.abs(Math.sin(i * 12.9))), { brille: 0.35 }).boite(i * 0.72 + 0.36, S - 0.05, 8, 0.352, 0.05, 17, 0, "x-x+y-z-");
  // Un grand tapis sous la table, bleu nuit à galons
  tourner(m, [0, S + 0.012, -0.3], [[0.02, 0], [3.1, 0], [3.2, 0], [3.3, 0], [3.42, 0], [4.05, 0], [4.15, 0], [4.25, 0]], 96, (a, u) => {
    const j = Math.round(u * 7);
    return j === 2 || j === 6 ? "#b98a3c" : j === 4 || j === 5 ? (Math.sin(a * 48) > 0 ? "#3f1019" : "#4a141d") : "#112536";
  }, { brille: 0.06 });
  // Le mur du fond : un vert profond, une plinthe, une cimaise dorée
  m.peindre("#0f403d", { brille: 0.15 }).boite(0, 3, -6.6, 13, 5, 0.2, 0, "z-x-x+y-");
  m.peindre("#0b2f2e", { brille: 0.2 }).boite(0, S + 0.85, -6.38, 13, 0.85, 0.08, 0, "z-y-");
  m.peindre(OR, { brille: 0.6 }).boite(0, S + 1.72, -6.33, 13, 0.035, 0.05, 0, "z-");
  for (let x = -12.5; x < 13; x += 1.25) if (Math.abs(x) > 1) m.peindre("#0d3836", { brille: 0.2 }).boite(x, S + 0.85, -6.27, 0.5, 0.6, 0.03, 0, "z-");
  // Deux fenêtres rondes à croisillons, la nuit derrière
  for (const x of [-5.1, 5.1]) {
    const [y, R] = [2.35, 1.42];
    const rond = (r: number, z: number) => m.poser(x, y, z, { rx: Math.PI / 2 }, () => void m.tour(0, 0, 0, [[r, 0], [0, 0.001]], 48));
    m.peindre("#1b2d5e", { braise: 0.3 });
    rond(R, -6.36);
    m.peindre("#f7e3b0", { braise: 0.8 }).boule(x + (x < 0 ? 0.45 : -0.5), y + 0.5, -6.35, 0.26, 0.26, 0.02, 24);
    const bois = "#4a1a14";
    m.peindre(bois, { brille: 0.5 });
    const anneau = (r: number, e: number) => m.tube(Array.from({ length: 49 }, (_, i) => [x + Math.cos((i / 48) * TAU) * r, y + Math.sin((i / 48) * TAU) * r, -6.3]), e, 8);
    anneau(R, 0.1);
    anneau(0.52, 0.045);
    for (let k = -2; k <= 2; k++) {
      const d = k * 0.5;
      const long = Math.sqrt(R * R - d * d);
      const trou = Math.abs(d) < 0.52 ? Math.sqrt(0.52 * 0.52 - d * d) : 0;
      for (const [a, b] of trou ? [[-long, -trou], [trou, long]] : [[-long, long]]) {
        m.boite(x + d, y + (a + b) / 2, -6.3, 0.032, (b - a) / 2, 0.035, 0, "z-");
        m.boite(x + (a + b) / 2, y + d, -6.3, (b - a) / 2, 0.032, 0.035, 0, "z-");
      }
    }
  }
  // Deux plantes en pot, pour les secrets
  for (const x of [-3.55, 3.6]) {
    tourner(m, [x, S, -5.5], [[0.28, 0], [0.42, 0.25], [0.44, 0.6], [0.4, 0.72], [0.36, 0.72], [0.34, 0.6]], 28, (a, u) => (u > 0.55 && u < 0.7 ? BLEU : Math.sin(a * 6 + u * 9) > 0.6 ? BLEU : BLANC), { brille: 0.9 });
    for (let k = 0; k < 11; k++) {
      const a = k * 2.4;
      const l = 0.75 + (k % 4) * 0.22;
      m.peindre(nuance("#2f7a45", 0.75 + (k % 3) * 0.2), { brille: 0.35 }).nappe((u, v) => {
        const e = Math.sin(u * Math.PI) ** 0.7 * 0.1 * (v - 0.5) * 2;
        const r = u * l * 0.62;
        return [x + Math.cos(a) * r - Math.sin(a) * e, S + 0.68 + Math.sin(u * 1.9) * l * 1.15, -5.5 + Math.sin(a) * r + Math.cos(a) * e];
      }, 8, 2);
    }
  }
  return m;
}
/** Le paravent, derrière la table. */
export function paravent() {
  const m = new Maille();
  const S = TABLE.sol;
  const { l, h, y, z, pli } = PARAVENT;
  for (const c of [-1, 0, 1]) {
    const ry = c === 0 ? 0 : -c * pli;
    const x = c * (l * 0.5 + (l * Math.cos(pli)) / 2);
    m.poser(x, y, z + (c === 0 ? 0 : (Math.sin(pli) * l) / 2), { ry }, () => {
      const bas = S - y;
      m.peindre("#6d1420", { brille: 0.7 }).boite(0, h / 2 + 0.06, 0, l / 2, h / 2 + 0.12, 0.035, 0, "");
      m.peindre("#3a0d14", { brille: 0.7 });
      for (const s of [-1, 1]) m.boite((s * l) / 2, (h + bas) / 2, 0, 0.05, (h - bas) / 2 + 0.12, 0.06, 0.02, "");
      m.boite(0, h + 0.18, 0, l / 2, 0.06, 0.06, 0.02, "").boite(0, -0.06, 0, l / 2, 0.06, 0.06, 0.02, "");
      m.peindre("#5a101b", { brille: 0.6 }).boite(0, bas / 2 - 0.1, 0, l / 2, -bas / 2, 0.03, 0, "");
      m.peindre(OR, { brille: 0.7 });
      for (const s of [-1, 1]) m.boite((s * l) / 2, h + 0.3, 0, 0.055, 0.045, 0.065, 0.02, "");
      // Les cases vides, à peine marquées
      for (let r = 0; r < 5; r++) {
        const cy = h - 0.56 - r * 0.78;
        m.peindre("#85212c", { brille: 0.35 }).boite(0, cy, 0.036, 0.65, 0.3025, 0.004, 0, "z-");
        m.peindre("#5c0f1a", { brille: 0.5 }).boite(0, cy, 0.04, 0.63, 0.2825, 0.004, 0, "z-");
      }
    });
  }
  return m;
}

/** Le grand paravent de la collection : autant de battants que de colonnes, posé en accordéon. */
export type Mural = { cols: number; rangs: number; portrait?: boolean };
const PAS = { x: 1.6, y: 0.765 };
export const MURAL = { z: -4.3, bas: -1.45, pli: 0.09, l: 1.5, h: 1.5 / (1240 / 580) };
/** Le haut et la demi-largeur du grand paravent. */
export const mesures = ({ cols, rangs }: Mural) => ({ haut: MURAL.bas + rangs * PAS.y + 0.18, demi: (cols * PAS.x) / 2 });
export function caseMurale(n: number, M: Mural): { p: P3; ry: number; l: number; h: number } {
  const c = n % M.cols;
  const ry = (c % 2 ? -1 : 1) * MURAL.pli;
  return { p: [(c - (M.cols - 1) / 2) * PAS.x + Math.sin(ry) * 0.06, MURAL.bas + (M.rangs - Math.floor(n / M.cols) - 0.5) * PAS.y + 0.06, MURAL.z + 0.06], ry, l: MURAL.l, h: MURAL.h };
}
export function mural(M: Mural) {
  const m = new Maille();
  const { haut } = mesures(M);
  const [y, h] = [(haut + MURAL.bas) / 2, (haut - MURAL.bas) / 2 + 0.06];
  for (let c = 0; c < M.cols; c++)
    m.poser((c - (M.cols - 1) / 2) * PAS.x, 0, MURAL.z, { ry: (c % 2 ? -1 : 1) * MURAL.pli }, () => {
      m.peindre("#2c0f15", { brille: 0.7 }).boite(0, y, -0.02, PAS.x / 2, h, 0.035, 0, "");
      m.peindre("#3a0d14", { brille: 0.7 });
      for (const s of [-1, 1]) m.boite((s * PAS.x) / 2, y, 0, 0.045, h + 0.05, 0.06, 0.02, "");
      m.boite(0, haut + 0.06, 0, PAS.x / 2, 0.055, 0.065, 0.02, "").boite(0, MURAL.bas - 0.06, 0, PAS.x / 2, 0.055, 0.065, 0.02, "");
      m.peindre(OR, { brille: 0.7 });
      for (const s of [-1, 1]) m.boite((s * PAS.x) / 2, haut + 0.16, 0, 0.05, 0.045, 0.065, 0.02, "").boite((s * PAS.x) / 2, MURAL.bas - 0.3, 0, 0.035, 0.18, 0.04, 0.02, "");
    });
  // La plaque du compte, au milieu du linteau
  m.peindre(OR, { brille: 0.8 }).boite(0, haut + 0.06, MURAL.z + 0.16, 0.52, 0.17, 0.03, 0.02, "");
  m.peindre("#2a1114", { brille: 0.7 }).boite(0, haut + 0.06, MURAL.z + 0.185, 0.485, 0.135, 0.02, 0.01, "");
  return m;
}
/** Le mur de gauche (-1) ou de droite (1), qu'on voit quand la caméra se penche. */
export function murDeCote(c: -1 | 1) {
  const m = new Maille();
  const S = TABLE.sol;
  const x = c * 9.2;
  m.peindre("#0f403d", { brille: 0.15 }).boite(x, 3, 3, 0.2, 5, 9.6, 0, "y+y-z-");
  m.peindre("#0b2f2e", { brille: 0.2 }).boite(x - c * 0.22, S + 0.85, 3, 0.08, 0.85, 9.6, 0, "y-z-");
  return m.peindre(OR, { brille: 0.6 }).boite(x - c * 0.27, S + 1.72, 3, 0.05, 0.035, 9.6, 0, "z-");
}
/** La punaise dorée d'un papier épinglé. */
export const punaise = () => new Maille().peindre("#f0bf52", { brille: 0.9 }).boule(0, 0, 0.02, 0.035, 0.035, 0.028, 12);

/** Une lanterne en papier, pendue par le haut (l'origine). */
export function lanterne(couleur: string, large = 1) {
  const m = new Maille();
  m.peindre("#241012").tube([[0, 4, 0], [0, 0, 0]], 0.012, 5);
  const profil: [number, number][] = [];
  for (let i = 0; i <= 26; i++) {
    const u = i / 26;
    const r = (0.2 + Math.sin(u * Math.PI) ** 0.6 * 0.27) * large;
    profil.push([r - (i % 2 ? 0.014 : 0), -0.09 - (1 - u) * 0.62]);
  }
  tourner(m, [0, 0, 0], profil, 32, (_a, u) => melange(nuance(couleur, 0.8), melange(couleur, "#ffe2a0", 0.55), Math.sin(u * Math.PI) ** 2), { brille: 0.15, braise: 0.42 });
  m.peindre(OR, { brille: 0.8 }).tour(0, -0.1, 0, [[0.22 * large, 0], [0.22 * large, 0.05], [0.05, 0.1]], 24).tour(0, -0.76, 0, [[0.06, 0], [0.2 * large, 0.02], [0.21 * large, 0.06]], 24);
  m.peindre("#b3202c", { brille: 0.2 }).tour(0, -1.12, 0, [[0.05, 0], [0.032, 0.26], [0.045, 0.29], [0.012, 0.36]], 10);
  return m;
}
/** Le tabouret, qu'on aperçoit entre deux dossiers. */
export function tabouret() {
  const S = TABLE.sol + 0.62;
  return new Maille()
    .peindre("#7c1f22", { brille: 0.4 })
    .tour(0, 0, 0, [[0, -0.16], [0.42, -0.16], [0.46, -0.1], [0.45, -0.02], [0.36, 0.01], [0, 0.015]], 24)
    .peindre("#2d1210", { brille: 0.5 })
    .tour(0, S, 0, [[0.36, 0], [0.34, 0.05], [0.09, 0.12], [0.09, -S - 0.16]], 18);
}
