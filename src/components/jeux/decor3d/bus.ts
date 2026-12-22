/**
 * Le bus garé et la rampe de chantier qui monte sur son toit (course du rat, 22/12) : on court sur les toits.
 * Le bus fait BUS de long à partir de z = 0, son toit plat est à TOIT ; la rampe va de z = -RAMPE à 0.
 */
import { Maillage, hex, melange, type Couleur } from "./maillage";
import { C, rond } from "./formes";

export const TOIT = 1.8,
  BUS = 7,
  RAMPE = 4;
/** Les trois livrées des bus. */
export const LIVREES: readonly (readonly [string, string])[] = [
  ["#7fc4b0", "#efe4cc"],
  ["#f2c230", "#d63a2a"],
  ["#f6c3bb", "#22396b"],
];

function roue(m: Maillage, x: number, y: number, z: number, r: number) {
  m.prisme(rond(r, 16, z, y), x - 0.07, x + 0.07, C.noir, C.noir, { g: 0.2 }, "x");
  const s = Math.sign(x);
  m.prisme(rond(r * 0.45, 10, z, y), x + s * 0.07 - 0.005, x + s * 0.07 + s * 0.012, C.gris, hex("#d9dee2"), { g: 0.6 }, "x");
}

/** Le bus garé, vu de l'arrière ; toit plat à 1,8 où l'on court. */
export function bus(corps: Couleur, bande: Couleur): Maillage {
  const m = new Maillage();
  const L = BUS;
  m.boite([0, 1.02, L / 2], [0.56, 0.7, L / 2], corps, 0.12);
  m.boite([0, TOIT - 0.04, L / 2], [0.53, 0.05, L / 2 - 0.08], melange(corps, C.blanc, 0.55), 0.05);
  for (const z of [2, 4.8]) m.boite([0, TOIT + 0.03, z], [0.22, 0.03, 0.3], melange(corps, C.noir, 0.15), 0.02);
  for (const s of [-1, 1]) {
    m.boite([s * 0.565, 0.72, L / 2], [0.01, 0.07, L / 2 - 0.15], bande, 0.01);
    for (let i = 0; i < 6; i++) m.boite([s * 0.565, 1.28, 0.55 + i * 1.08], [0.012, 0.22, 0.42], C.verre, 0.04, { g: 0.9, lum: 0.5 });
  }
  m.boite([0, 1.33, -0.005], [0.42, 0.2, 0.012], C.verre, 0.05, { g: 0.9, lum: 0.5 });
  m.boite([0, 0.72, -0.005], [0.5, 0.07, 0.012], bande, 0.02);
  for (const x of [-0.44, 0.44]) m.boite([x, 0.95, -0.005], [0.06, 0.1, 0.014], C.rouge, 0.03, { g: 0.8, lum: 0.7 });
  m.boite([0, 0.36, -0.03], [0.58, 0.07, 0.05], C.noir, 0.03);
  for (let i = 0; i < 4; i++) m.boite([0, 0.52 + i * 0.045, -0.01], [0.26, 0.012, 0.012], melange(corps, C.noir, 0.4), 0.004);
  for (const z of [1.1, 5.6]) for (const x of [-0.5, 0.5]) roue(m, x, 0.3, z, 0.28);
  return m;
}

/** La rampe : une planche de chantier sur des caisses, rayée jaune et noir, de 0 à 1,8 sur 4 (repère : z de -4 à 0). */
export function rampe(): Maillage {
  const m = new Maillage();
  const a = Math.atan2(TOIT, RAMPE),
    l = Math.hypot(TOIT, RAMPE);
  const axes = [
    [1, 0, 0],
    [0, Math.cos(a), -Math.sin(a)],
    [0, Math.sin(a), Math.cos(a)],
  ] as const;
  m.boite([0, TOIT / 2 - 0.05, -RAMPE / 2], [0.52, 0.05, l / 2], C.kraft, 0.03, { axes });
  for (let i = 0; i < 7; i++) {
    const t = (i + 0.5) / 7;
    m.boite([0, t * TOIT + 0.005, -RAMPE + t * RAMPE], [0.5, 0.012, 0.09], i % 2 ? C.noir : C.jaune, 0.008, { axes });
  }
  for (const [z, h] of [
    [-1, 1.2],
    [-2.3, 0.7],
  ] as const)
    m.boite([0, h / 2, z], [0.42, h / 2, 0.4], hex("#b98a4c"), 0.03);
  return m;
}

