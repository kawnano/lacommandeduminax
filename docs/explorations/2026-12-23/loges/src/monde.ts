/**
 * Une loge, sans navigateur : ce qu'on enregistre, où chaque objet se trouve, ce qui se touche, et le chemin de la figurine.
 * Le serveur pourrait relire une loge avec les mêmes fonctions (`valider`).
 */
import { appliquer, echelle, mul, suite, tourY, tourZ, translation, type Matrice } from "@/components/jeux/plein-jour/matrices";
import { parId } from "./catalogue";
import type { Bouge, Meuble, P3, Place } from "./format";

export const SALLE = { l: 8, p: 6.5, h: 3.6 };
export const COTES = ["fond", "gauche", "droite"] as const;
export type Cote = (typeof COTES)[number];
export type Heure = "jour" | "soir" | "nuit";

/** Un objet posé. `r` : en huitièmes de tour. */
export type Objet = {
  /** Son numéro dans la loge. */
  i: number;
  /** L'objet du catalogue. */
  m: string;
  x: number;
  z: number;
  r?: number;
  /** Au mur : lequel, `x` le long du mur, `y` son milieu. */
  mur?: Cote;
  y?: number;
  /** Sur un meuble : son numéro, et lequel de ses plateaux ; `x` et `z` partent du milieu du plateau. */
  sur?: number;
  k?: number;
  /** La version de couleurs ; sur une affiche, le jeu. */
  c?: number;
  /** Éteint (1) alors qu'il s'allume tout seul. */
  e?: 1;
};
export type Loge = { mur: string; cm: number; sol: string; cs: number; heure: Heure; objets: Objet[]; compagnon: string | null };

export const HUITIEME = Math.PI / 4;
/** Le pas des positions. */
export const PAS = 0.125;
/** De combien un mur dépasse : les étais de la mine, le velours. */
const RELIEF: Record<string, number> = { roche: 0.17, capiton: 0.1, planches: 0.08, rayures: 0.05, boiseries: 0.05, deco: 0.05 };
export const relief = (mur: string) => RELIEF[mur] ?? 0.05;

const tourX = (a: number): Matrice => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
};
/** Le mouvement d'une partie autour de son pivot. */
export const matriceBouge = ({ x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, e = 1 }: Bouge) => suite(translation(x, y, z), tourY(ry), tourX(rx), tourZ(rz), echelle(e));

const TOUR_MUR: Record<Cote, number> = { fond: 0, gauche: Math.PI / 2, droite: -Math.PI / 2 };
/** Le repère d'un mur : x le long du mur, y vers le haut, z vers la pièce. */
export function repereMur(cote: Cote): Matrice {
  if (cote === "fond") return translation(0, 0, -SALLE.p / 2);
  return mul(translation(cote === "gauche" ? -SALLE.l / 2 : SALLE.l / 2, 0, 0), tourY(TOUR_MUR[cote]));
}
export const longueurMur = (cote: Cote) => (cote === "fond" ? SALLE.l : SALLE.p);

export type Pose3d = { x: number; y: number; z: number; ry: number };
export const meubleDe = (o: Objet): Meuble => parId.get(o.m)!;
const table = (loge: Loge) => new Map(loge.objets.map((o) => [o.i, o]));

/** Où est un objet dans la pièce. */
export function poseDe(loge: Loge, o: Objet, par = table(loge)): Pose3d {
  const m = meubleDe(o);
  if (o.mur) {
    const [x, y, z] = appliquer(repereMur(o.mur), [o.x, o.y ?? 1.7, relief(loge.mur)]);
    return { x, y, z, ry: TOUR_MUR[o.mur] };
  }
  const support = o.sur !== undefined ? par.get(o.sur) : undefined;
  if (support) {
    const q = poseDe(loge, support, par);
    const d = meubleDe(support).dessus?.[o.k ?? 0] ?? { y: 0, l: 0, p: 0 };
    const [x, y, z] = appliquer(mul(translation(q.x, q.y, q.z), tourY(q.ry)), [(d.x ?? 0) + o.x, d.y, (d.z ?? 0) + o.z]);
    return { x, y, z, ry: q.ry + (o.r ?? 0) * HUITIEME };
  }
  return { x: o.x, y: m.pose === "plafond" ? SALLE.h : 0, z: o.z, ry: (o.r ?? 0) * HUITIEME };
}
export const matrice = (p: Pose3d) => mul(translation(p.x, p.y, p.z), tourY(p.ry));

/** Une place de l'objet, dans la pièce. Au mur, au plafond ou sur un meuble, sa hauteur part du sol. */
export function placeDans(o: Objet, p: Pose3d, q: Place): Pose3d {
  const [x, y, z] = appliquer(matrice(p), [q.x, 0, q.z]);
  const auSol = !o.mur && o.sur === undefined && meubleDe(o).pose !== "plafond";
  return { x, y: (auSol ? y : 0) + q.y, z, ry: p.ry + (q.ry ?? 0) };
}

/* ── Ce qui se touche ── */

type Rect = { x: number; z: number; hx: number; hz: number; a: number };
const TOLERANCE = 0.05;
const rect = (p: Pose3d, m: Meuble, marge = 0): Rect => ({ x: p.x, z: p.z, hx: m.l / 2 - marge, hz: m.p / 2 - marge, a: p.ry });
/** Deux rectangles tournés se chevauchent-ils ? */
function touchent(a: Rect, b: Rect) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  for (const r of [a, b])
    for (const t of [0, Math.PI / 2]) {
      const [ux, uz] = [Math.cos(r.a + t), -Math.sin(r.a + t)];
      const rayon = (q: Rect) => Math.abs(Math.cos(q.a) * ux - Math.sin(q.a) * uz) * q.hx + Math.abs(Math.sin(q.a) * ux + Math.cos(q.a) * uz) * q.hz;
      if (Math.abs(dx * ux + dz * uz) >= rayon(a) + rayon(b)) return false;
    }
  return true;
}
/** Ramène un objet du sol ou du plafond entre les murs. */
export function borner(m: Meuble, x: number, z: number, ry: number, bord = 0.06): [number, number] {
  const c = Math.abs(Math.cos(ry));
  const s = Math.abs(Math.sin(ry));
  const ex = SALLE.l / 2 - bord - (c * m.l + s * m.p) / 2;
  const ez = (s * m.l + c * m.p) / 2;
  return [ex < 0 ? 0 : Math.max(-ex, Math.min(ex, x)), Math.max(-SALLE.p / 2 + bord + ez, Math.min(SALLE.p / 2 - ez, z))];
}
/** Ramène un objet dans son mur. */
export function bornerMur(m: Meuble, cote: Cote, x: number, y: number): [number, number] {
  const ex = Math.max(0, longueurMur(cote) / 2 - m.l / 2 - 0.08);
  const bas = m.h / 2 + 0.16;
  const haut = SALLE.h - m.h / 2 - 0.12;
  return [Math.max(-ex, Math.min(ex, x)), haut < bas ? (haut + bas) / 2 : Math.max(bas, Math.min(haut, y))];
}
export const pas = (v: number) => Math.round(v / PAS) * PAS;

/** Un objet peut-il être là ? */
export function libre(loge: Loge, o: Objet, par = table(loge)): boolean {
  const m = meubleDe(o);
  if (m.pose === "tapis") return true;
  const p = poseDe(loge, o, par);
  const a = rect(p, m, TOLERANCE);
  for (const q of loge.objets) {
    if (q.i === o.i || q.sur === o.i) continue;
    const n = meubleDe(q);
    if (o.mur || q.mur) {
      if (o.mur !== q.mur) continue;
      if (Math.abs(q.x - o.x) < (m.l + n.l) / 2 - TOLERANCE && Math.abs((q.y ?? 0) - (o.y ?? 0)) < (m.h + n.h) / 2 - TOLERANCE) return false;
      continue;
    }
    if (n.pose === "tapis" || (m.pose === "plafond") !== (n.pose === "plafond")) continue;
    if (o.sur !== undefined || q.sur !== undefined) {
      if (o.sur !== q.sur || o.k !== q.k) continue;
      if (Math.hypot(q.x - o.x, q.z - o.z) < (Math.min(m.l, m.p) + Math.min(n.l, n.p)) / 2 - 0.08) return false;
      continue;
    }
    if (touchent(a, rect(poseDe(loge, q, par), n, TOLERANCE))) return false;
  }
  return true;
}
/** Ce qui est posé sur un meuble, et sur ce qui est posé dessus. */
export function avecDessus(loge: Loge, i: number): Objet[] {
  const poses = loge.objets.filter((o) => o.sur === i);
  return [...poses, ...poses.flatMap((o) => avecDessus(loge, o.i))];
}

/** La première place libre, au plus près de `vers`. */
export function trouverPlace(loge: Loge, m: Meuble, vers: P3 = [0, 0, 0.3]): Partial<Objet> | null {
  const essai: Objet = { i: -1, m: m.id, x: 0, z: 0 };
  const par = table(loge);
  let mieux: { d: number; o: Partial<Objet> } | null = null;
  const garder = (d: number, o: Partial<Objet>) => {
    if (mieux && mieux.d <= d) return;
    if (libre(loge, { ...essai, ...o }, par)) mieux = { d, o };
  };
  if (m.pose === "mur") {
    for (const mur of ["fond", "gauche"] as const)
      for (let x = -3.75; x <= 3.75; x += 0.25)
        for (const y of [1.75, 2.25, 1.25, 2.75]) {
          const [a, b] = bornerMur(m, mur, x, y);
          garder(Math.abs(a) + Math.abs(b - 1.75) * 2 + (mur === "fond" ? 0 : 2.5), { mur, x: a, y: b });
        }
    return (mieux as { o: Partial<Objet> } | null)?.o ?? null;
  }
  if (m.pose === "objet")
    for (const q of loge.objets) {
      const s = meubleDe(q);
      s.dessus?.forEach((d, k) => {
        if (!tientSur(m, d)) return;
        const ex = Math.max(0, (d.l - m.l) / 2);
        for (let x = -ex; x <= ex + 0.01; x += Math.max(0.2, ex)) garder(Math.hypot(poseDe(loge, q, par).x - vers[0], poseDe(loge, q, par).z - vers[2]) - 20, { sur: q.i, k, x, z: 0 });
      });
    }
  for (let x = -3.5; x <= 3.5; x += 0.25)
    for (let z = -3; z <= 3; z += 0.25) {
      const [a, b] = borner(m, x, z, 0);
      garder(Math.hypot(a - vers[0], b - vers[2]), { x: a, z: b });
    }
  return (mieux as { o: Partial<Objet> } | null)?.o ?? null;
}
/** Un petit objet tient-il sur ce plateau ? Un peu de débord ne gêne pas. */
export const tientSur = (m: Meuble, d: { l: number; p: number }) => m.l <= d.l + 0.16 && m.p <= d.p + 0.26;

/* ── Se déplacer ── */

export const CASE = 0.25;
const NX = Math.round(SALLE.l / CASE);
const NZ = Math.round(SALLE.p / CASE);
const CORPS = 0.27;
export type Sol = { bouche: Uint8Array };
const caseDe = (x: number, z: number) => Math.max(0, Math.min(NX - 1, Math.floor((x + SALLE.l / 2) / CASE))) + NX * Math.max(0, Math.min(NZ - 1, Math.floor((z + SALLE.p / 2) / CASE)));
const centre = (k: number): [number, number] => [((k % NX) + 0.5) * CASE - SALLE.l / 2, (Math.floor(k / NX) + 0.5) * CASE - SALLE.p / 2];

/** Les cases où une figurine ne peut pas marcher. */
export function carteSol(loge: Loge): Sol {
  const bouche = new Uint8Array(NX * NZ);
  const par = table(loge);
  const rects = loge.objets.filter((o) => !o.mur && o.sur === undefined && (meubleDe(o).pose === "sol" || meubleDe(o).pose === "objet")).map((o) => rect(poseDe(loge, o, par), meubleDe(o), -CORPS + 0.08));
  for (let k = 0; k < bouche.length; k++) {
    const [x, z] = centre(k);
    if (Math.abs(x) > SALLE.l / 2 - 0.3 || z < -SALLE.p / 2 + 0.3 || z > SALLE.p / 2 - 0.2) bouche[k] = 1;
    else
      for (const r of rects) {
        const [dx, dz] = [x - r.x, z - r.z];
        const [u, v] = [dx * Math.cos(r.a) - dz * Math.sin(r.a), dx * Math.sin(r.a) + dz * Math.cos(r.a)];
        if (Math.abs(u) < r.hx && Math.abs(v) < r.hz) {
          bouche[k] = 1;
          break;
        }
      }
  }
  return { bouche };
}
export const libreIci = (s: Sol, x: number, z: number) => !s.bouche[caseDe(x, z)];
/** Le chemin le plus court jusqu'au point accessible le plus proche de l'arrivée. */
export function chemin(s: Sol, x0: number, z0: number, x1: number, z1: number): [number, number][] {
  const n = NX * NZ;
  const vient = new Int32Array(n).fill(-1);
  const cout = new Float32Array(n).fill(Infinity);
  let depart = caseDe(x0, z0);
  if (s.bouche[depart]) {
    let d = Infinity;
    for (let k = 0; k < n; k++) {
      const [x, z] = centre(k);
      const e = Math.hypot(x - x0, z - z0);
      if (!s.bouche[k] && e < d) [d, depart] = [e, k];
    }
    if (d === Infinity) return [];
  }
  cout[depart] = 0;
  // Peu de cases : une file triée à la main suffit.
  const file = [depart];
  let but = depart;
  let ecart = Infinity;
  while (file.length) {
    let q = 0;
    for (let k = 1; k < file.length; k++) if (cout[file[k]] < cout[file[q]]) q = k;
    const k = file.splice(q, 1)[0];
    const [x, z] = centre(k);
    const e = Math.hypot(x - x1, z - z1) + cout[k] * 0.02;
    if (e < ecart) [ecart, but] = [e, k];
    const cx = k % NX;
    const cz = Math.floor(k / NX);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const [a, b] = [cx + dx, cz + dz];
      if (a < 0 || b < 0 || a >= NX || b >= NZ) continue;
      const v = a + b * NX;
      if (s.bouche[v] || (dx && dz && (s.bouche[a + cz * NX] || s.bouche[cx + b * NX]))) continue;
      const c = cout[k] + (dx && dz ? 1.414 : 1);
      if (c < cout[v] - 1e-4) {
        if (cout[v] === Infinity) file.push(v);
        cout[v] = c;
        vient[v] = k;
      }
    }
  }
  const pts: [number, number][] = [];
  for (let k = but; k >= 0; k = vient[k]) pts.unshift(centre(k));
  // On coupe les zigzags : on garde un point seulement si la ligne droite est bouchée.
  const droit = ([ax, az]: [number, number], [bx, bz]: [number, number]) => {
    const d = Math.hypot(bx - ax, bz - az);
    for (let t = 0.1; t < d; t += 0.1) if (!libreIci(s, ax + ((bx - ax) * t) / d, az + ((bz - az) * t) / d)) return false;
    return true;
  };
  const net: [number, number][] = [];
  let ici: [number, number] = [x0, z0];
  for (let k = 0; k < pts.length; ) {
    let j = k;
    while (j + 1 < pts.length && droit(ici, pts[j + 1])) j++;
    net.push(pts[j]);
    ici = pts[j];
    k = j + 1;
  }
  if (libreIci(s, x1, z1) && net.length) net[net.length - 1] = [x1, z1];
  return net;
}

/* ── Relire une loge venue d'ailleurs ── */

export const MAX_OBJETS = 60;
/** Garde ce qui est valable d'une loge enregistrée : objets connus, à l'intérieur, sans doublon ni chevauchement. */
export function valider(brut: unknown, vide: Loge, murs: readonly string[], sols: readonly string[]): Loge {
  const b = (typeof brut === "object" && brut ? brut : {}) as Partial<Loge>;
  const entier = (v: unknown, max: number) => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < max ? v : 0);
  const nombre = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
  const loge: Loge = {
    mur: murs.includes(b.mur ?? "") ? b.mur! : vide.mur,
    cm: entier(b.cm, 8),
    sol: sols.includes(b.sol ?? "") ? b.sol! : vide.sol,
    cs: entier(b.cs, 8),
    heure: (["jour", "soir", "nuit"] as const).find((h) => h === b.heure) ?? vide.heure,
    objets: [],
    compagnon: typeof b.compagnon === "string" ? b.compagnon : null,
  };
  const vus = new Set<number>();
  // Les meubles d'abord : ce qui est posé dessus a besoin d'eux.
  const objets = (Array.isArray(b.objets) ? b.objets : []).filter((o) => o && typeof o === "object" && parId.has(o.m) && Number.isInteger(o.i));
  for (const o of [...objets.filter((q) => q.sur === undefined), ...objets.filter((q) => q.sur !== undefined)]) {
    if (vus.has(o.i) || loge.objets.length >= MAX_OBJETS) continue;
    const m = parId.get(o.m)!;
    const q: Objet = { i: o.i, m: o.m, x: nombre(o.x), z: nombre(o.z), r: entier(o.r, 8), c: entier(o.c, 16) };
    if (o.e) q.e = 1;
    if (m.pose === "mur") {
      q.mur = COTES.find((k) => k === o.mur) ?? "fond";
      [q.x, q.y] = bornerMur(m, q.mur, q.x, nombre(o.y) || 1.7);
    } else if (o.sur !== undefined) {
      const s = loge.objets.find((k) => k.i === o.sur);
      const d = s && meubleDe(s).dessus?.[entier(o.k, 8)];
      if (m.pose !== "objet" || !s || !d) continue;
      Object.assign(q, { sur: s.i, k: entier(o.k, 8), x: Math.max(-d.l / 2, Math.min(d.l / 2, q.x)), z: Math.max(-d.p / 2, Math.min(d.p / 2, q.z)) });
    } else [q.x, q.z] = borner(m, q.x, q.z, (q.r ?? 0) * HUITIEME);
    if (!libre(loge, q)) continue;
    vus.add(q.i);
    loge.objets.push(q);
  }
  return loge;
}
