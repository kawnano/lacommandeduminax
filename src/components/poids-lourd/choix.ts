"use client";

import { useSyncExternalStore } from "react";
import { estLutteur, type IdLutteur } from "@/lib/poids-lourd/regles";

/** Les choix du combat contre l'ordinateur, gardés sur l'appareil : sa figurine, le nombre d'adversaires. */
export const ADVERSAIRES = [3, 5, 8] as const;
export type Choix = { moi: IdLutteur | null; adversaires: number };
const MEMOIRE = "poids-lourd";
const DEPART: Choix = { moi: null, adversaires: 8 };

function lire(): Choix {
  try {
    const c = JSON.parse(localStorage.getItem(MEMOIRE) ?? "{}") as Partial<Choix>;
    return { moi: estLutteur(c.moi) ? c.moi : null, adversaires: ADVERSAIRES.find((n) => n === c.adversaires) ?? DEPART.adversaires };
  } catch {
    return DEPART;
  }
}

let lu: Choix | null = null;
const abonnes = new Set<() => void>();
export function changerChoix(suite: Partial<Choix>) {
  lu = { ...(lu ??= lire()), ...suite };
  try {
    localStorage.setItem(MEMOIRE, JSON.stringify(lu));
  } catch {
    /* navigation privée : gardé pour cette visite */
  }
  abonnes.forEach((f) => f());
}
function suivre(rappel: () => void) {
  abonnes.add(rappel);
  return () => abonnes.delete(rappel);
}
export const useChoix = () => useSyncExternalStore(suivre, () => (lu ??= lire()), () => DEPART);
