/** Quelques volumes de plus que ceux de Maille : coussins, courbes lissées, lettres en bâtons. */
import { Maille, type Couleur, type P3 } from "@/components/jeux/ville3d/briques";
import type { Matrice } from "@/components/jeux/plein-jour/matrices";

export type P2 = [number, number];
export const TAU = Math.PI * 2;

export const tourX = (a: number): Matrice => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
};

/** Une courbe qui passe par tous ces points (`ferme` : elle revient au premier). */
export function courbe(pts: readonly number[][], pas = 6, ferme = false): number[][] {
  const n = pts.length;
  const p = (i: number) => (ferme ? pts[(i + n) % n] : pts[Math.min(n - 1, Math.max(0, i))]);
  const r: number[][] = [];
  for (let i = 0; i < (ferme ? n : n - 1); i++)
    for (let k = 0; k < pas; k++) {
      const t = k / pas;
      const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
      r.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
    }
  if (!ferme) r.push([...pts[n - 1]]);
  return r;
}

/**
 * Un coussin : ce contour (en étoile autour de l'origine, dans le sens inverse des aiguilles), gonflé de `epais` devant et derrière.
 * `plat` petit : le dessus reste plat jusqu'au bord ; 1 : un galet.
 */
export function coussin(m: Maille, contour: readonly P2[], epais: number, { plat = 0.5, anneaux = 9, couleur, onde }: { plat?: number; anneaux?: number; couleur?: (x: number, y: number, t: number, dos: boolean) => Couleur; onde?: (x: number, y: number) => number } = {}) {
  const n = contour.length;
  const bord = (u: number): P2 => {
    const f = (((u % 1) + 1) % 1) * n;
    const i = Math.floor(f);
    const [a, b] = [contour[i % n], contour[(i + 1) % n]];
    return [a[0] + (b[0] - a[0]) * (f - i), a[1] + (b[1] - a[1]) * (f - i)];
  };
  for (const s of [1, -1]) {
    const place = (u: number, v: number): P3 => {
      const [x, y] = bord(-s * u);
      const a = Math.max(v, 1e-3) * Math.PI * 0.5;
      const c = Math.cos(a);
      const t = Math.sin(a);
      return [x * t, y * t, s * epais * Math.sign(c) * Math.abs(c) ** plat + (onde?.(x * t, y * t) ?? 0)];
    };
    m.nappe(place, n, anneaux, couleur && ((u, v) => {
      const [x, y] = place(u, v);
      return couleur(x, y, Math.sin((v * Math.PI) / 2), s < 0);
    }));
  }
  return m;
}

/** Les lettres et chiffres dont on a besoin, en traits dans une case de 1 de haut. */
const TRAITS: Record<string, P2[][]> = {
  S: [courbe([[0.62, 0.84], [0.36, 1], [0.08, 0.84], [0.12, 0.6], [0.52, 0.42], [0.62, 0.18], [0.34, 0], [0.04, 0.16]], 4) as P2[]],
  A: [[[0, 0], [0.34, 1], [0.68, 0]], [[0.13, 0.36], [0.55, 0.36]]],
  B: [[[0.05, 0], [0.05, 1]], courbe([[0.05, 1], [0.42, 0.98], [0.54, 0.77], [0.38, 0.54], [0.05, 0.53]], 4) as P2[], courbe([[0.38, 0.54], [0.62, 0.38], [0.58, 0.1], [0.36, 0], [0.05, 0]], 4) as P2[]],
  C: [courbe([[0.64, 0.82], [0.4, 1], [0.12, 0.85], [0.04, 0.5], [0.12, 0.15], [0.4, 0], [0.64, 0.18]], 4) as P2[]],
  D: [[[0.05, 0], [0.05, 1]], courbe([[0.05, 1], [0.4, 0.95], [0.62, 0.7], [0.62, 0.3], [0.4, 0.05], [0.05, 0]], 4) as P2[]],
};
/** Écrit une lettre à la craie, centrée en x, y, sur le plan z. */
export function lettre(m: Maille, l: string, x: number, y: number, z: number, haut: number, r: number) {
  for (const trait of TRAITS[l] ?? []) m.tube(trait.map(([a, b]) => [x + (a - 0.33) * haut, y + (b - 0.5) * haut, z]), r, 6);
}

/** Un anneau plat et épais (un zéro, un bracelet vu de face), entre deux ellipses, face vers +z. */
export function zero(m: Maille, x: number, y: number, z: number, rx: number, ry: number, trait: number, epais: number) {
  const e = (a: number, k: number): P2 => {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return [x + Math.sign(c) * Math.abs(c) ** 0.75 * (rx - k), y + Math.sign(s) * Math.abs(s) ** 0.75 * (ry - k)];
  };
  const profil: [number, number][] = [[0, 0], [0, epais], [trait, epais], [trait, 0]];
  for (let i = 0; i < 3; i++)
    m.nappe((u, v) => {
      const [k, h] = [profil[i][0] + (profil[i + 1][0] - profil[i][0]) * v, profil[i][1] + (profil[i + 1][1] - profil[i][1]) * v];
      const [a, b] = e(u * TAU, k);
      return [a, b, z + h];
    }, 28, 1);
}
