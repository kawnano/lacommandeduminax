/** Ce que chacun dessine dans la buée : des traits, en unités de vitre, centrés en 0. La main tremble, sauf celle de L'IA. */
import type { Point } from "./buee";

export type Dessin = { traits: Point[][]; tremble?: number; vite?: number; y?: number; /** La largeur du doigt. */ fin?: number };
const arc = (x: number, y: number, rx: number, ry: number, a: number, b: number, n = 14): Point[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = a + ((b - a) * i) / n;
    return [x + Math.cos(t) * rx, y + Math.sin(t) * ry];
  });
const PI = Math.PI;

/** Des lettres bâton, sur une case de 1 sur 1,5. */
const LETTRES: Record<string, Point[][]> = {
  A: [[[0, 0], [0.5, 1.5], [1, 0]], [[0.2, 0.55], [0.8, 0.55]]],
  C: [arc(0.55, 0.75, 0.5, 0.75, 0.9, 5.4)],
  D: [[[0, 0], [0, 1.5], [0.6, 1.35], [0.95, 0.75], [0.6, 0.12], [0, 0]]],
  E: [[[0.85, 1.5], [0, 1.5], [0, 0], [0.9, 0]], [[0, 0.78], [0.65, 0.78]]],
  H: [[[0, 0], [0, 1.5]], [[0.95, 0], [0.95, 1.5]], [[0, 0.75], [0.95, 0.75]]],
  I: [[[0.4, 0], [0.4, 1.5]]],
  L: [[[0, 1.5], [0, 0], [0.8, 0]]],
  O: [arc(0.5, 0.75, 0.48, 0.75, 1.6, 7.9)],
  T: [[[0, 1.5], [1, 1.5]], [[0.5, 1.5], [0.5, 0]]],
  U: [[[0, 1.5], [0, 0.45], [0.25, 0.04], [0.7, 0.04], [0.95, 0.45], [0.95, 1.5]]],
  "5": [[[0.9, 1.5], [0.1, 1.5], [0.05, 0.85], [0.6, 0.95], [0.95, 0.5], [0.6, 0.03], [0, 0.12]]],
  "0": [arc(0.5, 0.75, 0.45, 0.75, 1.6, 7.9)],
  "-": [[[0.1, 0.72], [0.8, 0.72]]],
};
/** `envers` : écrit pour ceux qui sont dehors. */
function mot(texte: string, e: number, envers = false): Point[][] {
  const pas = 1.28;
  const large = texte.length * pas - 0.28;
  return [...texte].flatMap((c, i) => (LETTRES[c] ?? []).map((t) => t.map(([x, y]): Point => [((x + i * pas - large / 2) * (envers ? -1 : 1)) * e, (y - 0.75) * e])));
}

export const DESSINS: Record<string, Dessin> = {
  gobelin: { traits: [[[-0.72, -0.4], [-0.86, 0.42], [-0.4, 0.02], [0, 0.62], [0.42, 0.02], [0.86, 0.42], [0.72, -0.4], [-0.72, -0.4]], [[-0.5, -0.17], [0.5, -0.17]]], tremble: 0.03 },
  chat: {
    traits: [
      [...arc(0, -0.05, 0.62, 0.52, 2.2, 7.2, 20)],
      [[-0.4, 0.34], [-0.52, 0.86], [-0.1, 0.48], [0.12, 0.48], [0.52, 0.86], [0.42, 0.34]],
      [[-0.24, 0.1], [-0.24, 0.02]], [[0.24, 0.1], [0.24, 0.02]],
      [[-0.18, -0.22], [-0.08, -0.29], [0, -0.17], [0.08, -0.29], [0.18, -0.22]],
      [[0.42, -0.12], [0.92, -0.04]], [[0.42, -0.24], [0.9, -0.32]], [[-0.42, -0.12], [-0.92, -0.04]], [[-0.42, -0.24], [-0.9, -0.32]],
    ],
    tremble: 0.02,
  },
  // Un cœur, presque. Il s'en rend compte.
  parrain: { traits: [[[0.02, -0.62], [-0.55, -0.02], [-0.62, 0.32], [-0.38, 0.58], [-0.08, 0.4], [0.05, 0.16], [0.2, 0.62], [0.62, 0.78], [0.88, 0.4], [0.62, -0.06], [0.16, -0.5]], [[-0.8, -0.5], [0.95, 0.7]], [[-0.75, 0.68], [0.9, -0.5]]], tremble: 0.05 },
  randonneur: { traits: mot("AIDE", 0.42, true), tremble: 0.02, fin: 0.066 },
  coureur: { traits: mot("5-0", 0.55), tremble: 0.03, vite: 1.5 },
  gorille: { traits: [[[-0.75, 0.42], [-0.62, -0.1], [-0.2, -0.42], [0.35, -0.4], [0.78, -0.05], [0.88, 0.12], [0.5, 0], [0.1, -0.05], [-0.3, 0.1], [-0.58, 0.45], [-0.75, 0.42]], [[-0.72, 0.42], [-0.76, 0.68]]], tremble: 0.05 },
  ours: { traits: [[[0.45, 0], [0.12, 0.34], [-0.35, 0.36], [-0.78, 0.02], [-0.4, -0.32], [0.1, -0.32], [0.45, 0], [0.9, 0.36], [0.84, -0.34], [0.45, 0]], [[-0.45, 0.1], [-0.44, 0.06]], arc(-0.92, 0.62, 0.09, 0.09, 0, 6.3, 8), arc(-0.75, 0.92, 0.06, 0.06, 0, 6.3, 8)], tremble: 0.04 },
  durag: { traits: mot("CHUT", 0.42), tremble: 0.02, fin: 0.066 },
  // Un cube parfait, tracé d'une main qui n'en est pas une.
  fee: { traits: [[[-0.7, -0.6], [0.25, -0.6], [0.25, 0.35], [-0.7, 0.35], [-0.7, -0.6]], [[-0.7, 0.35], [-0.25, 0.75], [0.7, 0.75], [0.25, 0.35]], [[0.7, 0.75], [0.7, -0.2], [0.25, -0.6]]], tremble: 0, vite: 2.2 },
};
/** Le visage commencé au-dessus de ma place : il lui manque la bouche. */
export const VISAGE: Point[][] = [arc(0, 0, 0.72, 0.68, 1.7, 7.9, 26), [[-0.25, 0.22], [-0.25, 0.1]], [[0.25, 0.22], [0.25, 0.1]]];

/** La bouche : l'ami en a tracé le début (`AMORCE`), le reste attend un doigt. */
export const BOUCHE: Point[] = arc(0, -0.1, 0.36, 0.3, PI + 0.3, 2 * PI - 0.3, 16);
export const AMORCE = 0.28;
/** Un dessin entier à sa taille, trait par trait : ce que la vitre garde pour l'aube. */
export const lignesDe = (d: Dessin, x: number, y: number, e: number): Point[][] => d.traits.map((t) => t.map(([a, b]) => [x + a * e, y + b * e]));

/** Le trait suivi à la main : des petits pas réguliers, un peu tremblés. */
export function aplanir(d: Dessin): { x: number; y: number; leve: boolean }[] {
  const pas = 0.05;
  const s: { x: number; y: number; leve: boolean }[] = [];
  const k = Math.random() * 9;
  for (const t of d.traits)
    t.forEach(([x, y], i) => {
      const [a, b] = t[Math.max(0, i - 1)];
      const n = Math.max(1, Math.ceil(Math.hypot(x - a, y - b) / pas));
      for (let j = 1; j <= n; j++) {
        const u = s.length * 0.31 + k;
        const w = d.tremble ?? 0;
        s.push({ x: a + ((x - a) * j) / n + Math.sin(u) * w * 0.7, y: b + ((y - b) * j) / n + Math.cos(u * 1.3) * w * 0.7, leve: i === 0 });
      }
    });
  return s;
}
