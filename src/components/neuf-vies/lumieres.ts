/** Les neuf vies : la lumière de la nuit, qui change de quartier en quartier, jusqu'à l'aube au-dessus des nuages. */
import type { Lumiere } from "@/components/jeux/ville3d/moteur";
import { quartier, QUARTIERS } from "@/lib/neuf-vies/parcours";

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
// Une couleur de l'écran, remise dans la lumière de la scène (l'inverse de la courbe du moteur).
const courbe = (c: number) => {
  const v = Math.min(1, Math.max(0, (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14)));
  return v < 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
};
const inverse = (h: string) =>
  hex(h).map((v) => {
    let a = 0,
      b = 4;
    for (let i = 0; i < 24; i++) {
      const m = (a + b) / 2;
      if (courbe(m) < v) a = m;
      else b = m;
    }
    return a;
  });
/** La lumière de chaque quartier : lune, ciel, reflet du sol, brume, haut et bas du ciel. */
export const LUMIERES: Lumiere[] = [
  {
    lumLune: [0.95, 1.12, 1.75],
    ciel: [0.2, 0.25, 0.52],
    sol: [0.2, 0.12, 0.17],
    brume: "#7f8bd0",
    crete: "#c3cbf6",
    loin: "#2f3a78",
    cH: "#141a4c",
    cB: "#4a4f9e",
    aube: 0,
  },
  {
    lumLune: [1.0, 1.05, 1.7],
    ciel: [0.24, 0.23, 0.55],
    sol: [0.24, 0.12, 0.16],
    brume: "#8a80cf",
    crete: "#d3c4f5",
    loin: "#3b3280",
    cH: "#1b1450",
    cB: "#6a4aa6",
    aube: 0.05,
  },
  {
    lumLune: [1.05, 1.18, 1.7],
    ciel: [0.22, 0.31, 0.6],
    sol: [0.2, 0.15, 0.24],
    brume: "#7fa0dc",
    crete: "#cfe4fb",
    loin: "#2a4688",
    cH: "#0f1f58",
    cB: "#3f74b8",
    aube: 0.1,
  },
  {
    lumLune: [1.45, 1.1, 1.3],
    ciel: [0.4, 0.27, 0.5],
    sol: [0.34, 0.17, 0.2],
    brume: "#e39ab0",
    crete: "#ffd9cf",
    loin: "#7a4a8c",
    cH: "#3a2a7a",
    cB: "#f08f8a",
    aube: 0.8,
  },
].map((a) => ({ ...a, brumeVue: hex(a.brume), brume: inverse(a.brume), crete: hex(a.crete), loin: inverse(a.loin), cH: hex(a.cH), cB: hex(a.cB) }));
const TEINTES = ["lumLune", "ciel", "sol", "brume", "loin", "brumeVue", "crete", "cH", "cB"] as const;
const melanger = (a: Lumiere, b: Lumiere, t: number): Lumiere => {
  const r = { ...a, aube: a.aube + (b.aube - a.aube) * t };
  for (const k of TEINTES) r[k] = a[k].map((v, i) => v + (b[k][i] - v) * t);
  return r;
};

/** La lumière à cette hauteur : elle change en douceur à l'approche d'un nouveau quartier. */
export function lumiereA(y: number): Lumiere {
  const q = quartier(y);
  if (q === QUARTIERS.length - 1) return LUMIERES[q];
  const t = Math.min(1, Math.max(0, (y - QUARTIERS[q + 1].y + 16) / 16));
  return t ? melanger(LUMIERES[q], LUMIERES[q + 1], t * t * (3 - 2 * t)) : LUMIERES[q];
}
