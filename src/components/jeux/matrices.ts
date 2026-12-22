/** Le peu de matrices qu'il faut pour poser des formes dans une scène WebGL (4 x 4, rangées par colonnes). */
export type Mat = Float32Array;
export type Vec = readonly number[];

export const mul = (a: Mat, b: Mat): Mat => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) o[c * 4 + l] = a[l] * b[c * 4] + a[4 + l] * b[c * 4 + 1] + a[8 + l] * b[c * 4 + 2] + a[12 + l] * b[c * 4 + 3];
  return o;
};
export const suite = (...m: Mat[]) => m.reduce(mul);
export const translation = (x: number, y: number, z: number): Mat => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
export const echelle = (x: number, y: number, z: number): Mat => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
export const tourX = (a: number): Mat => new Float32Array([1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1]);
export const tourY = (a: number): Mat => new Float32Array([Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1]);
export const tourZ = (a: number): Mat => new Float32Array([Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
export const ID = translation(0, 0, 0);

export const norme = (a: Vec): number[] => {
  const l = Math.hypot(...a) || 1;
  return a.map((x) => x / l);
};
export const vec = (a: Vec, b: Vec): number[] => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Un point (`w` = 1) ou une direction (`w` = 0) passé par une matrice. */
export const passer = (M: Mat, [x, y, z]: Vec, w = 1): number[] => [0, 1, 2].map((i) => M[i] * x + M[4 + i] * y + M[8 + i] * z + M[12 + i] * w);

export const hex = (h: string): number[] => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
