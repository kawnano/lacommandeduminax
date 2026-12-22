"use client";

import { useEffect, useRef } from "react";
import type { VueFile } from "@/lib/file";
import { jouerEffet, type Effet } from "@/components/son/effets";

/**
 * Ce que le salon de La file fait entendre quand la vue du serveur change : quelqu'un arrive, une carte est tirée,
 * une réponse validée, le train est à quai, l'appel, la fin.
 */
export function effetDeLaFile(avant: VueFile | null, apres: VueFile): Effet | null {
  if (!avant) return null;
  if (avant.phase !== apres.phase || avant.manche?.numero !== apres.manche?.numero) {
    if (apres.phase === "fin") return "victoire";
    if (apres.phase === "appel") return "cloche";
    if (apres.phase === "ranger") return "valider";
    if (apres.phase === "ecrire") return "carte";
    return null;
  }
  if (apres.joueurs.length > avant.joueurs.length) return "entree";
  const compte = (v: VueFile) => v.joueurs.filter((j) => j.valide || j.pret).length;
  if (compte(apres) > compte(avant)) return "pose";
  return null;
}

export function useSonsFile(vue: VueFile | null) {
  const avant = useRef<VueFile | null>(null);
  useEffect(() => {
    if (!vue) return;
    const effet = effetDeLaFile(avant.current, vue);
    avant.current = vue;
    if (effet) jouerEffet(effet);
  }, [vue]);
}

/** L'appel : un bruit de carte par ticket retourné, le tampon à la fin. */
export function useSonsAppel(appeles: number, fini: boolean) {
  const deja = useRef({ appeles: 0, fini: false });
  useEffect(() => {
    if (appeles > deja.current.appeles) jouerEffet("carte");
    if (fini && !deja.current.fini) jouerEffet("tampon");
    deja.current = { appeles, fini };
  }, [appeles, fini]);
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
