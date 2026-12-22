/**
 * La salle de bal, façonnée au chargement (aucun fichier) : les murs et leurs fenêtres sur la nuit, les rideaux, les colonnes,
 * l'escalier et ses candélabres, le lustre, le parquet. Réutilisable par un autre jeu : docs/design/modeles/LISEZMOI.md.
 */
import { hex, ID, mul, norme, passer, translation, vec, type Mat, type Vec } from "@/components/jeux/matrices";

export type Forme = { v: Float32Array; idx: Uint32Array };
/** Un point : sa place, sa normale, sa couleur, sa matière. */
export const PAR_POINT = 10;
/** 0 mate, 0,45 satinée, 1 dorée, 2 lumineuse (une flamme, le ciel). */
type Matiere = number;

/** De quoi modeler des formes lisses, comme des jouets. */
export function atelier() {
  const v: number[] = [];
  const idx: number[] = [];
  const point = (M: Mat, p: Vec, n: Vec, c: Vec, br: Matiere = 0): number => {
    const [x, y, z] = passer(M, p);
    const [a, b, d] = norme(passer(M, n, 0));
    v.push(x, y, z, a, b, d, c[0], c[1], c[2], br);
    return v.length / PAR_POINT - 1;
  };
  const triangle = (a: number, b: number, c: number) => void idx.push(a, b, c);
  /** Une surface de `a` par `b` carreaux ; `f` pose chaque point (u et w de 0 à 1). */
  const grille = (a: number, b: number, f: (u: number, w: number) => number) => {
    const g: number[] = [];
    for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) g.push(f(i / a, j / b));
    for (let i = 0; i < a; i++)
      for (let j = 0; j < b; j++) {
        const k = i * (b + 1) + j;
        idx.push(g[k], g[k + b + 1], g[k + 1], g[k + 1], g[k + b + 1], g[k + b + 2]);
      }
  };
  const boule = (M: Mat, rx: number, ry: number, rz: number, c: Vec, a = 12, b = 8, br: Matiere = 0) =>
    grille(a, b, (u, w) => {
      const t = u * 2 * Math.PI;
      const f = w * Math.PI;
      const n = [Math.sin(f) * Math.cos(t), Math.cos(f), Math.sin(f) * Math.sin(t)];
      return point(M, [n[0] * rx, n[1] * ry, n[2] * rz], [n[0] / rx, n[1] / ry, n[2] / rz], c, br);
    });
  /** Un tube qui suit des points, bouts arrondis ; le rayon peut varier de 0 à 1 le long du tube. */
  const tube = (M: Mat, pts: readonly Vec[], r: number | ((u: number) => number), c: Vec, cotes = 8, br: Matiere = 0) => {
    const n = pts.length;
    const rayon = (i: number) => (typeof r === "function" ? r(i / (n - 1)) : r);
    const cadre = pts.map((_, i) => {
      const avant = pts[Math.max(0, i - 1)];
      const apres = pts[Math.min(n - 1, i + 1)];
      const t = norme([0, 1, 2].map((k) => apres[k] - avant[k]));
      const a = norme(vec(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      return [a, vec(a, t)];
    });
    grille(n - 1, cotes, (u, w) => {
      const i = Math.round(u * (n - 1));
      const t = w * 2 * Math.PI;
      const [a, b] = cadre[i];
      const q = [0, 1, 2].map((k) => a[k] * Math.cos(t) + b[k] * Math.sin(t));
      return point(M, [0, 1, 2].map((k) => pts[i][k] + q[k] * rayon(i)), q, c, br);
    });
    for (const i of [0, n - 1]) boule(mul(M, translation(pts[i][0], pts[i][1], pts[i][2])), rayon(i), rayon(i), rayon(i), c, cotes, 5, br);
  };
  /** Un profil (rayon, hauteur) tourné autour de la verticale, sur l'arc a0..a1 (0 : le fond de la salle). */
  const tourner = (M: Mat, profil: readonly Vec[], c: Vec | ((i: number) => Vec), n = 24, br: Matiere = 0, a0 = 0, a1 = 2 * Math.PI) => {
    const m = profil.length - 1;
    grille(n, m, (u, w) => {
      const i = Math.round(w * m);
      const a = a0 + (a1 - a0) * u;
      const p = profil[i];
      const q = profil[Math.max(0, i - 1)];
      const s = profil[Math.min(m, i + 1)];
      const dr = s[0] - q[0];
      const dy = s[1] - q[1];
      const l = Math.hypot(dr, dy) || 1;
      return point(M, [Math.sin(a) * p[0], p[1], -Math.cos(a) * p[0]], [(Math.sin(a) * dy) / l, -dr / l, (-Math.cos(a) * dy) / l], typeof c === "function" ? c(i) : c, br);
    });
  };
  return { point, triangle, grille, boule, tube, tourner, fin: (): Forme => ({ v: new Float32Array(v), idx: new Uint32Array(idx) }) };
}
export type Atelier = ReturnType<typeof atelier>;

const C = {
  mur: hex("#1f6a5a"),
  plinthe: hex("#17564a"),
  porte: hex("#2c7a68"),
  ivoire: hex("#f3e6cd"),
  or: hex("#efbb45"),
  rideau: hex("#d23e72"),
  cantonniere: hex("#ee7ba0"),
  cire: hex("#fff6e2"),
  cristal: hex("#dff4ff"),
  flamme: [1, 0.86, 0.5],
};
const RAYON = 8.4;
const HAUT = 6.7;
/** L'angle entre deux baies. */
const PAS = 0.47;
/** Les murs font le tour sauf devant, où est la caméra. */
const OUVERTURE = 2.12;
const mur = (a: number, r: number, y: number) => [Math.sin(a) * r, y, -Math.cos(a) * r];
const la = (p: Vec) => translation(p[0], p[1], p[2]);

/** La porte d'honneur : deux vantaux à moulures dorées, et l'horloge du bal au-dessus. */
function porte(F: Atelier, l: number, r: number, bas: number) {
  F.tube(ID, [mur(0, r - 0.05, bas), mur(0, r - 0.05, 4.1)], 0.035, C.or, 6, 1);
  for (const cote of [-1, 1]) {
    for (const [y0, y1] of [
      [bas + 0.2, 1.75],
      [1.95, 3.55],
    ]) {
      const a0 = cote * 0.022;
      const a1 = cote * (l - 0.024);
      const coins = [mur(a0, r - 0.04, y0), mur(a1, r - 0.04, y0), mur(a1, r - 0.04, y1), mur(a0, r - 0.04, y1), mur(a0, r - 0.04, y0)];
      for (let i = 0; i < 4; i++) F.tube(ID, [coins[i], coins[i + 1]], 0.028, C.or, 6, 1);
    }
    F.boule(la(mur(cote * 0.012, r - 0.14, 1.85)), 0.06, 0.06, 0.06, C.or, 10, 8, 1);
  }
  const horloge = la(mur(0, r - 0.12, 4.42));
  F.boule(horloge, 0.62, 0.62, 0.05, C.cire, 28, 10, 0.3);
  F.tube(horloge, Array.from({ length: 37 }, (_, i) => [Math.cos((i / 36) * 2 * Math.PI) * 0.63, Math.sin((i / 36) * 2 * Math.PI) * 0.63, 0]), 0.075, C.or, 8, 1);
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * 2 * Math.PI;
    const e = i % 3 ? 0.46 : 0.42;
    F.tube(horloge, [[Math.cos(t) * e, Math.sin(t) * e, 0.05], [Math.cos(t) * 0.52, Math.sin(t) * 0.52, 0.045]], i % 3 ? 0.012 : 0.022, C.plinthe, 5);
  }
  F.tube(horloge, [[0, 0, 0.07], [-0.13, 0.27, 0.07]], 0.026, C.plinthe, 6);
  F.tube(horloge, [[0, 0, 0.08], [-0.05, 0.43, 0.08]], 0.018, C.plinthe, 6);
  F.boule(mul(horloge, translation(0, 0, 0.08)), 0.045, 0.045, 0.03, C.or, 8, 6, 1);
}

function colonne(F: Atelier, a: number) {
  const M = la(mur(a, RAYON - 0.22, 0));
  F.tourner(M, [[0.26, 0], [0.26, 0.22], [0.2, 0.3], [0.17, 0.42], [0.155, 3], [0.15, HAUT - 1.35], [0.2, HAUT - 1.25], [0.28, HAUT - 1.05], [0.28, HAUT - 0.85]], C.ivoire, 14, 0.3);
  F.tourner(M, [[0.17, 0.42], [0.205, 0.46], [0.17, 0.5]], C.or, 14, 1);
  F.tourner(M, [[0.16, HAUT - 1.4], [0.215, HAUT - 1.33], [0.18, HAUT - 1.25]], C.or, 14, 1);
  // Une applique et sa flamme.
  const q = la(mur(a, RAYON - 0.5, 2.75));
  F.tube(q, [[0, -0.18, 0], [0, 0, 0]], 0.045, C.cire, 6, 0.2);
  F.boule(mul(q, translation(0, -0.22, 0)), 0.09, 0.05, 0.09, C.or, 10, 6, 1);
  F.boule(mul(q, translation(0, 0.1, 0)), 0.035, 0.085, 0.035, C.flamme, 8, 6, 2);
}

/** Une baie : la porte au milieu, des fenêtres sur la nuit autour, et leurs rideaux. */
function baie(F: Atelier, k: number) {
  const a = k * PAS;
  const milieu = k === 0;
  const l = milieu ? 0.165 : 0.128;
  const bas = milieu ? 0.6 : 1.35;
  const haut = milieu ? 3.9 : 4.1;
  const r = RAYON - 0.09;
  const arc = (u: number) => haut + Math.sin(u * Math.PI) * l * RAYON;
  // La vitre : un ciel de nuit, plus clair vers le bas.
  F.grille(20, 10, (u, w) => {
    const y = bas + (arc(u) - bas) * w;
    const h = (y - 1) / 5;
    const c = milieu ? C.porte.map((x) => x * (0.75 + 0.3 * Math.min(1, Math.abs(u - 0.5) * 14))) : [0.16 - 0.1 * h, 0.42 - 0.28 * h, 0.62 - 0.3 * h];
    return F.point(ID, mur(a - l * Math.cos(u * Math.PI), r, y), mur(a, -1, 0), c, milieu ? 0.3 : 2);
  });
  if (milieu) porte(F, l, r, bas);
  else {
    let g = (k + 7) * 97;
    const h = () => (g = (g * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 9; i++) {
      const u = 0.15 + h() * 0.7;
      const y = 2.3 + h() * 2.1;
      const t = 0.012 + h() * 0.018;
      F.boule(la(mur(a - l * Math.cos(u * Math.PI), r - 0.02, y)), t, t, t, [1, 0.97, 0.85], 6, 4, 2);
    }
  }
  if (k === 1) F.boule(la(mur(a - 0.02, r - 0.02, 3.95)), 0.33, 0.33, 0.05, [1, 0.95, 0.78], 20, 12, 2); // la lune
  const cadre = [mur(a - l, r - 0.05, bas), mur(a - l, r - 0.05, haut)];
  for (let i = 1; i < 12; i++) cadre.push(mur(a - l * Math.cos((i / 12) * Math.PI), r - 0.05, arc(i / 12)));
  cadre.push(mur(a + l, r - 0.05, haut), mur(a + l, r - 0.05, bas));
  F.tube(ID, cadre, 0.075, milieu ? C.or : C.ivoire, 8, milieu ? 1 : 0.2);
  if (!milieu) {
    F.tube(ID, [mur(a, r - 0.04, bas), mur(a, r - 0.04, arc(0.5))], 0.03, C.ivoire, 6, 0.2);
    for (const y of [2.3, 3.2, 4.1]) F.tube(ID, [mur(a - l, r - 0.04, y), mur(a, r - 0.06, y), mur(a + l, r - 0.04, y)], 0.025, C.ivoire, 6, 0.2);
    F.tube(ID, [mur(a - l - 0.02, r - 0.12, bas), mur(a + l + 0.02, r - 0.12, bas)], 0.09, C.ivoire, 8, 0.2);
  }
  // Les rideaux : des plis, serrés par une embrasse, et une cantonnière en vagues.
  for (const cote of [-1, 1]) {
    const y0 = milieu ? 0.62 : 0.12;
    const embrasse = milieu ? 1.9 : 1.7;
    F.grille(30, 22, (u, w) => {
      const y = y0 + (5.55 - y0) * w;
      const d = Math.abs(y - embrasse);
      const serre = y < embrasse ? 0.42 + 0.3 * Math.min(1, d / 1.3) : 0.42 + 0.58 * Math.min(1, Math.pow(d / 2.6, 0.8));
      const an = a + cote * (l + 0.052 - u * (milieu ? 0.125 : 0.115) * serre);
      const p = Math.sin(u * 30) * 0.07 * (0.5 + 0.5 * serre);
      const q = Math.cos(u * 30);
      const n = norme([cote * q * 0.8 * Math.cos(an) - Math.sin(an), 0.05, Math.cos(an) + cote * q * 0.8 * Math.sin(an)]);
      const o = 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(u * 30));
      return F.point(ID, mur(an, RAYON - 0.3 - p, y), n, C.rideau.map((x) => x * o), 0.25);
    });
    F.boule(la(mur(a + cote * (l + 0.028), RAYON - 0.33, embrasse)), 0.17, 0.05, 0.13, C.or, 12, 6, 1);
  }
  F.grille(40, 8, (u, w) => {
    const f = (u * 4) % 1;
    const creux = Math.sin(f * Math.PI);
    const an = a + (u - 0.5) * 2 * (l + 0.06);
    const o = 0.66 + 0.34 * Math.abs(Math.sin(w * 9 + creux * 2));
    const n = norme([(f - 0.5) * 0.7 * Math.cos(an) - Math.sin(an), Math.sin(w * 9) * 0.35 - 0.25, Math.cos(an)]);
    return F.point(ID, mur(an, RAYON - 0.42 - creux * 0.08, 5.72 - w * (0.38 + creux * 0.42)), n, C.cantonniere.map((x, i) => x * o * (i ? 0.72 : 0.9)), 0.25);
  });
  F.tube(ID, [-1, -0.5, 0, 0.5, 1].map((u) => mur(a + u * (l + 0.075), RAYON - 0.42, 5.75)), 0.06, C.or, 8, 1);
}

const CANDELABRES = [-1, 1].map((cote) => [cote * 3.05, 0, -RAYON + 2.6]);
const branche = (i: number, n: number, r: number) => [Math.cos((i / n) * 2 * Math.PI) * r, Math.sin((i / n) * 2 * Math.PI) * r];

/** L'escalier d'honneur, trois marches rondes, et ses deux candélabres. */
function escalier(F: Atelier) {
  const pied = translation(0, 0, -RAYON + 0.1);
  for (let i = 0; i < 3; i++) {
    const r = 3.5 - i * 0.62;
    const y = i * 0.2;
    F.tourner(pied, [[r, y], [r, y + 0.15], [r - 0.03, y + 0.19], [r - 0.07, y + 0.2], [0, y + 0.2]], C.ivoire, 40, 0.25, Math.PI * 0.45, Math.PI * 1.55);
    F.tourner(pied, [[r + 0.012, y + 0.1], [r + 0.03, y + 0.13], [r + 0.005, y + 0.16]], C.or, 40, 1, Math.PI * 0.45, Math.PI * 1.55);
  }
  for (const p of CANDELABRES) {
    const M = la(p);
    F.tourner(M, [[0.34, 0], [0.34, 0.08], [0.12, 0.18], [0.07, 0.4], [0.1, 0.8], [0.055, 1.2], [0.055, 1.75], [0.13, 1.85], [0, 1.88]], C.or, 14, 1);
    for (let i = 0; i < 5; i++) {
      const [x, z] = branche(i, 5, 0.42);
      F.tube(M, [[0, 1.65, 0], [x * 0.5, 1.56, z * 0.5], [x, 1.7, z], [x, 1.86, z]], 0.028, C.or, 6, 1);
      F.tube(M, [[x, 1.88, z], [x, 2.12, z]], 0.042, C.cire, 7, 0.2);
      F.boule(mul(M, translation(x, 2.24, z)), 0.035, 0.09, 0.035, C.flamme, 7, 6, 2);
    }
  }
}

/** Toute la salle en un seul bloc. */
export function salle(): Forme {
  const F = atelier();
  F.tourner(ID, [[RAYON, 0], [RAYON, 1.15], [RAYON, HAUT]], (i) => (i ? C.mur : C.plinthe), 60, 0, -OUVERTURE, OUVERTURE);
  F.tourner(ID, [[RAYON - 0.06, 0], [RAYON - 0.06, 0.95]], C.ivoire, 60, 0.2, -OUVERTURE, OUVERTURE);
  const moulure = (y: number, r: number, c: Vec, br: Matiere, recul = 0.08) => {
    const profil = Array.from({ length: 7 }, (_, i) => [RAYON - recul - Math.sin((i / 6) * Math.PI) * r, y - Math.cos((i / 6) * Math.PI) * r]);
    F.tourner(ID, profil, c, 60, br, -OUVERTURE, OUVERTURE);
  };
  moulure(0.98, 0.055, C.or, 1);
  moulure(0.12, 0.12, C.ivoire, 0.2, 0.04);
  moulure(HAUT - 0.5, 0.16, C.ivoire, 0.2);
  moulure(HAUT - 0.22, 0.08, C.or, 1);
  moulure(HAUT - 0.78, 0.05, C.or, 1);
  moulure(HAUT, 0.2, C.ivoire, 0.2);
  for (let k = -4; k <= 5; k++) colonne(F, k * PAS - PAS / 2);
  for (let k = -4; k <= 4; k++) baie(F, k);
  escalier(F);
  return F.fin();
}

/** Où brûlent les flammes des murs et des candélabres : x, y, z, taille de la lueur. */
export const FLAMMES: readonly Vec[] = [
  ...Array.from({ length: 10 }, (_, i) => [...mur((i - 4) * PAS - PAS / 2, RAYON - 0.52, 2.87), 0.55]),
  ...CANDELABRES.flatMap(([x, , z]) =>
    Array.from({ length: 5 }, (_, i) => {
      const [a, b] = branche(i, 5, 0.42);
      return [x + a, 2.26, z + b, 0.42];
    }),
  ),
];

/** Les deux couronnes du lustre : rayon, hauteur, bougies. */
const COURONNES = [
  [1.42, -2.3, 12],
  [0.86, -1.62, 8],
];
const surCouronne = (r: number, n: number, i: number) => branche(i + 0.5, n, r);
/** Les bougies du lustre, dans son repère. */
export const BOUGIES: readonly Vec[] = COURONNES.flatMap(([r, y, n]) =>
  Array.from({ length: n }, (_, i) => {
    const [x, z] = surCouronne(r, n, i);
    return [x, y + 0.5, z];
  }),
);

/** Le lustre, accroché en (0, 0, 0) ; il pend. */
export function lustre(): Forme {
  const F = atelier();
  F.tube(ID, [[0, 0, 0], [0, -1.2, 0]], 0.03, C.or, 6, 1);
  F.tourner(ID, [[0, -2.85], [0.06, -2.75], [0.14, -2.6], [0.3, -2.35], [0.24, -2.15], [0.07, -1.9], [0.09, -1.62], [0.2, -1.45], [0.1, -1.2], [0, -1.1]], C.or, 16, 1);
  F.boule(translation(0, -2.98, 0), 0.11, 0.13, 0.11, C.cristal, 10, 8, 0.8);
  for (const [r, y, n] of COURONNES) {
    F.tube(ID, Array.from({ length: 41 }, (_, i) => [Math.cos((i / 40) * 2 * Math.PI) * r, y, Math.sin((i / 40) * 2 * Math.PI) * r]), 0.045, C.or, 8, 1);
    for (let i = 0; i < n; i++) {
      const [x, z] = surCouronne(r, n, i);
      const c = x / r;
      const s = z / r;
      if (i % 2 === 0) F.tube(ID, [[c * 0.16, y - 0.15, s * 0.16], [x * 0.5, y - 0.28, z * 0.5], [x * 0.85, y - 0.14, z * 0.85], [x, y, z]], 0.03, C.or, 6, 1);
      F.tourner(translation(x, y, z), [[0.03, 0.03], [0.1, 0.09], [0.11, 0.12], [0.05, 0.11]], C.or, 10, 1);
      F.tube(ID, [[x, y + 0.1, z], [x, y + 0.36, z]], 0.042, C.cire, 7, 0.2);
      F.boule(translation(x, y + 0.48, z), 0.036, 0.095, 0.036, C.flamme, 7, 6, 2);
      F.boule(translation(x, y - 0.15, z), 0.045, 0.1, 0.045, C.cristal, 6, 5, 0.8);
      // Des guirlandes de perles d'une bougie à l'autre.
      for (let q = 1; q < 6; q++) {
        const [px, pz] = surCouronne(r, n, i + q / 6);
        F.boule(translation(px, y - 0.06 - Math.sin((q / 6) * Math.PI) * 0.17, pz), 0.028, 0.028, 0.028, C.cristal, 6, 4, 0.8);
      }
    }
  }
  return F.fin();
}

/** Le côté du parquet dessiné, en mètres. */
export const PARQUET = 18;
/** Le parquet : un damier en étoile autour d'un grand loup, dans une rosace dorée. */
export function dessinParquet(): HTMLCanvasElement {
  const T = 2048;
  const c = document.createElement("canvas");
  c.width = c.height = T;
  const g = c.getContext("2d")!;
  const u = T / PARQUET;
  const m = T / 2;
  const rond = (r: number, couleur: string, x = m, y = m) => {
    g.fillStyle = couleur;
    g.beginPath();
    g.arc(x, y, r * u, 0, 7);
    g.fill();
  };
  g.fillStyle = "#efe0c4";
  g.fillRect(0, 0, T, T);
  g.fillStyle = "#33806d";
  const N = 24;
  for (let i = 0, r = 2.05; r * 1.262 < 13; i++, r *= 1.262)
    for (let k = i % 2; k < N; k += 2) {
      const a = ((k + 0.5) / N) * 2 * Math.PI;
      const b = ((k + 1.5) / N) * 2 * Math.PI;
      g.beginPath();
      g.arc(m, m, r * u, a, b);
      g.arc(m, m, r * 1.262 * u, b, a, true);
      g.fill();
    }
  rond(2.05, "#d9a43a");
  rond(1.93, "#efe0c4");
  rond(1.8, "#b8325f");
  rond(1.62, "#efe0c4");
  for (let k = 0; k < 24; k++) rond(0.045, "#d9a43a", m + Math.cos((k / 24) * 2 * Math.PI) * 1.865 * u, m + Math.sin((k / 24) * 2 * Math.PI) * 1.865 * u);
  g.save();
  g.translate(m, m);
  g.scale(3.1 * u, 3.1 * u);
  g.fillStyle = "#1f5c4e";
  g.beginPath();
  g.moveTo(0, -0.1);
  g.bezierCurveTo(0.12, -0.2, 0.3, -0.2, 0.46, -0.27);
  g.bezierCurveTo(0.45, -0.05, 0.38, 0.13, 0.22, 0.14);
  g.bezierCurveTo(0.1, 0.14, 0.06, 0.02, 0, 0.02);
  g.bezierCurveTo(-0.06, 0.02, -0.1, 0.14, -0.22, 0.14);
  g.bezierCurveTo(-0.38, 0.13, -0.45, -0.05, -0.46, -0.27);
  g.bezierCurveTo(-0.3, -0.2, -0.12, -0.2, 0, -0.1);
  g.fill();
  g.fillStyle = "#efe0c4";
  for (const s of [-1, 1]) {
    g.beginPath();
    g.ellipse(s * 0.2, -0.04, 0.085, 0.055, s * -0.25, 0, 7);
    g.fill();
  }
  g.restore();
  return c;
}
