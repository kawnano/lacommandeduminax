/**
 * Le déroulé de l'appel, en secondes depuis `appelLe` (l'horloge du serveur) : tous les écrans voient la même chose au même moment,
 * et celui qui arrive en retard tombe au bon endroit. Sans navigateur.
 */
import { RYTHME_APPEL_MS } from "@/lib/file";

const RYTHME = RYTHME_APPEL_MS / 1000;

export type Deroule = {
  /** Le dernier ticket est retourné : les tampons « Nul » tombent. */
  fini: number;
  /** Le train part (null : il reste à quai, en mouvements réduits ou sans 3D). */
  depart: number | null;
  /** Le résultat s'affiche, et l'hôte peut passer à la suite. */
  verdict: number;
};

export function deroule(tetes: number, nuls: number, descend: boolean): Deroule {
  const fini = RYTHME * Math.max(0, tetes - 1) + 0.7;
  if (!descend) return { fini, depart: null, verdict: fini };
  const depart = fini + (nuls ? 1.3 + Math.min(4, nuls) * 0.35 : 0.6);
  return { fini, depart, verdict: depart + 4 };
}

/** Combien de tickets sont retournés après `t` secondes. */
export const retournes = (t: number, tetes: number) => Math.max(0, Math.min(tetes, Math.floor(t / RYTHME) + 1));

/** Après le départ : le train lâche, la photo, la caméra saute à la boucle. */
export const LACHER = 0.75;
export const PHOTO = 1.35;
export const A_LA_BOUCLE = 2.35;
