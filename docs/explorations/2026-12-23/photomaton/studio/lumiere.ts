/** La lumière en harmoniques sphériques (l'ordre et les constantes de `lumiere()`, src/components/jeux/figurines3d.ts), tournée dans n'importe quel sens. */
export type V3 = readonly [number, number, number];

const C1 = 0.488603, C2 = 1.092548, C20 = 0.315392, C22 = 0.546274;

/** Les neuf fonctions dans une direction. */
export const base9 = ([x, y, z]: V3) => [0.282095, C1 * y, C1 * z, C1 * x, C2 * x * y, C2 * y * z, C20 * (3 * z * z - 1), C2 * x * z, C22 * (x * x - y * y)];

/** Ajoute une lampe lointaine : `c` est ce que reçoit une surface tournée vers elle (radiance renvoyée par du blanc). */
export function ajouterLampe(L: Float32Array, vers: V3, c: V3) {
  base9(vers).forEach((b, j) => {
    for (let k = 0; k < 3; k++) L[j * 3 + k] += b * c[k] * Math.PI;
  });
}

/** Une lumière égale partout, un peu plus forte d'en bas ou d'en haut (`pente`, -1 à 1). */
export function ajouterFond(L: Float32Array, c: V3, pente = 0) {
  for (let k = 0; k < 3; k++) {
    L[k] += c[k] * 3.5449;
    L[3 + k] += c[k] * pente * 2.0467;
  }
}

/** Ce que renvoie du blanc tourné vers `n`, sans ombre. */
export function recu(L: Float32Array, n: V3): [number, number, number] {
  const b = base9(n), o: [number, number, number] = [0, 0, 0], poids = [1, 2 / 3, 2 / 3, 2 / 3, 0.25, 0.25, 0.25, 0.25, 0.25];
  for (let j = 0; j < 9; j++) for (let k = 0; k < 3; k++) o[k] += L[j * 3 + k] * b[j] * poids[j];
  return o;
}

/**
 * La lumière vue depuis un os : `M` (4 x 4, par colonnes) emmène l'os dans la scène. Marche aussi pour une main en miroir.
 * Une fonction d'ordre 1 est un vecteur, une fonction d'ordre 2 une matrice symétrique : on les ramène dans le repère de l'os.
 */
export function tournerVers(L: Float32Array, M: Float32Array, de: number, R: Float32Array, a: number) {
  const s = Math.hypot(M[de], M[de + 1], M[de + 2]) || 1;
  const m = [M[de] / s, M[de + 1] / s, M[de + 2] / s, M[de + 4] / s, M[de + 5] / s, M[de + 6] / s, M[de + 8] / s, M[de + 9] / s, M[de + 10] / s];
  for (let k = 0; k < 3; k++) {
    const g = (i: number) => L[i * 3 + k];
    R[a + k] = g(0);
    const v = [g(3), g(1), g(2)];
    const l = [0, 3, 6].map((c) => m[c] * v[0] + m[c + 1] * v[1] + m[c + 2] * v[2]);
    R[a + 3 + k] = l[1]; R[a + 6 + k] = l[2]; R[a + 9 + k] = l[0];
    const xy = (g(4) * C2) / 2, yz = (g(5) * C2) / 2, xz = (g(7) * C2) / 2, zz = 2 * C20 * g(6), xx = -C20 * g(6) + C22 * g(8), yy = -C20 * g(6) - C22 * g(8);
    const Q = [xx, xy, xz, xy, yy, yz, xz, yz, zz];
    const q = (i: number, j: number) => {
      let t = 0;
      for (let c = 0; c < 3; c++) for (let d = 0; d < 3; d++) t += m[i * 3 + c] * Q[c * 3 + d] * m[j * 3 + d];
      return t;
    };
    R[a + 12 + k] = (2 * q(0, 1)) / C2;
    R[a + 15 + k] = (2 * q(1, 2)) / C2;
    R[a + 18 + k] = q(2, 2) / (2 * C20);
    R[a + 21 + k] = (2 * q(0, 2)) / C2;
    R[a + 24 + k] = (q(0, 0) - q(1, 1)) / (2 * C22);
  }
}
