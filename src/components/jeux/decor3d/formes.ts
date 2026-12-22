/**
 * Petits outils communs aux modèles en jouet (boîtes arrondies, pièces tournées) : repères tournés, bâtons, pans,
 * et la palette de base. Servent à egouts.ts, bus.ts, bonus.ts et à tout nouveau modèle.
 */
import { hex, type Couleur, type Maillage, type Vec3 } from "./maillage";

/** La palette des modèles en jouet. */
export const C = {
  blanc: hex("#f7f4ec"),
  creme: hex("#efe4cc"),
  rouge: hex("#d63a2a"),
  jaune: hex("#f2c230"),
  orange: hex("#ec8a2a"),
  noir: hex("#1d2733"),
  brique: hex("#c9744f"),
  brique2: hex("#b8623f"),
  pierre: hex("#a79c8a"),
  eau: hex("#5fc2b4"),
  rouille: hex("#8a4f33"),
  lampe: hex("#ffd98a"),
  verre: hex("#3a6184"),
  gris: hex("#8d98a0"),
  chrome: hex("#dfe4e8"),
  vert: hex("#2f9e6e"),
  or: hex("#e8b23a"),
  kraft: hex("#c99a5b"),
  peau: hex("#d9a57a"),
};

export type Axes = readonly [Vec3, Vec3, Vec3];
export const rond = (r: number, n = 16, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * Math.PI * 2), cy + r * Math.sin((i / n) * Math.PI * 2)] as const);
/** Tourné autour de la verticale. */
export const lacet = (a: number): Axes => [
  [Math.cos(a), 0, -Math.sin(a)],
  [0, 1, 0],
  [Math.sin(a), 0, Math.cos(a)],
];
/** Penché sur le côté (autour de l'axe du couloir). */
export const roulis = (a: number): Axes => [
  [Math.cos(a), Math.sin(a), 0],
  [-Math.sin(a), Math.cos(a), 0],
  [0, 0, 1],
];
/** Penché vers l'avant ou l'arrière. */
export const tangage = (a: number): Axes => [
  [1, 0, 0],
  [0, Math.cos(a), Math.sin(a)],
  [0, -Math.sin(a), Math.cos(a)],
];
/** Pour une pièce tournée couchée face au joueur (son axe vers la caméra). */
export const FACE: Axes = [
  [1, 0, 0],
  [0, 0, -1],
  [0, 1, 0],
];
/** Pour une pièce tournée couchée en travers du couloir (son axe selon x). */
export const TRAVERS: Axes = [
  [0, 1, 0],
  [1, 0, 0],
  [0, 0, 1],
];
export const norme = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
export const croix = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Un bâton arrondi de a à b (bras, pied de table, manette). */
export function baton(m: Maillage, a: Vec3, b: Vec3, r: number, couleur: Couleur, g = 0.4) {
  const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(d[0], d[1], d[2]);
  const y = norme(d);
  const x = norme(Math.abs(y[2]) > 0.9 ? croix(y, [1, 0, 0]) : croix(y, [0, 0, 1]));
  const z = croix(x, y);
  m.boite([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [r, l / 2 + r * 0.6, r], couleur, r * 0.95, { axes: [x, y, z], g });
}
/** Un pan à la verticale entre deux points du sol (x, z), de y0 à y1 ; sa face avant regarde le joueur. */
export function pan(m: Maillage, p: readonly [number, number], q: readonly [number, number], y0: number, y1: number, e: number, couleur: Couleur) {
  const [g, d] = p[0] <= q[0] ? [p, q] : [q, p];
  const x = norme([d[0] - g[0], 0, d[1] - g[1]]);
  const y: Vec3 = [0, 1, 0];
  const z = croix(x, y);
  const l = Math.hypot(d[0] - g[0], d[1] - g[1]);
  m.boite([(g[0] + d[0]) / 2, (y0 + y1) / 2, (g[1] + d[1]) / 2], [l / 2, (y1 - y0) / 2, e], couleur, Math.min(0.03, e), { axes: [x, y, z] });
  /** Un point posé sur la face avant du pan : u le long (de -l/2 à l/2), v en hauteur depuis le milieu. */
  return {
    axes: [x, y, z] as Axes,
    sur: (u: number, v: number, avance: number): Vec3 => [(g[0] + d[0]) / 2 + x[0] * u - z[0] * (e + avance), (y0 + y1) / 2 + v, (g[1] + d[1]) / 2 + x[2] * u - z[2] * (e + avance)],
  };
}

