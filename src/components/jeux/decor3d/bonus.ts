/**
 * Les bonus, petits et vifs (course du rat, 22/12) : l'aimant, la cote x2 (ticket doré), le pot-de-vin (enveloppe).
 * Ils brillent la nuit dans leur couleur ; le halo et les étincelles se dessinent par-dessus, sur une toile 2D.
 */
import { Maillage, hex, melange } from "./maillage";
import { C, FACE, roulis } from "./formes";

/** L'aimant : attire les billets. */
export function aimant(): Maillage {
  const m = new Maillage();
  const n = 9,
    R = 0.13;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + (i / (n - 1)) * Math.PI,
      am = a;
    m.boite([Math.cos(am) * R, 0.05 + Math.sin(am) * R, 0], [0.05, 0.03, 0.05], C.rouge, 0.02, { axes: roulis(am + Math.PI / 2), g: 0.85, lum: 1.15 });
  }
  for (const s of [-1, 1]) {
    m.boite([s * R, 0.13, 0], [0.05, 0.08, 0.05], C.rouge, 0.02, { g: 0.85, lum: 1.15 });
    m.boite([s * R, 0.25, 0], [0.05, 0.04, 0.05], C.chrome, 0.02, { g: 0.95, lum: 1.3 });
  }
  return m;
}

/** La cote x2 : un ticket doré, « x2 » en relief. */
export function cote(): Maillage {
  const m = new Maillage();
  m.boite([0, 0.12, 0], [0.15, 0.2, 0.02], C.or, 0.04, { g: 0.95, lum: 1.3 });
  m.boite([0, 0.12, 0], [0.12, 0.17, 0.024], hex("#c2442e"), 0.03, { g: 0.7, lum: 1.15 });
  const blanc = hex("#fff4d6");
  for (const z of [-0.027, 0.027]) {
    // x
    for (const a of [0.75, -0.75]) m.boite([-0.05, 0.1, z], [0.012, 0.055, 0.005], blanc, 0.005, { axes: roulis(a), lum: 1.6 });
    // 2, à sept segments
    const seg = (x: number, y: number, w: number, h: number) => m.boite([x, y, z], [w, h, 0.005], blanc, 0.004, { lum: 1.6 });
    seg(0.05, 0.19, 0.035, 0.011);
    seg(0.085, 0.155, 0.011, 0.035);
    seg(0.05, 0.12, 0.035, 0.011);
    seg(0.015, 0.085, 0.011, 0.035);
    seg(0.05, 0.05, 0.035, 0.011);
  }
  return m;
}

/** Le pot-de-vin : une enveloppe d'où dépassent des billets ; elle te sauve d'un choc. */
export function potDeVin(): Maillage {
  const m = new Maillage();
  const kraft = hex("#e0b36a");
  for (const [x, a] of [[-0.05, 0.15], [0.05, -0.12]] as const) m.boite([x, 0.24, 0], [0.11, 0.06, 0.008], hex("#7cc48e"), 0.006, { axes: roulis(a), lum: 1.2 });
  m.boite([0, 0.12, 0], [0.19, 0.12, 0.025], kraft, 0.02, { g: 0.6, lum: 1.15 });
  m.prisme([[-0.19, 0.24], [0, 0.11], [0.19, 0.24]], -0.03, -0.024, melange(kraft, C.noir, 0.15), melange(kraft, C.noir, 0.15), { lum: 1.1 });
  m.tour([[0, 0], [0.04, 0], [0.04, 0.012], [0, 0.012]], [0, 0.12, -0.03], C.rouge, { g: 0.8, lum: 1.3, axes: FACE }, 14);
  return m;
}

