/** Des lettres en vrai volume (Bowlby One), en plastique de jouet : une face, un bord adouci, des côtés. */
import type { Couleur, Maille } from "@/components/jeux/ville3d/briques";
import { ESPACE, TRACES } from "./lettres-tracees";

type Matiere = { brille?: number; braise?: number };
export type Style = { taille: number; epais: number; biseau?: number; face: Couleur; cote: Couleur; matiere?: Matiere; matiereCote?: Matiere };

/** La largeur d'un mot, en unités de scène. */
export const largeurMot = (texte: string, taille: number) => [...texte].reduce((s, c) => s + (c === " " ? ESPACE : (TRACES[c]?.[0] ?? ESPACE)) * taille, 0);

/** Une lettre, son bas à gauche en (x, y), sa face avant en z + epais. */
export function lettre(m: Maille, c: string, x: number, y: number, z: number, { taille, epais, biseau = taille * 0.028, face, cote, matiere = { brille: 0.75 }, matiereCote = { brille: 0.5 } }: Style) {
  const t = TRACES[c];
  if (!t) return;
  const [, contours, faces] = t;
  const k = taille / 1000;
  const bords: number[][][] = contours.map((q) => {
    const pts: number[][] = [];
    for (let i = 0; i < q.length; i += 2) pts.push([q[i] * k, q[i + 1] * k]);
    return pts;
  });
  // Le dehors d'un contour TrueType est à gauche de son sens de parcours (extérieurs horaires, trous antihoraires).
  const normales = bords.map((pts) =>
    pts.map((_, i) => {
      const [a, b, d] = [pts[(i + pts.length - 1) % pts.length], pts[i], pts[(i + 1) % pts.length]];
      const n = (p: number[], q: number[]) => {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
      };
      const [u, v] = [n(a, b), n(b, d)];
      const s = [u[0] + v[0], u[1] + v[1]];
      const l = Math.hypot(...s) || 1;
      return [s[0] / l, s[1] / l, u[0], u[1], v[0], v[1]];
    }),
  );
  const debut = m.n;
  m.peindre(face, matiere);
  bords.forEach((pts, i) => pts.forEach((p, j) => m.som(x + p[0] - normales[i][j][0] * biseau, y + p[1] - normales[i][j][1] * biseau, z + epais, 0, 0, 1)));
  for (let i = 0; i < faces.length; i += 3) m.tri(debut + faces[i], debut + faces[i + 1], debut + faces[i + 2]);
  bords.forEach((pts, i) => {
    pts.forEach((p, j) => {
      const j2 = (j + 1) % pts.length;
      const q = pts[j2];
      const [A, B] = [normales[i][j], normales[i][j2]];
      const [nx, ny] = [A[4], A[5]];
      const r = Math.SQRT1_2;
      m.peindre(face, matiere);
      let b = m.n;
      m.som(x + p[0] - A[0] * biseau, y + p[1] - A[1] * biseau, z + epais, nx * r, ny * r, r);
      m.som(x + q[0] - B[0] * biseau, y + q[1] - B[1] * biseau, z + epais, nx * r, ny * r, r);
      m.som(x + q[0], y + q[1], z + epais - biseau, nx * r, ny * r, r);
      m.som(x + p[0], y + p[1], z + epais - biseau, nx * r, ny * r, r);
      m.quad(b, b + 1, b + 2, b + 3);
      m.peindre(cote, matiereCote);
      b = m.n;
      m.som(x + p[0], y + p[1], z + epais - biseau, nx, ny, 0);
      m.som(x + q[0], y + q[1], z + epais - biseau, nx, ny, 0);
      m.som(x + q[0], y + q[1], z, nx, ny, 0, 0.6);
      m.som(x + p[0], y + p[1], z, nx, ny, 0, 0.6);
      m.quad(b, b + 1, b + 2, b + 3);
    });
  });
}

/** Un mot centré en (0, 0, 0). */
export function mot(m: Maille, texte: string, s: Style) {
  let x = -largeurMot(texte, s.taille) / 2;
  for (const c of texte) {
    if (c !== " ") lettre(m, c, x, -s.taille * 0.37, 0, s);
    x += largeurMot(c, s.taille);
  }
}
