import { suite, translation, tourY, tourZ, echelle, type Matrice } from "@/components/jeux/plein-jour/matrices";
import type { Bouge } from "./format";

const tourX = (a: number): Matrice => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
};
/** Le mouvement d'une partie autour de son pivot. */
export const matriceBouge = ({ x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, e = 1 }: Bouge) => suite(translation(x, y, z), tourY(ry), tourX(rx), tourZ(rz), echelle(e));
