/** Lit les modèles du photomaton : décors (`.decor`), figurines, mains et objets (`.corps`), et accroche chaque point à ses os. */
import { deballer } from "@/components/jeux/figurines3d";
import { creerVisage3d, type Maillage, type VisagePret } from "@/components/figurines/visage3d";
import { PROPORTIONS } from "@/lib/figurines-animees";
import { VISAGES } from "@/lib/visages";
import type { V3 } from "./lumiere";

/** Du fichier à la sculpture : `x * K`, `y * K + C`, `z * K`. */
export const K = 0.8 / 0.9, C = 1.15 / 0.9;

export type Bras = { E: V3; a: number; b: number; /** Rayons à l'épaule, au coude et au poignet. */ r: readonly number[]; main: number; peau: V3 };
/** D'après figurines/sculptures.mjs, écrit par construire.mjs. */
export type Squelette = Record<string, Bras>;

/** La direction des bras dans les modèles. */
export const D: V3 = [0.9063, -0.4226, 0];
/** Les os du corps. Les bras sont un modèle à part, avec leurs deux os. */
export const OS = { tronc: 0, tete: 1, jambeG: 2, jambeD: 3 } as const;
export const NB_OS = 8;

const lire = async (adresse: string) => {
  const r = await fetch(adresse);
  if (!r.ok) throw new Error(`Introuvable : ${adresse}`);
  return r.arrayBuffer();
};

export type Decor = {
  t: {
    n: number; ni: number; env: { l: number; h: number; max: number }; sh: number[]; cle: { vers: [number, number, number]; part: number };
    vue: { cible: [number, number, number]; distance: number; azimut: number; hauteur: number; focale: number };
    limites: { azimut: [number, number]; hauteur: [number, number]; distance: [number, number] };
    zone: { x: [number, number]; z: [number, number]; y: number }; places?: { nom: string; x: number; y: number; z: number; lacet: number }[]; sol: number;
  };
  P: Int16Array; N: Int8Array; C: Uint8Array; L: Uint8Array; I: Uint32Array; E: Float32Array; echelle: number; centre: number[]; lum: number;
};

export async function lireDecor(adresse: string): Promise<Decor> {
  const brut = await lire(adresse);
  const o = new Uint8Array(await new Response(new Blob([brut]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  const lt = new DataView(o.buffer).getUint32(0, true), t = JSON.parse(new TextDecoder().decode(o.subarray(4, 4 + lt)));
  let ou = 4 + lt;
  const n: number = t.n, prendre = (k: number) => o.subarray(ou, (ou += k));
  const P = new Int16Array(n * 4), N = new Int8Array(n * 4), couleur = new Uint8Array(n * 4), L = new Uint8Array(n * 4);
  for (let k = 0; k < 3; k++) {
    const b = prendre(n), h = prendre(n);
    let v = 0;
    for (let i = 0; i < n; i++) P[i * 4 + k] = v = (v + (b[i] | (h[i] << 8))) & 65535;
  }
  for (let k = 0; k < 2; k++) { const a = prendre(n); for (let i = 0; i < n; i++) N[i * 4 + k] = a[i]; }
  for (const M of [couleur, L]) for (let k = 0; k < 3; k++) { const a = prendre(n); for (let i = 0; i < n; i++) M[i * 4 + k] = a[i]; }
  for (const M of [couleur, L]) { const a = prendre(n); for (let i = 0; i < n; i++) M[i * 4 + 3] = a[i]; } // rugosité, puis genre
  const I = new Uint32Array(t.ni), [a, b, c] = [prendre(t.ni), prendre(t.ni), prendre(t.ni)];
  for (let i = 0, v = 0; i < t.ni; i++) { const z = a[i] | (b[i] << 8) | (c[i] << 16); v += z & 1 ? -(z + 1) / 2 : z / 2; I[i] = v; }
  const ne = t.env.l * t.env.h, e = prendre(ne * 3), E = new Float32Array(ne * 4);
  for (let i = 0; i < ne; i++) { for (let k = 0; k < 3; k++) E[i * 4 + k] = (e[i * 3 + k] / 255) ** 2 * t.env.max; E[i * 4 + 3] = 1; }
  return { t, P, N, C: couleur, L, I, E, echelle: t.echelle, centre: t.centre, lum: t.lum };
}

/** Le quadrillage des directions autour de la tête : 24 en tour, 12 en hauteur. */
const TOURS = 24, ETAGES = 12;
const case_ = (d: readonly number[], l: number) => { const u = Math.floor(((Math.atan2(d[0], d[2]) / Math.PI + 1) / 2) * TOURS) % TOURS, v = Math.min(ETAGES - 1, Math.floor((Math.asin(d[1] / l) / Math.PI + 0.5) * ETAGES)); return [u, v] as const; };
/** Jusqu'où va la tête dans une direction, aux alentours de la largeur d'une main. */
export function bordTete(t: NonNullable<Corps["tete"]>, d: readonly number[]) {
  const [u, v] = case_(d, Math.hypot(...d));
  let m = 0;
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (v + j >= 0 && v + j < ETAGES) m = Math.max(m, t.loin[(v + j) * TOURS + ((u + i + TOURS) % TOURS)] * (i && j ? 0.96 : 1));
  return m;
}

const pente = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export type Corps = {
  m: Maillage;
  /** Par point : deux os et le poids du premier (sur 255). */
  os?: Uint8Array;
  visage?: VisagePret;
  /** En sculpture : le cou et la hanche. */
  cou: number; hanche: number; haut: number;
  /** Le tour du tronc par hauteur (pas de 0,05) : demi-largeur, devant. */
  tour: { large: number[]; devant: number[] };
  /** La tête vue de son milieu : jusqu'où elle va dans chaque direction (0 où il n'y a rien). */
  tete?: { milieu: V3; loin: Float32Array };
};

/** Une figurine : son visage, et ses os. */
export async function lireFigurine(adresse: string, id: string, oter?: (x: number, y: number, z: number, r: number, v: number, b: number) => boolean): Promise<Corps> {
  const nu = await deballer(await lire(adresse));
  const visage = VISAGES[id] ? creerVisage3d(nu, VISAGES[id]) : undefined, m: Maillage = visage ?? nu;
  const p = PROPORTIONS[id as keyof typeof PROPORTIONS] ?? PROPORTIONS.arbitre, zmin = ("zmin" in p ? p.zmin : -0.45) * K, zmax = ("zmax" in p ? (p as { zmax: number }).zmax : 0.45) * K;
  const cou = p.cou * K + C, hanche = p.hanche * K + C, larg = p.larg * K, pas = (m.echelle / 2047) * K;
  const os = new Uint8Array(m.n * 4), tour = { large: new Array(48).fill(0), devant: new Array(48).fill(0) };
  const [et, , yt, zt] = VISAGES[id]?.place ?? [1, 0, 0, 0], milieu: V3 = [0, 1.36 * et + yt, zt], loin = new Float32Array(TOURS * ETAGES);
  let haut = 0;
  for (let i = 0; i < m.n; i++) {
    const x = m.points[i * 4] * pas, y = m.points[i * 4 + 1] * pas + C, z = m.points[i * 4 + 2] * pas, g = x >= 0;
    if (oter?.(x, y, z, m.couleurs[i * 4] / 255, m.couleurs[i * 4 + 1] / 255, m.couleurs[i * 4 + 2] / 255)) m.reste[i * 12 + 11] = -127;
    haut = Math.max(haut, y);
    let A = 0, B = 0, w = 1; // un os, un autre, et le poids du premier
    const t = pente(cou - 0.045, cou + 0.045, y);
    if (t > 0) { A = OS.tete; w = t; if (t > 0.5 && m.reste[i * 12 + 11] >= 0) { const d = [x, y - milieu[1], z - milieu[2]], l = Math.hypot(...d); if (l < 0.95 * et && l > 0.05) { const [u, v] = case_(d, l); loin[v * TOURS + u] = Math.max(loin[v * TOURS + u], l); } } }
    else {
      const l = (1 - pente(hanche - 0.09, hanche + 0.02, y)) * (1 - pente(larg, larg + 0.09, Math.abs(x))) * pente(zmin - 0.07, zmin, z) * (1 - pente(zmax, zmax + 0.07, z));
      if (l > 0) {
        const milieu = pente(-0.035, 0.035, x);
        if (l > 0.98 && milieu > 0.001 && milieu < 0.999) { A = OS.jambeG; B = OS.jambeD; w = milieu; }
        else { A = g ? OS.jambeG : OS.jambeD; w = l; }
      }
    }
    if (y < cou) {
      const j = Math.floor(y / 0.05);
      if (j >= 0 && Math.abs(z) < 0.2) tour.large[j] = Math.max(tour.large[j], Math.abs(x));
      if (j >= 0 && Math.abs(x) < 0.14) tour.devant[j] = Math.max(tour.devant[j], z);
    }
    os[i * 4] = A; os[i * 4 + 1] = B; os[i * 4 + 2] = Math.round(w * 255);
  }
  return { m, os, visage, cou, hanche, haut, tour, tete: { milieu, loin } };
}

/** Un bras gauche tendu : il se plie au coude. */
export async function lireBras(adresse: string, bras: Bras): Promise<Corps> {
  const m = await deballer(await lire(adresse)), os = new Uint8Array(m.n * 4), pas = (m.echelle / 2047) * K;
  for (let i = 0; i < m.n; i++) {
    const s = (m.points[i * 4] * pas - bras.E[0]) * D[0] + (m.points[i * 4 + 1] * pas + C - bras.E[1]) * D[1];
    os[i * 4] = 1; os[i * 4 + 2] = Math.round(pente(bras.a - 0.07, bras.a + 0.07, s) * 255);
  }
  return { m, os, cou: 0, hanche: 0, haut: 0, tour: { large: [], devant: [] } };
}

/** Une main ou un objet : d'un seul tenant. */
export async function lireObjet(adresse: string): Promise<Corps> {
  const m = await deballer(await lire(adresse));
  return { m, cou: 0, hanche: 0, haut: 0, tour: { large: [], devant: [] } };
}

/** Un compagnon : ses pièces mobiles sont ses os (le numéro de pièce est à la toute fin du fichier, un octet par point). */
export async function lireCompagnon(adresse: string, mobile: boolean): Promise<Corps> {
  const brut = await lire(adresse), m = await deballer(brut.slice(0)), os = new Uint8Array(m.n * 4);
  if (mobile) {
    const o = new Uint8Array(await new Response(new Blob([brut]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()), p = o.subarray(o.length - m.n);
    for (let i = 0; i < m.n; i++) os[i * 4] = Math.min(NB_OS - 1, p[i]);
  }
  let haut = 0;
  for (let i = 0; i < m.n; i++) { os[i * 4 + 2] = 255; haut = Math.max(haut, (m.points[i * 4 + 1] * m.echelle * K) / 2047 + C); }
  return { m, os, cou: 0, hanche: 0, haut, tour: { large: [], devant: [] } };
}
