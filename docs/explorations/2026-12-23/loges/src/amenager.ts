/** Déplacer un objet au doigt ou à la souris : il suit le point touché, s'accroche au mur, monte sur un meuble, et revient s'il ne tient pas. */
import type { Decor } from "./decor";
import type { P3 } from "./format";
import { avecDessus, borner, bornerMur, COTES, HUITIEME, libre, longueurMur, meubleDe, pas, poseDe, repereMur, SALLE, tientSur, type Loge, type Objet } from "./monde";
import type { Scene } from "./moteur";

type Rayon = { o: P3; d: P3 };
const auPlan = ({ o, d }: Rayon, y: number): P3 | null => {
  const t = (y - o[1]) / d[1];
  return t > 0 && Number.isFinite(t) ? [o[0] + d[0] * t, y, o[2] + d[2] * t] : null;
};
const remplacer = (l: Loge, o: Objet): Loge => ({ ...l, objets: l.objets.map((q) => (q.i === o.i ? o : q)) });

/** Où irait l'objet `o` si on le lâchait là où pointe ce rayon. */
export function viser(l: Loge, decor: Decor, o: Objet, r: Rayon, prise: { h: number; dx: number; dz: number }): Objet | null {
  const m = meubleDe(o);
  if (m.pose === "mur") {
    let mieux: { t: number; o: Objet } | null = null;
    for (const mur of COTES) {
      if (!decor.murVisible(mur)) continue;
      const R = repereMur(mur);
      // Le mur dans son repère : x le long, z vers la pièce.
      const [nx, nz] = [R[8], R[10]];
      const t = ((R[12] - r.o[0]) * nx + (R[14] - r.o[2]) * nz) / (r.d[0] * nx + r.d[2] * nz);
      if (!(t > 0)) continue;
      const q: P3 = [r.o[0] + r.d[0] * t, r.o[1] + r.d[1] * t, r.o[2] + r.d[2] * t];
      const x = (q[0] - R[12]) * R[0] + (q[2] - R[14]) * R[2] + prise.dx;
      const dehors = Math.max(0, Math.abs(x) - longueurMur(mur) / 2);
      const [a, b] = bornerMur(m, mur, pas(x), pas(q[1] + prise.dz));
      const note = t + dehors * 40;
      if (!mieux || note < mieux.t) mieux = { t: note, o: { ...o, mur, x: a, y: b } };
    }
    return mieux?.o ?? null;
  }
  const tour = (o.r ?? 0) * HUITIEME;
  if (m.pose === "objet") {
    // Le plateau le plus proche de l'œil, sinon le sol.
    const enfants = new Set(avecDessus(l, o.i).map((q) => q.i));
    let mieux: { t: number; o: Objet } | null = null;
    for (const s of l.objets) {
      if (s.i === o.i || enfants.has(s.i)) continue;
      const v = decor.vivant(s.i);
      if (v?.o.mur && !decor.murVisible(v.o.mur)) continue;
      const p = poseDe(l, s);
      meubleDe(s).dessus?.forEach((d, k) => {
        if (!tientSur(m, d)) return;
        const q = auPlan(r, p.y + d.y);
        if (!q) return;
        const [c, n] = [Math.cos(p.ry), Math.sin(p.ry)];
        const x = (q[0] - p.x) * c - (q[2] - p.z) * n - (d.x ?? 0);
        const z = (q[0] - p.x) * n + (q[2] - p.z) * c - (d.z ?? 0);
        if (Math.abs(x) > d.l / 2 + 0.12 || Math.abs(z) > d.p / 2 + 0.12) return;
        const t = Math.hypot(q[0] - r.o[0], q[1] - r.o[1], q[2] - r.o[2]);
        if (mieux && mieux.t < t) return;
        const [ex, ez] = [Math.max(0, (d.l - m.l) / 2), Math.max(0, (d.p - m.p) / 2)];
        const { mur: _m, y: _y, ...reste } = o;
        mieux = { t, o: { ...reste, sur: s.i, k, x: Math.max(-ex, Math.min(ex, pas(x))), z: Math.max(-ez, Math.min(ez, pas(z))) } };
      });
    }
    if (mieux) return (mieux as { o: Objet }).o;
  }
  const q = auPlan(r, m.pose === "plafond" ? SALLE.h - m.h * 0.6 : prise.h);
  if (!q) return null;
  const { sur, k, ...reste } = o;
  void k;
  // Quitter un meuble : l'objet reprend sa place sous le doigt.
  const [dx, dz] = sur === undefined ? [prise.dx, prise.dz] : [0, 0];
  const [x, z] = borner(m, pas(q[0] + dx), pas(q[2] + dz), tour);
  return { ...reste, x, z };
}

/** Un objet tourné d'un huitième (ou de `n` huitièmes) ; il se recule du mur s'il le faut. */
export function tourner(l: Loge, o: Objet, n = 1): Objet | null {
  const m = meubleDe(o);
  if (o.mur) return null;
  const r = ((o.r ?? 0) + n + 8) % 8;
  if (o.sur !== undefined) return { ...o, r };
  const [x, z] = borner(m, o.x, o.z, r * HUITIEME);
  const q = { ...o, r, x, z };
  if (libre(remplacer(l, q), q)) return q;
  // Un petit pas de côté suffit souvent.
  for (const e of [0.125, 0.25, 0.375, 0.5])
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const [a, b] = borner(m, x + dx * e, z + dz * e, r * HUITIEME);
      const s = { ...q, x: a, z: b };
      if (libre(remplacer(l, s), s)) return s;
    }
  return null;
}
/** Un objet poussé d'un pas, vu de l'écran (flèches du clavier). */
export function pousser(l: Loge, o: Objet, dx: number, dz: number): Objet | null {
  const m = meubleDe(o);
  let q: Objet;
  if (o.mur) {
    const [x, y] = bornerMur(m, o.mur, o.x + dx, (o.y ?? 1.7) - dz);
    q = { ...o, x, y };
  } else if (o.sur !== undefined) {
    const s = l.objets.find((k) => k.i === o.sur);
    const d = s && meubleDe(s).dessus?.[o.k ?? 0];
    if (!d) return null;
    const [ex, ez] = [Math.max(0, (d.l - m.l) / 2), Math.max(0, (d.p - m.p) / 2)];
    q = { ...o, x: Math.max(-ex, Math.min(ex, o.x + dx)), z: Math.max(-ez, Math.min(ez, o.z + dz)) };
  } else {
    const [x, z] = borner(m, o.x + dx, o.z + dz, (o.r ?? 0) * HUITIEME);
    q = { ...o, x, z };
  }
  return libre(remplacer(l, q), q) ? q : null;
}
export { remplacer };

/** L'empreinte dessinée au sol sous l'objet tenu ou choisi. */
export function empreinte(l: Loge, o: Objet, bon: boolean): Scene["empreinte"] {
  const m = meubleDe(o);
  if (o.mur || o.sur !== undefined) return null;
  const p = poseDe(l, o);
  return { x: p.x, z: p.z, l: m.l, p: m.p, ry: p.ry, bon };
}
