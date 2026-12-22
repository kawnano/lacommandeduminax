"use client";

import { useSyncExternalStore } from "react";
import { estDuBal, estMotIntrus, estTheme, type IdBal, type MotIntrus, type Theme } from "@/lib/bal-masque/regles";
import { TAILLES } from "@/lib/bal-masque/salon";

/** Les choix de la partie contre l'ordinateur, gardés sur l'appareil : sa figurine, le thème, combien au bal, ce qu'a l'intrus. */
export type Choix = { moi: IdBal | null; theme: Theme; taille: number; sans: MotIntrus };
const MEMOIRE = "bal-masque";
const DEPART: Choix = { moi: null, theme: "melange", taille: 7, sans: "parfois" };

function lire(): Choix {
  try {
    const c = JSON.parse(localStorage.getItem(MEMOIRE) ?? "{}") as Partial<Choix>;
    return { moi: estDuBal(c.moi) ? c.moi : null, theme: estTheme(c.theme) ? c.theme : DEPART.theme, taille: TAILLES.find((n) => n === c.taille) ?? DEPART.taille, sans: estMotIntrus(c.sans) ? c.sans : DEPART.sans };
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
