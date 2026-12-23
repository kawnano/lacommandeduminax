/** Le musée, en volumes de jouet : tout est modelé dans le repère du monde, déjà tourné pour l'écran (`placer`). Sans navigateur. */
import { Maille, melange } from "@/components/jeux/ville3d/briques";
import { DX, DZ, type Plan, type Point } from "./plans";

export const OR = "#e8b13f";
export const MARBRE = "#e9e4da";
const BORDEAUX = "#8c1f3b";
const BORDEAUX_SOMBRE = "#5f1530";
const DALLE = ["#46507a", "#38416a"];
export const H_SOCLE = 0.42;
export const H_STAND = 0.92;

/**
 * Le sens de la salle à l'écran. Debout (téléphone), l'entrée est en bas ; couchée (ordinateur), l'entrée est à gauche et la salle s'étale.
 * C'est un quart de tour, pas un miroir : les angles tournent avec.
 */
export type Sens = { couche: boolean; L: number; P: number; placer: (q: Point) => { X: number; Z: number }; angle: (a: number) => number; demi: (l: number, p: number) => [number, number] };
export const sens = (couche: boolean): Sens =>
  couche
    ? { couche, L: DZ, P: DX, placer: (q) => ({ X: -q.z, Z: q.x }), angle: (a) => a - Math.PI / 2, demi: (l, p) => [p, l] }
    : { couche, L: DX, P: DZ, placer: (q) => ({ X: q.x, Z: q.z }), angle: (a) => a, demi: (l, p) => [l, p] };

const PROFIL_SOCLE = (r: number, h: number) => [
  [0, 0],
  [r * 1.08, 0],
  [r * 1.12, 0.03],
  [r * 1.12, 0.1],
  [r * 0.98, 0.14],
  [r * 0.96, h - 0.12],
  [r * 1.04, h - 0.09],
  [r * 1.06, h - 0.03],
  [r * 1.02, h],
  [0, h],
];
export function socle(h = H_SOCLE, r = 0.5) {
  const m = new Maille();
  m.peindre(MARBRE, { brille: 0.75 }).tour(0, 0, 0, PROFIL_SOCLE(r, h), 28);
  m.peindre(OR, { brille: 1 }).tour(0, h - 0.2, 0, [
    [r * 0.95, 0],
    [r * 1.0, 0.02],
    [r * 1.0, 0.05],
    [r * 0.95, 0.07],
  ], 28);
  return m;
}
/** Le petit socle des statues de la ronde : il bouge avec elles. */
export const galette = () => new Maille().peindre("#d9d2c4", { brille: 0.7 }).tour(0, 0, 0, [[0, 0], [0.5, 0], [0.53, 0.04], [0.53, 0.1], [0.48, 0.15], [0, 0.15]], 26);

export function presentoir() {
  const m = new Maille();
  m.peindre("#3a2434", { brille: 0.6 }).tour(0, 0, 0, [[0, 0], [0.36, 0], [0.38, 0.03], [0.38, 0.1], [0.24, 0.17], [0.2, 0.3], [0.2, 0.66], [0.3, 0.76], [0.34, 0.8], [0.34, 0.86], [0, 0.86]], 24);
  m.peindre(OR, { brille: 1 }).tour(0, 0.1, 0, [[0.36, 0], [0.4, 0.02], [0.36, 0.05]], 24);
  m.tour(0, 0.74, 0, [[0.3, 0], [0.37, 0.03], [0.34, 0.07]], 24);
  m.peindre("#c4244a", { brille: 0.15 }).boule(0, 0.88, 0, 0.29, 0.09, 0.29, 20);
  return m;
}
export function gemme() {
  const m = new Maille();
  // Taillée à facettes : chaque face a ses propres points.
  const face = (a: number[], b: number[], c: number[], clair: number) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1;
    m.peindre(melange("#12b7a6", "#9dfff0", clair), { brille: 1, braise: 0.16 + clair * 0.2 });
    m.tri(...([a, b, c].map((p) => m.som(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l)) as [number, number, number]));
  };
  const N = 8;
  const pt = (i: number, r: number, y: number, d = 0) => [Math.sin(((i + d) / N) * Math.PI * 2) * r, y, Math.cos(((i + d) / N) * Math.PI * 2) * r];
  for (let i = 0; i < N; i++) {
    face([0, 0.42, 0], pt(i, 0.15, 0.42), pt(i + 1, 0.15, 0.42), 1);
    face(pt(i, 0.15, 0.42), pt(i, 0.27, 0.28, 0.5), pt(i + 1, 0.15, 0.42), 0.75);
    face(pt(i, 0.27, 0.28, 0.5), pt(i + 1, 0.27, 0.28, 0.5), pt(i + 1, 0.15, 0.42), 0.45 + (i % 3) * 0.15);
    face([0, 0, 0], pt(i + 1, 0.27, 0.28, 0.5), pt(i, 0.27, 0.28, 0.5), 0.1 + (i % 2) * 0.35);
  }
  return m;
}
export function vase() {
  const m = new Maille();
  m.peindre("#f4efe4", { brille: 1 }).tour(0, 0, 0, [[0, 0], [0.13, 0], [0.15, 0.03], [0.13, 0.07], [0.22, 0.2], [0.26, 0.33], [0.22, 0.46], [0.11, 0.55], [0.1, 0.62], [0.17, 0.68], [0.15, 0.69], [0.07, 0.6]], 26);
  m.peindre("#2559c9", { brille: 1 }).tour(0, 0, 0, [[0.225, 0.2], [0.262, 0.265], [0.268, 0.33], [0.262, 0.39], [0.235, 0.44]], 26);
  m.peindre(OR, { brille: 1 });
  for (let i = 0; i < 6; i++) m.boule(Math.sin((i / 6) * 6.283) * 0.262, 0.33, Math.cos((i / 6) * 6.283) * 0.262, 0.045, 0.06, 0.045, 8);
  for (const s of [-1, 1])
    m.tube([[s * 0.1, 0.6, 0], [s * 0.2, 0.64, 0], [s * 0.29, 0.55, 0], [s * 0.27, 0.44, 0], [s * 0.21, 0.42, 0]], 0.024, 8);
  return m;
}
/** Le cadre, vide : son image est un panneau posé dedans. Largeur et hauteur de l'image. */
export function cadre(l: number, h: number, e = 0.09) {
  const m = new Maille().peindre(OR, { brille: 1 });
  for (const [x, y, a, b] of [
    [0, h / 2 + e / 2, l / 2 + e, e * 0.75],
    [0, -h / 2 - e / 2, l / 2 + e, e * 0.75],
    [l / 2 + e / 2, 0, e * 0.75, h / 2 + e],
    [-l / 2 - e / 2, 0, e * 0.75, h / 2 + e],
  ])
    m.boite(x, y, 0, a, b, 0.07, 0.05, "");
  for (const x of [-1, 1]) for (const y of [-1, 1]) m.boule(x * (l / 2 + e * 0.5), y * (h / 2 + e * 0.5), 0.03, e * 1.05, e * 1.05, 0.08, 10);
  m.peindre("#2a1622", { brille: 0.1 }).boite(0, 0, -0.03, l / 2 + 0.02, h / 2 + 0.02, 0.02, 0, "");
  return m;
}
export function chevalet() {
  const m = new Maille().peindre("#7b4a2a", { brille: 0.45 });
  m.tube([[-0.34, 0, 0.16], [-0.06, 1.5, -0.12]], 0.04, 8).tube([[0.34, 0, 0.16], [0.06, 1.5, -0.12]], 0.04, 8).tube([[0, 0, -0.42], [0, 1.45, -0.14]], 0.04, 8);
  m.boite(0, 0.55, 0.12, 0.42, 0.045, 0.07, 0.03, "");
  return m;
}
export function corde() {
  const m = new Maille().peindre("#e7c68d", { brille: 0.15 });
  const pts: number[][] = [];
  for (let i = 0; i <= 26; i++) pts.push([Math.sin(i * 1.1) * 0.012, 0.35 + i * 0.36, Math.cos(i * 1.1) * 0.012]);
  m.tube(pts, 0.05, 8);
  for (const y of [0.42, 0.95, 1.5, 2.1]) m.peindre("#c99a55", { brille: 0.15 }).boule(0, y, 0, 0.09, 0.08, 0.09, 10);
  return m;
}
export function lampeTorche() {
  const m = new Maille();
  // Couchée vers +z.
  m.poser(0, 0, 0, { rx: Math.PI / 2 }, () => {
    m.peindre("#22252e", { brille: 0.8 }).tour(0, -0.16, 0, [[0, 0], [0.055, 0], [0.06, 0.02], [0.06, 0.24], [0.1, 0.32], [0.11, 0.4], [0.1, 0.42]], 16);
    m.peindre("#fff3b8", { brille: 0.2, braise: 1 }).tour(0, 0.25, 0, [[0.1, 0], [0, 0.01]], 16);
    m.peindre("#e23a28", { brille: 0.8 }).tour(0, 0, 0, [[0.062, 0], [0.07, 0.01], [0.07, 0.05], [0.062, 0.06]], 16);
  });
  return m;
}
export function sac() {
  const m = new Maille();
  m.peindre("#c9a06a", { brille: 0.12 }).boule(0, 0.2, 0, 0.21, 0.23, 0.18, 16).tour(0, 0.38, 0, [[0.1, 0], [0.055, 0.05], [0.11, 0.13], [0.06, 0.12]], 14);
  m.peindre("#8c1f3b", { brille: 0.3 }).tour(0, 0.41, 0, [[0.07, 0], [0.085, 0.015], [0.07, 0.035]], 14);
  return m;
}
/** Un éclat de marbre, et la poussière laissée sur place. */
export const eclat = () => new Maille().peindre("#f3eee4", { brille: 0.4 }).boule(0, 0, 0, 0.07, 0.05, 0.06, 5);

/** La salle : le sol, le tapis de la ronde, les murs du fond et des côtés, les colonnes, les cloisons, les bancs. */
export function salle(plan: Plan, s: Sens) {
  const m = new Maille();
  const { L, P } = s;
  // Les dalles, légèrement bombées, avec un joint d'or.
  m.peindre("#7d6438", { brille: 0.9 }).boite(0, -0.3, 0, L + 0.3, 0.27, P + 0.3, 0.05, "y-");
  const nx = Math.round(L * 2);
  const nz = Math.round(P * 2);
  const a = (L * 2) / nx;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      m.peindre(DALLE[(i + j) % 2], { brille: 0.85 });
      m.boite(-L + (i + 0.5) * a, -0.1, -P + (j + 0.5) * a, a / 2 - 0.012, 0.1, a / 2 - 0.012, 0, "y-x-x+z-z+");
    }
  // Le tapis rouge : c'est la ronde du gardien, on la voit d'un coup d'œil.
  const tapis = (demi: number, y: number, couleur: string) => {
    m.peindre(couleur, { brille: 0.08 });
    for (const ronde of plan.rondes)
      ronde.forEach((q, i) => {
        const b = ronde[(i + 1) % ronde.length];
        const A = s.placer(q);
        const B = s.placer(b);
        const l = Math.hypot(B.X - A.X, B.Z - A.Z);
        m.tour(A.X, y - 0.02, A.Z, [[demi, 0], [demi, 0.02], [0, 0.02]], 22);
        m.poser((A.X + B.X) / 2, y - 0.01, (A.Z + B.Z) / 2, { ry: Math.atan2(B.X - A.X, B.Z - A.Z) }, () => m.boite(0, 0, 0, demi, 0.01, l / 2, 0, "y-"));
      });
  };
  tapis(0.5, 0.022, "#d9a440");
  tapis(0.44, 0.034, "#9c1f2e");
  // Les murs
  const H = 3.3;
  const pan = (x: number, z: number, demi: number, ry: number) =>
    m.poser(x, 0, z, { ry }, () => {
      m.peindre(BORDEAUX, { brille: 0.12 }).boite(0, H / 2, -0.15, demi, H / 2, 0.15, 0, "z-");
      // Les lés du papier peint, un sur deux plus sombre.
      m.peindre(melange(BORDEAUX, BORDEAUX_SOMBRE, 0.35), { brille: 0.12 });
      for (let i = -demi + 0.35; i < demi - 0.2; i += 0.7) m.boite(i, H / 2 + 0.3, 0.005, 0.17, H / 2 - 0.35, 0.01, 0, "z-");
      m.peindre("#4a2433", { brille: 0.55 }).boite(0, 0.42, 0.05, demi, 0.42, 0.07, 0.03, "z-");
      m.peindre("#5e3042", { brille: 0.55 });
      const n = Math.max(1, Math.round((demi * 2) / 1.3));
      for (let i = 0; i < n; i++) m.boite(-demi + ((i + 0.5) * demi * 2) / n, 0.42, 0.11, demi / n - 0.12, 0.26, 0.03, 0.02, "z-");
      m.peindre(OR, { brille: 1 }).boite(0, 0.87, 0.07, demi, 0.045, 0.09, 0.03, "z-");
      m.peindre("#1a1230", { brille: 0.5 }).boite(0, H + 0.05, -0.02, demi + 0.3, 0.14, 0.3, 0.06, "");
      m.peindre(OR, { brille: 1 }).boite(0, H - 0.14, 0.05, demi, 0.05, 0.1, 0.03, "z-");
    });
  pan(0, -P - 0.02, L + 0.3, 0);
  pan(-L - 0.02, 0, P + 0.3, Math.PI / 2);
  pan(L + 0.02, 0, P + 0.3, -Math.PI / 2);
  // Devant, une marche basse.
  m.peindre("#1a1230", { brille: 0.5 }).boite(0, 0, P + 0.25, L + 0.55, 0.14, 0.22, 0.05, "");
  // Les colonnes : tronquées, avec une boule d'or.
  for (const c of plan.colonnes) {
    const { X, Z } = s.placer(c);
    const r = c.r * 0.86;
    m.peindre(MARBRE, { brille: 0.7 }).tour(X, 0, Z, [[0, 0], [r * 1.25, 0], [r * 1.3, 0.05], [r * 1.25, 0.14], [r, 0.2], [r * 0.92, 1.5], [r * 1.2, 1.62], [r * 1.25, 1.75], [0, 1.77]], 24);
    m.peindre(melange(MARBRE, "#8b93b8", 0.45), { brille: 0.5 });
    for (let i = 0; i < 9; i++) {
      const o = (i / 9) * Math.PI * 2;
      m.tube([[X + Math.sin(o) * r * 0.97, 0.24, Z + Math.cos(o) * r * 0.97], [X + Math.sin(o) * r * 0.92, 1.46, Z + Math.cos(o) * r * 0.92]], 0.035, 5);
    }
    m.peindre(OR, { brille: 1 }).tour(X, 0.18, Z, [[r, 0], [r * 1.14, 0.03], [r, 0.07]], 24).boule(X, 1.92, Z, 0.2, 0.2, 0.2, 18);
  }
  // Les cloisons basses.
  for (const w of plan.murs) {
    const { X, Z } = s.placer(w);
    const [l, p] = s.demi(w.l, w.p);
    m.peindre(BORDEAUX, { brille: 0.15 }).boite(X, 0.44, Z, l - 0.03, 0.44, p - 0.03, 0.05, "");
    m.peindre("#4a2433", { brille: 0.55 }).boite(X, 0.16, Z, l, 0.16, p, 0.04, "");
    m.peindre(OR, { brille: 1 }).boite(X, 0.84, Z, l + 0.02, 0.04, p + 0.02, 0.03, "");
    m.peindre("#8f88a6", { brille: 0.7 }).boite(X, 0.94, Z, l + 0.06, 0.08, p + 0.06, 0.05, "");
  }
  for (const b of plan.bancs) {
    const { X, Z } = s.placer(b);
    const [l, p] = s.demi(b.l, b.p);
    m.peindre("#c4244a", { brille: 0.25 }).boite(X, 0.42, Z, l, 0.12, p, 0.1, "");
    m.peindre(OR, { brille: 1 });
    for (const i of [-1, 1]) for (const j of [-1, 1]) m.boule(X + i * (l - 0.1), 0.15, Z + j * (p - 0.08), 0.06, 0.17, 0.06, 10);
  }
  // Les cordons de velours, le long du mur du fond et dans les coins.
  const poteau = (x: number, z: number) => {
    m.peindre(OR, { brille: 1 }).tour(x, 0, z, [[0, 0], [0.13, 0], [0.13, 0.03], [0.03, 0.07], [0.028, 0.62], [0.05, 0.64], [0.03, 0.68], [0, 0.68]], 14).boule(x, 0.71, z, 0.055, 0.055, 0.055, 12);
  };
  const cordon = (x0: number, z0: number, x1: number, z1: number) => {
    const pts: number[][] = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      pts.push([x0 + (x1 - x0) * u, 0.6 - Math.sin(u * Math.PI) * 0.2, z0 + (z1 - z0) * u]);
    }
    m.peindre("#c4244a", { brille: 0.2 }).tube(pts, 0.035, 8);
  };
  for (const c of [-1, 1]) {
    const x = c * (L - 0.2);
    poteau(x - c * 0.05, P - 0.15);
    poteau(x - c * 1, P - 0.15);
    cordon(x - c * 0.05, P - 0.15, x - c * 1, P - 0.15);
  }
  return m;
}
/** Une applique : un petit bras d'or et son globe. */
export function applique() {
  const m = new Maille().peindre(OR, { brille: 1 }).boule(0, 0, 0.03, 0.09, 0.14, 0.05, 12).tube([[0, 0, 0.04], [0, -0.03, 0.16], [0, 0.07, 0.2]], 0.022, 7);
  m.peindre("#ffdf9e", { brille: 0.2, braise: 0.9 }).boule(0, 0.18, 0.2, 0.1, 0.12, 0.1, 14);
  return m;
}
