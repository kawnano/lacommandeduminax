"use client";

import { useSyncExternalStore } from "react";
import type { CommandeDTO } from "@/lib/progression";

/**
 * La dernière commande du jour lue, partagée par le menu, l'accueil et l'annonce des gains. Le menu ne se recharge pas quand on change
 * de page : c'est ce magasin qui le tient à jour (Recompenses.tsx relit après un jeu).
 */
let derniere: CommandeDTO | null = null;
const abonnes = new Set<() => void>();

export function poserCommande(c: CommandeDTO | null) {
  if (c && derniere && c.le < derniere.le) return;
  derniere = c;
  abonnes.forEach((f) => f());
}

function suivre(f: () => void) {
  abonnes.add(f);
  return () => void abonnes.delete(f);
}

/** La plus récente entre celle de la page (`initiale`) et celle relue depuis. */
export function useCommande<T extends CommandeDTO | null>(initiale: T): CommandeDTO | T {
  return useSyncExternalStore(
    suivre,
    () => (derniere && derniere.le >= (initiale?.le ?? 0) ? derniere : initiale),
    () => initiale,
  );
}
