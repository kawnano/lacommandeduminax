"use client";

import { useState } from "react";
import { usePresence } from "@/components/site/presence";
import type { PartieEnCours } from "@/lib/presence";
import { suivre, type Fiche } from "./parties";

/** Les parties à montrer, tenues à jour : d'abord celles arrivées avec la page, puis à chaque lecture (toutes les 10 s). */
export function useParties(initiales: PartieEnCours[]): Fiche[] {
  const parties = usePresence(10_000)?.parties ?? initiales;
  const [vu, setVu] = useState(() => ({ parties, fiches: suivre([], parties) }));
  if (vu.parties === parties) return vu.fiches;
  const suite = { parties, fiches: suivre(vu.fiches, parties) };
  setVu(suite);
  return suite.fiches;
}
