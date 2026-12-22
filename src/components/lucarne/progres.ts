"use client";

import { useState, useSyncExternalStore } from "react";
import { COMPTEURS_VIDES, lireCompteurs, type Compteurs } from "@/lib/lucarne/objectifs";
import { estIdFigurine, type IdFigurine } from "@/lib/lucarne/regles";
import { NB_TOURS } from "@/lib/lucarne/tournoi";

/**
 * La progression de La lucarne gardée sur l'appareil : le tournoi en cours, et, sans compte, les compteurs des objectifs
 * (avec un compte, ils sont sur le serveur : src/server/lucarne/). Lue une fois, puis suivie ici.
 */
export type Progres = { figurine: IdFigurine | null; tour: number; points: number; meilleur: number; coupes: number; compteurs: Compteurs };
const MEMOIRE = "lucarne";
export const PROGRES_VIDE: Progres = { figurine: null, tour: 0, points: 0, meilleur: 0, coupes: 0, compteurs: COMPTEURS_VIDES };

function lireProgres(): Progres {
  try {
    const p = JSON.parse(localStorage.getItem(MEMOIRE) ?? "{}") as Partial<Progres>;
    const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0);
    return {
      figurine: estIdFigurine(p.figurine) ? p.figurine : null,
      tour: Math.min(NB_TOURS - 1, n(p.tour)),
      points: n(p.points),
      meilleur: n(p.meilleur),
      coupes: n(p.coupes),
      compteurs: lireCompteurs(p.compteurs),
    };
  } catch {
    return PROGRES_VIDE;
  }
}

let progresLu: Progres | null = null;
const abonnes = new Set<() => void>();
export const progresActuel = () => (progresLu ??= lireProgres());
export function changerProgres(suite: Partial<Progres>) {
  progresLu = { ...progresActuel(), ...suite };
  try {
    localStorage.setItem(MEMOIRE, JSON.stringify(progresLu));
  } catch {
    /* navigation privée : tant pis */
  }
  abonnes.forEach((f) => f());
}
const suivreProgres = (rappel: () => void) => {
  abonnes.add(rappel);
  return () => {
    abonnes.delete(rappel);
  };
};

export const useProgres = () => useSyncExternalStore(suivreProgres, progresActuel, () => PROGRES_VIDE);

/**
 * Les compteurs des objectifs : ceux du compte (donnés par la page, puis mis à jour après chaque match),
 * sinon ceux de l'appareil, coupes du tournoi comprises.
 */
export function useCompteurs(duCompte: Compteurs | null): [Compteurs, (c: Compteurs) => void] {
  const progres = useProgres();
  const [compte, setCompte] = useState(duCompte);
  if (compte) return [compte, setCompte];
  return [{ ...progres.compteurs, coupes: progres.coupes }, (c) => changerProgres({ compteurs: c })];
}
