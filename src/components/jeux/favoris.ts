"use client";

import { useSyncExternalStore } from "react";
import { estJeu, type IdJeu } from "@/lib/jeux-ranges";

/** Les favoris de qui n'a pas de compte, gardés sur l'appareil. Ils passent au compte à la première visite de Jeux connecté. */
const CLE = "minax:favoris";
const AUCUN: readonly IdJeu[] = [];

let lus: readonly IdJeu[] | null = null;
const abonnes = new Set<() => void>();

function lire(): readonly IdJeu[] {
  if (lus) return lus;
  try {
    const brut: unknown = JSON.parse(localStorage.getItem(CLE) ?? "[]");
    lus = Array.isArray(brut) ? [...new Set(brut.filter(estJeu))] : AUCUN;
  } catch {
    lus = AUCUN;
  }
  return lus;
}

export function garderFavoris(jeux: readonly IdJeu[]) {
  lus = jeux;
  try {
    if (jeux.length) localStorage.setItem(CLE, JSON.stringify(jeux));
    else localStorage.removeItem(CLE);
  } catch {
    /* stockage fermé (navigation privée) : gardés le temps de la visite */
  }
  abonnes.forEach((f) => f());
}

export const oublierFavoris = () => garderFavoris(AUCUN);

export function useFavorisAppareil(): readonly IdJeu[] {
  return useSyncExternalStore(
    (f) => {
      abonnes.add(f);
      return () => abonnes.delete(f);
    },
    lire,
    () => AUCUN,
  );
}
