"use client";

import { useEffect, useRef } from "react";
import type { VueSalon } from "@/lib/balance";
import { jouerEffet, type Effet } from "@/components/son/effets";

/**
 * Ce que le salon fait entendre quand la vue du serveur change : quelqu'un arrive, une carte est tirée,
 * l'indice tombe, une tête est posée, la réponse se découvre, le gagnant.
 */
export function effetDuSalon(avant: VueSalon | null, apres: VueSalon): Effet | null {
  if (!avant) return null;
  if (avant.phase !== apres.phase || avant.manche?.numero !== apres.manche?.numero) {
    if (apres.phase === "fin") return "victoire";
    if (apres.phase === "revele") return "revele";
    if (apres.phase === "poser") return "valider";
    return "carte";
  }
  if (apres.joueurs.length > avant.joueurs.length) return "entree";
  const poses = (v: VueSalon) => v.joueurs.filter((j) => j.pose).length;
  if (apres.phase === "poser" && poses(apres) > poses(avant)) return "pose";
  return null;
}

/** `relief` : au poste, la révélation a ses propres bruits (bruits.ts). */
export function useSonsSalon(vue: VueSalon | null, relief = false) {
  const avant = useRef<VueSalon | null>(null);
  useEffect(() => {
    if (!vue) return;
    const effet = effetDuSalon(avant.current, vue);
    avant.current = vue;
    if (effet && !(relief && effet === "revele")) jouerEffet(effet);
  }, [vue, relief]);
}

/** Les cinq dernières secondes d'un minuteur : un tic par seconde. */
export function useTicFinal(secondes: number | null) {
  const derniere = useRef<number | null>(null);
  useEffect(() => {
    if (secondes === null) return;
    if (secondes !== derniere.current && secondes > 0 && secondes <= 5) jouerEffet("tic");
    derniere.current = secondes;
  }, [secondes]);
}
