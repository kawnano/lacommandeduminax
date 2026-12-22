/** Les petites matrices des scènes en plein jour (4 x 4, colonnes d'abord), et quelques vecteurs. Sans navigateur. */
import type { P3 } from "../ville3d/briques";

export type Matrice = Float32Array<ArrayBuffer>;

export const mul = (a: Matrice, b: Matrice): Matrice => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) o[c * 4 + l] = a[l] * b[c * 4] + a[4 + l] * b[c * 4 + 1] + a[8 + l] * b[c * 4 + 2] + a[12 + l] * b[c * 4 + 3];
  return o;
};
export const translation = (x: number, y: number, z: number): Matrice => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
export const echelle = (x: number, y = x, z = x): Matrice => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
export const tourY = (a: number): Matrice => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
};
export const tourZ = (a: number): Matrice => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
};
export const IDENTITE = translation(0, 0, 0);
/** Plusieurs matrices l'une après l'autre : la dernière s'applique en premier. */
export const suite = (...m: Matrice[]): Matrice => m.reduce(mul);
/** Un point passé par une matrice. */
export const appliquer = (M: Matrice, [x, y, z]: P3): P3 => [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]];

export const plus = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const melanger = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const norme = (a: P3): P3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const croix = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const scalaire = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
