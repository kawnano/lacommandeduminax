"use client";

import { useSyncExternalStore } from "react";
import type { CommandeDTO, VisiteurDTO } from "@/lib/progression";

/**
 * La dernière commande du jour lue, partagée par le menu, l'accueil et l'annonce des gains. Le menu ne se recharge pas quand on change
 * de page : c'est ce magasin qui le tient à jour (Recompenses.tsx et Visiteur.tsx relisent après un jeu).
 */
function creerMagasin<T extends { le: number }>() {
  let derniere: T | null = null;
  const abonnes = new Set<() => void>();
  const suivre = (f: () => void) => {
    abonnes.add(f);
    return () => void abonnes.delete(f);
  };
  return {
    poser(c: T | null) {
      if (c && derniere && c.le < derniere.le) return;
      derniere = c;
      abonnes.forEach((f) => f());
    },
    /** La plus récente entre celle de la page (`initiale`) et celle relue depuis. */
    useDerniere<I extends T | null>(initiale: I): T | I {
      return useSyncExternalStore(
        suivre,
        () => (derniere && derniere.le >= (initiale?.le ?? 0) ? derniere : initiale),
        () => initiale,
      );
    },
  };
}

/** Avec un compte. */
export const { poser: poserCommande, useDerniere: useCommande } = creerMagasin<CommandeDTO>();
/** Sans compte. */
export const { poser: poserVisiteur, useDerniere: useVisiteur } = creerMagasin<VisiteurDTO>();
