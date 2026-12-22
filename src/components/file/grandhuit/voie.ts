/** La voie du grand huit : la descente où attend le train, un virage, la boucle, et le retour derrière le parc. Sans navigateur. */
import { croix, melanger, norme, plus } from "@/components/jeux/plein-jour/matrices";
import type { P3 } from "@/components/jeux/ville3d/briques";

/** Un point de la voie : sa place, sa direction, son « haut », sa droite, et sa distance depuis le départ. */
export type PointVoie = { p: P3; t: P3; h: P3; r: P3; s: number };

/** Le pied de la descente, sa pente, et la boucle (centre x et y, rayon, profondeur à l'entrée et à la sortie). */
const BAS: P3 = [0, 2.4, 0];
const PENTE: P3 = [0, -0.77, 0.638];
export const BOUCLE = { x: 18, y: 6.4, r: 5.6, z0: 9.6, z1: 7 };
/** La longueur de la descente : de quoi garer douze wagons. */
const DESCENTE = 26;

function tracer() {
  const avant: P3[] = [];
  for (let d = -DESCENTE; d <= 0; d += 2) avant.push(plus(BAS, PENTE, d));
  avant.push([0, 1.15, 1.9], [0.5, 0.8, 4.6], [3.4, 0.8, 8], [8, 0.8, 9.6], [13, 0.8, 9.6], [BOUCLE.x, 0.8, BOUCLE.z0]);
  const sommet: P3 = [0, 23.7, -21];
  const apres: P3[] = [[BOUCLE.x, 0.8, BOUCLE.z1], [23, 0.8, 6.8], [29, 1.4, 4.6], [33, 3.4, -1], [32, 6.4, -8], [27, 5, -16], [19, 3.4, -23], [9, 8.4, -28], [2, 17.4, -29], [0, 22.2, -25.4], sommet];

  const bruts: { p: P3; h?: P3 }[] = [];
  const entre = (a: P3, b: P3, c: P3, d: P3, t: number) =>
    [0, 1, 2].map((i) => 0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t * t * t)) as P3;
  const courbe = (points: P3[], debut: P3, fin: P3) => {
    const q = [debut, ...points, fin];
    for (let k = 1; k < q.length - 2; k++) {
      const n = Math.max(4, Math.round(Math.hypot(...plus(q[k + 1], q[k], -1)) / 0.4));
      for (let i = 0; i < n; i++) bruts.push({ p: entre(q[k - 1], q[k], q[k + 1], q[k + 2], i / n) });
    }
  };
  courbe(avant, sommet, [23, 0.8, BOUCLE.z0]);
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2;
    bruts.push({ p: [BOUCLE.x + Math.sin(a) * BOUCLE.r, BOUCLE.y - Math.cos(a) * BOUCLE.r, BOUCLE.z0 + (BOUCLE.z1 - BOUCLE.z0) * (i / 90)], h: [-Math.sin(a), Math.cos(a), 0] });
  }
  courbe([...apres, avant[0]], [13, 0.8, BOUCLE.z1], avant[1]);

  const n = bruts.length;
  let s = 0;
  const points = bruts.map(({ p, h }, i): PointVoie => {
    const suivant = bruts[(i + 1) % n].p;
    const t = norme(plus(suivant, bruts[(i + n - 1) % n].p, -1));
    const r = norme(croix(h ?? [0, 1, 0], t));
    const point = { p, t, r, h: croix(t, r), s };
    s += Math.hypot(...plus(suivant, p, -1));
    return point;
  });
  return { points, longueur: s };
}

export const VOIE = tracer();

/** La voie à la distance `s` du départ (elle boucle sur elle-même). */
export function surLaVoie(s: number): { p: P3; t: P3; h: P3 } {
  const { points, longueur } = VOIE;
  const d = ((s % longueur) + longueur) % longueur;
  let bas = 0;
  let haut = points.length - 1;
  while (bas < haut) {
    const m = (bas + haut + 1) >> 1;
    if (points[m].s <= d) bas = m;
    else haut = m - 1;
  }
  const a = points[bas];
  const b = points[(bas + 1) % points.length];
  const u = (d - a.s) / ((bas === points.length - 1 ? longueur : b.s) - a.s || 1);
  return { p: melanger(a.p, b.p, u), t: norme(melanger(a.t, b.t, u)), h: norme(melanger(a.h, b.h, u)) };
}

const ecart = (q: PointVoie, p: P3) => Math.hypot(...plus(q.p, p, -1));
/** Où s'arrête la tête du train, au pied de la descente. */
export const S_DEPART = VOIE.points.reduce((m, q) => (ecart(q, BAS) < ecart(m, BAS) ? q : m)).s - 0.9;
/** Le sommet de la boucle. */
export const S_BOUCLE = VOIE.points.reduce((m, q) => (ecart(q, [BOUCLE.x, BOUCLE.y + BOUCLE.r, 8.3]) < ecart(m, [BOUCLE.x, BOUCLE.y + BOUCLE.r, 8.3]) ? q : m)).s;
/** D'un wagon au suivant. */
export const PAS_WAGON = 1.95;
