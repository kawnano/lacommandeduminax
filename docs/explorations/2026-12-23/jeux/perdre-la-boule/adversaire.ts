/** Comment l'ordinateur choisit un coup : il en essaie en pensée, garde le meilleur, et le joue plus ou moins bien. Sans navigateur. */
import { avancer, PAS, poserTete, reste, RAYON, sauter, tirer, devant, type Gateau, type Tete, type V2 } from "./physique";

export type Coup = { dir: V2; force: number; /** Quand sauter, en secondes après le départ ; jamais sans lui. */ saut?: number };
export type Resultat = { etat: Tete["etat"]; x: number; z: number; y: number; duree: number };

/** Joue un coup jusqu'à l'arrêt, à partir de l'heure `t`. */
export function essayer(g: Gateau, x: number, z: number, y: number, t: number, c: Coup): Resultat {
  const b = poserTete(x, z, y);
  tirer(b, c.dir, c.force);
  let n = 0;
  while (b.roule && b.etat === "jeu" && n < 14 / PAS) {
    if (c.saut !== undefined && n * PAS >= c.saut) sauter(b);
    avancer(g, [b], t + n * PAS);
    n++;
  }
  return { etat: b.etat, x: b.x, z: b.z, y: b.y - RAYON, duree: n * PAS };
}
const note = (g: Gateau, r: Resultat) => (r.etat === "trou" ? -5 : r.etat === "noyee" ? 60 : reste(g, r.x, r.z) + (r.y < g.trou.y - 0.5 ? 2 : 0));

export type Reflexion = { pas: (essais: number) => Coup | null };

/** Réfléchit par petits morceaux (`pas`) : la partie ne saccade pas. `hasard` : de 0 à 1. */
export function reflechir(g: Gateau, x: number, z: number, y: number, t: number, hasard: () => number, essais = 70): Reflexion {
  const [vx, vz] = devant(g, x, z, 8);
  const base = Math.atan2(vz - z, vx - x);
  const loin = reste(g, x, z);
  let mieux: { c: Coup; n: number } | null = null;
  let fait = 0;
  return {
    pas(n) {
      for (; n > 0 && fait < essais; n--, fait++) {
        let c: Coup;
        if (mieux && fait > essais * 0.6) {
          // Affiner autour du meilleur.
          const a = Math.atan2(mieux.c.dir[1], mieux.c.dir[0]) + (hasard() - 0.5) * 0.14;
          c = { dir: [Math.cos(a), Math.sin(a)], force: Math.max(0.03, Math.min(1, mieux.c.force + (hasard() - 0.5) * 0.12)), saut: mieux.c.saut };
        } else {
          const large = fait < essais * 0.35 ? 0.5 : 2.2;
          const a = base + (hasard() - 0.5) * large;
          const utile = Math.min(1, Math.sqrt(loin) / 5.2);
          c = { dir: [Math.cos(a), Math.sin(a)], force: Math.max(0.05, Math.min(1, utile * (0.55 + hasard() * 0.75))) };
          if (hasard() < 0.3) c.saut = 0.05 + hasard() * 1.1;
        }
        const v = note(g, essayer(g, x, z, y, t, c));
        if (!mieux || v < mieux.n) mieux = { c, n: v };
        if (mieux.n < 0) fait = essais;
      }
      return fait >= essais ? mieux!.c : null;
    },
  };
}
/** La main qui tremble : `adresse` de 0 (un débutant) à 1 (parfait). */
export function trembler(c: Coup, adresse: number, hasard: () => number): Coup {
  const k = 1 - adresse;
  const a = Math.atan2(c.dir[1], c.dir[0]) + (hasard() + hasard() - 1) * 0.3 * k;
  return { dir: [Math.cos(a), Math.sin(a)], force: Math.max(0.04, Math.min(1, c.force * (1 + (hasard() + hasard() - 1) * 0.5 * k))), saut: c.saut };
}
export function graine(n: number) {
  return () => {
    n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
